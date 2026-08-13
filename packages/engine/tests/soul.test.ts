// Soul system tests

import { describe, it, expect, beforeEach } from 'vitest';
import { createStartedEngine } from './helpers/test-utils';
import { ActionType, _resetInstanceCounter } from '../src/index';

describe('Soul System', () => {
  beforeEach(() => {
    _resetInstanceCounter();
  });

  it('should move cards from deck to soul on Soul Charge', () => {
    const engine = createStartedEngine();
    const deckSizeBefore = engine.state.players.player1.deck.length;

    const result = engine.dispatch({
      type: ActionType.SOUL_CHARGE,
      player: 'player1',
      count: 1,
    });

    expect(result.success).toBe(true);
    expect(engine.state.players.player1.deck.length).toBe(deckSizeBefore - 1);
    expect(engine.state.players.player1.soul.length).toBe(1);
  });

  it('should soul blast cards to drop zone', () => {
    const engine = createStartedEngine();
    engine.dispatch({ type: ActionType.SOUL_CHARGE, player: 'player1', count: 2 });
    const soulCards = engine.state.players.player1.soul;
    expect(soulCards.length).toBe(2);

    const result = engine.dispatch({
      type: ActionType.SOUL_BLAST,
      player: 'player1',
      count: 1,
      cardInstanceIds: [soulCards[0].instanceId],
    });

    expect(result.success).toBe(true);
    expect(engine.state.players.player1.soul.length).toBe(1);
    expect(engine.state.players.player1.dropZone.length).toBe(1);
  });
});
