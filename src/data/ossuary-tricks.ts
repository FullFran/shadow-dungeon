import type { Trick } from './forest-tricks';
import { CRYOGONAL, GLALIE, SNEASEL, SNORUNT, WEAVILE } from './ossuary-enemies';
import type { SpeciesId } from './species';

/**
 * Frozen Ossuary difficulty hooks (docs/gdd.md §9), applied by core/tricks.ts
 * `behaviourFor` once the run's tier reaches `minDifficulty`: every enemy
 * gets one extra trick on hard. Easy and normal play the data as written.
 */
export const OSSUARY_TRICKS: Partial<Record<SpeciesId, readonly Trick[]>> = {
  // One more wall before they stop.
  snorunt: [{ minDifficulty: 'hard', patch: { bounces: SNORUNT.bounces + 1 } }],
  glalie: [{ minDifficulty: 'hard', patch: { bounces: GLALIE.bounces + 1 } }],
  // The cut comes back; Weavile's leaves its ice closer together.
  sneasel: [{ minDifficulty: 'hard', patch: { returnDash: { telegraphMs: 400 } } }],
  weavile: [{ minDifficulty: 'hard', patch: { smoke: { ...WEAVILE.smoke, everyPx: Math.round(SNEASEL.smoke.everyPx * 0.65) } } }],
  // A second snowflake, turned half a step.
  cryogonal: [{ minDifficulty: 'hard', patch: { ring: { ...CRYOGONAL.ring!, waves: 2, waveGapMs: 260 } } }],
  // A second wisp part way into the cast.
  spiritomb: [{ minDifficulty: 'hard', patch: { secondBall: { minDifficulty: 'hard', delayMs: 240 } } }],
};
