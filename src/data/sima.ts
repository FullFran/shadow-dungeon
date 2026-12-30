import type { DungeonDef, DungeonId, TilePalette } from './dungeons';
import type { EliteTrait } from './difficulty';
import type { SpeciesId } from './species';

/**
 * The Sima del Eclipse remaster (docs/gdd.md §3 "La Sima del Eclipse"):
 * depth bands, floor events and its own boss, as data. Every value is
 * provisional. The core reads it through `ENDLESS` (data/endless.ts) and
 * core/sima.ts.
 */

/** The five biomes a run can meet on its way down, and the abyss under them. */
export type SimaBandId = 'crypt' | 'forest' | 'caves' | 'swamp' | 'ossuary' | 'abyss';

/**
 * A biome of the Sima: the look and the enemies of a stretch of floors
 * (data/endless.ts `ENDLESS_POOL` `bands`). The first ones borrow a dungeon's
 * palette (and decoration); the abyss has its own palette and floats its
 * rooms over the void (presentation only: walls still block).
 */
export interface SimaBiome {
  id: SimaBandId;
  /** A dungeon's palette (by id) or the biome's own. */
  palette: DungeonId | TilePalette;
  decor?: DungeonDef['decor'];
  /** Rooms are rock islands over the void, with red light falling through it. */
  abyss?: true;
  /** Its floors keep their dungeon's ice sheets and cold (core/ice.ts). */
  ice?: true;
  nameKey: string;
  /** What the place itself says; the stratum adds the lines of its stage. */
  loreKeys: readonly string[];
}

/** A stage of the fall: tied to the depth, whatever biome the run meets there. */
export interface SimaStratum {
  /** First floor of the stratum; it lasts until the next one's. */
  fromFloor: number;
  /** "Estrato II". */
  stratumKey: string;
  subtitleKey: string;
  loreKeys: readonly string[];
  /** The scene of its threshold (data/sima-scenes.ts); none on the first. */
  scene?: SimaStratumScene;
}

export type SimaStratumScene = 'stratum-forest' | 'stratum-caves' | 'stratum-swamp' | 'stratum-abyss';

/** A depth band: a stratum and the biome that fills it. */
export type SimaBand = SimaBiome & SimaStratum;

/** The abyss: violet void, rust-red rock, the eclipse's light on the rims. */
export const ABYSS_PALETTE: TilePalette = {
  tileFloorA: '#3a2a33',
  tileFloorB: '#3f2d37',
  tileWallTop: '#0c0710',
  tileWallBlock: '#140b17',
  tileWallFace: '#2a1620',
  tileWallLip: '#a2433f',
  mapRim: '#7a2a3a',
  floorA: '#2c1f28',
  floorB: '#31222c',
  wall: '#06030a',
  wallEdge: '#a2433f',
  pillarTop: '#5a3446',
  pillarSide: '#331c2a',
};

const lines = (prefix: string, count: number): string[] => Array.from({ length: count }, (_, i) => `${prefix}.lore.${i + 1}`);
const biome = (id: SimaBandId, palette: SimaBiome['palette'], lore: number, more: Pick<SimaBiome, 'decor' | 'abyss' | 'ice'>): SimaBiome => ({ id, palette, ...more, nameKey: `sima.band.${id}.name`, loreKeys: lines(`sima.band.${id}`, lore) });

/** The biomes a run draws its strata from (core/sima.ts `drawStrata`): append one to widen the draw. */
export const SIMA_BIOMES: readonly SimaBiome[] = [
  biome('crypt', 'crypt-of-the-sword-king', 2, { decor: 'crypt' }),
  biome('forest', 'misty-forest', 3, { decor: 'forest' }),
  biome('caves', 'flooded-caves', 3, { decor: 'caves' }),
  biome('swamp', 'toxic-swamp', 3, { decor: 'swamp' }),
  biome('ossuary', 'frozen-ossuary', 3, { decor: 'ossuary', ice: true }),
];

/** Under every other biome, always the last. */
export const SIMA_ABYSS: SimaBiome = biome('abyss', ABYSS_PALETTE, 4, { abyss: true });

const stratum = (n: number, fromFloor: number, lore: number, scene?: SimaStratumScene): SimaStratum => ({ fromFloor, stratumKey: `sima.stratum.${n}.name`, subtitleKey: `sima.stratum.${n}.subtitle`, loreKeys: lines(`sima.stratum.${n}`, lore), ...(scene ? { scene } : {}) });

/** The stages of the fall, every 10 floors; the last one lasts forever and is the abyss's. */
export const SIMA_STRATA: readonly SimaStratum[] = [stratum(1, 1, 3), stratum(2, 11, 1, 'stratum-forest'), stratum(3, 21, 1, 'stratum-caves'), stratum(4, 31, 1, 'stratum-swamp'), stratum(5, 41, 1, 'stratum-abyss')];

/** The bands of a run whose strata hold `biomes` in this order, the abyss under them. A band opens with its biome's line, then its stage's. */
export const bandsOf = (biomes: readonly SimaBiome[]): SimaBand[] =>
  SIMA_STRATA.map((s, i) => {
    const b = i === SIMA_STRATA.length - 1 ? SIMA_ABYSS : biomes[i]!;
    const [first, ...rest] = b.loreKeys;
    return { ...b, ...s, loreKeys: [first!, ...s.loreKeys, ...rest] };
  });

/**
 * The nominal bands: the yardstick of what a floor is worth (core/fairness.ts
 * `expectedLevel`) and the depths of the milestones. A run draws its own from
 * its seed (core/sima.ts `drawStrata`), so the way down is never the same.
 */
export const SIMA_BANDS: readonly SimaBand[] = bandsOf(SIMA_BIOMES);

/**
 * Tougher, not more (user feedback 2026-10-25): depth brings elites, tinted
 * enemies with one extra trait from the game's one trait table
 * (data/difficulty.ts `ELITE_TRAIT_DEFS`). The Sima draws from all six traits
 * (tough, frenzied, swift, volley for casters only, armored, enrage) and its
 * elites spawn with `hpScale` more HP on top of their trait's. Chance per
 * enemy: `start` from `fromFloor`, + `perFloor`, at most `max`; the run's tier
 * chance applies too, and the larger of the two wins (core/sima.ts
 * `eliteRuleAt`).
 */
export interface SimaElites {
  fromFloor: number;
  start: number;
  perFloor: number;
  max: number;
  /** Elites spawn with this much more HP (on top of the floor's scale and the trait's). */
  hpScale: number;
  traits: readonly EliteTrait[];
  /**
   * Deep elites (from `pierceRoll.fromFloor`) sometimes strike positionally:
   * their attacks ignore roll i-frames (`EnemyState.pierceRoll`, the rule of
   * docs/gdd.md §9).
   */
  pierceRoll: { fromFloor: number; chance: number };
}

export const SIMA_ELITES: SimaElites = {
  fromFloor: 6,
  start: 0.06,
  perFloor: 0.015,
  max: 0.4,
  hpScale: 1.35,
  traits: ['swift', 'volley', 'armored', 'enrage', 'tough', 'frenzied'],
  pierceRoll: { fromFloor: 21, chance: 0.3 },
};

/**
 * Mixed squads: a room's enemies replaced by a set that combines roles (a
 * tank with a caster behind it, two blades with a gunner...), from
 * `minDepth` on. Never more enemies than the room had. Append to add one.
 */
export interface SimaSquad {
  minDepth: number;
  members: readonly SpeciesId[];
}

export const SIMA_SQUADS: readonly SimaSquad[] = [
  { minDepth: 4, members: ['golett', 'duskull'] },
  { minDepth: 6, members: ['pawniard', 'gastly', 'pawniard'] },
  { minDepth: 8, members: ['croagunk', 'spinarak'] },
  { minDepth: 10, members: ['pumpkaboo-super', 'hoothoot', 'litleo'] },
  { minDepth: 12, members: ['grimer', 'houndour', 'chinchou'] },
  { minDepth: 15, members: ['clauncher', 'pawniard', 'koffing'] },
  // The Flooded Caves and the Toxic Swamp (integration): a pincer tank with a gunner, a mortar behind a dasher, a sniper with a roller.
  { minDepth: 12, members: ['krabby', 'remoraid'] },
  { minDepth: 16, members: ['shellos', 'krabby', 'tentacool'] },
  { minDepth: 18, members: ['salandit', 'skrelp'] },
  { minDepth: 22, members: ['venipede', 'skrelp', 'salandit'] },
  // The Crypt's second wave: a ward behind a tank, a boomerang with a gunner.
  { minDepth: 6, members: ['bronzor', 'golett'] },
  { minDepth: 9, members: ['honedge', 'dusclops'] },
  // The Frozen Ossuary: hanging snowflakes over a slide, a dash past a keystone's slow wisp.
  { minDepth: 10, members: ['snorunt', 'cryogonal'] },
  { minDepth: 14, members: ['sneasel', 'spiritomb'] },
];

/** Chance that a room with two or more enemies holds a squad instead: from floor 4, rising, capped. */
export const SQUAD_CHANCE = { fromFloor: 4, start: 0.15, perFloor: 0.015, max: 0.5 } as const;

/**
 * Floor events (data-driven, seeded): at most one per floor, from floor 2,
 * never on an echo or an urgent floor, never in the start room. Each kind
 * shows up from `minDepth` with its `weight`. Set pieces, not padding: the
 * rooms around them keep their low counts.
 */
/** Enemies no hit can fell (the hunter): hits on them are shrugged off. */
export const UNKILLABLE: readonly SpeciesId[] = ['eclipse-hunter'];

export type SimaEventKind = 'vault' | 'shrine' | 'monsterHouse' | 'crystal' | 'merchant' | 'nest' | 'waves' | 'ambush' | 'hunter';

export interface SimaEventWeight {
  kind: SimaEventKind;
  minDepth: number;
  weight: number;
}

/** What a pact gives or takes while it lasts (`healShare` and `timeMs` once, on accepting). */
export interface PactEffect {
  playerDamage?: number;
  enemySpeed?: number;
  enemyDamage?: number;
  healShare?: number;
  timeMs?: number;
}

export type PactId = 'edge' | 'blood' | 'sand';

/** A shrine of the eclipse's trade (Hades style): a blessing for a curse. */
export interface SimaPact {
  id: PactId;
  blessing: PactEffect;
  curse: PactEffect;
}

export interface SimaEvents {
  /** Chance of an event on a floor: `start` from `fromFloor`, + `perFloor`, at most `max`. */
  fromFloor: number;
  start: number;
  perFloor: number;
  max: number;
  /** The most that chance can reach after the difficulty tier scales it (plain floors must stay); none in the Sima. */
  cap?: number;
  kinds: readonly SimaEventWeight[];
  /** A player this close to an event's object touches it (px). */
  touchRadius: number;
  /** Treasure vault: guards in the room (tougher), the chest opens once they are down. */
  vault: { guards: number; guardHp: number };
  /** Monster house: this many more sleepers in one room; they all wake as a player walks in. */
  monsterHouse: { extra: number };
  /** Time crystal: +`bonusMs` if touched before it fades (`fadeMs` from the floor's start). */
  crystal: { bonusMs: number; fadeMs: number };
  /** Merchant echo: run Pokémonedas for an Oran Berry (heals `berryHeal` of max HP, `berries` per visit), a dew tonic for the bag (`tonics` per visit, this run only) or one held item. */
  merchant: { berryPrice: number; berryHeal: number; berries: number; tonicPrice: number; tonics: number; itemPrice: number };
  /** Eclipse shrine: the pact lasts this floor and the next `floors - 1`; on nightmare the curse bites `nightmareCurse` times harder. */
  shrine: { floors: number; pacts: readonly SimaPact[]; nightmareCurse: number };
  /** Monster nest: a hittable nest that hatches a weak enemy every `spawnEveryMs` (glowing `telegraphMs` before) while a player is near, at most `maxAlive` of its brood at once. Its brood pays nothing. */
  nest: { species: SpeciesId; brood: readonly SpeciesId[]; spawnEveryMs: number; telegraphMs: number; maxAlive: number };
  /** Wave room: walking in locks its doors; waves of this many enemies, `pauseMs` between them; clearing it pays time and an item pick. */
  waves: { waves: readonly number[]; pauseMs: number; bonusMs: number };
  /** Ambush: crossing into the room makes the ground crack under `count` hidden enemies for `tellMs`, then they burst out. */
  ambush: { count: number; tellMs: number };
  /** Hunter floor: an unkillable pursuer comes out of the start room `delayMs` after the floor begins; the stairs are the way out. */
  hunter: { species: SpeciesId; delayMs: number };
}

export const SIMA_EVENTS: SimaEvents = {
  fromFloor: 2,
  start: 0.35,
  perFloor: 0.01,
  max: 0.6,
  kinds: [
    { kind: 'crystal', minDepth: 2, weight: 3 },
    { kind: 'vault', minDepth: 3, weight: 2 },
    { kind: 'merchant', minDepth: 3, weight: 2 },
    { kind: 'shrine', minDepth: 4, weight: 2 },
    { kind: 'ambush', minDepth: 4, weight: 2 },
    { kind: 'nest', minDepth: 5, weight: 2 },
    { kind: 'monsterHouse', minDepth: 6, weight: 2 },
    { kind: 'waves', minDepth: 7, weight: 2 },
    { kind: 'hunter', minDepth: 9, weight: 1 },
  ],
  touchRadius: 26,
  vault: { guards: 2, guardHp: 1.5 },
  monsterHouse: { extra: 5 },
  crystal: { bonusMs: 20_000, fadeMs: 40_000 },
  merchant: { berryPrice: 8, berryHeal: 0.4, berries: 2, tonicPrice: 10, tonics: 2, itemPrice: 20 },
  shrine: {
    floors: 3,
    nightmareCurse: 1.5,
    pacts: [
      { id: 'edge', blessing: { playerDamage: 1.3 }, curse: { enemySpeed: 1.2 } },
      { id: 'blood', blessing: { healShare: 1, playerDamage: 1.1 }, curse: { enemyDamage: 1.3 } },
      { id: 'sand', blessing: { timeMs: 30_000 }, curse: { enemySpeed: 1.1, enemyDamage: 1.15 } },
    ],
  },
  nest: { species: 'eclipse-nest', brood: ['zubat', 'pumpkaboo-small', 'poochyena'], spawnEveryMs: 5000, telegraphMs: 1200, maxAlive: 3 },
  waves: { waves: [2, 3, 3], pauseMs: 1500, bonusMs: 15_000 },
  ambush: { count: 3, tellMs: 900 },
  hunter: { species: 'eclipse-hunter', delayMs: 7000 },
};

/** What the floor events of a dungeon other than the Sima tune: how often they come and which, from which floor. */
export interface FloorEventTuning {
  fromFloor: number;
  start: number;
  perFloor: number;
  max: number;
  cap: number;
  kinds: readonly SimaEventWeight[];
}

/**
 * The Sima's events as a dungeon without its clock plays them (owner 2026-10-30,
 * odd/tasks/boss-items-events.md): most held items outside bosses come from them,
 * so a chest weighs most. Every value is provisional. No time crystal (it only
 * pays clock) nor hunter (it only works under the clock's pressure); no pact paid
 * in time, and a cleared wave room pays only its pick. Coins are not halved here as in the
 * Sima, so the merchant asks more; a monster house is smaller, its floors shallower.
 */
export const floorEvents = (tuning: FloorEventTuning): SimaEvents => ({
  ...SIMA_EVENTS,
  ...tuning,
  monsterHouse: { extra: 3 },
  merchant: { ...SIMA_EVENTS.merchant, berryPrice: 12, tonicPrice: 15, itemPrice: 30 },
  shrine: { ...SIMA_EVENTS.shrine, pacts: SIMA_EVENTS.shrine.pacts.filter((p) => !p.blessing.timeMs) },
  waves: { ...SIMA_EVENTS.waves, bonusMs: 0 },
});
