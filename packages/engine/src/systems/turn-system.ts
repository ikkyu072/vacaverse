// Turn System — GAME_SPEC §5, §6, §29

import type { GameState } from '../state/game-state.js';
import type { PlayerId, PlayerState } from '../models/player.js';
import type { FieldUnit } from '../models/unit.js';
import { Phase } from '../constants/phases.js';
import { SlotId } from '../constants/zones.js';
import { UnitState, standUnit, ModifierDuration, removeModifiersByDuration } from '../models/unit.js';
import { updatePlayer } from '../state/game-state.js';

/** Ends current turn, switches player, resets state (GAME_SPEC §5, §29) */
export function endTurn(state: GameState): GameState {
  const current = state.players[state.currentPlayer];
  const cleaned = clearEndOfTurnEffects(current);
  const reset: PlayerState = {
    ...cleaned, rideUsedThisTurn: false, driveModifier: 0,
    dropZone: [...cleaned.dropZone, ...cleaned.guardianZone], guardianZone: [],
  };
  let newState = updatePlayer(state, state.currentPlayer, reset);
  const next: PlayerId = state.currentPlayer === 'player1' ? 'player2' : 'player1';
  return { ...newState, currentPlayer: next, turnNumber: state.turnNumber + 1, phase: Phase.STAND, battleState: null };
}

function clearEndOfTurnEffects(player: PlayerState): PlayerState {
  let mainUnit = player.mainUnit;
  if (mainUnit) mainUnit = removeModifiersByDuration(mainUnit, ModifierDuration.UNTIL_END_OF_TURN);
  const sideUnits = { ...player.sideUnits };
  for (const slot of Object.values(SlotId)) {
    const unit = sideUnits[slot];
    if (unit) sideUnits[slot] = removeModifiersByDuration(unit, ModifierDuration.UNTIL_END_OF_TURN);
  }
  return { ...player, mainUnit, sideUnits };
}

/** Stands all REST units for a player (GAME_SPEC §6) */
export function standAllUnits(state: GameState, playerId: PlayerId): GameState {
  const player = state.players[playerId];
  let mainUnit = player.mainUnit;
  if (mainUnit && mainUnit.state === UnitState.REST) mainUnit = standUnit(mainUnit);
  const sideUnits: Record<SlotId, FieldUnit | null> = { ...player.sideUnits };
  for (const slot of Object.values(SlotId)) {
    const unit = sideUnits[slot];
    if (unit && unit.state === UnitState.REST) sideUnits[slot] = standUnit(unit);
  }
  return updatePlayer(state, playerId, { mainUnit, sideUnits });
}
