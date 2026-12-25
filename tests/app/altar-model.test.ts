import { afterEach, describe, expect, it } from 'vitest';
import { boonOptions, boonText, heldBoons } from '../../src/app/altar-model';
import { endModel, type EndInput } from '../../src/app/end-model';
import { itemsChip } from '../../src/adapters/hud';
import { buildPauseMap } from '../../src/app/pause-map';
import { createMemory, minimapMarks } from '../../src/adapters/minimap';
import { floorAltar } from '../../src/core/altar';
import { startRun } from '../../src/core/run';
import { BOON_IDS, BOONS } from '../../src/data/boons';
import { MOVES } from '../../src/data/moves';
import { PLAYER_SLOT_LAYOUT } from '../../src/data/slots';
import { setLanguage, t } from '../../src/i18n';
import en from '../../src/i18n/en.json';
import es from '../../src/i18n/es.json';

afterEach(() => setLanguage('es'));

const loadout = PLAYER_SLOT_LAYOUT.map((slot) => Object.values(MOVES).find((m) => m.slot === slot)!.id);

describe('boon texts', () => {
  it('every boon has a name and a description in both languages, with its numbers filled in', () => {
    for (const [lang, table] of [['es', es], ['en', en]] as const) {
      setLanguage(lang);
      for (const id of BOON_IDS) {
        expect((table as Record<string, string>)[`boon.${id}`], `${lang} ${id}`).toBeTruthy();
        expect((table as Record<string, string>)[`boon.${id}.description`], `${lang} ${id}`).toBeTruthy();
        expect(boonText(id), `${lang} ${id}`).not.toMatch(/[{}]|NaN|undefined/);
      }
    }
  });

  it('the description follows the data', () => {
    const def = BOONS.embers;
    const chance = 'effect' in def && def.effect.kind === 'dot' ? def.effect.chance : 0;
    expect(boonText('embers')).toContain(String(Math.round(chance * 100)));
  });
});

describe('the altar window', () => {
  it('one card per boon offered, naming the move of a slot boon, and a way to leave', () => {
    const options = boonOptions([{ id: 'embers', slot: 'fast' }, { id: 'detonation' }], loadout);
    expect(options).toHaveLength(3);
    expect(options[0]!.name).toBe(t('boon.embers'));
    expect(options[0]!.description).toContain(t(`move.${loadout[PLAYER_SLOT_LAYOUT.indexOf('fast')]}`));
    expect(options[1]!.description).toBe(boonText('detonation'));
    expect(options[2]!.name).toBe(t('altar.leave'));
    expect(options.every((o) => !o.disabled)).toBe(true);
  });
});

describe('the boons held', () => {
  const held = [{ id: 'embers', slot: 'fast', floor: 1 }, { id: 'detonation', floor: 2 }] as const;

  it('are listed in pick order with their slot', () => {
    expect(heldBoons(held).map((b) => b.name)).toEqual([`${t('boon.embers')} (${t('slot.fast')})`, t('boon.detonation')]);
    expect(heldBoons(undefined)).toEqual([]);
  });

  it('show on the status line next to the items, which reads as before without them', () => {
    expect(itemsChip(3, true)).toBe('Objetos equipados ×3');
    expect(itemsChip(3, true, 2)).toBe('Objetos ×3 · Favores ×2');
    expect(itemsChip(0, false, 2)).toBe('Favores ×2 · Esc');
    expect(itemsChip(0, false, 0)).toBeNull();
  });

  it('show on the end screen only when there are any', () => {
    const summary = { dungeon: 'crypt-of-the-sword-king', floor: 2, seed: 1, level: 3, items: [], difficulty: 'easy', coins: { floors: 0, escapes: 0, minibosses: 0, guardian: 0, time: 0, noHit: 0, subtotal: 0, multiplier: 1, share: 1, total: 0 } };
    const input = (boonNames?: string[]) => ({ result: 'defeat', summary, online: false, balance: 0, party: null, playerSpecies: 'mimikyu', townOpen: true, heldNames: [], ...(boonNames ? { boonNames } : {}) }) as unknown as EndInput;
    const lines = (names?: string[]) => endModel(input(names), t).cards[0]!.lines.map((l) => [l.label, l.value]);
    expect(lines(['Ascuas'])).toContainEqual([t('screen.boons'), 'Ascuas']);
    expect(lines([])).toEqual(lines());
    expect(lines().some(([label]) => label === t('screen.boons'))).toBe(false);
  });
});

describe('the altar on the maps', () => {
  it('is marked on the minimap and the pause map once its tile was seen', () => {
    let seed = 1;
    while (!floorAltar(startRun(seed, {}).run, 'easy')) seed++;
    const { run, world } = startRun(seed, {});
    const altar = floorAltar(run, 'easy')!;
    const mark = { pos: altar.pos, used: false };
    const memory = createMemory(world.arena.tiles!);
    const view = { x: 0, y: 0, width: 1, height: 1 };
    const kinds = () => buildPauseMap(world, memory, view, mark).markers.map((m) => m.kind);
    expect(minimapMarks(world, memory, view, mark).altar).toBeNull();
    expect(kinds()).not.toContain('altar');
    memory.seen.fill(1);
    expect(minimapMarks(world, memory, view, mark).altar).toMatchObject({ used: false });
    expect(kinds()).toContain('altar');
    expect(buildPauseMap(world, memory, view).markers.map((m) => m.kind)).not.toContain('altar');
  });
});
