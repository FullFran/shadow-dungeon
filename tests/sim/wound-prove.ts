import { afterEach, describe, expect, it } from 'vitest';
import type { ChallengeLine } from '../../src/data/dungeons';
import { OATH_TIERS, type Difficulty } from '../../src/data/difficulty';
import { cardWorld, FIGHT_SEEDS, fightIn, proofFailures, proveCard, solveFight, startsOf, woundOnTier, WOUND_BOSSES, type BossCase } from '../../src/sim/prove';

/**
 * The Sendas' wounds are beatable (docs/story-quests.md, docs/gdd.md
 * "Garantía de que todo se puede pasar"): the same proof `npm run prove`
 * runs on the guardians, searched live here instead of read from the stored
 * witnesses. Every card of every wound on every tier (Easy too: a wound
 * fights with cards on every tier), from every start, is got through without
 * a hit, with punish windows and the tier's kill margin, at the level of the
 * road that tier walks. A wound is the last boss of a Senda: a challenge
 * whose last arena holds a `-wound` species, so a new line's wound is
 * covered by being in the data. The shards (wound-prove*.test.ts) split the
 * lines across workers.
 */
export const WOUNDS: readonly (BossCase & { line: ChallengeLine })[] = WOUND_BOSSES;

const TIERS: readonly Difficulty[] = OATH_TIERS;

const onTier = woundOnTier;

/** Proves the wounds of `lines`. */
export function proveWounds(lines: readonly ChallengeLine[]): void {
  describe(`the wounds are beatable (${lines.join(', ')})`, () => {
    // Back-to-back synchronous proofs never let the worker read its RPC replies ("Timeout calling onTaskUpdate" once a file runs past 60 s): yield a macrotask after each.
    afterEach(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
    for (const w of WOUNDS.filter((x) => lines.includes(x.line))) {
      for (const tier of TIERS) {
        const fight = fightIn(cardWorld(w, tier, 0), w.species)!;
        fight.cards.forEach((card, index) => {
          it(`${w.species} ${tier} ${card.id}: survivable from every start, with punish windows and its kill margin`, () => {
            const proof = proveCard(onTier(w, tier), tier, index, startsOf(w));
            expect(proof.starts).toBeGreaterThanOrEqual(3);
            expect(proofFailures([proof]), JSON.stringify(proofFailures([proof]))).toEqual([]);
          }, 300_000);
        });
      }
      // One test per seed: a single long synchronous test starves the worker's RPC ("Timeout calling onTaskUpdate").
      for (const tier of ['nightmare', 'lunatic'] as const) for (const seed of FIGHT_SEEDS) {
        it(`${w.species} ${tier}: the solver bot clears the whole fight without a hit (seed ${seed})`, () => {
          expect(solveFight(onTier(w, tier), tier, seed).cleared).toBe(true);
        }, 600_000);
      }
    }
  });
}
