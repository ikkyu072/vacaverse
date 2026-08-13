import type { GameState } from '../state/game-state.js';
import type { PlayerId } from '../models/player.js';
import type { ValidationResult } from './phase-validator.js';
import { validateAll, validateCurrentPlayer, validatePhase, validateGameStarted, validateGameNotEnded } from './phase-validator.js';
import { Phase } from '../constants/phases.js';
import { SlotId } from '../constants/zones.js';
import { findCard } from '../zones/zone-operations.js';

export function validateCall(
  state: GameState,
  playerId: PlayerId,
  cardInstanceId: string,
  targetSlot: SlotId
): ValidationResult {
  const basicCheck = validateAll(
    validateGameStarted(state),
    validateGameNotEnded(state),
    validateCurrentPlayer(state, playerId),
    validatePhase(state, Phase.MAIN)
  );
  if (!basicCheck.valid) return basicCheck;

  const player = state.players[playerId];

  const card = findCard(player.hand, cardInstanceId);
  if (!card) {
    return { valid: false, reason: 'Card not found in hand' };
  }

  if (card.definition.type !== 'UNIT' && card.definition.type !== 'QUICK_UNIT') {
    return { valid: false, reason: 'Only UNIT/QUICK_UNIT cards can be Called.' };
  }

  const validSlots = Object.values(SlotId);
  if (!validSlots.includes(targetSlot)) {
    return { valid: false, reason: 'Invalid target slot' };
  }

  return { valid: true };
}
