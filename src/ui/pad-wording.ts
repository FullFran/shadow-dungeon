import { PAD, activePad, padButtonId, type PadAction, type PadBindings } from '../adapters/pad-bindings';
import { initialStyle } from '../adapters/pad-style';
import { buttonName, type PadStyle } from '../app/gamepad-help-data';

/**
 * The controller's button names inside catalog texts, filled by `t` (src/i18n) with the player's bindings and layout:
 * `{pad:<action>}` the action's first button, `{pads:<action>}` every one in [brackets], `{pad:confirm}`, `{pad:back}`,
 * `{pad:item1..3}` and `{pad:start}` the fixed menu buttons, `{pad:move}` the moving stick, `{pad:targets}` and
 * `{pad:targetsArrows}` the two buttons that switch target.
 */
const FIXED: Readonly<Record<string, string>> = { confirm: 'a', back: 'b', item1: 'x', item2: 'y', item3: 'rb', start: 'start' };

export const padName = (button: number, style: PadStyle): string => buttonName(padButtonId(button), style);

/** The first button of an action, a dash when it has none. */
export function padActionName(action: PadAction, style: PadStyle = initialStyle(), table: PadBindings = activePad().bindings): string {
  const button = table[action][0] ?? table[action][1];
  return button === null ? '—' : padName(button, style);
}

export function fillPad(text: string, lookup: (key: string) => string): string {
  const style = initialStyle();
  const { bindings, swapSticks } = activePad();
  const dpadSides = bindings.targetPrev[0] === PAD.left && bindings.targetNext[0] === PAD.right;
  const pair = () => `${padActionName('targetPrev', style)} / ${padActionName('targetNext', style)}`;
  return text.replace(/\{(pads?):([a-zA-Z0-9]+)\}/g, (match, kind: string, name: string) => {
    if (kind === 'pads') {
      const table = bindings[name as PadAction];
      if (!table) return match;
      const held = table.filter((b): b is number => b !== null).map((b) => `[${padName(b, style)}]`);
      return held.length > 0 ? held.join(` ${lookup('bind.or')} `) : '[—]';
    }
    if (name === 'move') return lookup(swapSticks ? 'pad.stick.right' : 'pad.stick.left');
    if (name === 'targets') return dpadSides ? lookup('pad.dpad.word') : pair();
    if (name === 'targetsArrows') return dpadSides ? `${lookup('pad.dpad.word')} ${buttonName('dpadSides', style)}` : pair();
    if (name in FIXED) return buttonName(FIXED[name]!, style);
    return name in bindings ? padActionName(name as PadAction, style) : match;
  });
}
