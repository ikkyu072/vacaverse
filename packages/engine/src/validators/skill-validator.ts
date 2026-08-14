import { GameState } from '../state/game-state.js';
import { PlayerId } from '../models/player.js';
import { ValidationResult } from './phase-validator.js';
import { SkillDefinition, SkillCondition, SkillCost, ConditionType } from '../models/skill.js';
import { CardInstance } from '../models/card.js';
import { UnitState } from '../models/unit.js';
import { SlotId } from '../constants/zones.js';

// Global Skill Registry to resolve SkillId to SkillDefinition
export const skillRegistry: Record<string, SkillDefinition> = {};

/**
 * Registers a skill definition in the global registry.
 */
export function registerSkill(definition: SkillDefinition): void {
  skillRegistry[definition.id] = definition;
}

/**
 * Helper to find a card instance in all player zones.
 */
export function findCardLocation(state: GameState, playerId: PlayerId, cardInstanceId: string): { zone: string; slot?: SlotId; card: CardInstance } | null {
  const player = state.players[playerId];
  
  // Hand
  const handCard = player.hand.find(c => c.instanceId === cardInstanceId);
  if (handCard) return { zone: 'hand', card: handCard };
  
  // Main Unit
  if (player.mainUnit && player.mainUnit.cardInstanceId === cardInstanceId) {
    return { zone: 'mainUnit', card: player.mainUnit.cardDefinition as any }; // Cast or wrapper depending on structure
  }
  
  // Side Units
  for (const slot of Object.values(SlotId)) {
    const unit = player.sideUnits[slot];
    if (unit && unit.cardInstanceId === cardInstanceId) {
      return { zone: 'sideUnits', slot, card: unit.cardDefinition as any };
    }
  }
  
  // Emperor
  if (player.emperorZone && player.emperorZone.instanceId === cardInstanceId) {
    return { zone: 'emperorZone', card: player.emperorZone };
  }

  // Soul
  const soulCard = player.soul.find(c => c.instanceId === cardInstanceId);
  if (soulCard) return { zone: 'soul', card: soulCard };

  // Drop
  const dropCard = player.dropZone.find(c => c.instanceId === cardInstanceId);
  if (dropCard) return { zone: 'dropZone', card: dropCard };

  return null;
}

/**
 * Validates condition checks for skill activation.
 */
export function evaluateCondition(state: GameState, playerId: PlayerId, condition: SkillCondition): boolean {
  const player = state.players[playerId];
  const opponentId = playerId === 'player1' ? 'player2' : 'player1';
  const opponent = state.players[opponentId];
  const op = condition.operator || 'eq';
  const val = condition.value;

  const compare = (a: number, b: number): boolean => {
    if (op === 'eq') return a === b;
    if (op === 'gte') return a >= b;
    if (op === 'lte') return a <= b;
    if (op === 'gt') return a > b;
    if (op === 'lt') return a < b;
    return false;
  };

  switch (condition.type) {
    case ConditionType.SOUL_COUNT:
      return compare(player.soul.length, Number(val));
    case ConditionType.DAMAGE_COUNT:
      return compare(player.damage, Number(val));
    case ConditionType.MAIN_GRADE:
      return player.mainUnit ? compare(player.mainUnit.cardDefinition.grade, Number(val)) : false;
    case ConditionType.OPPONENT_GRADE:
      return opponent.mainUnit ? compare(opponent.mainUnit.cardDefinition.grade, Number(val)) : false;
    case ConditionType.HAS_CARD_IN_SOUL:
      return player.soul.some(c => c.definitionId === val || c.definition.name === val);
    case ConditionType.HAS_CARD_IN_DROP:
      return player.dropZone.some(c => c.definitionId === val || c.definition.name === val);
    case ConditionType.HAS_CARD_ON_FIELD:
      const onField = (player.mainUnit?.cardDefinition.id === val || player.mainUnit?.cardDefinition.name === val) ||
        Object.values(player.sideUnits).some(u => u !== null && (u.cardDefinition.id === val || u.cardDefinition.name === val));
      return onField;
    case ConditionType.TURN_NUMBER:
      return compare(state.turnNumber, Number(val));
    case ConditionType.HAND_COUNT:
      return compare(player.hand.length, Number(val));
    case ConditionType.IS_ATTACKING:
      return state.battleState !== null && state.battleState.attackingPlayer === playerId;
    case ConditionType.IS_BEING_ATTACKED:
      return state.battleState !== null && state.battleState.attackingPlayer !== playerId;
    default:
      return true;
  }
}

/**
 * Validates whether a player can afford the skill cost.
 */
export function canPayCost(state: GameState, playerId: PlayerId, cost: SkillCost, cardInstanceId: string): boolean {
  const player = state.players[playerId];

  if (cost.soulBlast && player.soul.length < cost.soulBlast) {
    return false;
  }
  if (cost.discardFromHand && player.hand.length < cost.discardFromHand) {
    return false;
  }
  if (cost.counterBlast && player.damage < cost.counterBlast) {
    return false;
  }
  
  if (cost.restSelf) {
    // Self unit must be standing on the field
    if (player.mainUnit && player.mainUnit.cardInstanceId === cardInstanceId) {
      if (player.mainUnit.state !== UnitState.STAND) return false;
    } else {
      const sideUnit = Object.values(player.sideUnits).find(u => u !== null && u.cardInstanceId === cardInstanceId);
      if (!sideUnit || sideUnit.state !== UnitState.STAND) return false;
    }
  }

  if (cost.retireSelf) {
    // Must be on the field to retire
    const onField = (player.mainUnit && player.mainUnit.cardInstanceId === cardInstanceId) ||
      Object.values(player.sideUnits).some(u => u !== null && u.cardInstanceId === cardInstanceId);
    if (!onField) return false;
  }

  if (cost.sendUnitsToSoul) {
    const sideUnitsCount = Object.values(player.sideUnits).filter(u => u !== null).length;
    if (sideUnitsCount < cost.sendUnitsToSoul) {
      return false;
    }
  }

  return true;
}

/**
 * Core validation entrypoint for skill activation.
 */
export function validateActivateSkill(
  state: GameState,
  playerId: PlayerId,
  cardInstanceId: string,
  skillId: string
): ValidationResult {
  if (!state.started) {
    return { valid: false, reason: 'Game has not started' };
  }
  if (state.ended) {
    return { valid: false, reason: 'Game has ended' };
  }

  const skill = skillRegistry[skillId];
  if (!skill) {
    return { valid: false, reason: `Skill definition ${skillId} not found` };
  }

  // Verify card ownership and location
  const loc = findCardLocation(state, playerId, cardInstanceId);
  if (!loc) {
    return { valid: false, reason: `Card instance ${cardInstanceId} not found under player controls` };
  }

  // Validate condition
  if (skill.condition && !evaluateCondition(state, playerId, skill.condition)) {
    return { valid: false, reason: `Condition for skill ${skill.name} not met` };
  }

  // Validate cost
  if (skill.cost && !canPayCost(state, playerId, skill.cost, cardInstanceId)) {
    return { valid: false, reason: `Cannot afford cost for skill ${skill.name}` };
  }

  return { valid: true };
}
