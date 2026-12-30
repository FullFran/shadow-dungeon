import { CURSE_REGEN } from '../data/crypt-enemies';
import { SPECIES } from '../data/species';
import { TUNING } from '../data/tuning';
import type { Arena, GameEvent, IncomingHit, PlayerInput, PlayerState } from './state';
import { confineCircle, sweepCircle } from './geometry';
import { playerStats } from './items';
import { add, length, normalize, scale, sub, type Vec2 } from './vec';
import { buffSpeed } from './boosts';
import { footing, nextGlide, slides } from './ice';

const { roll: ROLL, stamina: STAMINA, player: PLAYER, combat: COMBAT } = TUNING;
const ROLL_SPEED = ROLL.distance / ROLL.durationMs; // px per ms

export function isInvulnerable(player: PlayerState): boolean {
  const elapsed = player.roll?.elapsedMs;
  return elapsed !== undefined && elapsed >= ROLL.iframesStartMs && elapsed < (player.rollTier?.iframesEndMs ?? ROLL.iframesEndMs);
}

/** Spends stamina and restarts the regen delay. Callers check affordability first. */
export function spendStamina(player: PlayerState, cost: number): PlayerState {
  return { ...player, stamina: player.stamina - cost, staminaRegenDelayMs: STAMINA.regenDelayMs };
}

function regenStamina(start: PlayerState, dtMs: number): PlayerState {
  const player = tickCurse(start, dtMs);
  if (player.staminaRegenDelayMs > 0) {
    return { ...player, staminaRegenDelayMs: Math.max(0, player.staminaRegenDelayMs - dtMs) };
  }
  // Yamask's curse (data/crypt-enemies.ts): the roll's fuel comes back slower while it lasts.
  const curse = start.cursedMs !== undefined && start.cursedMs > 0 ? CURSE_REGEN : 1;
  const stamina = Math.min(STAMINA.max, player.stamina + (STAMINA.regenPerSecond * playerStats(player).staminaRegen * curse * dtMs) / 1000);
  return stamina === player.stamina ? player : { ...player, stamina };
}

/** A curse runs out with time (absent once over). */
function tickCurse(player: PlayerState, dtMs: number): PlayerState {
  if (player.cursedMs === undefined) return player;
  const left = player.cursedMs - dtMs;
  if (left > 0) return { ...player, cursedMs: left };
  const { cursedMs: _over, ...rest } = player;
  return rest;
}

/** Curses `player` for `ms` (a fresh curse never shortens one in force). */
export const cursePlayer = (player: PlayerState, ms: number): PlayerState => ({ ...player, cursedMs: Math.max(player.cursedMs ?? 0, ms) });

const confine = (pos: Vec2, arena: Arena): Vec2 => confineCircle(arena, pos, PLAYER.radius);

/**
 * Where a roll with no direction held goes: at the locked target, else at the
 * mouse cursor (`aimPointer`), else along the facing (also when the point sits
 * on the player). Playtest 2026-10-26: a player aiming with the mouse rolled
 * along the last walking direction (right, in a room just entered).
 */
function neutralRollDir(player: PlayerState, input: PlayerInput, lockTarget: Vec2 | null): Vec2 {
  const point = lockTarget ?? (input.aimPointer ? input.aim : null);
  const dir = point ? normalize(sub(point, player.pos)) : player.facing;
  return length(dir) > 0 ? dir : player.facing;
}

function tryStartRoll(player: PlayerState, moveDir: Vec2, neutralDir: Vec2, events: GameEvent[]): PlayerState {
  if (player.roll || player.action) return player;
  const cost = ROLL.staminaCost * playerStats(player).staminaCost * (player.rollTier?.staminaCost ?? 1);
  if (player.stamina < cost) {
    events.push({ type: 'rollDenied' });
    return player;
  }
  events.push({ type: 'rollStarted' });
  const held = length(moveDir) > 0;
  const dir = held ? moveDir : neutralDir;
  // A neutral roll remembers its start, so a direction pressed just after still redirects all of it.
  // A new roll may answer with a phantom riposte again (core/rank-effects.ts `riposte`).
  const { riposted: _answered, ...fresh } = player;
  return { ...spendStamina(fresh, cost), roll: { elapsedMs: 0, dir, ...(held ? {} : { from: player.pos }) }, facing: dir };
}

/**
 * The direction buffer: a neutral roll still young takes the first direction
 * pressed, as if it had been held at the start (the distance so far is redone
 * from the start point along it, swept against walls). Past the window it is final.
 */
function redirectRoll(player: PlayerState, moveDir: Vec2, arena: Arena): PlayerState {
  const roll = player.roll;
  if (!roll?.from) return player;
  const { from, ...committed } = roll;
  if (roll.elapsedMs >= ROLL.redirectMs) return { ...player, roll: committed };
  if (length(moveDir) === 0) return player;
  const pos = sweepCircle(arena, from, scale(moveDir, ROLL_SPEED * Math.min(roll.elapsedMs, ROLL.durationMs)), PLAYER.radius);
  return { ...player, pos, facing: moveDir, roll: { ...committed, dir: moveDir } };
}

function tickBuff(player: PlayerState, dtMs: number): PlayerState {
  const buff = player.nextHitBuff;
  if (!buff) return player;
  const remainingMs = buff.remainingMs - dtMs;
  return { ...player, nextHitBuff: remainingMs > 0 ? { ...buff, remainingMs } : null };
}

/** Walking speed factor: slowed while charging a heavy move, rooted during other move phases. */
function walkFactor(player: PlayerState): number {
  if (!player.action) return 1;
  return player.action.phase === 'charging' ? COMBAT.chargingMoveFactor : 0;
}

/**
 * Advances the player one step: roll start (edge input), roll motion with a
 * committed direction (a neutral roll may still be redirected in its first
 * `redirectMs`), otherwise walking along WASD; then stamina regen.
 * Move actions (combat.ts) run after this and may move the player too (dashes).
 */
export function updatePlayer(
  player: PlayerState,
  input: PlayerInput,
  dtMs: number,
  arena: Arena,
  events: GameEvent[],
  /** Walking speed factor from the ground (shallow water, the flood); rolls are never slowed. */
  wade = 1,
  /** The locked target's position, if any: a neutral roll goes at it. */
  lockTarget: Vec2 | null = null,
): PlayerState {
  const moveDir = normalize(input.move);
  let next = tickBuff(player, dtMs);
  if (input.roll) next = tryStartRoll(next, moveDir, neutralRollDir(next, input, lockTarget), events);
  else next = redirectRoll(next, moveDir, arena);

  const speed = PLAYER.moveSpeed * (SPECIES[next.species].speedScale ?? 1) * walkFactor(next) * wade * buffSpeed(next);
  if (next.roll) {
    const elapsedMs = next.roll.elapsedMs + dtMs;
    // Only the part of this step that is still inside the roll moves at roll speed.
    const rollMs = Math.min(dtMs, ROLL.durationMs - next.roll.elapsedMs);
    const pos = confine(add(next.pos, scale(next.roll.dir, ROLL_SPEED * rollMs)), arena);
    const over = elapsedMs >= ROLL.durationMs;
    const rolled = { ...footing(next), pos, roll: over ? null : { ...next.roll, elapsedMs } };
    // What is left of a roll glides on over ice, at walking speed (ice.ts).
    next = over && slides(rolled, arena) ? { ...rolled, glide: scale(next.roll.dir, speed) } : rolled;
  } else if (slides(next, arena)) {
    const glide = nextGlide(next.glide ?? scale(next.facing, 0), scale(moveDir, speed), dtMs);
    const from = next.pos;
    const pos = glide ? confine(add(from, scale(glide, dtMs / 1000)), arena) : from;
    // A wall takes the glide it blocks.
    const kept = glide ? scale(sub(pos, from), 1000 / dtMs) : null;
    next = { ...footing(next), pos, ...(kept && length(kept) > 0 ? { glide: kept } : {}), ...(length(moveDir) > 0 && walkFactor(next) > 0 ? { facing: moveDir } : {}) };
  } else {
    next = footing(next);
    if (length(moveDir) > 0 && speed > 0) {
      // A haste buff (Nasty Plot) speeds up the walk.
      const pos = confine(add(next.pos, scale(moveDir, (speed * dtMs) / 1000)), arena);
      next = { ...next, pos, facing: moveDir };
    }
  }

  return regenStamina(next, dtMs);
}

export type HitOutcome = 'hurt' | 'dodged' | 'perfectDodge';

/** Decides what a hit landing now does to the player. Damage itself is applied by the caller. */
export function classifyHit(player: PlayerState, hit: IncomingHit): HitOutcome {
  // A positional attack (`pierceRoll`) goes through the i-frames: only being out of its area avoids it.
  if (hit.pierceRoll || !isInvulnerable(player)) return 'hurt';
  const sinceIframes = (player.roll?.elapsedMs ?? 0) - ROLL.iframesStartMs;
  return sinceIframes <= playerStats(player).perfectWindowMs ? 'perfectDodge' : 'dodged';
}
