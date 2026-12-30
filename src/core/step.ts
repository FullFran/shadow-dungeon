import { wakeEnemies } from './activation';
import { updateCollapse } from './collapse';
import { updateCombat } from './combat';
import { updateCapture } from './cards';
import { updateEnemies } from './enemies';
import { updateFlow } from './flow';
import { updateFog } from './fog';
import { updateFlood } from './flood';
import { wadeFactor } from './water';
import { updateGas } from './gas';
import { updateToxic } from './toxic';
import { updateCold } from './ice';
import { wormholePull } from './swamp-bosses';
import { NIHILEGO } from '../data/swamp-enemies';
import { landHitOnPlayer } from './hits';
import { updateRevive } from './revive';
import { settleConsumables } from './consumables';
import { pickUpBerries } from './berries';
import { applyRecoil, onTick } from './items';
import { updateLock } from './lockon';
import { updatePlayer } from './player';
import { creditDefeats } from './progression';
import type { GameEvent, IncomingHit, PlayerInput, WorldState } from './state';
import { settleStolen } from './stolen';
import { guestEnemyContacts } from './victim';
import { updateSimaEvent } from './sima-events';
import { keepEnemiesInBounds } from './bounds';
import { bossMoment, momentSlowMoMs } from './boss-moment';
import { breakBands, updateLeaders } from './leaders';
import { updateGate } from './gates';
import { dungeonById } from '../data/dungeons';
import { worldDifficulty } from './difficulty';
import { eventRulesOf, floorEventPool } from './floor-spawns';
import { holdAtFogWall } from './fog-wall';

export { enemyTimeScale } from './time';

/**
 * Advances the world by one fixed step. Pure: returns a new state and never
 * mutates `state`, so identical (state, input) pairs always give identical
 * results. `dtMs` is real time; enemy-side systems use `enemyTimeScale`.
 * A host (and solo) runs the enemies against every present player; a guest
 * runs only its own player and lands the enemy attacks of the last host
 * snapshot on it (victim side, victim.ts). Held items then act (Rocky
 * Helmet recoil, regen, low-HP heals: items.ts), every peer credits its
 * own player with the enemies seen down (progression.ts) and settles an item
 * Sableye stole from it (stolen.ts).
 */
export function step(state: WorldState, input: PlayerInput, dtMs: number): WorldState {
  const events: GameEvent[] = [];
  // Shallow water and the flood slow a non-Water player's walk (water.ts, flood.ts).
  const wade = wadeFactor(state.player.types, state.arena, state.player.pos, state.flood);
  const locked = state.lock.targetId ? state.enemies.find((e) => e.id === state.lock.targetId && e.alive) : undefined;
  const walked = pickUpBerries({ ...state, player: updatePlayer(state.player, input, dtMs, state.arena, events, wade, locked?.pos ?? null) }, events);
  const { player } = walked;
  const lockContext = { playerPos: player.pos, cursor: input.aim, view: input.view, enemies: state.enemies };
  const lock = updateLock(state.lock, { held: input.lock, click: input.click, wheel: input.wheel }, lockContext, events);
  const combat = updateCombat({ ...walked, lock }, input, dtMs, events);
  const enemies =
    state.role === 'guest'
      ? breakBands(guestEnemyContacts(combat, events), events)
      : // The out-of-bounds safety net runs last on the host (core/bounds.ts): no enemy ends a step out of reach.
        keepEnemiesInBounds(updateGate(simaEventStep(updateLeaders(updateEnemies(updateFlow(wakeEnemies(combat)), dtMs, events), dtMs, events), dtMs), dtMs, events), dtMs);
  const pulled = wormholePull(enemies, dtMs, NIHILEGO);
  const fought = settleStolen(creditDefeats(onTick(applyRecoil(updateCold(updateToxic(updateGas(updateFlood(updateFog(updateCollapse(pulled, dtMs, events), dtMs, events), dtMs, events), dtMs, events), dtMs, events), state.player.pos, dtMs, events), events), dtMs, events), events), dtMs, events);
  // Co-op: a fainted local player may be got up by an ally standing by (core/revive.ts; nothing solo).
  // Consumables at work (core/consumables.ts): the tonic, the boosts' timers, and an armed sprout before the faint counts.
  const settled = settleConsumables(state.player, fought, dtMs, events);
  const revived = updateRevive(settled, dtMs, events);
  // A guardian's spell card captured by the local player (core/cards.ts; every peer for itself).
  const captured = updateCapture(revived, events);
  // A boss room's fog (core/fog-wall.ts): nobody walks or shoots through it before the party crosses.
  const held = holdAtFogWall(captured);
  return {
    ...held,
    tick: state.tick + 1,
    timeMs: state.timeMs + dtMs,
    // A boss changing phase or falling slows the enemies for a moment, so the player sees it (guests follow the host's snapshots).
    slowMoMs: Math.max(0, (state.role === 'guest' ? held.slowMoMs : Math.max(held.slowMoMs, momentSlowMoMs(bossMoment(state, held)))) - dtMs),
    events,
  };
}

/** Host: the floor's event (sima-events.ts), by its dungeon's rules, with the depth's pool for the enemies it brings. */
const simaEventStep = (state: WorldState, dtMs: number): WorldState =>
  state.simaEvent && !state.simaEvent.done ? updateSimaEvent(state, dtMs, eventRulesOf(state.simaEvent), floorEventPool(dungeonById(state.simaEvent.dungeon ?? 'eclipse-chasm'), state.depth, worldDifficulty(state))) : state;

/** Lands a hit on the player outside a step (enemy systems, tests). Appends to the state's events. */
export function hitPlayer(state: WorldState, hit: IncomingHit): WorldState {
  const events = [...state.events];
  const landed = landHitOnPlayer(state, hit, events);
  return { ...landed.state, events };
}
