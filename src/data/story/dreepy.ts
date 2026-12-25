import type { RoomDef } from '../rooms';
import type { StoryBoss, StoryQuest } from '../story-quests';
import { bossArena, fightsOf, type StoryBossDef } from './kit';
import type { SendaRoad } from './roads';

/**
 * Dreepy's Senda, La Senda del Mar Viejo (docs/story-quests.md): it lived
 * once, in a sea that is not there any more, and does not remember dying; it
 * is afraid that being launched means being thrown away. I the launch (it will
 * not leave your side), II the old sea (where the water was), III coming back
 * (what is launched returns). Each chapter walks its own road with its own
 * shadows: I in the crypt (Golurk, built to guard what no longer sails;
 * Cofagrigus, who keeps what it closes), II in the caves (Flygon, the desert
 * over the sea; Kingdra, who stayed in the water), III in the swamp
 * (Hydreigon, who throws away what it has bitten; Tyrantrum, the king that
 * never heard it was dead). A shadow does not fly. Its wound, Dragapult del
 * Arco Vacío, grows each chapter: a launcher that stopped waiting for its own
 * to come back. Texts: `story.dreepy.*`.
 */

export type DreepyRoomId = 'dreepy-golurk' | 'dreepy-cofagrigus' | 'dreepy-flygon' | 'dreepy-kingdra' | 'dreepy-hydreigon' | 'dreepy-tyrantrum' | 'wound-dreepy';
export type DreepyBossId = 'dreepy-golurk' | 'dreepy-cofagrigus' | 'dreepy-flygon' | 'dreepy-kingdra' | 'dreepy-hydreigon' | 'dreepy-tyrantrum' | 'dreepy-wound';

/** Its shadows and its wound (data/story/kit.ts; `hpScale` and the cards' `weights` per tier fitted so every card meets its kill margin, tests/sim/story-prove-dreepy.test.ts and tests/sim/wound-prove-gacha-3.test.ts). */
export const DREEPY_BOSSES: readonly (StoryBossDef & { id: DreepyBossId })[] = [
  { id: 'dreepy-golurk', sprite: 'golurk', types: ['ground', 'ghost'], maxHp: 640, radius: 18, shots: { a: 'ghost', b: 'ground' }, cards: ['drop', 'walls', 'moon'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.5, 0.5], [0.5, 0.5], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'dreepy-cofagrigus', sprite: 'cofagrigus', types: ['ghost'], maxHp: 600, radius: 16, shots: { a: 'ghost', b: 'dark' }, cards: ['walls', 'bloom', 'drop'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.5, 0.5], [0.5, 0.5], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'dreepy-flygon', sprite: 'flygon', types: ['ground', 'dragon'], maxHp: 620, radius: 16, shots: { a: 'ground', b: 'dragon' }, cards: ['rain', 'fan', 'blades'], hpScale: [0.43, 0.26, 0.5, 0.45], weights: [[0.5, 0.5], [0.28, 0.72], [0.36, 0.36, 0.28], [0.333, 0.333, 0.334]] },
  { id: 'dreepy-kingdra', sprite: 'kingdra', types: ['water', 'dragon'], maxHp: 640, radius: 16, shots: { a: 'water', b: 'dragon' }, cards: ['rain', 'bloom', 'moon'], hpScale: [0.43, 0.27, 0.5, 0.45], weights: [[0.57, 0.43], [0.33, 0.67], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'dreepy-hydreigon', sprite: 'hydreigon', types: ['dark', 'dragon'], maxHp: 660, radius: 18, shots: { a: 'dark', b: 'dragon' }, cards: ['bloom', 'fan', 'walls'], hpScale: [0.4, 0.285, 0.5, 0.45], weights: [[0.35, 0.65], [0.41, 0.59], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'dreepy-tyrantrum', sprite: 'tyrantrum', types: ['rock', 'dragon'], maxHp: 660, radius: 18, shots: { a: 'dragon', b: 'rock' }, cards: ['blades', 'drop', 'fan'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.38, 0.62], [0.38, 0.62], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'dreepy-wound', sprite: 'dragapult', types: ['dragon', 'ghost'], maxHp: 760, radius: 20, shots: { a: 'dragon', b: 'ghost' }, cards: ['fan', 'rain', 'moon', 'drop'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.5, 0.5], [0.333, 0.333, 0.334], [0.25, 0.25, 0.25, 0.25], [0.25, 0.25, 0.25, 0.25]], wound: true },
];

export const DREEPY_FIGHTS = Object.fromEntries(DREEPY_BOSSES.map((b) => [b.id, fightsOf(b)])) as Record<DreepyBossId, ReturnType<typeof fightsOf>>;

const roomOf = (id: DreepyBossId): DreepyRoomId => (id === 'dreepy-wound' ? 'wound-dreepy' : id);

/** The arenas: one per shadow (a way on at the top) and the wound's. */
export const DREEPY_ROOMS = Object.fromEntries(DREEPY_BOSSES.map((b) => [roomOf(b.id), bossArena(roomOf(b.id), b.id, !b.wound)])) as Record<DreepyRoomId, RoomDef>;

/** Each chapter's road (data/dungeons.ts): the dungeon whose look and music it borrows and its two mid-bosses. */
export const DREEPY_ROADS: readonly [SendaRoad, SendaRoad, SendaRoad] = [
  { base: 'crypt', mid: ['dreepy-golurk', 'dreepy-cofagrigus'], wound: 'wound-dreepy' },
  { base: 'caves', mid: ['dreepy-flygon', 'dreepy-kingdra'], wound: 'wound-dreepy' },
  { base: 'swamp', mid: ['dreepy-hydreigon', 'dreepy-tyrantrum'], wound: 'wound-dreepy' },
];

/** The road's bosses as the story sees them: two mid-bosses and the wound, each with its lines. */
const BOSSES: readonly StoryBoss[] = [
  { floor: 3, pre: 1, post: 1 },
  { floor: 6, pre: 2, post: 1 },
  { floor: 7, pre: 2, post: 1 },
];

export const DREEPY_QUEST: StoryQuest = {
  line: 'dreepy',
  chapters: [
    {
      before: [{ scene: 'sea', figure: { anim: 'Idle' } }, { scene: 'pose', figure: { anim: 'Idle' } }, { scene: 'launch', figure: { anim: 'Walk' } }],
      after: [{ scene: 'candle', figure: { anim: 'Idle', x: 0.4 } }, { scene: 'launch', figure: { anim: 'Walk' } }, { scene: 'candle', figure: { anim: 'Idle', x: 0.4 } }],
      fragments: [2, 5],
      bosses: BOSSES,
    },
    {
      before: [{ scene: 'sea' }, { scene: 'seabed' }, { scene: 'seabed', figure: { anim: 'Walk', form: 'drakloak' } }, { scene: 'pose', figure: { anim: 'Idle', form: 'drakloak' } }],
      after: [{ scene: 'seabed', figure: { anim: 'Idle', form: 'drakloak' } }, { scene: 'sea', figure: { anim: 'Idle', form: 'drakloak' } }, { scene: 'candle', figure: { anim: 'Idle', form: 'drakloak', x: 0.4 } }],
      fragments: [2, 5],
      bosses: BOSSES,
    },
    {
      before: [{ scene: 'dark' }, { scene: 'launch', figure: { anim: 'Idle', form: 'drakloak' } }, { scene: 'pose', figure: { anim: 'Idle', form: 'drakloak' } }],
      after: [{ scene: 'seabed', figure: { anim: 'Idle', form: 'drakloak' } }, { scene: 'launch', figure: { anim: 'Idle', form: 'drakloak' } }, { scene: 'pose', figure: { anim: 'Idle', form: 'dragapult' } }, { scene: 'phantump' }],
      fragments: [2, 5],
      bosses: BOSSES,
    },
  ],
};
