import type { SimaEventKind } from './sima';

/**
 * The rifts of the Sima del Eclipse (docs/gdd.md §3, odd/tasks/sima-shuffle.md
 * S3): once a boss floor's boss falls, two of these open instead of one exit.
 * Each brings one good thing and one bad, from the way down itself to the next
 * boss's rifts. Values provisional.
 */
export type RiftId = 'salt' | 'quiet' | 'gleam' | 'drums' | 'current' | 'market';

export interface RiftDef {
  /** The colour of its way on and of its HUD line. */
  color: string;
  /** On the first generated floor past it, for sure: an altar of boons, or this event. */
  gift?: 'altar' | Extract<SimaEventKind, 'vault' | 'merchant'>;
  /** Added to the elite chance; -1 is no elites at all. */
  elites?: number;
  /** Times the chance of an urgent floor (0: none). */
  urgent?: number;
  /** Added to the chance of a floor event. */
  events?: number;
  /** Times the time every way down adds to the clock. */
  descendTime?: number;
  /** Times the enemies' HP and damage on generated floors (never a boss: their fights are proven as they are). */
  enemyHp?: number;
  enemyDamage?: number;
  /** The way down heals nothing (an item's own heal still counts). */
  noHeal?: true;
}

export const RIFTS: Record<RiftId, RiftDef> = {
  salt: { color: '#9fe8ff', gift: 'altar', elites: 0.15 },
  quiet: { color: '#b7a6e8', elites: -1, urgent: 0, descendTime: 0.5 },
  gleam: { color: '#ffd36a', gift: 'vault', enemyHp: 1.2 },
  drums: { color: '#ff8a5a', events: 0.3, enemyDamage: 1.15 },
  current: { color: '#6fe3a8', descendTime: 1.5, urgent: 2 },
  market: { color: '#f0a6d8', gift: 'merchant', noHeal: true },
};

export const RIFT_IDS = Object.keys(RIFTS) as readonly RiftId[];

export const isRiftId = (id: unknown): id is RiftId => typeof id === 'string' && Object.hasOwn(RIFTS, id);

/** Each rift's centre, this far to the sides of the arena's middle (px): apart enough that nobody steps into one by mistake. */
export const RIFT_OFFSET = 90;
