import { hash01 } from '../../ui/eclipse';
import { BLEED, disc, fillAll, glow, gradient, STAGE, stars } from '../prologue-scenes';
import { figure, floorBand, GROUND, type SceneDraw } from '../story-scenes';

/**
 * Rowlet's tableaux (docs/story-quests.md, La Senda de la Siesta): a sky with
 * the empty ring where the day was, a low branch to nap on, a watch kept by a
 * small fire, and a bare tree too tall to see the top of.
 */
const { w: W, h: H } = STAGE;

const BARK = '#0c0a0c';

/** The sun that is not there: a thin ring over a sky that is neither night nor day. */
function emptySun(ctx: CanvasRenderingContext2D, x: number, y: number, ms: number): void {
  glow(ctx, x, y, 46, '#8a4a5a', 0.18 + 0.03 * Math.sin(ms / 900));
  disc(ctx, x, y, 14, '#c0707a');
  disc(ctx, x, y, 12, '#161020');
}

const dusk = (ctx: CanvasRenderingContext2D, ms: number): void => {
  fillAll(ctx, gradient(ctx, -BLEED, H, [[0, '#0a0c18'], [0.65, '#241a30'], [1, '#000000']]));
  stars(ctx, ms, 0.35, 30, 722);
};

/** A few leaves drifting down, slower than anything awake. */
function leaves(ctx: CanvasRenderingContext2D, ms: number, count: number): void {
  ctx.fillStyle = '#4a7a3a';
  for (let i = 0; i < count; i++) {
    const fall = (ms / (90 + hash01(i + 700) * 60) + hash01(i + 701) * GROUND) % GROUND;
    const x = Math.round(hash01(i + 702) * W + Math.sin(ms / 800 + i) * 6);
    ctx.fillRect(x, Math.round(fall), 3, 2);
  }
}

const noonless: SceneDraw = (ctx, t, panel) => {
  dusk(ctx, t.localMs);
  emptySun(ctx, Math.round(W * 0.5), 34, t.localMs);
  floorBand(ctx, '#14101c');
  ctx.fillStyle = BARK;
  for (let i = 0; i < 14; i++) {
    const x = Math.round(hash01(i + 710) * W);
    const tall = 10 + Math.round(hash01(i + 711) * 26);
    ctx.fillRect(x, GROUND - tall, 3, tall);
    disc(ctx, x + 1, GROUND - tall, 5 + Math.round(hash01(i + 712) * 5), BARK);
  }
  figure(ctx, t, panel, '#b0a0d0', 0.2);
};

/** A low branch from the left, the figure sitting on it. */
const roost: SceneDraw = (ctx, t, panel) => {
  // The top of the branch the sleeper sits on, clear of the caption.
  const perch = GROUND - 44;
  dusk(ctx, t.localMs);
  floorBand(ctx, '#121a14');
  ctx.fillStyle = BARK;
  ctx.fillRect(-BLEED, 0, BLEED + 22, GROUND);
  ctx.fillRect(22, perch, Math.round(W * 0.62), 5);
  ctx.fillRect(Math.round(W * 0.3), perch - 8, 3, 9);
  for (let i = 0; i < 18; i++) disc(ctx, Math.round(hash01(i + 720) * W * 0.7), Math.round(hash01(i + 721) * 30), 8, '#101c14');
  leaves(ctx, t.localMs, 7);
  figure(ctx, t, panel, '#a0d090', 0.2, 2.4, perch + 4);
};

/** A watch kept: one small fire, and the dark it looks out on. */
const vigil: SceneDraw = (ctx, t, panel) => {
  dusk(ctx, t.localMs);
  floorBand(ctx, '#161420');
  const x = Math.round(W * 0.76);
  const flicker = Math.round(Math.sin(t.localMs / 120) * 1.5);
  glow(ctx, x, GROUND - 8, 52, '#ffb45a', 0.24);
  ctx.fillStyle = BARK;
  ctx.fillRect(x - 8, GROUND - 3, 17, 3);
  ctx.fillStyle = '#e8582a';
  ctx.fillRect(x - 3, GROUND - 10 - flicker, 7, 7 + flicker);
  ctx.fillStyle = '#ffd447';
  ctx.fillRect(x - 1, GROUND - 8 - flicker, 3, 5 + flicker);
  figure(ctx, t, panel, '#ffd0a0', 0.2);
};

/** A bare trunk that leaves the stage, one branch after another, and no top. */
const treetop: SceneDraw = (ctx, t, panel) => {
  dusk(ctx, t.localMs);
  emptySun(ctx, Math.round(W * 0.2), 24, t.localMs);
  floorBand(ctx, '#141018');
  const x = Math.round(W * 0.68);
  ctx.fillStyle = BARK;
  ctx.fillRect(x - 7, -BLEED, 14, GROUND + BLEED);
  for (let i = 0; i < 5; i++) {
    const y = GROUND - 26 - i * 24;
    const side = i % 2 === 0 ? -1 : 1;
    const reach = 34 - i * 4;
    ctx.fillRect(side < 0 ? x - 7 - reach : x + 7, y, reach, 3);
    ctx.fillRect(side < 0 ? x - 7 - reach : x + 4 + reach, y - 7, 3, 8);
  }
  leaves(ctx, t.localMs, 4);
  figure(ctx, t, panel, '#c0b0e0', 0.25);
};

export const ROWLET_SCENES = { noonless, roost, vigil, treetop } as const;
