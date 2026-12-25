import { tierHealing, worldDifficulty } from './difficulty';
import { BOON_MECHANICS } from '../data/boons';
import { holdsBoon } from './boons';
import { bounceOff, driveShot } from './kinematics';
import { UNKILLABLE } from '../data/sima';
import { cardHolds, cardHpFloor } from './cards';
import { AEGISLASH, floatsOf, poiseOf } from '../data/enemies';
import { ITEM_EFFECTS } from '../data/items';
import { MOVES, immuneToDot, type MoveBonus, type MoveDef } from '../data/moves';
import { TUNING } from '../data/tuning';
import { blocksHit, onBossDamaged, rotateToward } from './boss';
import { computeDamage, hitEffectiveness } from './damage';
import { confineCircle, insideRect, sweepCircle } from './geometry';
import { partyStaggerOf, presentPlayers } from './party';
import { noteAggroDamage } from './aggro';
import { wallAt } from './tiles';
import { landHitOnPlayer } from './hits';
import { shotShooter } from './counter';
import { cursePlayer } from './player';
import { answerGuardedHit, guardChip } from './roster';
import { onHitDealt, playerStats, rollCrit, type PlayerStats } from './items';
import { bonusMultiplier, breakIllusion, illusionActive, stokeFlashFire } from './passives';
import { activeBuff, buffCrit, buffDamage, castBuff, cooldownLeft, spendBuffHit, startCooldown, tickBoosts } from './boosts';
import { afterHit, applyDot, hitEffects, payHpCost, refillDrain, tickDots } from './afflictions';
import { rankDamage } from './tutor';
import { childEffects, detonate, emberTrail, healOnUse, markAndWeaken, playerMove, rankHitEffects, splitShots, startWard, tickRankStatus, tickWard, zoneProjectile } from './rank-effects';
import { nextRandom } from './rng';
import type { ActionPhase, ActionState, EnemyState, GameEvent, HitClaim, HitEffects, PlayerInput, PlayerState, ProjectileState, WorldState } from './state';
import { enemyTimeScale } from './time';
import { FIXED_DT_MS } from './timestep';
import { add, distance, dot, length, normalize, scale, sub, vec, type Vec2 } from './vec';

const { combat: COMBAT, player: PLAYER, counter: COUNTER } = TUNING;
export const PLAYER_ID = 'player';

/**
 * Direction the player's moves go: at the locked target if any; else towards
 * the cursor for a mouse-triggered move, along the facing (last WASD
 * direction) for a key-triggered one. The facing also covers a point on top
 * of the player.
 */
export function aimDirection(state: WorldState, input: PlayerInput, mouseAim: boolean): Vec2 {
  const target = state.lock.targetId ? state.enemies.find((e) => e.id === state.lock.targetId) : undefined;
  const point = target?.pos ?? (mouseAim ? input.aim : null);
  if (!point) return state.player.facing;
  const dir = normalize(sub(point, state.player.pos));
  return length(dir) > 0 ? dir : state.player.facing;
}

function chargeLevelFor(move: MoveDef, chargeMs: number): number {
  const levels = move.charge ?? [];
  let level = 0;
  levels.forEach((candidate, index) => {
    if (chargeMs >= candidate.holdMs) level = index;
  });
  return level;
}

function chargeOf(move: MoveDef, level: number) {
  return move.charge?.[level] ?? { holdMs: 0, damageMultiplier: 1, sizeMultiplier: 1, speedMultiplier: 1 };
}

/** Length of a move phase, scaled by the player's action time (Quick Claw). */
function phaseDuration(move: MoveDef, phase: ActionPhase, actionTime: number): number {
  if (phase === 'windup') return move.windupMs * actionTime;
  if (phase === 'active') return move.activeMs * actionTime;
  if (phase === 'recovery') return move.recoveryMs * actionTime;
  return Number.POSITIVE_INFINITY;
}

/** Damage multiplier of the player's items, level and passive boost for a move (heavy-slot bonus included). */
const moveMultiplier = (stats: PlayerStats, move: MoveDef, action: ActionState, ranks?: PlayerState['moveRanks']): number =>
  stats.damage * (move.slot === 'heavy' ? stats.heavyDamage : 1) * (action.boost ?? 1) * rankDamage(ranks, move);

const NEXT_PHASE: Record<ActionPhase, ActionPhase | null> = {
  charging: 'windup',
  windup: 'active',
  active: 'recovery',
  recovery: null,
};

/** Pressing a slot button starts its move if the player is free, the move is off cooldown and the player can pay the stamina. */
function tryStartAction(state: WorldState, input: PlayerInput, events: GameEvent[]): WorldState {
  const { player } = state;
  if (player.action || player.roll) return state;
  const slotIndex = player.loadout.findIndex((moveId, i) => moveId !== null && input.slots[i] && !player.slotsHeld[i]);
  if (slotIndex < 0) return state;
  // The player's version of the move: its Mejoras folded in (core/rank-effects.ts).
  const move = playerMove(player, player.loadout[slotIndex]!);
  const cost = move.staminaCost * playerStats(player).staminaCost;
  if (player.stamina < cost || cooldownLeft(player, move.id) > 0) {
    events.push({ type: 'moveDenied', moveId: move.id });
    return state;
  }
  events.push({ type: 'moveStarted', moveId: move.id, slotIndex });
  const mouseAim = Boolean(input.slotMouse[slotIndex]);
  // Flash Fire: the powered-up heavy move takes the boost with it.
  const boosted = move.slot === 'heavy' && player.flashFire;
  const action: ActionState = {
    slotIndex,
    moveId: move.id,
    phase: move.charge ? 'charging' : 'windup',
    phaseMs: 0,
    chargeMs: 0,
    chargeLevel: 0,
    aimDir: aimDirection(state, input, mouseAim),
    mouseAim,
    hitIds: [],
    startTick: state.tick,
    ...(boosted ? { boost: TUNING.passives.flashFireBoost } : {}),
  };
  const paid = cost > 0 ? { stamina: player.stamina - cost, staminaRegenDelayMs: TUNING.stamina.regenDelayMs } : {};
  // A ranked move with super-armor takes it from its start.
  return { ...state, player: startWard(startCooldown({ ...player, ...paid, action, ...(boosted ? { flashFire: false } : {}) }, move), move) };
}

type StrikeHit = {
  power: number;
  type: MoveDef['type'];
  multiplier: number;
  hitstunMs: number;
  knockback: number;
  from: Vec2;
  /** Names the swing or projectile in hit claims. */
  source: string;
  bonus?: MoveBonus;
  /** The move that landed it, and whether this is the last part of a multi-hit move (game feel only). */
  moveId?: MoveDef['id'];
  finisher?: boolean;
  /** Drain, recoil, damage over time and crit bonus of the move (core/afflictions.ts), and its rank effects (core/rank-effects.ts). */
  effects?: HitEffects;
  /** A zone's tick or a chained jump: a small number, no hitstop, no move look. */
  minor?: boolean;
  /** A split shard or a boomerang thrown again (rank effects): it looks like a hit of the move, but it is not a direct one. */
  secondary?: boolean;
  /** An altar boon's own hit (core/boons.ts): it triggers no other boon, and neither takes nor spends the next-hit buffs. */
  boon?: boolean;
};

/**
 * On a guest, the local player's hit is shown at once (feedback) and sent to
 * the host as a claim; host snapshots then carry the result. Hosts (and solo)
 * are authoritative and claim nothing.
 */
function claim(state: WorldState, enemy: EnemyState, hit: StrikeHit, struck: Omit<HitClaim, 'id' | 'playerId' | 'enemyId'>, events: GameEvent[]): void {
  if (state.role !== 'guest') return;
  events.push({
    type: 'hitClaim',
    claim: { id: `${state.localId}:${hit.source}:${enemy.id}`, playerId: state.localId, enemyId: enemy.id, ...struck },
  });
}

/** A hit stopped by a guard: chip damage at most, no stagger, and the next-hit buff is kept. */
function blockedStrike(state: WorldState, enemy: EnemyState, hit: StrikeHit, events: GameEvent[], chipFactor: number): WorldState {
  const { damage } = computeDamage({
    power: hit.power,
    moveType: hit.type,
    attackerTypes: state.player.types,
    defenderTypes: enemy.types,
    multiplier: hit.multiplier,
    onEnemy: true,
  });
  const chip = Math.round(damage * chipFactor);
  events.push({ type: 'hitBlocked', enemyId: enemy.id, pos: enemy.pos });
  claim(state, enemy, hit, { damage: Math.max(0, chip), effectiveness: 1, hitstunMs: 0, knockback: vec(0, 0), blocked: true }, events);
  const hp = chip > 0 ? Math.max(1, enemy.hp - chip) : enemy.hp;
  // Hosts let a guard answer (Croagunk's counter); a guest leaves that to the host's claim handling.
  const guarded = state.role === 'guest' ? { ...enemy, hp } : answerGuardedHit({ ...enemy, hp }, hit.from, events);
  return { ...state, enemies: state.enemies.map((e) => (e.id === enemy.id ? guarded : e)) };
}

/**
 * Damages one enemy, applies stagger and knockback away from `from`, and
 * consumes the next-hit buff. Held items act here: Expert Belt on super
 * effective hits, Scope Lens crits (seeded RNG) and the Shell Bell heal; so
 * do move bonuses (Foul Play, Hex, Stomping Tantrum) and Illusion, whose
 * first hit is critical and breaks it.
 */
function strikeEnemy(
  state: WorldState,
  enemy: EnemyState,
  hit: StrikeHit,
  events: GameEvent[],
): WorldState {
  const buff = hit.boon ? null : state.player.nextHitBuff;
  // The Sima's hunter cannot be felled: every hit is shrugged off.
  if (UNKILLABLE.includes(enemy.species)) return blockedStrike(state, enemy, hit, events, 0);
  // An armored Sima elite shrugs off the first hit, and the armor is gone.
  if (enemy.armor) {
    const blocked = blockedStrike(state, enemy, hit, events, 0);
    return { ...blocked, enemies: blocked.enemies.map((e) => (e.id === enemy.id ? { ...e, armor: undefined } : e)) };
  }
  if (enemy.boss && blocksHit(enemy, hit.from)) return blockedStrike(state, enemy, hit, events, AEGISLASH.shield.chipFactor);
  const guard = guardChip(enemy, hit.from);
  if (guard !== null) return blockedStrike(state, enemy, hit, events, guard);
  const stats = playerStats(state.player);
  // A haste buff (Nasty Plot) sharpens crits for a while.
  // ...and so does a high-crit move (Slash).
  const rolled = rollCrit(state, stats.critChance + buffCrit(state.player) + (hit.effects?.critBonus ?? 0));
  state = rolled.state;
  const superEffective = hitEffectiveness(hit.type, enemy.types) > 1 ? stats.superEffective : 1;
  const fromIllusion = illusionActive(state.player);
  const crit = rolled.crit || fromIllusion ? ITEM_EFFECTS.critMultiplier : 1;
  const bonus = bonusMultiplier(hit.bonus, enemy, state.player);
  const { damage, effectiveness } = computeDamage({
    power: hit.power,
    moveType: hit.type,
    attackerTypes: state.player.types,
    defenderTypes: enemy.types,
    // A Sima pact's blessing may sharpen the player's hits.
    // A power buff (Swords Dance) adds to the next hits.
    multiplier: hit.multiplier * (buff?.multiplier ?? 1) * superEffective * crit * bonus * (hit.boon && activeBuff(state.player)?.kind === 'power' ? 1 : buffDamage(state.player)) * (state.simaPact?.playerDamage ?? 1),
    // The player's hits on enemies use the compressed chart (data/types.ts `PLAYER_HIT_LEVELS`).
    onEnemy: true,
  });
  // A spell card's segment ends at its floor: the overflow of a hit is lost (core/cards.ts); so is what passes its hold while the card floor holds.
  const hp = Math.max(Math.min(cardHpFloor(enemy), enemy.hp), enemy.hp - damage);
  if (enemy.boss && cardHolds(enemy, damage)) events.push({ type: 'cardHold', enemyId: enemy.id, pos: enemy.pos });
  // A boss takes less stagger in a bigger party (core/party.ts): four players cannot stunlock it.
  const party = partyStaggerOf(state, enemy);
  const base = poiseOf(enemy.species);
  const poise = party === 1 ? base : { hitstunScale: base.hitstunScale * party, knockbackScale: base.knockbackScale * party };
  const pushDir = normalize(sub(enemy.pos, hit.from));
  const reacted: EnemyState = {
    // A party boss notes who hurt it (core/aggro.ts; no aggro solo).
    ...noteAggroDamage(enemy.boss ? onBossDamaged(enemy, damage) : enemy, state.localId, damage),
    hp,
    alive: hp > 0,
    hitstunMs: Math.max(enemy.hitstunMs, hit.hitstunMs * poise.hitstunScale),
    // A push-less hit (a zone's tick) leaves the running knockback alone.
    knockback: hit.knockback > 0 ? scale(length(pushDir) > 0 ? pushDir : state.player.facing, hit.knockback * poise.knockbackScale) : enemy.knockback,
  };
  events.push({
    type: 'enemyHit',
    enemyId: enemy.id,
    damage,
    effectiveness,
    pos: enemy.pos,
    ...(hit.moveId && !hit.minor ? { moveId: hit.moveId } : {}),
    ...(hit.finisher ? { finisher: true } : {}),
    ...(hit.minor ? { minor: true as const } : {}),
    ...(state.player.types.includes(hit.type) ? { stab: hit.type } : {}),
  });
  // A burning or poisoning move leaves its damage over time on a survivor (a ranked chance rolls for it).
  // A Fire type is never burned, a Poison or Steel type never poisoned (data/moves.ts `DOT_IMMUNE_TYPES`): no roll, no claim.
  let dotTakes = Boolean(hit.effects?.dot && reacted.alive && !immuneToDot(hit.effects.dot, enemy.types));
  if (dotTakes && hit.effects?.dotChance !== undefined && hit.effects.dotChance < 1) {
    const roll = nextRandom(state.rng);
    state = { ...state, rng: roll.state };
    dotTakes = roll.value < hit.effects.dotChance;
  }
  // The burn and the rank effects' mark and weakening (core/rank-effects.ts) are the host's (and solo's) to keep and tick:
  // a guest rolls for the burn and sends what took with its claim (sync.ts `applyHitClaims`).
  const host = state.role !== 'guest';
  const dotted = dotTakes && host ? applyDot(reacted, hit.effects!.dot!, damage) : reacted;
  const struck = host ? markAndWeaken(dotted, hit.effects, damage) : dotted;
  if (!struck.alive) events.push({ type: 'enemyDefeated', enemyId: enemy.id });
  claim(
    state,
    enemy,
    hit,
    {
      damage,
      effectiveness,
      hitstunMs: hit.hitstunMs * poise.hitstunScale,
      knockback: struck.knockback,
      blocked: false,
      ...(dotTakes ? { dot: hit.effects!.dot! } : {}),
      ...(hit.effects?.mark ? { mark: hit.effects.mark } : {}),
      ...(hit.effects?.weaken ? { weaken: hit.effects.weaken } : {}),
      ...(hit.minor ? { minor: true as const } : {}),
    },
    events,
  );
  const dealt = onHitDealt(stokeFlashFire(breakIllusion(state.player, events), hit.type, events), enemy.hp - hp, !hit.minor && !hit.secondary && !hit.boon, tierHealing(worldDifficulty(state)).sustainPerSecond);
  const after = afterHit(hit.boon ? dealt : spendBuffHit(dealt), hit.effects, damage, enemy.hp - hp);
  let next: WorldState = {
    ...state,
    // Shell Bell heals on the HP the hit really took, and only for a direct hit (no zone tick, chain jump, split shard, rethrow or boon).
    player: hit.boon ? after : { ...after, nextHitBuff: null },
    enemies: state.enemies.map((e) => (e.id === enemy.id ? struck : e)),
  };
  // Detonation: a kill by anything but a boon's own hit bursts.
  if (!struck.alive && !hit.boon) next = detonate(next, enemy.pos);
  // Zones, split shots and chained jumps are the striker's own hits: a guest spawns them on its side and claims what they hit.
  if (!hit.effects) return next;
  // A zone left where the hit landed (embers, a toxic puddle, falling rocks).
  if (hit.effects.zone) next = zoneProjectile(next, hit.effects.zone, enemy.pos, { type: hit.type, multiplier: hit.multiplier, moveId: hit.moveId ?? 'ember' });
  // A chain: the hit jumps to the nearest other living enemy in range (once; what it carries on spawns nothing more).
  const chain = hit.effects.chain;
  if (chain) {
    const other = next.enemies
      .filter((e) => e.alive && e.id !== enemy.id && distance(e.pos, enemy.pos) <= chain.range + e.radius)
      .reduce<EnemyState | null>((best, e) => (best === null || distance(e.pos, enemy.pos) < distance(best.pos, enemy.pos) ? e : best), null);
    if (other) {
      const carried = childEffects(hit.effects);
      const { effects: _own, finisher: _finisher, ...plain } = hit;
      const jump = { ...plain, multiplier: hit.multiplier * chain.share, from: enemy.pos, source: `${hit.source}c`, minor: true, ...('boon' in chain ? { boon: true } : {}) };
      next = strikeEnemy(next, other, { ...jump, ...(carried ? { effects: carried } : {}) }, events);
    }
  }
  return next;
}

/** Melee hit test for the active frames of arc and dash moves. */
function resolveMelee(state: WorldState, move: MoveDef, action: ActionState, events: GameEvent[]): WorldState {
  const charge = chargeOf(move, action.chargeLevel);
  const stats = playerStats(state.player);
  const origin = state.player.pos;
  let current = state;
  let hitIds = action.hitIds;
  for (const enemy of state.enemies) {
    if (!enemy.alive || hitIds.includes(enemy.id)) continue;
    const offset = sub(enemy.pos, origin);
    const dist = length(offset);
    let touches = false;
    if (move.hitbox.kind === 'arc') {
      const reach = move.hitbox.range * charge.sizeMultiplier * stats.reach + enemy.radius;
      const halfArc = (move.hitbox.arcDegrees * Math.PI) / 360;
      const cosToEnemy = dist === 0 ? 1 : dot(offset, action.aimDir) / dist;
      touches = dist <= reach && (dist <= enemy.radius || cosToEnemy >= Math.cos(halfArc));
    } else if (move.hitbox.kind === 'dash') {
      touches = dist <= move.hitbox.radius * charge.sizeMultiplier * stats.reach + enemy.radius;
    }
    if (!touches) continue;
    hitIds = [...hitIds, enemy.id];
    current = strikeEnemy(
      current,
      enemy,
      {
        power: move.power,
        type: move.type,
        multiplier: charge.damageMultiplier * moveMultiplier(stats, move, action, state.player.moveRanks),
        hitstunMs: move.hitstunMs,
        knockback: move.knockback,
        from: origin,
        source: `m${action.startTick ?? state.tick}${action.hitWindow ? `w${action.hitWindow}` : ''}`,
        ...(move.bonus ? { bonus: move.bonus } : {}),
        moveId: move.id,
        ...(move.multiHit && move.multiHit > 1 && (action.hitWindow ?? 0) === move.multiHit - 1 ? { finisher: true } : {}),
        ...withEffects(move),
      },
      events,
    );
  }
  return hitIds === action.hitIds ? current : withAction(current, { ...action, hitIds, landed: true });
}

function spawnPlayerProjectile(state: WorldState, move: MoveDef, action: ActionState): WorldState {
  const hitbox = move.hitbox;
  if (hitbox.kind !== 'projectile') return state;
  const charge = chargeOf(move, action.chargeLevel);
  const stats = playerStats(state.player);
  const radius = hitbox.radius * charge.sizeMultiplier * stats.reach;
  const speed = hitbox.speed * charge.speedMultiplier;
  // A volley (Dragon Darts) leaves as that many shots side by side, each with its own id (and so its own hit claim).
  const volley = hitbox.volley ?? 1;
  const side = { x: -action.aimDir.y, y: action.aimDir.x };
  const shots = Array.from({ length: volley }, (_, i): ProjectileState => ({
    id: `p${state.nextId + i}`,
    owner: 'player',
    type: move.type,
    attackerTypes: state.player.types,
    power: move.power,
    damageMultiplier: charge.damageMultiplier * moveMultiplier(stats, move, action, state.player.moveRanks),
    pos: add(add(state.player.pos, scale(action.aimDir, PLAYER.radius + radius)), scale(side, (i - (volley - 1) / 2) * radius * 2)),
    vel: scale(action.aimDir, speed),
    radius,
    remainingMs: hitbox.lifetimeMs,
    hitstunMs: move.hitstunMs,
    knockback: move.knockback,
    hitIds: [],
    ...(move.bonus ? { bonus: move.bonus } : {}),
    ...(hitbox.boomerang ? { returnAtMs: hitbox.lifetimeMs / 2, pierce: true } : {}),
    ...(hitbox.wave ? { pierce: true, wave: true } : {}),
    // A zone never moves on nor turns back: it pierces like a wave and re-arms on its period.
    ...(hitbox.linger ? { pierce: true, wave: true, linger: hitbox.linger, lingerMs: hitbox.linger } : {}),
    ...(hitbox.homing ? { homing: hitbox.homing } : {}),
    ...withEffects(move),
    // Rank effects: a shot that splits on impact, a boomerang thrown out again.
    ...(move.split && !hitbox.wave && !hitbox.boomerang && !hitbox.linger ? { split: move.split } : {}),
    ...(move.rethrow && hitbox.boomerang ? { rethrow: { left: move.rethrow.times, share: move.rethrow.share, lifetimeMs: hitbox.lifetimeMs, dir: action.aimDir } } : {}),
    moveId: move.id,
  }));
  const projectile = shots[0]!;
  let next: WorldState = { ...state, nextId: state.nextId + volley, projectiles: [...state.projectiles, ...shots] };
  // A wave with a `line` zone leaves it along its path, each part armed as the wave goes by.
  if (move.zone?.at === 'line' && hitbox.wave) {
    const reach = (speed * hitbox.lifetimeMs) / 1000;
    const parts = Math.max(1, Math.floor(reach / (move.zone.radius * 2)));
    for (let i = 0; i < parts; i++) {
      const d = (reach * (i + 0.5)) / parts;
      const at = add(projectile.pos, scale(action.aimDir, d));
      if (!insideArena(next, at)) break;
      next = zoneProjectile(next, move.zone, at, { type: move.type, multiplier: projectile.damageMultiplier, moveId: move.id }, (move.zone.delayMs ?? 0) + (d / speed) * 1000);
    }
  }
  return next;
}

const withAction = (state: WorldState, action: ActionState | null): WorldState => ({
  ...state,
  player: { ...state.player, action },
});

const confineToArena = (state: WorldState, pos: Vec2, radius: number, solid = true): Vec2 =>
  confineCircle(state.arena, pos, radius, solid);

/** Multi-hit moves: which part of the active window `action` is in; a new part may hit everyone again. */
function withHitWindow(move: MoveDef, action: ActionState, actionTime: number): ActionState {
  if (!move.multiHit || move.multiHit < 2) return action;
  const part = (move.activeMs * actionTime) / move.multiHit;
  const window = Math.min(move.multiHit - 1, Math.floor(action.phaseMs / part));
  return window === (action.hitWindow ?? 0) ? action : { ...action, hitWindow: window, hitIds: [] };
}

/** Runs the active-phase work of a move for `ms` of time inside the active window. */
function runActive(state: WorldState, move: MoveDef, active: ActionState, ms: number, events: GameEvent[]): WorldState {
  const action = withHitWindow(move, active, playerStats(state.player).actionTime);
  let current = action === active ? state : withAction(state, action);
  if (move.hitbox.kind === 'dash' && ms > 0) {
    const stepDistance = (move.hitbox.distance * ms) / (move.activeMs * playerStats(current.player).actionTime);
    const pos = confineToArena(current, add(current.player.pos, scale(action.aimDir, stepDistance)), PLAYER.radius);
    current = { ...current, player: { ...current.player, pos } };
  }
  return move.hitbox.kind === 'projectile' || move.hitbox.kind === 'self' ? current : resolveMelee(current, move, action, events);
}

/** Advances the current move: charge while held, then wind-up, active and recovery. */
function advanceAction(state: WorldState, input: PlayerInput, dtMs: number, events: GameEvent[]): WorldState {
  let action = state.player.action;
  if (!action) return state;
  const move = playerMove(state.player, action.moveId);
  let current = state;

  if (action.phase === 'charging') {
    const maxHold = move.charge?.at(-1)?.holdMs ?? 0;
    const chargeMs = Math.min(maxHold, action.chargeMs + dtMs);
    const aimDir = aimDirection(state, input, action.mouseAim);
    if (input.slots[action.slotIndex]) {
      return withAction(current, { ...action, chargeMs, chargeLevel: chargeLevelFor(move, chargeMs), aimDir });
    }
    action = { ...action, phase: 'windup', phaseMs: 0, chargeMs, chargeLevel: chargeLevelFor(move, chargeMs), aimDir };
    events.push({ type: 'moveReleased', moveId: move.id, chargeLevel: action.chargeLevel });
    return withAction(current, action);
  }

  let remaining = dtMs;
  const actionTime = playerStats(state.player).actionTime;
  while (action && remaining > 0) {
    const duration = phaseDuration(move, action.phase, actionTime);
    const take = Math.min(remaining, duration - action.phaseMs);
    if (action.phase === 'active') {
      current = runActive(withAction(current, action), move, action, take, events);
      action = current.player.action!;
    }
    action = { ...action, phaseMs: action.phaseMs + take };
    remaining -= take;
    if (action.phaseMs >= duration) {
      const next: ActionPhase | null = NEXT_PHASE[action.phase];
      if (next === null) {
        // A finished melee move that struck nothing feeds Stomping Tantrum.
        if (move.hitbox.kind !== 'projectile' && move.hitbox.kind !== 'self') current = { ...current, player: { ...current.player, lastMoveMissed: !action.landed } };
        action = null;
        break;
      }
      action = { ...action, phase: next, phaseMs: 0 };
      if (next === 'active') current = spawnPlayerProjectile(current, move, action);
      // A boost move takes hold as its active phase starts.
      if (next === 'active' && move.buff) current = { ...current, player: castBuff(payHpCost(current.player, move), move, events) };
      // Rank effects: a heal as the move takes hold; an aftershock (or the wisps) around the player as its active phase ends.
      if (next === 'active' && move.heal) current = { ...current, player: healOnUse(current.player, move) };
      if (next === 'recovery' && move.zone?.at === 'self') {
        current = zoneProjectile(current, move.zone, current.player.pos, { type: move.type, multiplier: moveMultiplier(playerStats(current.player), move, action, current.player.moveRanks), moveId: move.id });
      }
    }
  }
  return withAction(current, action);
}

function updatePlayerAction(state: WorldState, input: PlayerInput, dtMs: number, events: GameEvent[]): WorldState {
  const wasIdle = !state.player.action;
  // Cooldowns and boost buffs run on the player's clock (no slow-mo).
  const ticked = refillDrain(tickWard(tickBoosts(state.player, dtMs), dtMs), dtMs);
  let current = tryStartAction(ticked === state.player ? state : { ...state, player: ticked }, input, events);
  // A move started this tick begins counting from the next tick.
  if (!(wasIdle && current.player.action)) current = advanceAction(current, input, dtMs, events);
  const slotsHeld = current.player.loadout.map((_, i) => Boolean(input.slots[i]));
  return { ...current, player: { ...current.player, slotsHeld } };
}

/** Outside the map or, on tiled floors, in a wall (what a bouncing shot reflects off). */
const outsideWalls = (state: WorldState, pos: Vec2) =>
  pos.x < 0 || pos.y < 0 || pos.x > state.arena.width || pos.y > state.arena.height || Boolean(state.arena.tiles && wallAt(state.arena.tiles, pos));

/** On a `cover` block (the arena pillars): it stops every shot. */
const inCover = (state: WorldState, pos: Vec2) => (state.arena.obstacles ?? []).some((o) => o.cover === true && insideRect(pos, o));

/** Inside the map and, on tiled floors, not in a wall: projectiles die on walls (and on `cover` blocks, the arena pillars). */
const insideArena = (state: WorldState, pos: Vec2) => !outsideWalls(state, pos) && !inCover(state, pos);

/** An enemy shot's kinematics (core/kinematics.ts) over `ms`: its curve, acceleration and cap. */
function driveKin(p: ProjectileState, ms: number): ProjectileState {
  if (!p.kin) return p;
  const driven = driveShot(p.vel, p.kin, ms);
  return { ...p, vel: driven.vel, kin: driven.kin };
}

/** An enemy shot that bends (Duskull's wisp) turns its velocity towards the nearest present player, at most `degPerSec`. */
function steerShot(state: WorldState, p: ProjectileState, ms: number): ProjectileState {
  if (!p.steer || p.owner !== 'enemy') return p;
  const left = p.steer.ms - ms;
  const target = presentPlayers(state).reduce<Vec2 | null>((best, c) => (best === null || distance(c.pos, p.pos) < distance(best, p.pos) ? c.pos : best), null);
  const { steer: _done, ...straight } = p;
  if (!target) return left > 0 ? { ...p, steer: { ...p.steer, ms: left } } : straight;
  const speed = length(p.vel);
  const dir = rotateToward(normalize(p.vel), sub(target, p.pos), (p.steer.degPerSec * Math.PI * ms) / 180000);
  const vel = scale(dir, speed);
  return left > 0 ? { ...p, vel, steer: { ...p.steer, ms: left } } : { ...straight, vel };
}

/** The move's hit effects as an optional field (moves without any add nothing). */
function withEffects(move: MoveDef): { effects?: HitEffects } {
  const effects = { ...hitEffects(move), ...rankHitEffects(move) };
  return Object.keys(effects).length > 0 ? { effects } : {};
}

/** A homing player shot (Swift) turns towards the nearest living enemy, at most `homing` degrees per second. */
function homeShot(state: WorldState, p: ProjectileState, ms: number): ProjectileState {
  if (!p.homing || p.owner !== 'player') return p;
  const target = state.enemies.filter((e) => e.alive && !p.hitIds.includes(e.id)).reduce<Vec2 | null>((best, e) => (best === null || distance(e.pos, p.pos) < distance(best, p.pos) ? e.pos : best), null);
  if (!target) return p;
  const dir = rotateToward(normalize(p.vel), sub(target, p.pos), (p.homing * Math.PI * ms) / 180000);
  return { ...p, vel: scale(dir, length(p.vel)) };
}

/** A lingering zone (Fire Spin) forgets what it hit every `linger` ms, so it can hit it again. */
function rearmZone(p: ProjectileState, ms: number): ProjectileState {
  if (!p.linger || p.lingerMs === undefined) return p;
  const lingerMs = p.lingerMs - ms;
  return lingerMs > 0 ? { ...p, lingerMs } : { ...p, lingerMs: lingerMs + p.linger, hitIds: [] };
}

/** A ranked boomerang back home (Bonemerang ++): thrown out again from the player along the first throw, weaker; null when it has no throws left. */
function rethrown(p: ProjectileState, from: Vec2): ProjectileState | null {
  const again = p.rethrow;
  if (!again || again.left <= 0) return null;
  const { rethrow: _spent, ...plain } = p;
  return {
    ...plain,
    id: `${p.id}t`,
    pos: from,
    vel: scale(again.dir, length(p.vel)),
    remainingMs: again.lifetimeMs,
    returnAtMs: again.lifetimeMs / 2,
    hitIds: [],
    damageMultiplier: p.damageMultiplier * again.share,
    secondary: true,
    ...(again.left > 1 ? { rethrow: { ...again, left: again.left - 1 } } : {}),
  };
}

/** Moves projectiles (enemy ones at the slow-mo time scale), resolves hits and expiry. */
function updateProjectiles(state: WorldState, dtMs: number, events: GameEvent[]): WorldState {
  let current = state;
  const survivors: ProjectileState[] = [];
  for (const projectile of state.projectiles) {
    const ms = dtMs * (projectile.owner === 'enemy' ? enemyTimeScale(state) : 1);
    const steered = driveKin(rearmZone(homeShot(current, steerShot(current, projectile, ms), ms), ms), ms);
    let moved: ProjectileState | null = {
      ...steered,
      pos: add(projectile.pos, scale(steered.vel, ms / 1000)),
      remainingMs: projectile.remainingMs - ms,
    };
    // A bouncing shot (core/kinematics.ts) reflects off the arena edge and wall tiles while it has bounces left; cover still stops it.
    if (moved.remainingMs > 0 && moved.kin && moved.kin.bounces > 0 && !insideArena(current, moved.pos) && !inCover(current, moved.pos)) {
      const bounced = bounceOff(projectile.pos, moved.pos, moved.vel, (p) => outsideWalls(current, p));
      if (bounced) moved = { ...moved, pos: bounced.pos, vel: bounced.vel, kin: { ...moved.kin, bounces: moved.kin.bounces - 1 } };
    }
    if (moved.remainingMs <= 0 || !insideArena(current, moved.pos)) {
      // A ranked boomerang that ran out on its way home is thrown again all the same.
      const again = moved.owner === 'player' && moved.returnAtMs === undefined ? rethrown(moved, current.player.pos) : null;
      if (again) survivors.push(again);
      continue;
    }
    // A zone not armed yet (an aftershock's moment, a flame line before the wave passes) hits nothing.
    if (moved.armMs !== undefined) {
      const armMs = moved.armMs - ms;
      const { armMs: _armed, ...armed } = moved;
      if (armMs > 0) {
        survivors.push({ ...moved, armMs });
        continue;
      }
      moved = armed;
    }
    if (moved.returnAtMs !== undefined && moved.remainingMs <= moved.returnAtMs) {
      // A boomerang turns back and may hit everything again on the way home.
      const { returnAtMs: _turned, ...rest } = moved;
      moved = { ...rest, vel: scale(moved.vel, -1), hitIds: [] };
    }
    // A boomerang past its turn (a wave pierces too, but never turns).
    const returning = Boolean(moved.pierce) && !moved.wave && moved.returnAtMs === undefined;
    if (returning && moved.owner === 'player') {
      // On the way home a boomerang steers to where the player is now, and is caught on reaching them.
      const home = sub(current.player.pos, moved.pos);
      if (length(home) <= PLAYER.radius + moved.radius) {
        // A ranked boomerang (Bonemerang ++) is thrown out again along the first throw, weaker.
        const again = rethrown(moved, current.player.pos);
        if (again) survivors.push(again);
        continue;
      }
      moved = { ...moved, vel: scale(normalize(home), length(moved.vel)) };
    }

    if (moved.owner === 'player') {
      const target = current.enemies.find(
        (e) => e.alive && !moved!.hitIds.includes(e.id) && distance(e.pos, moved!.pos) <= e.radius + moved!.radius,
      );
      if (target) {
        current = strikeEnemy(
          current,
          target,
          {
            power: moved.power,
            type: moved.type,
            multiplier: moved.damageMultiplier,
            hitstunMs: moved.hitstunMs,
            knockback: moved.knockback,
            from: moved.pos,
            // A lingering zone hits again every `linger` ms: each tick is its own claim (the time left tells them apart).
            source: returning ? `${moved.id}r` : moved.linger ? `${moved.id}@${Math.round(moved.remainingMs)}` : moved.id,
            ...(moved.bonus ? { bonus: moved.bonus } : {}),
            ...(moved.moveId ? { moveId: moved.moveId } : {}),
            ...(moved.effects ? { effects: moved.effects } : {}),
            ...(moved.zone ? { minor: true } : {}),
            ...(moved.secondary ? { secondary: true } : {}),
            ...(moved.boon ? { boon: true } : {}),
          },
          events,
        );
        // A split shot bursts into smaller ones past its target (a guest's too: their hits are its claims).
        if (moved.split && !moved.pierce) current = splitShots(current, moved, target.pos, normalize(moved.vel), target.id);
        moved = moved.pierce ? { ...moved, hitIds: [...moved.hitIds, target.id] } : null;
      }
    } else if (!moved.hitIds.includes(PLAYER_ID) && distance(current.player.pos, moved.pos) <= PLAYER.radius + moved.radius) {
      const { damage } = computeDamage({
        power: moved.power,
        moveType: moved.type,
        attackerTypes: moved.attackerTypes,
        defenderTypes: current.player.types,
        multiplier: moved.damageMultiplier,
      });
      const from = sub(moved.pos, scale(normalize(moved.vel), moved.radius + PLAYER.radius));
      // A perilous shot can be countered (core/counter.ts): its shooter, as this peer can tell it, takes the hit back.
      const shooter = moved.pierceRoll ? shotShooter(moved, current.enemies) : null;
      const counter = moved.pierceRoll && length(moved.vel) > 0 ? { counter: shooter ? { attackerId: shooter.id } : {} } : {};
      const landed = landHitOnPlayer(current, { damage, type: moved.type, from, ...(moved.pierceRoll ? { pierceRoll: true } : {}), ...counter }, events);
      current = landed.state;
      // A cursed shot (Yamask's) that hurt slows this player's stamina recharge for a while.
      if (landed.outcome === 'hurt' && moved.curseMs) current = { ...current, player: cursePlayer(current.player, moved.curseMs) };
      // Rolled through: the projectile keeps flying; otherwise it is spent (a countered one too).
      const dodged = landed.outcome === 'dodged' || landed.outcome === 'perfectDodge';
      // A guest remembers the host's shot it spent, so the next snapshot does not bring it back (sync.ts).
      if (!dodged && current.role === 'guest') current = { ...current, spentShots: [...(current.spentShots ?? []), moved.id] };
      moved = dodged ? { ...moved, hitIds: [...moved.hitIds, PLAYER_ID] } : null;
    }
    if (moved) survivors.push(moved);
  }
  // Shots and zones spawned by this step's hits (rank effects) join from the next step.
  const spawned = current.projectiles.slice(state.projectiles.length).filter((p) => p.owner === 'player');
  return { ...current, projectiles: spawned.length > 0 ? [...survivors, ...spawned] : survivors };
}

/**
 * The counterstep's hit (core/counter.ts): every enemy owed one (a perilous
 * shot or strike countered this step or the last) is staggered and struck
 * like a perfect dodge's reward, in the player's first type. A guest's is a
 * claim like any of its hits; an enemy already down is owed nothing.
 */
function strikeCountered(state: WorldState, events: GameEvent[]): WorldState {
  if (!state.counterDue || state.counterDue.length === 0) return state;
  let current: WorldState = { ...state, counterDue: undefined };
  for (const [i, id] of state.counterDue.entries()) {
    const enemy = current.enemies.find((e) => e.id === id && e.alive);
    if (!enemy) continue;
    current = strikeEnemy(
      current,
      enemy,
      {
        power: COUNTER.power,
        type: current.player.types[0] ?? 'normal',
        multiplier: TUNING.perfectDodge.damageMultiplier,
        hitstunMs: COUNTER.staggerMs,
        knockback: COUNTER.knockback,
        from: current.player.pos,
        source: `counter${state.tick}.${i}`,
        // Keen counter: the counterstep also jumps.
        ...(holdsBoon(current.player, 'keen-counter') ? { effects: { chain: { ...BOON_MECHANICS.counter.chain, boon: true as const } } } : {}),
      },
      events,
    );
  }
  const { counterDue: _done, ...rest } = current;
  return rest;
}

/** Ticks enemy stagger and eases out knockback, at the enemy time scale. */
function updateEnemyReactions(state: WorldState, dtMs: number): WorldState {
  const ms = dtMs * enemyTimeScale(state);
  const fraction = 1 - (1 - COMBAT.knockbackPerTick) ** (ms / FIXED_DT_MS);
  const enemies = state.enemies.map((enemy) => {
    if (enemy.hitstunMs <= 0 && length(enemy.knockback) === 0) return enemy;
    // Capped (a guest's wire claim too) and swept: a heavy push meets the first wall instead of tunnelling through it.
    const total = length(enemy.knockback);
    const knockback = total > COMBAT.maxKnockbackPx ? scale(enemy.knockback, COMBAT.maxKnockbackPx / total) : enemy.knockback;
    const push = scale(knockback, fraction);
    const rest = sub(knockback, push);
    return {
      ...enemy,
      hitstunMs: Math.max(0, enemy.hitstunMs - ms),
      pos: sweepCircle(state.arena, enemy.pos, push, enemy.radius, !floatsOf(enemy.species)),
      knockback: length(rest) < 0.05 ? vec(0, 0) : rest,
    };
  });
  return { ...state, enemies };
}

/**
 * Player move state machine, hit detection, projectiles and enemy hit reactions for one step.
 * A guest leaves enemy reactions (stagger, knockback) to the host's snapshots.
 */
export function updateCombat(state: WorldState, input: PlayerInput, dtMs: number, events: GameEvent[]): WorldState {
  // Ember trail (an altar boon) follows the roll the player step just moved.
  let current = emberTrail(updatePlayerAction(state, input, dtMs, events), dtMs);
  current = updateProjectiles(current, dtMs, events);
  current = strikeCountered(current, events);
  // Burns and poisons tick on the host, like the rest of the enemies' reactions.
  // ...and so do the rank effects' marks and weakenings.
  return current.role === 'guest' ? current : tickRankStatus(tickDots(updateEnemyReactions(current, dtMs), dtMs, events), dtMs, events);
}
