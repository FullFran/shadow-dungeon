import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GACHA_POOL } from '../../src/data/gacha';
import { STORY_QUESTS } from '../../src/data/story-quests';

/**
 * The live proofs are split into shard files (odd/tasks/roster-lines.md S8):
 * a new line needs its own shadows shard, and a gacha line its own wound
 * shard entry, or its bosses are never proven.
 */
const SIM = join(__dirname, '..', 'sim');
const LINES = Object.keys(STORY_QUESTS);
const wounds = readdirSync(SIM)
  .filter((f) => /^wound-prove.*\.test\.ts$/.test(f))
  .flatMap((f) => [...readFileSync(join(SIM, f), 'utf8').matchAll(/proveWounds\(\[([^\]]*)\]\)/g)].flatMap((m) => [...m[1]!.matchAll(/'([a-z-]+)'/g)].map((x) => x[1]!)));

describe('proof shards', () => {
  it.each(LINES)('%s: its Senda shadows have a shard', (line) => {
    const file = join(SIM, `story-prove-${line}.test.ts`);
    expect(existsSync(file), file).toBe(true);
    expect(readFileSync(file, 'utf8')).toContain(`proveShadows('${line}')`);
  });

  it('every gacha line\'s wound is in exactly one wound shard, and the first shard leaves those to them', () => {
    expect([...wounds].sort()).toEqual(GACHA_POOL.map((e) => e.species as string).sort());
    const first = readFileSync(join(SIM, 'wound-prove.test.ts'), 'utf8').match(/const GACHA = \[([^\]]*)\]/)![1]!;
    expect([...first.matchAll(/'([a-z-]+)'/g)].map((m) => m[1]!).sort()).toEqual([...wounds].sort());
  });
});
