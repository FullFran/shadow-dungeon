import { ALTAR_REACH, BOON_IDS, BOON_OFFER_SIZE, BOONS, BOONS_PER_SLOT, type BoonId } from '../data/boons';
import type { Difficulty } from '../data/difficulty';
import { chanceAt } from '../data/dungeons';
import { PLAYER_SLOT_LAYOUT, type SlotKind } from '../data/slots';
import { altarUsed, boonChanges, holdsBoon, playerBoons } from './boons';
import { worldDifficulty } from './difficulty';
import { roomRect } from './dungeon';
import { generatedFloor, holdsWaveRoom } from './floor-spawns';
import { idSalt } from './items';
import { playerMove } from './rank-effects';
import { deriveSeed } from './rng';
import { dungeonOf, floorEventOf, floorPlanOf, floorSeed, type RunState } from './run';
import { draws } from './sima';
import { giftOn } from './sima-rifts';
import type { PlayerState, WorldState } from './state';
import { tileCenter } from './tiles';
import { distance, type Vec2 } from './vec';

/**
 * The altar of boons (odd/tasks/altar-boons.md S4-S6). Where it stands is a
 * pure function of the run and the tier, with its own roll: nothing is stored
 * in the world, every peer finds the same one, and floor events, enemies and
 * existing seeds are untouched. Using it is local to each player.
 */
export interface Altar {
  /** Index of its room on the floor (`Arena.rooms`). */
  room: number;
  /** That room, in px. */
  rect: ReturnType<typeof roomRect>;
  /** Where it stands: the room's centre tile. */
  pos: Vec2;
}

/** A card of the offer: a boon, and for a slot boon the slot it goes into. */
export interface BoonCard {
  id: BoonId;
  slot?: SlotKind;
}

/** Salts of the altar's own draws: where it stands, and what it offers. */
const ALTAR_SALT = 0xa17a7;
const BOON_OFFER_SALT = 0xb0a5;

const placed = new Map<string, Altar | null>();

function findAltar(run: RunState, tier: Difficulty): Altar | null {
  const def = dungeonOf(run);
  // Plain generated floors only: never a boss or handmade room, never an urgent floor.
  if (!def.altars || run.kind !== 'normal' || floorPlanOf(run).kind !== 'generated') return null;
  const seed = floorSeed(run.seed, run.floor);
  const draw = draws(deriveSeed(seed, ALTAR_SALT + run.floor));
  const roll = draw();
  // A Sima rift may promise one (core/sima-rifts.ts).
  if (giftOn(def.endless, run.seed, run.floor, run.rift) !== 'altar' && roll >= chanceAt(def.altars, run.floor)) return null;
  const floor = generatedFloor(def, run.floor, seed, tier, holdsWaveRoom(def, run.seed, run.floor, run.kind, tier, run.rift));
  const event = floorEventOf(run, floor, tier);
  const rooms = floor.rooms.map((_, i) => i).filter((i) => i !== floor.startRoom && i !== floor.stairsRoom && i !== event?.room);
  const room = rooms[Math.floor(draw() * rooms.length)];
  if (room === undefined) return null;
  const tiles = floor.rooms[room]!;
  return { room, rect: roomRect(tiles), pos: tileCenter({ x: tiles.x + Math.floor(tiles.width / 2), y: tiles.y + Math.floor(tiles.height / 2) }) };
}

/** The altar of the run's current floor on tier `difficulty`, if it has one (remembered: the floor is generated once). */
export function floorAltar(run: RunState, difficulty: Difficulty): Altar | null {
  const key = `${run.dungeon}:${run.seed}:${run.floor}:${run.kind}:${difficulty}:${run.rift?.id ?? ''}${run.rift?.from ?? ''}`;
  let altar = placed.get(key);
  if (altar === undefined) {
    altar = findAltar(run, difficulty);
    placed.set(key, altar);
  }
  return altar;
}

/**
 * Every card an altar could offer `player`: boons it does not hold yet; a slot
 * boon only for a slot with room whose move it changes as it stands.
 */
export function eligibleBoons(player: PlayerState): BoonCard[] {
  return BOON_IDS.flatMap((id): BoonCard[] => {
    if (holdsBoon(player, id)) return [];
    const def = BOONS[id];
    if (!('slots' in def)) return [{ id }];
    return def.slots.flatMap((slot): BoonCard[] => {
      const move = player.loadout[PLAYER_SLOT_LAYOUT.indexOf(slot)];
      if (!move || playerBoons(player).filter((b) => b.slot === slot).length >= BOONS_PER_SLOT) return [];
      return boonChanges(playerMove(player, move), def) ? [{ id, slot }] : [];
    });
  });
}

/**
 * The cards offered to `playerId` at the altar of `floor`: up to three
 * different boons, each of its eligible slots as likely. Pure: the same run
 * seed, floor, player and holdings give the same offer.
 */
export function boonOffer(runSeed: number, floor: number, playerId: string, player: PlayerState): BoonCard[] {
  const draw = draws(deriveSeed(deriveSeed(runSeed, BOON_OFFER_SALT + floor), idSalt(playerId)));
  const cards = eligibleBoons(player);
  const ids = [...new Set(cards.map((c) => c.id))];
  const offer: BoonCard[] = [];
  while (offer.length < BOON_OFFER_SIZE && ids.length > 0) {
    const [id] = ids.splice(Math.floor(draw() * ids.length), 1);
    const slots = cards.filter((c) => c.id === id);
    offer.push(slots[Math.floor(draw() * slots.length)]!);
  }
  return offer;
}

/** The cards of this floor's altar for the local player: none without an altar, or once it used it. */
export function altarOffer(run: RunState, world: WorldState): BoonCard[] {
  if (!floorAltar(run, worldDifficulty(world)) || altarUsed(world.player, run.floor)) return [];
  return boonOffer(run.seed, run.floor, world.localId, world.player);
}

/** The altar the local player can use where it stands: on its feet, within reach, with something left to offer. */
export function nearAltar(run: RunState, world: WorldState): Altar | null {
  const altar = floorAltar(run, worldDifficulty(world));
  if (!altar || world.player.hp <= 0 || distance(world.player.pos, altar.pos) > ALTAR_REACH) return null;
  return altarOffer(run, world).length > 0 ? altar : null;
}

/** The local player takes card `index` of the offer; anything else (no offer, bad index) returns the same world. */
export function pickBoon(run: RunState, world: WorldState, index: number): WorldState {
  const card = altarOffer(run, world)[index];
  if (!card) return world;
  return { ...world, player: { ...world.player, boons: [...playerBoons(world.player), { ...card, floor: run.floor }] } };
}
