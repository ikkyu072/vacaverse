// Public API barrel exports

export { Phase, PHASE_ORDER, BattleStep } from './constants/phases.js';
export { ZoneId, SlotId } from './constants/zones.js';
export {
  MAX_GRADE,
  MIN_GRADE,
  DRAW_PHASE_CARD_COUNT,
  MAX_RIDES_PER_TURN,
  BASE_DRIVE_BY_GRADE,
  BOOST_COLUMN_MAP,
  ATTACKABLE_SLOTS,
  ATTACK_TARGETS,
  SIDE_UNIT_SLOTS,
  MIN_DAMAGE,
  DECK_COMPOSITION,
} from './constants/game-rules.js';

export { CardType, Grade, createCardInstance, _resetInstanceCounter } from './models/card.js';
export type { CardDefinition, CardInstance, SkillId } from './models/card.js';

export { UnitState, ModifierDuration, createFieldUnit, standUnit, restUnit, addModifier, removeModifiersByDuration } from './models/unit.js';
export type { FieldUnit, PowerModifier } from './models/unit.js';

export { createPlayerState, getOpponentId, applyDamage, applyHeal, getStandingUnits } from './models/player.js';
export type { PlayerId, PlayerState } from './models/player.js';

export {
  SkillTiming,
  EffectType,
  EffectDuration,
  TargetType,
  ConditionType,
} from './models/skill.js';
export type {
  SkillDefinition,
  EffectDefinition,
  TargetSelector,
  TargetFilter,
  SkillCondition,
  SkillCost,
} from './models/skill.js';

export { createGameState, getCurrentPlayer, getOpponentPlayer, updatePlayer, recordAction } from './state/game-state.js';
export type { GameState, BattleState, ActionRecord } from './state/game-state.js';

export { ActionType } from './actions/actions.js';
export type {
  GameAction,
  ActionResult,
  StartGameAction,
  AdvancePhaseAction,
  EndTurnAction,
  StandAllAction,
  DrawCardAction,
  RideAction,
  SkipRideAction,
  CallAction,
  DeclareAttackAction,
  DeclareBoostAction,
  DeclareGuardAction,
  NoGuardAction,
  DriveCheckAction,
  ResolveBattleAction,
  EndBattlePhaseAction,
  SoulChargeAction,
  SoulBlastAction,
  ApplyDamageAction,
  ApplyHealAction,
} from './actions/actions.js';

export { endTurn, standAllUnits } from './systems/turn-system.js';
export { advancePhase, executeStandPhase, executeDrawPhase, getPhaseIndex, canAdvanceToPhase, isAutoPhase } from './systems/phase-system.js';

export {
  addCard,
  addCardToTop,
  removeCard,
  peekTop,
  drawFromTop,
  drawMultipleFromTop,
  shuffle,
  hasCard,
  getCount,
  findCard,
  moveCard,
} from './zones/zone-operations.js';

export type { ValidationResult } from './validators/phase-validator.js';
export { validateCurrentPlayer, validatePhase, validateGameStarted, validateGameNotEnded, validateAll } from './validators/phase-validator.js';
export { validateRide } from './validators/ride-validator.js';
export { validateCall } from './validators/call-validator.js';

export { GameEngine } from './engine.js';
export type { GameEventListener, GameEvent } from './engine.js';
