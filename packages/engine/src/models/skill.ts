// Skill / Effect Model — GAME_SPEC §33 + Enhanced Schema
// Covers ALL required effect types: Draw, Discard, Search, Reveal Top,
// Call from Deck/Soul/Drop, Power/Guard/Drive modifiers, Stand/Rest,
// Destroy, Heal, Damage, Soul Charge/Blast, Once-per-turn, etc.

import type { CardType } from './card.js';

/** Skill definition attached to a card */
export interface SkillDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly timing: SkillTiming;
  readonly condition: SkillCondition | null;
  readonly cost: SkillCost | null;
  readonly effects: EffectDefinition[];
  readonly usesPerTurn: number | null; // null = unlimited, 1 = once-per-turn
}

/** When a skill can activate */
export enum SkillTiming {
  ON_RIDE = 'ON_RIDE',
  ON_CALL = 'ON_CALL',
  ON_ATTACK = 'ON_ATTACK',
  ON_BOOST = 'ON_BOOST',
  ON_DRIVE_CHECK = 'ON_DRIVE_CHECK',
  ON_DAMAGE = 'ON_DAMAGE',
  ON_DESTROY = 'ON_DESTROY',
  ON_PLACED = 'ON_PLACED',
  MAIN_PHASE = 'MAIN_PHASE',
  BATTLE_PHASE = 'BATTLE_PHASE',
  QUICK_EVENT = 'QUICK_EVENT',
  CONTINUOUS = 'CONTINUOUS',
  EMPEROR = 'EMPEROR',
}

/** Effect types — comprehensive list covering all required capabilities */
export enum EffectType {
  // Card movement
  DRAW = 'DRAW',
  DISCARD = 'DISCARD',
  SEARCH = 'SEARCH',
  REVEAL_TOP = 'REVEAL_TOP',
  CALL_FROM_DECK = 'CALL_FROM_DECK',
  CALL_FROM_SOUL = 'CALL_FROM_SOUL',
  CALL_FROM_DROP = 'CALL_FROM_DROP',
  RETURN_TO_HAND = 'RETURN_TO_HAND',
  RETURN_TO_DECK = 'RETURN_TO_DECK',
  SEND_TO_SOUL = 'SEND_TO_SOUL',
  // Stat modifiers
  POWER_UP = 'POWER_UP',
  POWER_DOWN = 'POWER_DOWN',
  GUARD_UP = 'GUARD_UP',
  GUARD_DOWN = 'GUARD_DOWN',
  DRIVE_UP = 'DRIVE_UP',
  DRIVE_DOWN = 'DRIVE_DOWN',
  // State changes
  STAND = 'STAND',
  REST = 'REST',
  DESTROY = 'DESTROY',
  // Player effects
  DAMAGE = 'DAMAGE',
  HEAL = 'HEAL',
  // Zone operations
  SOUL_CHARGE = 'SOUL_CHARGE',
  SOUL_BLAST = 'SOUL_BLAST',
  RIDE = 'RIDE',
  CALL = 'CALL',
  MOVE = 'MOVE',
}

/** Where effects source their cards */
export enum EffectSource {
  DECK = 'DECK',
  HAND = 'HAND',
  SOUL = 'SOUL',
  DROP_ZONE = 'DROP_ZONE',
  FIELD = 'FIELD',
  GUARDIAN_ZONE = 'GUARDIAN_ZONE',
  TOP_OF_DECK = 'TOP_OF_DECK',
}

/** Effect duration */
export enum EffectDuration {
  INSTANT = 'INSTANT',
  UNTIL_END_OF_TURN = 'UNTIL_END_OF_TURN',
  UNTIL_END_OF_BATTLE = 'UNTIL_END_OF_BATTLE',
  PERMANENT = 'PERMANENT',
}

/** A single effect within a skill */
export interface EffectDefinition {
  readonly type: EffectType;
  readonly target: TargetSelector;
  readonly amount: number | null;
  readonly duration: EffectDuration;
  readonly source?: EffectSource;
}

/** Target selection */
export interface TargetSelector {
  readonly type: TargetType;
  readonly filter?: TargetFilter;
  readonly count?: number;
}

export enum TargetType {
  SELF = 'SELF',
  MAIN_UNIT = 'MAIN_UNIT',
  FRONT_UNIT = 'FRONT_UNIT',
  BACK_UNIT = 'BACK_UNIT',
  ALL_YOUR_UNITS = 'ALL_YOUR_UNITS',
  CHOOSE_YOUR_UNIT = 'CHOOSE_YOUR_UNIT',
  OPPONENT_MAIN = 'OPPONENT_MAIN',
  OPPONENT_FRONT = 'OPPONENT_FRONT',
  OPPONENT_ALL = 'OPPONENT_ALL',
  CHOOSE_OPPONENT = 'CHOOSE_OPPONENT',
  PLAYER = 'PLAYER',
  OPPONENT = 'OPPONENT',
}

export interface TargetFilter {
  readonly grade?: number;
  readonly gradeOp?: 'eq' | 'gte' | 'lte' | 'gt' | 'lt';
  readonly clan?: string;
  readonly race?: string;
  readonly type?: CardType;
  readonly name?: string;
  readonly nameContains?: string;
}

/** Condition for skill activation */
export interface SkillCondition {
  readonly type: ConditionType;
  readonly value: number | string;
  readonly operator?: 'eq' | 'gte' | 'lte' | 'gt' | 'lt';
}

export enum ConditionType {
  SOUL_COUNT = 'SOUL_COUNT',
  DAMAGE_COUNT = 'DAMAGE_COUNT',
  MAIN_GRADE = 'MAIN_GRADE',
  OPPONENT_GRADE = 'OPPONENT_GRADE',
  HAS_CARD_IN_SOUL = 'HAS_CARD_IN_SOUL',
  HAS_CARD_IN_DROP = 'HAS_CARD_IN_DROP',
  HAS_CARD_ON_FIELD = 'HAS_CARD_ON_FIELD',
  TURN_NUMBER = 'TURN_NUMBER',
  FIELD_COUNT = 'FIELD_COUNT',
  HAND_COUNT = 'HAND_COUNT',
  IS_ATTACKING = 'IS_ATTACKING',
  IS_BEING_ATTACKED = 'IS_BEING_ATTACKED',
  CARD_TYPE_IN_HAND = 'CARD_TYPE_IN_HAND',
}

/** Cost to activate a skill */
export interface SkillCost {
  readonly soulBlast?: number;
  readonly discardFromHand?: number;
  readonly selfDamage?: number;
  readonly restSelf?: boolean;
  readonly retireSelf?: boolean;
  readonly counterBlast?: number;
}
