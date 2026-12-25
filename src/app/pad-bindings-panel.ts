import { PAD_ACTIONS, isFixedPadSlot, padButtonId, type PadAction, type PadBinding, type PadBindings, type PadRebindResult } from '../adapters/pad-bindings';
import { t } from '../i18n';
import { buttonName, type PadStyle } from './gamepad-help-data';

/**
 * The model of Settings > Controller (odd/tasks/gamepad-remap.md): one row per combat action with its two buttons,
 * and the sentence that says what a rebind did. Pure; the DOM and the capture live in pad-settings-section.ts.
 */
const ARROWS: Readonly<Record<string, string>> = { up: '▲', down: '▼', left: '◀', right: '▶' };

/** A button as the panel and its sentences name it: the D-pad's directions say they are the D-pad's. */
export function padButtonLabel(button: number, style: PadStyle): string {
  const id = padButtonId(button);
  const arrow = ARROWS[id];
  return arrow ? t('pad.dpad.button').replace('{arrow}', arrow) : buttonName(id, style);
}

export interface PadSlotModel {
  button: PadBinding;
  label: string;
  /** The menu's Start: shown, never changed. */
  fixed: boolean;
}

export interface PadRowModel {
  action: PadAction;
  label: string;
  slots: [PadSlotModel, PadSlotModel];
}

export function padBindingRows(table: PadBindings, style: PadStyle): PadRowModel[] {
  const slot = (action: PadAction, i: 0 | 1): PadSlotModel => {
    const button = table[action][i];
    return { button, label: button === null ? t('bind.none') : padButtonLabel(button, style), fixed: isFixedPadSlot(action, i) };
  };
  return PAD_ACTIONS.map((action) => ({ action, label: t(`pad.action.${action}`), slots: [slot(action, 0), slot(action, 1)] }));
}

/** What a rebind did, in one sentence: bound, swapped with another action, that action left without it, or refused. */
export function padFeedback(result: PadRebindResult, action: PadAction, button: number, style: PadStyle): string {
  const name = padButtonLabel(button, style);
  if (result.kind === 'refused') return t(`pad.refused.${result.reason}`).replace('{button}', name);
  if (result.kind === 'ok') return t('pad.done').replace('{action}', t(`pad.action.${action}`)).replace('{button}', name);
  const other = t(`pad.action.${result.other.action}`);
  const given = result.bindings[result.other.action][result.other.slot];
  if (given === null) return t('pad.cleared').replaceAll('{button}', name).replaceAll('{other}', other);
  return t('pad.swapped').replaceAll('{button}', name).replaceAll('{other}', other).replace('{old}', padButtonLabel(given, style));
}
