import { capturePadButton } from '../adapters/gamepad';
import { DEFAULT_PAD, PAD, PAD_DEAD_ZONES, rebindPad, type PadAction, type PadSettings } from '../adapters/pad-bindings';
import { initialStyle, rememberPadStyle } from '../adapters/pad-style';
import { t } from '../i18n';
import { h } from '../ui/window';
import type { PadStyle } from './gamepad-help-data';
import { padBindingRows, padFeedback } from './pad-bindings-panel';
import type { SettingsAccess } from './settings-panel';

/**
 * The rows of Settings > Controller: layout, sticks, dead zone, vibration and the buttons of every combat action.
 * A box waits for the next button pressed on the controller (adapters/gamepad.ts `capturePadButton`); Start, Esc,
 * a click or a tap cancel it, and it gives up on its own.
 */
export const PAD_CAPTURE_MS = 10_000;

export interface PadSectionHost {
  access: SettingsAccess;
  /** A control the cursor moves to. */
  nav(control: HTMLElement): void;
  /** The help line of a row. */
  about(row: HTMLElement, text: string): void;
  rerender(): void;
  /** Puts the focus back on a row's control. */
  focus(row: string, selector: string): void;
}

export interface PadSection {
  /** What a box waits for or what a rebind did; the view places it outside the paged rows. */
  status: HTMLElement;
  rows(): HTMLElement[];
  listening(): boolean;
  cancel(): void;
  dispose(): void;
}

export function padSettingsSection(host: PadSectionHost): PadSection {
  let waiting: { action: PadAction; slot: 0 | 1; stop(): void; timer: number } | null = null;
  const status = h('p', { className: 'st-bind-status' });
  status.setAttribute('aria-live', 'polite');

  const pad = (): PadSettings => host.access.get().pad;
  const set = (changes: Partial<PadSettings>) => host.access.update({ pad: { ...pad(), ...changes } });

  function row(id: string, kind: string, label: string, help: string, control: HTMLElement): HTMLElement {
    const element = h('div', { className: `st-row st-kind-${kind}` }, [
      h('div', { className: 'st-text' }, [h('span', { className: 'st-label', id: `st-${id}-l`, textContent: label }), h('span', { className: 'st-help', textContent: help })]),
      h('div', { className: 'st-ctl' }, [control]),
    ]);
    element.dataset.row = id;
    host.about(element, help);
    return element;
  }

  /** Left / Right on a control: it adjusts, the cursor stays. */
  const sideways = (control: HTMLElement, step: (delta: -1 | 1) => void) =>
    control.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      e.stopPropagation();
      step(e.key === 'ArrowRight' ? 1 : -1);
    });

  function segmented<V extends string | number>(id: string, choices: readonly { value: V; label: string }[], value: V, pick: (value: V) => void): HTMLElement {
    const group = h('div', { className: 'st-seg' });
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-labelledby', `st-${id}-l`);
    const choose = (next: V) => {
      if (next === value) return;
      pick(next);
      host.rerender();
    };
    const buttons = choices.map((choice) => {
      const button = h('button', { type: 'button', className: 'st-opt', textContent: choice.label });
      button.setAttribute('role', 'radio');
      button.setAttribute('aria-checked', String(choice.value === value));
      button.tabIndex = choice.value === value ? 0 : -1;
      button.addEventListener('click', () => choose(choice.value));
      return button;
    });
    sideways(group, (delta) => {
      const at = choices.findIndex((c) => c.value === value);
      choose(choices[Math.min(choices.length - 1, Math.max(0, at + delta))]!.value);
    });
    group.append(...buttons);
    host.nav(buttons.find((b) => b.tabIndex === 0) ?? buttons[0]!);
    return group;
  }

  function toggle(id: string, on: boolean, pick: (value: boolean) => void): HTMLElement {
    const button = h('button', { type: 'button', className: 'st-switch' }, [
      h('span', { className: 'st-track' }, [h('i', { className: 'st-knob' })]),
      h('span', { className: 'st-state', textContent: t(on ? 'menu.on' : 'menu.off') }),
    ]);
    button.setAttribute('role', 'switch');
    button.setAttribute('aria-checked', String(on));
    button.setAttribute('aria-labelledby', `st-${id}-l`);
    const choose = (value: boolean) => {
      if (value === on) return;
      pick(value);
      host.rerender();
    };
    button.addEventListener('click', () => choose(!on));
    sideways(button, (delta) => choose(delta === 1));
    host.nav(button);
    return button;
  }

  const boxOf = (slot: 0 | 1) => `.st-key[data-slot="${slot}"]`;

  /** Ends the capture: the button is bound (or refused); null and Start change nothing. */
  function finish(button: number | null): void {
    const ended = waiting;
    if (!ended) return;
    waiting = null;
    ended.stop();
    window.clearTimeout(ended.timer);
    // The window went away under the capture: nothing to change.
    if (!status.isConnected) return;
    let message = t('bind.cancelled');
    if (button !== null && button !== PAD.start) {
      const result = rebindPad(pad().bindings, ended.action, ended.slot, button);
      if (result.kind !== 'refused') set({ bindings: result.bindings });
      message = padFeedback(result, ended.action, button, initialStyle());
    }
    host.rerender();
    status.textContent = message;
    host.focus(`pad-${ended.action}`, boxOf(ended.slot));
  }

  function listen(action: PadAction, slot: 0 | 1): void {
    finish(null);
    waiting = { action, slot, stop: capturePadButton(finish), timer: window.setTimeout(() => finish(null), PAD_CAPTURE_MS) };
    host.rerender();
    const connected = (navigator.getGamepads?.() ?? []).some((p) => p?.connected);
    status.textContent = t(connected ? 'pad.listening' : 'pad.noPad');
    host.focus(`pad-${action}`, boxOf(slot));
  }

  function bindingRow({ action, label, slots }: ReturnType<typeof padBindingRows>[number]): HTMLElement {
    const keys = slots.map((slot, i) => {
      const listening = waiting?.action === action && waiting.slot === i;
      const button = h('button', { type: 'button', className: `st-key${slot.button === null ? ' is-empty' : ''}${listening ? ' is-listening' : ''}`, textContent: listening ? '…' : slot.label });
      button.setAttribute('aria-label', `${label}, ${t(i === 0 ? 'bind.primary' : 'bind.secondary')}: ${slot.label}`);
      button.dataset.slot = String(i);
      button.disabled = slot.fixed;
      button.addEventListener('click', () => listen(action, i as 0 | 1));
      host.nav(button);
      return button;
    });
    const element = h('div', { className: 'st-row st-kind-binding' }, [h('div', { className: 'st-text' }, [h('span', { className: 'st-label', textContent: label })]), h('div', { className: 'st-ctl st-bindkeys' }, keys)]);
    element.dataset.row = `pad-${action}`;
    host.about(element, t('pad.about'));
    return element;
  }

  return {
    status,
    rows() {
      const current = pad();
      const style = initialStyle();
      const styles: { value: PadStyle; label: string }[] = [
        { value: 'xbox', label: 'Xbox' },
        { value: 'playstation', label: 'PlayStation' },
      ];
      const zones = PAD_DEAD_ZONES.map((value, i) => ({ value, label: t(`pad.deadZone.${(['small', 'normal', 'large'] as const)[i]}`) }));
      const reset = h('button', { type: 'button', className: 'st-btn st-reset', textContent: t('pad.reset') });
      reset.addEventListener('click', () => {
        finish(null);
        host.access.update({ pad: DEFAULT_PAD });
        host.rerender();
        status.textContent = t('pad.resetDone');
        host.focus('pad-reset', '.st-reset');
      });
      host.nav(reset);
      const resetRow = h('div', { className: 'st-row st-kind-reset' }, [h('div', { className: 'st-text' }, [h('p', { className: 'st-bind-note', textContent: t('pad.note') })]), h('div', { className: 'st-ctl' }, [reset])]);
      resetRow.dataset.row = 'pad-reset';
      host.about(resetRow, t('pad.note'));
      // Built in reading order, which is also the order the cursor walks.
      return [
        row('padStyle', 'segmented', t('pad.style'), t('pad.style.about'), segmented('padStyle', styles, style, rememberPadStyle)),
        ...padBindingRows(current.bindings, style).map(bindingRow),
        row('padSwap', 'switch', t('pad.swapSticks'), t('pad.swapSticks.about'), toggle('padSwap', current.swapSticks, (swapSticks) => set({ swapSticks }))),
        row('padZone', 'segmented', t('pad.deadZone'), t('pad.deadZone.about'), segmented('padZone', zones, current.deadZone, (deadZone) => set({ deadZone }))),
        row('padVibration', 'switch', t('pad.vibration'), t('pad.vibration.about'), toggle('padVibration', current.vibration, (vibration) => set({ vibration }))),
        resetRow,
      ];
    },
    listening: () => waiting !== null,
    cancel: () => finish(null),
    dispose() {
      waiting?.stop();
      if (waiting) window.clearTimeout(waiting.timer);
      waiting = null;
    },
  };
}
