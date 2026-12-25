import { hash01 } from '../../ui/eclipse';
import { BLEED, disc, embers, fillAll, glow, gradient, STAGE, stars } from '../prologue-scenes';
import { figure, floorBand, GROUND, type SceneDraw } from '../story-scenes';

/**
 * Torchic's tableaux (docs/story-quests.md, La Senda de la Brasa): one small
 * circle of light in a dark that fills the stage; the same flame passed round
 * a row of braziers, or one lantern lit beside it; and a night burnt out, charred posts over red ash.
 */
const { w: W, h: H } = STAGE;

/** A flame of a few cells, flickering over `x`, `y` (its base). */
function flame(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, ms: number, seed: number): void {
  const sway = Math.round(Math.sin(ms / 170 + seed * 3) * 1.4);
  const tall = size + Math.round(Math.sin(ms / 110 + seed) * 1.5);
  glow(ctx, x, y - tall / 2, size * 5, '#ff9a3a', 0.2 + 0.05 * Math.sin(ms / 300 + seed));
  disc(ctx, x, y - 2, Math.max(2, Math.round(size / 2)), '#e8582a');
  ctx.fillStyle = '#e8582a';
  ctx.fillRect(x - 1 + sway, y - tall - 2, 3, tall);
  ctx.fillStyle = '#ffd447';
  ctx.fillRect(x - 1, y - Math.round(tall / 2) - 1, 2, Math.round(tall / 2));
}

/** Dark to the edges, and one small round of lit floor where the little fire is. */
const kindling: SceneDraw = (ctx, t, panel) => {
  fillAll(ctx, gradient(ctx, -BLEED, H, [[0, '#010103'], [0.7, '#0a0608'], [1, '#000000']]));
  floorBand(ctx, '#0e0a0c');
  const x = Math.round(W * (panel.figure?.x ?? 0.5));
  const breathe = 0.02 * Math.sin(t.localMs / 700);
  glow(ctx, x, GROUND - 14, 64, '#ffb050', 0.22 + breathe);
  glow(ctx, x, GROUND - 6, 30, '#ffd890', 0.2 + breathe);
  embers(ctx, t.localMs, 8, 0.25, ['#ffb050', '#ffd447']);
  figure(ctx, t, panel, '#ffb050', 0.2);
};

/** A row of braziers, each lit from the one before it. */
const hearth: SceneDraw = (ctx, t, panel) => {
  fillAll(ctx, gradient(ctx, -BLEED, H, [[0, '#0a0610'], [0.7, '#2a1410'], [1, '#000000']]));
  stars(ctx, t.localMs, 0.3, 24, 113);
  floorBand(ctx, '#2a1a14');
  [0.14, 0.64, 0.76, 0.88].forEach((at, i) => {
    const x = Math.round(W * at);
    ctx.fillStyle = '#0c0808';
    ctx.fillRect(x - 6, GROUND - 14, 13, 4);
    ctx.fillRect(x - 4, GROUND - 10, 2, 10);
    ctx.fillRect(x + 3, GROUND - 10, 2, 10);
    flame(ctx, x, GROUND - 14, 8, t.localMs, i);
  });
  embers(ctx, t.localMs, 18, 0.4, ['#ff9a3a', '#ffd447']);
  figure(ctx, t, panel, '#ffc070', 0.25);
};

/** One hanging lantern, lit beside the line: two lights, hers and the one it lent. */
const lantern: SceneDraw = (ctx, t, panel) => {
  fillAll(ctx, gradient(ctx, -BLEED, H, [[0, '#04060a'], [0.7, '#0c1210'], [1, '#000000']]));
  floorBand(ctx, '#101612');
  const x = Math.round(W * 0.68);
  ctx.fillStyle = '#0c0808';
  ctx.fillRect(x + 9, GROUND - 46, 2, 46);
  ctx.fillRect(x - 1, GROUND - 46, 12, 2);
  ctx.fillRect(x - 1, GROUND - 44, 1, 8);
  flame(ctx, x, GROUND - 26, 6, t.localMs, 1);
  ctx.strokeStyle = '#3a2a20';
  ctx.strokeRect(x - 5.5, GROUND - 36.5, 11, 13);
  glow(ctx, Math.round(W * (panel.figure?.x ?? 0.5)), GROUND - 12, 40, '#ffb050', 0.18);
  figure(ctx, t, panel, '#ffc070', 0.25);
};

/** What a fire that lets nobody near leaves: black posts, red ash, smoke, no flame. */
const ashes: SceneDraw = (ctx, t, panel) => {
  fillAll(ctx, gradient(ctx, -BLEED, H, [[0, '#0a0406'], [0.65, '#2a0e0c'], [1, '#000000']]));
  floorBand(ctx, '#1a100e');
  ctx.fillStyle = '#050303';
  for (let i = 0; i < 11; i++) {
    const x = Math.round(hash01(i + 600) * W);
    const tall = 14 + Math.round(hash01(i + 601) * 40);
    ctx.fillRect(x, GROUND - tall, 3, tall);
    ctx.fillRect(x - 3, GROUND - tall + 6, 4, 2);
  }
  for (let i = 0; i < 40; i++) {
    const on = 0.25 + 0.35 * Math.abs(Math.sin(t.localMs / 1300 + i));
    ctx.fillStyle = `rgba(220, 80, 40, ${on})`;
    ctx.fillRect(Math.round(hash01(i + 610) * W), Math.round(GROUND - 2 + hash01(i + 611) * 24), 2, 1);
  }
  for (let i = 0; i < 16; i++) {
    const rise = (t.localMs / (50 + hash01(i + 620) * 40) + hash01(i + 621) * GROUND) % GROUND;
    ctx.fillStyle = 'rgba(150, 130, 130, 0.22)';
    ctx.fillRect(Math.round(hash01(i + 622) * W), Math.round(GROUND - rise), 2, 3);
  }
  figure(ctx, t, panel, '#ff8a60', 0.35);
};

export const TORCHIC_SCENES = { kindling, hearth, lantern, ashes } as const;
