import { runPlanAt } from '../../src/core/sima-story';
import { ECLIPSE } from '../../src/data/dungeons';
import { ROOMS } from '../../src/data/rooms';

/** The first run seed whose Sima floor `floor` holds `species` (a run shuffles its bosses: core/sima-story.ts `guardAt`). */
export function seedMeeting(species: string, floor: number): number {
  for (let seed = 1; seed < 100_000; seed++) {
    const plan = runPlanAt(ECLIPSE, floor, seed);
    if (plan?.kind === 'room' && ROOMS[plan.room].spawns[0]?.species === species) return seed;
  }
  throw new Error(`no seed meets ${species} on floor ${floor}`);
}
