import { lineForms, lineRoot, type MaterialTier } from '../data/player-evolutions';
import { isPlayable, isStarter, STARTER_SPECIES, type SpeciesId } from '../data/species';

/**
 * The player's collection (odd/tasks/gacha-evolutions.md), pure: the species
 * won at the gacha and the evolved starters, kept as their current form (an
 * evolution replaces it), the awakening steps of the species that never
 * evolve (Mimikyu), the evolution materials per line, the gacha's pity
 * counters and the shiny skins (unlocked and worn, per line). The save
 * facade (app/save.ts) stores it; the starters are always owned and only
 * listed once evolved (odd/tasks/roster-parity.md). Pure and portable so a
 * server can run the same rules later.
 */
export interface Collection {
  coins: number;
  /** Gacha species and evolved starters, as their current form, in the order obtained. */
  owned?: readonly SpeciesId[];
  /** Evolution materials per line (keyed by the line's first form) and tier. */
  materials?: Readonly<Partial<Record<SpeciesId, Materials>>>;
  /** Awakening steps taken per species that never evolves (data/player-evolutions.ts `PLAYER_AWAKENINGS`). */
  awakened?: Readonly<Partial<Record<SpeciesId, number>>>;
  /** Gacha pulls since the last rare (the pity counter). */
  pity?: number;
  /** Tokens left by the gacha's duplicates, spent on buying a line outright (core/gacha.ts `buySpecies`). */
  tokens?: number;
  /** Lines (keyed by their first form) whose shiny skin is unlocked (core/shiny.ts). */
  shinies?: readonly SpeciesId[];
  /** Lines whose unlocked shiny skin is worn (a subset of `shinies`). */
  shinyWorn?: readonly SpeciesId[];
  /** Gacha pulls since the last shiny (its own pity counter). */
  shinyPity?: number;
  /** Lines picked as female (absent = all male; cosmetic; core/gender.ts). */
  females?: readonly SpeciesId[];
}

/** A line's materials, per tier. */
export type Materials = Readonly<Partial<Record<MaterialTier, number>>>;

/** Everyone a player can play as: the starters (an evolved one as its current form, in its place), then the owned gacha species. */
export function rosterOf(collection: Pick<Collection, 'owned'>): SpeciesId[] {
  const owned = (collection.owned ?? []).filter((id) => isPlayable(id) && !isStarter(id));
  const starters = STARTER_SPECIES.map((s) => owned.find((id) => lineRoot(id) === s) ?? s);
  return [...new Set([...starters, ...owned.filter((id) => !isStarter(lineRoot(id)))])];
}

/**
 * Everyone a player can pick: each roster entry with the earlier forms of
 * its line before it (owner decision 2026-11-11: evolving never takes a form
 * away). `rosterOf` stays one current form per line: evolving and the evolve
 * window read it.
 */
export const selectableOf = (collection: Pick<Collection, 'owned'>): SpeciesId[] => [...new Set(rosterOf(collection).flatMap(lineForms))];

/** The form a player has of `species`' line (its current form; `species` itself when none is in the roster). */
export const currentForm = (collection: Pick<Collection, 'owned'>, species: SpeciesId): SpeciesId =>
  rosterOf(collection).find((id) => lineRoot(id) === lineRoot(species)) ?? species;

/** Awakening steps taken by `species` (0 for any species that does not awaken). */
export const awakenedOf = (collection: Pick<Collection, 'awakened'>, species: SpeciesId): number => collection.awakened?.[species] ?? 0;
