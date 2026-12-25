import type { Vec2 } from '../core/vec';

/** The altar of boons as this peer sees it: where it stands, and whether it already took its boon there (core/altar.ts). */
export interface AltarMark {
  pos: Vec2;
  used: boolean;
}

/** Its colour on the minimap and its glow: jade, apart from the Eclipse altar's red. */
export const ALTAR_COLOR = '#5fe0b0';

/** The altar in world units, under the actors: a stepped stone with a jade flame floating over its bowl; spent, a cold stone. */
export function drawBoonAltar(ctx: CanvasRenderingContext2D, altar: AltarMark, timeMs: number): void {
  const x = Math.round(altar.pos.x);
  const y = Math.round(altar.pos.y);
  const lit = !altar.used;
  const rect = (color: string, dx: number, dy: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + dx, y + dy, w, h);
  };
  if (lit) {
    const g = ctx.createRadialGradient(x, y - 14, 0, x, y - 14, 42);
    g.addColorStop(0, 'rgba(95, 224, 176, 0.65)');
    g.addColorStop(1, 'rgba(95, 224, 176, 0)');
    ctx.globalAlpha = 0.6 + 0.25 * Math.sin(timeMs / 480);
    ctx.fillStyle = g;
    ctx.fillRect(x - 42, y - 56, 84, 84);
    ctx.globalAlpha = 1;
  }
  // Two steps, a waisted column and the bowl, each with its lit top edge.
  rect('#15191d', -18, 6, 36, 8);
  rect('#3c474c', -17, 6, 34, 6);
  rect('#6b7b7c', -17, 6, 34, 1);
  rect('#15191d', -13, 0, 26, 6);
  rect('#4a575b', -12, 0, 24, 5);
  rect('#7d8f8e', -12, 0, 24, 1);
  rect('#15191d', -7, -10, 14, 10);
  rect('#3c474c', -6, -10, 12, 10);
  rect('#566568', -6, -10, 3, 10);
  rect('#15191d', -12, -16, 24, 7);
  rect('#566568', -11, -15, 22, 5);
  rect('#8ea09e', -11, -15, 22, 1);
  // The rune on the column.
  rect(lit ? ALTAR_COLOR : '#2b3336', -1, -8, 2, 5);
  rect(lit ? ALTAR_COLOR : '#2b3336', -3, -6, 6, 1);
  if (!lit) return;
  // The flame: stacked pixel rows that sway, a light core inside.
  const bob = Math.round(Math.sin(timeMs / 420) * 1.5);
  const sway = Math.round(Math.sin(timeMs / 190));
  const rows: readonly (readonly [number, number])[] = [[2, 1], [4, 1], [6, 0], [8, 0], [10, 0], [10, 0], [8, 0], [6, 0]];
  rows.forEach(([w, drift], i) => rect(i < 2 ? '#a9f5d6' : ALTAR_COLOR, -w / 2 + drift * sway, -35 + bob + i * 2, w, 2));
  rect('#eafff6', -2, -27 + bob, 4, 5);
  // Three motes rising.
  for (let i = 0; i < 3; i++) {
    const p = (timeMs / 1600 + i / 3) % 1;
    ctx.globalAlpha = 1 - p;
    rect('#a9f5d6', Math.round((i - 1) * 9 + Math.sin(timeMs / 300 + i * 2) * 2), Math.round(-16 - p * 26), 2, 2);
  }
  ctx.globalAlpha = 1;
}
