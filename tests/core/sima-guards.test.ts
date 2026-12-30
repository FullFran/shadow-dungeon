import { describe, expect, it } from 'vitest';
import { runPlanAt, strayAt } from '../../src/core/sima-story';
import { floorPlanOf, startRun, strayHere } from '../../src/core/run';
import { ECLIPSE, musicFor } from '../../src/data/dungeons';
import { ENDLESS, isWoundFloor } from '../../src/data/endless';
import type { RoomId } from '../../src/data/rooms';
import { SIMA_SHADOWS, SIMA_STORY, simaStoryBossOf } from '../../src/data/sima-story';

/**
 * The bosses of floors 5, 15, 25... come out shuffled (odd/tasks/sima-shuffle.md
 * S1, S2): the guardians and mid-bosses from one bag, the Sendas' shadows from
 * another, both functions of the run seed only.
 */
const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);
const guardFloors = (upTo: number): number[] => Array.from({ length: upTo }, (_, i) => i + 1).filter((f) => f % 10 === 5 && !isWoundFloor(ENDLESS, f));
const roomAt = (seed: number, floor: number): RoomId => {
  const plan = runPlanAt(ECLIPSE, floor, seed)!;
  if (plan.kind !== 'room') throw new Error(`floor ${floor} has no arena`);
  return plan.room;
};
const ECHO_ROOMS = ENDLESS.echoes.map((e) => e.room);

describe('the Sima: shuffled bosses', () => {
  it('the pool holds the six guardians, the four mid-bosses and every shadow, and all of them come out', () => {
    expect(ECHO_ROOMS).toEqual(['boss', 'hollow', 'roost', 'wreck', 'rift', 'vault', 'grotto', 'den', 'snowdrift', 'ossuary']);
    const met = new Set(SEEDS.flatMap((s) => guardFloors(125).map((f) => roomAt(s, f))));
    expect(met).toEqual(new Set([...ECHO_ROOMS, ...SIMA_SHADOWS.map((b) => b.room)]));
  });

  it('floor 5 is any of the ten guardians and mid-bosses, never a shadow', () => {
    expect(new Set(SEEDS.map((s) => roomAt(s, 5)))).toEqual(new Set(ECHO_ROOMS));
  });

  it('from its first floor on, about `chance` of the bosses are shadows', () => {
    const rooms = SEEDS.flatMap((s) => guardFloors(125).slice(1).map((f) => roomAt(s, f)));
    const share = rooms.filter((r) => simaStoryBossOf(r)).length / rooms.length;
    expect(Math.abs(share - SIMA_STORY.guards.chance)).toBeLessThan(0.05);
  });

  it('nobody comes back while its bag still holds someone, not even as a stray', () => {
    for (const seed of SEEDS) {
      const rooms = guardFloors(125).map((f) => roomAt(seed, f));
      const echoes = rooms.filter((r) => !simaStoryBossOf(r)).slice(0, ECHO_ROOMS.length);
      expect(new Set(echoes).size).toBe(echoes.length);
      const strays = Array.from({ length: 125 }, (_, i) => strayAt(ENDLESS, seed, i + 1)).flatMap((b) => (b ? [b.sprite] : []));
      const shadows = [...rooms.flatMap((r) => simaStoryBossOf(r)?.sprite ?? []), ...strays];
      expect(new Set(shadows).size, `seed ${seed}`).toBe(shadows.length);
    }
  });

  it('the Eclipse Echo keeps 10, 20, 30... and the wounds 35, 55, 75...', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      for (const f of [10, 20, 30, 40]) expect(roomAt(seed, f)).toBe('eclipse');
      for (const f of [35, 55, 75]) expect(simaStoryBossOf(roomAt(seed, f))?.wound).toBe(true);
    }
  });

  it('the same seed gives the same bosses; other seeds other orders', () => {
    const order = (s: number) => guardFloors(65).map((f) => roomAt(s, f)).join();
    expect(order(7)).toBe(order(7));
    expect(new Set(SEEDS.map(order)).size).toBeGreaterThan(SEEDS.length * 0.8);
  });

  it('the track is the one of whoever is there', () => {
    for (const seed of SEEDS) {
      const room = roomAt(seed, 5);
      const { run } = startRun(seed, {}, 5, ECLIPSE.id);
      expect(musicFor(ECLIPSE, floorPlanOf(run), 'normal', 5)).toBe(ENDLESS.echoes.find((e) => e.room === room)!.music);
    }
  });

  it('a shadow on a boss floor is that floor\'s boss, not a stray: full pay, no way past', () => {
    const seed = SEEDS.find((s) => simaStoryBossOf(roomAt(s, 15)))!;
    const { run, world } = startRun(seed, {}, 15, ECLIPSE.id);
    expect(strayHere(run)).toBe(false);
    expect(world.enemies.map((e) => e.species)).toEqual([simaStoryBossOf(roomAt(seed, 15))!.species]);
    expect(world.enemyScale?.hp).toBe(SIMA_STORY.hp);
  });
});
