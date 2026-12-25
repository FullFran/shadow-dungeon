import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { TOWN, TOWN_PROPS } from '../../src/data/town';
import { TOWN_TOUR } from '../../src/data/town-tour';
import { catalog, LANGUAGES } from '../../src/i18n';
import { npcLines } from '../../src/town/dialog';
import { NPC_SERVICE } from '../../src/town/town-menu';
import { interactKind } from '../../src/ui/world-tooltip-model';

/** Issue #69; owner, 2026-11-12: "el mercader de objetos no está, hay que ponerlo". */
const merchant = TOWN.npcs.find((n) => n.id === 'items');

describe('the item merchant of the Refugio', () => {
  it('is Kecleon, and its talk ends in the item stall', () => {
    expect(merchant).toMatchObject({ role: 'items', species: 'kecleon', opens: 'items' });
    expect(NPC_SERVICE[merchant!.opens!]).toBe('items');
    expect(interactKind({ kind: 'npc', npc: merchant! })).toBe('shop');
  });

  it('stands at a stall of its own, not at Mimikyu\'s', () => {
    const stall = TOWN.props.find((p) => p.kind === 'stall-items')!;
    expect(existsSync(`public/tiles/town/${TOWN_PROPS['stall-items'].file}`)).toBe(true);
    expect(TOWN_PROPS['stall-items'].file).not.toBe(TOWN_PROPS.stall.file);
    expect(Math.abs(merchant!.x - (stall.x + 1))).toBeLessThanOrEqual(2);
    expect(merchant!.y - stall.y).toBeLessThanOrEqual(3);
  });

  it('has its name, its lines and its tour stop in every language', () => {
    const stop = TOWN_TOUR.stops.find((s) => s.id === 'items')!;
    expect(stop.look).toEqual({ x: merchant!.x + 0.5, y: merchant!.y + 0.5 });
    for (const language of LANGUAGES) {
      const text = catalog(language);
      for (const key of ['town.name.items', ...npcLines(merchant!, 0), 'town.tour.items.1', 'town.tour.items.2']) expect(text[key], `${language} ${key}`).toBeTruthy();
    }
  });
});
