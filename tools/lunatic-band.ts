/**
 * Lunatic's tables (data/lunatic-band.ts), measured with the beatability
 * proof (src/sim/prove.ts) over every card of every card boss in its own
 * arena: guardians, Senda shadows and wounds, and the older bosses met again
 * on a Senda.
 *
 * - ease: a card takes the most of the rule (data/lunatic.ts) that still
 *   leaves a way through from every start and an opening to strike in. The
 *   moves of a boss with its own engine share one value, by species.
 * - hp: the factor that brings the card's kill margin into `LUNATIC_BAND`,
 *   up or down, never dropping a reused boss under the minimum.
 * - gaps: cards where no starter of melee reach finds an opening at any
 *   ease. They are survivable, and their timer ends them.
 *
 *   npx vite-node tools/lunatic-band.ts              print the tables
 *   npx vite-node tools/lunatic-band.ts --write      rewrite data/lunatic-band.ts
 *   npx vite-node tools/lunatic-band.ts --boss=abra  only the species that start so (never written)
 *   npx vite-node tools/lunatic-band.ts --jobs=8     parallel workers (one boss each; default 6)
 */
import { spawn } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { forgetBehaviours } from '../src/core/tricks';
import { LUNATIC_BAND, LUNATIC_CARD_HP, LUNATIC_EASE } from '../src/data/lunatic-band';
import { CARD_BOSSES, cardWorld, fightIn, proveCard, REUSED_BOSSES, SHADOW_BOSSES, startsOf, WOUND_BOSSES, woundOnTier, type BossCase, type CardProof } from '../src/sim/prove';

const args = process.argv.slice(2);
const flag = (name: string): string | undefined => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const STEPS = [1, 0.75, 0.5, 0.25, 0] as const;

const HOMES: readonly BossCase[] = [...CARD_BOSSES, ...SHADOW_BOSSES, ...WOUND_BOSSES.map((w) => woundOnTier(w, 'lunatic'))];
const reusedOf = (species: string): BossCase[] => REUSED_BOSSES.filter((r) => r.boss.species === species).map((r) => r.boss);

interface Measured {
  ease: Record<string, number>;
  hp: Record<string, number>;
  gaps: string[];
  lines: string[];
}

const ease = LUNATIC_EASE as Record<string, number>;
const hp = LUNATIC_CARD_HP as Record<string, number>;

/** The cards `indexes` of `boss` with the ease of `key` at `k`. */
function at(boss: BossCase, key: string, k: number, indexes: readonly number[]): CardProof[] {
  ease[key] = k;
  forgetBehaviours();
  return indexes.map((i) => proveCard(boss, 'lunatic', i, startsOf(boss)));
}

const open = (p: CardProof): boolean => p.survival || p.margin > 0;

function measure(boss: BossCase): Measured {
  for (const table of [ease, hp]) for (const key of Object.keys(table)) delete table[key];
  forgetBehaviours();
  const out: Measured = { ease: {}, hp: {}, gaps: [], lines: [] };
  const cards = fightIn(cardWorld(boss, 'lunatic', 0), boss.species)!.cards;
  const own = cards.flatMap((c, i) => (c.moves ? [i] : []));
  const groups = [...(own.length > 0 ? [{ key: boss.species as string, indexes: own }] : []), ...cards.flatMap((c, i) => (c.moves ? [] : [{ key: c.id as string, indexes: [i] }]))];
  for (const { key, indexes } of groups) {
    let best: { k: number; proofs: CardProof[] } | null = null;
    for (const k of STEPS) {
      const proofs = at(boss, key, k, indexes);
      if (!proofs.every((p) => p.survivable)) continue;
      const shut = proofs.filter((p) => !open(p)).length;
      if (!best || shut < best.proofs.filter((p) => !open(p)).length) best = { k, proofs };
      if (shut === 0) break;
    }
    if (!best) throw new Error(`${boss.species} ${key}: no way through even at the Nightmare pattern`);
    ease[key] = best.k;
    if (best.k !== 1) out.ease[key] = best.k;
    forgetBehaviours();
    best.proofs.forEach((p, n) => {
      if (p.survival) return;
      if (!open(p)) {
        out.gaps.push(`${boss.species}/${p.card}`);
        out.lines.push(`${p.card}: gap`);
        return;
      }
      const elsewhere = reusedOf(boss.species).map((r) => proveCard(r, 'lunatic', indexes[n]!, startsOf(r)).margin).filter((m) => m > 0);
      const lowest = Math.min(p.margin, ...elsewhere);
      const target = p.margin > LUNATIC_BAND.max ? Math.ceil((p.margin / (LUNATIC_BAND.max - 0.01)) * 100) / 100 : 1;
      const limit = Math.floor((lowest / (LUNATIC_BAND.min + 0.01)) * 100) / 100;
      const f = Math.min(target, limit);
      if (f !== 1) out.hp[p.card] = f;
      out.lines.push(`${p.card}: ease ${best!.k}, margin ${p.margin.toFixed(2)}${elsewhere.length ? ` (elsewhere ${Math.min(...elsewhere).toFixed(2)})` : ''}, hp ×${f}`);
    });
  }
  return out;
}

function runWorker(boss: string, file: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn('npx', ['vite-node', 'tools/lunatic-band.ts', `--worker=${boss}`, `--out=${file}`], { stdio: ['ignore', 'inherit', 'inherit'] });
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`worker ${boss} exited ${code}`))));
  });
}

function write(all: Measured): void {
  const path = join('src', 'data', 'lunatic-band.ts');
  const rows = (table: Record<string, number>): string => Object.keys(table).sort().map((id) => `  '${id}': ${table[id]},\n`).join('');
  const block = (text: string, name: string, body: string): string => text.replace(new RegExp(`( *// ${name}:begin\\n)[\\s\\S]*?( *// ${name}:end)`), `$1${body}$2`);
  let text = readFileSync(path, 'utf8');
  text = block(text, 'ease', rows(all.ease));
  text = block(text, 'hp', rows(all.hp));
  text = block(text, 'gaps', [...all.gaps].sort().map((id) => `  '${id}',\n`).join(''));
  writeFileSync(path, text);
}

async function main(): Promise<void> {
  const worker = flag('worker');
  if (worker !== undefined) {
    writeFileSync(flag('out')!, JSON.stringify(measure(HOMES.find((c) => c.species === worker)!)));
    return;
  }
  const started = performance.now();
  const only = flag('boss');
  const queue = HOMES.map((c) => c.species as string).filter((s) => !only || s.startsWith(only));
  const all: Measured = { ease: {}, hp: {}, gaps: [], lines: [] };
  const failed: string[] = [];
  await Promise.all(
    Array.from({ length: Number(flag('jobs') ?? 6) }, async () => {
      for (let boss = queue.shift(); boss; boss = queue.shift()) {
        const file = join('/tmp', `lunatic-band-${process.pid}-${boss}.json`);
        try {
          await runWorker(boss, file);
        } catch (e) {
          failed.push(String(e));
          continue;
        }
        const part = JSON.parse(readFileSync(file, 'utf8')) as Measured;
        rmSync(file, { force: true });
        Object.assign(all.ease, part.ease);
        Object.assign(all.hp, part.hp);
        all.gaps.push(...part.gaps);
        for (const line of part.lines) console.log(`  ${line}`);
      }
    }),
  );
  console.log(`lunatic-band: ${all.lines.length + Object.keys(all.hp).length} factors, ${Object.keys(all.ease).length} eased, ${all.gaps.length} gaps, ${failed.length} failed in ${((performance.now() - started) / 1000).toFixed(0)} s`);
  for (const f of failed) console.log(`  FAILED ${f}`);
  if (failed.length > 0) process.exitCode = 1;
  else if (args.includes('--write') && !only) write(all);
}

void main();
