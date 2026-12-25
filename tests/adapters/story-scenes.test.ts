import { describe, expect, it } from 'vitest';
import { drawStoryScene } from '../../src/adapters/story-scenes';
import type { StoryPanel } from '../../src/app/story';
import type { ChallengeLine } from '../../src/data/dungeons';
import { STORY_QUESTS } from '../../src/data/story-quests';

/** A canvas that records every call whose numbers are not finite. */
function strictCanvas(): { ctx: CanvasRenderingContext2D; bad: string[]; calls: () => number } {
  const bad: string[] = [];
  let calls = 0;
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (target, name: string) => target[name] ?? ((...args: unknown[]) => {
      calls++;
      if (args.some((a) => a === undefined || (typeof a === 'number' && !Number.isFinite(a)))) bad.push(`${name}(${args.join(', ')})`);
      return { addColorStop() {} };
    }),
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, bad, calls: () => calls };
}

/**
 * The scene files and story-scenes.ts import each other. A scene that reads one
 * of its helpers while loading (a module constant built on `GROUND`) stops the
 * game from starting in the browser; here it only reads as undefined, so it
 * shows as a coordinate that is not a number.
 */
describe('story scenes', () => {
  for (const [line, quest] of Object.entries(STORY_QUESTS)) {
    it(`${line}: every panel draws at real coordinates`, () => {
      const beats = quest!.chapters.flatMap((c) => [...c.before, ...c.after]);
      expect(beats.length).toBeGreaterThan(0);
      for (const beat of beats) {
        const { ctx, bad, calls } = strictCanvas();
        const panel = { ...beat, line: line as ChallengeLine } as unknown as StoryPanel;
        for (const localMs of [0, 1700, 4300]) drawStoryScene(ctx, panel, { localMs, progress: 0.5, sheets: null }, { x: 0.5, y: 0.5, zoom: 1 }, 1);
        expect(calls(), beat.scene).toBeGreaterThan(0);
        expect(bad, beat.scene).toEqual([]);
      }
    });
  }
});
