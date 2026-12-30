import type { Obstacle, Rect } from '../core/state';
import { isWall, TILE, type TileGrid, type TilePoint } from '../core/tiles';
import { decorHash } from './crypt-decor';

/**
 * The Frozen Ossuary drawn in code (presentation only, nothing collides with
 * it): the ice sheets of core/ice.ts, icicles and sleepers behind the lit
 * faces of walls, snow falling over the view, and the frost that closes in
 * on the screen while the cold builds up on a player who stands still.
 * Placement is a fixed hash of the tile, so a floor always looks the same.
 */
export interface OssuaryDecor {
  icicles: TilePoint[];
  /** Someone asleep inside the wall: a dark shape behind the ice. */
  sleepers: TilePoint[];
}

const ICICLE_CHANCE = 0.2;
const SLEEPER_CHANCE = 0.07;

export function ossuaryDecor(grid: TileGrid): OssuaryDecor {
  const icicles: TilePoint[] = [];
  const sleepers: TilePoint[] = [];
  for (let y = 0; y < grid.rows - 1; y++) {
    for (let x = 0; x < grid.cols; x++) {
      if (!isWall(grid, x, y) || isWall(grid, x, y + 1)) continue;
      const roll = decorHash(x, y, 61);
      if (roll < SLEEPER_CHANCE) sleepers.push({ x, y });
      else if (roll < SLEEPER_CHANCE + ICICLE_CHANCE) icicles.push({ x, y });
    }
  }
  return { icicles, sleepers };
}

/**
 * An ice sheet's tile at (x, y) px. It has to read as "slippery" at a glance:
 * a pale flat blue, lit rims only where the sheet ends, a slow gleam sliding
 * across the whole sheet and a hairline crack on some tiles.
 */
export function iceTile(ctx: CanvasRenderingContext2D, x: number, y: number, tx: number, ty: number, timeMs: number, ice: (tx: number, ty: number) => boolean): void {
  ctx.fillStyle = 'rgba(126, 196, 226, 0.42)';
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = 'rgba(222, 246, 255, 0.6)';
  if (!ice(tx, ty - 1)) ctx.fillRect(x, y, TILE, 2);
  if (!ice(tx - 1, ty)) ctx.fillRect(x, y, 1, TILE);
  if (!ice(tx + 1, ty)) ctx.fillRect(x + TILE - 1, y, 1, TILE);
  if (!ice(tx, ty + 1)) {
    ctx.fillStyle = 'rgba(20, 50, 74, 0.55)';
    ctx.fillRect(x, y + TILE - 2, TILE, 2);
  }
  // The gleam: diagonal steps, continuous from tile to tile.
  const band = 224;
  const at = (timeMs / 28) % band;
  for (let i = 0; i < 4; i++) {
    const row = y + i * 8;
    const start = (((at - x - row) % band) + band) % band;
    if (start >= TILE) continue;
    ctx.fillStyle = 'rgba(240, 252, 255, 0.34)';
    ctx.fillRect(x + start, row, Math.min(9, TILE - start), 8);
  }
  if (decorHash(tx, ty, 62) < 0.3) {
    const cx = x + 6 + Math.floor(decorHash(tx, ty, 63) * 14);
    const cy = y + 6 + Math.floor(decorHash(tx, ty, 64) * 12);
    ctx.fillStyle = 'rgba(236, 250, 255, 0.55)';
    for (let i = 0; i < 4; i++) ctx.fillRect(cx + i * 3, cy + (i % 2) * 2 + i, 3, 1);
  }
}

/** Icicles hanging from the lip of a wall's lit face. */
export function drawIcicles(ctx: CanvasRenderingContext2D, x: number, y: number, look: number): void {
  const top = y + TILE - 12;
  for (let i = 0; i < 4; i++) {
    const ix = x + 3 + i * 7 + Math.floor(look * 4);
    const length = 4 + Math.floor(((look * 13 + i * 0.37) % 1) * 7);
    ctx.fillStyle = '#9fd0e4';
    ctx.fillRect(ix, top, 3, Math.ceil(length / 2));
    ctx.fillRect(ix + 1, top, 1, length);
    ctx.fillStyle = '#e4f7ff';
    ctx.fillRect(ix, top, 1, Math.ceil(length / 2));
  }
}

/** A sleeper behind the ice of a wall: a curled dark shape under a pale pane, breathing no more. */
export function drawSleeper(ctx: CanvasRenderingContext2D, x: number, y: number, look: number, timeMs: number): void {
  const left = x + 4;
  const top = y + 9;
  ctx.fillStyle = '#5b8aa3';
  ctx.fillRect(left, top, 24, 20);
  ctx.fillStyle = '#7fb0c8';
  ctx.fillRect(left + 1, top + 1, 22, 18);
  // The shape: a round back, a head tucked in, one ear (or two).
  ctx.fillStyle = '#33506a';
  ctx.fillRect(left + 6, top + 8, 13, 9);
  ctx.fillRect(left + 8, top + 6, 9, 2);
  const head = look < 0.5 ? left + 4 : left + 15;
  ctx.fillRect(head, top + 9, 6, 6);
  ctx.fillRect(head + 1, top + 7, 1, 2);
  ctx.fillRect(head + 4, top + 7, 1, 2);
  // A closed eye.
  ctx.fillStyle = '#1b2c3d';
  ctx.fillRect(head + 2, top + 12, 2, 1);
  const gleam = 0.35 + 0.2 * Math.sin(timeMs / 1500 + look * 20);
  ctx.fillStyle = `rgba(235, 250, 255, ${gleam})`;
  ctx.fillRect(left + 3, top + 2, 2, 9);
  ctx.fillRect(left + 6, top + 2, 1, 6);
}

/** Snow falling over the view (deterministic from time), slanted by a slow wind. */
export function drawSnow(ctx: CanvasRenderingContext2D, view: Rect, timeMs: number, count = 46): void {
  const wrap = (v: number, span: number) => ((v % span) + span) % span;
  const spanX = view.width + 40;
  const spanY = view.height + 40;
  for (let i = 0; i < count; i++) {
    const near = decorHash(i, 0, 71);
    const fall = 14 + near * 26;
    // World anchored: walking moves you through the snow instead of dragging it along.
    const x = view.x - 20 + wrap(decorHash(i, 1, 72) * spanX - (timeMs / 1000) * (4 + near * 8) + Math.sin(timeMs / 1100 + i) * 7 - view.x, spanX);
    const y = view.y - 20 + wrap(decorHash(i, 2, 73) * spanY + (timeMs / 1000) * fall - view.y, spanY);
    ctx.fillStyle = `rgba(232, 246, 255, ${0.25 + 0.4 * near})`;
    const size = near > 0.75 ? 2 : 1;
    ctx.fillRect(Math.round(x), Math.round(y), size, size);
  }
}

/** The part of a 2D context the frost uses. */
type FrostPen = Pick<CanvasRenderingContext2D, 'fillStyle' | 'fillRect' | 'createRadialGradient'>;

/** Below this share of the grace the frost stays off, so a short stop (a cast, a dodge) shows nothing. */
export const FROST_FROM = 0.3;

/** How much frost shows for a chill of 0..1: nothing at first, all of it when the cold bites. */
export const frostOf = (chill: number): number => Math.max(0, Math.min(1, (chill - FROST_FROM) / (1 - FROST_FROM)));

/** The frost closing in from the edges of the screen (screen px): the warning that standing still is about to hurt. */
export function drawFrost(ctx: FrostPen, width: number, height: number, chill: number, timeMs: number): void {
  const frost = frostOf(chill);
  if (frost <= 0) return;
  const reach = Math.hypot(width, height) / 2;
  // It throbs once it bites.
  const alpha = 0.6 * frost * (chill >= 1 ? 0.85 + 0.15 * Math.sin(timeMs / 120) : 1);
  const veil = ctx.createRadialGradient(width / 2, height / 2, reach * (0.85 - 0.3 * frost), width / 2, height / 2, reach);
  veil.addColorStop(0, 'rgba(190, 230, 250, 0)');
  veil.addColorStop(1, `rgba(200, 236, 252, ${alpha})`);
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, width, height);
}

/** The Ossuary's fixed arenas: snow drifts and faint ice under them. */
export function drawOssuaryArena(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  for (let y = 0; y < height; y += TILE) {
    for (let x = 0; x < width; x += TILE) {
      const h = decorHash(x / TILE, y / TILE, 81);
      if (h >= 0.16) continue;
      ctx.fillStyle = h < 0.08 ? 'rgba(196, 222, 236, 0.13)' : 'rgba(110, 170, 200, 0.1)';
      ctx.fillRect(x + 3, y + 10, 26, 10);
      ctx.fillRect(x + 8, y + 7, 15, 16);
    }
  }
}

/** A column of an Ossuary arena: ice grown around old bones. */
export function drawOssuaryBlock(ctx: CanvasRenderingContext2D, rect: Obstacle, lift: number): void {
  const { x, y, width: w, height: h } = rect;
  const top = y - lift;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.fillRect(x - 3, y + h - 3, w + 6, 6);
  ctx.fillStyle = '#35526a';
  ctx.fillRect(x, top + h - 4, w, lift + 4);
  ctx.fillStyle = '#5f8ba4';
  ctx.fillRect(x, top, w, h);
  ctx.fillStyle = '#8fbdd2';
  ctx.fillRect(x + 3, top + 3, w - 6, h - 8);
  // Bones caught inside.
  ctx.fillStyle = '#cfc8b4';
  for (let i = 0; i < 3; i++) {
    const by = top + 9 + Math.floor((i * (h - 22)) / 2);
    const bx = x + 8 + Math.floor(decorHash(x, i, 82) * 8);
    ctx.fillRect(bx, by, w - 24, 2);
    ctx.fillRect(bx - 2, by - 1, 3, 4);
    ctx.fillRect(bx + w - 25, by - 1, 3, 4);
  }
  // Snow on top, a lit edge, icicles down the front.
  ctx.fillStyle = '#e6f5fc';
  ctx.fillRect(x - 1, top - 2, w + 2, 4);
  ctx.fillRect(x + 4, top - 4, w - 14, 2);
  ctx.fillStyle = 'rgba(240, 252, 255, 0.7)';
  ctx.fillRect(x + 4, top + 5, 2, h - 14);
  ctx.fillStyle = '#b9dfee';
  for (let ix = x + 3; ix < x + w - 3; ix += 7) ctx.fillRect(ix, top + h - 4, 2, 4 + Math.floor(decorHash(ix, y, 83) * 9));
}
