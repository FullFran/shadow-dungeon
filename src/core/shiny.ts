import type { Difficulty } from '../data/difficulty';
import { GACHA_POOL } from '../data/gacha';
import { lineRoot } from '../data/player-evolutions';
import { SENDA_GAUNTLETS } from '../data/shrine';
import { PLAYABLE_SPECIES, type SpeciesId } from '../data/species';
import type { Collection } from './collection';

/**
 * Shiny skins (odd/tasks/shiny-echo.md, docs/gacha-roster-plan.md §5.1),
 * pure: a skin belongs to a line (keyed by its first form), so every form of
 * the line wears it and evolving never loses it. It is cosmetic only: no
 * rule here or anywhere in the simulation reads it, only the sprite choice.
 * A gacha line's skin comes from a shiny pull (core/gacha.ts); a line outside
 * the gacha pool (a starter's) unlocks it by winning its Senda's last oath on
 * Lunatic (issue #68; until 0.19.0 its challenge on Pesadilla paid it, and
 * who got it that way keeps it). A new skin is worn at once; the player can
 * take it off.
 */

/** Every line with a skin: the first forms of the playable species, in roster order. */
export const SHINY_LINES: readonly SpeciesId[] = PLAYABLE_SPECIES.filter((id) => lineRoot(id) === id);

/** The Sendas' last oaths that unlock a skin: those of the lines the gacha does not sell (the starters'). */
export const SHINY_OATHS = SENDA_GAUNTLETS.filter((g) => !GACHA_POOL.some((p) => lineRoot(p.species) === g.line));

/** The line whose skin the oath `id` pays on `difficulty`; null when it pays none. */
export const oathShinyLine = (id: string, difficulty: Difficulty): SpeciesId | null => (difficulty === 'lunatic' ? (SHINY_OATHS.find((g) => g.id === id)?.line ?? null) : null);

/** Whether `species`' line has its skin unlocked. */
export const hasShiny = (c: Pick<Collection, 'shinies'>, species: SpeciesId): boolean => (c.shinies ?? []).includes(lineRoot(species));

/** Whether `species` plays with its line's skin on (unlocked and worn). */
export const wearsShiny = (c: Pick<Collection, 'shinies' | 'shinyWorn'>, species: SpeciesId): boolean => hasShiny(c, species) && (c.shinyWorn ?? []).includes(lineRoot(species));

/** The collection with `species`' line skin unlocked and worn; the same object when it already was unlocked. */
export function unlockShiny<C extends Collection>(c: C, species: SpeciesId): C {
  const line = lineRoot(species);
  if (hasShiny(c, line)) return c;
  return { ...c, shinies: [...(c.shinies ?? []), line], shinyWorn: [...(c.shinyWorn ?? []), line] };
}

/** The collection with `species`' line skin put on or taken off; unchanged when it is not unlocked. */
export function wearShiny<C extends Collection>(c: C, species: SpeciesId, on: boolean): C {
  const line = lineRoot(species);
  if (!hasShiny(c, line) || wearsShiny(c, line) === on) return c;
  const others = (c.shinyWorn ?? []).filter((id) => id !== line);
  return { ...c, shinyWorn: on ? [...others, line] : others };
}

/** The collection after winning the oath `id` with `species`: a skin-giving one unlocks its line's skin for whoever fought with that family (in a room anyone may join). */
export function oathShiny<C extends Collection>(c: C, id: string, difficulty: Difficulty, species: SpeciesId): C {
  const line = oathShinyLine(id, difficulty);
  return line !== null && lineRoot(species) === line ? unlockShiny(c, line) : c;
}
