# Gamepad remapping and controller fixes

Objective: make the game work well with a controller and let the player configure it. Follow-up of `odd/tasks/gamepad.md` (rebinding and vibration were pending there). Branch `feat/gamepad-remap`. Runners: `npx vitest`, real browser with a mocked Gamepad API.

## Specs

- S1 Owner: "por otro lado en un worktree manda a hacer que funcione bien con mando y se pueda configurar los controles del mando y demas!!!!!"
- S2 Every combat action of the pad can be rebound in Settings, with the pad alone, keyboard and mouse, or touch. The next button press is captured and does nothing else; conflicts swap as the keyboard's do; reset to defaults; Start or Esc cancels.
- S3 Menu confirm, back and navigation are fixed, so no binding can lock the player out. Start always opens the run's menu (as Esc on the keyboard); only its alternative changes.
- S4 Stored in the device settings, next to the keyboard bindings (which do not travel with the account either); unknown or corrupt data falls back to the defaults.
- S5 Every place that names or draws a pad button follows the bindings and the chosen Xbox / PlayStation layout.
- S6 Defects found in the audit, fixed; stick dead zone, swapped sticks and vibration as settings.
- S7 Keyboard, mouse and touch behave as before; the core and the net protocol are not touched.

## Tasks

- T1 S2-S4, S6 pad binding table, mapping through it, capture, pad choice, trigger and stick thresholds, settings. Tests first.
- T2 S5 wording placeholders, hint bar, HUD keycaps, help window, tutorial signs.
- T3 S2 Settings section «Mando».
- T4 Real browser check, GDD, this document.

## Parity checklist

- Input paths: rebinding works with the pad alone (`tests/e2e/desktop-gamepad.spec.ts`, "the pad rebinds itself"), with a mouse click (same file, "a click cancels the wait"; capture screenshots at 1440x900) and with touch (tap, cancel and capture at 844x390, a throwaway script).
- Viewports: 1440x900 and 844x390 looked at; portrait phones show the rotate gate, so there is no portrait layout.
- Pad wording: hint bar, HUD keycaps, help window, tutorial signs, `.pad` strings (`tests/ui/pad-hints.test.ts`); help window and hint bar seen rebound in PlayStation style.
- Keyboard, mouse, touch: no binding or handler of theirs changed; the keyboard tab is untouched. `.touch` wording unchanged.
- Settings: `pad` is validated on load, applied at start, on change and when settings are replaced (`src/app/main.ts`); like the keyboard bindings it is not part of the cloud payload or the backups.
- i18n: every new key in `es.json` and `en.json`.
- Solo and co-op: the mapping ends in the same `TouchFrame` as before; no core or net change. Co-op with a pad was not run.
- Not verified: a physical controller, rumble on real hardware, Safari/iOS, Firefox.

## Log

- L1 2026-12-25 audit of the mapping before the change (reading `src/adapters/gamepad.ts`): only the first connected pad was read; a trigger fired at the browser's own `pressed` threshold; a stick resting near the arrow threshold could send repeated moves; a non-standard pad was read silently as standard.
- L2 2026-12-25 real Chromium with a mocked pad: the desktop gamepad spec passes (31 tests with the new ones). Found and fixed on the way: a press outside the window closed Settings while a button was awaited (`ui/dismiss.ts` sends Escape on release), so the wait is cancelled on the click; the status line was on the last page of the paged rows, so it sits above them.
- L3 2026-12-25 also fixed: the controls help did not list the bag buttons (RT, D-pad up and down).
- L4 Pending: a physical controller; D-pad and right stick of non-standard pads that report them as axes; town run and quick wheel and the menu buttons stay fixed by design.
