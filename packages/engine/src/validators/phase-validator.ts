// Phase validator and composite validators

import type { GameState } from '../state/game-state.js';
import type { PlayerId } from '../models/player.js';
import { Phase } from '../constants/phases.js';

export interface ValidationResult {
  readonly valid: boolean;
  readonly reason?: string;
}

export function validateCurrentPlayer(state: GameState, playerId: PlayerId): ValidationResult {
  if (state.currentPlayer !== playerId) {
    return { valid: false, reason: 'It is not ' + playerId + 's turn. Current player: ' + state.currentPlayer };
  }
  return { valid: true };
}

export function validatePhase(state: GameState, requiredPhase: Phase): ValidationResult {
  if (state.phase !== requiredPhase) {
    return { valid: false, reason: 'Action requires ' + requiredPhase + ' phase. Current phase: ' + state.phase };
  }
  return { valid: true };
}

export function validateGameStarted(state: GameState): ValidationResult {
  if (!state.started) {
    return { valid: false, reason: 'Game has not started yet' };
  }
  return { valid: true };
}

export function validateGameNotEnded(state: GameState): ValidationResult {
  if (state.ended) {
    return { valid: false, reason: 'Game has already ended' };
  }
  return { valid: true };
}

export function validateAll(...results: ValidationResult[]): ValidationResult {
  for (const result of results) {
    if (!result.valid) {
      return result;
    }
  }
  return { valid: true };
}
