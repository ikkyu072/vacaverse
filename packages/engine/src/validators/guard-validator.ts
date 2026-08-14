import type { GameState } from '../state/game-state.js';
import type { PlayerId } from '../models/player.js';
import type { ValidationResult } from './phase-validator.js';
import { validateAll, validatePhase, validateGameStarted, validateGameNotEnded } from './phase-validator.js';
import { Phase, BattleStep } from '../constants/phases.js';
import { SlotId } from '../constants/zones.js';
import { findCard } from '../zones/zone-operations.js';

export function validateDeclareGuard(
  state: GameState,
  playerId: PlayerId,
  cardInstanceIds: string[],
  fieldGuardianSlots: SlotId[]
): ValidationResult {
  const basicCheck = validateAll(
    validateGameStarted(state),
    validateGameNotEnded(state),
    validatePhase(state, Phase.BATTLE)
  );
  if (!basicCheck.valid) return basicCheck;

  const bs = state.battleState;
  if (!bs) {
    return { valid: false, reason: 'No battle in progress' };
  }

  const opponentId = bs.attackingPlayer;
  const defenderId = opponentId === 'player1' ? 'player2' : 'player1';

  if (playerId !== defenderId) {
    return { valid: false, reason: 'Only defender can guard' };
  }

  if (bs.step !== BattleStep.SELECT_ATTACKER && bs.step !== BattleStep.GUARD_STEP) {
    return { valid: false, reason: 'Guard not allowed' };
  }

  const defender = state.players[defenderId];

  for (const cid of cardInstanceIds) {
    const card = findCard(defender.hand, cid);
    if (!card) {
      return { valid: false, reason: 'Card not found in hand' };
    }
    if (bs.restrictGuardGrade0Normal && card.definition.grade === 0 && card.definition.type === 'UNIT') {
      return { valid: false, reason: 'Grade 0 Normal units cannot guard this battle due to RESTRICT_GUARD' };
    }
  }

  for (const slot of fieldGuardianSlots) {
    const unit = defender.sideUnits[slot];
    if (!unit) {
      return { valid: false, reason: 'No unit in slot' };
    }
    if (unit.cardDefinition.grade !== 2) {
      return { valid: false, reason: 'Only Grade 2 units from field can guard' };
    }
    if (bs.targetSlot === 'MAIN_UNIT') {
      return { valid: false, reason: 'Grade 2 units from the field cannot defend the Main Unit' };
    }
  }

  return { valid: true };
}
