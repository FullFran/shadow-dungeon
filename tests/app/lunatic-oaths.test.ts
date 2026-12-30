import { describe, expect, it } from 'vitest';
import { memoryStore } from '../../src/adapters/storage';
import { mergeShrine } from '../../src/app/profile-merge';
import { SHINY_OATHS } from '../../src/core/shiny';
import { hallCards, type HallInput } from '../../src/app/shrine-hall';
import { oathRoster, trialRequestOf } from '../../src/app/shrine-route';
import { updateCapture } from '../../src/core/cards';
import { lineOf } from '../../src/core/evolution';
import { crossFogWall } from '../../src/core/fog-wall';
import { gauntletStops, progressTrial, SHRINE_BOSSES, startTrial } from '../../src/core/shrine';
import type { GameEvent } from '../../src/core/state';
import { DIFFICULTIES, OATH_TIERS } from '../../src/data/difficulty';
import { CHALLENGES, dungeonById } from '../../src/data/dungeons';
import { ALL_GAUNTLETS, GAUNTLETS, gauntletsOn, planBosses, SENDA_GAUNTLETS, SHRINE } from '../../src/data/shrine';
import { PLAYABLE_SPECIES } from '../../src/data/species';
import { parseRoomTrial } from '../../src/net/protocol';
import { createSession } from '../../src/net/session';
import { createFakeScheduler, createMemoryHub } from '../../src/net/transport';
import { EMPTY_RECORDS, recordRun } from '../../src/town/records';
import { EMPTY_SHRINE, gauntletReward, nightmareWon, readShrine, recordTrial, saveTrial, trialBest } from '../../src/town/shrine-records';

const allBeaten = new Set<string>(SHRINE_BOSSES.map((b) => b.boss));
const input = (over: Partial<HallInput> = {}): HallInput => ({ shrine: EMPTY_SHRINE, beaten: allBeaten, nightmare: new Set(), heralds: [], roster: null, shinies: [], tier: 'lunatic', ...over });
const everything = new Set<string>([...allBeaten, ...ALL_GAUNTLETS.map((g) => g.id)]);

describe("the Sendas' last oaths", () => {
  it('there is one per challenge, on Lunatic only', () => {
    expect(SENDA_GAUNTLETS.map((g) => g.line)).toEqual(CHALLENGES.map((d) => d.challenge!.line));
    expect(gauntletsOn('lunatic')).toEqual(ALL_GAUNTLETS);
    for (const d of DIFFICULTIES) expect(gauntletsOn(d)).toEqual(GAUNTLETS);
  });

  it.each(SENDA_GAUNTLETS.map((g) => [g.id, g] as const))('%s is every boss of its chapters in order, the wound once and last', (id, g) => {
    const first = CHALLENGES.find((d) => d.challenge!.line === g.line)!;
    const roads = [first.id, first.roads!.hard, first.roads!.nightmare].map((r) => dungeonById(r));
    const shadows = roads.flatMap((r) => planBosses(r).filter((b) => b.role === 'midboss').map((b) => b.boss));
    const stops = gauntletStops(id);
    expect(stops.map((s) => s.boss)).toEqual([...shadows, `${g.line}-wound`]);
    expect(stops.map((s) => s.boss)).toEqual(g.bosses);
    expect(stops.at(-1)!.dungeon).toBe(first.roads!.nightmare);
    for (const s of stops) expect(dungeonById(s.dungeon).plan[s.floor - 1]!.kind).toBe('room');
  });

  it('only its own line swears it; every other oath is anyone\'s', () => {
    for (const g of SENDA_GAUNTLETS) {
      const mine = oathRoster(trialRequestOf({ kind: 'gauntlet', id: g.id, difficulty: 'lunatic' })!, PLAYABLE_SPECIES);
      expect(mine.length).toBeGreaterThan(0);
      expect(mine.every((s) => lineOf(s) === g.line)).toBe(true);
    }
    expect(oathRoster(trialRequestOf({ kind: 'gauntlet', id: 'oaths', difficulty: 'lunatic' })!, PLAYABLE_SPECIES)).toEqual(PLAYABLE_SPECIES);
  });

  it('is unknown on any other tier, from the wire too', () => {
    for (const d of DIFFICULTIES) expect(trialRequestOf({ kind: 'gauntlet', id: 'senda-abra', difficulty: d })).toBeNull();
    expect(trialRequestOf(parseRoomTrial({ kind: 'gauntlet', id: 'senda-abra', difficulty: 'lunatic' })!)?.stops).toHaveLength(7);
  });
});

describe('Lunatic heals nothing', () => {
  it.each(ALL_GAUNTLETS.map((g) => g.id))('%s carries the HP over as it is', (id) => {
    const s = startTrial(5, { difficulty: 'lunatic' }, gauntletStops(id));
    const open = crossFogWall(s.world);
    const world = { ...open, player: { ...open.player, hp: open.player.maxHp / 2 }, enemies: open.enemies.map((e) => ({ ...e, alive: false, hp: 0 })) };
    const next = progressTrial(s.trial, s.run, world, SHRINE.pauseMs);
    expect(next.entered).toBe(true);
    expect(next.world.player.hp).toBe(Math.round(next.world.player.maxHp / 2));
  });

  it.each(OATH_TIERS)('a captured card on %s', (difficulty) => {
    const s = startTrial(5, { difficulty }, gauntletStops('guardians'));
    const open = crossFogWall(s.world);
    const boss = open.enemies.find((e) => e.boss)!;
    const world = { ...open, player: { ...open.player, hp: 10 }, enemies: [{ ...boss, alive: false, hp: 0 }], capture: { enemyId: boss.id, card: 'sc-aeg-walls' as never, hit: false } };
    const events: GameEvent[] = [];
    const hp = updateCapture(world, events).player.hp;
    expect(events.some((e) => e.type === 'cardCaptured')).toBe(true);
    if (difficulty === 'lunatic') expect(hp).toBe(10);
    else expect(hp).toBeGreaterThan(10);
  });
});

describe('what opens a Lunatic oath', () => {
  it('is locked, named, until the same thing was won on Nightmare', () => {
    for (const tab of ['reflections', 'gauntlets'] as const) {
      for (const card of hallCards(tab, input())) expect([card.id, card.state, card.needsNightmare, card.silhouette]).toEqual([card.id, 'locked', true, false]);
      for (const card of hallCards(tab, input({ nightmare: everything }))) expect([card.id, card.state === 'locked', card.needsNightmare]).toEqual([card.id, false, false]);
    }
    expect(hallCards('gauntlets', input()).map((c) => c.id)).toEqual(ALL_GAUNTLETS.map((g) => g.id));
    // A boss never beaten stays a silhouette.
    // Nobody of the family to bring: sealed, and it says why (the picker would open empty).
    for (const card of hallCards('gauntlets', input({ nightmare: everything, roster: ['mimikyu'] }))) {
      const line = card.species;
      expect([card.id, card.state, card.needsFamily]).toEqual([card.id, line && line !== 'mimikyu' ? 'locked' : 'open', line !== null && line !== 'mimikyu']);
    }
    // Eleven cards named «Último juramento» would read the same: each shows its own Pokémon.
    // The starters' last oaths show the shiny they pay; the lines Mimikyu sells keep theirs at the stall.
    for (const card of hallCards('gauntlets', input({ shinies: ['zorua'] }))) {
      const pays = SHINY_OATHS.some((g) => g.id === card.id);
      expect(card.shiny, card.id).toBe(pays ? (card.species === 'zorua' ? 'owned' : 'open') : null);
    }
    expect(hallCards('gauntlets', input()).map((c) => c.species)).toEqual(ALL_GAUNTLETS.map((g) => g.line ?? null));
    expect(hallCards('reflections', input({ beaten: new Set() })).every((c) => c.silhouette && !c.needsNightmare)).toBe(true);
  });

  it('a Nightmare run opens its bosses, and a Nightmare challenge its Senda', () => {
    const run = (dungeon: string, floor: number, victory: boolean, difficulty: 'hard' | 'nightmare') => recordRun(EMPTY_RECORDS, { dungeon, floor, level: 6, species: 'zorua', victory, difficulty });
    for (const b of SHRINE_BOSSES) {
      expect(nightmareWon(run(b.dungeon, b.floor + 1, true, 'nightmare'), EMPTY_SHRINE).has(b.boss)).toBe(true);
      expect(nightmareWon(run(b.dungeon, b.floor, false, 'nightmare'), EMPTY_SHRINE).has(b.boss)).toBe(false);
      expect(nightmareWon(run(b.dungeon, b.floor + 1, true, 'hard'), EMPTY_SHRINE).has(b.boss)).toBe(false);
    }
    for (const d of CHALLENGES) {
      const id = `senda-${d.challenge!.line}`;
      expect([...nightmareWon(run(d.id, 7, true, 'nightmare'), EMPTY_SHRINE)]).toEqual([id]);
      expect(nightmareWon(run(d.id, 7, true, 'hard'), EMPTY_SHRINE).size).toBe(0);
    }
  });

  it('so does its Nightmare oath, alone or in a room', () => {
    for (const group of [false, true]) {
      const { records } = recordTrial(EMPTY_SHRINE, { kind: 'gauntlet', id: 'guardians', difficulty: 'nightmare', victory: true, ms: 5, noHit: false, captures: 0, group });
      expect([...nightmareWon(EMPTY_RECORDS, records)]).toEqual(['guardians']);
    }
  });
});

describe('Lunatic records', () => {
  it.each(ALL_GAUNTLETS.map((g) => g.id))('%s pays once, more than Nightmare, and is kept, read back and merged', (id) => {
    const store = memoryStore();
    const won = { kind: 'gauntlet' as const, id, difficulty: 'lunatic' as const, victory: true, ms: 90_000, noHit: false, captures: 1 };
    expect(saveTrial(store, won)).toBe(true);
    expect(saveTrial(store, won)).toBe(false);
    expect(gauntletReward(id, 'lunatic')).toBeGreaterThan(gauntletReward(id, 'nightmare'));
    const read = readShrine(store);
    expect(trialBest(read, 'gauntlet', id, 'lunatic')?.clears).toBe(2);
    expect(trialBest(mergeShrine(EMPTY_SHRINE, read), 'gauntlet', id, 'lunatic')?.clears).toBe(2);
  });
});

describe('a room', () => {
  it('plays a Lunatic oath without its tier ever becoming Lunatic', () => {
    const hub = createMemoryHub<string>();
    const scheduler = createFakeScheduler();
    const host = createSession({ transport: hub.connect('h'), scheduler });
    const guest = createSession({ transport: hub.connect('g'), scheduler });
    let started: unknown = null;
    guest.onStart((s) => (started = s));
    host.host(1, 1, 'abra', { lobby: true, difficulty: 'hard' });
    guest.join('zorua', []);
    const trial = { kind: 'gauntlet', id: 'senda-abra', difficulty: 'lunatic' } as const;
    host.setTrial(trial);
    expect(guest.trial()).toEqual(trial);
    host.begin('challenge-abra', 3, trial);
    expect(started).toMatchObject({ difficulty: 'hard', trial });
    expect(guest.difficulty()).toBe('hard');
  });
});
