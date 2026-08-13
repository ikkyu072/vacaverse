// Actions - Discriminated union of all action types for Game Engine dispatching.

import type { PlayerId } from '../models/player.js';
import { SlotId } from '../constants/zones.js';

export enum ActionType {
  START_GAME = 'START_GAME',
  ADVANCE_PHASE = 'ADVANCE_PHASE',
  END_TURN = 'END_TURN',
  STAND_ALL = 'STAND_ALL',
  DRAW_CARD = 'DRAW_CARD',
  RIDE = 'RIDE',
  SKIP_RIDE = 'SKIP_RIDE',
  CALL = 'CALL',
  DECLARE_ATTACK = 'DECLARE_ATTACK',
  DECLARE_BOOST = 'DECLARE_BOOST',
  DECLARE_GUARD = 'DECLARE_GUARD',
  NO_GUARD = 'NO_GUARD',
  DRIVE_CHECK = 'DRIVE_CHECK',
  RESOLVE_BATTLE = 'RESOLVE_BATTLE',
  END_BATTLE_PHASE = 'END_BATTLE_PHASE',
  SOUL_CHARGE = 'SOUL_CHARGE',
  SOUL_BLAST = 'SOUL_BLAST',
  APPLY_DAMAGE = 'APPLY_DAMAGE',
  APPLY_HEAL = 'APPLY_HEAL',
}

export interface StartGameAction {
  readonly type: ActionType.START_GAME;
  readonly player: PlayerId;
}

export interface AdvancePhaseAction {
  readonly type: ActionType.ADVANCE_PHASE;
  readonly player: PlayerId;
}

export interface EndTurnAction {
  readonly type: ActionType.END_TURN;
  readonly player: PlayerId;
}

export interface StandAllAction {
  readonly type: ActionType.STAND_ALL;
  readonly player: PlayerId;
}

export interface DrawCardAction {
  readonly type: ActionType.DRAW_CARD;
  readonly player: PlayerId;
  readonly count: number;
}

export interface RideAction {
  readonly type: ActionType.RIDE;
  readonly player: PlayerId;
  readonly cardInstanceId: string;
}

export interface SkipRideAction {
  readonly type: ActionType.SKIP_RIDE;
  readonly player: PlayerId;
}

export interface CallAction {
  readonly type: ActionType.CALL;
  readonly player: PlayerId;
  readonly cardInstanceId: string;
  readonly targetSlot: SlotId;
}

export interface DeclareAttackAction {
  readonly type: ActionType.DECLARE_ATTACK;
  readonly player: PlayerId;
  readonly attackerSlot: string;
  readonly targetSlot: string;
}

export interface DeclareBoostAction {
  readonly type: ActionType.DECLARE_BOOST;
  readonly player: PlayerId;
  readonly boosterSlot: SlotId;
}

export interface DeclareGuardAction {
  readonly type: ActionType.DECLARE_GUARD;
  readonly player: PlayerId;
  readonly cardInstanceIds: string[];
  readonly fieldGuardianSlots: SlotId[];
}

export interface NoGuardAction {
  readonly type: ActionType.NO_GUARD;
  readonly player: PlayerId;
}

export interface DriveCheckAction {
  readonly type: ActionType.DRIVE_CHECK;
  readonly player: PlayerId;
}

export interface ResolveBattleAction {
  readonly type: ActionType.RESOLVE_BATTLE;
  readonly player: PlayerId;
}

export interface EndBattlePhaseAction {
  readonly type: ActionType.END_BATTLE_PHASE;
  readonly player: PlayerId;
}

export interface SoulChargeAction {
  readonly type: ActionType.SOUL_CHARGE;
  readonly player: PlayerId;
  readonly count: number;
}

export interface SoulBlastAction {
  readonly type: ActionType.SOUL_BLAST;
  readonly player: PlayerId;
  readonly count: number;
  readonly cardInstanceIds: string[];
}

export interface ApplyDamageAction {
  readonly type: ActionType.APPLY_DAMAGE;
  readonly player: PlayerId;
  readonly targetPlayer: PlayerId;
  readonly amount: number;
}

export interface ApplyHealAction {
  readonly type: ActionType.APPLY_HEAL;
  readonly player: PlayerId;
  readonly targetPlayer: PlayerId;
  readonly amount: number;
}

export type GameAction =
  | StartGameAction
  | AdvancePhaseAction
  | EndTurnAction
  | StandAllAction
  | DrawCardAction
  | RideAction
  | SkipRideAction
  | CallAction
  | DeclareAttackAction
  | DeclareBoostAction
  | DeclareGuardAction
  | NoGuardAction
  | DriveCheckAction
  | ResolveBattleAction
  | EndBattlePhaseAction
  | SoulChargeAction
  | SoulBlastAction
  | ApplyDamageAction
  | ApplyHealAction;

export interface ActionResult {
  readonly success: boolean;
  readonly state: import('../state/game-state.js').GameState;
  readonly error?: string;
}
