import { describe, expect, it } from 'vitest';
import { memoryStore } from '../../src/adapters/storage';
import { buyAt, revealText, tokenText } from '../../src/app/gacha';
import { saleRows } from '../../src/app/gacha-model';
import { SAVE_FIELD_RULES } from '../../src/app/profile-merge';
import { EMPTY_SAVE, loadSave, sanitize, writeSave } from '../../src/app/save';
import { GACHA, GACHA_POOL, GACHA_PRICES } from '../../src/data/gacha';
import { setLanguage } from '../../src/i18n';

describe('Mimikyu sells: the save', () => {
  it('writes the purchase, and nothing when it is refused', () => {
    const store = memoryStore();
    writeSave(store, { ...EMPTY_SAVE, coins: GACHA_PRICES.rare.coins, tokens: 1 });
    expect(buyAt(store, 'abra', 'tokens')).toBeNull();
    expect(loadSave(store)).toMatchObject({ coins: GACHA_PRICES.rare.coins, tokens: 1 });
    expect(buyAt(store, 'abra', 'coins')).toEqual(loadSave(store));
    expect(loadSave(store)).toMatchObject({ coins: 0, tokens: 1, owned: ['abra'] });
  });

  it('keeps tokens as a whole count, absent when there are none, and with the kept side of a merge', () => {
    expect(sanitize({ coins: 0, upgrades: {}, tokens: 4 }).tokens).toBe(4);
    for (const bad of [0, -3, 1.5, 'x', null, Number.NaN]) expect(sanitize({ coins: 0, upgrades: {}, tokens: bad }).tokens ?? 0, String(bad)).toBeLessThanOrEqual(1);
    expect('tokens' in sanitize({ coins: 0, upgrades: {}, tokens: -3 })).toBe(false);
    expect('tokens' in sanitize({ coins: 0, upgrades: {} })).toBe(false);
    expect(SAVE_FIELD_RULES.tokens).toBe('economy');
  });
});

describe('Mimikyu sells: what the stall shows', () => {
  it('lists every line still missing with both prices and what can pay for it', () => {
    const rows = saleRows({ coins: GACHA_PRICES.common.coins, tokens: GACHA_PRICES.common.tokens, owned: ['prinplup'] });
    expect(rows.map((r) => r.species)).toEqual(GACHA_POOL.map((e) => e.species).filter((s) => s !== 'piplup'));
    for (const row of rows) {
      expect(row.price).toEqual(GACHA_PRICES[row.rarity]);
      expect(row.can).toEqual({ coins: row.rarity === 'common', tokens: row.rarity === 'common' });
    }
    expect(saleRows({ coins: 0, owned: GACHA_POOL.map((e) => e.species) })).toEqual([]);
  });

  it('says the tokens a duplicate leaves, in both languages', () => {
    for (const lang of ['es', 'en'] as const) {
      setLanguage(lang);
      expect(tokenText(1)).toMatch(/^1 /);
      expect(tokenText(5)).toMatch(/^5 /);
      expect(tokenText(1).slice(2)).not.toBe(tokenText(5).slice(2));
      expect(revealText({ species: 'piplup', rarity: 'common', duplicate: true, refund: 40, shiny: false })).toContain(tokenText(GACHA.duplicateTokens));
    }
    setLanguage('es');
  });
});
