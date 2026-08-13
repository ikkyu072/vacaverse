// Unit State — GAME_SPEC §30

import type { CardInstance } from './card.js';
import type { CardDefinition } from './card.js';

/** Unit state on the field */
export enum UnitState {
  STAND = 'STAND',
  REST = 'REST',
}

/** A unit on the field — wraps a CardInstance with field-specific state */
export interface FieldUnit {
  readonly cardInstanceId: string;
  readonly cardDefinition: CardDefinition;
  readonly state: UnitState;
  readonly currentPower: number;
  readonly currentGuard: number;
  readonly currentDrive: number;
  readonly modifiers: PowerModifier[];
}

/** Temporary stat modifier */
export interface PowerModifier {
  readonly source: string;
  readonly stat: 'power' | 'guard' | 'drive';
  readonly amount: number;
  readonly duration: ModifierDuration;
}

export enum ModifierDuration {
  UNTIL_END_OF_BATTLE = 'UNTIL_END_OF_BATTLE',
  UNTIL_END_OF_TURN = 'UNTIL_END_OF_TURN',
  PERMANENT = 'PERMANENT',
}

/** Creates a FieldUnit from a CardInstance in STAND state */
export function createFieldUnit(card: CardInstance): FieldUnit {
  return {
    cardInstanceId: card.instanceId,
    cardDefinition: card.definition,
    state: UnitState.STAND,
    currentPower: card.definition.power,
    currentGuard: card.definition.guard,
    currentDrive: card.definition.drive,
    modifiers: [],
  };
}

/** Sets unit to STAND */
export function standUnit(unit: FieldUnit): FieldUnit {
  return { ...unit, state: UnitState.STAND };
}

/** Sets unit to REST (does NOT toggle — REST stays REST per GAME_SPEC §30) */
export function restUnit(unit: FieldUnit): FieldUnit {
  return { ...unit, state: UnitState.REST };
}

/** Applies a modifier to a unit */
export function addModifier(unit: FieldUnit, modifier: PowerModifier): FieldUnit {
  const newModifiers = [...unit.modifiers, modifier];
  return recalculateStats(unit, newModifiers);
}

/** Removes all modifiers with a specific duration */
export function removeModifiersByDuration(unit: FieldUnit, duration: ModifierDuration): FieldUnit {
  const newModifiers = unit.modifiers.filter((m) => m.duration !== duration);
  return recalculateStats(unit, newModifiers);
}

function recalculateStats(unit: FieldUnit, modifiers: PowerModifier[]): FieldUnit {
  const oldPowerMods = unit.modifiers.filter((m) => m.stat === 'power').reduce((s, m) => s + m.amount, 0);
  const oldGuardMods = unit.modifiers.filter((m) => m.stat === 'guard').reduce((s, m) => s + m.amount, 0);
  const oldDriveMods = unit.modifiers.filter((m) => m.stat === 'drive').reduce((s, m) => s + m.amount, 0);

  const basePower = unit.currentPower - oldPowerMods;
  const baseGuard = unit.currentGuard - oldGuardMods;
  const baseDrive = unit.currentDrive - oldDriveMods;

  const newPowerMods = modifiers.filter((m) => m.stat === 'power').reduce((s, m) => s + m.amount, 0);
  const newGuardMods = modifiers.filter((m) => m.stat === 'guard').reduce((s, m) => s + m.amount, 0);
  const newDriveMods = modifiers.filter((m) => m.stat === 'drive').reduce((s, m) => s + m.amount, 0);

  return {
    ...unit,
    modifiers,
    currentPower: basePower + newPowerMods,
    currentGuard: baseGuard + newGuardMods,
    currentDrive: baseDrive + newDriveMods,
  };
}
