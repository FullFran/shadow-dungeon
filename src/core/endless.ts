import type { SpawnTuning } from '../data/dungeon';
import type { DungeonDef } from '../data/dungeons';
import type { EndlessDef, EndlessPoolEntry } from '../data/endless';
import type { UpgradeLevels } from '../data/upgrades';
import type { CoinBreakdown } from './coins';
import type { SimaBand, SimaBandId } from '../data/sima';
import { deriveSeed } from './rng';
import { simaBandAt } from './sima';

/**
 * Rules of the endless dungeon (docs/gdd.md §3 "La Sima del Eclipse"),
 * pure: the run clock, enemy scaling by depth, the enemy pool of a depth,
 * the daily seed, modo puro and the scaled-down Pokémonedas.
 */

/** Enemy HP and damage multipliers on a floor (1 on floor 1, rising per floor, capped). */
export interface EnemyScale {
  hp: number;
  damage: number;
  /**
   * A guardian echo's floor: the guardian fights its first phase only
   * (Aegislash never unsheathes in an echo; the echo is shorter and hits
   * harder with depth, and the clock is running).
   */
  echo?: true;
  /**
   * A card guardian's echo (core/cards.ts `echoStageAt`, user decision
   * 2026-10-26 C): 1 plays its phase-1 cards, 2 adds phase 2, 3 adds the
   * survival card and the last spell. Absent on an echo = 1.
   */
  echoStage?: 1 | 2 | 3;
}

export function depthScale(scaling: EndlessDef['scaling'], floor: number, echo = false): EnemyScale {
  const past = Math.max(0, Math.floor(floor) - 1);
  const hp = Math.min(scaling.maxHp, 1 + scaling.hpPerFloor * past);
  const damage = Math.min(scaling.maxDamage, 1 + scaling.damagePerFloor * past);
  return echo ? { hp: hp * scaling.echoHp, damage, echo: true } : { hp, damage };
}

/** An entry's weight at a depth: `perDepth` per floor past its first, between a quarter and four times its base weight. */
export const depthWeight = (e: Pick<EndlessPoolEntry, 'weight' | 'minDepth' | 'perDepth'>, depth: number): number =>
  Math.min(e.weight * 4, Math.max(e.weight * 0.25, e.weight + (e.perDepth ?? 0) * Math.max(0, depth - e.minDepth)));

/** Weight share of an entry in a stratum: three times inside its `bands`, half outside; as is without bands. */
export const bandWeight = (e: Pick<EndlessPoolEntry, 'bands'>, band: SimaBandId | undefined, weight: number): number =>
  !e.bands || !band ? weight : weight * (e.bands.includes(band) ? BAND_IN : BAND_OUT);

const BAND_IN = 3;
const BAND_OUT = 0.5;

/** The first floor an entry shows up on in a run with these bands: its `minDepth`, or counted from its biome's stratum (`late`; the last band stands in for a biome the run never crosses). */
export function firstFloorOf(e: Pick<EndlessPoolEntry, 'minDepth' | 'late' | 'bands'>, bands: readonly SimaBand[] | undefined): number {
  if (!e.late || !bands || bands.length === 0) return e.minDepth;
  const home = bands.find((b) => e.bands?.includes(b.id));
  return home ? home.fromFloor + e.minDepth - 1 : bands[bands.length - 1]!.fromFloor;
}

/**
 * The spawn tuning of one endless floor: every pool entry whose first floor is
 * reached (`firstFloorOf`), with its weight in the floor's stratum
 * (`bandWeight`); tier gates and rare flags carry over (core/difficulty.ts
 * `tieredSpawns` applies the gate).
 */
export function endlessSpawns(endless: Pick<EndlessDef, 'pool' | 'spawns' | 'bands'>, depth: number): SpawnTuning {
  const { bands } = endless;
  const band = bands && bands.length > 0 ? simaBandAt(bands, depth).id : undefined;
  const pool = endless.pool
    .map((e) => ({ e, minDepth: firstFloorOf(e, bands) }))
    .filter(({ e, minDepth }) => minDepth <= depth && e.weight > 0)
    .map(({ e, minDepth }) => ({
      species: e.species,
      weights: [bandWeight(e, band, depthWeight({ ...e, minDepth }, depth))],
      ...(e.pack ? { pack: e.pack } : {}),
      ...(e.minDifficulty ? { minDifficulty: e.minDifficulty } : {}),
      ...(e.rare ? { rare: true as const } : {}),
    }));
  return { ...endless.spawns, pool };
}

/** The clock after `dtMs` more of play: never below 0. */
export const tickClock = (msLeft: number, dtMs: number): number => Math.max(0, msLeft - Math.max(0, dtMs));

/** Time added: never negative, never on a clock that already ran out (the eclipse has swallowed the floor). */
export const addTime = (msLeft: number, bonusMs: number): number => (msLeft <= 0 ? 0 : msLeft + Math.max(0, bonusMs));

/** Time gained on entering floor `floor` (2 and deeper): shrinking with depth, down to a minimum; stretched by the tier's floor walk (`walkScale`, data/dungeon.ts `FLOOR_SHAPES`; 1 on Easy). */
export const descendBonusMs = (clock: EndlessDef['clock'], floor: number, walkScale = 1): number =>
  floor < 2 ? 0 : Math.round(walkScale * Math.max(clock.descendMinMs, clock.descendMs - clock.descendShrinkMs * (floor - 2)));

/**
 * Whether the run clock stands still this frame: only a paused solo run
 * (Esc menu, item pick, a cinematic); a shared run never pauses, so its
 * clock never does either.
 */
export const clockPaused = (state: { shared: boolean; menuOpen: boolean; pickOpen: boolean; cinematic?: boolean }): boolean =>
  !state.shared && (state.menuOpen || state.pickOpen || state.cinematic === true);

/** "YYYY-MM-DD" of a time in UTC: the day of the daily challenge, the same everywhere on Earth. */
export const utcDateKey = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

const DAILY_SALT = 0xec1195e;

/** The daily challenge's seed: a function of the UTC date only (a positive 31-bit integer). */
export function dailySeed(dateKey: string): number {
  const digits = Number.parseInt(dateKey.replace(/\D/g, '').slice(0, 8), 10);
  return deriveSeed(Number.isFinite(digits) ? digits : 0, DAILY_SALT) >>> 1;
}

/** The two ways into the endless dungeon: the daily challenge (everyone gets the day's layout) or a free run. */
export type EndlessMode = 'daily' | 'free';

/** The modes in the order the entry card and the host's Enter rows show them. */
export const ENDLESS_MODES: readonly EndlessMode[] = ['daily', 'free'];

/** The run seed of a mode: the UTC day's for the daily challenge, `randomSeed` for a free run. */
export const endlessSeed = (mode: EndlessMode, dateKey: string, randomSeed: number): number => (mode === 'daily' ? dailySeed(dateKey) : randomSeed);

/** Which mode a seed plays on a day (a guest only receives the host's seed): the day's seed is the daily challenge. */
export const modeOfSeed = (seed: number, dateKey: string): EndlessMode => (seed === dailySeed(dateKey) ? 'daily' : 'free');

/** Modo puro: the shop's permanent upgrades do not reach a pure dungeon's runs (other dungeons keep them). */
export const runUpgrades = (dungeon: Pick<DungeonDef, 'endless'>, upgrades: UpgradeLevels | undefined): UpgradeLevels | undefined =>
  dungeon.endless?.pure ? undefined : upgrades;

/** The Pokémonedas of a run scaled by `scale` (the endless dungeon pays less): the multiplier line shows it. */
export function scaleCoins(coins: CoinBreakdown, scale: number): CoinBreakdown {
  if (scale === 1) return coins;
  const multiplier = coins.multiplier * scale;
  return { ...coins, multiplier, total: Math.floor(coins.subtotal * coins.share * multiplier) };
}

/** "7:59", "0:05": minutes and seconds left, rounded up so 0:00 only shows once time is out. */
export function clockText(msLeft: number): string {
  const seconds = Math.ceil(Math.max(0, msLeft) / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
