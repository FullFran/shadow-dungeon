import { describe, expect, it } from 'vitest';
import { DUNGEONS, OSSUARY } from '../../src/data/dungeons';
import { WORLD } from '../../src/data/world';
import { unlockedDungeons } from '../../src/core/dungeon-select';
import { entranceState } from '../../src/town/overworld';
import { flakeAt } from '../../src/town/ambience';
import { buildTownGrid } from '../../src/town/map';
import { isWall } from '../../src/core/tiles';
import { snowCap } from '../../src/town/snow-cap';

describe('the Aldea del Último Invierno', () => {
  it('lies east of the Ciénaga, linked both ways, and holds the only Frozen Ossuary entrance', () => {
    expect(WORLD.cienaga.links.find((l) => l.id === 'east')).toMatchObject({ to: 'invierno', toLink: 'west' });
    expect(WORLD.invierno.links.find((l) => l.id === 'west')).toMatchObject({ to: 'cienaga', toLink: 'east' });
    const entrances = Object.values(WORLD).flatMap((m) => m.entrances.filter((e) => e.dungeon === OSSUARY.id).map(() => m.id));
    expect(entrances).toEqual(['invierno']);
  });

  it('keeps the Ossuary sealed until the Toxic Swamp is cleared', () => {
    const registry = DUNGEONS.map((d) => d.id);
    const before = ['crypt-of-the-sword-king', 'misty-forest', 'flooded-caves'];
    const open = (cleared: string[]) => unlockedDungeons(new Set(cleared)).map((d) => d.id);
    expect(entranceState(OSSUARY.id, open(before), registry)).toBe('locked');
    expect(entranceState(OSSUARY.id, open([...before, 'toxic-swamp']), registry)).toBe('open');
  });

  it('is under snow: its ground, its props and the air', () => {
    expect(WORLD.invierno.look).toMatchObject({ ground: 'snow', snow: true });
    for (let i = 0; i < 60; i++) for (const ms of [0, 900, 60_000]) {
      const flake = flakeAt(i, ms, 512, 320);
      expect(flake.x >= 0 && flake.x < 512 && flake.y >= 0 && flake.y < 320).toBe(true);
    }
  });

  it('has Lunatone, whose words end at the shrine on Lunatic, with room to stand in front', () => {
    const moon = WORLD.invierno.npcs.find((n) => n.opens === 'lunatic')!;
    expect(moon.species).toBe('lunatone');
    expect(moon.lines.at(-1)).toBe('world.npc.moon.open');
    expect(moon.news!.lines.at(-1)).toBe('world.npc.moon.open');
    expect(isWall(buildTownGrid(WORLD.invierno), moon.x, moon.y + 1)).toBe(false);
  });

  it('lays snow on the top of a sprite, freezes its moss and leaves its outline, base and transparent pixels', () => {
    const w = 4;
    const h = 20;
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 5; y < h; y++) for (let x = 0; x < 3; x++) data.set([90, 60, 30, 255], (y * w + x) * 4);
    data.set([110, 130, 40, 255], (15 * w + 1) * 4);
    snowCap(data, w, h);
    const at = (x: number, y: number) => [...data.slice((y * w + x) * 4, (y * w + x) * 4 + 4)];
    expect(at(0, 5)).toEqual([90, 60, 30, 255]);
    expect(at(0, 6)).toEqual([240, 246, 254, 255]);
    expect(at(0, h - 1)).toEqual([90, 60, 30, 255]);
    const moss = at(1, 15);
    expect(moss[2]!).toBeGreaterThan(moss[1]!);
    expect(at(3, 6)).toEqual([0, 0, 0, 0]);
    expect(at(0, 4)).toEqual([0, 0, 0, 0]);
  });
});
