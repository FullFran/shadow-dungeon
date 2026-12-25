import { ALTAR_COLOR, type AltarMark } from './altar-view';
import { EVENT_COLORS } from './sima-events-view';
import { fogRadiusTiles } from '../core/fog';
import type { TileRect } from '../core/dungeon';
import { collapseFront } from '../core/collapse';
import type { Rect, WorldState } from '../core/state';
import { isWall, TILE, tileOf, type TileGrid, type TilePoint } from '../core/tiles';
import { distance, type Vec2 } from '../core/vec';
import { insideRect } from '../core/geometry';
import { drawPanel } from '../ui/canvas';
import { HUD_BOX, minimapRect } from '../ui/hud-layout';

/**
 * Mystery Dungeon-style minimap with fog of war. The memory of seen tiles is
 * presentation state kept by the game loop per floor: entering a room reveals
 * all of it (walls included), corridors reveal a small square around the
 * player. The stairs show once their tile has been seen; enemies only while
 * they are on screen; Oran Berries once their tile has been seen (until eaten).
 */
export const MINIMAP = {
  /** Corridor reveal: tiles in every direction around the player. */
  revealRadius: 3,
  /** Size of one map tile on the minimap, in HUD pixels (src/ui/hud-layout.ts owns the frame). */
  tilePx: HUD_BOX.minimapTilePx,
  /** Gap to the top-right corner of the HUD space (the floor shows in the status window now). */
  margin: HUD_BOX.minimapMargin,
  top: HUD_BOX.minimapMargin,
} as const;

export interface MinimapMemory {
  cols: number;
  rows: number;
  /** 1 where the tile has been seen. */
  seen: Uint8Array;
}

export const createMemory = (grid: TileGrid): MinimapMemory => ({ cols: grid.cols, rows: grid.rows, seen: new Uint8Array(grid.cols * grid.rows) });

export const isSeen = (memory: MinimapMemory, x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < memory.cols && y < memory.rows && memory.seen[y * memory.cols + x] === 1;

function markRect(memory: MinimapMemory, x0: number, y0: number, x1: number, y1: number): void {
  for (let y = Math.max(0, y0); y <= Math.min(memory.rows - 1, y1); y++) {
    for (let x = Math.max(0, x0); x <= Math.min(memory.cols - 1, x1); x++) memory.seen[y * memory.cols + x] = 1;
  }
}

/** Marks what the player at `at` sees: its whole room (and walls) or a square around it. Mutates `memory`. */
/**
 * Marks what the player sees from `at`: its whole room on entering it and a
 * square around it. In the fog (`sightTiles`) only the tiles inside the sight
 * circle are remembered, rooms included.
 */
export function revealAround(memory: MinimapMemory, grid: TileGrid, rooms: readonly TileRect[], at: TilePoint, sightTiles?: number): void {
  if (sightTiles !== undefined) {
    const r = Math.floor(sightTiles);
    for (let y = at.y - r; y <= at.y + r; y++) for (let x = at.x - r; x <= at.x + r; x++) if ((x - at.x) ** 2 + (y - at.y) ** 2 <= sightTiles ** 2) markRect(memory, x, y, x, y);
    return;
  }
  const room = isWall(grid, at.x, at.y) ? undefined : rooms.find((r) => at.x >= r.x && at.x < r.x + r.width && at.y >= r.y && at.y < r.y + r.height);
  if (room) markRect(memory, room.x - 1, room.y - 1, room.x + room.width, room.y + room.height);
  const r = MINIMAP.revealRadius;
  markRect(memory, at.x - r, at.y - r, at.x + r, at.y + r);
}

export interface MinimapMarks {
  /** Positions in tile units (fractional). */
  player: Vec2;
  stairs: TilePoint | null;
  enemies: Vec2[];
  /** Berries still on the floor whose tile has been seen. */
  berries: TilePoint[];
  /** The Sima's floor event, once its tile has been seen (not the hunter: it has no place). */
  event?: { tile: TilePoint; color: string; done: boolean } | null;
  /** The altar of boons, once its tile has been seen. */
  altar?: { tile: TilePoint; used: boolean } | null;
  /** The floor's gate while it holds (core/gates.ts): its marked enemy (always shown, wherever it is), the locked doorways seen so far. */
  gate?: { target: Vec2 | null; doors: TilePoint[] };
}

function gateMark(state: WorldState, memory: MinimapMemory): MinimapMarks['gate'] | undefined {
  const gate = state.gate;
  const grid = state.arena.tiles;
  if (!gate || gate.done || !grid) return undefined;
  const target = state.enemies.find((e) => e.id === gate.target && e.alive);
  const doors = (gate.doors ?? []).map((i) => ({ x: i % grid.cols, y: Math.floor(i / grid.cols) })).filter((t) => isSeen(memory, t.x, t.y));
  return {
    target: target ? { x: target.pos.x / TILE, y: target.pos.y / TILE } : null,
    doors,
  };
}

function eventMark(state: WorldState, memory: MinimapMemory): MinimapMarks['event'] {
  const event = state.simaEvent;
  if (!event || event.kind === 'hunter') return null;
  const tile = tileOf(event.pos);
  return isSeen(memory, tile.x, tile.y) ? { tile, color: EVENT_COLORS[event.kind], done: event.done } : null;
}

function altarMark(altar: AltarMark | null | undefined, memory: MinimapMemory): MinimapMarks['altar'] {
  if (!altar) return null;
  const tile = tileOf(altar.pos);
  return isSeen(memory, tile.x, tile.y) ? { tile, used: altar.used } : null;
}

/** `altar`: the floor's altar of boons, which the world does not hold (core/altar.ts). */
export function minimapMarks(state: WorldState, memory: MinimapMemory, view: Rect, altar?: AltarMark | null): MinimapMarks {
  const stairsRect = state.arena.stairs;
  const stairs = stairsRect ? tileOf({ x: stairsRect.x + 1, y: stairsRect.y + 1 }) : null;
  return {
    player: { x: state.player.pos.x / TILE, y: state.player.pos.y / TILE },
    stairs: stairs && isSeen(memory, stairs.x, stairs.y) ? stairs : null,
    // In the fog only what is inside the sight circle shows.
    enemies: state.enemies
      .filter((e) => e.alive && insideRect(e.pos, view) && (!state.fog || distance(e.pos, state.player.pos) <= fogRadiusTiles(state.fog) * TILE))
      .map((e) => ({ x: e.pos.x / TILE, y: e.pos.y / TILE })),
    berries: state.berries.map((b) => tileOf(b.pos)).filter((t) => isSeen(memory, t.x, t.y)),
    event: eventMark(state, memory),
    altar: altarMark(altar, memory),
    ...(gateMark(state, memory) ? { gate: gateMark(state, memory)! } : {}),
  };
}

/** How long a just-opened gate's doorways flash on the minimap (ms). */
const GATE_FLASH_MS = 3000;

const COLORS = {
  floor: 'rgba(190, 210, 255, 0.75)',
  rubble: 'rgba(200, 70, 50, 0.55)',
  player: '#ffe066',
  stairs: '#7fd8ff',
  enemy: '#ff5a5a',
  berry: '#5b8cff',
  /** The floor's gate: its marked enemy and shut stairs, the locked doorways; the doorways flash gold as they open. */
  gate: '#ff3b30',
  gateDoor: '#9aa0b0',
  key: '#f2c44c',
};

/**
 * Draws the minimap at the top right of the HUD space (HUD units; the caller
 * has applied the HUD scale). `view` is the camera's world rectangle (which
 * enemies show); `screen` the HUD space, the view itself when omitted;
 * `opened` a gate that just opened (its doorway tiles, ms since).
 */
export function drawMinimap(
  ctx: CanvasRenderingContext2D,
  state: WorldState,
  memory: MinimapMemory,
  view: Rect,
  timeMs: number,
  screen: Pick<Rect, 'width'> = view,
  opened?: { doors: readonly number[]; ageMs: number },
  tilePx: number = MINIMAP.tilePx,
  altar?: AltarMark | null,
): void {
  const grid = state.arena.tiles;
  if (!grid) return;
  const px = tilePx;
  const frame = minimapRect(screen, grid.cols, grid.rows, px);
  const x0 = frame.x + HUD_BOX.minimapFrame;
  const y0 = frame.y + HUD_BOX.minimapFrame;
  // The same window frame as the HUD, mostly see-through so the floor shows behind the map.
  drawPanel(ctx, frame.x, frame.y, frame.width, frame.height, { alpha: 0.9, fill: 0.7 });
  const collapse = state.collapse;
  const front = collapse ? collapseFront(collapse) : 0;
  // Tiles snap to whole HUD px (a big floor's tile is fractional, minimapTilePx): no seams between neighbours.
  const at = (o: number, i: number) => Math.round(o + i * px);
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) {
      // Floor only, Mystery Dungeon style: rooms and corridors read as shapes on the dark panel.
      if (!isSeen(memory, x, y) || isWall(grid, x, y)) continue;
      const d = collapse ? (collapse.dist[y * grid.cols + x] ?? -1) : -1;
      ctx.fillStyle = front > 0 && d >= 0 && d < front ? COLORS.rubble : COLORS.floor;
      ctx.fillRect(at(x0, x), at(y0, y), at(x0, x + 1) - at(x0, x), at(y0, y + 1) - at(y0, y));
    }
  }
  const marks = minimapMarks(state, memory, view, altar);
  if (marks.stairs) {
    // Shut by the floor's gate: the stairs show in the seal's red.
    ctx.fillStyle = marks.gate ? COLORS.gate : COLORS.stairs;
    ctx.fillRect(x0 + marks.stairs.x * px - 1, y0 + marks.stairs.y * px - 1, px + 2, px + 2);
  }
  if (marks.gate) {
    ctx.fillStyle = COLORS.gateDoor;
    for (const d of marks.gate.doors) ctx.fillRect(x0 + d.x * px, y0 + d.y * px, px, px);
    const blink = 0.6 + 0.4 * Math.sin(timeMs / 140);
    ctx.globalAlpha = blink;
    if (marks.gate.target) {
      ctx.fillStyle = COLORS.gate;
      ctx.fillRect(Math.round(x0 + marks.gate.target.x * px - 2), Math.round(y0 + marks.gate.target.y * px - 2), 4, 4);
    }
    ctx.globalAlpha = 1;
  }
  if (opened && opened.doors.length > 0) {
    // The gate just opened: its doorways blink gold for a moment (wherever they are, seen or not), fading out.
    ctx.globalAlpha = Math.max(0, 1 - opened.ageMs / GATE_FLASH_MS) * (0.55 + 0.45 * Math.sin(opened.ageMs / 90));
    ctx.fillStyle = COLORS.key;
    for (const i of opened.doors) ctx.fillRect(x0 + (i % grid.cols) * px - 1, y0 + Math.floor(i / grid.cols) * px - 1, px + 2, px + 2);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = COLORS.berry;
  for (const b of marks.berries) ctx.fillRect(x0 + b.x * px, y0 + b.y * px, px, px);
  // A small diamond in the event's colour, and one for the altar of boons; dim once it is over.
  const diamonds = [...(marks.event ? [marks.event] : []), ...(marks.altar ? [{ tile: marks.altar.tile, color: ALTAR_COLOR, done: marks.altar.used }] : [])];
  for (const { tile, color, done } of diamonds) {
    const cx = x0 + tile.x * px + px / 2;
    const cy = y0 + tile.y * px + px / 2;
    ctx.globalAlpha = done ? 0.4 : 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 3);
    ctx.lineTo(cx + 3, cy);
    ctx.lineTo(cx, cy + 3);
    ctx.lineTo(cx - 3, cy);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = COLORS.enemy;
  for (const e of marks.enemies) ctx.fillRect(Math.round(x0 + e.x * px - 1), Math.round(y0 + e.y * px - 1), 2, 2);
  // The player blinks slowly so it is easy to find.
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(timeMs / 160);
  ctx.fillStyle = COLORS.player;
  ctx.fillRect(Math.round(x0 + marks.player.x * px - 1.5), Math.round(y0 + marks.player.y * px - 1.5), 3, 3);
  ctx.globalAlpha = 1;
}
