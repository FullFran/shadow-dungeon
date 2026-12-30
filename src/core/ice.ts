import { COLD, ICE } from '../data/ossuary';
import type { PokemonType } from '../data/types';
import type { Floor } from './dungeon';
import type { Arena, GameEvent, PlayerState, WorldState } from './state';
import { tileOf } from './tiles';
import { add, distance, length, scale, sub, type Vec2 } from './vec';
import { roomPatches } from './water';

/**
 * The Frozen Ossuary's floor (docs/gdd.md §3, Osario Helado): ice sheets that
 * keep a walk going, and a cold that bites whoever stands still. The sheets
 * come from the floor seed, so every peer lays the same ones; each peer
 * glides and chills only its own player. Ice types feel neither.
 */
const ICE_SALT = 0x1ce5;

export const iceSheets = (floor: Floor): number[] => roomPatches(floor, ICE.roomChance, ICE_SALT);

/** True when `pos` stands on an ice sheet. */
export function onIce(arena: Pick<Arena, 'ice' | 'tiles'>, pos: Vec2): boolean {
  const { ice, tiles } = arena;
  if (!ice || !tiles) return false;
  const { x, y } = tileOf(pos);
  if (x < 0 || y < 0 || x >= tiles.cols || y >= tiles.rows) return false;
  return ice[y * tiles.cols + x] === 1;
}

const icy = (types: readonly PokemonType[]): boolean => types.includes('ice');

/** Whether the ground under the player carries its walk along. */
export const slides = (player: PlayerState, arena: Pick<Arena, 'ice' | 'tiles'>): boolean => !icy(player.types) && onIce(arena, player.pos);

/** The glide (px/s) after `dtMs`, easing towards the walk asked for; null once it has come to rest. */
export function nextGlide(glide: Vec2, wanted: Vec2, dtMs: number): Vec2 | null {
  const rate = length(wanted) > 0 ? ICE.gripPerSecond : ICE.fadePerSecond;
  const next = add(glide, scale(sub(wanted, glide), 1 - Math.exp((-rate * dtMs) / 1000)));
  return length(wanted) === 0 && length(next) < ICE.stopSpeed ? null : next;
}

/** The player without its glide (stone underfoot, a new floor). */
export function footing(player: PlayerState): PlayerState {
  if (!player.glide) return player;
  const { glide: _gone, ...rest } = player;
  return rest;
}

/** One step of the cold: stillness (since `from`, with no roll or move running) lets it in; anything else shakes it off. */
export function updateCold(state: WorldState, from: Vec2, dtMs: number, events: GameEvent[]): WorldState {
  const { chillMs = 0, ...warm } = state.player;
  if (!state.arena.cold || warm.hp <= 0 || icy(warm.types)) return chillMs === 0 ? state : { ...state, player: warm };
  const still = !warm.roll && !warm.action && distance(from, warm.pos) < 0.05;
  if (!still) {
    const left = chillMs - dtMs * COLD.thawRate;
    return chillMs === 0 ? state : { ...state, player: left > 0 ? { ...warm, chillMs: Math.min(left, COLD.graceMs) } : warm };
  }
  const chilled = chillMs + dtMs;
  if (chilled < COLD.graceMs + COLD.tickMs) return { ...state, player: { ...warm, chillMs: chilled } };
  const damage = Math.min(Math.max(0, warm.hp - 1), COLD.tickFraction * warm.maxHp);
  if (damage > 0) events.push({ type: 'collapseHurt', damage });
  return { ...state, player: { ...warm, hp: warm.hp - damage, chillMs: chilled - COLD.tickMs } };
}

/** How far the cold has got into the player: 0 warm, 1 biting (HUD and frost on the screen's edge). */
export const chill = (player: Pick<PlayerState, 'chillMs'>): number => Math.min(1, (player.chillMs ?? 0) / COLD.graceMs);
