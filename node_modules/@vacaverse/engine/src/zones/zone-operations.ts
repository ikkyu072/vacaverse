// Zone Operations — GAME_SPEC §31
// Pure functions for card collection manipulation.

import type { CardInstance } from '../models/card.js';

export function addCard(zone: CardInstance[], card: CardInstance): CardInstance[] {
  return [...zone, card];
}

export function addCardToTop(zone: CardInstance[], card: CardInstance): CardInstance[] {
  return [card, ...zone];
}

export function removeCard(zone: CardInstance[], instanceId: string): [CardInstance[], CardInstance] {
  const index = zone.findIndex((c) => c.instanceId === instanceId);
  if (index === -1) throw new Error(`Card "${instanceId}" not found in zone`);
  const card = zone[index];
  return [[...zone.slice(0, index), ...zone.slice(index + 1)], card];
}

export function peekTop(zone: CardInstance[]): CardInstance | null {
  return zone.length > 0 ? zone[0] : null;
}

export function drawFromTop(zone: CardInstance[]): [CardInstance[], CardInstance] | null {
  if (zone.length === 0) return null;
  return [zone.slice(1), zone[0]];
}

export function drawMultipleFromTop(zone: CardInstance[], count: number): [CardInstance[], CardInstance[]] {
  const actual = Math.min(count, zone.length);
  return [zone.slice(actual), zone.slice(0, actual)];
}

export function shuffle(zone: CardInstance[]): CardInstance[] {
  const s = [...zone];
  for (let i = s.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [s[i], s[j]] = [s[j], s[i]];
  }
  return s;
}

export function hasCard(zone: CardInstance[], instanceId: string): boolean {
  return zone.some((c) => c.instanceId === instanceId);
}

export function getCount(zone: CardInstance[]): number {
  return zone.length;
}

export function findCard(zone: CardInstance[], instanceId: string): CardInstance | null {
  return zone.find((c) => c.instanceId === instanceId) ?? null;
}

export function moveCard(from: CardInstance[], to: CardInstance[], instanceId: string): [CardInstance[], CardInstance[]] {
  const [newFrom, card] = removeCard(from, instanceId);
  return [newFrom, addCard(to, card)];
}
