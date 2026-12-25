import { isEchoFloor, type EndlessDef } from '../data/endless';
import type { EliteRule } from '../data/difficulty';
import { isRiftId, RIFT_IDS, RIFTS, type RiftDef, type RiftId } from '../data/sima-rifts';
import { deriveSeed } from './rng';
import { draws } from './sima';
import { isStrayFloor } from './sima-story';

/**
 * The Sima's rifts (data/sima-rifts.ts), pure. Which two open is a function of
 * the run seed and the floor only; the one taken is part of the run
 * (core/run.ts `RunState.rift`) and lasts until the next choice.
 */
export interface RunRift {
  id: RiftId;
  /** The boss floor it was taken on. */
  from: number;
}

const RIFT_SALT = 0x21f7;
const NONE: RiftDef = { color: '' };

/** The rules of the rift in force (none: nothing changes). */
export const riftRules = (rift: RunRift | undefined): RiftDef => (rift ? RIFTS[rift.id] : NONE);

/** The first generated floor past boss floor `from` and before the next boss, where a rift's gift waits; null when lost shadows hold them all. */
export function giftFloor(endless: EndlessDef, seed: number, from: number): number | null {
  for (let floor = from + 1; !isEchoFloor(endless, floor); floor++) if (!isStrayFloor(endless, seed, floor)) return floor;
  return null;
}

/** The gift waiting on `floor`, if it is the rift's gift floor. */
export const giftOn = (endless: EndlessDef | undefined, seed: number, floor: number, rift: RunRift | undefined): RiftDef['gift'] | undefined => {
  const gift = riftRules(rift).gift;
  return gift && endless && rift && giftFloor(endless, seed, rift.from) === floor ? gift : undefined;
};

/** The two rifts that open on `floor` once its boss falls (none on a floor without one); one with a gift only when there is a floor to hold it. */
export function riftsAt(endless: EndlessDef | undefined, seed: number, floor: number): readonly RiftId[] {
  if (!endless || !isEchoFloor(endless, floor)) return [];
  const pool = giftFloor(endless, seed, floor) === null ? RIFT_IDS.filter((id) => !RIFTS[id].gift) : [...RIFT_IDS];
  const draw = draws(deriveSeed(seed, floor + RIFT_SALT));
  const [first] = pool.splice(Math.floor(draw() * pool.length), 1);
  return [first!, pool[Math.floor(draw() * pool.length)]!];
}

/** The rift the party takes: the one with most players standing in it; tied, the first voter's (the host's). */
export function votedRift(votes: readonly RiftId[]): RiftId | undefined {
  const count = (id: RiftId) => votes.filter((v) => v === id).length;
  return votes.reduce<RiftId | undefined>((best, id) => (best === undefined || count(id) > count(best) ? id : best), undefined);
}

/** A floor's elite rule under the rift in force. */
export const riftElites = (rule: EliteRule, rift: RunRift | undefined): EliteRule => {
  const add = riftRules(rift).elites;
  return add === undefined ? rule : { ...rule, chance: Math.min(1, Math.max(0, rule.chance + add)) };
};

/** A rift read from outside (the net, a stored run): it as it is, or undefined when it is not one a run on `floor` could have taken. */
export function riftFrom(raw: unknown, floor: number): RunRift | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const { id, from } = raw as { id?: unknown; from?: unknown };
  return isRiftId(id) && typeof from === 'number' && Number.isInteger(from) && from >= 1 && from < floor ? { id, from } : undefined;
}
