/**
 * The Frozen Ossuary's floor hazards (docs/gdd.md §3, Osario Helado).
 * Provisional values.
 */

/**
 * Ice sheets (core/ice.ts): patches of a floor where a walk keeps its
 * momentum. Pressing a direction turns the glide little by little; letting go
 * lets it run on. A roll keeps its own line, and what is left of it glides.
 * Ice types walk on it as on stone.
 */
export const ICE = {
  /** Chance that a room (never the start room) holds a sheet. */
  roomChance: 0.6,
  /** Time to go from a standstill to (nearly) full speed, or to turn around: the glide closes this share of the gap per second. */
  gripPerSecond: 2.6,
  /** With no direction held the glide fades this much per second (slower than it turns). */
  fadePerSecond: 1.3,
  /** Under this speed (px/s) the glide is over. */
  stopSpeed: 6,
} as const;

/**
 * The cold (core/ice.ts): standing still on the Ossuary's floors lets it in.
 * After `graceMs` of stillness it bites a little at a time, and never takes
 * the last HP; walking, rolling or attacking shakes it off `thawRate` times
 * faster than it came. Ice types do not feel it.
 */
export const COLD = {
  graceMs: 3500,
  tickMs: 900,
  tickFraction: 0.025,
  thawRate: 4,
} as const;
