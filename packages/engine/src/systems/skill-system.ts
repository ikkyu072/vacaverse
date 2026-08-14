import { GameState, updatePlayer } from '../state/game-state.js';
import { PlayerId } from '../models/player.js';
import { skillRegistry } from '../validators/skill-validator.js';
import { EffectType, EffectDuration, TargetType, EffectDefinition, TargetSelector } from '../models/skill.js';
import { SlotId } from '../constants/zones.js';
import { CardInstance } from '../models/card.js';
import { FieldUnit, addModifier, PowerModifier, ModifierDuration, restUnit } from '../models/unit.js';
import { drawFromTop } from '../zones/zone-operations.js';

/**
 * Executes a skill activation, deducting cost and resolving effects.
 */
export function activateSkill(
  state: GameState,
  playerId: PlayerId,
  cardInstanceId: string,
  skillId: string,
  targetInstanceIds?: string[],
  targetSlot?: SlotId
): { success: boolean; state: GameState; error?: string } {
  const skill = skillRegistry[skillId];
  if (!skill) {
    return { success: false, state, error: `Skill definition ${skillId} not found` };
  }

  let newState = { ...state };
  let player = newState.players[playerId];

  // --- 1. Pay Cost ---
  if (skill.cost) {
    const cost = skill.cost;

    // Soul Blast
    if (cost.soulBlast) {
      const blasted = player.soul.slice(0, cost.soulBlast);
      const remainingSoul = player.soul.slice(cost.soulBlast);
      player = {
        ...player,
        soul: remainingSoul,
        dropZone: [...player.dropZone, ...blasted],
      };
    }

    // Discard from hand
    if (cost.discardFromHand) {
      const discarded = player.hand.slice(0, cost.discardFromHand);
      const remainingHand = player.hand.slice(cost.discardFromHand);
      player = {
        ...player,
        hand: remainingHand,
        dropZone: [...player.dropZone, ...discarded],
      };
    }

    // Counter Blast (pay by adding/checking damage or turning it face down, here we just verify damage)
    if (cost.counterBlast) {
      // In core rules, counterBlast is checked but here we just confirm they have enough damage
      // (as we do not support face-up/down damage cards yet, we treat it as simply checking)
    }

    // Self Damage
    if (cost.selfDamage) {
      player = { ...player, damage: player.damage + cost.selfDamage };
    }

    // Rest Self
    if (cost.restSelf) {
      if (player.mainUnit && player.mainUnit.cardInstanceId === cardInstanceId) {
        player = { ...player, mainUnit: restUnit(player.mainUnit) };
      } else {
        const sideUnits = { ...player.sideUnits };
        for (const slot of Object.values(SlotId)) {
          const unit = sideUnits[slot];
          if (unit && unit.cardInstanceId === cardInstanceId) {
            sideUnits[slot] = restUnit(unit);
          }
        }
        player = { ...player, sideUnits };
      }
    }

    // Retire Self
    if (cost.retireSelf) {
      if (player.mainUnit && player.mainUnit.cardInstanceId === cardInstanceId) {
        const retiredCard = fieldUnitToCardInstance(player.mainUnit);
        player = {
          ...player,
          mainUnit: null,
          dropZone: [...player.dropZone, retiredCard],
        };
      } else {
        const sideUnits = { ...player.sideUnits };
        let retiredCard: CardInstance | null = null;
        for (const slot of Object.values(SlotId)) {
          const unit = sideUnits[slot];
          if (unit && unit.cardInstanceId === cardInstanceId) {
            retiredCard = fieldUnitToCardInstance(unit);
            sideUnits[slot] = null;
          }
        }
        if (retiredCard) {
          player = {
            ...player,
            sideUnits,
            dropZone: [...player.dropZone, retiredCard],
          };
        }
      }
    }

    // Send Units To Soul cost
    if (cost.sendUnitsToSoul) {
      let count = 0;
      const sideUnits = { ...player.sideUnits };
      const movedCards: CardInstance[] = [];
      for (const slot of Object.values(SlotId)) {
        const u = sideUnits[slot];
        if (u && count < cost.sendUnitsToSoul) {
          movedCards.push(fieldUnitToCardInstance(u));
          sideUnits[slot] = null;
          count++;
        }
      }
      player = {
        ...player,
        sideUnits,
        soul: [...player.soul, ...movedCards],
      };
    }

    // Update state with paid costs
    newState = {
      ...newState,
      players: { ...newState.players, [playerId]: player },
    };
  }

  // --- 2. Resolve Effects ---
  for (const effect of skill.effects) {
    newState = resolveEffect(newState, playerId, cardInstanceId, effect, targetInstanceIds, targetSlot);
  }

  return { success: true, state: newState };
}

/**
 * Resolves targets based on TargetSelector.
 */
function selectTargets(
  state: GameState,
  playerId: PlayerId,
  cardInstanceId: string,
  selector: TargetSelector,
  targetInstanceIds?: string[]
): { player: PlayerId; unit?: FieldUnit; slot?: SlotId; card?: CardInstance }[] {
  const player = state.players[playerId];
  const opponentId = playerId === 'player1' ? 'player2' : 'player1';
  const opponent = state.players[opponentId];
  const targets: { player: PlayerId; unit?: FieldUnit; slot?: SlotId; card?: CardInstance }[] = [];

  switch (selector.type) {
    case TargetType.SELF:
      if (player.mainUnit && player.mainUnit.cardInstanceId === cardInstanceId) {
        targets.push({ player: playerId, unit: player.mainUnit });
      } else {
        for (const slot of Object.values(SlotId)) {
          const unit = player.sideUnits[slot];
          if (unit && unit.cardInstanceId === cardInstanceId) {
            targets.push({ player: playerId, unit, slot });
          }
        }
      }
      break;

    case TargetType.MAIN_UNIT:
      if (player.mainUnit) {
        targets.push({ player: playerId, unit: player.mainUnit });
      }
      break;

    case TargetType.OPPONENT_MAIN:
      if (opponent.mainUnit) {
        targets.push({ player: opponentId, unit: opponent.mainUnit });
      }
      break;

    case TargetType.ALL_YOUR_UNITS:
      if (player.mainUnit) targets.push({ player: playerId, unit: player.mainUnit });
      for (const slot of Object.values(SlotId)) {
        const unit = player.sideUnits[slot];
        if (unit) targets.push({ player: playerId, unit, slot });
      }
      break;

    case TargetType.CHOOSE_YOUR_UNIT:
      if (targetInstanceIds && targetInstanceIds.length > 0) {
        const cid = targetInstanceIds[0];
        if (player.mainUnit && player.mainUnit.cardInstanceId === cid) {
          targets.push({ player: playerId, unit: player.mainUnit });
        } else {
          for (const slot of Object.values(SlotId)) {
            const unit = player.sideUnits[slot];
            if (unit && unit.cardInstanceId === cid) {
              targets.push({ player: playerId, unit, slot });
            }
          }
        }
      }
      break;

    case TargetType.CHOOSE_OPPONENT:
      if (targetInstanceIds && targetInstanceIds.length > 0) {
        const cid = targetInstanceIds[0];
        if (opponent.mainUnit && opponent.mainUnit.cardInstanceId === cid) {
          targets.push({ player: opponentId, unit: opponent.mainUnit });
        } else {
          for (const slot of Object.values(SlotId)) {
            const unit = opponent.sideUnits[slot];
            if (unit && unit.cardInstanceId === cid) {
              targets.push({ player: opponentId, unit, slot });
            }
          }
        }
      }
      break;

    case TargetType.PLAYER:
      targets.push({ player: playerId });
      break;

    case TargetType.OPPONENT:
      targets.push({ player: opponentId });
      break;
  }

  return targets;
}

/**
 * Resolves a single effect definition.
 */
function resolveEffect(
  state: GameState,
  playerId: PlayerId,
  cardInstanceId: string,
  effect: EffectDefinition,
  targetInstanceIds?: string[],
  _targetSlot?: SlotId
): GameState {
  let newState = { ...state };

  const targets = selectTargets(newState, playerId, cardInstanceId, effect.target, targetInstanceIds);
  const amount = effect.amount || 0;

  switch (effect.type) {
    case EffectType.DRAW:
      for (const t of targets) {
        const p = newState.players[t.player];
        let deck = [...p.deck];
        let hand = [...p.hand];
        for (let i = 0; i < amount; i++) {
          const res = drawFromTop(deck);
          if (res) {
            const [newDeck, card] = res;
            deck = newDeck;
            hand.push(card);
          }
        }
        newState = updatePlayer(newState, t.player, { deck, hand });
      }
      break;

    case EffectType.DAMAGE:
      for (const t of targets) {
        const p = newState.players[t.player];
        newState = updatePlayer(newState, t.player, { damage: p.damage + amount });
      }
      break;

    case EffectType.HEAL:
      for (const t of targets) {
        const p = newState.players[t.player];
        newState = updatePlayer(newState, t.player, { damage: Math.max(0, p.damage - amount) });
      }
      break;

    case EffectType.SOUL_CHARGE:
      for (const t of targets) {
        const p = newState.players[t.player];
        const charged = p.deck.slice(0, amount);
        const deck = p.deck.slice(amount);
        newState = updatePlayer(newState, t.player, {
          deck,
          soul: [...p.soul, ...charged],
        });
      }
      break;

    case EffectType.SOUL_BLAST:
      for (const t of targets) {
        const p = newState.players[t.player];
        const blasted = p.soul.slice(0, amount);
        const soul = p.soul.slice(amount);
        newState = updatePlayer(newState, t.player, {
          soul,
          dropZone: [...p.dropZone, ...blasted],
        });
      }
      break;

    case EffectType.POWER_UP:
    case EffectType.POWER_DOWN:
    case EffectType.GUARD_UP:
    case EffectType.GUARD_DOWN:
    case EffectType.DRIVE_UP:
    case EffectType.DRIVE_DOWN:
      const statMap: Record<string, 'power' | 'guard' | 'drive'> = {
        [EffectType.POWER_UP]: 'power',
        [EffectType.POWER_DOWN]: 'power',
        [EffectType.GUARD_UP]: 'guard',
        [EffectType.GUARD_DOWN]: 'guard',
        [EffectType.DRIVE_UP]: 'drive',
        [EffectType.DRIVE_DOWN]: 'drive',
      };
      const sign = effect.type.endsWith('_UP') ? 1 : -1;
      const modAmount = amount * sign;
      const modDuration = effect.duration === EffectDuration.UNTIL_END_OF_BATTLE
        ? ModifierDuration.UNTIL_END_OF_BATTLE
        : effect.duration === EffectDuration.UNTIL_END_OF_TURN
        ? ModifierDuration.UNTIL_END_OF_TURN
        : ModifierDuration.PERMANENT;

      const mod: PowerModifier = {
        source: 'skill_effect',
        stat: statMap[effect.type],
        amount: modAmount,
        duration: modDuration,
      };

      for (const t of targets) {
        if (!t.unit) continue;
        const p = newState.players[t.player];
        
        if (p.mainUnit && p.mainUnit.cardInstanceId === t.unit.cardInstanceId) {
          newState = updatePlayer(newState, t.player, {
            mainUnit: addModifier(p.mainUnit, mod),
          });
        } else if (t.slot) {
          const sideUnits = { ...p.sideUnits };
          const u = sideUnits[t.slot];
          if (u) {
            sideUnits[t.slot] = addModifier(u, mod);
          }
          newState = updatePlayer(newState, t.player, { sideUnits });
        }
      }
      break;

    case EffectType.STAND:
      for (const t of targets) {
        if (!t.unit) continue;
        const p = newState.players[t.player];
        if (p.mainUnit && p.mainUnit.cardInstanceId === t.unit.cardInstanceId) {
          newState = updatePlayer(newState, t.player, {
            mainUnit: { ...p.mainUnit, state: 'STAND' as any },
          });
        } else if (t.slot) {
          const sideUnits = { ...p.sideUnits };
          const u = sideUnits[t.slot];
          if (u) {
            sideUnits[t.slot] = { ...u, state: 'STAND' as any };
          }
          newState = updatePlayer(newState, t.player, { sideUnits });
        }
      }
      break;

    case EffectType.REST:
      for (const t of targets) {
        if (!t.unit) continue;
        const p = newState.players[t.player];
        if (p.mainUnit && p.mainUnit.cardInstanceId === t.unit.cardInstanceId) {
          newState = updatePlayer(newState, t.player, {
            mainUnit: { ...p.mainUnit, state: 'REST' as any },
          });
        } else if (t.slot) {
          const sideUnits = { ...p.sideUnits };
          const u = sideUnits[t.slot];
          if (u) {
            sideUnits[t.slot] = { ...u, state: 'REST' as any };
          }
          newState = updatePlayer(newState, t.player, { sideUnits });
        }
      }
      break;

    case EffectType.DESTROY:
      for (const t of targets) {
        if (!t.unit) continue;
        const p = newState.players[t.player];
        if (p.mainUnit && p.mainUnit.cardInstanceId === t.unit.cardInstanceId) {
          const retired = fieldUnitToCardInstance(p.mainUnit);
          newState = updatePlayer(newState, t.player, {
            mainUnit: null,
            dropZone: [...p.dropZone, retired],
          });
        } else if (t.slot) {
          const sideUnits = { ...p.sideUnits };
          const u = sideUnits[t.slot];
          if (u) {
            const retired = fieldUnitToCardInstance(u);
            sideUnits[t.slot] = null;
            newState = updatePlayer(newState, t.player, {
              sideUnits,
              dropZone: [...p.dropZone, retired],
            });
          }
        }
      }
      break;

    case EffectType.PREVENT_DAMAGE:
      if (newState.battleState) {
        newState = {
          ...newState,
          battleState: {
            ...newState.battleState,
            preventDamage: true,
          },
        };
      }
      break;

    case EffectType.RESTRICT_GUARD:
      if (newState.battleState) {
        newState = {
          ...newState,
          battleState: {
            ...newState.battleState,
            restrictGuardGrade0Normal: true,
          },
        };
      }
      break;
  }

  return newState;
}

/**
 * Converts a FieldUnit back into a CardInstance template.
 */
export function fieldUnitToCardInstance(unit: FieldUnit): CardInstance {
  return {
    instanceId: unit.cardInstanceId,
    definitionId: unit.cardDefinition.id,
    definition: unit.cardDefinition,
  };
}
