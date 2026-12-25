import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_PAD,
  DEFAULT_PAD_BINDINGS,
  PAD,
  PAD_ACTIONS,
  padConflicts,
  rebindPad,
  sanitizePad,
  setActivePad,
  type PadAction,
  type PadBindings,
  type PadSettings,
} from '../../src/adapters/pad-bindings';
import { capturePadStep, pickPad, padCombatKeys, padFrame, padKeys, padMemory, padRumble, readPad, type PadState } from '../../src/adapters/gamepad';

const pad = (buttons: number[] = [], axes: number[] = [0, 0, 0, 0]): PadState => ({ axes, pressed: new Set(buttons) });
const bound = (action: PadAction, button: number, slot: 0 | 1 = 0, table: PadBindings = DEFAULT_PAD_BINDINGS): PadBindings => {
  const result = rebindPad(table, action, slot, button);
  if (result.kind === 'refused') throw new Error('refused');
  return result.bindings;
};
const use = (changes: Partial<PadSettings>) => setActivePad({ ...DEFAULT_PAD, ...changes });
const frame = (state: PadState, before: PadState | null = null) => padFrame(state, padMemory(before)).frame;

afterEach(() => setActivePad(DEFAULT_PAD));

describe('the default table', () => {
  it('is the mapping the game had', () => {
    expect(DEFAULT_PAD_BINDINGS).toEqual({
      roll: [PAD.a, null],
      fast: [PAD.x, null],
      heavy: [PAD.y, null],
      boost: [PAD.lb, null],
      area: [PAD.rb, null],
      lock: [PAD.lt, PAD.r3],
      targetPrev: [PAD.left, null],
      targetNext: [PAD.right, null],
      item: [PAD.rt, null],
      itemPrev: [PAD.up, null],
      itemNext: [PAD.down, null],
      map: [PAD.back, null],
      menu: [PAD.start, null],
    });
    expect(padConflicts(DEFAULT_PAD_BINDINGS)).toEqual([]);
  });
});

describe('rebinding', () => {
  it('a button another action holds is swapped', () => {
    const result = rebindPad(DEFAULT_PAD_BINDINGS, 'roll', 0, PAD.x);
    expect(result).toMatchObject({ kind: 'swapped', other: { action: 'fast', slot: 0 } });
    if (result.kind === 'refused') return;
    expect(result.bindings.roll).toEqual([PAD.x, null]);
    expect(result.bindings.fast).toEqual([PAD.a, null]);
    expect(padConflicts(result.bindings)).toEqual([]);
  });
  it('from an empty slot, the other action is left without it', () => {
    const table = bound('roll', PAD.x, 1);
    expect(table.roll).toEqual([PAD.a, PAD.x]);
    expect(table.fast).toEqual([null, null]);
  });
  it('Start and the guide button are reserved, and the menu keeps Start', () => {
    expect(rebindPad(DEFAULT_PAD_BINDINGS, 'roll', 0, PAD.start)).toEqual({ kind: 'refused', reason: 'reserved' });
    expect(rebindPad(DEFAULT_PAD_BINDINGS, 'roll', 0, 16)).toEqual({ kind: 'refused', reason: 'reserved' });
    expect(rebindPad(DEFAULT_PAD_BINDINGS, 'menu', 0, PAD.y)).toEqual({ kind: 'refused', reason: 'fixed' });
    expect(bound('menu', PAD.y, 1).menu).toEqual([PAD.start, PAD.y]);
  });
  it('covers every action without ever conflicting', () => {
    let table = DEFAULT_PAD_BINDINGS;
    for (const action of PAD_ACTIONS) {
      const result = rebindPad(table, action, 1, PAD.b);
      if (result.kind !== 'refused') table = result.bindings;
      expect(padConflicts(table), action).toEqual([]);
    }
  });
});

describe('stored settings', () => {
  it('anything unknown or corrupt is the default', () => {
    for (const bad of [undefined, null, 3, 'x', [], {}, { bindings: 'x', deadZone: 5, swapSticks: 'yes', vibration: 1 }]) expect(sanitizePad(bad)).toEqual(DEFAULT_PAD);
    expect(sanitizePad({ bindings: { roll: [99, -1], fast: [PAD.start, 'a'], nope: [1, 2] } }).bindings).toEqual(DEFAULT_PAD_BINDINGS);
  });
  it('keeps a valid choice, and the displaced default gives way', () => {
    const table = bound('roll', PAD.x);
    const stored = { bindings: table, deadZone: 0.3, swapSticks: true, vibration: false };
    expect(sanitizePad(JSON.parse(JSON.stringify(stored)))).toEqual(stored);
    expect(sanitizePad({ bindings: { roll: [PAD.x, null] } }).bindings).toMatchObject({ roll: [PAD.x, null], fast: [null, null] });
    expect(sanitizePad({ bindings: { menu: [PAD.a, PAD.y] } }).bindings.menu).toEqual([PAD.start, PAD.y]);
  });
});

describe('combat follows the table', () => {
  it('a rebound button does the action, and the old one no longer does', () => {
    use({ bindings: bound('roll', PAD.b) });
    expect(frame(pad([PAD.b])).roll).toBe(true);
    expect(frame(pad([PAD.a])).roll).toBe(false);
  });
  it('slots, lock, target, bag', () => {
    let table = bound('heavy', PAD.lt);
    table = bound('targetNext', PAD.rb, 0, table);
    table = bound('item', PAD.l3, 0, table);
    use({ bindings: table });
    expect(frame(pad([PAD.lt])).heavy).toBe(true);
    // Heavy's old button took lock's: the swap.
    expect(frame(pad([PAD.y])).lockHeld).toBe(true);
    expect(frame(pad([PAD.rb])).swipe).toBe(1);
    expect(frame(pad([PAD.right])).area).toBe(true);
    expect(frame(pad([PAD.l3])).item).toBe(true);
  });
  it('the menu and the minimap keys', () => {
    use({ bindings: bound('map', PAD.b, 0, bound('menu', PAD.y, 1)) });
    expect([...padCombatKeys(pad([PAD.y]))]).toEqual(['Escape']);
    expect([...padCombatKeys(pad([PAD.start]))]).toEqual(['Escape']);
    expect([...padCombatKeys(pad([PAD.b]))]).toEqual(['Tab']);
  });
  it('menus never follow it', () => {
    use({ bindings: bound('roll', PAD.b) });
    expect([...padKeys(pad([PAD.a]))]).toEqual(['Enter']);
    expect([...padKeys(pad([PAD.b]))]).toEqual(['Escape']);
    expect([...padKeys(pad([PAD.back]))]).toEqual(['Tab']);
  });
});

describe('sticks and triggers', () => {
  it('the dead zone is the chosen one', () => {
    const lean = pad([], [0.25, 0, 0, 0]);
    expect(frame(lean).move.x).toBeGreaterThan(0);
    use({ deadZone: 0.3 });
    expect(frame(lean).move.x).toBe(0);
  });
  it('swapped sticks move with the right one and aim with the left, also in the town', () => {
    use({ swapSticks: true });
    const state = pad([PAD.x], [-1, 0, 1, 0]);
    expect(frame(state).move.x).toBeCloseTo(1);
    expect(frame(state).aim?.dir?.x).toBeCloseTo(-1);
    expect([...padKeys(pad([], [0, 0, 0, -0.9]))]).toEqual(['ArrowUp']);
  });
  it('a stick hovering at the arrow threshold holds its arrow instead of pressing it again', () => {
    expect([...padKeys(pad([], [0.45, 0, 0, 0]))]).toEqual([]);
    expect([...padKeys(pad([], [0.45, 0, 0, 0]), new Set(['ArrowRight']))]).toEqual(['ArrowRight']);
    expect([...padKeys(pad([], [0.3, 0, 0, 0]), new Set(['ArrowRight']))]).toEqual([]);
  });
  it('a trigger barely touched is not a press, and a held one lets go lower than it starts', () => {
    const trigger = (value: number, held = new Set<number>()) =>
      readPad({ axes: [], buttons: Array.from({ length: 8 }, (_, i) => (i === PAD.lt ? { pressed: value > 0.1, value } : { pressed: false, value: 0 })) }, held).pressed.has(PAD.lt);
    expect(trigger(0.15)).toBe(false);
    expect(trigger(0.4)).toBe(true);
    expect(trigger(0.25, new Set([PAD.lt]))).toBe(true);
    expect(trigger(0.15, new Set([PAD.lt]))).toBe(false);
  });
});

describe('capturing a button', () => {
  it('takes the next new press: what was already held counts only after a release', () => {
    let step = capturePadStep(new Set([PAD.a]), new Set([PAD.a]));
    expect(step.button).toBeNull();
    step = capturePadStep(step.baseline, new Set());
    expect(step.button).toBeNull();
    expect(capturePadStep(step.baseline, new Set([PAD.a])).button).toBe(PAD.a);
  });
});

describe('several controllers', () => {
  const source = (index: number, buttons: number[] = [], axes = [0, 0, 0, 0]) => ({
    index,
    connected: true,
    axes,
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: buttons.includes(i), value: buttons.includes(i) ? 1 : 0 })),
  });
  it('the one being used wins, and stays while the others rest', () => {
    expect(pickPad([source(0), source(1, [PAD.a])], null)?.index).toBe(1);
    expect(pickPad([source(0), source(1)], 1)?.index).toBe(1);
    expect(pickPad([source(0, [], [0.9, 0, 0, 0]), source(1)], 1)?.index).toBe(0);
    expect(pickPad([source(0), null], 1)?.index).toBe(0);
    expect(pickPad([null, null], 0)).toBeNull();
  });
  it('a resting axis beyond the sticks never steals it', () => {
    expect(pickPad([source(0, [], [0, 0, -1, -1]), source(1)], 1)?.index).toBe(1);
  });
});

describe('vibration', () => {
  it('drives the actuator, only while the setting is on', () => {
    const played: unknown[] = [];
    const actuator = { vibrationActuator: { playEffect: (type: string, params: object) => (played.push([type, params]), Promise.resolve()) } };
    padRumble(actuator, 40);
    expect(played).toEqual([['dual-rumble', expect.objectContaining({ duration: expect.any(Number), strongMagnitude: expect.any(Number) })]]);
    use({ vibration: false });
    padRumble(actuator, 40);
    expect(played).toHaveLength(1);
  });
  it('a pad without an actuator, or one that refuses, is silent', () => {
    expect(() => padRumble({}, 40)).not.toThrow();
    expect(() => padRumble({ vibrationActuator: { playEffect: () => Promise.reject(new Error('no')) } }, 40)).not.toThrow();
  });
});
