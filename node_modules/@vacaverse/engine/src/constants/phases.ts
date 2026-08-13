// Phase & Turn Constants — GAME_SPEC §5

/** Game phases in strict order */
export enum Phase {
  STAND = 'STAND',
  DRAW = 'DRAW',
  RIDE = 'RIDE',
  MAIN = 'MAIN',
  BATTLE = 'BATTLE',
  END = 'END',
}

/** Ordered array for phase progression */
export const PHASE_ORDER: Phase[] = [Phase.STAND, Phase.DRAW, Phase.RIDE, Phase.MAIN, Phase.BATTLE, Phase.END];

/** Battle sub-phases (GAME_SPEC §14.1) */
export enum BattleStep {
  SELECT_ATTACKER = 'SELECT_ATTACKER',
  SELECT_TARGET = 'SELECT_TARGET',
  GUARD_STEP = 'GUARD_STEP',
  DRIVE_CHECK = 'DRIVE_CHECK',
  BATTLE_CALCULATION = 'BATTLE_CALCULATION',
  RESOLVE_DAMAGE = 'RESOLVE_DAMAGE',
  POST_BATTLE = 'POST_BATTLE',
}
