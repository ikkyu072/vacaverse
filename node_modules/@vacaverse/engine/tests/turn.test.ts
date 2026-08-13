// Turn and Phase progression tests

import { describe, it, expect, beforeEach } from 'vitest';
import { createTestEngine, createStartedEngine } from './helpers/test-utils';
import { ActionType, Phase } from '../src/index';

describe('Game Initialization & Start', () => {
  it('should start with game not started', () => {
    const engine = createTestEngine();
    expect(engine.state.started).toBe(false);
    expect(engine.state.ended).toBe(false);
  });

  it('should start game, auto stand/draw, and reach RIDE phase', () => {
    const engine = createTestEngine();
    const result = engine.dispatch({ type: ActionType.START_GAME, player: 'player1' });
    expect(result.success).toBe(true);
    expect(engine.state.started).toBe(true);
    expect(engine.state.phase).toBe(Phase.RIDE);
    expect(engine.state.currentPlayer).toBe('player1');
  });

  it('should draw a card during start', () => {
    const engine = createTestEngine();
    const initialDeckSize = engine.state.players.player1.deck.length;
    engine.dispatch({ type: ActionType.START_GAME, player: 'player1' });
    expect(engine.state.players.player1.hand.length).toBe(1);
    expect(engine.state.players.player1.deck.length).toBe(initialDeckSize - 1);
  });
});

describe('Phase Progression', () => {
  let engine: ReturnType<typeof createStartedEngine>;

  beforeEach(() => {
    engine = createStartedEngine();
  });

  it('should progress from RIDE to MAIN, then BATTLE, then END', () => {
    expect(engine.state.phase).toBe(Phase.RIDE);
    engine.dispatch({ type: ActionType.SKIP_RIDE, player: 'player1' });

    engine.dispatch({ type: ActionType.ADVANCE_PHASE, player: 'player1' });
    expect(engine.state.phase).toBe(Phase.MAIN);

    engine.dispatch({ type: ActionType.ADVANCE_PHASE, player: 'player1' });
    expect(engine.state.phase).toBe(Phase.BATTLE);

    engine.dispatch({ type: ActionType.ADVANCE_PHASE, player: 'player1' });
    expect(engine.state.phase).toBe(Phase.END);
  });
});

describe('Turn Switching', () => {
  it('should switch turn to player2 after player1 ends turn', () => {
    const engine = createStartedEngine();
    engine.dispatch({ type: ActionType.SKIP_RIDE, player: 'player1' });
    engine.dispatch({ type: ActionType.ADVANCE_PHASE, player: 'player1' }); // MAIN
    engine.dispatch({ type: ActionType.ADVANCE_PHASE, player: 'player1' }); // BATTLE
    engine.dispatch({ type: ActionType.ADVANCE_PHASE, player: 'player1' }); // END

    const result = engine.dispatch({ type: ActionType.END_TURN, player: 'player1' });
    expect(result.success).toBe(true);
    expect(engine.state.currentPlayer).toBe('player2');
    expect(engine.state.turnNumber).toBe(2);
    expect(engine.state.phase).toBe(Phase.RIDE); // player2's Ride phase
  });
});
