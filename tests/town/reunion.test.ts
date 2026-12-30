import { describe, expect, it } from 'vitest';
import { memoryStore } from '../../src/adapters/storage';
import { galleryGroups, galleryUnlocked } from '../../src/app/lore-gallery';
import { readGallerySeen } from '../../src/app/gallery-seen';
import { hasSeenSimaScene, markSimaSceneSeen } from '../../src/app/sima-cinematic';
import { TILE, wallAt } from '../../src/core/tiles';
import { DUNGEONS, OSSUARY } from '../../src/data/dungeons';
import { REUNION_CAST, REUNION_LINES, REUNION_STAGE, reunionKey } from '../../src/data/reunion';
import { WORLD } from '../../src/data/world';
import { catalog, LANGUAGES } from '../../src/i18n';
import { buildTownGrid } from '../../src/town/map';
import { mapNow, npcView } from '../../src/town/residents';
import { reunionOnArrival, reunionSpoken, startReunion, stepReunion } from '../../src/town/reunion';

const CLEARED = new Set<string>([OSSUARY.id]);
const NONE = new Set<string>();

describe('the first answered plea: the shopkeeper\'s sister', () => {
  it('walks up to the shop, says every line in turn and ends', () => {
    let s = startReunion(TILE);
    for (let i = 0; i < 100 && s.phase === 'walk'; i++) s = stepReunion(s, 50, TILE);
    expect(s.phase).toBe('talk');
    for (let i = 0; i < REUNION_LINES.length; i++) {
      expect(s).toMatchObject({ phase: 'talk', line: i });
      expect(stepReunion(s, 5000, TILE)).toEqual(s);
      s = reunionSpoken(s);
    }
    expect(s.phase).toBe('done');
  });

  it('plays alone, once, only after the Ossuary', () => {
    const base = { inRoom: false, startWindow: false, seen: false, cleared: CLEARED };
    expect(reunionOnArrival(base)).toBe(true);
    expect(reunionOnArrival({ ...base, inRoom: true })).toBe(false);
    expect(reunionOnArrival({ ...base, startWindow: true })).toBe(false);
    expect(reunionOnArrival({ ...base, seen: true })).toBe(false);
    expect(reunionOnArrival({ ...base, cleared: new Set(DUNGEONS.map((d) => d.id).filter((id) => id !== OSSUARY.id)) })).toBe(false);
  });

  it('can be watched again from the gallery once seen', () => {
    const store = memoryStore();
    const entry = galleryGroups().flatMap((g) => g.entries).find((e) => e.scene.kind === 'reunion')!;
    expect(galleryUnlocked(entry.scene, readGallerySeen(store, true))).toBe(false);
    markSimaSceneSeen(store, 'reunion');
    expect(hasSeenSimaScene(store, 'reunion')).toBe(true);
    expect(galleryUnlocked(entry.scene, readGallerySeen(store, true))).toBe(true);
  });

  it('is the sister the plea describes, on open ground, in both languages', () => {
    const grid = buildTownGrid(WORLD[REUNION_STAGE.map]);
    for (const p of [REUNION_STAGE.player, REUNION_STAGE.enter, REUNION_STAGE.speak]) expect(wallAt(grid, { x: p.x * TILE, y: p.y * TILE }), JSON.stringify(p)).toBe(false);
    expect(catalog('es')['sima.plea.shop.1']).toContain('muesca');
    for (const language of LANGUAGES) for (let i = 0; i < REUNION_LINES.length; i++) expect(catalog(language)[reunionKey(i)], `${language} ${i}`).toBeTruthy();
    expect(WORLD.refugio.npcs.find((n) => n.id === REUNION_STAGE.npcId)!.species).toBe(REUNION_CAST.sister.species);
  });
});

describe('the town after the Ossuary', () => {
  it('has Mightyena by the shop only then; the other maps are the same object', () => {
    expect(mapNow(WORLD.refugio, NONE).npcs.some((n) => n.id === 'sister')).toBe(false);
    expect(mapNow(WORLD.refugio, CLEARED)).toBe(WORLD.refugio);
    expect(mapNow(WORLD.lago, NONE)).toBe(WORLD.lago);
  });

  it('talks about it: every neighbour with news tells it only once the dungeon is cleared', () => {
    const tellers = Object.values(WORLD).flatMap((m) => m.npcs).filter((n) => n.news);
    expect(tellers.map((n) => n.id).sort()).toEqual(['hermit', 'keys', 'moon', 'shop', 'storyteller', 'waker']);
    for (const npc of tellers) {
      expect(npcView(npc, undefined).lines).toEqual(npc.lines);
      const told = npcView(npc, undefined, new Set([npc.news!.after])).lines;
      expect(told.slice(0, npc.news!.lines.length)).toEqual(npc.news!.lines);
      if (npc.opens) expect(told.at(-1)).toBe(npc.lines.at(-1));
      for (const language of LANGUAGES) for (const key of told) expect(catalog(language)[key], `${language} ${key}`).toBeTruthy();
    }
  });
});
