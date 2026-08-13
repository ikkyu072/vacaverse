// Phase System — GAME_SPEC §5

import type { GameState } from '../state/game-state.js';
import { Phase, PHASE_ORDER } from '../constants/phases.js';
import { DRAW_PHASE_CARD_COUNT } from '../constants/game-rules.js';
import { standAllUnits } from './turn-system.js';
import { drawFromTop } from '../zones/zone-operations.js';
import { updatePlayer, recordAction } from '../state/game-state.js';

/** Advances to the next phase (strict forward-only) */
export function advancePhase(state: GameState): GameState {
  const currentIndex = PHASE_ORDER.indexOf(state.phase);
  const nextIndex = currentIndex + 1;
  if (nextIndex >= PHASE_ORDER.length) throw new Error('Cannot advance past END phase. Use endTurn() instead.');
  const nextPhase = PHASE_ORDER[nextIndex];
  let newState: GameState = { ...state, phase: nextPhase };
  if (nextPhase === Phase.STAND) newState = executeStandPhase(newState);
  else if (nextPhase === Phase.DRAW) newState = executeDrawPhase(newState);
  return recordAction(newState, `PHASE_${nextPhase}`);
}

/** Stand Phase — stand all REST units (GAME_SPEC §6) */
export function executeStandPhase(state: GameState): GameState {
  return standAllUnits(state, state.currentPlayer);
}

/** Draw Phase — draw 1 card (GAME_SPEC §7) */
export function executeDrawPhase(state: GameState): GameState {
  let newState = state;
  for (let i = 0; i < DRAW_PHASE_CARD_COUNT; i++) {
    const player = newState.players[newState.currentPlayer];
    const result = drawFromTop(player.deck);
    if (!result) break;
    const [newDeck, card] = result;
    newState = updatePlayer(newState, newState.currentPlayer, { deck: newDeck, hand: [...player.hand, card] });
  }
  return newState;
}

export function getPhaseIndex(phase: Phase): number { return PHASE_ORDER.indexOf(phase); }
export function canAdvanceToPhase(current: Phase, target: Phase): boolean { return getPhaseIndex(target) > getPhaseIndex(current); }
export function isAutoPhase(phase: Phase): boolean { return phase === Phase.STAND || phase === Phase.DRAW; }
