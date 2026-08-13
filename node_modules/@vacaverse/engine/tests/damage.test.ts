// Damage and Heal tests

import { describe, it, expect } from 'vitest';
import { createStartedEngine } from './helpers/test-utils';
import { ActionType } from '../src/index';

describe('Damage & Heal System', () => {
  it('should add damage and handle heals', () => {
    const engine = createStartedEngine();
    expect(engine.state.players.player1.damage).toBe(0);

    engine.dispatch({
      type: ActionType.APPLY_DAMAGE,
      player: 'player1',
      targetPlayer: 'player1',
      amount: 3,
    });
    expect(engine.state.players.player1.damage).toBe(3);

    engine.dispatch({
      type: ActionType.APPLY_HEAL,
      player: 'player1',
      targetPlayer: 'player1',
      amount: 1,
    });
    expect(engine.state.players.player1.damage).toBe(2);

    // Heal below 0 stays 0
    engine.dispatch({
      type: ActionType.APPLY_HEAL,
      player: 'player1',
      targetPlayer: 'player1',
      amount: 5,
    });
    expect(engine.state.players.player1.damage).toBe(0);
  });
});
