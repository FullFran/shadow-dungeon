import type { RoomDef } from '../rooms';
import type { StoryBoss, StoryQuest } from '../story-quests';
import { bossArena, fightsOf, type StoryBossDef } from './kit';
import type { SendaRoad } from './roads';

/**
 * Rowlet's Senda, La Senda de la Siesta (docs/story-quests.md): it sleeps by
 * day and there is no day left, so it naps at no hour and feels bad about it.
 * It admires the guardian of the Misty Forest, who has watched its door since
 * the sun went out, and fears ending up like it; it learns that a watch is
 * taken in turns. I the hourless nap, II standing guard, III coming down from
 * the branch. Each chapter walks its own road with its own shadows: I in the
 * forest (Ariados, who strings threads so as never to be caught asleep;
 * Leavanny, who tucks everyone in but itself), II in the swamp (Scizor, who
 * will not lower its pincers; Talonflame, who shouts the alarm at everything),
 * III in the crypt (Crobat, who will not perch; Honchkrow, who sleeps while
 * others keep watch for it). A shadow does not fly. Its wound, the Decidueye
 * of the high branch, grows each chapter: it climbed to keep watch and never
 * came down, and from up there everyone is a target. It is not the guardian
 * (another species id, another fight). Texts: `story.rowlet.*`.
 */

export type RowletRoomId = 'rowlet-ariados' | 'rowlet-leavanny' | 'rowlet-scizor' | 'rowlet-talonflame' | 'rowlet-crobat' | 'rowlet-honchkrow' | 'wound-rowlet';
export type RowletBossId = 'rowlet-ariados' | 'rowlet-leavanny' | 'rowlet-scizor' | 'rowlet-talonflame' | 'rowlet-crobat' | 'rowlet-honchkrow' | 'rowlet-wound';

/** Its shadows and its wound (data/story/kit.ts; `hpScale` and the cards' `weights` per tier fitted so every card meets its kill margin, tests/sim/story-prove-rowlet.test.ts and tests/sim/wound-prove-gacha-4.test.ts). */
export const ROWLET_BOSSES: readonly (StoryBossDef & { id: RowletBossId })[] = [
  { id: 'rowlet-ariados', sprite: 'ariados', types: ['bug', 'poison'], maxHp: 600, radius: 15, shots: { a: 'poison', b: 'bug' }, cards: ['walls', 'drop', 'fan'], hpScale: [0.43, 0.43, 0.5, 0.38], weights: [[0.5, 0.5], [0.47, 0.53], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'rowlet-leavanny', sprite: 'leavanny', types: ['bug', 'grass'], maxHp: 620, radius: 15, shots: { a: 'bug', b: 'grass' }, cards: ['blades', 'rain', 'bloom'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.5, 0.5], [0.42, 0.58], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'rowlet-scizor', sprite: 'scizor', types: ['bug', 'steel'], maxHp: 640, radius: 16, shots: { a: 'steel', b: 'bug' }, cards: ['drop', 'fan', 'walls'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.55, 0.45], [0.55, 0.45], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'rowlet-talonflame', sprite: 'talonflame', types: ['fire', 'ghost'], maxHp: 620, radius: 16, shots: { a: 'fire', b: 'ghost' }, cards: ['rain', 'fan', 'moon'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.5, 0.5], [0.36, 0.64], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'rowlet-crobat', sprite: 'crobat', types: ['poison', 'ghost'], maxHp: 640, radius: 16, shots: { a: 'poison', b: 'ghost' }, cards: ['moon', 'bloom', 'fan'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.5, 0.5], [0.5, 0.5], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'rowlet-honchkrow', sprite: 'honchkrow', types: ['dark', 'ghost'], maxHp: 660, radius: 17, shots: { a: 'dark', b: 'ghost' }, cards: ['drop', 'moon', 'rain'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.5, 0.5], [0.5, 0.5], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'rowlet-wound', sprite: 'decidueye', types: ['grass', 'ghost'], maxHp: 760, radius: 20, shots: { a: 'grass', b: 'ghost' }, cards: ['walls', 'moon', 'drop', 'fan'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.5, 0.5], [0.333, 0.333, 0.334], [0.25, 0.25, 0.25, 0.25], [0.25, 0.25, 0.25, 0.25]], wound: true },
];

export const ROWLET_FIGHTS = Object.fromEntries(ROWLET_BOSSES.map((b) => [b.id, fightsOf(b)])) as Record<RowletBossId, ReturnType<typeof fightsOf>>;

const roomOf = (id: RowletBossId): RowletRoomId => (id === 'rowlet-wound' ? 'wound-rowlet' : id);

/** The arenas: one per shadow (a way on at the top) and the wound's. */
export const ROWLET_ROOMS = Object.fromEntries(ROWLET_BOSSES.map((b) => [roomOf(b.id), bossArena(roomOf(b.id), b.id, !b.wound)])) as Record<RowletRoomId, RoomDef>;

/** Each chapter's road (data/dungeons.ts): the dungeon whose look and music it borrows and its two mid-bosses. */
export const ROWLET_ROADS: readonly [SendaRoad, SendaRoad, SendaRoad] = [
  { base: 'forest', mid: ['rowlet-ariados', 'rowlet-leavanny'], wound: 'wound-rowlet' },
  { base: 'swamp', mid: ['rowlet-scizor', 'rowlet-talonflame'], wound: 'wound-rowlet' },
  { base: 'crypt', mid: ['rowlet-crobat', 'rowlet-honchkrow'], wound: 'wound-rowlet' },
];

/** The road's bosses as the story sees them: two mid-bosses and the wound, each with its lines. */
const BOSSES: readonly StoryBoss[] = [
  { floor: 3, pre: 1, post: 1 },
  { floor: 6, pre: 2, post: 1 },
  { floor: 7, pre: 2, post: 1 },
];

export const ROWLET_QUEST: StoryQuest = {
  line: 'rowlet',
  chapters: [
    {
      before: [{ scene: 'noonless' }, { scene: 'roost', figure: { anim: 'Idle' } }, { scene: 'pose', figure: { anim: 'Idle' } }],
      after: [{ scene: 'roost', figure: { anim: 'Idle' } }, { scene: 'roost', figure: { anim: 'Hop' } }, { scene: 'roost', figure: { anim: 'Idle' } }],
      fragments: [2, 5],
      bosses: BOSSES,
    },
    {
      before: [{ scene: 'noonless' }, { scene: 'vigil', figure: { anim: 'Hop', form: 'dartrix' } }, { scene: 'pose', figure: { anim: 'Idle', form: 'dartrix' } }, { scene: 'vigil', figure: { anim: 'Idle', form: 'dartrix' } }],
      after: [{ scene: 'vigil', figure: { anim: 'Idle', form: 'dartrix' } }, { scene: 'vigil', figure: { anim: 'Idle', form: 'dartrix' } }, { scene: 'roost', figure: { anim: 'Idle', form: 'dartrix' } }],
      fragments: [2, 5],
      bosses: BOSSES,
    },
    {
      before: [{ scene: 'treetop' }, { scene: 'treetop', figure: { anim: 'Idle', form: 'dartrix', x: 0.36 } }, { scene: 'pose', figure: { anim: 'Idle', form: 'dartrix' } }],
      after: [{ scene: 'treetop', figure: { anim: 'Idle', form: 'dartrix', x: 0.36 } }, { scene: 'vigil', figure: { anim: 'Walk', form: 'dartrix' } }, { scene: 'vigil', figure: { anim: 'Idle', form: 'decidueye-partner' } }, { scene: 'phantump' }],
      fragments: [2, 5],
      bosses: BOSSES,
    },
  ],
};
