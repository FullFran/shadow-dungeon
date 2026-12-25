import { describe, expect, it } from 'vitest';
import { moveShape } from '../../src/app/move-info';
import { damageRate } from '../../src/core/move-power';
import type { GameEvent, WorldState } from '../../src/core/state';
import { step } from '../../src/core/step';
import { FIXED_DT_MS } from '../../src/core/timestep';
import { vec } from '../../src/core/vec';
import { createWorld, spawnEnemy } from '../../src/core/world';
import { MOVES } from '../../src/data/moves';
import { IDLE, ticksFor } from './helpers';

/** Dragon Darts (odd/tasks/roster-lines.md S5): one cast, two shots side by side. */
const AT = vec(400, 300);
const AIM = vec(480, 300);

function cast(dummy: boolean): { worlds: WorldState[]; events: GameEvent[] } {
  let w = createWorld({ seed: 1, arena: { width: 800, height: 600 }, playerPos: AT, species: 'dragapult' });
  if (dummy) w = spawnEnemy(w, 'gastly', AIM, { dormant: true });
  const loadout = w.player.loadout.map((m, i) => (i === 0 ? ('dragon-darts' as const) : m));
  w = { ...w, enemies: w.enemies.map((e) => ({ ...e, hp: 9999, maxHp: 9999 })), player: { ...w.player, loadout } };
  w = step(w, { ...IDLE, aim: AIM, slots: [true, false, false, false], slotMouse: [true, false, false, false] }, FIXED_DT_MS);
  const worlds = [w];
  const events = [...w.events];
  for (let i = 0; i < ticksFor(1200); i++) {
    w = step(w, { ...IDLE, aim: AIM }, FIXED_DT_MS);
    worlds.push(w);
    events.push(...w.events);
  }
  return { worlds, events };
}

describe('Dragon Darts', () => {
  it('fires two shots of the move at once, side by side', () => {
    const fired = cast(false).worlds.find((w) => w.projectiles.length > 0)!.projectiles;
    expect(fired.map((p) => [p.owner, p.moveId])).toEqual([['player', 'dragon-darts'], ['player', 'dragon-darts']]);
    expect(new Set(fired.map((p) => p.id)).size).toBe(2);
    expect(fired[0]!.pos.x).toBeCloseTo(fired[1]!.pos.x, 3);
    expect(Math.abs(fired[0]!.pos.y - fired[1]!.pos.y)).toBeGreaterThan(fired[0]!.radius);
  });

  it('both shots hit the same target, each for its own damage', () => {
    const hits = cast(true).events.filter((e) => e.type === 'enemyHit');
    expect(hits).toHaveLength(2);
    const [a, b] = hits as Extract<GameEvent, { type: 'enemyHit' }>[];
    expect(a!.damage).toBeGreaterThan(0);
    expect(b!.damage).toBe(a!.damage);
  });

  it('counts both shots in its power budget and says so on its card', () => {
    const move = MOVES['dragon-darts'];
    const cycle = move.windupMs + move.activeMs + move.recoveryMs;
    expect(damageRate(move)).toBeCloseTo((move.power * 2) / cycle);
    expect(moveShape(move).hits).toBe(2);
  });
});
