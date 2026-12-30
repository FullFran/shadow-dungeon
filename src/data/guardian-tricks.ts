import { AEGISLASH_CARDS_HARD, AEGISLASH_CARDS_NIGHTMARE, AEGISLASH_CARDS_NORMAL } from './aegislash-cards';
import { DECIDUEYE_CARDS_HARD, DECIDUEYE_CARDS_NIGHTMARE, DECIDUEYE_CARDS_NORMAL } from './decidueye-cards';
import type { Trick } from './forest-tricks';
import { HOSTED_FIGHTS } from './hosted-cards';
import { OSSUARY_FIGHTS } from './ossuary-cards';
import { STORY_BOSSES, STORY_FIGHTS } from './story/bosses';
import { bandFight, type CardFightDef } from './cards';
import { NIGHTMARE_CARD_HP, NIGHTMARE_ECHO_CARD_HP } from './nightmare-band';
import type { SpeciesId } from './species';

/**
 * The guardians as spell-card fights (data/cards.ts, core/cards.ts): from
 * Normal on, each tier patches in its own card list (core/tricks.ts
 * `behaviourFor` applies them in order, the hardest reached wins). Easy keeps
 * the shipped fights untouched. The six hosted bosses (data/hosted-cards.ts)
 * opt in the same way.
 */
/** A hosted boss's three fights as tricks (Normal, Hard, Nightmare; data/hosted-cards.ts). */
const hosted = ([normal, hard, nightmare]: readonly [CardFightDef, CardFightDef, CardFightDef]): readonly Trick[] => [
  { minDifficulty: 'normal', patch: { spellCards: normal } },
  { minDifficulty: 'hard', patch: { spellCards: hard } },
  { minDifficulty: 'nightmare', patch: { spellCards: nightmare } },
];

/** A Senda boss (data/story/kit.ts) or an Ossuary one (data/ossuary-cards.ts): its Normal, Hard and Nightmare fights as tricks (Easy is its behaviour's own). */
const story = ([, normal, hard, nightmare]: readonly [CardFightDef, CardFightDef, CardFightDef, CardFightDef]): readonly Trick[] => hosted([normal, hard, nightmare]);

const AUTHORED: Partial<Record<SpeciesId, readonly Trick[]>> = {
  sableye: hosted(HOSTED_FIGHTS.sableye),
  trevenant: hosted(HOSTED_FIGHTS.trevenant),
  lanturn: hosted(HOSTED_FIGHTS.lanturn),
  dhelmise: hosted(HOSTED_FIGHTS.dhelmise),
  salazzle: hosted(HOSTED_FIGHTS.salazzle),
  nihilego: hosted(HOSTED_FIGHTS.nihilego),
  'ossuary-mightyena': story(OSSUARY_FIGHTS['ossuary-mightyena']),
  'ossuary-froslass': story(OSSUARY_FIGHTS['ossuary-froslass']),
  aegislash: [
    { minDifficulty: 'normal', patch: { spellCards: AEGISLASH_CARDS_NORMAL } },
    { minDifficulty: 'hard', patch: { spellCards: AEGISLASH_CARDS_HARD } },
    { minDifficulty: 'nightmare', patch: { spellCards: AEGISLASH_CARDS_NIGHTMARE } },
  ],
  // The starters' Sendas' shadows and wounds: their Normal, Hard and Nightmare fights.
  ...Object.fromEntries(STORY_BOSSES.map((b) => [b.id, story(STORY_FIGHTS[b.id])])),
  decidueye: [
    { minDifficulty: 'normal', patch: { spellCards: DECIDUEYE_CARDS_NORMAL } },
    { minDifficulty: 'hard', patch: { spellCards: DECIDUEYE_CARDS_HARD } },
    { minDifficulty: 'nightmare', patch: { spellCards: DECIDUEYE_CARDS_NIGHTMARE } },
  ],
};

/** A Nightmare trick's fight with the card HP band applied (data/nightmare-band.ts); every other trick as authored. */
const banded = (t: Trick): Trick => {
  const fight = 'spellCards' in t.patch ? t.patch.spellCards : undefined;
  return t.minDifficulty === 'nightmare' && fight ? { ...t, patch: { ...t.patch, spellCards: bandFight(fight, NIGHTMARE_CARD_HP, NIGHTMARE_ECHO_CARD_HP) } as Trick['patch'] } : t;
};

/** Every card boss (a new one included, by being here) plays its Nightmare fight inside the band. */
export const GUARDIAN_TRICKS: Partial<Record<SpeciesId, readonly Trick[]>> = Object.fromEntries(Object.entries(AUTHORED).map(([species, tricks]) => [species, tricks!.map(banded)]));
