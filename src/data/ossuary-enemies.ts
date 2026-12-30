import type { GastlyDef } from './enemies';
import type { DasherDef, RollerDef } from './swamp-enemies';

/*
 * The Frozen Ossuary's enemies (odd/tasks/frozen-ossuary.md S3, docs/gdd.md
 * §3). They move the way its floor does: what slides down a lane does not
 * stop where it means to. Same souls contract as the rest (a telegraph that
 * shows the strike, a locked aim, an opening after it), on state machines the
 * game already has: the roller and the dasher (core/swamp-brains.ts) and the
 * caster (core/enemies.ts). Hard tricks: data/ossuary-tricks.ts. Values are
 * provisional.
 */

/** Snorunt: tucks its legs in and slides down a lane on its belly, bouncing off the first wall; comes in twos and threes. */
export const SNORUNT: RollerDef = {
  kind: 'roller',
  poise: { hitstunScale: 1.2, knockbackScale: 1.4 },
  aggroRange: 600,
  walkSpeed: 62,
  engageRange: 190,
  telegraphMs: 750,
  lockMs: 300,
  rollMs: 1000,
  rollSpeed: 265,
  bounces: 1,
  attack: { power: 30, type: 'ice' },
  recoverMs: 1150,
  cooldownMs: 1500,
};

/** Glalie, Snorunt's evolution: a boulder of ice that takes two walls to stop and sheds slow slivers off each one, slower to start and hard to push. */
export const GLALIE: RollerDef = {
  kind: 'roller',
  poise: { hitstunScale: 0.4, knockbackScale: 0.4 },
  aggroRange: 620,
  walkSpeed: 48,
  engageRange: 230,
  telegraphMs: 900,
  lockMs: 320,
  rollMs: 1500,
  rollSpeed: 285,
  bounces: 2,
  shards: { count: 5, shot: { power: 20, type: 'ice', move: 'ice-beam', speed: 95, radius: 5, lifetimeMs: 1500 } },
  // No heavier than Snorunt's: Rowlet takes four times ice (TUNING.roster.maxHitShare).
  attack: { power: 30, type: 'ice' },
  recoverMs: 1500,
  cooldownMs: 1700,
};

/** Sneasel: circles at the edge of sight, then cuts past down a locked lane and leaves slivers of ice behind it (do not roll along its lane). */
export const SNEASEL: DasherDef = {
  kind: 'dasher',
  poise: { hitstunScale: 1, knockbackScale: 1.1 },
  aggroRange: 660,
  walkSpeed: 112,
  circleRange: 150,
  engageRange: 150,
  telegraphMs: 580,
  lockMs: 220,
  dashMs: 260,
  dashDistance: 220,
  attack: { power: 36, type: 'dark' },
  smoke: { everyPx: 70, puff: { power: 16, type: 'ice', radius: 14, lifetimeMs: 2200 } },
  recoverMs: 950,
  cooldownMs: 1700,
};

/** Weavile, Sneasel's evolution: the cut comes back on every tier. */
export const WEAVILE: DasherDef = {
  kind: 'dasher',
  poise: { hitstunScale: 0.7, knockbackScale: 0.7 },
  aggroRange: 680,
  walkSpeed: 118,
  circleRange: 160,
  engageRange: 165,
  telegraphMs: 560,
  lockMs: 220,
  dashMs: 250,
  dashDistance: 240,
  attack: { power: 44, type: 'dark' },
  smoke: { everyPx: 65, puff: { power: 18, type: 'ice', radius: 15, lifetimeMs: 2400 } },
  returnDash: { telegraphMs: 380 },
  recoverMs: 1150,
  cooldownMs: 1600,
};

/** Cryogonal: drifts over everything and lets go of a snowflake, six slow points that brake and hang where they stop: ground taken from you for a while. */
export const CRYOGONAL: GastlyDef = {
  kind: 'caster',
  poise: { hitstunScale: 0.8, knockbackScale: 0.8 },
  floats: true,
  aggroRange: 640,
  speed: 42,
  minDistance: 120,
  maxDistance: 220,
  telegraphMs: 850,
  castMs: 300,
  recoverMs: 800,
  cooldownMs: 2600,
  projectile: { power: 34, type: 'ice', move: 'ice-beam', speed: 150, radius: 7, lifetimeMs: 2600, kin: { accel: -90, stop: true } },
  ring: { count: 6 },
};

/** Spiritomb: a cracked keystone among the bones until someone comes close; then a slow, heavy wisp that follows and curses the roll's recharge. */
export const SPIRITOMB: GastlyDef = {
  kind: 'caster',
  poise: { hitstunScale: 0.4, knockbackScale: 0.2 },
  aggroRange: 620,
  speed: 26,
  minDistance: 60,
  maxDistance: 200,
  telegraphMs: 850,
  castMs: 300,
  recoverMs: 900,
  cooldownMs: 2300,
  projectile: { power: 42, type: 'ghost', move: 'hex', speed: 88, radius: 8, lifetimeMs: 4200, steer: { degPerSec: 45, ms: 1600 }, curse: { ms: 3500, regen: 0.45 } },
  disguise: { wakeRadius: 78, wakeMs: 550 },
};
