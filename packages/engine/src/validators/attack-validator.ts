import type { GameState } from '../state/game-state.js';
import type { PlayerId } from '../models/player.js';
import type { ValidationResult } from './phase-validator.js';
import { validateAll, validateCurrentPlayer, validatePhase, validateGameStarted, validateGameNotEnded } from './phase-validator.js';
import { Phase } from '../constants/phases.js';
import { ATTACKABLE_SLOTS, ATTACK_TARGETS } from '../constants/game-rules.js';
import { SlotId } from '../constants/zones.js';
import { UnitState } from '../models/unit.js';

export function validateDeclareAttack(
  state: GameState,
  playerId: PlayerId,
  attackerSlot: string,
  targetSlot: string
): ValidationResult {
  const basicCheck = validateAll(
    validateGameStarted(state),
    validateGameNotEnded(state),
    validateCurrentPlayer(state, playerId),
    validatePhase(state, Phase.BATTLE)
  );
  if (!basicCheck.valid) return basicCheck;

  if (state.battleState !== null) {
    return { valid: false, reason: 'A battle is already in progress' };
  }

  const isValidAttackerSlot = attackerSlot === 'MAIN_UNIT' || Object.values(SlotId).includes(attackerSlot as SlotId);
  if (!isValidAttackerSlot) {
    return { valid: false, reason: 'Invalid attacker slot' };
  }

  const allowedAttackers: string[] = [...ATTACKABLE_SLOTS];
  if (!allowedAttackers.includes(attackerSlot)) {
    return { valid: false, reason: 'Slot cannot attack' };
  }

  const player = state.players[playerId];
  const attacker = attackerSlot === 'MAIN_UNIT' ? player.mainUnit : player.sideUnits[attackerSlot as SlotId];
  if (!attacker) {
    return { valid: false, reason: 'No unit in slot' };
  }

  if (attacker.state !== UnitState.STAND) {
    return { valid: false, reason: 'Attacker unit is REST' };
  }

  const isValidTargetSlot = targetSlot === 'MAIN_UNIT' || Object.values(SlotId).includes(targetSlot as SlotId);
  if (!isValidTargetSlot) {
    return { valid: false, reason: 'Invalid target slot' };
  }

  const allowedTargets: string[] = [...ATTACK_TARGETS];
  if (!allowedTargets.includes(targetSlot)) {
    return { valid: false, reason: 'Slot cannot be attacked' };
  }

  const opponentId = playerId === 'player1' ? 'player2' : 'player1';
  const opponent = state.players[opponentId];
  const target = targetSlot === 'MAIN_UNIT' ? opponent.mainUnit : opponent.sideUnits[targetSlot as SlotId];
  if (!target) {
    return { valid: false, reason: 'No target unit in slot' };
  }

  return { valid: true };
}
