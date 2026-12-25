import { IDLE_TOUCH, joystickVector, type TouchFrame } from './touch';
import { PAD, activePad, type PadAction, type PadBindings } from './pad-bindings';
import type { Vec2 } from '../core/vec';

export { PAD };

/**
 * A controller (Gamepad API, `standard` mapping), in one place. Outside combat
 * it acts as keys, so every screen, the town and the cinematics work as they
 * are. In combat it feeds a `TouchFrame`, the path touch already takes to the
 * PlayerInput: analogue move, auto-aim, charge while held, right stick to aim.
 * The core and the net protocol never know about it. Which button does what in combat, the dead zone and the
 * sticks' sides are the player's (adapters/pad-bindings.ts); confirm, back and navigation are fixed.
 */

/** How far a stick must lean to count as an arrow key, and how far back it lets go (so a hover does not repeat). */
export const STICK_KEY_LEAN = 0.5;
export const STICK_KEY_RELEASE = 0.35;
/** How far a trigger is pulled to count, and how far it is let go: a resting finger or a worn spring fires nothing. */
export const TRIGGER_PRESS = 0.35;
export const TRIGGER_RELEASE = 0.2;

/** What is read from a controller each time. */
export interface PadState {
  axes: readonly number[];
  pressed: ReadonlySet<number>;
}

/** The Gamepad API's fields this reads, so tests need no browser. */
export interface PadSource {
  axes: readonly number[];
  buttons: readonly { pressed: boolean; value: number }[];
}

export function readPad(pad: PadSource, held: ReadonlySet<number> = new Set()): PadState {
  const pressed = new Set<number>();
  pad.buttons.forEach((b, i) => {
    const down = i === PAD.lt || i === PAD.rt ? b.value > (held.has(i) ? TRIGGER_RELEASE : TRIGGER_PRESS) : b.pressed || b.value > 0.5;
    if (down) pressed.add(i);
  });
  return { axes: pad.axes, pressed };
}

/** The axes of the stick that moves and of the one that aims. */
const moveAxes = (): readonly [number, number] => (activePad().swapSticks ? [2, 3] : [0, 1]);
const aimAxes = (): readonly [number, number] => (activePad().swapSticks ? [0, 1] : [2, 3]);

const stick = (state: PadState, [x, y]: readonly [number, number]): Vec2 => joystickVector({ x: 0, y: 0 }, { x: state.axes[x] ?? 0, y: state.axes[y] ?? 0 }, 1, activePad().deadZone);

/** The keys the pad holds outside combat: arrows, Enter, Escape and the 1 to 3 of the item picks. `before`: the keys it held last. */
export function padKeys(state: PadState, before: ReadonlySet<string> = new Set()): Set<string> {
  const keys = new Set<string>();
  const on = (button: number) => state.pressed.has(button);
  const [ax, ay] = moveAxes();
  const x = state.axes[ax] ?? 0;
  const y = state.axes[ay] ?? 0;
  const lean = (code: string, amount: number, button: number) => {
    if (on(button) || amount >= (before.has(code) ? STICK_KEY_RELEASE : STICK_KEY_LEAN)) keys.add(code);
  };
  lean('ArrowUp', -y, PAD.up);
  lean('ArrowDown', y, PAD.down);
  lean('ArrowLeft', -x, PAD.left);
  lean('ArrowRight', x, PAD.right);
  if (on(PAD.a)) keys.add('Enter');
  if (on(PAD.b) || on(PAD.start)) keys.add('Escape');
  if (on(PAD.x)) keys.add('Digit1');
  if (on(PAD.y)) keys.add('Digit2');
  if (on(PAD.rb)) keys.add('Digit3');
  if (on(PAD.back)) keys.add('Tab');
  return keys;
}

/** The buttons bound to an action now. */
const boundTo = (action: PadAction, table: PadBindings = activePad().bindings): number[] => table[action].filter((b): b is number => b !== null);

/** The keys that also work in combat: the menu and the minimap. */
export function padCombatKeys(state: PadState): Set<string> {
  const keys = new Set<string>();
  if (boundTo('menu').some((b) => state.pressed.has(b))) keys.add('Escape');
  if (boundTo('map').some((b) => state.pressed.has(b))) keys.add('Tab');
  return keys;
}

/** `KeyboardEvent.key` of a synthetic key; screens read `code`, the prologue's skip reads `key`. */
export const keyOf = (code: string): string => (code.startsWith('Digit') ? code.slice(5) : code);

/** The action of each slot, in slot order. */
const SLOT_ACTIONS = ['fast', 'heavy', 'boost', 'area'] as const;

/** What a combat frame remembers: the buttons last seen, and the aim of each slot held. */
export interface PadMemory {
  pressed: ReadonlySet<number>;
  aims: readonly (Vec2 | null)[];
}

/** Starting from what is held now, so a button held across a change of mode fires nothing. */
export const padMemory = (state: PadState | null): PadMemory => ({ pressed: state?.pressed ?? new Set(), aims: [null, null, null, null] });

/**
 * One step of combat. A slot's button is the slot held, as on touch: a charged
 * move charges while held. The aiming stick aims the slot held, and it stays
 * aimed if the stick recentres first. The step after the button lifts still
 * carries its aim, because that is the step that fires a charged move.
 */
export function padFrame(state: PadState, memory: PadMemory): { frame: TouchFrame; memory: PadMemory } {
  const on = (action: PadAction) => boundTo(action).some((b) => state.pressed.has(b));
  const was = (action: PadAction) => boundTo(action).some((b) => memory.pressed.has(b));
  const edge = (action: PadAction) => boundTo(action).some((b) => state.pressed.has(b) && !memory.pressed.has(b));
  const aimed = stick(state, aimAxes());
  const pushed = aimed.x !== 0 || aimed.y !== 0;
  const held = SLOT_ACTIONS.map(on);
  const aims = held.map((isHeld, slot) => (isHeld ? (pushed ? aimed : (memory.aims[slot] ?? null)) : null));
  // Only a button actually lifted this step: one held over a mode change never fired.
  const lifted = SLOT_ACTIONS.findIndex((action, i) => was(action) && !held[i]);
  const slot = held.findIndex(Boolean);
  const aim = lifted >= 0 ? { slot: lifted, dir: memory.aims[lifted] ?? null } : slot >= 0 ? { slot, dir: aims[slot] ?? null } : null;
  return {
    frame: {
      ...IDLE_TOUCH,
      move: stick(state, moveAxes()),
      roll: edge('roll'),
      fast: held[0]!,
      heavy: held[1]!,
      boost: held[2]!,
      area: held[3]!,
      lockHeld: on('lock'),
      lockTap: edge('lock'),
      swipe: (edge('targetNext') ? 1 : 0) - (edge('targetPrev') ? 1 : 0),
      aim,
      // The bag (odd/tasks/items-bag.md): use the selected consumable, pick the next or previous one.
      // Only when pressed: an idle pad still gives the idle frame.
      ...(edge('item') ? { item: true } : {}),
      ...(edge('itemNext') !== edge('itemPrev') ? { itemCycle: edge('itemNext') ? 1 : -1 } : {}),
    },
    memory: { pressed: state.pressed, aims },
  };
}

/** One step of a button capture: the first button newly pressed; one already held counts only after a release. */
export function capturePadStep(baseline: ReadonlySet<number>, pressed: ReadonlySet<number>): { button: number | null; baseline: ReadonlySet<number> } {
  const button = [...pressed].find((b) => !baseline.has(b)) ?? null;
  return { button, baseline: new Set([...baseline].filter((b) => pressed.has(b))) };
}

/** A controller among several, as far as choosing one cares. */
export interface PadCandidate extends PadSource {
  index: number;
  connected: boolean;
}

/** A button down or the left or right stick pushed; only the four stick axes count, since other axes rest off centre on some pads. */
const inUse = (pad: PadSource): boolean => pad.buttons.some((b) => b.pressed) || [0, 1].some((i) => Math.abs(pad.axes[i] ?? 0) >= STICK_KEY_LEAN);

/**
 * The controller to read: the current one while it is used, else any other being used, else the current one, else the
 * first connected. A second pad left on the table (or a device that only looks like one) never takes over.
 */
export function pickPad<P extends PadCandidate>(pads: readonly (P | null)[], current: number | null): P | null {
  const connected = pads.filter((p): p is P => p !== null && p.connected);
  const held = connected.find((p) => p.index === current);
  if (held && inUse(held)) return held;
  return connected.find(inUse) ?? held ?? connected[0] ?? null;
}

/** A controller's rumble motor, where the browser exposes one (Chromium, Safari). */
export interface RumblePad {
  vibrationActuator?: { playEffect(type: 'dual-rumble', params: { duration: number; strongMagnitude: number; weakMagnitude: number }): Promise<unknown> } | null;
}

/** The touch pulse (adapters/haptics.ts) on a controller: longer, since a motor needs time to spin up. */
export function padRumble(pad: RumblePad | null, ms: number): void {
  if (!activePad().vibration || !pad?.vibrationActuator) return;
  const strength = Math.min(1, ms / 40);
  try {
    void pad.vibrationActuator.playEffect('dual-rumble', { duration: ms * 4, strongMagnitude: strength, weakMagnitude: strength }).catch(() => {});
  } catch {
    // No rumble: nothing to do.
  }
}

// ---- capturing a button for Settings > Controller

let capture: { baseline: ReadonlySet<number> | null; onPress(button: number): void } | null = null;

/**
 * The next button newly pressed goes to `onPress` and nowhere else: while a capture waits the pad sends no keys.
 * Returns the cancel.
 */
export function capturePadButton(onPress: (button: number) => void): () => void {
  const own = { baseline: null, onPress };
  capture = own;
  return () => {
    if (capture === own) capture = null;
  };
}

/** The first delay and the pace of a held arrow, in ms. */
export const KEY_REPEAT = { delayMs: 400, everyMs: 130 } as const;
const REPEATS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export interface KeyEmitter {
  /** Applies the keys held now: downs, ups and repeats, in `send`. */
  update(keys: ReadonlySet<string>, nowMs: number): void;
  /** Lets go of everything sent, and ignores what is held until it is released (a change of mode). */
  rearm(keys: ReadonlySet<string>): void;
}

/** Turns the keys a pad holds into key events. A key held across `rearm` sends nothing, not even its release. */
export function keyEmitter(send: (type: 'keydown' | 'keyup', code: string, repeat: boolean) => void): KeyEmitter {
  const down = new Map<string, number>();
  const ignored = new Set<string>();
  return {
    update(keys, nowMs) {
      for (const code of [...ignored]) if (!keys.has(code)) ignored.delete(code);
      for (const code of [...down.keys()]) {
        if (keys.has(code)) continue;
        down.delete(code);
        send('keyup', code, false);
      }
      for (const code of keys) {
        if (ignored.has(code)) continue;
        const next = down.get(code);
        if (next === undefined) {
          down.set(code, nowMs + KEY_REPEAT.delayMs);
          send('keydown', code, false);
        } else if (REPEATS.has(code) && nowMs >= next) {
          down.set(code, nowMs + KEY_REPEAT.everyMs);
          send('keydown', code, true);
        }
      }
    },
    rearm(keys) {
      for (const code of down.keys()) send('keyup', code, false);
      down.clear();
      ignored.clear();
      for (const code of keys) ignored.add(code);
    },
  };
}

/** The focused element, as far as a key's default action cares. */
export interface FocusedControl {
  tag: string;
  /** An input's type. */
  type?: string;
  /** A link with somewhere to go. */
  href?: boolean;
  disabled?: boolean;
}

/** Inputs a real Enter (or Space, which the pad has not) activates: the rest are fields to type in, or a file picker that only opens on a real gesture. */
const ACTIVATED_INPUTS = new Set(['button', 'submit', 'reset', 'image', 'checkbox', 'radio']);

/**
 * What the browser would have done with a real key that no screen took: a synthetic key runs no default action, so
 * a focused button never heard A (issue #32). Enter activates a focused control; the arrows and Tab move the focus
 * on, which is also how the pad leaves a text field it cannot type in. With nothing focused (the town, a cursor menu,
 * a run) nothing more happens.
 */
export function padKeyDefault(code: string, focused: FocusedControl | null): 'activate' | 'next' | 'previous' | null {
  if (!focused) return null;
  if (code === 'ArrowDown' || code === 'ArrowRight' || code === 'Tab') return 'next';
  if (code === 'ArrowUp' || code === 'ArrowLeft') return 'previous';
  if (code !== 'Enter' || focused.disabled) return null;
  const { tag } = focused;
  const activates = tag === 'BUTTON' || tag === 'SUMMARY' || (tag === 'A' && focused.href === true) || (tag === 'INPUT' && ACTIVATED_INPUTS.has(focused.type ?? 'text'));
  return activates ? 'activate' : null;
}

/** The page as the bridge sees it, so tests need no browser. */
export interface PadKeyPage<E = unknown> {
  focused(): E;
  /** The focused element as a control, or null for the page itself. */
  describe(element: E): FocusedControl | null;
  /** Dispatches the key on the element; false when a listener took it (`preventDefault`). */
  dispatch(element: E, type: 'keydown' | 'keyup', code: string, repeat: boolean): boolean;
  activate(element: E): void;
  moveFocus(element: E, step: 1 | -1): void;
}

/** One key of the pad: its event, then what a real key would do if no screen took it or moved the focus itself. */
export function sendPadKey<E>(page: PadKeyPage<E>, type: 'keydown' | 'keyup', code: string, repeat: boolean): void {
  const target = page.focused();
  const free = page.dispatch(target, type, code, repeat);
  if (type !== 'keydown' || !free || page.focused() !== target) return;
  const action = padKeyDefault(code, page.describe(target));
  if (action === 'activate' && !repeat) page.activate(target);
  else if (action === 'next' || action === 'previous') page.moveFocus(target, action === 'next' ? 1 : -1);
}

/** What the browser's own focus order would reach: visible, enabled, not hidden behind a window or made inert. */
const FOCUSABLE = 'button, a[href], summary, input, textarea, select, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

const reachable = (el: HTMLElement): boolean =>
  !(el as HTMLButtonElement).disabled && el.tabIndex >= 0 && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[inert], [aria-hidden="true"]');

/** The page for the pad's keys: the focused element, kept inside the window it sits in (an open dialog owns the focus). */
export const browserPadKeyPage: PadKeyPage<Element | Window> = {
  focused: () => document.activeElement ?? window,
  describe(el) {
    if (!(el instanceof HTMLElement) || el === document.body) return null;
    return { tag: el.tagName, type: el instanceof HTMLInputElement ? el.type : undefined, href: el.hasAttribute('href'), disabled: (el as HTMLButtonElement).disabled === true };
  },
  dispatch: (el, type, code, repeat) => el.dispatchEvent(new KeyboardEvent(type, { code, key: keyOf(code), repeat, bubbles: true, cancelable: true })),
  activate: (el) => (el as HTMLElement).click(),
  moveFocus(el, step) {
    if (!(el instanceof HTMLElement)) return;
    const scope = el.closest('[aria-modal="true"], [role="dialog"], dialog') ?? document.body;
    const order = [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((c) => c === el || reachable(c));
    const next = order[order.indexOf(el) + step];
    next?.focus();
    next?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  },
};

/**
 * Losing the controller mid-run (issue #32, "a sensible pause"): true once when the last controller goes while it
 * plays (combat); losing it in a menu, a window or the town pauses nothing, then or later.
 */
export function padLossWatch(): { update(connected: number, combat: boolean): boolean } {
  let before = 0;
  return {
    update(connected, combat) {
      const lost = combat && before > 0 && connected === 0;
      before = connected;
      return lost;
    },
  };
}

export interface Gamepads {
  /** One combat step's frame; idle outside combat or without a controller. */
  take(): TouchFrame;
  /** True once after the last controller went away while it played (the run opens its menu). */
  lost(): boolean;
  /** In combat the pad plays; otherwise it acts as keys. */
  setCombat(combat: boolean): void;
  /** A short rumble on the controller in use, when the setting allows it. */
  rumble(ms: number): void;
  dispose(): void;
}

/** The controller in use, read on every animation frame. */
export function createGamepads(options: { onConnect?(standard: boolean): void } = {}): Gamepads {
  let index: number | null = null;
  let held: ReadonlySet<number> = new Set();
  const device = (): Gamepad | null => {
    const pad = pickPad<Gamepad>([...(navigator.getGamepads?.() ?? [])], index);
    // Another pad took over: what the first one held says nothing about it.
    if (pad && pad.index !== index) held = new Set();
    index = pad?.index ?? null;
    return pad;
  };
  const current = (): PadState | null => {
    const pad = device();
    if (!pad) return null;
    const state = readPad(pad, held);
    held = state.pressed;
    return state;
  };
  const emitter = keyEmitter((type, code, repeat) => sendPadKey(browserPadKeyPage, type, code, repeat));
  let combat = false;
  let memory = padMemory(null);
  let sent: ReadonlySet<string> = new Set();
  let frameId = 0;
  const keysOf = (state: PadState | null): Set<string> => (!state ? new Set() : combat ? padCombatKeys(state) : padKeys(state, sent));
  const allKeys = (state: PadState | null): Set<string> => (state ? new Set([...padKeys(state), ...padCombatKeys(state)]) : new Set());
  const loss = padLossWatch();
  let lost = false;
  /** A capture eats everything the pad does, including the press it takes, until it is released. */
  const listen = (state: PadState | null) => {
    const waiting = capture!;
    const step = capturePadStep(waiting.baseline ?? state?.pressed ?? new Set(), state?.pressed ?? new Set());
    waiting.baseline = step.baseline;
    emitter.rearm(allKeys(state));
    if (step.button === null) return;
    capture = null;
    waiting.onPress(step.button);
    emitter.rearm(allKeys(state));
  };
  const tick = (nowMs: number) => {
    if (loss.update((navigator.getGamepads?.() ?? []).filter((p) => p?.connected).length, combat)) lost = true;
    const state = current();
    if (capture) listen(state);
    else {
      sent = keysOf(state);
      emitter.update(sent, nowMs);
    }
    frameId = requestAnimationFrame(tick);
  };
  frameId = requestAnimationFrame(tick);
  const onConnected = (e: Event) => options.onConnect?.((e as GamepadEvent).gamepad?.mapping !== '');
  window.addEventListener('gamepadconnected', onConnected);
  return {
    take() {
      if (!combat) return IDLE_TOUCH;
      const state = current();
      if (!state) {
        memory = padMemory(null);
        return IDLE_TOUCH;
      }
      const step = padFrame(state, memory);
      memory = step.memory;
      return step.frame;
    },
    lost() {
      const was = lost;
      lost = false;
      return was;
    },
    setCombat(next) {
      if (next === combat) return;
      combat = next;
      if (combat) capture = null;
      lost = false;
      const state = current();
      memory = padMemory(state);
      // What is held now belongs to the mode being left: it fires nothing in this one.
      emitter.rearm(allKeys(state));
    },
    rumble(ms) {
      padRumble(device() as RumblePad | null, ms);
    },
    dispose() {
      cancelAnimationFrame(frameId);
      window.removeEventListener('gamepadconnected', onConnected);
      emitter.rearm(new Set());
    },
  };
}
