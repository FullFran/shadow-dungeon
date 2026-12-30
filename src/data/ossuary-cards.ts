import { registerCards, type CardFightDef, type CardStepDef, type SpellCardDef, type SpellCardId } from './cards';
import type { DanmakuPattern, DanmakuShot, ShotKinDef, SteerDef } from './enemies';
import type { MoveId } from './moves';
import { DEFAULT_SHOT_MOVE } from './shot-moves';
import type { PokemonType } from './types';

/**
 * The Frozen Ossuary's two bosses as spell-card fights (docs/gdd.md §3,
 * Osario Helado), Easy to Nightmare: Mightyena, the shopkeeper's sister, who
 * hunts for a pack that is not there (circling fangs, a pounce, a howl), and
 * Froslass, who keeps everyone the cold let in (snow that hangs, mirrors of
 * ice, will-o-wisps, the aurora). Froslass is also a shadow on Piplup's
 * Senda (data/story/piplup.ts): no card here repeats one of hers.
 *
 * The same rules as every card boss: on a harder tier a card gains density or
 * speed, never both past x1.3 (tests/core/card-fairness.test.ts), and the
 * proof holds every card (src/sim/prove.ts `CARD_BOSSES`). Values provisional.
 */

type Tier4<T> = readonly [T, T, T, T];
type Tier = 0 | 1 | 2 | 3;
const TIERS: readonly Tier[] = [0, 1, 2, 3];

/** The least opening after a move: time for a melee starter to walk in and hit. */
const OPENING_MS = 2200;

const shot = (type: PokemonType, power: number, speed: number, radius: number, more: { kin?: ShotKinDef; steer?: SteerDef; move?: MoveId; lifetimeMs?: number } = {}): DanmakuShot => {
  const { lifetimeMs = 6000, ...rest } = more;
  return { power, type, move: DEFAULT_SHOT_MOVE[type], speed, radius, lifetimeMs, ...rest };
};
const fang = (power: number, speed: number, kin?: ShotKinDef): DanmakuShot => shot('dark', power, speed, 6, kin ? { kin } : {});
const snow = (power: number, speed: number, kin?: ShotKinDef, lifetimeMs = 6000): DanmakuShot => shot('ice', power, speed, 6, { lifetimeMs, ...(kin ? { kin } : {}) });
const wisp = (power: number, speed: number, steer?: SteerDef): DanmakuShot => shot('ghost', power, speed, steer ? 8 : 6, steer ? { steer } : {});

const step = (telegraphMs: number, pattern: DanmakuPattern, layers: readonly DanmakuPattern[] = [], recoverMs = OPENING_MS): CardStepDef => ({ telegraphMs, recoverMs, pattern, ...(layers.length > 0 ? { layers } : {}) });

const card = (id: SpellCardId, nameKey: string, hpShare: number, timerMs: number, steps: readonly CardStepDef[], more: Partial<SpellCardDef> = {}): SpellCardDef => ({ id, nameKey, hpShare, timerMs, restMs: 600, steps, ...more });

const CORNERS = [
  { x: 0.08, y: 0.1 },
  { x: 0.92, y: 0.1 },
  { x: 0.92, y: 0.9 },
  { x: 0.08, y: 0.9 },
] as const;

const FIGHT = { aggroRange: 900, breakMs: 1200, phase2BreakMs: 1800, walkSpeed: 55, keepDistance: 110 } as const;
const POWER: Tier4<number> = [0.9, 1, 1.12, 1.22];
const MAX_SHOTS: Tier4<number> = [80, 100, 120, 140];

// --- Mightyena, la que se quedó de guardia (mid-boss) -------------------------

/** «Cerco de la Manada»: the pack that is not there closes in with one way out, then her own aimed bites. */
const circle = (k: Tier, hpShare: number): SpellCardDef =>
  card('sc-osm-circle', 'spell.ossuary-mightyena.circle', hpShare, 35_000, [
    step(1000, { kind: 'closing', rings: k === 0 ? 2 : 3, gapMs: 1200, perRing: ([14, 16, 18, 18] as const)[k], gap: 4, radius: 190, gapTurnDeg: 40, shot: fang(15, 70) }),
    step(800, { kind: 'fan', fans: 4, perFan: 3, spreadDeg: 24, gapMs: 520, aim: 'each', shot: fang(17, ([175, 190, 205, 215] as const)[k]) }),
  ]);

/** «Huellas en la Nieve»: a pounce on where you stood, then tracks scattered ahead of her. */
const tracks = (k: Tier, hpShare: number): SpellCardDef =>
  card('sc-osm-tracks', 'spell.ossuary-mightyena.tracks', hpShare, 35_000, [
    step(1200, { kind: 'zone', at: 'target', radius: 62, lockMs: 700, impactMs: 220, attack: { power: 32, type: 'dark', pierceRoll: true }, ring: { count: 12, gap: 3, shot: snow(14, 100) } }),
    step(800, { kind: 'scatter', bursts: 4, gapMs: 600, count: ([5, 6, 7, 7] as const)[k], coneDeg: 90, salt: 0x2a1, aim: 'first', shot: snow(15, ([120, 130, 140, 150] as const)[k]) }),
  ]);

/** «Aullido sin Respuesta»: two arms of sound that swing across each other, then rings that carry on. */
const howl = (k: Tier, hpShare: number): SpellCardDef =>
  card('sc-osm-howl', 'spell.ossuary-mightyena.howl', hpShare, 40_000, [
    step(900, { kind: 'wave', arms: 3, everyMs: 240, durationMs: 2600, amplitudeDeg: 40, periodMs: 2600, mirror: true, shot: fang(14, 110) }),
    step(800, { kind: 'rings', rings: 3, perRing: ([12, 14, 16, 16] as const)[k], gap: 3, gapTurnDeg: 30, gapMs: 700, shot: snow(14, 95) }),
  ]);

/** «Ventisca sin Dueño» (Hard+): survived, not fought. */
const blizzard = (k: Tier): SpellCardDef =>
  card('sc-osm-blizzard', 'spell.ossuary-mightyena.blizzard', 0, 15_000, [
    step(900, { kind: 'spiral', arms: 3, everyMs: 190, durationMs: 4000, turnDegPerShot: 9, shot: snow(13, 92) }, [{ kind: 'spiral', arms: 2, everyMs: 360, durationMs: 4000, turnDegPerShot: -13, shot: fang(12, 70) }], 600),
    step(900, { kind: 'turrets', points: CORNERS, atOnce: k === 3 ? 2 : 1, volleys: 5, gapMs: 700, perVolley: 3, spreadDeg: 14, shot: fang(15, 185) }, [], 600),
  ], { survival: true, restMs: 500 });

/** «Hermanas de Sombra» (Hard+): three shadows of the pack circle her and bite in turn, then curved fangs. */
const sisters = (k: Tier, hpShare: number): SpellCardDef =>
  card('sc-osm-sisters', 'spell.ossuary-mightyena.sisters', hpShare, 40_000, [
    step(900, { kind: 'familiars', count: 3, radius: 105, degPerSec: 45, centre: 'boss', atOnce: 1, volleys: 8, gapMs: 460, perVolley: 1, spreadDeg: 0, aim: 'target', shot: fang(16, 180) }, [{ kind: 'rings', rings: 2, perRing: 12, gap: 3, gapTurnDeg: 30, gapMs: 1800, shot: snow(12, 78) }]),
    step(800, { kind: 'fan', fans: 4, perFan: k === 3 ? 8 : 7, spreadDeg: 90, gapMs: 560, aim: 'first', shot: fang(15, 120, { curveDegPerSec: 28, curveAlternate: true }) }),
  ]);

/** Last word «Que no Cierre la Tienda» (Nightmare). */
const waiting = (hpShare: number): SpellCardDef =>
  card('sc-osm-waiting', 'spell.ossuary-mightyena.waiting', hpShare, 35_000, [
    step(1000, { kind: 'rings', rings: 3, perRing: 16, gap: 3, gapTurnDeg: 30, gapMs: 750, shot: fang(15, 98) }, [{ kind: 'spiral', arms: 2, everyMs: 360, durationMs: 2400, turnDegPerShot: -15, shot: snow(12, 72) }]),
    step(800, { kind: 'fan', fans: 5, perFan: 3, spreadDeg: 22, gapMs: 500, aim: 'each', shot: fang(18, 215) }),
  ], { lastSpell: true });

// --- Froslass, la que guarda a los que se durmieron (guardian) ----------------

/** «Copos que Esperan»: snow thrown wide that stops in the air and hangs, a field to thread, then a wisp fan through it. */
const hanging = (k: Tier, hpShare: number): SpellCardDef =>
  card('sc-osf-hanging', 'spell.ossuary-froslass.hanging', hpShare, 35_000, [
    step(900, { kind: 'scatter', bursts: 3, gapMs: 700, count: ([7, 8, 10, 10] as const)[k], coneDeg: 200, salt: 0x5f0, aim: 'first', shot: snow(14, 170, { accel: -85, stop: true }, 4600) }),
    step(800, { kind: 'fan', fans: 4, perFan: 3, spreadDeg: 26, gapMs: 560, aim: 'each', shot: wisp(16, ([165, 175, 190, 200] as const)[k]) }),
  ]);

/** «Espejos de Escarcha»: fans of ice that come back once off the walls, then rings that do too. */
const mirrors = (k: Tier, hpShare: number): SpellCardDef =>
  card('sc-osf-mirrors', 'spell.ossuary-froslass.mirrors', hpShare, 40_000, [
    step(900, { kind: 'fan', fans: 3, perFan: ([7, 8, 9, 10] as const)[k], spreadDeg: 120, gapMs: 900, aim: 'first', shot: snow(14, 100, { bounces: 1 }, 7000) }),
    step(900, { kind: 'rings', rings: 2, perRing: ([11, 12, 14, 14] as const)[k], gap: 3, gapTurnDeg: 30, gapMs: 1100, shot: snow(13, 90, { bounces: 1 }, 7000) }),
  ]);

/** «Fuegos que Saben tu Nombre»: slow wisps that turn towards you for a while, then a pale spiral. */
const callers = (k: Tier, hpShare: number): SpellCardDef =>
  card('sc-osf-callers', 'spell.ossuary-froslass.callers', hpShare, 40_000, [
    step(900, { kind: 'homing', volleys: k >= 2 ? 4 : 3, gapMs: 1000, orbs: 2, spreadDeg: 70, shot: wisp(16, ([100, 108, 115, 120] as const)[k], { degPerSec: 55, ms: 1800 }) }),
    step(800, { kind: 'spiral', arms: ([3, 3, 4, 4] as const)[k], everyMs: 240, durationMs: 2400, turnDegPerShot: 11, shot: snow(k === 3 ? 18 : 13, 88) }),
  ]);

/** Awakening «Aurora del Osario»: curtains of light fanned across the hall, each marked before it falls, over slow rings. */
const aurora = (k: Tier, hpShare: number): SpellCardDef =>
  card('sc-osf-aurora', 'spell.ossuary-froslass.aurora', hpShare, 40_000, [
    step(1000, { kind: 'laser', volleys: 3, everyMs: 1500, lines: ([2, 3, 3, 4] as const)[k], fanDeg: 64, turnDeg: 16, warnMs: 700, fireMs: 400, beamEveryMs: 45, shot: shot('ice', 17, 430, 4, { lifetimeMs: 2000 }) }, k >= 2 ? [{ kind: 'rings', rings: 2, perRing: 12, gap: 4, gapTurnDeg: 35, gapMs: 1700, shot: wisp(12, 76) }] : []),
    step(900, { kind: 'rings', rings: 3, perRing: ([12, 14, 16, 16] as const)[k], gap: 3, gapTurnDeg: 34, gapMs: 700, shot: wisp(14, 98) }),
  ], { phase2: true });

/** «Noche Blanca» (Hard+): survived, not fought: the snow falls sideways and the wisps look for you. */
const whiteout = (k: Tier): SpellCardDef =>
  card('sc-osf-whiteout', 'spell.ossuary-froslass.whiteout', 0, 16_000, [
    step(900, { kind: 'spiral', arms: 4, everyMs: 230, durationMs: 4200, turnDegPerShot: 8, shot: snow(13, 90, { curveDegPerSec: 14 }) }, k === 3 ? [{ kind: 'spiral', arms: 2, everyMs: 400, durationMs: 4200, turnDegPerShot: -14, shot: wisp(12, 68) }] : [], 600),
    step(900, { kind: 'turrets', points: CORNERS, atOnce: k === 3 ? 2 : 1, volleys: 5, gapMs: 720, perVolley: 3, spreadDeg: 16, shot: wisp(15, 180) }, [], 600),
  ], { survival: true, restMs: 500 });

/** «Ronda de los Dormidos» (Hard+): the ones she keeps walk a ring round the hall, each with its own light. */
const sleepers = (k: Tier, hpShare: number): SpellCardDef =>
  card('sc-osf-sleepers', 'spell.ossuary-froslass.sleepers', hpShare, 40_000, [
    step(1000, { kind: 'familiars', count: 4, radius: 210, degPerSec: 30, centre: 'arena', atOnce: k === 3 ? 2 : 1, volleys: 8, gapMs: 520, perVolley: 1, spreadDeg: 0, aim: 'target', shot: wisp(15, 160) }),
    step(900, { kind: 'closing', rings: 3, gapMs: 1200, perRing: 18, gap: 4, radius: 200, gapTurnDeg: 45, shot: snow(14, 72) }),
  ]);

/** Last word «Nadie Vuelve a Tener Frío» (Nightmare). */
const lastWord = (hpShare: number): SpellCardDef =>
  card('sc-osf-last', 'spell.ossuary-froslass.last', hpShare, 35_000, [
    step(1000, { kind: 'rings', rings: 4, perRing: 18, gap: 4, gapTurnDeg: 30, gapMs: 700, shot: snow(19, 98) }, [{ kind: 'spiral', arms: 2, everyMs: 340, durationMs: 2600, turnDegPerShot: -15, shot: wisp(12, 74) }]),
    step(900, { kind: 'fan', fans: 4, perFan: 5, spreadDeg: 60, gapMs: 560, aim: 'each', shot: wisp(17, 200) }),
  ], { lastSpell: true });

/** In a Sima echo the sisters hold half their HP: its shorter timer leaves too few openings for the whole segment. */
const ECHO_HP = { 'sc-osm-sisters': 0.48 } as const;
const fight = (k: Tier, hpScale: Tier4<number>, cards: readonly SpellCardDef[]): CardFightDef => registerCards({ ...FIGHT, ...(k === 2 && cards.some((c) => c.id in ECHO_HP) ? { echoHp: ECHO_HP } : {}), maxShots: MAX_SHOTS[k], power: POWER[k], hpScale: hpScale[k], cards });
const perTier = (cards: (k: Tier) => readonly SpellCardDef[], hpScale: Tier4<number>): Tier4<CardFightDef> => TIERS.map((k) => fight(k, hpScale, cards(k))) as unknown as Tier4<CardFightDef>;

const MIGHTYENA_CARDS: Tier4<readonly SpellCardDef[]> = [
  [circle(0, 0.5), tracks(0, 0.5)],
  [circle(1, 0.34), tracks(1, 0.33), howl(1, 0.33)],
  [circle(2, 0.28), tracks(2, 0.28), howl(2, 0.28), blizzard(2), sisters(2, 0.16)],
  [circle(3, 0.25), tracks(3, 0.25), howl(3, 0.25), blizzard(3), sisters(3, 0.16), waiting(0.09)],
];
const FROSLASS_CARDS: Tier4<readonly SpellCardDef[]> = [
  [hanging(0, 0.34), mirrors(0, 0.33), aurora(0, 0.33)],
  [hanging(1, 0.25), mirrors(1, 0.25), callers(1, 0.25), aurora(1, 0.25)],
  [hanging(2, 0.2), mirrors(2, 0.2), callers(2, 0.2), aurora(2, 0.2), whiteout(2), sleepers(2, 0.2)],
  [hanging(3, 0.185), mirrors(3, 0.185), callers(3, 0.1924), aurora(3, 0.185), whiteout(3), sleepers(3, 0.185), lastWord(0.0676)],
];

export type OssuaryBossId = 'ossuary-mightyena' | 'ossuary-froslass';

/** Both bosses' fights, Easy to Nightmare (`hpScale` fitted so every card meets its kill margin, src/sim/prove.ts). */
export const OSSUARY_FIGHTS: Readonly<Record<OssuaryBossId, Tier4<CardFightDef>>> = {
  'ossuary-mightyena': perTier((k) => MIGHTYENA_CARDS[k], [0.7, 0.9, 0.95, 0.95]),
  'ossuary-froslass': perTier((k) => FROSLASS_CARDS[k], [0.65, 0.85, 0.9, 0.878]),
};
