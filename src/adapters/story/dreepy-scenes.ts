import { SPRITE_KEYS } from '../../data/sprites';
import { hash01 } from '../../ui/eclipse';
import { BLEED, disc, embers, fillAll, glow, gradient, silhouette, STAGE, stars } from '../prologue-scenes';
import { figure, floorBand, GROUND, type SceneDraw } from '../story-scenes';

/**
 * Dreepy's tableaux (docs/story-quests.md, La Senda del Mar Viejo): the sea it
 * lived in once, with the light coming from above; the same place dried out,
 * shells and a mast half buried; and a launch, the dark streaked by what has
 * just been let go.
 */
const { w: W, h: H } = STAGE;

/** Under the old sea: shafts of light from the surface, bubbles, weed swaying on the bed. */
const sea: SceneDraw = (ctx, t, panel) => {
  fillAll(ctx, gradient(ctx, -BLEED, H, [[0, '#1a4a5a'], [0.45, '#0a2436'], [1, '#02060c']]));
  for (let i = 0; i < 5; i++) {
    const x = W * (0.1 + 0.2 * i) + Math.sin(t.localMs / 2600 + i) * 8;
    ctx.fillStyle = `rgba(170, 230, 230, ${0.05 + 0.03 * Math.sin(t.localMs / 1400 + i * 2)})`;
    ctx.beginPath();
    ctx.moveTo(x, -BLEED);
    ctx.lineTo(x + 14, -BLEED);
    ctx.lineTo(x - 6, GROUND);
    ctx.lineTo(x - 40, GROUND);
    ctx.fill();
  }
  floorBand(ctx, '#12262a');
  ctx.fillStyle = '#16403a';
  for (let i = 0; i < 16; i++) {
    const x = Math.round(hash01(i + 500) * W);
    const tall = 8 + Math.round(hash01(i + 501) * 20);
    for (let k = 0; k < tall; k += 2) ctx.fillRect(x + Math.round(Math.sin(t.localMs / 900 + i + k * 0.2) * (k / 9)), GROUND - 4 - k, 2, 2);
  }
  for (let i = 0; i < 18; i++) {
    const rise = (t.localMs / (26 + hash01(i + 510) * 30) + hash01(i + 511) * H) % H;
    ctx.fillStyle = 'rgba(200, 240, 255, 0.5)';
    ctx.fillRect(Math.round(hash01(i + 512) * W), Math.round(H - rise), 1 + (i % 2), 1 + (i % 2));
  }
  figure(ctx, t, panel, '#9ae8e0', 0.35);
};

/** The bed with no water: cracked ground, shells, a mast leaning out of the sand under a clear night. */
const seabed: SceneDraw = (ctx, t, panel) => {
  fillAll(ctx, gradient(ctx, -BLEED, H, [[0, '#04040a'], [0.65, '#1a1420'], [1, '#000000']]));
  stars(ctx, t.localMs, 0.6, 46, 91);
  floorBand(ctx, '#2a2018');
  // The mast of what used to sail here.
  ctx.fillStyle = '#1c1410';
  for (let i = 0; i < 62; i++) ctx.fillRect(Math.round(W * 0.76 + i * 0.35), GROUND - 4 - i, 4, 1);
  ctx.fillRect(Math.round(W * 0.76), GROUND - 46, 28, 3);
  // Cracks and shells.
  ctx.fillStyle = '#120c0a';
  for (let i = 0; i < 26; i++) ctx.fillRect(Math.round(hash01(i + 520) * W), Math.round(GROUND - 2 + hash01(i + 521) * 30), 3 + Math.round(hash01(i + 522) * 9), 1);
  for (let i = 0; i < 9; i++) {
    const x = Math.round(hash01(i + 530) * W);
    const y = Math.round(GROUND + hash01(i + 531) * 16);
    disc(ctx, x, y, 2, '#8a7c6a');
    ctx.fillStyle = '#c8bca4';
    ctx.fillRect(x - 1, y - 2, 2, 1);
  }
  // Where the water stood: a faint line high on the dark.
  glow(ctx, W / 2, 34, 110, '#6ac0c8', 0.07 + 0.02 * Math.sin(t.localMs / 1800));
  figure(ctx, t, panel, '#c8b8ff', 0.4);
};

/** A launch: speed lines across the dark and small shapes shot ahead, curving back. */
const launch: SceneDraw = (ctx, t, panel) => {
  fillAll(ctx, gradient(ctx, -BLEED, H, [[0, '#06040e'], [0.7, '#161030'], [1, '#000000']]));
  stars(ctx, t.localMs, 0.3, 30, 97);
  floorBand(ctx, '#181228');
  for (let i = 0; i < 22; i++) {
    const x = ((t.localMs / (4 + hash01(i + 540) * 5) + hash01(i + 541) * W) % (W + 80)) - 40;
    ctx.fillStyle = `rgba(190, 170, 255, ${0.12 + 0.2 * hash01(i + 542)})`;
    ctx.fillRect(Math.round(x), Math.round(hash01(i + 543) * GROUND), 10 + Math.round(hash01(i + 544) * 22), 1);
  }
  // Two let go together: out to the right and round, back again.
  for (const phase of [0, 1]) {
    const a = t.localMs / 1100 + phase * 0.9;
    const x = W * 0.62 + Math.sin(a) * W * 0.24;
    const y = 52 + phase * 16 + Math.cos(a) * 14;
    glow(ctx, x, y - 6, 18, '#8affd8', 0.14);
    silhouette(ctx, t.sheets, t.localMs, { sprite: SPRITE_KEYS.dreepy, anim: 'Walk', row: Math.cos(a) >= 0 ? 2 : 6, x, y, scale: 1.3, fill: '#05030a', rim: '#8affd8', shade: 0.25 });
  }
  embers(ctx, t.localMs, 10, 0.3, ['#c8b0ff', '#8affd8']);
  figure(ctx, t, panel, '#c8b0ff', 0.3);
};

export const DREEPY_SCENES = { sea, seabed, launch } as const;
