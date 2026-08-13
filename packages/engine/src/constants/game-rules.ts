// Game Rules Constants — GAME_SPEC.md Core Rules
// DO NOT modify without updating GAME_SPEC.md first.

/** Number of cards drawn per Draw Phase (GAME_SPEC §7) */
export const DRAW_PHASE_CARD_COUNT = 1;

/** Maximum rides per turn (GAME_SPEC §8) */
export const MAX_RIDES_PER_TURN = 1;

/** Base drive count by grade (GAME_SPEC §19) */
export const BASE_DRIVE_BY_GRADE: Record<number, number> = { 0: 1, 1: 1, 2: 1, 3: 2 };

/** Boost column mapping — back row → front row (GAME_SPEC §15) */
export const BOOST_COLUMN_MAP: Record<string, string> = {
  BACK_LEFT: 'FRONT_LEFT',
  BACK_MID: 'MAIN_UNIT',
  BACK_RIGHT: 'FRONT_RIGHT',
};

/** Slots that can attack (GAME_SPEC §14) */
export const ATTACKABLE_SLOTS = ['MAIN_UNIT', 'FRONT_LEFT', 'FRONT_RIGHT'] as const;

/** Slots that can be attacked (GAME_SPEC §14) */
export const ATTACK_TARGETS = ['MAIN_UNIT', 'FRONT_LEFT', 'FRONT_RIGHT'] as const;

/** Side unit slot identifiers */
export const SIDE_UNIT_SLOTS = ['FRONT_LEFT', 'FRONT_RIGHT', 'BACK_LEFT', 'BACK_MID', 'BACK_RIGHT'] as const;

/** Minimum damage value — cannot go below 0 (GAME_SPEC §27) */
export const MIN_DAMAGE = 0;

/** Finalized deck composition (50 cards total) */
export const DECK_COMPOSITION = {
  EMPEROR: 1,
  EVENT: 3,
  GRADE_0_QUICK: 16,
  GRADE_0_NORMAL: 4,
  GRADE_1: 10,
  GRADE_2: 10,
  GRADE_3: 6,
  TOTAL: 50,
} as const;

/** Maximum grade */
export const MAX_GRADE = 3;

/** Minimum grade */
export const MIN_GRADE = 0;
