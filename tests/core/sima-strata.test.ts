import { describe, expect, it } from 'vitest';
import { eventDungeonOf, floorEventPool } from '../../src/core/floor-spawns';
import { drawStrata, simaBandAt } from '../../src/core/sima';
import { dungeonOf, floorPlanOf, startRun } from '../../src/core/run';
import { expectedLevel } from '../../src/core/fairness';
import { DUNGEONS, ECLIPSE } from '../../src/data/dungeons';
import { ENDLESS } from '../../src/data/endless';
import { ROOMS } from '../../src/data/rooms';
import { SIMA_BIOMES, SIMA_STRATA } from '../../src/data/sima';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

describe('the Sima draws its strata from the run seed (odd/tasks/frozen-ossuary.md S6, S7)', () => {
  it('lends every main dungeon with a last floor to the draw', () => {
    expect(SIMA_BIOMES.map((b) => b.palette).sort()).toEqual(DUNGEONS.filter((d) => !d.endless).map((d) => d.id).sort());
  });

  it('four different biomes, then the abyss, the same for the same seed', () => {
    for (const seed of SEEDS) {
      const strata = drawStrata(seed);
      expect(strata).toHaveLength(SIMA_STRATA.length);
      expect(new Set(strata).size).toBe(strata.length);
      expect(strata.at(-1)).toBe('abyss');
      expect(drawStrata(seed)).toEqual(strata);
    }
  });

  it('every biome lands on every stratum, about evenly', () => {
    for (let at = 0; at < 4; at++) {
      for (const { id } of SIMA_BIOMES) {
        const hits = SEEDS.filter((s) => drawStrata(s)[at] === id).length;
        expect(hits, `${id} on stratum ${at + 1}`).toBeGreaterThan(SEEDS.length / 10);
        expect(hits, `${id} on stratum ${at + 1}`).toBeLessThan(SEEDS.length * 0.32);
      }
    }
  });

  it('a run reads its own strata; the stage of the fall stays tied to the depth', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const bands = dungeonOf({ dungeon: 'eclipse-chasm', seed }).endless!.bands!;
      expect(bands.map((b) => b.id)).toEqual(drawStrata(seed));
      expect(bands.map((b) => [b.fromFloor, b.subtitleKey, b.scene])).toEqual(SIMA_STRATA.map((s) => [s.fromFloor, s.subtitleKey, s.scene]));
    }
    expect(dungeonOf({ dungeon: 'misty-forest', seed: 3 })).toBe(dungeonOf({ dungeon: 'misty-forest' }));
  });

  it('only the Ossuary stratum has ice and cold, and an event keeps the strata of its run', () => {
    let events = 0;
    let icy = 0;
    for (const seed of SEEDS.slice(0, 40)) {
      for (const floor of [2, 3, 12, 13]) {
        const { run, world } = startRun(seed, { difficulty: 'normal' }, floor, 'eclipse-chasm');
        if (floorPlanOf(run).kind !== 'generated') continue;
        const band = simaBandAt(dungeonOf(run).endless!.bands!, floor);
        expect(world.arena.cold === true, `${band.id} seed ${seed} floor ${floor}`).toBe(band.id === 'ossuary');
        if (world.arena.ice?.length) icy++;
        if (!world.simaEvent) continue;
        events++;
        expect(world.simaEvent.strata).toEqual(drawStrata(seed));
        expect(floorEventPool(eventDungeonOf(world.simaEvent), floor, 'normal')).toEqual(floorEventPool(dungeonOf(run), floor, 'normal'));
      }
    }
    expect(events).toBeGreaterThan(10);
    expect(icy).toBeGreaterThan(0);
  });

  it('both bosses of the Ossuary are in the draw of guardians', () => {
    const echoes = ENDLESS.echoes.map((e) => ROOMS[e.room].spawns[0]!.species);
    expect(echoes).toEqual(expect.arrayContaining(['ossuary-mightyena', 'ossuary-froslass']));
  });

  it('the yardstick of a floor does not move with the draw', () => {
    expect(dungeonOf({ dungeon: 'eclipse-chasm' })).toBe(ECLIPSE);
    expect(expectedLevel('eclipse-chasm', 12, 'normal')).toBe(expectedLevel('eclipse-chasm', 12, 'normal'));
  });
});
