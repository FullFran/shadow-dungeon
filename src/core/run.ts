import { isHeraldFloor } from '../data/endless';
import { echoShare, echoStageAt, fightOf, type EchoStage } from './cards';
import { ECHO_CARDS } from '../data/cards';
import { behaviourFor } from './tricks';
import { heraldSeed, withHerald } from './herald/floor';
import { FLOOR_SHAPES, RUN, type FloorKind, type FloorPlan } from '../data/dungeon';
import { chanceAt, CRYPT, dungeonById, floorsOf, musicFor, planAt, roadFor, type DungeonDef, type DungeonId } from '../data/dungeons';
import type { MusicContext } from '../data/music';
import { ROOMS, type RoomRect } from '../data/rooms';
import { addTime, depthScale, descendBonusMs, tickClock } from './endless';
import { drawStrata, eliteRuleAt, simaBandAt, withStrata } from './sima';
import { chooseSimaEvent, descendPact, eventBonusMs, placeSimaEvent, rewardOffer } from './sima-events';
import { insideRect } from './geometry';
import type { ItemId } from '../data/items';
import { placeBerries } from './berries';
import { shallowWater } from './water';
import { iceSheets } from './ice';
import { placePools } from './toxic';
import type { Floor } from './dungeon';
import { gateShut, placeGate } from './gates';
import type { SimaEventKind } from '../data/sima';
import type { Difficulty } from '../data/difficulty';
import { tierHealing, worldDifficulty } from './difficulty';
import { expectedLevel } from './fairness';
import { floorEventPool, floorEventRules, floorGate, generatedFloor, holdsWaveRoom, riftRoll } from './floor-spawns';
import { giftOn, riftElites, riftRules, riftsAt, votedRift, type RunRift } from './sima-rifts';
import { RIFT_OFFSET, type RiftId } from '../data/sima-rifts';
import { addItem, playerStats } from './items';
import { loadFloor, onStairs } from './floor';
import { wispCache } from './wisp';
import { partyDefeated, partyField, partySizeOf, presentPartySize } from './party';
import { deriveSeed, nextRandom } from './rng';
import { loadRoom, roomCleared } from './rooms';
import { atFogWall, closeFogWall, crossFogWall, FOG_ANTE } from './fog-wall';
import { isStrayFloor, runPlanAt } from './sima-story';
import { SIMA_STORY, simaStoryBossOf } from '../data/sima-story';
import type { WorldState } from './state';
import { vec, type Vec2 } from './vec';
import { createWorld, type WorldOptions } from './world';

/**
 * A run (docs/gdd.md §3): the floors of its dungeon's plan in order, generated ones
 * from seeds derived from the run seed, so a run seed replays the same
 * dungeon. HP carries over between floors with a small heal on each new one;
 * Disguise resets per floor. Generated floors may be urgent (a collapse),
 * chosen by depth weights from the run seed too.
 */
export interface RunState {
  seed: number;
  /** The dungeon being run (data/dungeons.ts); every peer of a shared run plays the host's. */
  dungeon: DungeonId;
  /** Current floor, 1-based. */
  floor: number;
  /** Kind of the current floor (fixed rooms are always normal). */
  kind: FloorKind;
  /** Set on entering the floor right after a collapse floor: how long the escape took, for its title card. */
  escape: { floor: number; ms: number } | null;
  /**
   * Held items on offer to the local player, until it picks one (`chooseItem`):
   * after a boss falls (`bossPickDue`), from a vault's chest or a cleared wave
   * room (core/sima-events.ts `rewardsItems`). Nothing is offered on entering a
   * floor; in a shared run an unpicked offer is not carried down the stairs: the
   * player keeps its first card (`goDown`).
   */
  offer: readonly ItemId[] | null;
  /** Endless dungeon only: the run clock, ms left (the host's in a shared run). Absent elsewhere. */
  clockMs?: number;
  /** Endless dungeon only: this floor's echo already paid its time bonus. */
  echoPaid?: boolean;
  /** Sima: this floor's event already paid its time (the crystal, a cleared wave room). */
  eventPaid?: boolean;
  /** Endless: breathing room left on this floor before the clock runs again (ms). */
  graceMs?: number;
  /** Sima: the rift taken at the last boss (core/sima-rifts.ts); absent before the first. */
  rift?: RunRift;
}

/** `eclipse`: the endless dungeon's clock ran out (a score end, not a defeat). */
export type RunOutcome = 'defeat' | 'victory' | 'eclipse';

export interface RunProgress {
  run: RunState;
  world: WorldState;
  /** True when this call moved to a new floor. */
  entered: boolean;
  outcome: RunOutcome | null;
  /** Time this call added to the run clock (an echo felled, a floor entered), for the HUD; 0 or absent otherwise. */
  bonusMs?: number;
  /** True when this call took the party through a boss room's fog (core/fog-wall.ts). */
  crossed?: boolean;
}

/** Seed of one generated floor of a run. */
export const floorSeed = (runSeed: number, floor: number): number => deriveSeed(runSeed, floor);

export function dungeonOf(run: Pick<RunState, 'dungeon'> & Partial<Pick<RunState, 'seed'>>): DungeonDef {
  const def = dungeonById(run.dungeon);
  // The Sima of this run: its strata hold the biomes its seed drew (core/sima.ts `drawStrata`).
  if (!def.endless?.bands || run.seed === undefined) return def;
  if (lastSima?.def !== def || lastSima.seed !== run.seed) lastSima = { def, seed: run.seed, own: withStrata(def, drawStrata(run.seed)) };
  return lastSima.own;
}

/** The last run's Sima, kept so every frame reads the same object (the answer depends on the seed only). */
let lastSima: { def: DungeonDef; seed: number; own: DungeonDef } | undefined;

/** The plan of the run's floor; with the run seed, the Sima's Senda bosses too (core/sima-story.ts: a wound on its echo floors, a lost shadow on a stray floor). */
export const floorPlanOf = (run: Pick<RunState, 'floor' | 'dungeon'> & Partial<Pick<RunState, 'seed'>>): FloorPlan => runPlanAt(dungeonOf(run), run.floor, run.seed)!;

/** The Sima's lost shadow («Sombra extraviada») of this floor, if it is a stray floor (docs/sima-redesign.md §4). */
export function strayHere(run: Pick<RunState, 'floor' | 'dungeon'> & Partial<Pick<RunState, 'seed'>>): boolean {
  const endless = dungeonOf(run).endless;
  return endless !== undefined && run.seed !== undefined && isStrayFloor(endless, run.seed, run.floor);
}

/** Number of floors of the run's dungeon (the last is its guardian); infinite for the endless dungeon. */
export const floorCount = (run: Pick<RunState, 'dungeon'>): number => floorsOf(dungeonOf(run));

/** The way on of a fixed room: its own exit, or for a guardian echo the top centre of its arena. */
export function roomExit(plan: FloorPlan, dungeon: DungeonDef): RoomRect | null {
  if (plan.kind !== 'room') return null;
  const room = ROOMS[plan.room];
  if (plan.role !== 'echo' || !dungeon.endless) return room.exit;
  const { width, height } = dungeon.endless.echoExit;
  return { x: Math.round(room.width / 2 - width / 2), y: 0, width, height };
}

/** A way out of a room; `rift`: the Sima's rift that opens there. */
export interface RoomExit {
  rect: RoomRect;
  rift?: RiftId;
}

/** The ways on of the run's floor when it is a room: its one exit, or the two rifts of a Sima boss floor, side by side at the top. */
export function roomExits(run: RunState): readonly RoomExit[] {
  const dungeon = dungeonOf(run);
  const exit = roomExit(floorPlanOf(run), dungeon);
  if (!exit) return [];
  const rifts = riftsAt(dungeon.endless, run.seed, run.floor);
  if (rifts.length === 0) return [{ rect: exit }];
  return rifts.map((rift, i) => ({ rect: { ...exit, x: exit.x + (i === 0 ? -RIFT_OFFSET : RIFT_OFFSET) }, rift }));
}

/** The rift `pos` stands in, if any. */
export const riftUnder = (run: RunState, pos: Vec2): RiftId | undefined => roomExits(run).find((e) => insideRect(pos, e.rect))?.rift;

/** The rift the party goes through (`votedRift`): where its standing players are, the local one (the host) first. */
function riftTaken(run: RunState, world: WorldState): RunRift | undefined {
  const party = [world.player, ...world.remotes.map((r) => r.player)].filter((p) => p.hp > 0);
  const id = votedRift(party.flatMap((p) => riftUnder(run, p.pos) ?? []));
  return id ? { id, from: run.floor } : undefined;
}

/** Salt that keeps the urgent-floor draw independent of the floor generator's seed. */
const URGENT_SALT = 0x51ab;

/**
 * Kind of a floor of a run: generated floors make one draw against the
 * dungeon's urgent weights for that depth, taken in order (never floor 1 so
 * far); fixed rooms are normal.
 */
export function floorKind(runSeed: number, floor: number, dungeon: DungeonDef = CRYPT, rift?: RunRift): FloorKind {
  if (runPlanAt(dungeon, floor, runSeed)?.kind !== 'generated') return 'normal';
  // A rift's gift needs a calm floor to stand on.
  if (giftOn(dungeon.endless, runSeed, floor, rift)) return 'normal';
  const scale = riftRules(rift).urgent ?? 1;
  const roll = nextRandom(deriveSeed(runSeed, floor + URGENT_SALT)).value;
  let threshold = 0;
  for (const urgent of dungeon.urgent) {
    threshold += chanceAt(urgent.chance, floor) * scale;
    if (roll < threshold) return urgent.kind;
  }
  return 'normal';
}

/** The guardian's floor (a fixed arena that is not a mid-boss). */
export const isBossFloor = (run: Pick<RunState, 'floor' | 'dungeon'>): boolean => {
  const plan = floorPlanOf(run);
  return plan.kind === 'room' && plan.role === undefined;
};

/**
 * Whether the floor opens behind a fog wall (core/fog-wall.ts): every mid-boss
 * and guardian room of the main and challenge dungeons; never the Sima (its
 * echoes and heralds) nor the shrine (its trials load their arenas apart).
 */
export function fogWallFloor(run: Pick<RunState, 'floor' | 'dungeon'> & Partial<Pick<RunState, 'seed'>>): boolean {
  const plan = floorPlanOf(run);
  // Every boss room, the Sima's too (its echoes, Eco, heralds and wounds: odd/tasks/sima-fog-bonfires.md), and a stray floor's lost shadow.
  return plan.kind === 'room' || strayHere(run);
}

/** The way down past a lost shadow's fog: stairs in the antechamber, `left` px left of its middle (in view from the start; the shadow is optional). */
const STRAY_STAIRS = { left: 150, width: 40, height: 40 } as const;

/** The stairs of a stray floor still behind its fog (in the antechamber), or none. */
export function strayStairs(world: WorldState): WorldState['arena']['stairs'] {
  if (!world.fogWall) return undefined;
  return { x: Math.round(world.arena.width / 2 - STRAY_STAIRS.left - STRAY_STAIRS.width / 2), y: world.fogWall.line + Math.round((FOG_ANTE - STRAY_STAIRS.height) / 2), width: STRAY_STAIRS.width, height: STRAY_STAIRS.height };
}

/**
 * The floor as the party meets it: a boss room behind its fog when it has
 * one (the game; the harnesses skip the wall). A Sima stray floor also puts
 * a way down in the antechamber: walking past the shadow is allowed.
 */
export function withFogWall(run: RunState, world: WorldState): WorldState {
  if (!fogWallFloor(run) || world.fogWall) return world;
  const closed = closeFogWall(world);
  return strayHere(run) ? { ...closed, arena: { ...closed.arena, stairs: strayStairs(closed) } } : closed;
}

/**
 * The floor's music as the party meets it (odd/tasks/sima-fog-bonfires.md):
 * none behind a boss's fog (the antechamber has only its ambience) or once the
 * boss has fallen, the floor's own track otherwise. The game starts the boss track once the fog
 * is crossed and the boss cinematic, if any, is over.
 */
export function floorMusic(run: RunState, world: Pick<WorldState, 'fogWall' | 'enemies'>): MusicContext | null {
  return world.fogWall || bossGone(run, world) ? null : musicFor(dungeonOf(run), floorPlanOf(run), run.kind, run.floor);
}

/** This floor's boss has fallen: a boss room emptied, or a herald down on its floor. */
function bossGone(run: RunState, world: Pick<WorldState, 'fogWall' | 'enemies'>): boolean {
  if (world.fogWall) return false;
  if (floorPlanOf(run).kind === 'room') return world.enemies.every((e) => !e.alive);
  const heralds = world.enemies.filter((e) => e.herald);
  return heralds.length > 0 && heralds.every((e) => !e.alive);
}

/**
 * This floor's boss is down and the run goes on, so it owes each peer a pick of
 * three (docs/gdd.md §3): a mid-boss, a Sima echo, wound or herald, a lost
 * shadow; never the last floor's guardian (nothing follows it). `paid`: the
 * floors whose boss already gave one this run. Read from the state, so a guest
 * gets it for a boss the host finished. A shrine trial gives none (the game's
 * caller; it has no run to go on with).
 */
export const bossPickDue = (run: RunState, world: Pick<WorldState, 'fogWall' | 'enemies'>, paid: ReadonlySet<number>): boolean =>
  !paid.has(run.floor) && run.floor < floorCount(run) && bossGone(run, world);

/** The bosses still paid after going back to a bonfire on `floor`: the floors after it come again, so they pay again; it and the ones before do not. */
export const picksAfterReturn = (paid: ReadonlySet<number>, floor: number): Set<number> => new Set([...paid].filter((f) => f <= floor));

/** The run with this floor's reward pick on offer to the local player (a boss down, a chest, a wave room; seeded per floor and player). */
export const withRewardOffer = (run: RunState, world: Pick<WorldState, 'localId' | 'player'>): RunState => ({ ...run, offer: rewardOffer(run.seed, run.floor, world.localId, world.player.items) });

/** The boss fell between these two states: its track ends and the fanfare sounds. Read from the state, so a guest hears it for a boss the host finished. */
export const bossFell = (run: RunState, before: Pick<WorldState, 'fogWall' | 'enemies'>, after: Pick<WorldState, 'fogWall' | 'enemies'>): boolean => !bossGone(run, before) && bossGone(run, after);

/**
 * A card guardian's echo holds only the HP of the cards it plays (core/cards.ts
 * `echoShare`), at `ECHO_CARDS.hpScale` of the guardian's HP whatever the
 * depth (`depthHp` is the depth scale it spawned with, taken back out).
 */
function echoHp(world: WorldState, stage: EchoStage, depthHp: number): WorldState {
  const tier = worldDifficulty(world);
  const enemies = world.enemies.map((e) => {
    const fight = e.boss ? fightOf(behaviourFor(e.species, tier)) : undefined;
    if (!fight) return e;
    const maxHp = Math.max(1, Math.round((e.maxHp / depthHp) * ECHO_CARDS.hpScale * echoShare(fight, stage)));
    return { ...e, maxHp, hp: maxHp };
  });
  return { ...world, enemies };
}

/**
 * Loads the run's current floor into the world (the heal is the caller's: none on floor 1).
 * `party`: the players present at the floor entry (core/party.ts), frozen for the floor.
 */
function enterFloor(entering: WorldState, run: RunState, party = presentPartySize(entering)): WorldState {
  // A floor's revive uses (core/revive.ts) end with it.
  const { party: _before, revive: _revive, ...rest } = entering;
  const world: WorldState = { ...rest, ...partyField(party) };
  const plan = floorPlanOf(run);
  const endless = dungeonOf(run).endless;
  // The endless dungeon scales its enemies with depth (core/endless.ts); elsewhere they are as the data says.
  // A Senda boss in the Sima (a wound, a lost shadow) plays its whole tier's fight at a fixed share of its HP; only its damage grows with depth.
  const story = endless && plan.kind === 'room' ? simaStoryBossOf(plan.room) : undefined;
  const echo = plan.kind === 'room' && plan.role === 'echo' && !story;
  // A card guardian's echo plays its tier's cards by depth (core/cards.ts `echoStageAt`): the stage rides on the floor's enemy scale.
  const stage = endless && echo ? echoStageAt(run.floor) : undefined;
  const depth = endless ? depthScale(endless.scaling, run.floor, echo) : undefined;
  const scaled = depth && story ? { hp: SIMA_STORY.hp, damage: depth.damage } : depth;
  // The rift in force weighs on the generated floors only: a boss fights as it was proven.
  const rules = riftRules(run.rift);
  const weighed = scaled && plan.kind === 'generated' ? { ...scaled, hp: scaled.hp * (rules.enemyHp ?? 1), damage: scaled.damage * (rules.enemyDamage ?? 1) } : scaled;
  const enemyScale = weighed && stage ? { ...weighed, echoStage: stage } : weighed;
  // A Sima event and a gate belong to their floor (the pact outlasts it).
  // The one-hit cap's yardstick (core/fairness.ts): the level expected on this floor, the same on every peer.
  const referenceLevel = expectedLevel(run.dungeon, run.floor, worldDifficulty(world));
  const deeper: WorldState = { ...world, depth: run.floor, enemyScale, referenceLevel, simaEvent: undefined, gate: undefined };
  if (plan.kind === 'room') {
    const room = stage && scaled ? echoHp(loadRoom(deeper, plan.room), stage, scaled.hp) : loadRoom(deeper, plan.room);
    // A herald floor: the generated boss of this run and floor (every peer makes the same one from the run seed). Room floors never draw a gate.
    return endless && isHeraldFloor(endless, run.floor) ? withHerald(room, heraldSeed(run.seed, run.floor), run.floor) : room;
  }
  const seed = floorSeed(run.seed, run.floor);
  // Harder tiers: more enemies per room (core/difficulty.ts); every peer generates the same floor from the host's tier.
  const tier = worldDifficulty(world);
  // The generator's rooms, the Sima's squads and the leaders (core/floor-spawns.ts, shared with core/fairness.ts).
  const floor = generatedFloor(dungeonOf(run), run.floor, seed, tier, holdsWaveRoom(dungeonOf(run), run.seed, run.floor, run.kind, tier, run.rift));
  const berries = placeBerries(floor, seed, run.floor, tierHealing(tier).berryChance);
  // The Forest's spirit light and its berry cache (none elsewhere).
  const wisp = wispCache(floor, seed, run.floor, dungeonOf(run), berries);
  // Elites: one system; the Sima's rule joins its depth ramp to the tier's chance (core/sima.ts `eliteRuleAt`), elsewhere the tier's.
  const loaded = loadFloor(deeper, floor, run.kind, endless?.elites ? riftElites(eliteRuleAt(endless.elites, run.floor, tier), run.rift) : undefined);
  // The caves lay shallow pools over their floors (seeded by the floor, the same on every peer).
  const water = dungeonOf(run).water;
  const wet = water ? { ...loaded.arena, water: shallowWater(floor, water) } : loaded.arena;
  // The Frozen Ossuary's ice sheets and its cold (core/ice.ts), from the floor seed too.
  const band = endless?.bands ? simaBandAt(endless.bands, run.floor) : undefined;
  const arena = dungeonOf(run).ice || band?.ice ? { ...wet, ice: iceSheets(floor), cold: true as const } : wet;
  const placed = wisp ? { ...loaded, arena, berries: [...berries, ...wisp.berries], wisp: { cache: wisp.cache } } : { ...loaded, arena, berries };
  // The Toxic Swamp's pools come from the floor seed too, so every peer places the same ones.
  const pooled = dungeonOf(run).toxicPools ? { ...placed, pools: placePools(floor, seed) } : placed;
  // The floor's gate, if any (core/gates.ts): at most one, never on floor 1 or an urgent floor.
  const drawnGate = floorGate(dungeonOf(run), run.seed, run.floor, run.kind, run.rift);
  const eventRules = floorEventRules(dungeonOf(run));
  const event = floorEventOf(run, floor, tier);
  const withEvent = event && eventRules ? placeSimaEvent(pooled, event, floor, seed, run.floor, eventRules, floorEventPool(dungeonOf(run), run.floor, tier), tier) : pooled;
  // Outside the Sima the event names its dungeon: the step and the HUD follow that dungeon's rules.
  // In the Sima it carries the run's strata instead, so what it brings later comes from the same pool.
  const origin = endless ? (endless.bands ? { strata: endless.bands.map((b) => b.id) } : {}) : { dungeon: run.dungeon };
  const evented = withEvent.simaEvent ? { ...withEvent, simaEvent: { ...withEvent.simaEvent, ...origin } } : withEvent;
  // The hunter already pushes (no gate then); a key gate beside a wave room becomes a seal (their doors must not mix).
  const gate = event?.kind === 'hunter' ? null : drawnGate === 'key' && event?.kind === 'waves' ? 'seal' : drawnGate;
  return gate ? placeGate(evented, gate, floor) : evented;
}

/** The event of a generated floor `floor` of the run, if it has one (sima-events.ts): its kind and room; a wave gate is its wave room. */
export function floorEventOf(run: RunState, floor: Floor, tier: Difficulty): { kind: SimaEventKind; room: number } | null {
  const rules = floorEventRules(dungeonOf(run));
  if (!rules) return null;
  const rolled = chooseSimaEvent(floorSeed(run.seed, run.floor), run.floor, floor, run.kind, rules, tier, riftRoll(dungeonOf(run), run.seed, run.floor, run.rift));
  return floorGate(dungeonOf(run), run.seed, run.floor, run.kind, run.rift) === 'waves' ? waveRoomOf(floor, rolled) : rolled;
}

/** Loads `run`'s current floor into `world` with no heal (the boss shrine's arenas, core/shrine.ts). */
export const enterRunFloor = (world: WorldState, run: RunState): WorldState => enterFloor(world, run);

/** A wave gate's room: the rolled event's if it already is a wave room, else the floor's hall, else the first room that is neither the start nor the stairs. */
function waveRoomOf(floor: Floor, rolled: { kind: SimaEventKind; room: number } | null): { kind: SimaEventKind; room: number } | null {
  if (rolled?.kind === 'waves') return rolled;
  if (floor.hall !== undefined) return { kind: 'waves', room: floor.hall };
  const room = floor.rooms.findIndex((_, i) => i !== floor.startRoom && i !== floor.stairsRoom);
  return room >= 0 ? { kind: 'waves', room } : rolled;
}

/**
 * Starts a run of `dungeon` (the Crypt by default) on floor 1, or on `floor`
 * for development: the same floor that seed would reach. `rift`: the Sima rift
 * the party is under (a guest that joins mid-run).
 */
export function startRun(
  seed: number,
  options: Omit<WorldOptions, 'seed' | 'arena' | 'playerPos'>,
  floor = 1,
  dungeon: DungeonId = CRYPT.id,
  rift?: RunRift,
): { run: RunState; world: WorldState } {
  // A Senda's challenge on Hard or Nightmare walks that chapter's own road (data/dungeons.ts `roadFor`); every peer maps it the same way.
  const def = roadFor(dungeonById(dungeon), options.difficulty);
  const start = Math.min(Math.max(1, Math.floor(floor)), floorsOf(def));
  const base = createWorld({ ...options, seed, arena: { width: 1, height: 1 }, playerPos: vec(0, 0) });
  const run: RunState = {
    seed,
    dungeon: def.id,
    floor: start,
    kind: floorKind(seed, start, def, rift),
    escape: null,
    offer: null,
    ...(def.endless ? { clockMs: def.endless.clock.startMs, echoPaid: false, ...(def.endless.clock.graceMs ? { graceMs: def.endless.clock.graceMs } : {}) } : {}),
    ...(rift ? { rift } : {}),
  };
  return { run, world: enterFloor(base, run, partySizeOf(base)) };
}

/** The local player takes item `index` of the current offer; anything else (no offer, bad index) changes nothing. */
export function chooseItem(run: RunState, world: WorldState, index: number): { run: RunState; world: WorldState } {
  const item = run.offer?.[index];
  if (item === undefined) return { run, world };
  return { run: { ...run, offer: null }, world: { ...world, player: addItem(world.player, item) } };
}

function heal(world: WorldState, base: number = RUN.floorHeal): WorldState {
  const { hp, maxHp } = world.player;
  // A dungeon may heal more on its floors (the tutorial dungeon heals fully: data/dungeons.ts `floorHeal`).
  const share = base + playerStats(world.player).floorHeal;
  return { ...world, player: { ...world.player, hp: Math.min(maxHp, hp + share * maxHp) } };
}

/** Moves the run to `floor` (the next one) under `rift`: records a collapse escape, heals, and loads it. */
function goDown(leaving: RunState, leavingWorld: WorldState, floor: number, rift = leaving.rift): { run: RunState; world: WorldState; bonusMs: number } {
  // An offer left unpicked (a shared run does not wait) is never lost: the first card goes with the player.
  const { run, world } = chooseItem(leaving, leavingWorld, 0);
  const escape = world.collapse ? { floor: run.floor, ms: world.collapse.elapsedMs } : null;
  const endless = dungeonOf(run).endless;
  const bonusMs = endless && run.clockMs !== undefined && run.clockMs > 0 ? descendBonusMs(endless.clock, floor, FLOOR_SHAPES[worldDifficulty(leavingWorld)].walkScale * (riftRules(rift).descendTime ?? 1)) : 0;
  const grace = endless?.clock.graceMs ? { graceMs: endless.clock.graceMs } : {};
  const clock = run.clockMs !== undefined ? { clockMs: addTime(run.clockMs, bonusMs), echoPaid: false, eventPaid: false, ...grace } : {};
  const next: RunState = { ...run, floor, kind: floorKind(run.seed, floor, dungeonOf(run), rift), escape, ...clock, ...(rift ? { rift } : {}) };
  const share = riftRules(rift).noHeal ? 0 : (dungeonOf(run).floorHeal ?? tierHealing(worldDifficulty(world)).floorHeal);
  return { run: next, world: enterFloor(descendPact(heal(world, share)), next), bonusMs };
}

/** The run clock after `dtMs` more of play (the endless dungeon only; other runs have none). */
export function tickRunClock(run: RunState, dtMs: number): RunState {
  if (run.clockMs === undefined) return run;
  // A new floor's breathing room goes first.
  const grace = run.graceMs ?? 0;
  if (grace <= 0) return { ...run, clockMs: tickClock(run.clockMs, dtMs) };
  return { ...run, graceMs: Math.max(0, grace - dtMs), clockMs: tickClock(run.clockMs, Math.max(0, dtMs - grace)) };
}

/**
 * The clock for one fixed step of the game: it stands still while the party
 * waits behind a boss's fog (the antechamber is a rest, and the fog costs no
 * time), and runs as usual otherwise.
 */
export const runClockStep = (run: RunState, world: Pick<WorldState, 'fogWall'>, dtMs: number): RunState => (world.fogWall ? run : tickRunClock(run, dtMs));

/** Guest: the host's clock as received (never below 0). */
export const setClock = (run: RunState, ms: number): RunState => ({ ...run, clockMs: Math.max(0, ms) });

/** Endless: a felled guardian echo pays its time bonus once (the host's clock; a guest's follows it). */
function payEcho(run: RunState, world: WorldState): { run: RunState; bonusMs: number } {
  const endless = dungeonOf(run).endless;
  const plan = floorPlanOf(run);
  if (!endless || run.echoPaid || run.clockMs === undefined || plan.kind !== 'room' || plan.role !== 'echo' || !roomCleared(world)) return { run, bonusMs: 0 };
  // A lost shadow pays less than an echo (it was optional), and an item pick (the game offers it).
  const clockMs = addTime(run.clockMs, strayHere(run) ? SIMA_STORY.strays.bonusMs : endless.clock.echoMs);
  return { run: { ...run, clockMs, echoPaid: true }, bonusMs: clockMs - run.clockMs };
}

/** A floor event that pays time (the crystal touched, a wave room cleared) pays it once (the host's clock): the Sima only, the other dungeons have no clock. */
function payEvent(run: RunState, world: WorldState): { run: RunState; bonusMs: number } {
  const events = floorEventRules(dungeonOf(run));
  const due = events ? eventBonusMs(world.simaEvent, events) : 0;
  if (due <= 0 || run.eventPaid || run.clockMs === undefined) return { run, bonusMs: 0 };
  const clockMs = addTime(run.clockMs, due);
  return { run: { ...run, clockMs, eventPaid: true }, bonusMs: clockMs - run.clockMs };
}

/**
 * Whether `pos` is where the current floor is left: the stairs of a generated
 * floor (unless a gate holds them shut), or the exit of a cleared room. Never
 * on the last floor (beating its room is the victory). In a boss room still
 * behind its fog (core/fog-wall.ts), the fog: agreeing there crosses it.
 */
export function atLeavingPoint(run: RunState, world: WorldState, pos: Vec2): boolean {
  // A boss room still behind its fog: touching the fog is the way on.
  if (world.fogWall) return atFogWall(world, pos) || onStairs(world, pos);
  if (run.floor >= floorCount(run)) return false;
  const plan = floorPlanOf(run);
  if (plan.kind === 'generated') return onStairs(world, pos) && !gateShut(world);
  return roomCleared(world) && roomExits(run).some((e) => insideRect(pos, e.rect));
}

/**
 * After a step: defeat (every player down), victory (last floor cleared),
 * the next floor, or nothing. `agreed` says the party chose to leave (the
 * stairs prompt and the gather rule, core/gather.ts); without it (the balance
 * and proof harnesses) the player standing on the leaving point leaves at
 * once. In a shared run only the host moves the party; guests follow its
 * floor change (`followToFloor`).
 */
export function progressRun(current: RunState, world: WorldState, agreed?: boolean): RunProgress {
  if (partyDefeated(world)) return { run: current, world, entered: false, outcome: 'defeat' };
  // Endless: the eclipse swallows the floor when the host's clock runs out (a guest ends on the host's word).
  if (current.clockMs !== undefined && current.clockMs <= 0 && world.role !== 'guest') return { run: current, world, entered: false, outcome: 'eclipse' };
  const echoPaid = payEcho(current, world);
  const eventPaid = payEvent(echoPaid.run, world);
  const paid = { run: eventPaid.run, bonusMs: echoPaid.bonusMs + eventPaid.bonusMs };
  const run = paid.run;
  const last = run.floor >= floorCount(run);
  if (last && floorPlanOf(run).kind === 'room' && roomCleared(world)) return { run, world, entered: false, outcome: 'victory' };
  const bonus = paid.bonusMs > 0 ? { bonusMs: paid.bonusMs } : {};
  if (world.role === 'guest') return { run, world, entered: false, outcome: null, ...bonus };
  const leaving = agreed ?? atLeavingPoint(run, world, world.player.pos);
  // A stray floor's antechamber has its own way down: the host on those stairs takes the party past the shadow.
  const past = leaving && world.fogWall !== undefined && onStairs(world, world.player.pos);
  if (world.fogWall && !past) return { run, world: leaving ? crossFogWall(world) : world, entered: false, outcome: null, ...bonus, ...(leaving ? { crossed: true } : {}) };
  if (last || !leaving) return { run, world, entered: false, outcome: null, ...bonus };
  const down = goDown(run, world, run.floor + 1, riftTaken(run, world) ?? run.rift);
  const total = paid.bonusMs + down.bonusMs;
  return { run: down.run, world: down.world, entered: true, outcome: null, ...(total > 0 ? { bonusMs: total } : {}) };
}

/**
 * Back to an earlier `floor` of the run (a bonfire respawn for a player that
 * has no snapshot of it, core/bonfire.ts): no item offer, a fainted player
 * stands up with the floor heal; every peer generates it from the run seed.
 */
export function returnToFloor(run: RunState, world: WorldState, floor: number): { run: RunState; world: WorldState } {
  const back: RunState = { ...run, floor, kind: floorKind(run.seed, floor, dungeonOf(run), run.rift), escape: null, offer: null };
  const { hp, maxHp } = world.player;
  const stood = hp > 0 ? world : { ...world, player: { ...world.player, hp: Math.max(1, Math.round(RUN.floorHeal * maxHp)) } };
  return { run: back, world: enterFloor(stood, back) };
}

/** Guest: the host went down to `floor` through `rift`; every peer generates it from the shared run seed. */
export function followToFloor(run: RunState, world: WorldState, floor: number, rift = run.rift): { run: RunState; world: WorldState } {
  if (floor <= run.floor || floor > floorCount(run)) return { run, world };
  const down = goDown(run, world, floor, rift);
  return { run: down.run, world: down.world };
}
