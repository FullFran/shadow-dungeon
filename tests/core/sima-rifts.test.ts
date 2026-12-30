import { describe, expect, it } from 'vitest';
import { floorAltar } from '../../src/core/altar';
import { crossFogWall } from '../../src/core/fog-wall';
import { atLeavingPoint, dungeonOf, floorKind, followToFloor, progressRun, returnToFloor, riftUnder, roomExits, startRun, withFogWall, type RunState } from '../../src/core/run';
import { giftFloor, giftOn, riftElites, riftFrom, riftsAt, votedRift } from '../../src/core/sima-rifts';
import { eliteRuleAt } from '../../src/core/sima';
import { isStrayFloor } from '../../src/core/sima-story';
import type { RemotePlayer, WorldState } from '../../src/core/state';
import { vec } from '../../src/core/vec';
import { DIFFICULTIES } from '../../src/data/difficulty';
import { CRYPT, DUNGEONS, ECLIPSE } from '../../src/data/dungeons';
import { ENDLESS, isEchoFloor, isWoundFloor } from '../../src/data/endless';
import { ROOMS } from '../../src/data/rooms';
import { RIFT_IDS, RIFTS, type RiftId } from '../../src/data/sima-rifts';
import { SIMA_SHADOWS, SIMA_WOUNDS } from '../../src/data/sima-story';
import { TUNING } from '../../src/data/tuning';

/** The Sima's rifts (odd/tasks/sima-shuffle.md S3, S4). */
const ECL = ECLIPSE.id;
const SEEDS = Array.from({ length: 60 }, (_, i) => i * 104_729 + 3);
const BOSS_FLOORS = Array.from({ length: 65 }, (_, i) => i + 1).filter((f) => isEchoFloor(ENDLESS, f));

/** The run on boss floor `floor` with its boss down and the party's local player in the exit of rift `id` (or the first). */
function beaten(seed: number, floor: number, id?: RiftId, hp?: number): { run: RunState; world: WorldState } {
  const { run, world } = startRun(seed, {}, floor, ECL);
  const exits = roomExits(run);
  const at = (exits.find((e) => e.rift === id) ?? exits[0]!).rect;
  const player = { ...world.player, pos: vec(at.x + at.width / 2, at.y + at.height / 2), ...(hp ? { hp } : {}) };
  return { run, world: { ...world, player, enemies: world.enemies.map((e) => ({ ...e, hp: 0, alive: false })) } };
}
/** A seed whose boss floor `floor` opens rift `id`. */
const seedWith = (id: RiftId, floor = 5): number => {
  for (let s = 1; s < 5000; s++) if (riftsAt(ENDLESS, s, floor).includes(id)) return s;
  throw new Error(id);
};

describe('rifts: which open', () => {
  it('two different ones on every boss floor (guardian, Eclipse Echo, herald, wound), the same for the same seed; none elsewhere', () => {
    const met = new Set<RiftId>();
    for (const seed of SEEDS) {
      for (let f = 1; f <= 65; f++) {
        const rifts = riftsAt(ENDLESS, seed, f);
        expect(rifts).toHaveLength(isEchoFloor(ENDLESS, f) ? 2 : 0);
        expect(new Set(rifts).size).toBe(rifts.length);
        expect(riftsAt(ENDLESS, seed, f)).toEqual(rifts);
        for (const r of rifts) met.add(r);
      }
    }
    expect(met).toEqual(new Set(RIFT_IDS));
    for (const d of DUNGEONS.filter((x) => !x.endless)) expect(riftsAt(d.endless, 7, 5)).toEqual([]);
  });

  it('one with a gift opens only where a generated floor waits before the next boss', () => {
    let none = 0;
    for (let seed = 1; seed < 3000; seed++) {
      for (const f of BOSS_FLOORS) {
        const gift = giftFloor(ENDLESS, seed, f);
        if (gift === null) {
          none++;
          expect(riftsAt(ENDLESS, seed, f).some((id) => RIFTS[id].gift)).toBe(false);
        } else {
          expect(gift).toBeGreaterThan(f);
          expect(isEchoFloor(ENDLESS, gift) || isStrayFloor(ENDLESS, seed, gift)).toBe(false);
        }
      }
    }
    expect(none).toBeGreaterThan(0);
  });

  it('every arena a boss floor can hold has both ways on clear, apart, and inside', () => {
    const rooms = [...ENDLESS.echoes, ENDLESS.eclipseEcho!, ENDLESS.heralds!.echo].map((e) => e.room).concat([...SIMA_SHADOWS, ...SIMA_WOUNDS].map((b) => b.room));
    const { run } = startRun(1, {}, 10, ECL);
    const [a, b] = roomExits(run).map((e) => e.rect);
    // Apart enough to stand between them in neither.
    expect(b!.x - (a!.x + a!.width)).toBeGreaterThan(TUNING.player.radius * 4);
    const mid = ROOMS.eclipse.width / 2;
    for (const id of rooms) {
      const room = ROOMS[id];
      for (const e of [a!, b!]) {
        const x = e.x - mid + room.width / 2;
        expect(x, id).toBeGreaterThan(TUNING.player.radius * 2);
        expect(x + e.width, id).toBeLessThan(room.width - TUNING.player.radius * 2);
        // The way up to it too: nothing solid within a body of the exit and just under it.
        const m = TUNING.player.radius * 2;
        for (const o of room.obstacles) expect(o.x < x + e.width + m && o.x + o.width > x - m && o.y < e.height + m && o.y + o.height > 0, `${id}: obstacle at ${o.x},${o.y}`).toBe(false);
      }
    }
  });

  it('a stray keeps its one way on, and no other dungeon has rifts', () => {
    const seed = SEEDS.find((s) => Array.from({ length: 40 }, (_, i) => i + 12).some((f) => isStrayFloor(ENDLESS, s, f)))!;
    const floor = Array.from({ length: 40 }, (_, i) => i + 12).find((f) => isStrayFloor(ENDLESS, seed, f))!;
    expect(roomExits(startRun(seed, {}, floor, ECL).run)).toMatchObject([{ rect: { y: 0 } }]);
    expect(roomExits(startRun(seed, {}, floor, ECL).run)[0]!.rift).toBeUndefined();
    const boss = CRYPT.plan.findIndex((p) => p.kind === 'room') + 1;
    expect(roomExits(startRun(1, {}, boss, CRYPT.id).run).map((e) => e.rift)).toEqual([undefined]);
  });
});

describe('rifts: taking one', () => {
  it('standing in it leaves through it; the middle leaves through none', () => {
    const seed = 11;
    for (const id of riftsAt(ENDLESS, seed, 5)) {
      const { run, world } = beaten(seed, 5, id);
      expect(riftUnder(run, world.player.pos)).toBe(id);
      expect(atLeavingPoint(run, world, world.player.pos)).toBe(true);
      const down = progressRun(run, world, true);
      expect(down.run).toMatchObject({ floor: 6, rift: { id, from: 5 } });
    }
    const { run, world } = beaten(seed, 5);
    expect(atLeavingPoint(run, world, vec(world.arena.width / 2, 20))).toBe(false);
    // Nor before the boss falls.
    const alive = startRun(seed, {}, 5, ECL);
    expect(atLeavingPoint(alive.run, crossFogWall(withFogWall(alive.run, alive.world)), world.player.pos)).toBe(false);
  });

  it('it lasts over the next floors, and the next boss\'s replaces it', () => {
    const { run, world } = beaten(11, 5);
    let p = progressRun(run, world, true);
    const taken = p.run.rift!;
    for (let f = 6; f < 10; f++) {
      expect(p.run.rift).toEqual(taken);
      p = progressRun(p.run, { ...p.world, gate: undefined }, true);
    }
    expect(p.run).toMatchObject({ floor: 10, rift: taken });
    const next = beaten(11, 10);
    const id = riftsAt(ENDLESS, 11, 10)[1]!;
    const at = roomExits(next.run)[1]!.rect;
    const out = progressRun({ ...next.run, rift: taken }, { ...next.world, player: { ...next.world.player, pos: vec(at.x + 40, 20) } }, true);
    expect(out.run.rift).toEqual({ id, from: 10 });
  });

  it('a party takes the one most of its standing players chose; tied, the host\'s', () => {
    expect(votedRift([])).toBeUndefined();
    expect(votedRift(['salt', 'quiet', 'quiet'])).toBe('quiet');
    expect(votedRift(['salt', 'quiet'])).toBe('salt');
    const seed = 11;
    const [a, b] = riftsAt(ENDLESS, seed, 5) as [RiftId, RiftId];
    const { run, world } = beaten(seed, 5, a);
    const at = roomExits(run)[1]!.rect;
    const mate = (id: string, hp = 50): RemotePlayer => ({ id, player: { ...world.player, hp, pos: vec(at.x + 40, 20) } }) as RemotePlayer;
    const taken = (remotes: RemotePlayer[]) => progressRun(run, { ...world, remotes }, true).run.rift!.id;
    expect(taken([mate('p2')])).toBe(a);
    expect(taken([mate('p2'), mate('p3')])).toBe(b);
    expect(taken([mate('p2'), mate('p3', 0)])).toBe(a);
  });

  it('a guest follows through the host\'s rift onto the very same floor', () => {
    for (const id of RIFT_IDS) {
      const seed = seedWith(id);
      const { run, world } = beaten(seed, 5, id);
      const host = progressRun(run, world, true);
      const guest = followToFloor(run, world, 6, host.run.rift);
      // The clock is the host's own (sent apart).
      expect(guest.run).toMatchObject({ floor: 6, kind: host.run.kind, rift: host.run.rift });
      expect(guest.world.enemies).toEqual(host.world.enemies);
      expect(guest.world.simaEvent).toEqual(host.world.simaEvent);
      // One that joins there finds it too.
      const late = startRun(seed, {}, 6, ECL, host.run.rift);
      expect(late.run.kind).toBe(host.run.kind);
      expect(late.world.enemies.map((e) => [e.species, e.maxHp])).toEqual(host.world.enemies.map((e) => [e.species, e.maxHp]));
      expect(returnToFloor(host.run, host.world, 6).run.rift).toEqual(host.run.rift);
    }
  });
});

describe('rifts: what each brings', () => {
  const under = (id: RiftId, seed: number, floor: number, from: number, difficulty: (typeof DIFFICULTIES)[number] = 'easy') => startRun(seed, { difficulty }, floor, ECL, { id, from });

  it('a gift is on its floor for sure, on every tier, whatever the floor would have been', () => {
    for (const id of RIFT_IDS.filter((r) => RIFTS[r].gift)) {
      for (const seed of SEEDS) {
        for (const from of [5, 10, 20]) {
          const floor = giftFloor(ENDLESS, seed, from);
          if (floor === null) continue;
          for (const d of DIFFICULTIES) {
            const { run, world } = under(id, seed, floor, from, d);
            const where = `${id} ${seed} floor ${floor} ${d}`;
            expect(run.kind, where).toBe('normal');
            if (RIFTS[id].gift === 'altar') expect(floorAltar(run, d), where).not.toBeNull();
            else expect(world.simaEvent?.kind, where).toBe(RIFTS[id].gift);
          }
        }
      }
    }
  }, 60_000);

  it('the gift comes once: the floors after it draw as usual', () => {
    expect(giftOn(ENDLESS, 3, 6, { id: 'gleam', from: 5 })).toBe('vault');
    for (const floor of [7, 8, 9]) expect(giftOn(ENDLESS, 3, floor, { id: 'gleam', from: 5 })).toBeUndefined();
    expect(giftOn(ENDLESS, 3, 6, undefined)).toBeUndefined();
  });

  it('salt: more elites; quiet: none, and no urgent floor; current: twice the urgent floors', () => {
    const rule = eliteRuleAt(ENDLESS.elites!, 12, 'nightmare');
    expect(riftElites(rule, { id: 'salt', from: 10 }).chance).toBeCloseTo(Math.min(1, rule.chance + 0.15));
    expect(riftElites(rule, { id: 'quiet', from: 10 }).chance).toBe(0);
    expect(riftElites(rule, undefined)).toBe(rule);
    const urgent = (id?: RiftId) => Array.from({ length: 3000 }, (_, s) => floorKind(s, 13, ECLIPSE, id && { id, from: 10 })).filter((k) => k !== 'normal').length;
    expect(urgent('quiet')).toBe(0);
    expect(urgent('current') / urgent()).toBeGreaterThan(1.8);
    for (const seed of SEEDS) expect(under('quiet', seed, 13, 10, 'nightmare').world.enemies.some((e) => e.elite)).toBe(false);
  });

  it('gleam: tougher enemies; drums: harder hits and more events; never on a boss', () => {
    const plain = startRun(3, {}, 8, ECL).world.enemyScale!;
    expect(under('gleam', 3, 8, 5).world.enemyScale!.hp).toBeCloseTo(plain.hp * 1.2);
    expect(under('drums', 3, 8, 5).world.enemyScale!.damage).toBeCloseTo(plain.damage * 1.15);
    for (const id of RIFT_IDS) for (const floor of [10, 15, 22, 35]) expect(under(id, 3, floor, floor - 2).world.enemyScale).toEqual(startRun(3, {}, floor, ECL).world.enemyScale);
    const events = (id?: RiftId) => SEEDS.filter((s) => startRun(s, {}, 8, ECL, id && { id, from: 5 }).world.simaEvent).length;
    expect(events('drums')).toBeGreaterThan(events());
  });

  it('quiet halves the time of a way down, current stretches it, from the very descent it opens', () => {
    const bonus = (id: RiftId): number => {
      const { run, world } = beaten(seedWith(id), 5, id);
      return progressRun({ ...run, echoPaid: true }, world, true).bonusMs!;
    };
    const plain = bonus('salt');
    expect(bonus('quiet')).toBeCloseTo(plain * 0.5, -1);
    expect(bonus('current')).toBeCloseTo(plain * 1.5, -1);
  });

  it('market: the way down heals nothing; any other heals as always', () => {
    const hpAfter = (id: RiftId): number => {
      const { run, world } = beaten(seedWith(id), 5, id, 10);
      return progressRun(run, world, true).world.player.hp;
    };
    expect(hpAfter('market')).toBe(10);
    expect(hpAfter('salt')).toBeGreaterThan(10);
  });
});

describe('rifts: read from outside', () => {
  it('only a known rift taken above this floor is one', () => {
    expect(riftFrom({ id: 'salt', from: 5 }, 6)).toEqual({ id: 'salt', from: 5 });
    for (const bad of [null, 'salt', {}, { id: 'toString', from: 5 }, { id: 'salt', from: 6 }, { id: 'salt', from: 0 }, { id: 'salt', from: 1.5 }]) expect(riftFrom(bad, 6)).toBeUndefined();
  });
  it('the wound floors open rifts like any boss', () => {
    expect(isWoundFloor(ENDLESS, 35)).toBe(true);
    expect(roomExits(startRun(5, {}, 35, ECL).run).every((e) => e.rift)).toBe(true);
    expect(dungeonOf(startRun(5, {}, 35, ECL).run).id).toBe(ECLIPSE.id);
  });
});
