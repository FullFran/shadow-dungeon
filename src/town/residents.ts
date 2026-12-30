import { chaptersCleared, type StoryProgress } from '../core/story';
import type { ChallengeLine } from '../data/dungeons';
import type { NpcSpecies, TownNpc } from '../data/town';
import { WORLD, type WorldMap, type WorldMapId } from '../data/world';

/**
 * The Sendas are the residents' wounds (docs/lore/lore.md §4, owner
 * 2026-10-27). A resident says its `lines` until a chapter of its Senda is
 * closed in the save's `story` (the same source the gallery reads), then its
 * `after` lines: it recognises you. A disguised resident (Zorua) keeps its
 * disguise until the whole Senda is done; then it shows as itself and says
 * its `revealed` lines. Pure: the town scene passes the progress in, so no
 * save field or migration is involved.
 */
export const RECOGNISED_AT = 1;
export const REVEALED_AT = 3;

/** What an NPC looks like and says now. */
export interface NpcView {
  species: NpcSpecies;
  /** i18n key of the name on the dialog box. */
  nameKey: string;
  lines: readonly string[];
  rotate?: boolean;
}

/** The map as it stands for a player who has cleared `cleared`: without the NPCs who have not arrived yet. The same object when nobody is missing. */
export function mapNow(map: WorldMap, cleared: ReadonlySet<string>): WorldMap {
  const npcs = map.npcs.filter((n) => !n.arrives || cleared.has(n.arrives));
  return npcs.length === map.npcs.length ? map : { ...map, npcs };
}

const NOTHING: ReadonlySet<string> = new Set();

/** Its lines with the news of a cleared dungeon, if it has any to tell. */
function linesNow(npc: TownNpc, cleared: ReadonlySet<string>): readonly string[] {
  if (!npc.news || !cleared.has(npc.news.after)) return npc.lines;
  return npc.rotate ? [...npc.news.lines, ...npc.lines] : npc.news.lines;
}

export function npcView(npc: TownNpc, story: StoryProgress | undefined, cleared: ReadonlySet<string> = NOTHING): NpcView {
  const own: NpcView = { species: npc.species, nameKey: `town.name.${npc.role}`, lines: linesNow(npc, cleared), ...(npc.rotate ? { rotate: true } : {}) };
  const resident = npc.resident;
  if (!resident) return own;
  const closed = chaptersCleared(story, resident.line);
  if (resident.disguise && closed >= REVEALED_AT) return { ...own, lines: resident.revealed ?? resident.after };
  const lines = closed >= RECOGNISED_AT ? resident.after : npc.lines;
  return resident.disguise ? { ...own, species: resident.disguise.species, nameKey: resident.disguise.nameKey, lines } : { ...own, lines };
}

/** The resident whose wound Senda `line` is, and the map it lives on. */
export function residentOf(line: ChallengeLine): { map: WorldMapId; npc: TownNpc } | null {
  for (const map of Object.values(WORLD)) {
    const npc = map.npcs.find((n) => n.resident?.line === line);
    if (npc) return { map: map.id, npc };
  }
  return null;
}
