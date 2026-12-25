import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_PAD, DEFAULT_PAD_BINDINGS, PAD, rebindPad, setActivePad, type PadAction, type PadBindings } from '../../src/adapters/pad-bindings';
import { catalog, LANGUAGES, setLanguage, t } from '../../src/i18n';
import { hintSignature, hintsFor, type HintContext } from '../../src/ui/play-hints-model';
import { moveSlotModel } from '../../src/ui/combat-hud-model';
import { TUTORIAL_HINTS, signText } from '../../src/app/tutorial';
import { gamepadHelp } from '../../src/app/gamepad-help-data';
import { padCallouts } from '../../src/app/gamepad-pad';
import type { PlayerState } from '../../src/core/state';

const bound = (...changes: [PadAction, number][]): PadBindings => {
  let table = DEFAULT_PAD_BINDINGS;
  for (const [action, button] of changes) {
    const result = rebindPad(table, action, 0, button);
    if (result.kind === 'refused') throw new Error(`${action} refused`);
    table = result.bindings;
  }
  return table;
};
const use = (bindings: PadBindings, swapSticks = false) => setActivePad({ ...DEFAULT_PAD, bindings, swapSticks });
const playstation = () => vi.stubGlobal('localStorage', { getItem: () => 'playstation', setItem: () => {} });

const ctx: HintContext = { device: 'gamepad', place: 'run', minimap: true, spectating: false, padStyle: 'xbox' };
const player = { species: 'mimikyu', loadout: ['shadow-claw', 'play-rough', 'swords-dance', 'earthquake'], items: [], level: 1, cooldowns: {}, stamina: 100, moveRanks: {} } as unknown as PlayerState;
const glyphs = (id: string) => hintsFor(ctx).find((h) => h.id === id)!.glyphs.map((g) => g.label);

afterEach(() => {
  setActivePad(DEFAULT_PAD);
  setLanguage('es');
  vi.unstubAllGlobals();
});

describe('pad hints follow the bindings', () => {
  it('the hint bar, and it redraws when a binding changes', () => {
    const before = hintSignature(ctx, hintsFor(ctx));
    use(bound(['roll', PAD.b], ['fast', PAD.rt]), true);
    expect(glyphs('roll')).toEqual(['B']);
    expect(glyphs('attack')).toEqual(['RT', 'Y', 'LB', 'RB']);
    expect(glyphs('move')).toEqual(['R ●']);
    expect(hintSignature(ctx, hintsFor(ctx))).not.toBe(before);
  });
  it('the move slots, with a dash for a slot left without a button', () => {
    use(bound(['fast', PAD.rt]));
    expect(moveSlotModel(player, 0, 'gamepad', 'xbox').key?.label).toBe('RT');
    expect(moveSlotModel(player, 0, 'gamepad', 'playstation').key?.label).toBe('R2');
    use({ ...DEFAULT_PAD_BINDINGS, fast: [null, null] });
    expect(moveSlotModel(player, 0, 'gamepad', 'xbox').key?.label).toBe('—');
  });
  it('the tutorial signs, in both layouts; with the defaults they read as before', () => {
    expect(signText('move', 'pad')).toBe('[Stick izquierdo] para moverte. [A] para rodar: mientras ruedas eres invulnerable.');
    expect(signText('attack', 'pad')).toBe('[X]: movimiento rápido. [Y]: movimiento fuerte.');
    expect(signText('lock', 'pad')).toBe('[LT] o [R3] fija al enemigo más cercano; la [cruceta] cambia de objetivo.');
    expect(t('spectate.nextKey.pad')).toBe('Cambiar (cruceta ◀ ▶)');
    use(bound(['roll', PAD.b], ['targetPrev', PAD.lb], ['targetNext', PAD.rb]));
    expect(signText('roll', 'pad')).toContain('[B]');
    expect(signText('lock', 'pad')).toContain('[LB / RB]');
    expect(t('spectate.nextKey.pad')).toBe('Cambiar (LB / RB)');
    playstation();
    expect(signText('roll', 'pad')).toContain('[○]');
    expect(signText('continue' as never, 'pad')).toContain('[✕]');
  });
  it('no pad wording keeps a placeholder, and none names a button by hand', () => {
    for (const language of LANGUAGES) {
      setLanguage(language);
      for (const [key, raw] of Object.entries(catalog(language))) {
        if (!key.endsWith('.pad')) continue;
        expect(t(key), `${language} ${key}`).not.toMatch(/\{pads?:/);
        expect(raw, `${language} ${key}`).not.toMatch(/\[(A|B|X|Y|LB|RB|LT|RT|R3|L3|Start|Back)\]/);
      }
      for (const hint of TUTORIAL_HINTS) expect(signText(hint, 'pad')).not.toMatch(/\{/);
    }
  });
});

describe('the controller help follows the bindings', () => {
  const buttons = (action: string) => gamepadHelp('combat').find((r) => r.action === action)?.buttons;
  it('lists every action, the bag included, with its buttons now', () => {
    expect(buttons('lock')).toEqual(['lt', 'r3']);
    expect(buttons('target')).toEqual(['dpadSides']);
    expect(buttons('item')).toEqual(['rt']);
    expect(buttons('itemCycle')).toEqual(['dpadEnds']);
    use(bound(['roll', PAD.l3], ['targetNext', PAD.rb]), true);
    expect(buttons('roll')).toEqual(['l3']);
    expect(buttons('target')).toEqual(['left', 'rb']);
    expect(buttons('move')).toEqual(['rightStick']);
    expect(buttons('aim')).toEqual(['leftStick']);
  });
  it('the drawing has a spot for every button and its labels never overlap', () => {
    for (const table of [DEFAULT_PAD_BINDINGS, bound(['roll', PAD.l3], ['fast', PAD.down], ['heavy', PAD.up], ['boost', PAD.right], ['area', PAD.left], ['lock', PAD.b])]) {
      use(table);
      const callouts = padCallouts('combat');
      for (const side of ['left', 'right']) {
        const ys = callouts.filter((c) => c.label.side === side).map((c) => c.label.y).sort((a, b) => a - b);
        ys.slice(1).forEach((y, i) => expect(y - ys[i]!).toBeGreaterThanOrEqual(28));
        expect(ys[0]!).toBeGreaterThanOrEqual(14);
        expect(ys.at(-1)!).toBeLessThanOrEqual(286);
      }
    }
  });
});
