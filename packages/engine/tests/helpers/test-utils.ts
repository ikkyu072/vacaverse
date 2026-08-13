// Test utilities for card/deck creation and engine initialization

import {
  GameEngine,
  CardDefinition,
  CardType,
  Grade,
  CardInstance,
  createCardInstance,
  _resetInstanceCounter,
  ActionType,
} from '../../src/index';

export function makeGrade0Card(overrides?: Partial<CardDefinition>): CardDefinition {
  return {
    id: 'test_g0',
    name: 'Test Grade 0',
    type: CardType.UNIT,
    grade: Grade.GRADE_0,
    power: 5,
    guard: 5,
    drive: 1,
    clan: 'TEST',
    race: 'Test',
    image: '',
    quantity: 4,
    skills: [],
    ...overrides,
  };
}

export function makeGrade1Card(overrides?: Partial<CardDefinition>): CardDefinition {
  return {
    id: 'test_g1',
    name: 'Test Grade 1',
    type: CardType.UNIT,
    grade: Grade.GRADE_1,
    power: 8,
    guard: 5,
    drive: 1,
    clan: 'TEST',
    race: 'Test',
    image: '',
    quantity: 10,
    skills: [],
    ...overrides,
  };
}

export function makeGrade2Card(overrides?: Partial<CardDefinition>): CardDefinition {
  return {
    id: 'test_g2',
    name: 'Test Grade 2',
    type: CardType.UNIT,
    grade: Grade.GRADE_2,
    power: 10,
    guard: 5,
    drive: 1,
    clan: 'TEST',
    race: 'Test',
    image: '',
    quantity: 10,
    skills: [],
    ...overrides,
  };
}

export function makeGrade3Card(overrides?: Partial<CardDefinition>): CardDefinition {
  return {
    id: 'test_g3',
    name: 'Test Grade 3',
    type: CardType.UNIT,
    grade: Grade.GRADE_3,
    power: 12,
    guard: 0,
    drive: 2,
    clan: 'TEST',
    race: 'Test',
    image: '',
    quantity: 6,
    skills: [],
    ...overrides,
  };
}

export function makeTestDeck(size: number = 20): CardInstance[] {
  const cards: CardInstance[] = [];
  const definitions = [
    makeGrade0Card({ id: 'deck_g0' }),
    makeGrade1Card({ id: 'deck_g1' }),
    makeGrade2Card({ id: 'deck_g2' }),
    makeGrade3Card({ id: 'deck_g3' }),
  ];

  for (let i = 0; i < size; i++) {
    const def = { ...definitions[i % definitions.length], id: "deck_" + i };
    cards.push(createCardInstance(def));
  }

  return cards;
}

export function createTestEngine(): GameEngine {
  _resetInstanceCounter();
  const deck1 = makeTestDeck(20);
  const deck2 = makeTestDeck(20);
  return new GameEngine('test-game', 'Player 1', deck1, 'Player 2', deck2);
}

export function createStartedEngine(): GameEngine {
  const engine = createTestEngine();
  engine.dispatch({ type: ActionType.START_GAME, player: 'player1' });
  return engine;
}
