// Card Data Model — GAME_SPEC §32 + Finalized Deck Specification

/** Card types in PaliVerse */
export enum CardType {
  UNIT = 'UNIT',
  QUICK_UNIT = 'QUICK_UNIT',
  EVENT = 'EVENT',
  QUICK_EVENT = 'QUICK_EVENT',
  EMPEROR = 'EMPEROR',
}

/** Grade values (GAME_SPEC §8) */
export enum Grade {
  GRADE_0 = 0,
  GRADE_1 = 1,
  GRADE_2 = 2,
  GRADE_3 = 3,
}

/**
 * Static card definition — loaded from data/cards/ JSON files.
 * Template only, not an in-game instance.
 */
export interface CardDefinition {
  readonly id: string;
  readonly name: string;
  readonly type: CardType;
  readonly grade: Grade;
  readonly power: number;
  readonly guard: number;
  readonly drive: number;
  readonly clan: string;
  readonly race: string;
  readonly image: string;
  readonly quantity: number;
  readonly skills: SkillId[];
}

/** Skill reference by ID — skills defined separately */
export type SkillId = string;

/**
 * Runtime card instance — a specific card in play during a game.
 */
export interface CardInstance {
  readonly instanceId: string;
  readonly definitionId: string;
  readonly definition: CardDefinition;
}

let _instanceCounter = 0;

/** Creates a new CardInstance from a CardDefinition */
export function createCardInstance(definition: CardDefinition): CardInstance {
  _instanceCounter++;
  return {
    instanceId: `card_${definition.id}_${_instanceCounter}_${Date.now()}`,
    definitionId: definition.id,
    definition,
  };
}

/** Resets instance counter (testing only) */
export function _resetInstanceCounter(): void {
  _instanceCounter = 0;
}
