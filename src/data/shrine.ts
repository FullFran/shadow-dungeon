import type { Difficulty } from './difficulty';
import { CHALLENGES, dungeonById, type ChallengeLine, type DungeonDef, type DungeonId } from './dungeons';
import { ROOMS } from './rooms';
import type { SpeciesId } from './species';

/**
 * Santuario de los Juramentos (docs/gdd.md §3 "El Santuario de los
 * Juramentos"): the boss shrine of the Refugio. «Reflejos» re-fight one boss
 * already beaten; «Desafíos» chain bosses back to back. Values are provisional.
 */
export type GauntletId = 'guardians' | 'oaths' | `senda-${ChallengeLine}`;

export interface GauntletDef {
  id: GauntletId;
  /** The bosses in fight order (the species of each fixed arena's first spawn). */
  bosses: readonly SpeciesId[];
  /** Pokémonedas of the first clear on each tier (times that tier's coin multiplier); later clears pay nothing. */
  reward: number;
  /** A Senda's last oath: every boss of its three chapters in a row, on Lunatic only and by its own line. */
  line?: ChallengeLine;
}

/** A boss of a dungeon's plan: the first spawn of a fixed arena (a Sima echo is none). */
export interface PlanBoss {
  boss: SpeciesId;
  dungeon: DungeonId;
  floor: number;
  role: 'midboss' | 'guardian';
}

export const planBosses = (dungeon: DungeonDef): PlanBoss[] =>
  dungeon.plan.flatMap((plan, i): PlanBoss[] => {
    if (plan.kind !== 'room' || plan.role === 'echo') return [];
    const boss = ROOMS[plan.room].spawns[0]?.species;
    return boss ? [{ boss, dungeon: dungeon.id, floor: i + 1, role: plan.role === 'midboss' ? 'midboss' : 'guardian' }] : [];
  });

export const SHRINE = {
  /** Share of max HP healed between two fights of a gauntlet (HP carries over otherwise); none on Lunatic (`shrineHeal`). */
  heal: 0.3,
  /** Play time after a gauntlet fight falls before the next arena loads (ms); the next arena's banner follows. */
  pauseMs: 2500,
  /** The Sima depth a herald is re-fought at (rounded to a herald floor). */
  heraldFloor: 22,
} as const;

/** The gauntlets of every tier, in menu order. */
export const GAUNTLETS: readonly GauntletDef[] = [
  { id: 'guardians', bosses: ['aegislash', 'decidueye', 'dhelmise', 'nihilego', 'ossuary-froslass'], reward: 150 },
  { id: 'oaths', bosses: ['sableye', 'aegislash', 'trevenant', 'decidueye', 'lanturn', 'dhelmise', 'salazzle', 'nihilego', 'ossuary-mightyena', 'ossuary-froslass'], reward: 300 },
];

/** The bosses of `line`'s Senda in chapter order, its wound once: at the end of the last chapter. */
export function sendaBosses(line: ChallengeLine): PlanBoss[] {
  const first = CHALLENGES.find((d) => d.challenge?.line === line)!;
  const roads = first.roads ? [first, dungeonById(first.roads.hard), dungeonById(first.roads.nightmare)] : [first];
  return roads.flatMap((road, i) => planBosses(road).filter((b) => b.role === 'midboss' || i === roads.length - 1));
}

/** The Sendas' last oaths, one per challenge (a new line's comes with its road). */
export const SENDA_GAUNTLETS: readonly (GauntletDef & { line: ChallengeLine })[] = CHALLENGES.flatMap((d) => {
  const line = d.challenge?.line;
  return line ? [{ id: `senda-${line}` as const, line, bosses: sendaBosses(line).map((b) => b.boss), reward: 200 }] : [];
});

/** Every gauntlet, the tier aside. */
export const ALL_GAUNTLETS: readonly GauntletDef[] = [...GAUNTLETS, ...SENDA_GAUNTLETS];

/** The gauntlets offered on a tier: the Sendas' only on Lunatic. */
export const gauntletsOn = (tier: Difficulty): readonly GauntletDef[] => (tier === 'lunatic' ? ALL_GAUNTLETS : GAUNTLETS);

export const gauntletById = (id: GauntletId): GauntletDef => ALL_GAUNTLETS.find((g) => g.id === id)!;

/** The heal between two fights on a tier. */
export const shrineHeal = (tier: Difficulty): number => (tier === 'lunatic' ? 0 : SHRINE.heal);
