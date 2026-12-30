import { OSSUARY } from './dungeons';
import type { NpcSpecies } from './town';

/**
 * The first answered plea (odd/tasks/frozen-ossuary.md S5): Poochyena, the
 * shopkeeper, asked for her sister ("a notch in her ear", `sima.plea.shop.1`).
 * Mightyena guarded the Frozen Ossuary's sleepers; with Froslass's song over
 * she walks back into the Refugio. Played once per device, alone, on the
 * first town arrival after the Ossuary is cleared (town/reunion.ts), and
 * again from the gallery. From then on she stands by the shop (data/world.ts).
 */
export type ReunionSpeaker = 'sister' | 'shop';

export const REUNION_CAST: Record<ReunionSpeaker, { species: NpcSpecies; nameKey: string }> = {
  sister: { species: 'mightyena', nameKey: 'town.name.sister' },
  shop: { species: 'poochyena', nameKey: 'town.name.shop' },
};

/** Who says each line, in order; its text is `reunion.shop.<n>`. */
export const REUNION_LINES: readonly ReunionSpeaker[] = ['sister', 'shop', 'shop', 'sister', 'shop', 'sister', 'shop', 'shop'];
export const reunionKey = (index: number): string => `reunion.shop.${index + 1}`;

/** Where it happens, in tiles of the hub: the player to one side, the sister coming up from the road to the shopkeeper. */
export const REUNION_STAGE = {
  after: OSSUARY.id,
  map: 'refugio',
  /** Hidden while the scene plays: she is the one walking. */
  npcId: 'sister',
  player: { x: 13.6, y: 8.6 },
  enter: { x: 25, y: 10.6 },
  speak: { x: 16.5, y: 8.2 },
} as const;
