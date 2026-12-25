/**
 * The controller's combat bindings and stick options, in one place: the mapping (adapters/gamepad.ts), the glyphs
 * (app/gamepad-help-data.ts) and Settings > Controller all read the active table here. Menu confirm, back and
 * navigation are not in it: they are fixed, so no binding can lock the player out. Pure data.
 */

/** Standard mapping: Xbox names (A is Cross, B Circle, X Square, Y Triangle). */
export const PAD = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, start: 9, l3: 10, r3: 11, up: 12, down: 13, left: 14, right: 15 } as const;

export type PadButtonId = keyof typeof PAD;

/** The id of a button index (`a`, `lt`, `up`); beyond the standard ones, `B<n>` as the pad counts them. */
export const padButtonId = (button: number): string => (Object.keys(PAD) as PadButtonId[]).find((id) => PAD[id] === button) ?? `B${button + 1}`;

export const PAD_ACTIONS = ['roll', 'fast', 'heavy', 'boost', 'area', 'lock', 'targetPrev', 'targetNext', 'item', 'itemPrev', 'itemNext', 'map', 'menu'] as const;
export type PadAction = (typeof PAD_ACTIONS)[number];

export type PadBinding = number | null;
export type PadBindings = Readonly<Record<PadAction, readonly [PadBinding, PadBinding]>>;

export const DEFAULT_PAD_BINDINGS: PadBindings = {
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
};

export const PAD_DEAD_ZONES = [0.12, 0.2, 0.3] as const;

export interface PadSettings {
  bindings: PadBindings;
  /** How far a stick leans before it moves or aims. */
  deadZone: number;
  /** The right stick moves and the left one aims. */
  swapSticks: boolean;
  vibration: boolean;
}

export const DEFAULT_PAD: PadSettings = { bindings: DEFAULT_PAD_BINDINGS, deadZone: 0.2, swapSticks: false, vibration: true };

let active: PadSettings = DEFAULT_PAD;

/** The settings the pad is read with now (the player's; src/app/main.ts sets them). */
export const activePad = (): PadSettings => active;
export function setActivePad(next: PadSettings): void {
  active = next;
}

/** Start is the menu's, as Esc is on the keyboard (and it cancels a capture); 16 is the guide button, the system's. */
const RESERVED = new Set<number>([PAD.start, 16]);
export const isFixedPadSlot = (action: PadAction, slot: 0 | 1): boolean => action === 'menu' && slot === 0;

export interface PadSlot {
  action: PadAction;
  slot: 0 | 1;
}

export type PadRebindResult =
  | { kind: 'ok'; bindings: PadBindings }
  | { kind: 'swapped'; bindings: PadBindings; other: PadSlot }
  | { kind: 'refused'; reason: 'reserved' | 'fixed' };

const slotsOf = (table: PadBindings): (PadSlot & { button: number })[] =>
  PAD_ACTIONS.flatMap((action) => ([0, 1] as const).flatMap((slot) => (table[action][slot] === null ? [] : [{ action, slot, button: table[action][slot]! }])));

/** Every pair of slots holding the same button. Empty for a usable table. */
export function padConflicts(table: PadBindings): [PadSlot, PadSlot][] {
  const slots = slotsOf(table);
  return slots.flatMap((a, i) => slots.slice(i + 1).flatMap((b): [PadSlot, PadSlot][] => (a.button === b.button ? [[{ action: a.action, slot: a.slot }, { action: b.action, slot: b.slot }]] : [])));
}

const withSlot = (table: PadBindings, action: PadAction, slot: 0 | 1, button: PadBinding): PadBindings => {
  const pair: [PadBinding, PadBinding] = [...table[action]];
  pair[slot] = button;
  return { ...table, [action]: pair };
};

/** The keyboard's policy (adapters/bindings.ts `rebind`): a button in use swaps with this slot's old one. */
export function rebindPad(table: PadBindings, action: PadAction, slot: 0 | 1, button: number): PadRebindResult {
  if (isFixedPadSlot(action, slot)) return { kind: 'refused', reason: 'fixed' };
  if (RESERVED.has(button)) return { kind: 'refused', reason: 'reserved' };
  const previous = table[action][slot];
  if (previous === button) return { kind: 'ok', bindings: table };
  const other = slotsOf(table).find((s) => s.button === button);
  let next = withSlot(table, action, slot, button);
  if (!other) return { kind: 'ok', bindings: next };
  next = withSlot(next, other.action, other.slot, previous);
  return { kind: 'swapped', bindings: next, other: { action: other.action, slot: other.slot } };
}

const validButton = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 32 && !RESERVED.has(value);

/** Stored bindings, each slot kept only when valid and free; the rest take the default, or nothing when it is taken. */
function sanitizeBindings(stored: unknown): PadBindings {
  if (typeof stored !== 'object' || stored === null || Array.isArray(stored)) return DEFAULT_PAD_BINDINGS;
  const source = stored as Partial<Record<string, unknown>>;
  let table = Object.fromEntries(PAD_ACTIONS.map((a) => [a, [a === 'menu' ? PAD.start : null, null]])) as unknown as PadBindings;
  const used = new Set<number>([PAD.start]);
  /** Slots the player's data decided (a button, or deliberately none). */
  const decided = new Set<string>(['menu:0']);
  const take = (action: PadAction, slot: 0 | 1, button: number) => {
    table = withSlot(table, action, slot, button);
    used.add(button);
  };
  // Stored slots first, so a player's choice wins over a default it displaced.
  for (const action of PAD_ACTIONS) {
    const pair = source[action];
    if (!Array.isArray(pair) || pair.length !== 2) continue;
    for (const slot of [0, 1] as const) {
      if (isFixedPadSlot(action, slot)) continue;
      const button: unknown = pair[slot];
      if (button === null) decided.add(`${action}:${slot}`);
      else if (validButton(button) && !used.has(button)) {
        take(action, slot, button);
        decided.add(`${action}:${slot}`);
      }
    }
  }
  for (const action of PAD_ACTIONS) {
    for (const slot of [0, 1] as const) {
      const fallback = DEFAULT_PAD_BINDINGS[action][slot];
      if (!decided.has(`${action}:${slot}`) && fallback !== null && !used.has(fallback)) take(action, slot, fallback);
    }
  }
  return table;
}

export function sanitizePad(stored: unknown): PadSettings {
  if (typeof stored !== 'object' || stored === null || Array.isArray(stored)) return DEFAULT_PAD;
  const s = stored as Partial<Record<keyof PadSettings, unknown>>;
  return {
    bindings: sanitizeBindings(s.bindings),
    deadZone: PAD_DEAD_ZONES.find((d) => d === s.deadZone) ?? DEFAULT_PAD.deadZone,
    swapSticks: typeof s.swapSticks === 'boolean' ? s.swapSticks : DEFAULT_PAD.swapSticks,
    vibration: typeof s.vibration === 'boolean' ? s.vibration : DEFAULT_PAD.vibration,
  };
}
