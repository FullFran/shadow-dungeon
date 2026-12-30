/**
 * Lore of each dungeon as data (i18n keys): its name, a subtitle for the
 * title card, a few lines of legend (the first one shows in the dungeon
 * select) and, for the Crypt and the Forest, a line per floor for the floor
 * card. Provisional, see docs/gdd.md §3.
 */
export interface DungeonLore {
  id: string;
  nameKey: string;
  subtitleKey: string;
  loreKeys: readonly string[];
  /** A short line per floor for the floor card (Touhou style); index 0 is floor 1 (shown under the entry title). */
  floorKeys?: readonly string[];
  /** A challenge's line after its boss falls (the end screen of a victory). */
  victoryKey?: string;
}

export const DUNGEON_LORE: readonly DungeonLore[] = [
  {
    id: 'crypt-of-the-sword-king',
    nameKey: 'dungeon.crypt.name',
    subtitleKey: 'dungeon.crypt.subtitle',
    loreKeys: ['dungeon.crypt.lore.1', 'dungeon.crypt.lore.2', 'dungeon.crypt.lore.3'],
    floorKeys: [1, 2, 3, 4, 5, 6].map((floor) => `dungeon.crypt.floor.${floor}`),
  },
  {
    id: 'misty-forest',
    nameKey: 'dungeon.forest.name',
    subtitleKey: 'dungeon.forest.subtitle',
    loreKeys: ['dungeon.forest.lore.1', 'dungeon.forest.lore.2'],
    floorKeys: [1, 2, 3, 4, 5, 6, 7, 8].map((floor) => `dungeon.forest.floor.${floor}`),
  },
  {
    id: 'flooded-caves',
    nameKey: 'dungeon.caves.name',
    subtitleKey: 'dungeon.caves.subtitle',
    loreKeys: ['dungeon.caves.lore.1', 'dungeon.caves.lore.2'],
    floorKeys: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((floor) => `dungeon.caves.floor.${floor}`),
  },
  {
    id: 'toxic-swamp',
    nameKey: 'dungeon.swamp.name',
    subtitleKey: 'dungeon.swamp.subtitle',
    loreKeys: ['dungeon.swamp.lore.1', 'dungeon.swamp.lore.2'],
    floorKeys: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((floor) => `dungeon.swamp.floor.${floor}`),
  },
  {
    id: 'frozen-ossuary',
    nameKey: 'dungeon.ossuary.name',
    subtitleKey: 'dungeon.ossuary.subtitle',
    loreKeys: ['dungeon.ossuary.lore.1', 'dungeon.ossuary.lore.2'],
    floorKeys: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((floor) => `dungeon.ossuary.floor.${floor}`),
  },
  {
    id: 'eclipse-chasm',
    nameKey: 'dungeon.eclipse.name',
    subtitleKey: 'dungeon.eclipse.subtitle',
    loreKeys: ['dungeon.eclipse.lore.1', 'dungeon.eclipse.lore.2'],
  },
];
