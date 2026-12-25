/**
 * `npm run balance`: runs the balance sweep headless (src/sim) and writes
 * reports/balance/latest.md (committed: diff it before and after a
 * rebalance) and reports/balance/latest.json (ignored: every floor result).
 *
 *   npm run balance                 full sweep (about 3–4 min)
 *   npm run balance -- --quick      the CI subset (about 15 s)
 *   npm run balance -- --seeds=1,2  other seeds
 *   npm run balance -- --dungeon=crypt-of-the-sword-king --tier=nightmare
 *   npm run balance -- --quick --slots  the perfect/average bots also use boost and area (four-slots)
 *   npm run balance -- --quick --slots --species=zorua  another starter with its default loadout
 *   npm run balance -- --quick --slots --build=zorua    a starter with its recommended tutor build (data/tutor.ts)
 *   npm run balance -- --quick --slots --full=zorua --ranks=2  its full-investment build, every move at rank +2
 *   npm run balance -- --quick --no-altars  the bots ignore the altars of boons (the before of a before/after)
 *
 * Exits 1 when a fairness invariant fails beyond the known violations.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDifficulty } from '../src/data/difficulty';
import { isPlayable, SPECIES } from '../src/data/species';
import { lineRoot } from '../src/data/player-evolutions';
import type { MoveId } from '../src/data/moves';
import { FULL_BUILD, MAX_RANK, RECOMMENDED_BUILD } from '../src/data/tutor';
import { DUNGEONS, type DungeonId } from '../src/data/dungeons';
import { evaluate, failures } from '../src/sim/bands';
import { renderJson, renderMarkdown } from '../src/sim/report';
import { CI_SWEEP, FULL_SWEEP, runSweep, type SweepConfig } from '../src/sim/sweep';

const args = process.argv.slice(2);
const flag = (name: string): string | undefined => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];

let config: SweepConfig = args.includes('--quick') ? CI_SWEEP : FULL_SWEEP;
const seeds = flag('seeds');
if (seeds) config = { ...config, seeds: seeds.split(',').map(Number) };
const dungeon = flag('dungeon');
if (dungeon) {
  if (!DUNGEONS.some((d) => d.id === dungeon)) throw new Error(`unknown dungeon ${dungeon}: ${DUNGEONS.map((d) => d.id).join(', ')}`);
  config = { ...config, dungeons: [dungeon as DungeonId] };
}
const tier = flag('tier');
if (tier) {
  if (!isDifficulty(tier)) throw new Error(`unknown tier ${tier}`);
  config = { ...config, tiers: [tier] };
}
if (args.includes('--slots')) config = { ...config, options: { ...config.options, slots: true } };
if (args.includes('--no-altars')) config = { ...config, options: { ...config.options, altars: false } };
const species = flag('species') ?? flag('build') ?? flag('full');
if (species) {
  if (!isPlayable(species)) throw new Error(`unknown species ${species}`);
  // Builds belong to a line (odd/tasks/roster-parity.md) and need a form that knows their moves (a gacha line's: its last form).
  const line = lineRoot(species) as keyof typeof FULL_BUILD;
  const build = flag('build') ? RECOMMENDED_BUILD[line] : flag('full') ? FULL_BUILD[line] : undefined;
  if (build && build.some((m) => !SPECIES[species].movepool.includes(m))) throw new Error(`${species} cannot equip its line's build; try its last form`);
  const loadout = build ? { loadout: build } : {};
  config = { ...config, options: { ...config.options, species, ...loadout } };
}
// `--ranks=1|2`: every move of the bots' loadout at that Mejora rank (full investment: `--full=<starter> --ranks=2`).
const ranks = Number.parseInt(flag('ranks') ?? '', 10);
if (Number.isInteger(ranks) && ranks > 0) {
  const moves = config.options?.loadout ?? SPECIES[isPlayable(species) ? species : 'mimikyu'].defaultLoadout;
  config = { ...config, options: { ...config.options, moveRanks: Object.fromEntries(moves.filter((m): m is MoveId => m !== null).map((m) => [m, Math.min(MAX_RANK, ranks)])) } };
}
const outDir = flag('out') ?? join('reports', 'balance');

const started = performance.now();
const sweep = runSweep(config);
const checks = evaluate(sweep);
const elapsed = (performance.now() - started) / 1000;

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'latest.md'), `${renderMarkdown(sweep, checks)}\n`);
writeFileSync(join(outDir, 'latest.json'), renderJson(sweep, checks));

const fails = failures(checks);
console.log(`balance: ${sweep.runs.length} runs, ${sweep.arenas.length} arena fights in ${elapsed.toFixed(1)} s → ${join(outDir, 'latest.md')}`);
console.log(`balance: ${fails.length} failures, ${checks.filter((c) => c.status === 'warn').length} warnings, ${checks.filter((c) => c.status === 'pass').length} passes`);
for (const f of fails) console.log(`  FAIL ${f.band} ${f.scope}: ${f.value} (target ${f.target})`);
process.exitCode = fails.length ? 1 : 0;
