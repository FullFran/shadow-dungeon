import { arc, dash, def, shot } from './tutor-moves';
import type { MoveDef } from './moves';

/**
 * Moves of the gacha's evolution lines that no other kit has
 * (odd/tasks/gacha-evolutions.md T3): the Water, Electric and Dragon basics
 * (and Dreepy's Ghost line's boost and Dragon Darts, Blaziken's Blaze Kick and
 * Rowlet's archer kit, odd/tasks/roster-lines.md).
 * Built like the tutor's moves, inside the original kits' budget (Básico:
 * tests/core/evolution.test.ts): their kits are as strong as a starter's.
 */
export const LINE_MOVE_IDS = ['water-gun', 'bubble-beam', 'surf', 'spark', 'dragon-claw', 'dragon-pulse', 'hyper-beam', 'dragon-breath', 'double-team', 'dragon-darts', 'blaze-kick', 'leafage', 'razor-leaf', 'air-cutter', 'leaf-blade', 'spirit-shackle', 'leaf-storm'] as const;

export type LineMoveId = (typeof LINE_MOVE_IDS)[number];

export const LINE_MOVES: Record<LineMoveId, MoveDef> = {
  // Piplup
  'water-gun': def('water-gun', 'fast', 'water', 40, [80, 60, 170], shot(230, 7, 800), 200, 20),
  'bubble-beam': def('bubble-beam', 'heavy', 'water', 65, [260, 60, 340], shot(180, 9, 2000), 360, 40),
  surf: def('surf', 'area', 'water', 90, [500, 120, 380], arc(62, 360), 380, 70, { staminaCost: 35, cooldownMs: 7600 }),
  // Shinx
  spark: def('spark', 'fast', 'electric', 65, [80, 140, 200], dash(70, 16), 260, 40),
  // Axew
  'dragon-claw': def('dragon-claw', 'fast', 'dragon', 80, [110, 80, 200], arc(36, 90), 260, 40),
  'dragon-pulse': def('dragon-pulse', 'heavy', 'dragon', 85, [300, 60, 420], shot(180, 10, 2200), 400, 60),
  // Dreepy's line (odd/tasks/roster-lines.md): a ranged kit, a haste boost, and Dragapult's two darts.
  'dragon-breath': def('dragon-breath', 'fast', 'dragon', 55, [90, 60, 190], shot(240, 7, 800), 240, 20),
  'double-team': def('double-team', 'boost', 'normal', 0, [120, 60, 180], { kind: 'self' }, 0, 0, { cooldownMs: 13000, buff: { kind: 'haste', speed: 1.2, critChance: 0.1, durationMs: 5000 } }),
  'dragon-darts': def('dragon-darts', 'fast', 'dragon', 50, [120, 60, 300], shot(260, 6, 900, { homing: 90, volley: 2 }), 200, 15),
  // Blaziken's evolution move (odd/tasks/roster-lines.md): a flaming kick that lands a few more crits.
  'blaze-kick': def('blaze-kick', 'fast', 'fire', 75, [110, 80, 200], arc(38, 100), 260, 45, { critBonus: 0.15 }),
  // Rowlet's line (odd/tasks/roster-lines.md): an archer's long, narrow, straight arrows, a Flying crescent so a Grass
  // target is not the end of it, Dartrix's quill blade and Decidueye's arrow that pins what it goes through.
  leafage: def('leafage', 'fast', 'grass', 40, [90, 60, 170], shot(320, 5, 850), 200, 15),
  'razor-leaf': def('razor-leaf', 'heavy', 'grass', 60, [300, 60, 380], shot(280, 7, 900, { wave: true }), 320, 30, { critBonus: 0.2 }),
  'air-cutter': def('air-cutter', 'area', 'flying', 75, [350, 100, 350], shot(250, 18, 750, { wave: true }), 320, 60, { staminaCost: 35, cooldownMs: 7200 }),
  'leaf-blade': def('leaf-blade', 'fast', 'grass', 70, [110, 80, 200], arc(38, 100), 240, 40, { critBonus: 0.15 }),
  'spirit-shackle': def('spirit-shackle', 'heavy', 'ghost', 75, [330, 60, 420], shot(340, 8, 700, { wave: true }), 750, 0),
  'leaf-storm': def('leaf-storm', 'area', 'grass', 110, [500, 120, 380], arc(66, 360), 380, 70, { staminaCost: 40, cooldownMs: 9800 }),
  // Chandelure's stage move (odd/tasks/roster-parity.md): a huge beam, then a long recharge.
  'hyper-beam': def('hyper-beam', 'heavy', 'normal', 150, [420, 60, 1000], shot(320, 12, 560, { wave: true }), 480, 80, { staminaCost: 35, juice: 'heavy' }),
};
