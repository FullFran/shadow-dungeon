import type { EncounterBudget } from './encounters';
import type { MusicContext } from './music';
import type { RoomId } from './rooms';
import type { SpeciesId } from './species';
import type { Difficulty } from './difficulty';
import { SIMA_BANDS, SIMA_ELITES, SIMA_EVENTS, SIMA_SQUADS, type SimaBand, type SimaBandId, type SimaElites, type SimaEvents, type SimaSquad } from './sima';

/**
 * The endless dungeon (Sima del Eclipse, docs/gdd.md §3 "La Sima del
 * Eclipse"): a Zero Isle-style challenge with no last floor and a run clock.
 * Every value is provisional. The core reads it through `ECLIPSE.endless`
 * (data/dungeons.ts) and core/endless.ts.
 */

/**
 * One species of the endless pool: it shows up from `minDepth` on with this
 * weight (`pack`: swarmers placed several to a pick). The pool is one flat
 * list on purpose: new enemies join the Sima by appending an entry here,
 * nothing else to change.
 */
export interface EndlessPoolEntry {
  species: SpeciesId;
  minDepth: number;
  weight: number;
  pack?: number;
  /** Weight change per floor past `minDepth` (tough species grow, weak ones fade to a quarter, never out). */
  perDepth?: number;
  /**
   * The strata it belongs to (data/sima.ts `SIMA_BANDS`): three times its
   * weight inside them, half outside (core/endless.ts `bandWeight`), so each
   * stratum draws mostly its own biome. Absent = the same everywhere.
   */
  bands?: readonly SimaBandId[];
  /** `minDepth` counts from the first floor of its biome's stratum (from the abyss on, if the run never crosses that biome): an evolved form shows up late in its own land, however high the seed put it. */
  late?: true;
  /** Only runs at this tier or harder draw it (as `SpawnEntry.minDifficulty`). */
  minDifficulty?: Difficulty;
  /** A rare spawn (as `SpawnEntry.rare`): weight at most 0.25. */
  rare?: true;
}

export const ENDLESS_POOL: readonly EndlessPoolEntry[] = [
  // Tougher, not more (2026-10-25): the weak regulars fade with depth and the
  // tough species come earlier and grow (`perDepth`); counts per room stay low.
  // Crypt of the Sword King
  { species: 'poochyena', minDepth: 1, weight: 3, perDepth: -0.15, bands: ['crypt'] },
  { species: 'gastly', minDepth: 1, weight: 2, perDepth: -0.05, bands: ['crypt'] },
  // The remastered Crypt's new enemies, from the floors they first walk
  // there (CRYPT_SPAWNS): Duskull and a Pawniard pair from 2, Golett from 3.
  // Sableye stays the Crypt's mid-boss (no vault echo).
  { species: 'duskull', minDepth: 2, weight: 2, bands: ['crypt', 'ossuary'] },
  { species: 'pawniard', minDepth: 2, weight: 1, pack: 2, perDepth: 0.05, bands: ['crypt'] },
  { species: 'golett', minDepth: 3, weight: 1, perDepth: 0.1, bands: ['crypt'] },
  // The Crypt's second wave (odd/tasks/enemy-variety-crypt.md): its stratum's own, with its tier gates; half weights,
  // the stratum already triples them (the experience per floor stays within the encounters test's bound).
  { species: 'honedge', minDepth: 1, weight: 0.5, bands: ['crypt'] },
  { species: 'bronzor', minDepth: 2, weight: 0.5, bands: ['crypt', 'ossuary'] },
  { species: 'yamask', minDepth: 2, weight: 0.5, bands: ['crypt'] },
  { species: 'murkrow', minDepth: 4, weight: 0.5, bands: ['crypt'], minDifficulty: 'normal' },
  { species: 'klefki', minDepth: 4, weight: 0.2, bands: ['crypt'], rare: true, minDifficulty: 'hard' },
  // Misty Forest
  { species: 'pumpkaboo-small', minDepth: 1, weight: 2, pack: 3, perDepth: -0.1, bands: ['forest'] },
  { species: 'phantump', minDepth: 2, weight: 2, bands: ['forest'] },
  { species: 'spinarak', minDepth: 2, weight: 2, bands: ['forest'] },
  { species: 'foongus', minDepth: 3, weight: 1, bands: ['forest'] },
  { species: 'hoothoot', minDepth: 3, weight: 2, bands: ['forest'] },
  { species: 'pumpkaboo-super', minDepth: 4, weight: 1, perDepth: 0.1, bands: ['forest'] },
  // Experimental roster (EXPERIMENTAL_ENEMIES in data/enemies.ts): the
  // suggested min depths and packs (the tough ones a floor or two earlier),
  // with lighter weights so the regulars stay about half of every early floor.
  { species: 'zubat', minDepth: 1, weight: 2, pack: 3, perDepth: -0.1, bands: ['caves'] },
  { species: 'stunky', minDepth: 1, weight: 1, pack: 2, perDepth: -0.05, bands: ['swamp'] },
  { species: 'ekans', minDepth: 2, weight: 1, bands: ['swamp'] },
  { species: 'litleo', minDepth: 2, weight: 1 },
  { species: 'tentacool', minDepth: 2, weight: 1, bands: ['caves', 'swamp'] },
  { species: 'corphish', minDepth: 3, weight: 1, bands: ['caves'] },
  { species: 'chinchou', minDepth: 3, weight: 1, bands: ['caves'] },
  { species: 'houndour', minDepth: 3, weight: 1, perDepth: 0.06 },
  { species: 'koffing', minDepth: 3, weight: 1, bands: ['swamp'] },
  { species: 'grimer', minDepth: 3, weight: 1, perDepth: 0.06, bands: ['swamp'] },
  { species: 'wooper', minDepth: 4, weight: 1, bands: ['caves'] },
  { species: 'slugma', minDepth: 3, weight: 1, perDepth: 0.06 },
  { species: 'clauncher', minDepth: 4, weight: 1, perDepth: 0.08, bands: ['caves'] },
  { species: 'croagunk', minDepth: 4, weight: 1, perDepth: 0.08, bands: ['swamp'] },
  // Flooded Caves (integration 2026-10-25): its regulars a little deeper than
  // in their own dungeon, the Sima being harder per floor; Krabby the tank,
  // Remoraid the gunner, Shellos the mortar. Lanturn stays the caves' mid-boss.
  { species: 'krabby', minDepth: 6, weight: 1, perDepth: 0.06, bands: ['caves'] },
  { species: 'remoraid', minDepth: 7, weight: 1, perDepth: 0.04, bands: ['caves'] },
  { species: 'shellos', minDepth: 8, weight: 1, perDepth: 0.06, bands: ['caves'] },
  // Toxic Swamp: Venipede rolls in pairs, Salandit dashes, Skrelp snipes.
  // Salazzle stays the swamp's mid-boss.
  { species: 'venipede', minDepth: 9, weight: 1, pack: 2, perDepth: 0.02, bands: ['swamp'] },
  { species: 'salandit', minDepth: 10, weight: 1, perDepth: 0.06, bands: ['swamp'] },
  { species: 'skrelp', minDepth: 11, weight: 1, perDepth: 0.05, bands: ['swamp'] },
  // Frozen Ossuary: slides, cuts and hanging snowflakes; Spiritomb waits deeper. Mightyena stays its mid-boss.
  { species: 'snorunt', minDepth: 1, weight: 1.5, pack: 2, perDepth: -0.02, bands: ['ossuary'] },
  { species: 'sneasel', minDepth: 3, weight: 1, perDepth: 0.04, bands: ['ossuary'] },
  { species: 'cryogonal', minDepth: 4, weight: 1, perDepth: 0.05, bands: ['ossuary'] },
  { species: 'spiritomb', minDepth: 7, weight: 1, perDepth: 0.05, bands: ['ossuary'] },
  // Evolved forms (data/evolutions.ts): `late`, from the last floors of their biome's stratum, wherever the run's
  // seed put it; Houndoom, the Sima's own, from floor 18. One at a time: the Sima's budget is small and they cost
  // one more than their line.
  { species: 'mightyena', minDepth: 6, late: true, weight: 1, perDepth: 0.04, bands: ['crypt'] },
  { species: 'haunter', minDepth: 7, late: true, weight: 1, perDepth: 0.04, bands: ['crypt'] },
  { species: 'dusclops', minDepth: 7, late: true, weight: 1, perDepth: 0.04, bands: ['crypt'] },
  { species: 'bisharp', minDepth: 8, late: true, weight: 1, perDepth: 0.04, bands: ['crypt'] },
  { species: 'gengar', minDepth: 9, late: true, weight: 1, perDepth: 0.04, bands: ['crypt'] },
  { species: 'breloom', minDepth: 6, late: true, weight: 1, perDepth: 0.04, bands: ['forest'] },
  { species: 'noctowl', minDepth: 6, late: true, weight: 1, perDepth: 0.04, bands: ['forest'] },
  { species: 'drifblim', minDepth: 7, late: true, weight: 1, perDepth: 0.04, bands: ['forest'] },
  { species: 'ariados', minDepth: 7, late: true, weight: 1, perDepth: 0.04, bands: ['forest'] },
  { species: 'morgrem', minDepth: 8, late: true, weight: 1, perDepth: 0.04, bands: ['forest'] },
  { species: 'houndoom', minDepth: 18, weight: 1, perDepth: 0.04 },
  { species: 'golbat', minDepth: 6, late: true, weight: 1, perDepth: 0.04, bands: ['caves'] },
  { species: 'kingler', minDepth: 6, late: true, weight: 1, perDepth: 0.04, bands: ['caves'] },
  { species: 'octillery', minDepth: 7, late: true, weight: 1, perDepth: 0.04, bands: ['caves'] },
  { species: 'crawdaunt', minDepth: 8, late: true, weight: 1, perDepth: 0.04, bands: ['caves'] },
  { species: 'arbok', minDepth: 6, late: true, weight: 1, perDepth: 0.04, bands: ['swamp'] },
  { species: 'skuntank', minDepth: 6, late: true, weight: 1, perDepth: 0.04, bands: ['swamp'] },
  { species: 'weezing', minDepth: 7, late: true, weight: 1, perDepth: 0.04, bands: ['swamp'] },
  { species: 'muk', minDepth: 7, late: true, weight: 1, perDepth: 0.04, bands: ['swamp'] },
  { species: 'toxicroak', minDepth: 8, late: true, weight: 1, perDepth: 0.04, bands: ['swamp'] },
  { species: 'glalie', minDepth: 6, late: true, weight: 1, perDepth: 0.04, bands: ['ossuary'] },
  { species: 'weavile', minDepth: 7, late: true, weight: 1, perDepth: 0.04, bands: ['ossuary'] },
];

/** A guardian echo: the arena of a guardian (or mid-boss) and the track it fights to. */
export interface EchoDef {
  room: RoomId;
  music: MusicContext;
}

export interface EndlessDef {
  /**
   * Every `echoEvery`th floor is a guardian echo. A run draws them shuffled by
   * its seed (core/sima-story.ts `guardAt`); this order is the nominal one
   * (`echoAt`), the yardstick of what a floor is worth.
   */
  echoEvery: number;
  echoes: readonly EchoDef[];
  /** Every `eclipseEvery`th floor (a multiple of `echoEvery`) holds the dungeon's own boss instead of a guardian echo. */
  eclipseEvery?: number;
  eclipseEcho?: EchoDef;
  /**
   * The Heralds of the Eclipse (data/herald.ts): from floor `from` on, every
   * floor that leaves `offset` over a multiple of `every` holds a generated
   * herald in `echo`'s arena (an echo-like boss floor: its time bonus, its
   * way on at the top).
   */
  heralds?: { from: number; every: number; offset: number; echo: EchoDef };
  /**
   * The Sendas' wounds (data/sima-story.ts, docs/sima-redesign.md §4): from
   * floor `from`, every `every`th floor (a guardian-echo floor) holds a wound
   * instead; the guardians' turn skips those floors, so all five keep coming.
   */
  wounds?: { from: number; every: number };
  /** The way on that opens at the top centre of an echo's arena once it falls (px). */
  echoExit: { width: number; height: number };
  pool: readonly EndlessPoolEntry[];
  /** Enemies per room: `base` on floor 1, plus `perDepth` (rounded down) per deeper floor, plus up to `jitter`, at most `maxPerRoom`. */
  spawns: { base: number; perDepth: number; jitter: number; maxPerRoom: number; budget?: EncounterBudget };
  /** Enemy HP and damage multipliers: +perFloor per floor past the first, capped; echoes take `echoHp` of that HP. */
  scaling: { hpPerFloor: number; damagePerFloor: number; maxHp: number; maxDamage: number; echoHp: number };
  /** Urgent floor chances: `start` from `fromFloor`, + `perFloor` per deeper floor, at most `max` (each). */
  urgent: readonly { kind: 'collapse' | 'fog'; fromFloor: number; start: number; perFloor: number; max: number }[];
  clock: {
    startMs: number;
    /** Entering floor n adds max(descendMinMs, descendMs - descendShrinkMs * (n - 2)). */
    descendMs: number;
    descendShrinkMs: number;
    descendMinMs: number;
    /** Felling an echo adds this much more. */
    echoMs: number;
    /** Under this the HUD clock turns red, pulses and ticks. */
    lowMs: number;
    /** Breathing room: the clock waits this long on every new floor (the floor card, a first look around). */
    graceMs?: number;
  };
  /** Floor tracks rotated by depth band (`bandFloors` floors each). */
  musicBands: readonly MusicContext[];
  bandFloors: number;
  /** Pokémonedas paid by the normal rules, times this (not the best farm). */
  coinScale: number;
  /** Modo puro: permanent shop upgrades do not apply (scores stay comparable). */
  pure: boolean;
  /** The Sima's depth bands (data/sima.ts): its look changes as you descend. */
  bands?: readonly SimaBand[];
  /** Sima elites by depth (data/sima.ts): tougher enemies instead of more of them. */
  elites?: SimaElites;
  /** Sima mixed squads (data/sima.ts). */
  squads?: readonly SimaSquad[];
  /** Sima floor events (data/sima.ts). */
  events?: SimaEvents;
}

export const ENDLESS: EndlessDef = {
  echoEvery: 5,
  echoes: [
    { room: 'boss', music: 'guardian' },
    { room: 'hollow', music: 'guardian' },
    { room: 'roost', music: 'forest-guardian' },
    // The Flooded Caves' and Toxic Swamp's guardians (integration); phase 1 only, as every echo.
    { room: 'wreck', music: 'caves-guardian' },
    { room: 'rift', music: 'forest-guardian' },
    // The three mid-bosses, last so the nominal order of the guardians stays as it was.
    { room: 'vault', music: 'guardian' },
    { room: 'grotto', music: 'caves-guardian' },
    { room: 'den', music: 'forest-guardian' },
    // The Frozen Ossuary's two.
    { room: 'snowdrift', music: 'guardian' },
    { room: 'ossuary', music: 'caves-guardian' },
  ],
  // The Sima's own boss on 10, 20, 30...; the guardian echoes keep 5, 15, 25... in turn.
  eclipseEvery: 10,
  eclipseEcho: { room: 'eclipse', music: 'guardian' },
  // Generated heralds after the first strata (user feedback 2026-10-25): 22, 32, 42..., among the later echoes.
  heralds: { from: 22, every: 10, offset: 2, echo: { room: 'abyss', music: 'guardian' } },
  // The Sendas' wounds on 35, 55, 75... (the guardians keep 45, 65, 85...).
  wounds: { from: 35, every: 20 },
  echoExit: { width: 80, height: 50 },
  pool: ENDLESS_POOL,
  spawns: { base: 1, perDepth: 0.15, jitter: 1, maxPerRoom: 3, budget: { base: 2, perDepth: 0.2, jitter: 1, maxEnemies: 3, rest: [0.2], repeatWeight: 0.4, leaders: { fromFloor: 3, start: 0.15, perFloor: 0.02, max: 0.6 } } },
  scaling: { hpPerFloor: 0.05, damagePerFloor: 0.035, maxHp: 3, maxDamage: 2.5, echoHp: 0.6 },
  urgent: [
    { kind: 'collapse', fromFloor: 2, start: 0.08, perFloor: 0.01, max: 0.22 },
    { kind: 'fog', fromFloor: 3, start: 0.08, perFloor: 0.01, max: 0.22 },
  ],
  clock: { startMs: 480_000, descendMs: 40_000, descendShrinkMs: 2_000, descendMinMs: 15_000, echoMs: 60_000, lowMs: 30_000, graceMs: 3000 },
  musicBands: ['crypt', 'forest'],
  bandFloors: 5,
  coinScale: 0.5,
  pure: true,
  bands: SIMA_BANDS,
  elites: SIMA_ELITES,
  squads: SIMA_SQUADS,
  events: SIMA_EVENTS,
};

/** True on the Sima's herald floors (22, 32, 42...). */
export const isHeraldFloor = (endless: Pick<EndlessDef, 'heralds'>, floor: number): boolean => {
  const h = endless.heralds;
  return h !== undefined && floor >= h.from && floor % h.every === h.offset;
};

/** True on the floors a Senda's wound holds instead of a guardian echo (35, 55, 75...). */
export const isWoundFloor = (endless: Pick<EndlessDef, 'echoEvery'> & Partial<Pick<EndlessDef, 'wounds'>>, floor: number): boolean => {
  const w = endless.wounds;
  return w !== undefined && floor >= w.from && (floor - w.from) % w.every === 0 && floor % endless.echoEvery === 0;
};

/** Wound floors up to `floor` (they take guardian slots). */
const woundsUpTo = (endless: Pick<EndlessDef, 'echoEvery'> & Partial<Pick<EndlessDef, 'wounds'>>, floor: number): number => {
  const w = endless.wounds;
  return w === undefined || floor < w.from ? 0 : Math.floor((floor - w.from) / w.every) + 1;
};

/** True on the floors that hold a guardian echo (5, 10, 15...), the Eclipse Echo, or a herald. */
export const isEchoFloor = (endless: Pick<EndlessDef, 'echoEvery'> & Partial<Pick<EndlessDef, 'heralds'>>, floor: number): boolean =>
  (floor > 0 && floor % endless.echoEvery === 0) || isHeraldFloor(endless, floor);

/**
 * The nominal echo of an echo floor (a run draws its own from its seed:
 * core/sima-story.ts `guardAt`): the Eclipse Echo on every `eclipseEvery`th floor
 * (when the dungeon has one), otherwise the guardian echoes in turn (the first
 * on floor 5, the next on the next guardian echo floor, and round again; the
 * wound floors skip a turn). On a wound floor it is the guardian the wound
 * stands in for (its arena is the wound's: core/sima-story.ts).
 */
export function echoAt(endless: Pick<EndlessDef, 'echoEvery' | 'echoes' | 'eclipseEvery' | 'eclipseEcho'> & Partial<Pick<EndlessDef, 'heralds' | 'wounds'>>, floor: number): EchoDef {
  if (endless.heralds && isHeraldFloor(endless, floor)) return endless.heralds.echo;
  const { eclipseEvery, eclipseEcho } = endless;
  if (eclipseEvery && eclipseEcho && floor > 0 && floor % eclipseEvery === 0) return eclipseEcho;
  const echoes = Math.floor(floor / endless.echoEvery);
  const eclipses = eclipseEvery && eclipseEcho ? Math.floor(floor / eclipseEvery) : 0;
  // A wound's floor takes no guardian's turn (the wound itself is chosen by the run seed, core/sima-story.ts).
  const wounds = woundsUpTo(endless, floor) - (isWoundFloor(endless, floor) ? 1 : 0);
  return endless.echoes[(echoes - eclipses - wounds - 1 + endless.echoes.length * 1000) % endless.echoes.length]!;
}
