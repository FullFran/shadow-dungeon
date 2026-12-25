import { describe, expect, it } from 'vitest';
import { altarOffer, floorAltar, nearAltar, pickBoon } from '../../src/core/altar';
import { altarUsed, playerBoons } from '../../src/core/boons';
import { bonfireSnapshot, carryBoons } from '../../src/core/bonfire';
import { generatedFloor, holdsWaveRoom } from '../../src/core/floor-spawns';
import { floorCount, floorEventOf, floorKind, floorPlanOf, floorSeed, progressRun, returnToFloor, startRun, type RunState } from '../../src/core/run';
import { roomRect } from '../../src/core/dungeon';
import type { WorldState } from '../../src/core/state';
import { vec } from '../../src/core/vec';
import { BOON_OFFER_SIZE } from '../../src/data/boons';
import { DIFFICULTIES, type Difficulty } from '../../src/data/difficulty';
import { CHALLENGES, DUNGEONS, floorsOf, SENDA_ROADS, TUTORIAL, type DungeonDef } from '../../src/data/dungeons';
import { openGate } from './helpers';

const ALL: readonly DungeonDef[] = [...DUNGEONS, ...CHALLENGES, ...SENDA_ROADS];
const floorsToCheck = (d: DungeonDef) => Math.min(floorsOf(d), 12);
const runAt = (seed: number, d: DungeonDef, floor: number): RunState => ({ seed, dungeon: d.id, floor, kind: floorKind(seed, floor, d), escape: null, offer: null });

/** The first seed and floor of `dungeon` with an altar. */
function withAltar(d: DungeonDef = DUNGEONS[0]!, from = 1): { run: RunState; world: WorldState } {
  for (let seed = 1; seed < 500; seed++)
    for (let floor = from; floor <= floorsToCheck(d); floor++) {
      const started = startRun(seed, {}, floor, d.id);
      if (floorAltar(started.run, 'easy')) return started;
    }
  throw new Error(`no altar in ${d.id}`);
}

const standAt = (world: WorldState, pos: { x: number; y: number }): WorldState => ({ ...world, player: { ...world.player, pos } });

describe('where altars stand', () => {
  it('every dungeon: only on plain generated floors, never in the start, stairs or event room', () => {
    for (const d of ALL) {
      let placed = 0;
      for (let seed = 1; seed <= 25; seed++)
        for (let floor = 1; floor <= floorsToCheck(d); floor++) {
          const run = runAt(seed, d, floor);
          const altar = floorAltar(run, 'easy');
          if (!altar) continue;
          placed++;
          expect(floorPlanOf(run).kind).toBe('generated');
          expect(run.kind).toBe('normal');
          const built = generatedFloor(d, floor, floorSeed(seed, floor), 'easy', holdsWaveRoom(d, seed, floor, run.kind, 'easy'));
          expect(altar.room).not.toBe(built.startRoom);
          expect(altar.room).not.toBe(built.stairsRoom);
          expect(altar.room).not.toBe(floorEventOf(run, built, 'easy')?.room);
          expect(altar.rect).toEqual(roomRect(built.rooms[altar.room]!));
          expect(floorAltar(run, 'easy')).toEqual(altar);
        }
      expect(placed, d.id).toBeGreaterThan(0);
    }
  });

  it('matches the floor the run loads (rooms and event), on every tier', () => {
    for (const d of ALL)
      for (const difficulty of DIFFICULTIES)
        for (let seed = 1; seed <= 3; seed++) {
          const started = startRun(seed, { difficulty }, 2, d.id);
          const altar = floorAltar(started.run, difficulty);
          if (!altar) continue;
          expect(started.world.arena.rooms?.[altar.room]).toBeDefined();
          expect(roomRect(started.world.arena.rooms![altar.room]!)).toEqual(altar.rect);
          if (started.world.simaEvent) expect(started.world.simaEvent.room).not.toBe(altar.room);
        }
  });

  it('none on the Camino Hundido', () => {
    for (let seed = 1; seed <= 50; seed++) for (let floor = 1; floor <= floorsOf(TUTORIAL); floor++) expect(floorAltar(runAt(seed, TUTORIAL, floor), 'easy')).toBeNull();
  });

  /** Altars in a whole run, averaged over many seeds (rooms never run out: see the placement test). */
  function perRun(d: DungeonDef, difficulty: Difficulty, seeds: number): number {
    let total = 0;
    for (let seed = 1; seed <= seeds; seed++) for (let floor = 1; floor <= floorsOf(d); floor++) if (floorAltar(runAt(seed, d, floor), difficulty)) total++;
    return total / seeds;
  }

  it('a main-dungeon run averages 3 to 4 altars (the Crypt, with four generated floors, about three)', () => {
    for (const d of DUNGEONS.filter((x) => !x.endless)) {
      const average = perRun(d, 'easy', 300);
      expect(average, d.id).toBeGreaterThanOrEqual(d.plan.filter((p) => p.kind === 'generated').length <= 4 ? 2.8 : 3);
      expect(average, d.id).toBeLessThanOrEqual(4);
    }
  });

  it('challenges and Senda roads average one or two', () => {
    for (const d of [...CHALLENGES, ...SENDA_ROADS]) {
      const average = perRun(d, 'easy', 200);
      expect(average, d.id).toBeGreaterThan(1);
      expect(average, d.id).toBeLessThan(2.5);
    }
  });
});

describe('using an altar', () => {
  it('near it, three cards; picking one gives the boon and the altar is spent', () => {
    const { run, world } = withAltar();
    const altar = floorAltar(run, 'easy')!;
    expect(nearAltar(run, standAt(world, vec(altar.pos.x + 200, altar.pos.y)))).toBeNull();
    const near = standAt(world, altar.pos);
    expect(nearAltar(run, near)).toEqual(altar);
    expect(nearAltar(run, { ...near, player: { ...near.player, hp: 0 } })).toBeNull();
    const offer = altarOffer(run, near);
    expect(offer).toHaveLength(BOON_OFFER_SIZE);
    expect(playerBoons(near.player)).toEqual([]);
    const picked = pickBoon(run, near, 1);
    expect(playerBoons(picked.player)).toEqual([{ ...offer[1]!, floor: run.floor }]);
    expect(altarUsed(picked.player, run.floor)).toBe(true);
    expect(nearAltar(run, picked)).toBeNull();
    expect(altarOffer(run, picked)).toEqual([]);
    expect(pickBoon(run, picked, 0)).toBe(picked);
    expect(pickBoon(run, near, 7)).toBe(near);
    // Nothing else moves.
    const { boons: _b, ...player } = picked.player;
    expect({ ...picked, player }).toEqual(near);
  });

  it('no prompt when no boon is eligible', () => {
    const { run, world } = withAltar();
    const near = standAt(world, floorAltar(run, 'easy')!.pos);
    const full = { ...near, player: { ...near.player, loadout: [null, null, null, null], boons: (['phantom-riposte', 'ember-trail', 'detonation', 'keen-counter'] as const).map((id) => ({ id, floor: 99 })) } };
    expect(altarOffer(run, full)).toEqual([]);
    expect(nearAltar(run, full)).toBeNull();
  });

  it('an unvisited altar is lost: going down picks nothing; a picked boon goes down', () => {
    const { run, world } = withAltar();
    const down = (w: WorldState) => progressRun(run, openGate(w), true);
    const unvisited = down(world);
    expect(unvisited.entered).toBe(true);
    expect(playerBoons(unvisited.world.player)).toEqual([]);
    const picked = pickBoon(run, world, 0);
    expect(playerBoons(down(picked).world.player)).toEqual(playerBoons(picked.player));
  });

  it('restart floor keeps the picked boon and the altar stays spent', () => {
    const { run, world: floorStart } = withAltar();
    const picked = pickBoon(run, floorStart, 0);
    const restarted = carryBoons(floorStart, picked);
    expect(playerBoons(restarted.player)).toEqual(playerBoons(picked.player));
    expect(altarOffer(run, restarted)).toEqual([]);
    // Without a pick nothing changes.
    expect(carryBoons(floorStart, floorStart)).toBe(floorStart);
  });

  it('a bonfire return keeps the boons and never hands out a second pick at the same altar', () => {
    const d = DUNGEONS[1]!;
    const later = withAltar(d, 5);
    const bonfire = bonfireSnapshot(startRun(later.run.seed, {}, 4, d.id).world);
    const picked = pickBoon(later.run, later.world, 0);
    expect(playerBoons(picked.player)).toHaveLength(1);
    // From the snapshot...
    const back = carryBoons(bonfire, picked);
    expect(playerBoons(back.player)).toEqual(playerBoons(picked.player));
    // ...or generated anew (no snapshot), the floors after it come again.
    const fresh = returnToFloor(later.run, picked, 4);
    expect(playerBoons(fresh.world.player)).toEqual(playerBoons(picked.player));
    let current = { run: fresh.run, world: back };
    while (current.run.floor < later.run.floor) {
      const cleared = { ...openGate(current.world), enemies: current.world.enemies.map((e) => ({ ...e, alive: false, hp: 0 })) };
      const next = progressRun(current.run, cleared, true);
      current = { run: next.run, world: next.world };
    }
    expect(floorCount(current.run)).toBe(floorsOf(d));
    expect(floorAltar(current.run, 'easy')).not.toBeNull();
    expect(altarOffer(current.run, current.world)).toEqual([]);
  });
});
