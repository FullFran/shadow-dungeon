import type { PadStyle } from '../app/gamepad-help-data';

/** Which names and glyphs the controller is shown with: Xbox or PlayStation. */
const STYLE_KEY = 'mazmorra-sombria.padStyle';

/** The layout last chosen, else the one of the connected pad, else Xbox. */
export function initialStyle(): PadStyle {
  try {
    const saved = localStorage.getItem(STYLE_KEY);
    if (saved === 'xbox' || saved === 'playstation') return saved;
  } catch {
    /* storage blocked: fall through */
  }
  try {
    const pads = navigator.getGamepads?.() ?? [];
    if (pads.some((pad) => pad && /054c|playstation|dualshock|dualsense|wireless controller/i.test(pad.id))) return 'playstation';
  } catch {
    /* no Gamepad API */
  }
  return 'xbox';
}

export function rememberPadStyle(style: PadStyle): void {
  try {
    localStorage.setItem(STYLE_KEY, style);
  } catch {
    /* storage blocked: the choice lasts for this window only */
  }
}
