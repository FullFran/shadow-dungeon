import { describe, expect, it } from 'vitest';
import { DEFAULT_PAD, PAD, rebindPad } from '../../src/adapters/pad-bindings';
import { defaultSettings, loadSettings, saveSettings } from '../../src/app/settings';
import { padBindingRows, padFeedback } from '../../src/app/pad-bindings-panel';

const store = () => {
  const data = new Map<string, string>();
  return { get: (k: string) => data.get(k) ?? null, set: (k: string, v: string) => void data.set(k, v) };
};

describe('the pad settings', () => {
  it('are saved and read back; older or corrupt ones are the defaults', () => {
    const s = store();
    const fallback = defaultSettings('es');
    expect(fallback.pad).toEqual(DEFAULT_PAD);
    const result = rebindPad(DEFAULT_PAD.bindings, 'roll', 0, PAD.b);
    if (result.kind === 'refused') throw new Error('refused');
    const pad = { ...DEFAULT_PAD, bindings: result.bindings, swapSticks: true };
    saveSettings(s, { ...fallback, pad });
    expect(loadSettings(s, fallback).pad).toEqual(pad);
    s.set('mazmorra-sombria.settings', JSON.stringify({ pad: 'broken' }));
    expect(loadSettings(s, fallback).pad).toEqual(DEFAULT_PAD);
    s.set('mazmorra-sombria.settings', JSON.stringify({}));
    expect(loadSettings(s, fallback).pad).toEqual(DEFAULT_PAD);
  });
  it('the panel has a row per action and says what a rebind did', () => {
    const rows = padBindingRows(DEFAULT_PAD.bindings, 'xbox');
    expect(rows.map((r) => r.slots.map((s) => s.label))).toContainEqual(['LT', 'R3']);
    expect(rows.find((r) => r.action === 'menu')!.slots[0].fixed).toBe(true);
    expect(rows.find((r) => r.action === 'itemPrev')!.slots[0].label).toBe('Cruceta ▲');
    for (const row of rows) expect(row.label, row.action).not.toContain('pad.action');
    const swapped = rebindPad(DEFAULT_PAD.bindings, 'roll', 0, PAD.x);
    expect(padFeedback(swapped, 'roll', PAD.x, 'playstation')).toContain('□');
    expect(padFeedback(rebindPad(DEFAULT_PAD.bindings, 'roll', 0, 16), 'roll', 16, 'xbox')).toMatch(/reservado/);
  });
});
