// Player Model

import type { CardInstance } from './card.js';
import type { FieldUnit } from './unit.js';
import { UnitState } from './unit.js';
import { SlotId } from '../constants/zones.js';
import { MIN_DAMAGE } from '../constants/game-rules.js';

export type PlayerId = 'player1' | 'player2';

/** Complete player state during a game (GAME_SPEC §34) */
export interface PlayerState {
  readonly id: PlayerId;
  readonly name: string;
  readonly damage: number;
  readonly deck: CardInstance[];
  readonly hand: CardInstance[];
  readonly mainUnit: FieldUnit | null;
  readonly sideUnits: Record<SlotId, FieldUnit | null>;
  readonly soul: CardInstance[];
  readonly dropZone: CardInstance[];
  readonly guardianZone: CardInstance[];
  readonly emperorZone: CardInstance | null;
  readonly rideUsedThisTurn: boolean;
  readonly driveModifier: number;
}

/** Creates initial player state */
export function createPlayerState(id: PlayerId, name: string, deck: CardInstance[]): PlayerState {
  return {
    id, name, damage: 0, deck, hand: [],
    mainUnit: null,
    sideUnits: {
      [SlotId.FRONT_LEFT]: null, [SlotId.FRONT_RIGHT]: null,
      [SlotId.BACK_LEFT]: null, [SlotId.BACK_MID]: null, [SlotId.BACK_RIGHT]: null,
    },
    soul: [], dropZone: [], guardianZone: [], emperorZone: null,
    rideUsedThisTurn: false, driveModifier: 0,
  };
}

export function getOpponentId(playerId: PlayerId): PlayerId {
  return playerId === 'player1' ? 'player2' : 'player1';
}

export function applyDamage(player: PlayerState, amount: number): PlayerState {
  return { ...player, damage: player.damage + amount };
}

export function applyHeal(player: PlayerState, amount: number): PlayerState {
  return { ...player, damage: Math.max(MIN_DAMAGE, player.damage - amount) };
}

export function getStandingUnits(player: PlayerState): FieldUnit[] {
  const units: FieldUnit[] = [];
  if (player.mainUnit && player.mainUnit.state === UnitState.STAND) units.push(player.mainUnit);
  for (const slot of Object.values(SlotId)) {
    const unit = player.sideUnits[slot];
    if (unit && unit.state === UnitState.STAND) units.push(unit);
  }
  return units;
}
