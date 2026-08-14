import type { GameState, BattleState } from './state/game-state.js';
import type { GameAction, ActionResult } from './actions/actions.js';
import type { PlayerId } from './models/player.js';
import type { CardInstance } from './models/card.js';
import type { FieldUnit } from './models/unit.js';
import { ActionType } from './actions/actions.js';
import { Phase, BattleStep } from './constants/phases.js';
import { SlotId } from './constants/zones.js';
import { BASE_DRIVE_BY_GRADE } from './constants/game-rules.js';
import { createGameState, updatePlayer, recordAction } from './state/game-state.js';
import { advancePhase, executeStandPhase, executeDrawPhase } from './systems/phase-system.js';
import { endTurn, standAllUnits } from './systems/turn-system.js';
import { validateCurrentPlayer, validatePhase, validateGameStarted, validateGameNotEnded, validateAll } from './validators/phase-validator.js';
import { validateRide } from './validators/ride-validator.js';
import { validateCall } from './validators/call-validator.js';
import { validateDeclareAttack } from './validators/attack-validator.js';
import { validateDeclareBoost } from './validators/boost-validator.js';
import { validateDeclareGuard } from './validators/guard-validator.js';
import { validateDriveCheck } from './validators/drive-check-validator.js';
import { validateResolveBattle } from './validators/resolve-battle-validator.js';
import { validateActivateSkill } from './validators/skill-validator.js';
import { activateSkill } from './systems/skill-system.js';
import { createFieldUnit, restUnit, removeModifiersByDuration, ModifierDuration } from './models/unit.js';
import { removeCard, drawFromTop } from './zones/zone-operations.js';

export type GameEventListener = (event: GameEvent) => void;

export interface GameEvent {
  readonly type: string;
  readonly state: GameState;
  readonly action?: GameAction;
  readonly details?: Record<string, unknown>;
}

export class GameEngine {
  private _state: GameState;
  private _listeners: GameEventListener[] = [];

  constructor(
    gameId: string,
    player1Name: string,
    player1Deck: CardInstance[],
    player2Name: string,
    player2Deck: CardInstance[]
  ) {
    this._state = createGameState(gameId, player1Name, player1Deck, player2Name, player2Deck);
  }

  get state(): GameState {
    return this._state;
  }

  on(listener: GameEventListener): () => void {
    this._listeners.push(listener);
    return () => {
      this._listeners = this._listeners.filter((l) => l !== listener);
    };
  }

  dispatch(action: GameAction): ActionResult {
    const result = this._processAction(action);
    if (result.success) {
      this._state = result.state;
      this._emit({ type: action.type, state: this._state, action });
    }
    return result;
  }

  private _processAction(action: GameAction): ActionResult {
    switch (action.type) {
      case ActionType.START_GAME:
        return this._startGame(action);
      case ActionType.ADVANCE_PHASE:
        return this._advancePhase(action);
      case ActionType.END_TURN:
        return this._endTurn(action);
      case ActionType.STAND_ALL:
        return this._standAll(action);
      case ActionType.DRAW_CARD:
        return this._drawCard(action);
      case ActionType.RIDE:
        return this._ride(action);
      case ActionType.SKIP_RIDE:
        return this._skipRide(action);
      case ActionType.CALL:
        return this._call(action);
      case ActionType.DECLARE_ATTACK:
        return this._declareAttack(action);
      case ActionType.DECLARE_BOOST:
        return this._declareBoost(action);
      case ActionType.DECLARE_GUARD:
        return this._declareGuard(action);
      case ActionType.NO_GUARD:
        return this._noGuard(action);
      case ActionType.DRIVE_CHECK:
        return this._driveCheck(action);
      case ActionType.RESOLVE_BATTLE:
        return this._resolveBattle(action);
      case ActionType.END_BATTLE_PHASE:
        return this._endBattlePhase(action);
      case ActionType.SOUL_CHARGE:
        return this._soulCharge(action);
      case ActionType.SOUL_BLAST:
        return this._soulBlast(action);
      case ActionType.APPLY_DAMAGE:
        return this._applyDamage(action);
      case ActionType.ACTIVATE_SKILL:
        return this._activateSkill(action as any);
      case ActionType.APPLY_HEAL:
        return this._applyHeal(action);
      default:
        return this._reject('Unknown action type: ' + (action as GameAction).type);
    }
  }

  private _startGame(_action: GameAction): ActionResult {
    if (this._state.started) {
      return this._reject('Game has already started');
    }
    let state = { ...this._state, started: true };
    state = executeStandPhase(state);
    state = { ...state, phase: Phase.DRAW };
    state = executeDrawPhase(state);
    state = { ...state, phase: Phase.RIDE };
    state = recordAction(state, 'START_GAME');
    return this._accept(state);
  }

  private _advancePhase(action: GameAction): ActionResult {
    const validation = validateAll(
      validateGameStarted(this._state),
      validateGameNotEnded(this._state),
      validateCurrentPlayer(this._state, action.player)
    );
    if (!validation.valid) return this._reject(validation.reason!);
    try {
      const newState = advancePhase(this._state);
      return this._accept(newState);
    } catch (e) {
      return this._reject((e as Error).message);
    }
  }

  private _endTurn(action: GameAction): ActionResult {
    const validation = validateAll(
      validateGameStarted(this._state),
      validateGameNotEnded(this._state),
      validateCurrentPlayer(this._state, action.player),
      validatePhase(this._state, Phase.END)
    );
    if (!validation.valid) return this._reject(validation.reason!);
    let newState = endTurn(this._state);
    newState = executeStandPhase(newState);
    newState = { ...newState, phase: Phase.DRAW };
    newState = executeDrawPhase(newState);
    newState = { ...newState, phase: Phase.RIDE };
    newState = recordAction(newState, 'END_TURN');
    return this._accept(newState);
  }

  private _standAll(action: GameAction): ActionResult {
    const validation = validateAll(
      validateGameStarted(this._state),
      validateGameNotEnded(this._state),
      validateCurrentPlayer(this._state, action.player)
    );
    if (!validation.valid) return this._reject(validation.reason!);
    const newState = standAllUnits(this._state, action.player);
    return this._accept(recordAction(newState, 'STAND_ALL'));
  }

  private _drawCard(action: GameAction & { count: number }): ActionResult {
    const validation = validateAll(
      validateGameStarted(this._state),
      validateGameNotEnded(this._state),
      validateCurrentPlayer(this._state, action.player)
    );
    if (!validation.valid) return this._reject(validation.reason!);
    let state = this._state;
    for (let i = 0; i < action.count; i++) {
      const player = state.players[action.player];
      const result = drawFromTop(player.deck);
      if (result === null) {
        return this._reject('Deck is empty â€” cannot draw');
      }
      const [newDeck, drawnCard] = result;
      state = updatePlayer(this._state, action.player, {
        deck: newDeck,
        hand: [...player.hand, drawnCard],
      });
    }
    return this._accept(recordAction(state, 'DRAW_CARD', { count: action.count }));
  }

  private _ride(action: GameAction & { cardInstanceId: string }): ActionResult {
    const validation = validateRide(this._state, action.player, action.cardInstanceId);
    if (!validation.valid) return this._reject(validation.reason!);

    const player = this._state.players[action.player];
    const [newHand, rideCard] = removeCard(player.hand, action.cardInstanceId);
    const newMainUnit = createFieldUnit(rideCard);

    let newSoul = [...player.soul];
    if (player.mainUnit) {
      newSoul = [...newSoul, fieldUnitToCardInstance(player.mainUnit)];
    }

    const newState = updatePlayer(this._state, action.player, {
      hand: newHand,
      mainUnit: newMainUnit,
      soul: newSoul,
      rideUsedThisTurn: true,
    });

    return this._accept(recordAction(newState, 'RIDE', { cardInstanceId: action.cardInstanceId }));
  }

  private _skipRide(action: GameAction): ActionResult {
    const validation = validateAll(
      validateGameStarted(this._state),
      validateGameNotEnded(this._state),
      validateCurrentPlayer(this._state, action.player),
      validatePhase(this._state, Phase.RIDE)
    );
    if (!validation.valid) return this._reject(validation.reason!);
    return this._accept(recordAction(this._state, 'SKIP_RIDE'));
  }

  private _call(action: GameAction & { cardInstanceId: string; targetSlot: SlotId }): ActionResult {
    const validation = validateCall(this._state, action.player, action.cardInstanceId, action.targetSlot);
    if (!validation.valid) return this._reject(validation.reason!);

    const player = this._state.players[action.player];
    const [newHand, callCard] = removeCard(player.hand, action.cardInstanceId);

    let newDropZone = [...player.dropZone];
    const existingUnit = player.sideUnits[action.targetSlot];
    if (existingUnit) {
      newDropZone = [...newDropZone, fieldUnitToCardInstance(existingUnit)];
    }

    const newUnit = createFieldUnit(callCard);
    const newSideUnits = { ...player.sideUnits, [action.targetSlot]: newUnit };

    const newState = updatePlayer(this._state, action.player, {
      hand: newHand,
      sideUnits: newSideUnits,
      dropZone: newDropZone,
    });

    return this._accept(recordAction(newState, 'CALL', {
      cardInstanceId: action.cardInstanceId,
      targetSlot: action.targetSlot,
    }));
  }

  private _declareAttack(action: GameAction & { attackerSlot: string; targetSlot: string }): ActionResult {
    const validation = validateDeclareAttack(this._state, action.player, action.attackerSlot, action.targetSlot);
    if (!validation.valid) return this._reject(validation.reason!);

    let state = this._state;
    const player = state.players[action.player];
    const opponentId = action.player === 'player1' ? 'player2' : 'player1';
    const opponent = state.players[opponentId];

    let attackerInstanceId = '';
    let baseDrive = 1;
    if (action.attackerSlot === 'MAIN_UNIT') {
      const unit = player.mainUnit!;
      attackerInstanceId = unit.cardInstanceId;
      baseDrive = BASE_DRIVE_BY_GRADE[unit.cardDefinition.grade] ?? 1;
      state = updatePlayer(this._state, action.player, {
        mainUnit: restUnit(unit),
      });
    } else {
      const slot = action.attackerSlot as SlotId;
      const unit = player.sideUnits[slot]!;
      attackerInstanceId = unit.cardInstanceId;
      state = updatePlayer(this._state, action.player, {
        sideUnits: { ...player.sideUnits, [slot]: restUnit(unit) },
      });
    }

    let targetInstanceId = '';
    if (action.targetSlot === 'MAIN_UNIT') {
      targetInstanceId = opponent.mainUnit!.cardInstanceId;
    } else {
      targetInstanceId = opponent.sideUnits[action.targetSlot as SlotId]!.cardInstanceId;
    }

    const attackerUnit = action.attackerSlot === 'MAIN_UNIT' ? player.mainUnit! : player.sideUnits[action.attackerSlot as SlotId]!;
    const attackerDrive = action.attackerSlot === 'MAIN_UNIT' ? baseDrive : attackerUnit.currentDrive;
    const driveCount = Math.max(0, attackerDrive + player.driveModifier);

    const battleState: BattleState = {
      step: BattleStep.SELECT_ATTACKER,
      attackingPlayer: action.player,
      attackerInstanceId,
      attackerSlot: action.attackerSlot,
      targetInstanceId,
      targetSlot: action.targetSlot,
      guardCards: [],
      totalGuardValue: 0,
      driveCheckedCards: [],
      drivesRemaining: (action.attackerSlot === 'MAIN_UNIT' || attackerDrive > 0) ? driveCount : 0,
      boostPower: 0,
      boosterInstanceId: null,
    };

    return this._accept({
      ...state,
      battleState,
    });
  }

  private _declareBoost(action: GameAction & { boosterSlot: SlotId }): ActionResult {
    const validation = validateDeclareBoost(this._state, action.player, action.boosterSlot);
    if (!validation.valid) return this._reject(validation.reason!);

    let state = this._state;
    const player = state.players[action.player];
    const booster = player.sideUnits[action.boosterSlot]!;

    const newSideUnits = { ...player.sideUnits, [action.boosterSlot]: restUnit(booster) };
    state = updatePlayer(this._state, action.player, { sideUnits: newSideUnits });

    const battleState = state.battleState!;
    const updatedBattleState: BattleState = {
      ...battleState,
      boostPower: battleState.boostPower + booster.currentPower,
      boosterInstanceId: booster.cardInstanceId,
    };

    return this._accept({
      ...state,
      battleState: updatedBattleState,
    });
  }

  private _declareGuard(action: GameAction & { cardInstanceIds: string[]; fieldGuardianSlots: SlotId[] }): ActionResult {
    const validation = validateDeclareGuard(this._state, action.player, action.cardInstanceIds, action.fieldGuardianSlots);
    if (!validation.valid) return this._reject(validation.reason!);

    let state = this._state;
    const defenderId = action.player;
    const defender = state.players[defenderId];

    let additionalGuardValue = 0;
    let newHand = [...defender.hand];
    let newGuardianZone = [...defender.guardianZone];
    const guardCards: CardInstance[] = [];

    for (const cid of action.cardInstanceIds) {
      const [handAfterRemove, card] = removeCard(newHand, cid);
      newHand = handAfterRemove;
      newGuardianZone = [...newGuardianZone, card];
      guardCards.push(card);
      additionalGuardValue += card.definition.guard;
    }

    const newSideUnits = { ...defender.sideUnits };
    for (const slot of action.fieldGuardianSlots) {
      const unit = newSideUnits[slot]!;
      newSideUnits[slot] = restUnit(unit);
      additionalGuardValue += unit.cardDefinition.guard;
    }

    state = updatePlayer(this._state, defenderId, {
      hand: newHand,
      guardianZone: newGuardianZone,
      sideUnits: newSideUnits,
    });

    const bs = state.battleState!;
    const nextStep = bs.drivesRemaining > 0 ? BattleStep.DRIVE_CHECK : BattleStep.BATTLE_CALCULATION;

    const updatedBattleState: BattleState = {
      ...bs,
      step: nextStep,
      guardCards: [...bs.guardCards, ...guardCards],
      totalGuardValue: bs.totalGuardValue + additionalGuardValue,
    };

    return this._accept({
      ...state,
      battleState: updatedBattleState,
    });
  }

  private _noGuard(action: GameAction): ActionResult {
    const validation = validateDeclareGuard(this._state, action.player, [], []);
    if (!validation.valid) return this._reject(validation.reason!);

    const bs = this._state.battleState!;
    const nextStep = bs.drivesRemaining > 0 ? BattleStep.DRIVE_CHECK : BattleStep.BATTLE_CALCULATION;

    const updatedBattleState: BattleState = {
      ...bs,
      step: nextStep,
    };

    return this._accept({
      ...this._state,
      battleState: updatedBattleState,
    });
  }

  private _driveCheck(action: GameAction): ActionResult {
    const validation = validateDriveCheck(this._state, action.player);
    if (!validation.valid) return this._reject(validation.reason!);

    let state = this._state;
    const player = state.players[action.player];

    const result = drawFromTop(player.deck);
    if (!result) return this._reject('Deck is empty during Drive Check');

    const [newDeck, card] = result;
    const newHand = [...player.hand, card];

    state = updatePlayer(this._state, action.player, {
      deck: newDeck,
      hand: newHand,
    });

    const bs = state.battleState!;
    const newDrivesRemaining = bs.drivesRemaining - 1;
    const nextStep = newDrivesRemaining <= 0 ? BattleStep.BATTLE_CALCULATION : BattleStep.DRIVE_CHECK;

    const updatedBattleState: BattleState = {
      ...bs,
      step: nextStep,
      drivesRemaining: newDrivesRemaining,
      driveCheckedCards: [...bs.driveCheckedCards, card],
    };

    return this._accept({
      ...state,
      battleState: updatedBattleState,
    });
  }

  private _resolveBattle(action: GameAction): ActionResult {
    const validation = validateResolveBattle(this._state, action.player);
    if (!validation.valid) return this._reject(validation.reason!);

    let state = this._state;
    const bs = state.battleState!;
    const attackerPlayer = state.players[bs.attackingPlayer];
    const defenderId = bs.attackingPlayer === 'player1' ? 'player2' : 'player1';
    const defender = state.players[defenderId];

    let attackerPower = 0;
    if (bs.attackerSlot === 'MAIN_UNIT') {
      attackerPower = attackerPlayer.mainUnit!.currentPower;
    } else {
      attackerPower = attackerPlayer.sideUnits[bs.attackerSlot as SlotId]!.currentPower;
    }

    let targetPower = 0;
    if (bs.targetSlot === 'MAIN_UNIT') {
      targetPower = defender.mainUnit!.currentPower;
    } else {
      targetPower = defender.sideUnits[bs.targetSlot as SlotId]!.currentPower;
    }

    const totalAttack = attackerPower + bs.boostPower;
    const totalDefense = targetPower + bs.totalGuardValue;
    const damage = bs.preventDamage ? 0 : totalAttack - totalDefense;

    if (damage > 0) {
      if (bs.targetSlot === 'MAIN_UNIT') {
        state = updatePlayer(state, defenderId, {
          damage: defender.damage + damage,
        });
      } else {
        const targetSlot = bs.targetSlot as SlotId;
        const destroyedUnit = defender.sideUnits[targetSlot]!;
        state = updatePlayer(state, defenderId, {
          sideUnits: { ...defender.sideUnits, [targetSlot]: null },
          dropZone: [...defender.dropZone, fieldUnitToCardInstance(destroyedUnit)],
        });
      }
    }

    const defState = state.players[defenderId];
    const newDropZone = [...defState.dropZone, ...defState.guardianZone];

    state = updatePlayer(state, defenderId, {
      guardianZone: [],
      dropZone: newDropZone,
    });

    // Clear UNTIL_END_OF_BATTLE modifiers for both players
    for (const pid of ['player1', 'player2'] as PlayerId[]) {
      const p = state.players[pid];
      let mainUnit = p.mainUnit;
      if (mainUnit) mainUnit = removeModifiersByDuration(mainUnit, ModifierDuration.UNTIL_END_OF_BATTLE);
      const sideUnits = { ...p.sideUnits };
      for (const slot of Object.values(SlotId)) {
        const u = sideUnits[slot];
        if (u) sideUnits[slot] = removeModifiersByDuration(u, ModifierDuration.UNTIL_END_OF_BATTLE);
      }
      state = updatePlayer(state, pid, { mainUnit, sideUnits });
    }

    return this._accept({
      ...state,
      battleState: null,
    });
  }

  private _endBattlePhase(action: GameAction): ActionResult {
    const validation = validateAll(
      validateGameStarted(this._state),
      validateGameNotEnded(this._state),
      validateCurrentPlayer(this._state, action.player),
      validatePhase(this._state, Phase.BATTLE)
    );
    if (!validation.valid) return this._reject(validation.reason!);

    const newState = advancePhase(this._state);
    return this._accept(newState);
  }

  private _soulCharge(action: GameAction & { count: number }): ActionResult {
    const validation = validateAll(
      validateGameStarted(this._state),
      validateGameNotEnded(this._state),
      validateCurrentPlayer(this._state, action.player)
    );
    if (!validation.valid) return this._reject(validation.reason!);

    let state = this._state;
    for (let i = 0; i < action.count; i++) {
      const player = state.players[action.player];
      const result = drawFromTop(player.deck);
      if (result === null) {
        break;
      }
      const [newDeck, chargedCard] = result;
      state = updatePlayer(this._state, action.player, {
        deck: newDeck,
        soul: [...player.soul, chargedCard],
      });
    }
    return this._accept(recordAction(state, 'SOUL_CHARGE', { count: action.count }));
  }

  private _soulBlast(action: GameAction & { count: number; cardInstanceIds: string[] }): ActionResult {
    const validation = validateAll(
      validateGameStarted(this._state),
      validateGameNotEnded(this._state),
      validateCurrentPlayer(this._state, action.player)
    );
    if (!validation.valid) return this._reject(validation.reason!);

    const player = this._state.players[action.player];
    if (player.soul.length < action.count) {
      return this._reject('Insufficient soul cards. Need ' + action.count + ', have ' + player.soul.length);
    }
    if (action.cardInstanceIds.length !== action.count) {
      return this._reject('Must specify exactly ' + action.count + ' card(s) to blast');
    }

    let newSoul = [...player.soul];
    let newDropZone = [...player.dropZone];

    for (const instanceId of action.cardInstanceIds) {
      const idx = newSoul.findIndex((c) => c.instanceId === instanceId);
      if (idx === -1) {
        return this._reject('Card ' + instanceId + ' not found in soul');
      }
      const blasted = newSoul[idx];
      newSoul = [...newSoul.slice(0, idx), ...newSoul.slice(idx + 1)];
      newDropZone = [...newDropZone, blasted];
    }

    const newState = updatePlayer(this._state, action.player, {
      soul: newSoul,
      dropZone: newDropZone,
    });
    return this._accept(recordAction(newState, 'SOUL_BLAST', { count: action.count }));
  }

  private _applyDamage(action: GameAction & { targetPlayer: PlayerId; amount: number }): ActionResult {
    const validation = validateAll(
      validateGameStarted(this._state),
      validateGameNotEnded(this._state)
    );
    if (!validation.valid) return this._reject(validation.reason!);

    const target = this._state.players[action.targetPlayer];
    const newState = updatePlayer(this._state, action.targetPlayer, {
      damage: target.damage + action.amount,
    });
    return this._accept(recordAction(newState, 'APPLY_DAMAGE', {
      targetPlayer: action.targetPlayer,
      amount: action.amount,
    }));
  }

  private _applyHeal(action: GameAction & { targetPlayer: PlayerId; amount: number }): ActionResult {
    const validation = validateAll(
      validateGameStarted(this._state),
      validateGameNotEnded(this._state)
    );
    if (!validation.valid) return this._reject(validation.reason!);

    const target = this._state.players[action.targetPlayer];
    const newDamage = Math.max(0, target.damage - action.amount);
    const newState = updatePlayer(this._state, action.targetPlayer, {
      damage: newDamage,
    });
    return this._accept(recordAction(newState, 'APPLY_HEAL', {
      targetPlayer: action.targetPlayer,
      amount: action.amount,
      previousDamage: target.damage,
      newDamage,
    }));
  }

  private _activateSkill(action: GameAction & { cardInstanceId: string; skillId: string; targetInstanceIds?: string[]; targetSlot?: SlotId }): ActionResult {
    const validation = validateActivateSkill(this._state, action.player, action.cardInstanceId, action.skillId);
    if (!validation.valid) return this._reject(validation.reason!);

    const result = activateSkill(this._state, action.player, action.cardInstanceId, action.skillId, action.targetInstanceIds, action.targetSlot);
    if (!result.success) {
      return this._reject(result.error!);
    }
    return this._accept(result.state);
  }

  private _accept(state: GameState): ActionResult {
    return { success: true, state };
  }

  private _reject(error: string): ActionResult {
    return { success: false, state: this._state, error };
  }

  private _emit(event: GameEvent): void {
    for (const listener of this._listeners) {
      listener(event);
    }
  }
}

function fieldUnitToCardInstance(fieldUnit: FieldUnit): CardInstance {
  return {
    instanceId: fieldUnit.cardInstanceId,
    definitionId: fieldUnit.cardDefinition.id,
    definition: fieldUnit.cardDefinition,
  };
}

