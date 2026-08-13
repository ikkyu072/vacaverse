// Ride validator and mechanic tests

import { describe, it, expect, beforeEach } from 'vitest';
import { createStartedEngine, makeGrade0Card, makeGrade1Card, makeGrade2Card } from './helpers/test-utils';
import { ActionType, createCardInstance, _resetInstanceCounter, updatePlayer } from '../src/index';
import { createFieldUnit } from '../src/models/unit';

describe('Ride mechanics', () => {
  beforeEach(() => {
    _resetInstanceCounter();
  });

  it('should allow riding grade 1 on grade 0', () => {
    const engine = createStartedEngine();
    const g0Card = createCardInstance(makeGrade0Card({ id: 'main_g0' }));
    const g1Card = createCardInstance(makeGrade1Card({ id: 'ride_g1' }));
    const mainUnit = createFieldUnit(g0Card);

    Object.defineProperty(engine, '_state', {
      value: updatePlayer(engine.state, 'player1', {
        mainUnit,
        hand: [...engine.state.players.player1.hand, g1Card],
      }),
      writable: true,
    });

    const result = engine.dispatch({
      type: ActionType.RIDE,
      player: 'player1',
      cardInstanceId: g1Card.instanceId,
    });

    expect(result.success).toBe(true);
    expect(engine.state.players.player1.mainUnit!.cardInstanceId).toBe(g1Card.instanceId);
    expect(engine.state.players.player1.soul.length).toBe(1); // Old main unit went to soul
  });

  it('should reject skipping grades', () => {
    const engine = createStartedEngine();
    const g0Card = createCardInstance(makeGrade0Card({ id: 'main_g0' }));
    const g2Card = createCardInstance(makeGrade2Card({ id: 'ride_g2' }));
    const mainUnit = createFieldUnit(g0Card);

    Object.defineProperty(engine, '_state', {
      value: updatePlayer(engine.state, 'player1', {
        mainUnit,
        hand: [...engine.state.players.player1.hand, g2Card],
      }),
      writable: true,
    });

    const result = engine.dispatch({
      type: ActionType.RIDE,
      player: 'player1',
      cardInstanceId: g2Card.instanceId,
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain('Cannot ride Grade 2 on Grade 0');
  });
});
