import type { RankEffect } from './rank-effects';
import { PLAYER_SLOT_LAYOUT, type SlotKind } from './slots';

/**
 * Altar boons (odd/tasks/altar-boons.md S2): a run-long upgrade picked at an
 * altar. A slot boon folds one rank effect into the move of its slot
 * (core/rank-effects.ts `playerMove`), only where that changes the move; a
 * mechanic boon hooks one player action instead. All numbers are provisional
 * until the balance pass.
 */
export const BOON_IDS = [
  'embers',
  'echo',
  'chain-spark',
  'seal',
  'shards',
  'seeker',
  'aftershock',
  'flurry',
  'sap',
  'phantom-riposte',
  'ember-trail',
  'detonation',
  'keen-counter',
] as const;
export type BoonId = (typeof BOON_IDS)[number];

export type BoonDef = { id: BoonId } & (
  | { slots: readonly SlotKind[]; effect: RankEffect }
  | { mechanic: 'riposte' | 'trail' | 'detonation' | 'counter' }
);

const slot = (id: BoonId, slots: readonly SlotKind[], effect: RankEffect): BoonDef => ({ id, slots, effect });
const mechanic = (id: BoonId, kind: 'riposte' | 'trail' | 'detonation' | 'counter'): BoonDef => ({ id, mechanic: kind });
const ANY: readonly SlotKind[] = PLAYER_SLOT_LAYOUT;

export const BOONS: Readonly<Record<BoonId, BoonDef>> = {
  embers: slot('embers', ['fast'], { kind: 'dot', dot: 'burn', chance: 0.25 }),
  echo: slot('echo', ['heavy'], { kind: 'zone', at: 'impact', power: 20, radius: 22, lifetimeMs: 1200, every: 400 }),
  'chain-spark': slot('chain-spark', ['fast'], { kind: 'chain', share: 0.4, range: 90 }),
  seal: slot('seal', ['heavy'], { kind: 'mark', share: 0.5, delayMs: 1200 }),
  shards: slot('shards', ANY, { kind: 'split', count: 2, share: 0.35 }),
  seeker: slot('seeker', ANY, { kind: 'homing', degPerSec: 180 }),
  aftershock: slot('aftershock', ['area'], { kind: 'zone', at: 'self', power: 30, radius: 84, lifetimeMs: 150, delayMs: 200 }),
  flurry: slot('flurry', ANY, { kind: 'hits', add: 1 }),
  // Fast only (owner, 2026-12-25): on heavy or area it let a drain build out-heal cards (tests/sim/degenerate-builds.test.ts).
  sap: slot('sap', ['fast'], { kind: 'weaken', factor: 0.75, durationMs: 3000 }),
  'phantom-riposte': mechanic('phantom-riposte', 'riposte'),
  'ember-trail': mechanic('ember-trail', 'trail'),
  detonation: mechanic('detonation', 'detonation'),
  'keen-counter': mechanic('keen-counter', 'counter'),
};

/** Cards of one altar offer (fewer when fewer are eligible). */
export const BOON_OFFER_SIZE = 3;

/** Slot boons one slot holds at most. */
export const BOONS_PER_SLOT = 2;

/** How close to an altar (px, centre to centre) the player can use it (a floor event's touch radius). */
export const ALTAR_REACH = 26;

/** The mechanic boons' own numbers. */
export const BOON_MECHANICS = {
  /** A perfect dodge's homing shot. */
  riposte: { power: 40, speed: 220, radius: 5, lifetimeMs: 1200, homing: 360 },
  /** A roll's burning patches: `patches` of them over the roll's length. */
  trail: { patches: 3, zone: { at: 'self', power: 10, radius: 10, lifetimeMs: 900, dot: 'burn' } },
  /** A defeated enemy's ring. */
  detonation: { zone: { at: 'impact', power: 30, radius: 32, lifetimeMs: 150 } },
  /** The counterstep's jump. */
  counter: { chain: { share: 0.5, range: 90 } },
} as const;
