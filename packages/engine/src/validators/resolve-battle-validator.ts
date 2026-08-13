import type { GameState } from '../state/game-state.js';
import type { PlayerId } from '../models/player.js';
import type { ValidationResult } from './phase-validator.js';
import { validateAll, validateCurrentPlayer, validatePhase, validateGameStarted, validateGameNotEnded } from './phase-validator.js';
import { Phase, BattleStep } from '../constants/phases.js';

export function validateResolveBattle(
  state: GameState,
  playerId: PlayerId
): ValidationResult {
  const basicCheck = validateAll(
    validateGameStarted(state),
    validateGameNotEnded(state),
    validateCurrentPlayer(state, playerId),
    validatePhase(state, Phase.BATTLE)
  );
  if (!basicCheck.valid) return basicCheck;

  const bs = state.battleState;
  if (!bs) {
    return { valid: false, reason: 'No battle in progress' };
  }

  if (bs.step !== BattleStep.DRIVE_CHECK && bs.step !== BattleStep.BATTLE_CALCULATION) {
    return { valid: false, reason: 'Resolve battle not allowed' };
  }

  if (bs.step === BattleStep.DRIVE_CHECK && bs.drivesRemaining > 0) {
    return { valid: false, reason: 'Drive checks pending' };
  }

  return { valid: true };
}
