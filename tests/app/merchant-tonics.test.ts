import { describe, expect, it } from 'vitest';
import { addToBag, dropBought, hasRoomFor } from '../../src/app/bag-model';
import { BAG, CONSUMABLES, CONSUMABLE_IDS } from '../../src/data/consumables';
import { DUNGEONS, CHALLENGES } from '../../src/data/dungeons';
import { catalog, LANGUAGES } from '../../src/i18n';

const TONIC = 'dew-tonic' as const;
const full = CONSUMABLES[TONIC].perSlot;
const others = CONSUMABLE_IDS.filter((id) => id !== TONIC).slice(0, BAG.slots).map((id) => ({ id, count: 1 }));

describe('the merchant echo sells tonics into the bag (issue #69)', () => {
  it('a bought unit joins its slot, else takes a free one, and never overfills the bag', () => {
    expect(addToBag([null, { id: TONIC, count: 1 }, null], TONIC)).toEqual([null, { id: TONIC, count: 2 }, null]);
    expect(addToBag([others[0]!, null, null], TONIC)).toEqual([others[0], { id: TONIC, count: 1 }, null]);
    expect(hasRoomFor(others, TONIC)).toBe(false);
    expect(addToBag(others, TONIC)).toEqual(others);
    // A full slot does not spill into a second one: a kind has one slot.
    expect(hasRoomFor([{ id: TONIC, count: full }, null, null], TONIC)).toBe(false);
  });

  it('a run without a bag has no room', () => expect(hasRoomFor([], TONIC)).toBe(false));

  it('rewinding the floor takes back the units whose price came back, and only those', () => {
    expect(dropBought([{ id: TONIC, count: 2 }, null, null], TONIC, 1, 0)).toEqual({ bag: [{ id: TONIC, count: 1 }, null, null], bought: 0 });
    // Bought on an earlier floor: it stays.
    expect(dropBought([{ id: TONIC, count: 1 }, null, null], TONIC, 1, 1)).toEqual({ bag: [{ id: TONIC, count: 1 }, null, null], bought: 1 });
    // Bought earlier and already drunk: rewinding gives nothing back.
    expect(dropBought([null, null, null], TONIC, 0, 1)).toEqual({ bag: [null, null, null], bought: 0 });
  });

  it('every dungeon whose floors can bring the merchant prices the tonic', () => {
    const selling = [...DUNGEONS, ...CHALLENGES].flatMap((d) => [d.events, d.endless?.events]).filter((e) => e?.kinds.some((k) => k.kind === 'merchant'));
    expect(selling.length).toBeGreaterThan(0);
    for (const events of selling) {
      expect(events!.merchant.tonicPrice).toBeGreaterThan(0);
      expect(events!.merchant.tonics).toBeGreaterThan(0);
    }
  });

  it('says so in every language', () => {
    for (const language of LANGUAGES) for (const key of ['sima.merchant.tonicText', 'sima.merchant.bagFull', 'sima.log.merchant.tonic']) expect(catalog(language)[key], `${language} ${key}`).toBeTruthy();
  });
});
