import { describe, expect, it } from 'vitest';
import type { HeldBoon } from '../../src/core/boons';
import type { GameEvent, HitClaim, PlayerInput } from '../../src/core/state';
import { hitPlayer } from '../../src/core/step';
import { playerSnapshot } from '../../src/core/sync';
import { vec, type Vec2 } from '../../src/core/vec';
import { createWorld, spawnEnemy } from '../../src/core/world';
import { TUNING } from '../../src/data/tuning';
import type { MoveId } from '../../src/data/moves';
import type { SlotKind } from '../../src/data/slots';
import type { BoonId } from '../../src/data/boons';
import { IDLE } from '../core/helpers';
import { coopLoop, ticksOf, type CoopLoop } from './coop-loop';

/**
 * Altar boons (odd/tasks/altar-boons.md S6) when the GUEST holds them: the
 * zones, shards, chained jumps, bursts and rings are its own hits, claimed and
 * applied by the host once; the boons themselves never travel.
 */
const GUEST_AT = vec(400, 300);

function duel(loadout: (MoveId | null)[], boons: HeldBoon[], dummies: readonly Vec2[], hp: readonly number[] = []): CoopLoop {
  const loop = coopLoop((guestId) => {
    let host = createWorld({ seed: 1, arena: { width: 800, height: 600 }, playerPos: vec(40, 560), localId: 'p1' });
    for (const at of dummies) host = spawnEnemy(host, 'gastly', at, { dormant: true });
    host = { ...host, enemies: host.enemies.map((e, i) => ({ ...e, hp: hp[i] ?? 9999, maxHp: 9999 })) };
    const guest = createWorld({ seed: 1, arena: { width: 800, height: 600 }, playerPos: GUEST_AT, localId: guestId, role: 'guest' });
    return { host, guest: { ...guest, player: { ...guest.player, loadout, slotsHeld: loadout.map(() => false), disguiseBroken: true, boons } } };
  });
  for (let i = 0; i < ticksOf(500); i++) loop.tick(IDLE, IDLE);
  expect(loop.guestWorld.enemies).toHaveLength(dummies.length);
  return loop;
}

const press = (slot: number, aim: Vec2): PlayerInput => ({ ...IDLE, aim, slots: [0, 1, 2, 3].map((i) => i === slot), slotMouse: [0, 1, 2, 3].map((i) => i === slot) });

function guestUses(loop: CoopLoop, slot: number, aim: Vec2, ms = 3000): void {
  loop.tick(IDLE, press(slot, aim));
  for (let i = 0; i < ticksOf(ms); i++) loop.tick(IDLE, { ...IDLE, aim });
}

const held = (id: BoonId, slot?: SlotKind): HeldBoon => ({ id, floor: 1, ...(slot ? { slot } : {}) });
const claimsOf = (loop: CoopLoop): HitClaim[] => loop.guestEvents.flatMap((e: GameEvent) => (e.type === 'hitClaim' ? [e.claim] : []));
const lost = (loop: CoopLoop, i: number, full = 9999): number => full - loop.hostWorld.enemies[i]!.hp;
const claimed = (loop: CoopLoop, id: string): number => claimsOf(loop).filter((c) => c.enemyId === id).reduce((s, c) => s + c.damage, 0);

/** Every claim has its own id, and the host took from each dummy exactly what was claimed on it. */
function once(loop: CoopLoop, indices: readonly number[]): void {
  expect(new Set(claimsOf(loop).map((c) => c.id)).size).toBe(claimsOf(loop).length);
  for (const i of indices) expect(lost(loop, i)).toBe(claimed(loop, `e${i + 1}`));
}

describe('co-op boons (guest)', () => {
  const NEAR = vec(424, 300);

  it('echo and chain-spark reach the host once each', () => {
    const loop = duel(['shadow-claw', 'play-rough', null, null], [held('chain-spark', 'fast'), held('echo', 'heavy')], [NEAR, vec(424, 370)]);
    guestUses(loop, 0, NEAR, 800);
    expect(lost(loop, 1)).toBeGreaterThan(0);
    guestUses(loop, 1, NEAR);
    expect(claimsOf(loop).filter((c) => c.minor).length).toBeGreaterThanOrEqual(2);
    once(loop, [0, 1]);
  });

  it('seeker and shards: the shards are claims too', () => {
    const loop = duel([null, 'shadow-ball', null, null], [held('shards', 'heavy'), held('seeker', 'heavy')], [vec(470, 300), vec(524, 325)]);
    guestUses(loop, 1, vec(470, 300));
    expect(lost(loop, 1)).toBeGreaterThan(0);
    once(loop, [0, 1]);
  });

  it('seal and sap are kept by the host: one burst, one weakening', () => {
    const loop = duel(['shadow-claw', 'play-rough', null, null], [held('sap', 'fast'), held('seal', 'heavy')], [NEAR]);
    guestUses(loop, 0, NEAR, 500);
    expect(loop.hostWorld.enemies[0]!.weakened?.factor).toBe(0.75);
    guestUses(loop, 1, NEAR, 2000);
    expect(loop.hostEvents.filter((e) => e.type === 'enemyHit' && e.burst)).toHaveLength(1);
  });

  it('phantom-riposte: the shot of a guest dodge reaches the host once', () => {
    const loop = duel(['shadow-claw', null, null, null], [held('phantom-riposte')], [vec(500, 300)]);
    loop.tick(IDLE, { ...IDLE, move: vec(0, -1), roll: true, aim: GUEST_AT });
    for (let i = 0; i < ticksOf(TUNING.roll.iframesStartMs + 20); i++) loop.tick(IDLE, IDLE);
    loop.guestWorld = hitPlayer(loop.guestWorld, { damage: 5 });
    expect(loop.guestWorld.projectiles).toHaveLength(1);
    for (let i = 0; i < ticksOf(2500); i++) loop.tick(IDLE, IDLE);
    expect(claimsOf(loop)).toHaveLength(1);
    expect(lost(loop, 0)).toBeGreaterThan(0);
    once(loop, [0]);
  });

  it('keen-counter: the jump of a guest counterstep reaches the host once', () => {
    const loop = duel(['shadow-claw', null, null, null], [held('keen-counter')], [NEAR, vec(424, 325)]);
    loop.guestWorld = { ...loop.guestWorld, counterDue: ['e1'] };
    for (let i = 0; i < ticksOf(1000); i++) loop.tick(IDLE, IDLE);
    expect(lost(loop, 1)).toBeGreaterThan(0);
    expect(claimsOf(loop).filter((c) => c.enemyId === 'e2')).toHaveLength(1);
    once(loop, [0, 1]);
  });

  it('detonation: the guest burst reaches the host once', () => {
    const loop = duel(['shadow-claw', null, null, null], [held('detonation')], [NEAR, vec(445, 320)], [1]);
    guestUses(loop, 0, vec(424, 280), 900);
    expect(loop.hostWorld.enemies[0]!.alive).toBe(false);
    once(loop, [1]);
    expect(claimsOf(loop).filter((c) => c.enemyId === 'e2' && c.minor)).toHaveLength(1);
  });

  it('ember-trail: the burning patches are claims too', () => {
    const loop = duel(['shadow-claw', null, null, null], [held('ember-trail')], [vec(400, 268)]);
    loop.tick(IDLE, { ...IDLE, move: vec(0, -1), roll: true, aim: GUEST_AT });
    for (let i = 0; i < ticksOf(2000); i++) loop.tick(IDLE, IDLE);
    expect(claimsOf(loop).length).toBeGreaterThan(0);
    expect(lost(loop, 0)).toBeGreaterThanOrEqual(claimed(loop, 'e1'));
  });

  it('nothing of the boons travels: the player report is the one without them', () => {
    const loop = duel(['shadow-claw', null, null, null], [held('detonation')], [vec(700, 500)]);
    const { boons: _b, ...player } = loop.guestWorld.player;
    expect(playerSnapshot(loop.guestWorld)).toEqual(playerSnapshot({ ...loop.guestWorld, player }));
    expect(loop.hostWorld.remotes[0]!.player.boons).toBeUndefined();
  });
});
