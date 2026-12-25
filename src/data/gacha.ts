import type { SpeciesId } from './species';

/**
 * Phantump's stall, the gacha (odd/tasks/gacha-evolutions.md T2): one table
 * drives the pull (core/gacha.ts) and the stall's window. A pull costs
 * `cost` Pokémonedas and gives one first form of a line: a rare one with
 * `rareRate`, and surely by the `hardPity`-th pull since the last rare.
 * A species whose line is already owned refunds `duplicateRefund`.
 * Besides, a duplicate leaves `duplicateTokens` tokens ("chapas"), and Mimikyu
 * sells any missing line outright for Pokémonedas or tokens (`GACHA_PRICES`;
 * owner, 2026-12-25), so luck alone never decides who you play.
 * Abra, Axew and Dreepy are rare (their lines end in the strongest forms);
 * Piplup, Shinx, Torchic and Rowlet are common. Provisional numbers.
 *
 * Shiny (odd/tasks/shiny-echo.md, docs/gacha-roster-plan.md §5.1): any pull
 * is shiny with `shinyRate`, and surely by the `shinyPity`-th pull since the
 * last shiny (a pity counter of its own). A shiny unlocks its line's skin,
 * even when the species is a duplicate (the refund still comes back).
 */
export type GachaRarity = 'common' | 'rare';

export const GACHA = { cost: 100, rareRate: 0.15, hardPity: 10, duplicateRefund: 40, duplicateTokens: 1, shinyRate: 0.025, shinyPity: 80 } as const;

/** What a missing line costs outright, per rarity: Pokémonedas or tokens, one or the other. Provisional numbers. */
export const GACHA_PRICES: Readonly<Record<GachaRarity, { coins: number; tokens: number }>> = {
  common: { coins: 300, tokens: 4 },
  rare: { coins: 800, tokens: 8 },
};

export const GACHA_POOL: readonly { species: SpeciesId; rarity: GachaRarity }[] = [
  { species: 'piplup', rarity: 'common' },
  { species: 'shinx', rarity: 'common' },
  { species: 'abra', rarity: 'rare' },
  { species: 'axew', rarity: 'rare' },
  { species: 'dreepy', rarity: 'rare' },
  { species: 'torchic', rarity: 'common' },
  { species: 'rowlet', rarity: 'common' },
];
