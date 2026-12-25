import { describe, expect, it } from 'vitest';
import { playerMove, rankedMove } from '../../src/core/rank-effects';
import { eligibleBoons, boonOffer } from '../../src/core/altar';
import type { HeldBoon } from '../../src/core/boons';
import type { GameEvent, PlayerState, WorldState } from '../../src/core/state';
import { hitPlayer, step } from '../../src/core/step';
import { FIXED_DT_MS } from '../../src/core/timestep';
import { vec, type Vec2 } from '../../src/core/vec';
import { createWorld, spawnEnemy } from '../../src/core/world';
import { BOON_IDS, BOON_OFFER_SIZE, BOONS, BOONS_PER_SLOT, type BoonId } from '../../src/data/boons';
import { MOVES, type MoveDef, type MoveId } from '../../src/data/moves';
import { PLAYER_SLOT_LAYOUT, type SlotKind } from '../../src/data/slots';
import { PLAYABLE_SPECIES, SPECIES, type SpeciesId } from '../../src/data/species';
import { TUNING } from '../../src/data/tuning';
import { IDLE, ticksFor } from './helpers';

const AT = vec(400, 300);

interface Build {
  species?: SpeciesId;
  loadout?: (MoveId | null)[];
  boons?: HeldBoon[];
  ranks?: Partial<Record<MoveId, number>>;
  seed?: number;
}

/** A solo world with tough dormant dummies at `dummies` (they never fall unless `hp` is given). */
function duel(build: Build, dummies: readonly Vec2[], dummy: SpeciesId = 'gastly'): WorldState {
  let w = createWorld({ seed: build.seed ?? 1, arena: { width: 800, height: 600 }, playerPos: AT, species: build.species ?? 'mimikyu', ...(build.ranks ? { moveRanks: build.ranks } : {}) });
  for (const at of dummies) w = spawnEnemy(w, dummy, at, { dormant: true });
  const loadout = build.loadout ?? [...w.player.loadout];
  return {
    ...w,
    enemies: w.enemies.map((e) => ({ ...e, hp: 9999, maxHp: 9999 })),
    player: { ...w.player, loadout, slotsHeld: loadout.map(() => false), disguiseBroken: true, illusionBroken: true, ...(build.boons ? { boons: build.boons } : {}) },
  };
}

interface Played {
  world: WorldState;
  events: GameEvent[];
}

const press = (slot: number, aim: Vec2) => ({ ...IDLE, aim, slots: [0, 1, 2, 3].map((i) => i === slot), slotMouse: [0, 1, 2, 3].map((i) => i === slot) });

function idle(from: Played, ms: number, aim: Vec2 = AT): Played {
  let { world } = from;
  const events = [...from.events];
  for (let i = 0; i < ticksFor(ms); i++) {
    world = step(world, { ...IDLE, aim }, FIXED_DT_MS);
    events.push(...world.events);
  }
  return { world, events };
}

function use(world: WorldState, slot: number, aim: Vec2, ms = 2500): Played {
  const first = step(world, press(slot, aim), FIXED_DT_MS);
  return idle({ world: first, events: [...first.events] }, ms, aim);
}

type Hit = Extract<GameEvent, { type: 'enemyHit' }>;
const hits = (p: Played, id = 'e1'): Hit[] => p.events.filter((e): e is Hit => e.type === 'enemyHit' && e.enemyId === id);
const lost = (p: Played, i: number): number => 9999 - p.world.enemies[i]!.hp;

const slotOf = (kind: SlotKind): number => PLAYER_SLOT_LAYOUT.indexOf(kind);
const held = (id: BoonId, slot?: SlotKind): HeldBoon => ({ id, floor: 1, ...(slot ? { slot } : {}) });

describe('the catalogue', () => {
  it('lists thirteen boons, each a slot boon or a mechanic one', () => {
    expect([...BOON_IDS].sort()).toEqual(['aftershock', 'chain-spark', 'detonation', 'echo', 'ember-trail', 'embers', 'flurry', 'keen-counter', 'phantom-riposte', 'sap', 'seal', 'seeker', 'shards']);
    for (const id of BOON_IDS) {
      const def = BOONS[id];
      expect(def.id).toBe(id);
      expect('slots' in def ? def.slots.length > 0 : def.mechanic.length > 0).toBe(true);
    }
  });
});

describe('folding boons into a move', () => {
  it('no boons: the very same object as the ranked move, for every move and rank', () => {
    for (const id of Object.keys(MOVES) as MoveId[])
      for (const rank of [0, 1, 2]) {
        const player = { moveRanks: { [id]: rank } } as Pick<PlayerState, 'moveRanks' | 'boons'>;
        expect(playerMove(player, id)).toBe(rankedMove(id, rank));
        expect(playerMove({ ...player, boons: [] }, id)).toBe(rankedMove(id, rank));
      }
  });

  it('every species x slot x boon x rank: offered boons change the move, others leave it untouched, and nothing of the rank is overwritten', () => {
    const FIELDS = ['dot', 'dotChance', 'mark', 'split', 'weaken', 'zone', 'chain'] as const;
    for (const species of PLAYABLE_SPECIES)
      for (const [slot, kind] of PLAYER_SLOT_LAYOUT.entries())
        for (const move of SPECIES[species].movepool.filter((m) => MOVES[m].slot === kind))
          for (const rank of [0, 1, 2]) {
            const loadout: (MoveId | null)[] = [null, null, null, null];
            loadout[slot] = move;
            const player = { loadout, moveRanks: { [move]: rank } } as unknown as PlayerState;
            const ranked = rankedMove(move, rank);
            const offered = new Set(eligibleBoons(player).filter((c) => c.slot !== undefined).map((c) => c.id));
            for (const id of BOON_IDS) {
              const def = BOONS[id];
              if (!('slots' in def)) continue;
              const booned: MoveDef = playerMove({ ...player, boons: [held(id, kind)] }, move);
              const label = `${species} ${move} +${rank} ${id}`;
              if (!offered.has(id)) {
                expect(booned, label).toBe(ranked);
                continue;
              }
              expect(booned, label).not.toEqual(ranked);
              for (const field of FIELDS) if (ranked[field] !== undefined) expect(booned[field], `${label} ${field}`).toEqual(ranked[field]);
              if (ranked.hitbox.kind === 'projectile' && ranked.hitbox.homing) expect(booned.hitbox, label).toEqual(ranked.hitbox);
            }
          }
  });

  it('a boon acts only on the move of its slot', () => {
    const player = { boons: [held('echo', 'heavy')] } as unknown as PlayerState;
    expect(playerMove(player, 'play-rough').zone).toBeDefined();
    expect(playerMove(player, 'shadow-claw')).toBe(MOVES['shadow-claw']);
    expect(playerMove(player, 'dazzling-gleam')).toBe(MOVES['dazzling-gleam']);
  });

  it('no homing on a melee move, no dot on a move that already burns, no zone over a ranked zone', () => {
    const offered = (loadout: (MoveId | null)[], ranks = {}) => eligibleBoons({ loadout, moveRanks: ranks } as unknown as PlayerState).map((c) => c.id);
    expect(offered(['shadow-claw', null, null, null])).not.toContain('seeker');
    expect(offered(['shadow-claw', null, null, null])).not.toContain('shards');
    expect(MOVES['fire-fang'].dot).toBeDefined();
    expect(offered(['fire-fang', null, null, null])).not.toContain('embers');
    expect(offered(['ember', null, null, null])).toContain('seeker');
    // Inferno ++ or not: whatever its ranks leave in `zone`, echo is offered only without one.
    for (const move of Object.keys(MOVES) as MoveId[]) {
      if (MOVES[move].slot !== 'heavy') continue;
      for (const rank of [0, 1, 2]) if (rankedMove(move, rank).zone) expect(offered([null, move, null, null], { [move]: rank })).not.toContain('echo');
    }
  });
});

describe('eligibility, caps and the offer', () => {
  it('every boon can be offered to some loadout, and no card to a species that could not use it', () => {
    const reachable = new Set<BoonId>();
    for (const species of PLAYABLE_SPECIES) {
      const player = createWorld({ seed: 1, arena: { width: 800, height: 600 }, playerPos: AT, species }).player;
      for (const move of SPECIES[species].movepool) {
        const loadout = player.loadout.map((m, i) => (PLAYER_SLOT_LAYOUT[i] === MOVES[move].slot ? move : m));
        for (const card of eligibleBoons({ ...player, loadout })) {
          reachable.add(card.id);
          if (card.slot === undefined) expect('mechanic' in BOONS[card.id]).toBe(true);
          else expect(loadout[slotOf(card.slot)]).toBeTruthy();
        }
      }
    }
    expect([...reachable].sort()).toEqual([...BOON_IDS].sort());
  });

  it('never the same boon twice, at most two per slot', () => {
    const player = createWorld({ seed: 1, arena: { width: 800, height: 600 }, playerPos: AT, species: 'mimikyu' }).player;
    for (let seed = 1; seed <= 30; seed++) {
      let current: PlayerState = player;
      for (let floor = 1; floor <= 20; floor++) {
        const offer = boonOffer(seed, floor, 'p1', current);
        if (offer.length === 0) break;
        const card = offer[0]!;
        current = { ...current, boons: [...(current.boons ?? []), { ...card, floor }] };
      }
      const boons = current.boons!;
      expect(new Set(boons.map((b) => b.id)).size).toBe(boons.length);
      for (const kind of PLAYER_SLOT_LAYOUT) expect(boons.filter((b) => b.slot === kind).length).toBeLessThanOrEqual(BOONS_PER_SLOT);
      expect(eligibleBoons(current)).toEqual([]);
    }
  });

  it('offers three different cards, deterministic by run seed, floor and player', () => {
    const player = createWorld({ seed: 1, arena: { width: 800, height: 600 }, playerPos: AT }).player;
    const offer = boonOffer(5, 2, 'p1', player);
    expect(offer).toHaveLength(BOON_OFFER_SIZE);
    expect(new Set(offer.map((c) => c.id)).size).toBe(BOON_OFFER_SIZE);
    expect(boonOffer(5, 2, 'p1', player)).toEqual(offer);
    const variants = (make: (i: number) => unknown) => new Set(Array.from({ length: 20 }, (_, i) => JSON.stringify(make(i)))).size;
    expect(variants((i) => boonOffer(i, 2, 'p1', player))).toBeGreaterThan(5);
    expect(variants((i) => boonOffer(5, i, 'p1', player))).toBeGreaterThan(5);
    expect(variants((i) => boonOffer(5, 2, `p${i}`, player))).toBeGreaterThan(5);
  });
});

describe('slot boons in combat', () => {
  const NEAR = vec(424, 300);

  it('embers: about a quarter of the fast hits burn', () => {
    let burned = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const p = use(duel({ seed: seed * 7919, loadout: ['shadow-claw', null, null, null], boons: [held('embers', 'fast')] }, [NEAR]), 0, NEAR, 400);
      if (p.world.enemies[0]!.dot) burned++;
    }
    expect(burned / 200).toBeGreaterThan(0.15);
    expect(burned / 200).toBeLessThan(0.35);
  });

  it('echo: a lingering zone where the heavy hit lands', () => {
    const run = (boons: HeldBoon[]) => use(duel({ loadout: [null, 'play-rough', null, null], boons }, [NEAR]), 1, NEAR);
    const plain = run([]);
    const p = run([held('echo', 'heavy')]);
    expect(hits(plain)).toHaveLength(1);
    expect(hits(p).filter((h) => h.minor)).toHaveLength(1);
    expect(lost(p, 0)).toBeGreaterThan(lost(plain, 0));
    // It lingers: an enemy that walks back into it is hit again.
    const early = use(duel({ loadout: [null, 'play-rough', null, null], boons: [held('echo', 'heavy')] }, [NEAR]), 1, NEAR, 500);
    const back = { ...early.world, enemies: early.world.enemies.map((e) => ({ ...e, pos: NEAR, knockback: vec(0, 0) })) };
    expect(hits(idle({ world: back, events: [] }, 700))).not.toHaveLength(0);
  });

  it('chain-spark: the fast hit jumps to another enemy for 40 %', () => {
    const run = (boons: HeldBoon[]) => use(duel({ loadout: ['shadow-claw', null, null, null], boons }, [NEAR, vec(424, 370)]), 0, NEAR, 600);
    expect(lost(run([]), 1)).toBe(0);
    const p = run([held('chain-spark', 'fast')]);
    expect(lost(p, 1)).toBeGreaterThan(0);
    expect(lost(p, 1) / lost(p, 0)).toBeCloseTo(0.4, 1);
  });

  it('seal: a mark that bursts for 50 % after 1.2 s', () => {
    const p = use(duel({ loadout: [null, 'play-rough', null, null], boons: [held('seal', 'heavy')] }, [NEAR]), 1, NEAR, 600);
    expect(p.world.enemies[0]!.mark).toBeDefined();
    const after = idle(p, 1500);
    const bursts = hits(after).filter((h) => h.burst);
    expect(bursts).toHaveLength(1);
    expect(bursts[0]!.damage).toBe(Math.round(hits(after)[0]!.damage * 0.5));
  });

  it('shards: the shot splits past its target and reaches the dummy behind', () => {
    const run = (boons: HeldBoon[]) => use(duel({ loadout: [null, 'shadow-ball', null, null], boons }, [vec(470, 300), vec(524, 325)]), 1, vec(470, 300));
    expect(lost(run([]), 1)).toBe(0);
    expect(lost(run([held('shards', 'heavy')]), 1)).toBeGreaterThan(0);
  });

  it('seeker: a shot aimed wide bends into its target', () => {
    const run = (boons: HeldBoon[]) => use(duel({ loadout: [null, 'shadow-ball', null, null], boons }, [vec(520, 330)]), 1, vec(520, 260), 3000);
    expect(lost(run([]), 0)).toBe(0);
    expect(lost(run([held('seeker', 'heavy')]), 0)).toBeGreaterThan(0);
  });

  it('aftershock: a ring around the player after the area move', () => {
    const run = (boons: HeldBoon[]) => use(duel({ loadout: [null, null, null, 'dazzling-gleam'], boons }, [NEAR]), 3, NEAR);
    const plain = run([]);
    const p = run([held('aftershock', 'area')]);
    expect(hits(p)).toHaveLength(hits(plain).length + 1);
    expect(hits(p).at(-1)!.minor).toBe(true);
    // Behind the player, the ring reaches too.
    expect(lost(use(duel({ loadout: [null, null, null, 'dazzling-gleam'], boons: [held('aftershock', 'area')] }, [vec(370, 300)]), 3, vec(700, 300)), 0)).toBeGreaterThan(0);
  });

  it('flurry: a multi-hit move hits once more', () => {
    const run = (boons: HeldBoon[]) => use(duel({ species: 'zorua', loadout: ['fury-swipes', null, null, null], boons }, [NEAR], 'cubone'), 0, NEAR, 1200);
    expect(hits(run([held('flurry', 'fast')]))).toHaveLength(hits(run([])).length + 1);
  });

  it('sap: the target deals 25 % less for 3 s', () => {
    const p = use(duel({ loadout: ['shadow-claw', null, null, null], boons: [held('sap', 'fast')] }, [NEAR]), 0, NEAR, 500);
    expect(p.world.enemies[0]!.weakened?.factor).toBe(0.75);
    expect(p.world.enemies[0]!.weakened!.ms).toBeGreaterThan(2000);
    expect(idle(p, 3200).world.enemies[0]!.weakened).toBeUndefined();
  });
});

describe('mechanic boons', () => {
  const ROLL_AT = TUNING.roll.iframesStartMs;

  /** Rolls and takes a hit just as the i-frames start (a perfect dodge). */
  function perfectDodge(world: WorldState, times = 1): Played {
    let w = step(world, { ...IDLE, move: vec(0, -1), roll: true, aim: AT }, FIXED_DT_MS);
    for (let i = 0; i < ticksFor(ROLL_AT + 20); i++) w = step(w, { ...IDLE, aim: AT }, FIXED_DT_MS);
    const events: GameEvent[] = [];
    for (let i = 0; i < times; i++) {
      w = hitPlayer({ ...w, events: [] }, { damage: 5 });
      events.push(...w.events);
    }
    return { world: w, events };
  }

  it('phantom-riposte: a perfect dodge fires one homing shot of your type, once per roll', () => {
    const at = vec(500, 300);
    expect(perfectDodge(duel({}, [at])).world.projectiles).toHaveLength(0);
    const dodged = perfectDodge(duel({ boons: [held('phantom-riposte')] }, [at]), 3);
    expect(dodged.events.filter((e) => e.type === 'perfectDodge')).toHaveLength(3);
    expect(dodged.world.projectiles).toHaveLength(1);
    expect(dodged.world.projectiles[0]!.type).toBe('ghost');
    const after = idle(dodged, 2000);
    expect(lost(after, 0)).toBeGreaterThan(0);
    // Its own hit keeps the perfect dodge's reward for the player's move.
    expect(after.world.player.nextHitBuff).not.toBeNull();
    // The next roll fires again.
    const again = perfectDodge(idle(after, 1000).world);
    expect(again.world.projectiles.filter((p) => p.owner === 'player')).toHaveLength(1);
  });

  it('ember-trail: a roll leaves a short burning trail', () => {
    const run = (boons: HeldBoon[]) => {
      const first = step(duel({ boons }, [vec(400, 268)]), { ...IDLE, move: vec(0, -1), roll: true, aim: AT }, FIXED_DT_MS);
      return idle({ world: first, events: [...first.events] }, 2000);
    };
    expect(lost(run([]), 0)).toBe(0);
    const p = run([held('ember-trail')]);
    expect(lost(p, 0)).toBeGreaterThan(0);
    expect(hits(p).some((h) => h.dot === 'burn')).toBe(true);
    expect(p.world.projectiles).toHaveLength(0);
  });

  const DOOMED = vec(424, 300);
  const BESIDE = vec(424, 325);
  const BEYOND = vec(424, 396);

  function doomed(world: WorldState, ...ids: string[]): WorldState {
    return { ...world, enemies: world.enemies.map((e) => (ids.includes(e.id) ? { ...e, hp: 1 } : e)) };
  }

  it('detonation: a defeated enemy bursts in a small ring, and the burst kills do not burst', () => {
    const run = (boons: HeldBoon[]) => use(doomed(duel({ loadout: ['shadow-sneak', null, null, null], boons }, [DOOMED, vec(424, 328), vec(424, 356)]), 'e1', 'e2'), 0, vec(500, 300), 900);
    const plain = run([]);
    expect(lost(plain, 2)).toBe(0);
    const p = run([held('detonation')]);
    expect(p.world.enemies[1]!.alive).toBe(false);
    // e3 is in reach of e2's place but not of e1's: only a chain reaction would touch it.
    expect(lost(p, 2)).toBe(0);
  });

  it('detonation: a kill by a move bursts on the enemy beside it', () => {
    const run = (boons: HeldBoon[]) => use(doomed(duel({ loadout: ['shadow-claw', null, null, null], boons }, [DOOMED, vec(445, 320)]), 'e1'), 0, vec(424, 280), 900);
    const swung = hits(run([]), 'e2').length;
    expect(hits(run([held('detonation')]), 'e2').length).toBe(swung + 1);
  });

  it('keen-counter: the counter also chains', () => {
    const run = (boons: HeldBoon[]) => {
      const w = step({ ...duel({ boons }, [DOOMED, BESIDE]), counterDue: ['e1'] }, { ...IDLE }, FIXED_DT_MS);
      return { world: w, events: [...w.events] };
    };
    expect(lost(run([]), 1)).toBe(0);
    const p = run([held('keen-counter')]);
    expect(lost(p, 1)).toBeGreaterThan(0);
    expect(lost(p, 1)).toBeLessThan(lost(p, 0));
  });

  it('a boon hit triggers no other boon: a chain-spark or keen-counter kill does not detonate', () => {
    const chained = use(doomed(duel({ loadout: ['shadow-claw', null, null, null], boons: [held('chain-spark', 'fast'), held('detonation')] }, [vec(424, 300), vec(424, 370), vec(424, 396)]), 'e2'), 0, vec(424, 300), 900);
    expect(chained.world.enemies[1]!.alive).toBe(false);
    expect(lost(chained, 2)).toBe(0);
    const w = doomed({ ...duel({ boons: [held('keen-counter'), held('detonation')] }, [DOOMED, vec(424, 370), BEYOND]), counterDue: ['e1'] }, 'e2');
    const countered = idle({ world: w, events: [] }, 300);
    expect(countered.world.enemies[1]!.alive).toBe(false);
    expect(lost(countered, 2)).toBe(0);
  });
});
