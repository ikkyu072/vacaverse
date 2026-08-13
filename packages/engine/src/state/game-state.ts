// Game State — GAME_SPEC §34

import type { PlayerState, PlayerId } from '../models/player.js';
import type { CardInstance } from '../models/card.js';
import { Phase, BattleStep } from '../constants/phases.js';
import { createPlayerState } from '../models/player.js';

/** Complete game state — single source of truth */
export interface GameState {
  readonly gameId: string;
  readonly turnNumber: number;
  readonly currentPlayer: PlayerId;
  readonly phase: Phase;
  readonly players: Record<PlayerId, PlayerState>;
  readonly battleState: BattleState | null;
  readonly winner: PlayerId | null;
  readonly started: boolean;
  readonly ended: boolean;
  readonly history: ActionRecord[];
}

/** Battle sub-state (GAME_SPEC §14.1) */
export interface BattleState {
  readonly step: BattleStep;
  readonly attackingPlayer: PlayerId;
  readonly attackerInstanceId: string;
  readonly attackerSlot: string;
  readonly targetInstanceId: string;
  readonly targetSlot: string;
  readonly guardCards: CardInstance[];
  readonly totalGuardValue: number;
  readonly driveCheckedCards: CardInstance[];
  readonly drivesRemaining: number;
  readonly boostPower: number;
  readonly boosterInstanceId: string | null;
}

export interface ActionRecord {
  readonly turnNumber: number;
  readonly phase: Phase;
  readonly player: PlayerId;
  readonly actionType: string;
  readonly timestamp: number;
  readonly details?: Record<string, unknown>;
}

/** Creates initial game state */
export function createGameState(
  gameId: string, p1Name: string, p1Deck: CardInstance[],
  p2Name: string, p2Deck: CardInstance[],
): GameState {
  return {
    gameId, turnNumber: 1, currentPlayer: 'player1', phase: Phase.STAND,
    players: {
      player1: createPlayerState('player1', p1Name, p1Deck),
      player2: createPlayerState('player2', p2Name, p2Deck),
    },
    battleState: null, winner: null, started: false, ended: false, history: [],
  };
}

export function getCurrentPlayer(state: GameState): PlayerState {
  return state.players[state.currentPlayer];
}

export function getOpponentPlayer(state: GameState): PlayerState {
  return state.players[state.currentPlayer === 'player1' ? 'player2' : 'player1'];
}

export function updatePlayer(state: GameState, playerId: PlayerId, updates: Partial<PlayerState>): GameState {
  return { ...state, players: { ...state.players, [playerId]: { ...state.players[playerId], ...updates } } };
}

export function recordAction(state: GameState, actionType: string, details?: Record<string, unknown>): GameState {
  const record: ActionRecord = {
    turnNumber: state.turnNumber, phase: state.phase, player: state.currentPlayer,
    actionType, timestamp: Date.now(), details,
  };
  return { ...state, history: [...state.history, record] };
}
