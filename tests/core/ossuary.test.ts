import { describe, expect, it } from 'vitest';
import { COLD } from '../../src/data/ossuary';
import { chanceAt, dungeonById, DUNGEONS, guardianOf } from '../../src/data/dungeons';
import { behaviourFor } from '../../src/core/tricks';
import { fightOf } from '../../src/core/cards';
import { iceSheets } from '../../src/core/ice';
import { floorKind, progressRun, startRun, type RunProgress } from '../../src/core/run';
import type { WorldState } from '../../src/core/state';
import { vec } from '../../src/core/vec';
import { DIFFICULTIES } from '../../src/data/difficulty';
import { openGate } from './helpers';

const OSSUARY = dungeonById('frozen-ossuary');
const MID = 'ossuary-mightyena';
const GUARDIAN = 'ossuary-froslass';

describe('the Frozen Ossuary plan', () => {
  it('is ten floors: generated 1-4, Mightyena on 5 (a mid-boss with an exit), generated 6-9, Froslass on 10', () => {
    expect(OSSUARY.id).toBe('frozen-ossuary');
    expect(OSSUARY.plan).toHaveLength(10);
    expect(OSSUARY.plan[4]).toEqual({ kind: 'room', room: 'snowdrift', role: 'midboss' });
    expect(OSSUARY.plan[9]).toEqual({ kind: 'room', room: 'ossuary' });
    for (const i of [0, 1, 2, 3, 5, 6, 7, 8]) expect(OSSUARY.plan[i]).toEqual({ kind: 'generated' });
    expect(guardianOf(OSSUARY)).toBe(GUARDIAN);
  });

  it('opens once the Toxic Swamp is cleared, and stands before the endless dungeon in the list', () => {
    expect(OSSUARY.unlockedBy).toBe('toxic-swamp');
    expect(DUNGEONS.map((d) => d.id).indexOf('frozen-ossuary')).toBe(DUNGEONS.length - 2);
  });

  it('draws the ice species, its evolved forms only past the mid-boss, and a gentle first floor', () => {
    const at = (floor: number) => OSSUARY.spawns.pool.filter((e) => e.weights[floor - 1]! > 0).map((e) => e.species);
    for (const s of ['snorunt', 'sneasel', 'cryogonal', 'spiritomb', 'glalie', 'weavile']) expect(at(9)).toContain(s);
    for (let floor = 1; floor <= 4; floor++) for (const s of ['glalie', 'weavile']) expect(at(floor)).not.toContain(s);
    expect(at(1)).not.toContain('spiritomb');
    for (const e of OSSUARY.spawns.pool) expect(e.weights).toHaveLength(9);
  });

  it('never rolls an urgent floor on floor 1 or in an arena, and does on the others', () => {
    for (const floor of [1, 5, 10]) for (let seed = 0; seed < 200; seed++) expect(floorKind(seed, floor, OSSUARY)).toBe('normal');
    const total = OSSUARY.urgent.reduce((sum, u) => sum + chanceAt(u.chance, 4), 0);
    let urgent = 0;
    for (let seed = 0; seed < 1000; seed++) if (floorKind(seed, 4, OSSUARY) !== 'normal') urgent++;
    expect(urgent / 1000).toBeGreaterThan(total - 0.1);
    expect(urgent / 1000).toBeLessThan(total + 0.06);
  });

  it('lays ice and cold on every generated floor, and no other dungeon has either', () => {
    let sheets = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { world } = startRun(seed, {}, 3, 'frozen-ossuary');
      expect(world.arena.cold).toBe(true);
      expect(world.arena.ice).toHaveLength(world.arena.tiles!.cols * world.arena.tiles!.rows);
      sheets += world.arena.ice!.filter((v) => v === 1).length;
    }
    expect(sheets).toBeGreaterThan(0);
    for (const d of DUNGEONS.filter((x) => x.id !== 'frozen-ossuary')) {
      const { world } = startRun(3, {}, 1, d.id);
      expect(world.arena.cold, d.id).toBeUndefined();
      expect(world.arena.ice, d.id).toBeUndefined();
    }
    expect(iceSheets).toBeTypeOf('function');
    expect(COLD.graceMs).toBeGreaterThan(0);
  });

  it('plays through: stairs, the way on once Mightyena falls, stairs, then victory on Froslass', () => {
    let progress: RunProgress = { ...startRun(5, {}, 1, 'frozen-ossuary'), entered: false, outcome: null };
    const toStairs = (w: WorldState): WorldState => ({ ...openGate(w), player: { ...w.player, pos: vec(w.arena.stairs!.x + 16, w.arena.stairs!.y + 16) } });
    const clear = (w: WorldState): WorldState => ({ ...w, enemies: w.enemies.map((e) => ({ ...e, alive: false, hp: 0 })) });
    for (let floor = 2; floor <= 5; floor++) progress = progressRun(progress.run, toStairs(progress.world));
    expect(progress.run.floor).toBe(5);
    expect(progress.world.enemies.map((e) => e.species)).toEqual([MID]);
    const cleared = clear(progress.world);
    progress = progressRun(progress.run, { ...cleared, player: { ...cleared.player, pos: vec(400, 20) } });
    expect(progress.run.floor).toBe(6);
    for (let floor = 7; floor <= 10; floor++) progress = progressRun(progress.run, toStairs(progress.world));
    expect(progress.world.enemies.map((e) => e.species)).toEqual([GUARDIAN]);
    expect(progressRun(progress.run, clear(progress.world)).outcome).toBe('victory');
  });
});

describe('its two bosses fight with cards', () => {
  it.each([MID, GUARDIAN] as const)('%s: on every tier, a survival card from Hard and a last word on Nightmare', (species) => {
    const counts = DIFFICULTIES.map((d) => {
      const fight = fightOf(behaviourFor(species, d))!;
      expect(fight.cards.reduce((sum, c) => sum + c.hpShare, 0), d).toBeCloseTo(1, 5);
      const late = d === 'hard' || d === 'nightmare';
      expect(fight.cards.some((c) => c.survival), d).toBe(late);
      expect(fight.cards.at(-1)!.lastSpell === true, d).toBe(d === 'nightmare');
      return fight.cards.length;
    });
    for (let i = 1; i < counts.length; i++) expect(counts[i]).toBeGreaterThan(counts[i - 1]!);
  });

  it('the guardian awakens once, on every tier', () => {
    for (const d of DIFFICULTIES) expect(fightOf(behaviourFor(GUARDIAN, d))!.cards.filter((c) => c.phase2), d).toHaveLength(1);
  });
});
