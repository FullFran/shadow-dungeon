import { DEFAULT_PAD, PAD, activePad, padButtonId, type PadAction, type PadSettings } from '../adapters/pad-bindings';

/**
 * "Controles del mando": what each button does, for Xbox and PlayStation pads, by position and by the player's
 * bindings (adapters/pad-bindings.ts; tests/app/gamepad-help.test.ts holds this table to the mapping).
 * Pure data: the window is `gamepad-help.ts`, the drawing `gamepad-pad.ts`.
 */
export type PadStyle = 'xbox' | 'playstation';

const NAMES: Record<string, Record<PadStyle, string>> = {
  a: { xbox: 'A', playstation: '✕' },
  b: { xbox: 'B', playstation: '○' },
  x: { xbox: 'X', playstation: '□' },
  y: { xbox: 'Y', playstation: '△' },
  lb: { xbox: 'LB', playstation: 'L1' },
  rb: { xbox: 'RB', playstation: 'R1' },
  lt: { xbox: 'LT', playstation: 'L2' },
  r3: { xbox: 'R3', playstation: 'R3' },
  l3: { xbox: 'L3', playstation: 'L3' },
  rt: { xbox: 'RT', playstation: 'R2' },
  start: { xbox: 'Start', playstation: 'Options' },
  back: { xbox: 'Back', playstation: 'Share' },
};

/** Sticks and the D-pad read the same on every pad. */
const SHARED: Record<string, string> = { leftStick: 'L ●', rightStick: 'R ●', dpadSides: '◀ ▶', dpadEnds: '▲ ▼', dpad: '✚', up: '▲', down: '▼', left: '◀', right: '▶' };

export const buttonName = (button: string, style: PadStyle): string => NAMES[button]?.[style] ?? SHARED[button] ?? button;

export interface HelpRow {
  action: string;
  buttons: readonly string[];
}

export type HelpContext = 'combat' | 'menus';

const MENUS: readonly HelpRow[] = [
  { action: 'navigate', buttons: ['leftStick', 'dpad'] },
  { action: 'confirm', buttons: ['a'] },
  { action: 'back', buttons: ['b', 'start'] },
  { action: 'item1', buttons: ['x'] },
  { action: 'item2', buttons: ['y'] },
  { action: 'item3', buttons: ['rb'] },
];

function combatRows({ bindings, swapSticks }: PadSettings): HelpRow[] {
  const of = (...actions: PadAction[]): string[] => actions.flatMap((a) => bindings[a]).flatMap((b) => (b === null ? [] : [padButtonId(b)]));
  // The two D-pad directions of a pair read as one glyph.
  const pair = (prev: PadAction, next: PadAction, first: number, second: number, id: string): string[] =>
    bindings[prev][0] === first && bindings[next][0] === second && bindings[prev][1] === null && bindings[next][1] === null ? [id] : of(prev, next);
  return [
    { action: 'move', buttons: [swapSticks ? 'rightStick' : 'leftStick'] },
    { action: 'aim', buttons: [swapSticks ? 'leftStick' : 'rightStick'] },
    { action: 'roll', buttons: of('roll') },
    { action: 'fast', buttons: of('fast') },
    { action: 'heavy', buttons: of('heavy') },
    { action: 'boost', buttons: of('boost') },
    { action: 'area', buttons: of('area') },
    { action: 'lock', buttons: of('lock') },
    { action: 'target', buttons: pair('targetPrev', 'targetNext', PAD.left, PAD.right, 'dpadSides') },
    { action: 'item', buttons: of('item') },
    { action: 'itemCycle', buttons: pair('itemPrev', 'itemNext', PAD.up, PAD.down, 'dpadEnds') },
    { action: 'menu', buttons: of('menu') },
    { action: 'minimap', buttons: of('map') },
  ];
}

/** The rows of a context with the bindings in use (menus never change). */
export const gamepadHelp = (context: HelpContext, settings: PadSettings = activePad()): readonly HelpRow[] => (context === 'menus' ? MENUS : combatRows(settings));

/** The default controller. */
export const GAMEPAD_HELP: Record<HelpContext, readonly HelpRow[]> = { combat: combatRows(DEFAULT_PAD), menus: MENUS };
