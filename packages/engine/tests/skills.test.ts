import { describe, it, expect, beforeEach } from 'vitest';
import {
  ActionType,
  createCardInstance,
  _resetInstanceCounter,
  updatePlayer,
  validateDeckDefinitions,
  buildDeckFromDefinitions,
  registerSkill,
  validateActivateSkill,
  activateSkill,
  CardType,
  Grade,
  SkillTiming,
  EffectType,
  EffectDuration,
  TargetType,
  ConditionType,
} from '../src/index';
import { createFieldUnit, ModifierDuration } from '../src/models/unit';
import { createStartedEngine } from './helpers/test-utils';

describe('Deck composition validator', () => {
  beforeEach(() => {
    _resetInstanceCounter();
  });

  it('should validate a correct 50-card deck', () => {
    const definitions = [
      { id: 'emp', name: 'Ashoka', type: CardType.EMPEROR, grade: Grade.GRADE_0, power: 0, guard: 0, drive: 0, clan: '', race: '', image: '', quantity: 1, skills: [] },
      { id: 'ev', name: 'Study', type: CardType.EVENT, grade: Grade.GRADE_0, power: 0, guard: 0, drive: 0, clan: '', race: '', image: '', quantity: 3, skills: [] },
      { id: 'g0q', name: 'Novice', type: CardType.QUICK_UNIT, grade: Grade.GRADE_0, power: 5000, guard: 10000, drive: 1, clan: '', race: '', image: '', quantity: 16, skills: [] },
      { id: 'g0n', name: 'Dog', type: CardType.UNIT, grade: Grade.GRADE_0, power: 6000, guard: 5000, drive: 1, clan: '', race: '', image: '', quantity: 4, skills: [] },
      { id: 'g1', name: 'Scholar', type: CardType.UNIT, grade: Grade.GRADE_1, power: 8000, guard: 5000, drive: 1, clan: '', race: '', image: '', quantity: 10, skills: [] },
      { id: 'g2', name: 'Guardian', type: CardType.UNIT, grade: Grade.GRADE_2, power: 10000, guard: 5000, drive: 1, clan: '', race: '', image: '', quantity: 10, skills: [] },
      { id: 'g3', name: 'Priest', type: CardType.UNIT, grade: Grade.GRADE_3, power: 12000, guard: 0, drive: 2, clan: '', race: '', image: '', quantity: 6, skills: [] }
    ];

    const check = validateDeckDefinitions(definitions);
    expect(check.valid).toBe(true);

    const instances = buildDeckFromDefinitions(definitions);
    expect(instances.length).toBe(50);
  });

  it('should reject invalid deck counts', () => {
    const definitions = [
      { id: 'emp', name: 'Ashoka', type: CardType.EMPEROR, grade: Grade.GRADE_0, power: 0, guard: 0, drive: 0, clan: '', race: '', image: '', quantity: 1, skills: [] }
    ];
    const check = validateDeckDefinitions(definitions);
    expect(check.valid).toBe(false);
    expect(check.reason).toContain('Deck must contain exactly 50 cards');
  });
});

describe('Skill conditions, cost, and activation', () => {
  beforeEach(() => {
    _resetInstanceCounter();
    registerSkill({
      id: 'test_skill_draw',
      name: 'Draw 1 card',
      description: 'Draw 1 card by soul blasting 1',
      timing: SkillTiming.MAIN_PHASE,
      condition: {
        type: ConditionType.SOUL_COUNT,
        value: 1,
        operator: 'gte'
      },
      cost: {
        soulBlast: 1
      },
      effects: [
        {
          type: EffectType.DRAW,
          target: { type: TargetType.PLAYER },
          amount: 1,
          duration: EffectDuration.INSTANT
        }
      ],
      usesPerTurn: 1
    });

    registerSkill({
      id: 'test_skill_power_up',
      name: 'Power up self',
      description: 'Retire self to power up Main Unit',
      timing: SkillTiming.MAIN_PHASE,
      condition: null,
      cost: {
        retireSelf: true
      },
      effects: [
        {
          type: EffectType.POWER_UP,
          target: { type: TargetType.MAIN_UNIT },
          amount: 5000,
          duration: EffectDuration.UNTIL_END_OF_TURN
        }
      ],
      usesPerTurn: null
    });
  });

  it('should validate and execute skill with soul blast cost and draw effect', () => {
    const engine = createStartedEngine();
    const activeCard = createCardInstance({ id: 'dummy', name: 'Dummy', type: CardType.UNIT, grade: Grade.GRADE_1, power: 8, guard: 5, drive: 1, clan: '', race: '', image: '', quantity: 1, skills: ['test_skill_draw'] });

    // Place activeCard in player's hand and add a card to soul to meet condition/cost
    const testSoulCard = createCardInstance({ id: 'soul_c', name: 'Soul card', type: CardType.UNIT, grade: Grade.GRADE_0, power: 5, guard: 5, drive: 1, clan: '', race: '', image: '', quantity: 1, skills: [] });
    
    Object.defineProperty(engine, '_state', {
      value: updatePlayer(engine.state, 'player1', {
        hand: [...engine.state.players.player1.hand, activeCard],
        soul: [testSoulCard]
      }),
      writable: true
    });

    const valResult = validateActivateSkill(engine.state, 'player1', activeCard.instanceId, 'test_skill_draw');
    expect(valResult.valid).toBe(true);

    const dispatchResult = engine.dispatch({
      type: ActionType.ACTIVATE_SKILL,
      player: 'player1',
      cardInstanceId: activeCard.instanceId,
      skillId: 'test_skill_draw'
    });

    expect(dispatchResult.success).toBe(true);
    expect(engine.state.players.player1.soul.length).toBe(0); // Blasted
    expect(engine.state.players.player1.dropZone.some(c => c.instanceId === testSoulCard.instanceId)).toBe(true); // Blasted to drop
  });

  it('should execute self-retire cost and power-up effect', () => {
    const engine = createStartedEngine();
    const mainUnit = createFieldUnit(createCardInstance({ id: 'main', name: 'Main Unit', type: CardType.UNIT, grade: Grade.GRADE_0, power: 5000, guard: 5000, drive: 1, clan: '', race: '', image: '', quantity: 1, skills: [] }));
    const sideUnit = createFieldUnit(createCardInstance({ id: 'retire_me', name: 'Retire Me', type: CardType.UNIT, grade: Grade.GRADE_1, power: 8000, guard: 5000, drive: 1, clan: '', race: '', image: '', quantity: 1, skills: ['test_skill_power_up'] }));

    Object.defineProperty(engine, '_state', {
      value: updatePlayer(engine.state, 'player1', {
        mainUnit,
        sideUnits: {
          ...engine.state.players.player1.sideUnits,
          FRONT_LEFT: sideUnit
        }
      }),
      writable: true
    });

    const dispatchResult = engine.dispatch({
      type: ActionType.ACTIVATE_SKILL,
      player: 'player1',
      cardInstanceId: sideUnit.cardInstanceId,
      skillId: 'test_skill_power_up'
    });

    expect(dispatchResult.success).toBe(true);
    expect(engine.state.players.player1.sideUnits.FRONT_LEFT).toBeNull(); // Retired
    expect(engine.state.players.player1.mainUnit!.currentPower).toBe(10000); // 5000 base + 5000 mod
  });
});
