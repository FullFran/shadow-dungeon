import { describe, expect, it } from 'vitest';
import { startRun } from '../../src/core/run';
import type { PlayerInput, WorldState } from '../../src/core/state';
import { vec } from '../../src/core/vec';
import { COLD } from '../../src/data/ossuary';
import { IDLE } from '../core/helpers';
import { coopLoop, ticksOf, type CoopLoop } from './coop-loop';

/** The Osario Helado in a room (odd/tasks/frozen-ossuary.md S3): one floor for everyone, and a cold each peer feels alone. */
const bare = (world: WorldState): WorldState => ({ ...world, enemies: [] });

function pair(): CoopLoop {
  return coopLoop((guestId) => ({
    host: bare(startRun(7, { localId: 'p1', role: 'host' }, 1, 'frozen-ossuary').world),
    guest: bare(startRun(7, { localId: guestId, role: 'guest' }, 1, 'frozen-ossuary').world),
  }));
}

/** Paces left and right around the spot, without ever standing still. */
const pacing = (i: number): PlayerInput => ({ ...IDLE, move: vec(Math.floor(i / 20) % 2 === 0 ? 1 : -1, 0) });

describe('the Frozen Ossuary in co-op', () => {
  it('lays the same ice for host and guest', () => {
    const loop = pair();
    expect(loop.guestWorld.arena.ice).toEqual(loop.hostWorld.arena.ice);
    expect(loop.guestWorld.arena.cold).toBe(true);
  });

  it('the cold bites the one who stands still, on its own screen and once', () => {
    const loop = pair();
    const full = { host: loop.hostWorld.player.hp, guest: loop.guestWorld.player.hp };
    for (let i = 0; i < ticksOf(COLD.graceMs + COLD.tickMs * 2.5); i++) loop.tick(pacing(i), IDLE);
    expect(loop.hostWorld.player.hp).toBe(full.host);
    expect(full.guest - loop.guestWorld.player.hp).toBeCloseTo(2 * COLD.tickFraction * loop.guestWorld.player.maxHp, 1);
    expect(loop.hostEvents.some((e) => e.type === 'collapseHurt')).toBe(false);
    expect(loop.guestEvents.filter((e) => e.type === 'collapseHurt')).toHaveLength(2);
  });
});
