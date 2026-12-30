import type { CardFightDef, CardStepDef, SpellCardDef } from './cards';
import { ENEMY_SHOT_CAP, type DanmakuPattern, type DanmakuShot, type EnemyDef } from './enemies';
import { LUNATIC_CARD_HP, LUNATIC_EASE } from './lunatic-band';

/**
 * Lunatic (issue #68, odd/tasks/frozen-ossuary.md S9): every card boss plays
 * its Nightmare fight through one rule instead of a fifth hand-written list:
 * denser volleys, faster shots, less time between them, narrower lanes and
 * less rest between moves. The openings after a move stay whole (a fight with
 * no openings is long, not hard), and the ways through stay the pattern's own,
 * so what a player learnt on Nightmare still reads. The proof (src/sim/prove.ts) walks every card; one
 * it cannot pass takes less of the rule (`LUNATIC_EASE`, by card id, or by
 * species for the moves of a boss with its own engine).
 */
export const LUNATIC = {
  /** Shots per volley. */
  density: 1.4,
  /** Speed of every shot. */
  speed: 1.2,
  /** Time between two volleys. */
  gap: 0.78,
  /** Width of a safe lane or pocket. */
  lane: 0.9,
  /** Pause between two moves. */
  rest: 0.5,
  maxShots: ENEMY_SHOT_CAP,
} as const;

/** `factor` applied with intensity `k` (1 the whole rule, 0 none). */
const at = (factor: number, k: number): number => 1 + (factor - 1) * k;
const more = (n: number, k: number): number => Math.max(n, Math.round(n * at(LUNATIC.density, k)));
const ms = (n: number, k: number, factor: number = LUNATIC.gap): number => Math.round(n * at(factor, k));

function shotOf(shot: DanmakuShot, k: number): DanmakuShot {
  const speed = at(LUNATIC.speed, k);
  return { ...shot, speed: shot.speed * speed, lifetimeMs: Math.round(shot.lifetimeMs / speed) };
}

/** One pattern of a card under the rule, at intensity `k`. */
export function lunaticPattern(p: DanmakuPattern, k: number): DanmakuPattern {
  if (p.kind === 'sweep') return p;
  if (p.kind === 'zone') return p.ring ? { ...p, ring: { ...p.ring, count: more(p.ring.count, k), shot: shotOf(p.ring.shot, k) } } : p;
  const shot = shotOf(p.shot, k);
  switch (p.kind) {
    // The gap keeps its angle: it is the ring that thickens.
    case 'rings':
    case 'closing': {
      const perRing = more(p.perRing, k);
      return { ...p, perRing, gap: Math.max(p.gap, Math.round((p.gap * perRing) / p.perRing)), gapMs: ms(p.gapMs, k), shot };
    }
    case 'spiral':
    case 'wave':
      return { ...p, everyMs: ms(p.everyMs, k), shot };
    case 'lanes':
    case 'walls':
      return { ...p, gapMs: ms(p.gapMs, k), gapWidth: p.gapWidth * at(LUNATIC.lane, k), shot };
    case 'fan':
      return { ...p, perFan: more(p.perFan, k), gapMs: ms(p.gapMs, k), shot };
    case 'turrets':
    case 'familiars':
      return { ...p, perVolley: more(p.perVolley, k), gapMs: ms(p.gapMs, k), shot };
    case 'scatter':
      return { ...p, count: more(p.count, k), gapMs: ms(p.gapMs, k), shot };
    case 'homing':
      return { ...p, orbs: more(p.orbs, k), gapMs: ms(p.gapMs, k), shot };
    // Its lines are the walls: more of them would leave no room, so they come sooner.
    case 'laser':
      return { ...p, everyMs: ms(p.everyMs, k), shot };
  }
}

const lunaticStep = (step: CardStepDef, k: number): CardStepDef => ({
  ...step,
  pattern: lunaticPattern(step.pattern, k),
  ...(step.layers ? { layers: step.layers.map((l) => lunaticPattern(l, k)) } : {}),
});

const easeOf = (id: string): number => LUNATIC_EASE[id] ?? 1;

function lunaticCard(card: SpellCardDef): SpellCardDef {
  const k = easeOf(card.id);
  return { ...card, restMs: ms(card.restMs, k, LUNATIC.rest), steps: card.steps.map((s) => lunaticStep(s, k)) };
}

type Data = { readonly [key: string]: unknown };
const isData = (v: unknown): v is Data => typeof v === 'object' && v !== null && !Array.isArray(v);
const isShot = (v: Data): boolean => typeof v.speed === 'number' && typeof v.lifetimeMs === 'number' && typeof v.power === 'number';

/** The moves of a boss with its own engine (Sableye, Trevenant, Lanturn, Dhelmise, Salazzle, Nihilego), by what each number means. */
function lunaticMoves(value: Data, k: number): Data {
  if (isShot(value)) return shotOf(value as unknown as DanmakuShot, k) as unknown as Data;
  if (typeof value.kind === 'string' && isData(value.shot)) return lunaticPattern(value as unknown as DanmakuPattern, k) as unknown as Data;
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value)) {
    if (isData(v)) out[key] = lunaticMoves(v, k);
    else if (typeof v !== 'number') out[key] = v;
    else if (key === 'perRing') out[key] = more(v, k);
    else if (key === 'everyMs' || key === 'gapMs' || key === 'waveGapMs' || key === 'ringGapMs') out[key] = ms(v, k);
    else if (key === 'restMs') out[key] = ms(v, k, LUNATIC.rest);
    else if (key === 'pocketRadius' || key === 'laneWidth') out[key] = v * at(LUNATIC.lane, k);
    else out[key] = v;
  }
  return out;
}

/** A card boss's Nightmare behaviour as Lunatic plays it (core/tricks.ts); a species with no cards is left as it is. */
export function lunaticBehaviour(def: EnemyDef, species: string, band: (fight: CardFightDef, hp: Readonly<Partial<Record<string, number>>>) => CardFightDef): EnemyDef {
  if (!('spellCards' in def) || !def.spellCards) return def;
  const { spellCards, poise, ...own } = def as EnemyDef & { spellCards: CardFightDef; poise: unknown };
  const fight: CardFightDef = { ...spellCards, cards: spellCards.cards.map(lunaticCard), maxShots: LUNATIC.maxShots };
  return { ...lunaticMoves(own as unknown as Data, easeOf(species)), poise, spellCards: band(fight, LUNATIC_CARD_HP) } as unknown as EnemyDef;
}
