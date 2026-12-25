import { BOON_IDS, BOONS, BOONS_PER_SLOT, type BoonDef, type BoonId } from '../data/boons';
import type { MoveDef } from '../data/moves';
import { PLAYER_SLOT_LAYOUT, type SlotKind } from '../data/slots';
import type { PlayerState } from './state';

/**
 * The boons a player holds (odd/tasks/altar-boons.md), pure. `floor` is the
 * floor whose altar gave it: that altar is spent for this player, through a
 * reload, a bonfire return or a floor restart, because the boons are carried
 * through all three. `slot`: the move slot of a slot boon.
 */
export interface HeldBoon {
  id: BoonId;
  slot?: SlotKind;
  floor: number;
}

export const playerBoons = (player: Pick<PlayerState, 'boons'>): readonly HeldBoon[] => player.boons ?? [];

export const holdsBoon = (player: Pick<PlayerState, 'boons'>, id: BoonId): boolean => playerBoons(player).some((b) => b.id === id);

/** This player already took a boon at the altar of `floor`. */
export const altarUsed = (player: Pick<PlayerState, 'boons'>, floor: number): boolean => playerBoons(player).some((b) => b.floor === floor);

/** Whether the slot boon `def` changes `move` as it stands (never over a field the move already has). */
export function boonChanges(move: MoveDef, def: BoonDef): boolean {
  if (!('effect' in def)) return false;
  const { effect } = def;
  const { hitbox } = move;
  const hits = hitbox.kind !== 'self';
  switch (effect.kind) {
    case 'dot':
      return hits && !move.dot;
    case 'zone':
      // Around the player (an aftershock) works for any move; on impact needs something that lands.
      return (effect.at === 'self' || hits) && !move.zone;
    case 'chain':
      return hits && !move.chain;
    case 'mark':
      return hits && !move.mark;
    case 'weaken':
      return hits && !move.weaken;
    case 'split':
      return hitbox.kind === 'projectile' && !hitbox.wave && !hitbox.boomerang && !hitbox.linger && !move.split;
    case 'homing':
      return hitbox.kind === 'projectile' && !hitbox.homing && hitbox.speed > 0;
    case 'hits':
      return (hitbox.kind === 'arc' || hitbox.kind === 'dash') && (move.multiHit ?? 1) > 1;
    default:
      return false;
  }
}

/**
 * The boons of a stored record: anything unknown, malformed, repeated, in a
 * slot its boon does not take or past the slot's cap is dropped; undefined
 * when nothing is left (a record without boons has none).
 */
export function restoredBoons(raw: unknown): HeldBoon[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const kept: HeldBoon[] = [];
  for (const entry of raw) {
    if (typeof entry !== 'object' || entry === null) continue;
    const { id, slot, floor } = entry as Partial<Record<keyof HeldBoon, unknown>>;
    if (!BOON_IDS.some((b) => b === id) || !Number.isInteger(floor) || kept.some((b) => b.id === id)) continue;
    const def = BOONS[id as BoonId];
    if (!('slots' in def)) {
      if (slot === undefined) kept.push({ id: def.id, floor: floor as number });
      continue;
    }
    const kind = PLAYER_SLOT_LAYOUT.find((k) => k === slot);
    if (!kind || !def.slots.includes(kind) || kept.filter((b) => b.slot === kind).length >= BOONS_PER_SLOT) continue;
    kept.push({ id: def.id, slot: kind, floor: floor as number });
  }
  return kept.length > 0 ? kept : undefined;
}
