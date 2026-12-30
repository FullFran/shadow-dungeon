import { describe, expect, it } from 'vitest';
import { drawFrost, FROST_FROM, frostOf, ossuaryDecor } from '../../src/adapters/ossuary-decor';
import { generateFloor } from '../../src/core/dungeon';
import { isWall } from '../../src/core/tiles';

describe('ossuary decor', () => {
  it('hangs icicles and sleepers only on lit wall faces, the same every time', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const floor = generateFloor(seed, 3);
      const decor = ossuaryDecor(floor);
      expect(ossuaryDecor(structuredClone(floor))).toEqual(decor);
      expect(decor.icicles.length).toBeGreaterThan(0);
      for (const t of [...decor.icicles, ...decor.sleepers]) {
        expect(isWall(floor, t.x, t.y)).toBe(true);
        expect(isWall(floor, t.x, t.y + 1)).toBe(false);
      }
    }
  });

  it('shows no frost on a short stop and all of it when the cold bites', () => {
    expect(frostOf(0)).toBe(0);
    expect(frostOf(FROST_FROM)).toBe(0);
    expect(frostOf(0.65)).toBeGreaterThan(0);
    expect(frostOf(0.65)).toBeLessThan(1);
    expect(frostOf(1)).toBe(1);
  });

  it('paints nothing over the screen until the frost shows', () => {
    const calls: string[] = [];
    const pen = {
      fillStyle: '',
      fillRect: () => calls.push('rect'),
      createRadialGradient: () => ({ addColorStop: () => undefined }),
    } as unknown as Parameters<typeof drawFrost>[0];
    drawFrost(pen, 800, 600, 0.2, 0);
    expect(calls).toEqual([]);
    drawFrost(pen, 800, 600, 0.9, 0);
    expect(calls).toEqual(['rect']);
  });
});
