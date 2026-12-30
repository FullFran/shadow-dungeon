import { describe, expect, it } from 'vitest';
import { behaviourFor } from '../../src/core/tricks';
import { CHALLENGES, dungeonById } from '../../src/data/dungeons';
import { expectedLevel } from '../../src/core/fairness';
import { patternParts } from '../../src/core/danmaku';
import type { CardFightDef } from '../../src/data/cards';
import { DIFFICULTIES, OATH_TIERS, atLeast, isRunTier } from '../../src/data/difficulty';
import { ENEMY_SHOT_CAP, type DanmakuPattern } from '../../src/data/enemies';
import { GUARDIAN_TRICKS } from '../../src/data/guardian-tricks';
import type { SpeciesId } from '../../src/data/species';

const BOSSES = Object.keys(GUARDIAN_TRICKS) as SpeciesId[];
const fightOf = (s: SpeciesId, d: 'nightmare' | 'lunatic'): CardFightDef => (behaviourFor(s, d) as { spellCards: CardFightDef }).spellCards;

/** Shots a pattern fires per second of its window (0 for a melee or a mark). */
const perSecond = (p: DanmakuPattern): number => {
  const parts = patternParts(p);
  if (!parts) return 0;
  const q = p as unknown as Record<string, number>;
  const each = p.kind === 'rings' || p.kind === 'closing' ? q.perRing! - q.gap! : (q.arms ?? q.perFan ?? q.count ?? q.orbs ?? q.lines ?? 1) * (q.perVolley ?? 1);
  return (each * 1000) / parts.every;
};

describe('the Lunatic tier', () => {
  it('is an oath tier above Nightmare, never a run tier', () => {
    expect(OATH_TIERS.at(-1)).toBe('lunatic');
    expect(DIFFICULTIES).not.toContain('lunatic');
    expect(isRunTier('lunatic')).toBe(false);
    expect(atLeast('lunatic', 'nightmare')).toBe(true);
    expect(atLeast('nightmare', 'lunatic')).toBe(false);
  });

  it('is fought at the level of a Nightmare run', () => {
    expect(expectedLevel('frozen-ossuary', 10, 'lunatic')).toBe(expectedLevel('frozen-ossuary', 10, 'nightmare'));
    // A Senda's chapter I boss keeps its own road (Nightmare's run walks chapter III's).
    for (const c of CHALLENGES.filter((d) => d.roads)) {
      const three = c.roads!.nightmare;
      expect(expectedLevel(three, dungeonById(three).plan.length, 'lunatic')).toBe(expectedLevel(three, dungeonById(three).plan.length, 'nightmare'));
      expect(expectedLevel(c.id, 3, 'lunatic')).toBeGreaterThan(1);
    }
  });

  it.each(BOSSES)('%s plays its Nightmare cards, each one harder', (boss) => {
    const night = fightOf(boss, 'nightmare');
    const lunatic = fightOf(boss, 'lunatic');
    expect(lunatic.cards.map((c) => c.id)).toEqual(night.cards.map((c) => c.id));
    expect(lunatic.maxShots).toBeLessThanOrEqual(ENEMY_SHOT_CAP);
    let harder = 0;
    lunatic.cards.forEach((card, i) => {
      card.steps.forEach((step, k) => {
        const before = night.cards[i]!.steps[k]!;
        expect(perSecond(step.pattern)).toBeGreaterThanOrEqual(perSecond(before.pattern));
        if ('shot' in step.pattern && 'shot' in before.pattern && step.pattern.shot.speed > before.pattern.shot.speed) harder++;
      });
    });
    // A hosted boss's own moves are the ones that change.
    if (harder === 0) expect(behaviourFor(boss, 'lunatic')).not.toEqual(behaviourFor(boss, 'nightmare'));
  });
});
