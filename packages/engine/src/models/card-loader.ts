import { CardDefinition, CardInstance, CardType, Grade, createCardInstance } from './card.js';

/**
 * Validates whether a given list of card definitions forms a valid 50-card VācāVerse deck.
 */
export function validateDeckDefinitions(definitions: CardDefinition[]): { valid: boolean; reason?: string } {
  let totalCards = 0;
  let emperorCount = 0;
  let eventCount = 0;
  let g0QuickUnitCount = 0;
  let g0NormalUnitCount = 0;
  let g1Count = 0;
  let g2Count = 0;
  let g3Count = 0;

  for (const def of definitions) {
    const qty = def.quantity || 1;
    totalCards += qty;

    if (def.type === CardType.EMPEROR) {
      emperorCount += qty;
    } else if (def.type === CardType.EVENT || def.type === CardType.QUICK_EVENT) {
      eventCount += qty;
    } else if (def.grade === Grade.GRADE_0) {
      if (def.type === CardType.QUICK_UNIT) {
        g0QuickUnitCount += qty;
      } else {
        g0NormalUnitCount += qty;
      }
    } else if (def.grade === Grade.GRADE_1) {
      g1Count += qty;
    } else if (def.grade === Grade.GRADE_2) {
      g2Count += qty;
    } else if (def.grade === Grade.GRADE_3) {
      g3Count += qty;
    }
  }

  if (totalCards !== 50) {
    return { valid: false, reason: `Deck must contain exactly 50 cards, but has ${totalCards}` };
  }
  if (emperorCount !== 1) {
    return { valid: false, reason: `Deck must contain exactly 1 Emperor, but has ${emperorCount}` };
  }
  if (eventCount !== 3) {
    return { valid: false, reason: `Deck must contain exactly 3 Events, but has ${eventCount}` };
  }
  if (g0QuickUnitCount !== 16) {
    return { valid: false, reason: `Deck must contain exactly 16 Grade 0 Quick Units, but has ${g0QuickUnitCount}` };
  }
  if (g0NormalUnitCount !== 4) {
    return { valid: false, reason: `Deck must contain exactly 4 Grade 0 Normal Units, but has ${g0NormalUnitCount}` };
  }
  if (g1Count !== 10) {
    return { valid: false, reason: `Deck must contain exactly 10 Grade 1 cards, but has ${g1Count}` };
  }
  if (g2Count !== 10) {
    return { valid: false, reason: `Deck must contain exactly 10 Grade 2 cards, but has ${g2Count}` };
  }
  if (g3Count !== 6) {
    return { valid: false, reason: `Deck must contain exactly 6 Grade 3 cards, but has ${g3Count}` };
  }

  return { valid: true };
}

/**
 * Helper to build a deck of 50 CardInstances from an array of CardDefinitions.
 */
export function buildDeckFromDefinitions(definitions: CardDefinition[]): CardInstance[] {
  const validation = validateDeckDefinitions(definitions);
  if (!validation.valid) {
    throw new Error(`Invalid deck composition: ${validation.reason}`);
  }

  const deck: CardInstance[] = [];
  for (const def of definitions) {
    const qty = def.quantity || 1;
    for (let i = 0; i < qty; i++) {
      deck.push(createCardInstance(def));
    }
  }
  return deck;
}
