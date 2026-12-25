import { describe, expect, it } from 'vitest';
import { sanitize } from '../../src/app/save';
import { rosterOf } from '../../src/core/collection';
import { evolve, lineOf, stageOf } from '../../src/core/evolution';
import { startRun } from '../../src/core/run';
import type { WorldState } from '../../src/core/state';
import { step } from '../../src/core/step';
import { FIXED_DT_MS } from '../../src/core/timestep';
import { lineFace } from '../../src/data/dialogue-speakers';
import { isPlayable, SPECIES, type SpeciesId } from '../../src/data/species';
import { lookKey, SPRITE_KEYS } from '../../src/data/sprites';
import { catalog } from '../../src/i18n';
import { decodeMessage, encodeMessage } from '../../src/net/protocol';
import { playerSprite } from '../../src/town/scene';
import { IDLE } from './helpers';

/**
 * The playable Decidueye (odd/tasks/roster-lines.md S4) shares its name and its
 * sheet with the Misty Forest's guardian, not its id: it is `decidueye-partner`,
 * and nothing keyed by the guardian's id reaches it.
 */
describe('decidueye-partner: the playable form beside the guardian', () => {
  it('is a playable form of Rowlet, drawn with the Decidueye sheet and named Decidueye', () => {
    expect(isPlayable('decidueye-partner')).toBe(true);
    expect(SPECIES['decidueye-partner']).toMatchObject({ id: 'decidueye-partner', types: ['grass', 'ghost'], sprite: 'decidueye' });
    expect([lineOf('decidueye-partner'), stageOf('decidueye-partner')]).toEqual(['rowlet', 2]);
    for (const lang of ['es', 'en'] as const) expect(catalog(lang)['species.decidueye-partner']).toBe('Decidueye');
  });

  it('leaves the guardian as it was: not playable, no line, no moves', () => {
    expect(SPECIES.decidueye).toEqual({ id: 'decidueye', types: ['grass', 'ghost'], maxHp: 780, radius: 15, sprite: 'decidueye', movepool: [], defaultLoadout: [] });
    expect(isPlayable('decidueye')).toBe(false);
    expect([lineOf('decidueye'), stageOf('decidueye')]).toEqual(['decidueye', 0]);
  });

  it('is evolved from an owned Dartrix, then saved and read back', () => {
    const wallet = { coins: 10_000, owned: ['dartrix'] as SpeciesId[], materials: { rowlet: { normal: 20, hard: 20, nightmare: 20 } } };
    const next = evolve(wallet, 'dartrix')!;
    expect(next.owned).toEqual(['decidueye-partner']);
    const saved = sanitize(JSON.parse(JSON.stringify({ version: 4, owned: next.owned, species: 'decidueye-partner' })));
    expect(saved.owned).toEqual(['decidueye-partner']);
    expect(rosterOf(saved)).toContain('decidueye-partner');
    expect(sanitize({ version: 4, owned: ['decidueye'] }).owned ?? []).toEqual([]);
  });

  it('walks the town with its own sheet, shiny too', () => {
    expect(playerSprite('decidueye-partner')).toBe(SPRITE_KEYS.decidueye);
    expect(playerSprite('decidueye-partner', true)).toBe(lookKey(SPRITE_KEYS.decidueye, true));
  });

  it('a line that names Decidueye is the guardian, never the player\'s look; its own quote is', () => {
    const me = { species: 'decidueye-partner', shiny: true } as const;
    expect(lineFace('Decidueye: «Aquí acaban los caminos.»', 'bossPre', me)).toEqual({ sprite: SPRITE_KEYS.decidueye, emotion: 'Determined' });
    expect(lineFace('«Aquí sigo.»', 'bossPre', me)).toEqual({ sprite: lookKey(SPRITE_KEYS.decidueye, true), emotion: 'Worried' });
  });

  it('travels the net as itself, and the guardian id is never a player', () => {
    for (const [species, read] of [['decidueye-partner', 'decidueye-partner'], ['decidueye', 'mimikyu']] as const) {
      const hello = decodeMessage(encodeMessage({ t: 'hello', species: species as SpeciesId, loadout: [] }));
      expect(hello?.t === 'hello' && hello.species).toBe(read);
    }
  });

  it('meets the same guardian fight a Mimikyu would', () => {
    const fight = (species: SpeciesId) => {
      let world: WorldState = startRun(7, { species }, 8, 'misty-forest').world;
      // The first ticks, before the player's own HP or reach can change what the guardian does.
      let fired = 0;
      for (let i = 0; i < 180; i++) {
        world = step(world, IDLE, FIXED_DT_MS);
        fired = Math.max(fired, world.projectiles.length);
      }
      return { enemies: world.enemies, shots: world.projectiles, fired };
    };
    const own = fight('decidueye-partner');
    expect(own.enemies[0]!.species).toBe('decidueye');
    // The comparison means nothing unless the guardian acted.
    expect(own.fired).toBeGreaterThan(0);
    expect(own).toEqual(fight('mimikyu'));
  });
});
