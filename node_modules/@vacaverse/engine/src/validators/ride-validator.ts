import type { GameState } from '../state/game-state.js';
import type { PlayerId } from '../models/player.js';
import type { ValidationResult } from './phase-validator.js';
import { validateAll, validateCurrentPlayer, validatePhase, validateGameStarted, validateGameNotEnded } from './phase-validator.js';
import { Phase } from '../constants/phases.js';
import { MAX_RIDES_PER_TURN } from '../constants/game-rules.js';
import { findCard } from '../zones/zone-operations.js';

export function validateRide(state: GameState, playerId: PlayerId, cardInstanceId: string): ValidationResult {
  const basicCheck = validateAll(
    validateGameStarted(state),
    validateGameNotEnded(state),
    validateCurrentPlayer(state, playerId),
    validatePhase(state, Phase.RIDE)
  );
  if (!basicCheck.valid) return basicCheck;

  const player = state.players[playerId];

  if (player.rideUsedThisTurn) {
    return { valid: false, reason: 'Already used Ride this turn' };
  }

  const card = findCard(player.hand, cardInstanceId);
  if (!card) {
    return { valid: false, reason: 'Card not found in hand' };
  }

  if (card.definition.type !== 'UNIT' && card.definition.type !== 'QUICK_UNIT') {
    return { valid: false, reason: 'Only UNIT/QUICK_UNIT cards can be used to Ride.' };
  }

  if (!player.mainUnit) {
    return { valid: true };
  }

  const currentGrade = player.mainUnit.cardDefinition.grade;
  const newGrade = card.definition.grade;

  if (newGrade !== currentGrade + 1) {
    return {
      valid: false,
      reason: 'Cannot ride Grade ' + newGrade + ' on Grade ' + currentGrade
    };
  }

  return { valid: true };
}
