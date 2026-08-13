import { describe, it, expect, beforeEach } from 'vitest';
import { createStartedEngine, makeGrade0Card, makeGrade1Card, makeGrade2Card, makeGrade3Card } from './helpers/test-utils';
import { ActionType, createCardInstance, _resetInstanceCounter, updatePlayer, Phase, SlotId, UnitState, BattleStep } from '../src/index';
import { createFieldUnit } from '../src/models/unit';

describe('Battle Core Gameplay Mechanics', () => {
  beforeEach(() => {
    _resetInstanceCounter();
  });

  it('should declare attack, boost, guard, drive check, and resolve battle successfully', () => {
    const engine = createStartedEngine();

    engine.dispatch({ type: ActionType.SKIP_RIDE, player: 'player1' });
    engine.dispatch({ type: ActionType.ADVANCE_PHASE, player: 'player1' });
    engine.dispatch({ type: ActionType.ADVANCE_PHASE, player: 'player1' });
    expect(engine.state.phase).toBe(Phase.BATTLE);

    const p1_main = createFieldUnit(createCardInstance(makeGrade3Card({ id: 'p1_main' })));
    const p1_booster = createFieldUnit(createCardInstance(makeGrade1Card({ id: 'p1_booster', power: 5 })));
    const p2_main = createFieldUnit(createCardInstance(makeGrade3Card({ id: 'p2_main', power: 11 })));
    const p2_guard_card = createCardInstance(makeGrade1Card({ id: 'p2_guard', guard: 10 }));

    Object.defineProperty(engine, '_state', {
      value: {
        ...engine.state,
        players: {
          ...engine.state.players,
          player1: {
            ...engine.state.players.player1,
            mainUnit: p1_main,
            sideUnits: {
              ...engine.state.players.player1.sideUnits,
              [SlotId.BACK_MID]: p1_booster,
            },
          },
          player2: {
            ...engine.state.players.player2,
            mainUnit: p2_main,
            hand: [p2_guard_card],
          },
        },
      },
      writable: true,
    });

    let result = engine.dispatch({
      type: ActionType.DECLARE_ATTACK,
      player: 'player1',
      attackerSlot: 'MAIN_UNIT',
      targetSlot: 'MAIN_UNIT',
    });
    expect(result.success).toBe(true);
    expect(engine.state.battleState).not.toBeNull();
    expect(engine.state.players.player1.mainUnit!.state).toBe(UnitState.REST);

    result = engine.dispatch({
      type: ActionType.DECLARE_BOOST,
      player: 'player1',
      boosterSlot: SlotId.BACK_MID,
    });
    expect(result.success).toBe(true);
    expect(engine.state.battleState!.boostPower).toBe(5);
    expect(engine.state.players.player1.sideUnits[SlotId.BACK_MID]!.state).toBe(UnitState.REST);

    result = engine.dispatch({
      type: ActionType.DECLARE_GUARD,
      player: 'player2',
      cardInstanceIds: [p2_guard_card.instanceId],
      fieldGuardianSlots: [],
    });
    expect(result.success).toBe(true);
    expect(engine.state.battleState!.totalGuardValue).toBe(10);
    expect(engine.state.players.player2.guardianZone.length).toBe(1);

    expect(engine.state.battleState!.drivesRemaining).toBe(2);
    result = engine.dispatch({ type: ActionType.DRIVE_CHECK, player: 'player1' });
    expect(result.success).toBe(true);
    expect(engine.state.battleState!.drivesRemaining).toBe(1);

    result = engine.dispatch({ type: ActionType.DRIVE_CHECK, player: 'player1' });
    expect(result.success).toBe(true);
    expect(engine.state.battleState!.drivesRemaining).toBe(0);

    result = engine.dispatch({ type: ActionType.RESOLVE_BATTLE, player: 'player1' });
    expect(result.success).toBe(true);
    expect(engine.state.players.player2.damage).toBe(0);
    expect(engine.state.players.player2.guardianZone.length).toBe(0);
    expect(engine.state.players.player2.dropZone.some(c => c.instanceId === p2_guard_card.instanceId)).toBe(true);
    expect(engine.state.battleState).toBeNull();
  });

  it('should successfully defeat side units and retire them to Drop Zone', () => {
    const engine = createStartedEngine();

    engine.dispatch({ type: ActionType.SKIP_RIDE, player: 'player1' });
    engine.dispatch({ type: ActionType.ADVANCE_PHASE, player: 'player1' });
    engine.dispatch({ type: ActionType.ADVANCE_PHASE, player: 'player1' });

    const p1_main = createFieldUnit(createCardInstance(makeGrade3Card({ id: 'p1_main', power: 15 })));
    const p2_side = createFieldUnit(createCardInstance(makeGrade2Card({ id: 'p2_side', power: 10 })));

    Object.defineProperty(engine, '_state', {
      value: {
        ...engine.state,
        players: {
          ...engine.state.players,
          player1: {
            ...engine.state.players.player1,
            mainUnit: p1_main,
          },
          player2: {
            ...engine.state.players.player2,
            sideUnits: {
              ...engine.state.players.player2.sideUnits,
              [SlotId.FRONT_LEFT]: p2_side,
            },
          },
        },
      },
      writable: true,
    });

    engine.dispatch({
      type: ActionType.DECLARE_ATTACK,
      player: 'player1',
      attackerSlot: 'MAIN_UNIT',
      targetSlot: SlotId.FRONT_LEFT,
    });

    engine.dispatch({
      type: ActionType.NO_GUARD,
      player: 'player2',
    });

    engine.dispatch({ type: ActionType.DRIVE_CHECK, player: 'player1' });
    engine.dispatch({ type: ActionType.DRIVE_CHECK, player: 'player1' });

    const result = engine.dispatch({ type: ActionType.RESOLVE_BATTLE, player: 'player1' });
    expect(result.success).toBe(true);
    expect(engine.state.players.player2.sideUnits[SlotId.FRONT_LEFT]).toBeNull();
    expect(engine.state.players.player2.dropZone.some(c => c.definitionId === 'p2_side')).toBe(true);
  });

  it('should restrict G2 guarding to Front Unit attacks only', () => {
    const engine = createStartedEngine();

    engine.dispatch({ type: ActionType.SKIP_RIDE, player: 'player1' });
    engine.dispatch({ type: ActionType.ADVANCE_PHASE, player: 'player1' });
    engine.dispatch({ type: ActionType.ADVANCE_PHASE, player: 'player1' });

    const p1_main = createFieldUnit(createCardInstance(makeGrade3Card({ id: 'p1_main' })));
    const p2_main = createFieldUnit(createCardInstance(makeGrade3Card({ id: 'p2_main' })));
    const p2_g2_unit = createFieldUnit(createCardInstance(makeGrade2Card({ id: 'p2_g2', guard: 5 })));

    Object.defineProperty(engine, '_state', {
      value: {
        ...engine.state,
        players: {
          ...engine.state.players,
          player1: {
            ...engine.state.players.player1,
            mainUnit: p1_main,
          },
          player2: {
            ...engine.state.players.player2,
            mainUnit: p2_main,
            sideUnits: {
              ...engine.state.players.player2.sideUnits,
              [SlotId.FRONT_LEFT]: p2_g2_unit,
            },
          },
        },
      },
      writable: true,
    });

    engine.dispatch({
      type: ActionType.DECLARE_ATTACK,
      player: 'player1',
      attackerSlot: 'MAIN_UNIT',
      targetSlot: 'MAIN_UNIT',
    });

    const result = engine.dispatch({
      type: ActionType.DECLARE_GUARD,
      player: 'player2',
      cardInstanceIds: [],
      fieldGuardianSlots: [SlotId.FRONT_LEFT],
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain('Grade 2 units from the field cannot defend the Main Unit');
  });

  it('should verify Emperor Zone properties', () => {
    const engine = createStartedEngine();
    const emperorCard = createCardInstance(makeGrade0Card({ id: 'emperor_card', type: 'EMPEROR' as any }));

    Object.defineProperty(engine, '_state', {
      value: {
        ...engine.state,
        players: {
          ...engine.state.players,
          player1: {
            ...engine.state.players.player1,
            emperorZone: emperorCard,
          },
        },
      },
      writable: true,
    });

    expect(engine.state.players.player1.emperorZone).not.toBeNull();
    expect(engine.state.players.player1.emperorZone!.definition.type).toBe('EMPEROR');
  });
});
