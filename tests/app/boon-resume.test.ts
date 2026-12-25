import { describe, expect, it } from 'vitest';
import { encodeResume, parseResume, RESUME_VERSION, type ResumeRecord, type RunPart } from '../../src/app/run-resume';
import { emptyTally } from '../../src/core/coins';
import { startRun } from '../../src/core/run';
import type { WorldState } from '../../src/core/state';
import { CRYPT } from '../../src/data/dungeons';

const BUILD = '9.9.9-test';

const withBoons = (world: WorldState, boons: unknown): WorldState => ({ ...world, player: { ...world.player, boons: boons as never } });

/** A stored solo run whose world, floor start and bonfire carry `boons` (absent when undefined). */
function restored(boons: unknown): RunPart {
  const { run, world } = startRun(3, {}, 2, CRYPT.id);
  const w = boons === undefined ? world : withBoons(world, boons);
  const part: RunPart = {
    run, world: w, floorStart: w, tally: emptyTally(), floorStartTally: emptyTally(), kills: {}, floorStartKills: {}, floorHit: false, restartsUsed: 0, simaSpent: 0, floorStartSpent: 0,
    bossPicks: [], simaLog: [], memoriesRead: [], bossesMourned: [], lowHpSaid: false, merchantBerries: 0, merchantSold: false, shrineTimePaid: false, eventRewarded: false,
    bonfire: { run, world: w, tally: emptyTally(), spent: 0 }, bonfireUsed: 0, trial: null, trialHit: false, realMs: 0,
  };
  const record: ResumeRecord = { version: RESUME_VERSION, owner: 'local', build: BUILD, runId: 'r1', savedAt: 1, attempts: 0, kind: 'run', launch: { dungeon: CRYPT.id, seed: 3, difficulty: 'easy' }, part };
  const read = parseResume(encodeResume(record), 'local', BUILD);
  if (read?.kind !== 'run') throw new Error('not restored');
  return read.part;
}

const worlds = (p: RunPart) => [p.world, p.floorStart, p.bonfire!.world];

describe('boons survive a reload', () => {
  it('held boons come back with their slot and floor, so the altar stays spent', () => {
    const boons = [{ id: 'echo', slot: 'heavy', floor: 2 }, { id: 'detonation', floor: 1 }];
    for (const world of worlds(restored(boons))) expect(world.player.boons).toEqual(boons);
  });

  it('an older record without them has none', () => {
    for (const world of worlds(restored(undefined))) expect('boons' in world.player).toBe(false);
  });

  it('unknown or malformed entries are dropped, caps included', () => {
    const junk = [
      { id: 'echo', slot: 'heavy', floor: 2 },
      { id: 'no-such', floor: 1 },
      { id: 'echo', slot: 'heavy', floor: 3 },
      { id: 'seal', slot: 'fast', floor: 3 },
      { id: 'detonation', slot: 'fast', floor: 1 },
      { id: 'sap', floor: 1 },
      { id: 'seeker', slot: 'heavy', floor: 'x' },
      { id: 'shards', slot: 'heavy', floor: 4 },
      { id: 'sap', slot: 'heavy', floor: 5 },
      null,
      7,
    ];
    for (const world of worlds(restored(junk))) expect(world.player.boons).toEqual([{ id: 'echo', slot: 'heavy', floor: 2 }, { id: 'shards', slot: 'heavy', floor: 4 }]);
    for (const world of worlds(restored('nope'))) expect('boons' in world.player).toBe(false);
  });
});
