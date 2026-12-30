import { describe, expect, it } from 'vitest';
import { behaviourFor } from '../../src/core/tricks';
import { step } from '../../src/core/step';
import { FIXED_DT_MS } from '../../src/core/timestep';
import { vec } from '../../src/core/vec';
import { createWorld, spawnEnemy } from '../../src/core/world';
import { ENEMY_BEHAVIOUR } from '../../src/data/enemies';
import { SPECIES_ROLE, SPECIES_THREAT, threatOf } from '../../src/data/encounters';
import type { DasherDef, RollerDef } from '../../src/data/swamp-enemies';
import type { GastlyDef } from '../../src/data/enemies';
import { CRYOGONAL, GLALIE, SNEASEL, SNORUNT, SPIRITOMB, WEAVILE } from '../../src/data/ossuary-enemies';
import { SPECIES } from '../../src/data/species';
import { TUNING } from '../../src/data/tuning';
import { PROGRESSION } from '../../src/data/progression';
import { SPRITE_KEYS } from '../../src/data/sprites';
import meta from '../../src/data/sprite-meta.json';
import es from '../../src/i18n/es.json';
import en from '../../src/i18n/en.json';
import { IDLE, ticksFor } from './helpers';

/** The Frozen Ossuary's enemies (odd/tasks/frozen-ossuary.md S3). */
const ROSTER = ['snorunt', 'sneasel', 'cryogonal', 'spiritomb', 'glalie', 'weavile'] as const;

describe('the Frozen Ossuary enemies', () => {
  it.each(ROSTER)('%s has a brain, a role, a threat cost, experience, a sheet and a name', (id) => {
    expect(ENEMY_BEHAVIOUR[id]).toBeDefined();
    expect(SPECIES_ROLE[id]).toBeDefined();
    expect(threatOf(id)).toBeGreaterThan(0);
    expect(PROGRESSION.xpBySpecies[id]).toBeGreaterThan(0);
    const sheet = SPRITE_KEYS[SPECIES[id].sprite as keyof typeof SPRITE_KEYS];
    expect((meta.sprites as Record<string, unknown>)[sheet]).toBeDefined();
    for (const dict of [es, en] as Record<string, string>[]) expect(dict[`species.${id}`]).toBeTruthy();
  });

  it.each(ROSTER)('%s learns something on hard, and easy plays the data as written', (id) => {
    expect(behaviourFor(id, 'easy')).toBe(ENEMY_BEHAVIOUR[id]);
    expect(behaviourFor(id, 'normal')).toBe(ENEMY_BEHAVIOUR[id]);
    expect(behaviourFor(id, 'hard')).not.toBe(ENEMY_BEHAVIOUR[id]);
  });

  it('a slide locks its lane before it leaves and rests after it', () => {
    for (const def of [SNORUNT, GLALIE, SNEASEL, WEAVILE]) {
      expect(def.lockMs).toBeGreaterThanOrEqual(200);
      expect(def.telegraphMs - def.lockMs).toBeGreaterThanOrEqual(300);
      expect(def.recoverMs).toBeGreaterThanOrEqual(800);
    }
  });

  it('the evolved forms escalate their line and cost more than it', () => {
    expect(GLALIE.bounces).toBeGreaterThan(SNORUNT.bounces);
    expect(WEAVILE.returnDash).toBeDefined();
    expect(SNEASEL.returnDash).toBeUndefined();
    expect(threatOf('glalie')).toBeGreaterThan(threatOf('snorunt'));
    expect(threatOf('weavile')).toBeGreaterThan(threatOf('sneasel'));
    expect(SPECIES_THREAT.glalie).toBeLessThanOrEqual(5);
    expect((behaviourFor('glalie', 'hard') as RollerDef).bounces).toBe(GLALIE.bounces + 1);
    expect((behaviourFor('sneasel', 'hard') as DasherDef).returnDash).toBeDefined();
  });

  it('Cryogonal throws a six-pointed snowflake whose points hang in the air; two of them on hard', () => {
    expect(CRYOGONAL.ring?.count).toBe(6);
    expect(CRYOGONAL.projectile.kin?.stop).toBe(true);
    expect((behaviourFor('cryogonal', 'hard') as GastlyDef).ring?.waves).toBe(2);
    let w = createWorld({ seed: 3, arena: { width: 800, height: 600 }, playerPos: vec(400, 440) });
    w = spawnEnemy(w, 'cryogonal', vec(400, 260));
    let most = 0;
    for (let i = 0; i < ticksFor(4000); i++) {
      w = step(w, IDLE, FIXED_DT_MS);
      most = Math.max(most, w.projectiles.filter((p) => p.owner === 'enemy').length);
    }
    expect(most).toBe(6);
  });

  it('Glalie sheds its slivers off every wall it bounces on, and none before', () => {
    let w = createWorld({ seed: 3, arena: { width: 800, height: 600 }, playerPos: vec(400, 540) });
    w = spawnEnemy(w, 'glalie', vec(400, 360));
    let most = 0;
    let bounced = false;
    for (let i = 0; i < ticksFor(4000) && !bounced; i++) {
      const before = w.enemies[0]!.ai.chain ?? 0;
      w = step(w, IDLE, FIXED_DT_MS);
      bounced = w.enemies[0]!.ai.mode === 'attack' && (w.enemies[0]!.ai.chain ?? 0) < before;
      if (!bounced) expect(w.projectiles.filter((p) => p.owner === 'enemy')).toHaveLength(0);
      most = w.projectiles.filter((p) => p.owner === 'enemy').length;
    }
    expect(bounced).toBe(true);
    expect(most).toBe(GLALIE.shards!.count);
  });

  it('Spiritomb sleeps as a stone until someone walks up to it', () => {
    expect(SPIRITOMB.disguise!.wakeRadius).toBeGreaterThan(SPECIES.spiritomb.radius + TUNING.player.radius);
  });
});
