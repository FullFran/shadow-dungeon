import { REUNION_LINES, REUNION_STAGE } from '../data/reunion';
import type { Vec2 } from '../core/vec';
import { PLEA_SPEED } from './plea';

/**
 * The sisters' reunion as a small scripted scene (data/reunion.ts), pure:
 * Mightyena walks up to the shop, then the lines go one by one. The town
 * scene draws it and opens the dialogs.
 */
export interface ReunionState {
  phase: 'walk' | 'talk' | 'done';
  /** The line being said. */
  line: number;
  /** Where the sister is (world px). */
  pos: Vec2;
}

export const startReunion = (tile: number): ReunionState => ({ phase: 'walk', line: 0, pos: { x: REUNION_STAGE.enter.x * tile, y: REUNION_STAGE.enter.y * tile } });

export function stepReunion(state: ReunionState, dtMs: number, tile: number): ReunionState {
  if (state.phase !== 'walk') return state;
  const target = { x: REUNION_STAGE.speak.x * tile, y: REUNION_STAGE.speak.y * tile };
  const dx = target.x - state.pos.x;
  const dy = target.y - state.pos.y;
  const dist = Math.hypot(dx, dy);
  const stride = (PLEA_SPEED * dtMs) / 1000;
  if (dist <= stride) return { ...state, phase: 'talk', pos: target };
  return { ...state, pos: { x: state.pos.x + (dx / dist) * stride, y: state.pos.y + (dy / dist) * stride } };
}

/** The current line was read: on to the next one, or the end. */
export function reunionSpoken(state: ReunionState): ReunionState {
  if (state.phase !== 'talk') return state;
  const line = state.line + 1;
  return line >= REUNION_LINES.length ? { ...state, phase: 'done' } : { ...state, line };
}

/** Whether the town plays it as it opens: alone, with no development window, once the Ossuary is cleared and until it has been seen on this device. */
export const reunionOnArrival = (o: { inRoom: boolean; startWindow: boolean; seen: boolean; cleared: ReadonlySet<string> }): boolean => !o.inRoom && !o.startWindow && !o.seen && o.cleared.has(REUNION_STAGE.after);
