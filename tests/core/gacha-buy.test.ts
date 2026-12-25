import { describe, expect, it } from 'vitest';
import type { Collection } from '../../src/core/collection';
import { buySpecies, pull } from '../../src/core/gacha';
import { seedRng } from '../../src/core/rng';
import { GACHA, GACHA_POOL, GACHA_PRICES } from '../../src/data/gacha';
import { lineForms } from '../../src/data/player-evolutions';

/** Mimikyu also sells the Pokémon outright (owner, 2026-12-25): for Pokémonedas, or for the tokens duplicates leave. */
describe('buying a Pokémon at the stall', () => {
  for (const { species, rarity } of GACHA_POOL) {
    const price = GACHA_PRICES[rarity];

    it(`${species}: for its exact Pokémonedas, leaving tokens and both pities alone`, () => {
      const state: Collection = { coins: price.coins, tokens: 2, pity: 4, shinyPity: 9 };
      expect(buySpecies(state, species, 'coins')).toEqual({ coins: 0, tokens: 2, pity: 4, shinyPity: 9, owned: [species] });
    });

    it(`${species}: for its exact tokens, leaving the Pokémonedas alone`, () => {
      expect(buySpecies({ coins: 7, tokens: price.tokens }, species, 'tokens')).toEqual({ coins: 7, tokens: 0, owned: [species] });
    });

    it(`${species}: never one short, whatever the other currency holds`, () => {
      expect(buySpecies({ coins: price.coins - 1, tokens: 999 }, species, 'coins')).toBeNull();
      expect(buySpecies({ coins: 99_999, tokens: price.tokens - 1 }, species, 'tokens')).toBeNull();
      expect(buySpecies({ coins: 99_999 }, species, 'tokens')).toBeNull();
    });

    it(`${species}: never twice, in any form of its line`, () => {
      for (const form of lineForms(species)) expect(buySpecies({ coins: 99_999, tokens: 99, owned: [form] }, species, 'coins'), form).toBeNull();
    });
  }

  it('sells only what the pool holds', () => {
    expect(buySpecies({ coins: 99_999 }, 'cubone', 'coins')).toBeNull();
    expect(buySpecies({ coins: 99_999 }, 'kadabra', 'coins')).toBeNull();
  });

  it('a rare costs more than a common, and any of them more than one pull', () => {
    expect(GACHA_PRICES.common.coins).toBeGreaterThan(GACHA.cost);
    expect(GACHA_PRICES.rare.coins).toBeGreaterThan(GACHA_PRICES.common.coins);
    expect(GACHA_PRICES.rare.tokens).toBeGreaterThan(GACHA_PRICES.common.tokens);
  });
});

describe('tokens from duplicates', () => {
  it('a duplicate leaves its tokens beside the refund; a new species leaves none', () => {
    const all: Collection = { coins: 1000, tokens: 3, owned: GACHA_POOL.map((e) => e.species) };
    const dup = pull(all, seedRng(5))!;
    expect(dup.result.duplicate).toBe(true);
    expect(dup.state.tokens).toBe(3 + GACHA.duplicateTokens);
    expect(dup.state.coins).toBe(1000 - GACHA.cost + GACHA.duplicateRefund);
    const fresh = pull({ coins: 1000 }, seedRng(5))!;
    expect(fresh.result.duplicate).toBe(false);
    expect(fresh.state.tokens ?? 0).toBe(0);
  });
});
