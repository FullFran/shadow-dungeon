import { ECLIPSE, type DungeonId } from './dungeons';
import { TOWN, type GroundSheet, type NpcSpecies, type TownNpc, type TownProp } from './town';

/**
 * The overworld (docs/gdd.md §11): small hand-authored maps joined at their
 * edges. Each map uses the town's row format (src/data/town.ts) plus these
 * ground characters: `~` water and `C` chasm (not walkable, drawn by code),
 * `=` bridge or pier (walkable), `#` rock (not walkable). The hub is the
 * town itself, "Refugio del Ocaso"; its route exit leads into the world.
 *
 * Links pair up both ways: leaving through link `A` of map `M` towards
 * `to`/`toLink` arrives one tile inside link `toLink` of map `to`, whose own
 * `to`/`toLink` point back at `M`/`A` (tests/town/world.test.ts).
 */
export type WorldMapId = 'refugio' | 'ruinas' | 'mirador' | 'crater' | 'lago' | 'cienaga' | 'invierno';

/**
 * The endless dungeon under the crater, the Sima del Eclipse: its id comes
 * from the dungeon registry (src/data/dungeons.ts), so the crater's mouth
 * always opens the dungeon the registry knows.
 */
export const SIMA_DUNGEON_ID: DungeonId = ECLIPSE.id;

export interface TileRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A stretch of the map edge that leads to another map. */
export interface MapLink extends TileRect {
  id: string;
  to: WorldMapId;
  toLink: string;
}

/**
 * A dungeon's mouth: stepping on these tiles asks "¿Entrar en …?" (or says
 * it is sealed); leaving the window puts the walker back on `back`.
 */
export interface DungeonEntrance extends TileRect {
  /** A dungeon id; it may not exist yet (checked against the registry at runtime). */
  dungeon: string;
  /** Name shown while the dungeon is not in the registry. */
  nameKey: string;
  back: { x: number; y: number };
}

/** A line of a lore point, shown once the dungeon `after` has been cleared on this device (always when absent). */
export interface LoreLine {
  key: string;
  after?: string;
}

/** Something to read in the world (a statue, a sign, an idol): its reading point in tiles and its lines. */
export interface LorePoint {
  id: string;
  nameKey: string;
  x: number;
  y: number;
  lines: readonly LoreLine[];
}

/** A harmless Pokémon that ambles around its home tile (no collision with the player, no combat). */
export interface Wanderer {
  id: string;
  species: NpcSpecies;
  x: number;
  y: number;
  /** How far from home (tiles) it picks its destinations. */
  radius: number;
}

/** Look of a map: ground sheet, eclipse light (a tint: the view is top-down, there is no sky) and ambience. */
export interface MapLook {
  ground: GroundSheet;
  /** Multiply tint at the top and the bottom of the view (the eclipse light). */
  tint: readonly [string, string];
  /** Fog banks drifting over the map (0 none .. 1 thick). */
  fog?: number;
  /** Leaves falling from the trees. */
  leaves?: boolean;
  /** Snow falling, and lying on every prop and tree. */
  snow?: boolean;
}

export interface WorldMap {
  id: WorldMapId;
  /** i18n key of the name shown on arrival. */
  nameKey: string;
  rows: readonly string[];
  props: readonly TownProp[];
  npcs: readonly TownNpc[];
  links: readonly MapLink[];
  entrances: readonly DungeonEntrance[];
  lore: readonly LorePoint[];
  wanderers: readonly Wanderer[];
  look: MapLook;
  /** Where a new visit starts (the hub only). */
  spawn?: { x: number; y: number };
  /** The notice board's reading point, in tiles (the hub only). */
  board?: { x: number; y: number };
  /**
   * The waystone's reading point, in tiles (a signpost, `notice-board` art,
   * near the map's arrival): fast travel to any map visited on this device
   * (src/town/travel.ts); the hub's also lists the open dungeons. Every map
   * has one; the walker lands on the tile just below it.
   */
  waystone: { x: number; y: number };
  /** Santuario de los Juramentos (the hub only): the altar's reading point, in tiles; it opens the boss shrine. */
  shrine?: { x: number; y: number };
  /** The signal pillar's reading point, in tiles (the hub only): it opens the online room window (create, or join by code). */
  beacon?: { x: number; y: number };
}

/** Rows of `fill`, then each stroke `[char, x, y, width, height]` painted over them in order. */
export function paintRows(cols: number, rows: number, fill: string, strokes: readonly (readonly [string, number, number, number, number])[]): string[] {
  const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => fill));
  for (const [ch, x, y, width, height] of strokes) {
    for (let ty = y; ty < y + height; ty++) for (let tx = x; tx < x + width; tx++) if (grid[ty]?.[tx] !== undefined) grid[ty]![tx] = ch;
  }
  return grid.map((row) => row.join(''));
}

/** The town's own light: the multiply it has always used. */
const TOWN_LOOK: MapLook = { ground: 'light', tint: ['#ffc4b4', '#c47f86'] };

const CRYPT = 'crypt-of-the-sword-king';
const FOREST = 'misty-forest';

export const REFUGIO: WorldMap = {
  id: 'refugio',
  nameKey: 'world.map.refugio',
  rows: TOWN.rows,
  // The waystone by the east road (a signpost): quick travel, so a stream never has to walk.
  // The Santuario de los Juramentos: an old statue on the south lawn serves as its altar.
  // The signal pillar on the south square: online rooms start from the town too.
  props: [...TOWN.props, { kind: 'notice-board', x: 28, y: 8 }, { kind: 'statue', x: 21, y: 12 }, { kind: 'pillar', x: 16, y: 12 }],
  // Smeargle, the move tutor (odd/tasks/movepools.md), by the stone house on the west lawn.
  // Two residents whose Sendas are their wounds (docs/lore/lore.md §4): Abra asleep in the corner by the stone house,
  // under the blanket the town left at its door, and Axew training alone by the tree at the town's north-east edge.
  npcs: [
    ...TOWN.npcs,
    // The shopkeeper's sister, back from the Frozen Ossuary (data/reunion.ts).
    { id: 'sister', role: 'sister', species: 'mightyena', x: 14, y: 6, lines: ['town.sister.1', 'town.sister.2', 'town.sister.3'], rotate: true, arrives: 'frozen-ossuary' },
    { id: 'tutor', role: 'tutor', species: 'smeargle', x: 6, y: 11, lines: ['town.tutor.1', 'town.tutor.open'], opens: 'tutor' },
    { id: 'sleeper', role: 'sleeper', species: 'abra', x: 2, y: 16, lines: ['town.resident.abra.1', 'town.resident.abra.1', 'town.resident.abra.2'], rotate: true, asleep: true, resident: { line: 'abra', after: ['town.resident.abra.after.1', 'town.resident.abra.after.2'] } },
    { id: 'trainee', role: 'trainee', species: 'axew', x: 29, y: 4, lines: ['town.resident.axew.1', 'town.resident.axew.2'], resident: { line: 'axew', after: ['town.resident.axew.after.1', 'town.resident.axew.after.2'] } },
  ],
  links: [{ id: 'east', ...TOWN.exit, to: 'ruinas', toLink: 'west' }],
  entrances: [],
  lore: [],
  wanderers: [],
  look: TOWN_LOOK,
  spawn: TOWN.spawn,
  board: TOWN.board,
  waystone: { x: 29, y: 8.5 },
  shrine: { x: 22, y: 15.5 },
  beacon: { x: 16.5, y: 15.5 },
};

/** Camino de las Ruinas: graves and broken pillars around the Crypt's gate, north of the road. */
export const RUINAS: WorldMap = {
  id: 'ruinas',
  nameKey: 'world.map.ruinas',
  rows: paintRows(40, 20, '.', [
    ['F', 0, 0, 40, 2],
    ['F', 0, 18, 40, 2],
    ['F', 0, 0, 2, 20],
    ['F', 38, 0, 2, 20],
    ['F', 30, 15, 8, 3],
    ['F', 2, 2, 4, 3],
    [',', 0, 10, 40, 2],
    [',', 19, 7, 2, 3],
  ]),
  props: [
    // The waystone (fast travel, src/town/travel.ts), by the arrival.
    { kind: 'notice-board', x: 5, y: 12 },
    { kind: 'crypt-gate', x: 18, y: 4 },
    { kind: 'grave', x: 12, y: 3 },
    { kind: 'grave', x: 25, y: 4 },
    { kind: 'pillar', x: 16, y: 5 },
    { kind: 'pillar-broken', x: 23, y: 5 },
    { kind: 'wall-ruin', x: 8, y: 6 },
    { kind: 'rubble', x: 29, y: 8 },
    { kind: 'flat-rocks', x: 17, y: 8 },
    { kind: 'tree-big', x: 33, y: 2 },
    { kind: 'tree-small', x: 3, y: 13 },
    { kind: 'statue', x: 8, y: 13 },
    { kind: 'notice-board', x: 3, y: 8 },
    { kind: 'big-bush', x: 13, y: 14 },
    { kind: 'stump', x: 24, y: 14 },
    { kind: 'bush', x: 27, y: 16 },
  ],
  // Torchic by the road where the graves start, keeping one small patch of the path lit.
  npcs: [{ id: 'kindler', role: 'kindler', species: 'torchic', x: 11, y: 9, lines: ['town.resident.torchic.1', 'town.resident.torchic.2'], resident: { line: 'torchic', after: ['town.resident.torchic.after.1', 'town.resident.torchic.after.2'] } }],
  links: [
    { id: 'west', x: 0, y: 10, width: 1, height: 2, to: 'refugio', toLink: 'east' },
    { id: 'east', x: 39, y: 10, width: 1, height: 2, to: 'mirador', toLink: 'west' },
  ],
  entrances: [{ dungeon: CRYPT, nameKey: 'world.map.ruinas', x: 19, y: 7, width: 2, height: 1, back: { x: 19, y: 9 } }],
  lore: [
    { id: 'knight', nameKey: 'world.lore.knight.name', x: 9, y: 15.5, lines: [{ key: 'world.lore.knight.1' }, { key: 'world.lore.knight.2', after: CRYPT }, { key: 'world.lore.knight.3', after: FOREST }] },
    { id: 'road-sign', nameKey: 'world.lore.sign.name', x: 4, y: 8.5, lines: [{ key: 'world.lore.sign.1' }, { key: 'world.lore.sign.2', after: CRYPT }] },
  ],
  wanderers: [{ id: 'ruins-pumpkaboo', species: 'pumpkabooSmall', x: 27, y: 13, radius: 3 }],
  waystone: { x: 6, y: 12.5 },
  look: { ground: 'dark', tint: ['#f2b2b0', '#9c6a80'], fog: 0.5, leaves: true },
};

/**
 * Paso del Mirador: a chasm splits the pass, one bridge crosses it. The
 * watchtower and a statue look at the eclipse, bigger here than anywhere;
 * north climbs to the crater, the southern treeline hides the Misty Forest.
 */
export const MIRADOR: WorldMap = {
  id: 'mirador',
  nameKey: 'world.map.mirador',
  rows: paintRows(44, 24, '.', [
    ['F', 0, 0, 44, 2],
    ['F', 0, 22, 44, 2],
    ['F', 0, 0, 2, 24],
    ['F', 42, 0, 2, 24],
    ['F', 2, 19, 18, 3],
    ['F', 24, 20, 18, 2],
    ['#', 14, 2, 6, 2],
    ['C', 20, 0, 4, 24],
    [',', 0, 11, 44, 2],
    ['=', 20, 11, 4, 2],
    [',', 32, 0, 2, 11],
    [',', 8, 13, 2, 6],
  ]),
  props: [
    // The waystone (fast travel, src/town/travel.ts), by the arrival.
    { kind: 'notice-board', x: 4, y: 9 },
    { kind: 'statue', x: 16, y: 5 },
    { kind: 'tower', x: 37, y: 3 },
    { kind: 'trunk', x: 10, y: 16 },
    { kind: 'tree-big', x: 3, y: 15 },
    { kind: 'big-bush', x: 5, y: 5 },
    { kind: 'tree-small', x: 28, y: 3 },
    { kind: 'tree-small', x: 3, y: 2 },
    { kind: 'stump', x: 12, y: 8 },
    { kind: 'pillar-broken', x: 26, y: 6 },
    { kind: 'rubble', x: 35, y: 15 },
    { kind: 'bush', x: 27, y: 16 },
    { kind: 'tree-small', x: 30, y: 17 },
    { kind: 'flat-rocks', x: 12, y: 14 },
  ],
  // Rowlet above the treeline, a few steps from the Misty Forest, keeping the watch it wants to be able to keep.
  npcs: [{ id: 'dozer', role: 'dozer', species: 'rowlet', x: 11, y: 15, lines: ['town.resident.rowlet.1', 'town.resident.rowlet.2'], resident: { line: 'rowlet', after: ['town.resident.rowlet.after.1', 'town.resident.rowlet.after.2'] } }],
  links: [
    { id: 'west', x: 0, y: 11, width: 1, height: 2, to: 'ruinas', toLink: 'east' },
    { id: 'east', x: 43, y: 11, width: 1, height: 2, to: 'lago', toLink: 'west' },
    { id: 'north', x: 32, y: 0, width: 2, height: 1, to: 'crater', toLink: 'south' },
  ],
  entrances: [{ dungeon: FOREST, nameKey: 'world.map.mirador', x: 8, y: 18, width: 2, height: 1, back: { x: 8, y: 16 } }],
  lore: [{ id: 'lookout', nameKey: 'world.lore.view.name', x: 17, y: 7.5, lines: [{ key: 'world.lore.view.1' }, { key: 'world.lore.view.2', after: CRYPT }, { key: 'world.lore.view.3', after: FOREST }] }],
  wanderers: [
    { id: 'pass-hoothoot', species: 'hoothoot', x: 29, y: 8, radius: 4 },
    { id: 'pass-foongus', species: 'foongus', x: 14, y: 16, radius: 2 },
  ],
  waystone: { x: 5, y: 9.5 },
  look: { ground: 'dark', tint: ['#ffb4a4', '#8e5a74'], fog: 0.35, leaves: true },
};

/** Cráter del Eclipse: ash and rock around a pit right under the eclipse; the Sima opens at its rim. */
export const CRATER: WorldMap = {
  id: 'crater',
  nameKey: 'world.map.crater',
  rows: paintRows(32, 26, '.', [
    ['#', 0, 0, 32, 2],
    ['#', 0, 24, 32, 2],
    ['#', 0, 0, 2, 26],
    ['#', 30, 0, 2, 26],
    ['#', 4, 8, 3, 3],
    ['#', 25, 6, 2, 2],
    ['#', 24, 18, 3, 2],
    ['#', 5, 19, 2, 2],
    ['#', 2, 2, 28, 2],
    ['C', 11, 8, 10, 6],
    ['C', 13, 7, 6, 1],
    ['C', 12, 14, 8, 1],
    ['C', 10, 9, 1, 4],
    ['C', 21, 9, 1, 4],
    [',', 15, 15, 2, 11],
  ]),
  props: [
    // The waystone (fast travel, src/town/travel.ts), by the arrival.
    { kind: 'notice-board', x: 12, y: 22 },
    { kind: 'statue', x: 23, y: 11 },
    { kind: 'pillar-broken', x: 8, y: 13 },
    { kind: 'pillar', x: 21, y: 16 },
    { kind: 'rubble', x: 9, y: 21 },
    { kind: 'flat-rocks', x: 18, y: 20 },
  ],
  // Shinx on the north rim, looking down where the Caminantes go.
  npcs: [{ id: 'watcher', role: 'watcher', species: 'shinx', x: 16, y: 6, lines: ['town.resident.shinx.1', 'town.resident.shinx.2'], resident: { line: 'shinx', after: ['town.resident.shinx.after.1'] } }],
  links: [{ id: 'south', x: 15, y: 25, width: 2, height: 1, to: 'mirador', toLink: 'north' }],
  entrances: [{ dungeon: SIMA_DUNGEON_ID, nameKey: 'world.sima.name', x: 15, y: 15, width: 2, height: 1, back: { x: 15, y: 17 } }],
  lore: [{ id: 'burnt-statue', nameKey: 'world.lore.crater.name', x: 24, y: 13.5, lines: [{ key: 'world.lore.crater.1' }, { key: 'world.lore.crater.2', after: CRYPT }, { key: 'world.lore.crater.3', after: FOREST }] }],
  wanderers: [],
  waystone: { x: 13, y: 22.5 },
  look: { ground: 'ash', tint: ['#ffa898', '#7a3e52'], fog: 0.6 },
};

/**
 * Aldea del Lago Negro: the second settlement, fishers' houses by a lake
 * that no longer reflects the sky; a pier runs into the black water.
 */
export const LAGO: WorldMap = {
  id: 'lago',
  nameKey: 'world.map.lago',
  rows: paintRows(36, 22, '.', [
    ['F', 0, 0, 36, 2],
    ['F', 0, 20, 36, 2],
    ['F', 0, 0, 2, 22],
    ['F', 34, 0, 2, 22],
    ['~', 22, 2, 12, 11],
    ['~', 26, 13, 8, 5],
    [',', 0, 11, 22, 2],
    [',', 10, 7, 8, 9],
    [',', 21, 13, 4, 1],
    ['=', 23, 5, 2, 8],
    // The way east to the Ciénaga: a gap in the treeline by the shore.
    ['.', 34, 18, 2, 2],
  ]),
  props: [
    // The waystone (fast travel, src/town/travel.ts), by the arrival.
    { kind: 'notice-board', x: 3, y: 9 },
    { kind: 'house-big', x: 3, y: 2 },
    { kind: 'house-moss', x: 12, y: 2 },
    { kind: 'house-wood', x: 4, y: 14 },
    { kind: 'house-wood', x: 13, y: 16 },
    { kind: 'fence', x: 18, y: 3 },
    { kind: 'frog-idol', x: 19, y: 15 },
    { kind: 'big-bush', x: 8, y: 17 },
    { kind: 'stump', x: 28, y: 19 },
    { kind: 'bush', x: 25, y: 18 },
    { kind: 'tree-small', x: 30, y: 18 },
    { kind: 'stall', x: 6, y: 8 },
    { kind: 'flat-rocks', x: 12, y: 12 },
    { kind: 'pillar-broken', x: 10, y: 6 },
    { kind: 'rubble', x: 15, y: 15 },
  ],
  npcs: [
    { id: 'fisher', role: 'fisher', species: 'cubone', x: 24, y: 7, lines: ['world.npc.fisher.1', 'world.npc.fisher.2'], resident: { line: 'cubone', after: ['world.npc.fisher.after.1', 'world.npc.fisher.2'] } },
    // Dreepy on the shore, drifting towards water it half remembers.
    { id: 'drifter', role: 'drifter', species: 'dreepy', x: 20, y: 8, lines: ['town.resident.dreepy.1', 'town.resident.dreepy.2'], resident: { line: 'dreepy', after: ['town.resident.dreepy.after.1', 'town.resident.dreepy.after.2'] } },
    // Piplup beside the fisher on the pier, by the only hole down to the water, refusing whatever it is offered.
    { id: 'proud', role: 'proud', species: 'piplup', x: 24, y: 8, lines: ['town.resident.piplup.1', 'town.resident.piplup.2'], resident: { line: 'piplup', after: ['town.resident.piplup.after.1'] } },
    {
      id: 'keeper',
      role: 'keeper',
      species: 'litwick',
      x: 16,
      y: 9,
      lines: ['world.npc.keeper.1', 'world.npc.keeper.2', 'world.npc.keeper.3', 'world.npc.keeper.4'],
      rotate: true,
      resident: { line: 'litwick', after: ['world.npc.keeper.1', 'world.npc.keeper.after.1', 'world.npc.keeper.3', 'world.npc.keeper.4'] },
    },
    // Zorua, the quiet child of the village square (its Senda's «fuente de la aldea»; the map has no fountain prop, so the
    // flat stones of the square stand for it): a small Pokémon until its Senda is done, then the big fox it grew into.
    {
      id: 'fox',
      role: 'fox',
      species: 'zoroark',
      x: 13,
      y: 13,
      lines: ['town.resident.zorua.1', 'town.resident.zorua.2'],
      rotate: true,
      resident: { line: 'zorua', after: ['town.resident.zorua.after.1'], disguise: { species: 'shroomish', nameKey: 'town.name.child' }, revealed: ['town.resident.zorua.revealed.1'] },
    },
    // The oracle evolves the gacha species (odd/tasks/gacha-evolutions.md T5, user decision 2026-10-26).
    { id: 'oracle', role: 'oracle', species: 'phantump', x: 7, y: 11, lines: ['world.npc.oracle.2', 'world.npc.oracle.evolve', 'world.npc.oracle.open'], opens: 'evolve' },
  ],
  links: [
    { id: 'west', x: 0, y: 11, width: 1, height: 2, to: 'mirador', toLink: 'east' },
    { id: 'east', x: 35, y: 18, width: 1, height: 2, to: 'cienaga', toLink: 'west' },
  ],
  // The Flooded Caves: a sunken stair going down into the black water at the far end of the pier.
  entrances: [{ dungeon: 'flooded-caves', nameKey: 'dungeon.caves.name', x: 23, y: 6, width: 2, height: 1, back: { x: 23, y: 8 } }],
  lore: [{ id: 'idol', nameKey: 'world.lore.idol.name', x: 20, y: 16.5, lines: [{ key: 'world.lore.idol.1' }, { key: 'world.lore.idol.2', after: CRYPT }, { key: 'world.lore.idol.3', after: FOREST }] }],
  wanderers: [{ id: 'lake-spinarak', species: 'spinarak', x: 27, y: 19, radius: 2 }],
  waystone: { x: 4, y: 9.5 },
  look: { ground: 'dark', tint: ['#e8b0b8', '#6a5a80'], fog: 0.8 },
};

const SWAMP = 'toxic-swamp';
const CAVES = 'flooded-caves';

/**
 * Ciénaga del Cielo Roto: the drowned land east of the Black Lake, where the
 * eclipse's light first fell. Black pools, dead trees, a fallen crystal that
 * hums, and the mouth of the Toxic Swamp between two broken pillars; a
 * Croagunk hermit lives by the path.
 */
export const CIENAGA: WorldMap = {
  id: 'cienaga',
  nameKey: 'world.map.cienaga',
  rows: paintRows(40, 24, '.', [
    ['F', 0, 0, 40, 2],
    ['F', 0, 22, 40, 2],
    ['F', 0, 0, 2, 24],
    ['F', 38, 0, 2, 24],
    ['F', 2, 2, 3, 3],
    ['F', 34, 19, 4, 3],
    ['~', 5, 4, 7, 4],
    ['~', 28, 4, 7, 4],
    ['~', 8, 15, 7, 4],
    ['~', 25, 13, 6, 4],
    [',', 0, 11, 22, 2],
    [',', 20, 5, 2, 6],
    [',', 22, 11, 18, 2],
  ]),
  props: [
    // The waystone (fast travel, src/town/travel.ts), by the arrival.
    { kind: 'notice-board', x: 3, y: 9 },
    { kind: 'pillar-broken', x: 18, y: 2 },
    { kind: 'pillar-broken', x: 23, y: 2 },
    { kind: 'trunk', x: 14, y: 3 },
    { kind: 'trunk', x: 26, y: 8 },
    { kind: 'trunk', x: 4, y: 17 },
    { kind: 'stump', x: 16, y: 9 },
    { kind: 'stump', x: 33, y: 10 },
    { kind: 'rubble', x: 13, y: 13 },
    { kind: 'frog-idol', x: 6, y: 9 },
    { kind: 'flat-rocks', x: 17, y: 16 },
    { kind: 'statue', x: 34, y: 14 },
    { kind: 'bush', x: 24, y: 18 },
    { kind: 'big-bush', x: 30, y: 18 },
  ],
  npcs: [{ id: 'hermit', role: 'hermit', species: 'croagunk', x: 12, y: 10, lines: ['world.npc.hermit.1', 'world.npc.hermit.2', 'world.npc.hermit.3'], rotate: true, news: { after: 'frozen-ossuary', lines: ['world.npc.hermit.news.1'] } }],
  links: [
    { id: 'west', x: 0, y: 11, width: 1, height: 2, to: 'lago', toLink: 'east' },
    { id: 'east', x: 39, y: 11, width: 1, height: 2, to: 'invierno', toLink: 'west' },
  ],
  entrances: [{ dungeon: SWAMP, nameKey: 'world.map.cienaga', x: 20, y: 4, width: 2, height: 1, back: { x: 20, y: 7 } }],
  lore: [
    {
      id: 'crystal',
      nameKey: 'world.lore.crystal.name',
      x: 35,
      y: 17.5,
      lines: [{ key: 'world.lore.crystal.1' }, { key: 'world.lore.crystal.2', after: CAVES }, { key: 'world.lore.crystal.3', after: SWAMP }],
    },
  ],
  wanderers: [
    { id: 'mire-skrelp', species: 'skrelp', x: 22, y: 19, radius: 2 },
    { id: 'mire-venipede', species: 'venipede', x: 30, y: 10, radius: 3 },
  ],
  waystone: { x: 4, y: 9.5 },
  look: { ground: 'dark', tint: ['#9fb888', '#3e3a58'], fog: 0.9 },
};

const OSSUARY = 'frozen-ossuary';

/**
 * Aldea del Último Invierno: a hamlet beyond the swamp where the Eclipse's
 * night caught everyone asleep. Its houses are shut and its beds are made; the
 * mouth of the Frozen Ossuary opens in the rock to the north. A Snorunt makes
 * noise so nobody else sits down, and a Klefki keeps every door's key.
 */
export const INVIERNO: WorldMap = {
  id: 'invierno',
  nameKey: 'world.map.invierno',
  rows: paintRows(40, 24, '.', [
    ['F', 0, 0, 40, 2],
    ['F', 0, 22, 40, 2],
    ['F', 0, 0, 2, 24],
    ['F', 38, 0, 2, 24],
    ['F', 2, 2, 3, 3],
    ['F', 34, 19, 4, 3],
    ['#', 19, 2, 16, 3],
    ['~', 29, 15, 6, 3],
    [',', 0, 11, 28, 2],
    [',', 26, 4, 2, 7],
  ]),
  props: [
    // The waystone (fast travel, src/town/travel.ts), by the arrival.
    { kind: 'notice-board', x: 3, y: 9 },
    { kind: 'house-big', x: 7, y: 4 },
    { kind: 'house-wood', x: 14, y: 6 },
    { kind: 'house-stone', x: 6, y: 15 },
    { kind: 'house-wood', x: 14, y: 14 },
    { kind: 'fence', x: 11, y: 7 },
    { kind: 'fence', x: 10, y: 17 },
    { kind: 'stump', x: 18, y: 9 },
    { kind: 'trunk', x: 21, y: 14 },
    { kind: 'pillar-broken', x: 24, y: 5 },
    { kind: 'pillar', x: 29, y: 5 },
    { kind: 'grave', x: 32, y: 6 },
    { kind: 'big-bush', x: 34, y: 11 },
    { kind: 'rubble', x: 21, y: 6 },
    { kind: 'bush', x: 24, y: 19 },
    { kind: 'tree-small', x: 3, y: 18 },
    { kind: 'tree-big', x: 17, y: 18 },
  ],
  npcs: [
    { id: 'waker', role: 'waker', species: 'snorunt', x: 23, y: 10, lines: ['world.npc.waker.1', 'world.npc.waker.2', 'world.npc.waker.3'], rotate: true, news: { after: OSSUARY, lines: ['world.npc.waker.news.1', 'world.npc.waker.news.2'] } },
    { id: 'keys', role: 'keys', species: 'klefki', x: 12, y: 10, lines: ['world.npc.keys.1', 'world.npc.keys.2', 'world.npc.keys.3'], rotate: true, news: { after: OSSUARY, lines: ['world.npc.keys.news.1'] } },
    { id: 'moon', role: 'moon', species: 'lunatone', x: 27, y: 13, lines: ['world.npc.moon.1', 'world.npc.moon.2', 'world.npc.moon.open'], opens: 'lunatic', news: { after: OSSUARY, lines: ['world.npc.moon.news.1', 'world.npc.moon.open'] } },
  ],
  links: [{ id: 'west', x: 0, y: 11, width: 1, height: 2, to: 'cienaga', toLink: 'east' }],
  entrances: [{ dungeon: OSSUARY, nameKey: 'world.map.invierno', x: 26, y: 5, width: 2, height: 1, back: { x: 26, y: 8 } }],
  lore: [
    {
      id: 'beds',
      nameKey: 'world.lore.beds.name',
      x: 15.5,
      y: 17.5,
      lines: [{ key: 'world.lore.beds.1' }, { key: 'world.lore.beds.2', after: SWAMP }, { key: 'world.lore.beds.3', after: OSSUARY }],
    },
  ],
  wanderers: [
    { id: 'snow-sneasel', species: 'sneasel', x: 31, y: 12, radius: 3 },
    { id: 'snow-snorunt', species: 'snorunt', x: 24, y: 16, radius: 2 },
  ],
  waystone: { x: 4, y: 9.5 },
  look: { ground: 'snow', tint: ['#d4def2', '#5b5f92'], fog: 0.35, snow: true },
};

export const WORLD: Readonly<Record<WorldMapId, WorldMap>> = { refugio: REFUGIO, ruinas: RUINAS, mirador: MIRADOR, crater: CRATER, lago: LAGO, cienaga: CIENAGA, invierno: INVIERNO };

export const HUB: WorldMapId = 'refugio';
