import type { GameState } from '../state/game-state.js';
import type { PlayerId } from '../models/player.js';
import type { ValidationResult } from './phase-validator.js';
import { validateAll, validateCurrentPlayer, validatePhase, validateGameStarted, validateGameNotEnded } from './phase-validator.js';
import { Phase, BattleStep } from '../constants/phases.js';
import { BOOST_COLUMN_MAP } from '../constants/game-rules.js';
import { SlotId } from '../constants/zones.js';
import { UnitState } from '../models/unit.js';

export function validateDeclareBoost(
  state: GameState,
  playerId: PlayerId,
  boosterSlot: SlotId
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

  if (bs.step !== BattleStep.SELECT_ATTACKER) {
    return { valid: false, reason: 'Boost must be declared before guard step' };
  }

  if (bs.boosterInstanceId !== null) {
    return { valid: false, reason: 'Attacker is already boosted' };
  }

  const mapping = BOOST_COLUMN_MAP[boosterSlot];
  if (!mapping) {
    return { valid: false, reason: 'Slot cannot boost' };
  }

  if (mapping !== bs.attackerSlot) {
    return { valid: false, reason: 'Booster does not align' };
  }

  const player = state.players[playerId];
  const booster = player.sideUnits[boosterSlot];
  if (!booster) {
    return { valid: false, reason: 'No unit in booster slot' };
  }

  if (booster.state !== UnitState.STAND) {
    return { valid: false, reason: 'Booster unit is REST' };
  }

  return { valid: true };
}
