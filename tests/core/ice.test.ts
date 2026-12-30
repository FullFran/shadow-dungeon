import { describe, expect, it } from 'vitest';
import { COLD, ICE } from '../../src/data/ossuary';
import { SWAMP } from '../../src/data/dungeons';
import { TUNING } from '../../src/data/tuning';
import { generateFloor } from '../../src/core/dungeon';
import { iceSheets, onIce } from '../../src/core/ice';
import type { Arena, WorldState } from '../../src/core/state';
import { step } from '../../src/core/step';
import { FIXED_DT_MS } from '../../src/core/timestep';
import { distance, vec, type Vec2 } from '../../src/core/vec';
import { createWorld } from '../../src/core/world';
import { IDLE, input, ticksFor } from './helpers';

const COLS = 60;
const ROWS = 20;
const open = (extra: Partial<Arena> = {}): Arena => ({ width: COLS * 32, height: ROWS * 32, tiles: { cols: COLS, rows: ROWS, tiles: new Array<number>(COLS * ROWS).fill(1) }, ...extra });
const frozen = new Array<number>(COLS * ROWS).fill(1);
const world = (extra: Partial<Arena>): WorldState => {
  const w = createWorld({ seed: 1, arena: open(extra), playerPos: vec(400, 300) });
  return { ...w, enemies: [] };
};
const run = (w: WorldState, move: Vec2, ms: number, other: Parameters<typeof input>[0] = {}): WorldState => {
  let next = w;
  for (let i = 0; i < ticksFor(ms); i++) next = step(next, input({ move, ...other }), FIXED_DT_MS);
  return next;
};
const typed = (w: WorldState, types: WorldState['player']['types']): WorldState => ({ ...w, player: { ...w.player, types } });

describe('ice sheets', () => {
  it('are laid from the floor seed, the same for every peer, never in the start room nor under the stairs', () => {
    let sheets = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const floor = generateFloor(seed, 3, SWAMP.spawns);
      const ice = iceSheets(floor);
      expect(iceSheets(floor)).toEqual(ice);
      sheets += ice.filter((v) => v === 1).length;
      expect(ice[floor.stairs.y * floor.cols + floor.stairs.x]).toBe(0);
      const start = floor.rooms[floor.startRoom]!;
      for (let y = start.y; y < start.y + start.height; y++) for (let x = start.x; x < start.x + start.width; x++) expect(ice[y * floor.cols + x]).toBe(0);
      ice.forEach((v, i) => v === 1 && expect(floor.tiles[i]).toBe(1));
    }
    expect(sheets).toBeGreaterThan(0);
  });

  it('keeps a walk going after the key is let go, and on stone it stops dead', () => {
    const slid = (w: WorldState): number => {
      const walked = run(w, vec(1, 0), 1500);
      return distance(walked.player.pos, run(walked, vec(0, 0), 1000).player.pos);
    };
    expect(slid(world({}))).toBe(0);
    expect(slid(world({ ice: frozen }))).toBeGreaterThan(40);
  });

  it('comes to rest, turns slowly and never outruns a walk', () => {
    const w = run(world({ ice: frozen }), vec(1, 0), 1500);
    const turned = step(w, input({ move: vec(-1, 0) }), FIXED_DT_MS);
    expect(turned.player.pos.x).toBeGreaterThan(w.player.pos.x);
    expect(run(w, vec(-1, 0), 1500).player.pos.x).toBeLessThan(w.player.pos.x);
    const perTick = distance(w.player.pos, step(w, input({ move: vec(1, 0) }), FIXED_DT_MS).player.pos);
    expect(perTick).toBeLessThanOrEqual((TUNING.player.moveSpeed * FIXED_DT_MS) / 1000 + 1e-6);
    const rest = run(w, vec(0, 0), 6000);
    expect(step(rest, IDLE, FIXED_DT_MS).player.pos).toEqual(rest.player.pos);
    expect(rest.player.glide).toBeUndefined();
  });

  it('leaves the length of a roll alone and glides on after it', () => {
    const rolled = (w: WorldState, ms: number): number => {
      const first = step(w, input({ move: vec(1, 0), roll: true }), FIXED_DT_MS);
      return distance(w.player.pos, run(first, vec(0, 0), ms).player.pos);
    };
    const during = TUNING.roll.durationMs - 2 * FIXED_DT_MS;
    expect(rolled(world({ ice: frozen }), during)).toBeCloseTo(rolled(world({}), during), 5);
    expect(rolled(world({ ice: frozen }), 1500)).toBeGreaterThan(rolled(world({}), 1500) + 20);
  });

  it('is plain ground for an Ice type, and only where the sheet is', () => {
    const w = run(typed(world({ ice: frozen }), ['ice']), vec(1, 0), 500);
    expect(run(w, vec(0, 0), 500).player.pos).toEqual(w.player.pos);
    const half = frozen.map((_, i) => (i % COLS < 5 ? 1 : 0));
    expect(onIce(open({ ice: half }), vec(40, 40))).toBe(true);
    expect(onIce(open({ ice: half }), vec(400, 40))).toBe(false);
    expect(onIce(open(), vec(40, 40))).toBe(false);
  });
});

describe('the cold', () => {
  it('bites whoever stands still past the grace, and nobody on a warm floor', () => {
    const cold = world({ cold: true });
    expect(run(cold, vec(0, 0), COLD.graceMs - 200).player.hp).toBe(cold.player.hp);
    expect(run(cold, vec(0, 0), COLD.graceMs + COLD.tickMs * 3).player.hp).toBeLessThan(cold.player.hp);
    expect(run(world({}), vec(0, 0), COLD.graceMs + COLD.tickMs * 3).player.hp).toBe(cold.player.hp);
  });

  it('never touches a player on the move, and a short walk shakes it off', () => {
    let w = world({ cold: true });
    for (let i = 0; i < 8; i++) w = run(w, vec(i % 2 ? -1 : 1, 0), 1000);
    expect(w.player.hp).toBe(w.player.maxHp);
    let still = run(world({ cold: true }), vec(0, 0), COLD.graceMs - 200);
    still = run(still, vec(1, 0), COLD.graceMs / COLD.thawRate + 100);
    expect(still.player.chillMs).toBeUndefined();
  });

  it('never takes the last HP, and an Ice type does not feel it', () => {
    const w = world({ cold: true });
    const weak = { ...w, player: { ...w.player, hp: 2 } };
    expect(run(weak, vec(0, 0), 20_000).player.hp).toBe(1);
    const icy = typed(w, ['ice']);
    expect(run(icy, vec(0, 0), 20_000).player.hp).toBe(icy.player.hp);
  });
});

it('has values a player can read', () => {
  expect(ICE.fadePerSecond).toBeLessThan(ICE.gripPerSecond);
  expect(COLD.graceMs).toBeGreaterThanOrEqual(3000);
});
