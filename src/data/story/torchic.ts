import type { RoomDef } from '../rooms';
import type { StoryBoss, StoryQuest } from '../story-quests';
import { bossArena, fightsOf, type StoryBossDef } from './kit';
import type { SendaRoad } from './roads';

/**
 * Torchic's Senda, La Senda de la Brasa (docs/story-quests.md): it carries a
 * small fire and is afraid of the dark the Eclipse left, so it keeps the fire
 * to itself in case it runs out; it learns that the fire is to share, not to
 * burn. I the small fire (it keeps it covered), II lighting another's (a flame
 * given away is not a flame lost), III the night (someone has to light the
 * braziers). Each chapter walks its own road with its own shadows: I in the
 * forest (Magcargo, who scorches whatever it comes near and lives alone for it;
 * Breloom, who punches at every noise), II in the swamp (Toxicroak, who says a
 * flame shown is a flame stolen; Hitmonlee, who kicks at the dark without ever
 * hitting it), III in the crypt (Lucario, who sees without light and so needs
 * nobody; Arcanine, the old keeper of the braziers). A shadow does not fly. Its
 * wound, Blaziken de la Llama Sola, grows each chapter: it set everything
 * alight so as not to be in the dark, and nobody could come near. Texts:
 * `story.torchic.*`.
 */

export type TorchicRoomId = 'torchic-magcargo' | 'torchic-breloom' | 'torchic-toxicroak' | 'torchic-hitmonlee' | 'torchic-lucario' | 'torchic-arcanine' | 'wound-torchic';
export type TorchicBossId = 'torchic-magcargo' | 'torchic-breloom' | 'torchic-toxicroak' | 'torchic-hitmonlee' | 'torchic-lucario' | 'torchic-arcanine' | 'torchic-wound';

/** Its shadows and its wound (data/story/kit.ts; `hpScale` and the cards' `weights` per tier fitted so every card meets its kill margin, tests/sim/story-prove-torchic.test.ts and tests/sim/wound-prove-gacha-3.test.ts). */
export const TORCHIC_BOSSES: readonly (StoryBossDef & { id: TorchicBossId })[] = [
  { id: 'torchic-magcargo', sprite: 'magcargo', types: ['fire', 'rock'], maxHp: 620, radius: 16, shots: { a: 'fire', b: 'rock' }, cards: ['drop', 'walls', 'bloom'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.5, 0.5], [0.5, 0.5], [0.35, 0.35, 0.3], [0.333, 0.333, 0.334]] },
  { id: 'torchic-breloom', sprite: 'breloom', types: ['grass', 'fighting'], maxHp: 600, radius: 15, shots: { a: 'grass', b: 'fighting' }, cards: ['fan', 'rain', 'blades'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.5, 0.5], [0.5, 0.5], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'torchic-toxicroak', sprite: 'toxicroak', types: ['poison', 'fighting'], maxHp: 640, radius: 16, shots: { a: 'poison', b: 'fighting' }, cards: ['bloom', 'walls', 'drop'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.5, 0.5], [0.47, 0.53], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'torchic-hitmonlee', sprite: 'hitmonlee', types: ['fighting'], maxHp: 640, radius: 16, shots: { a: 'fighting', b: 'normal' }, cards: ['blades', 'fan', 'rain'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.5, 0.5], [0.5, 0.5], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'torchic-lucario', sprite: 'lucario', types: ['fighting', 'steel'], maxHp: 640, radius: 16, shots: { a: 'fighting', b: 'steel' }, cards: ['moon', 'fan', 'blades'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.5, 0.5], [0.5, 0.5], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'torchic-arcanine', sprite: 'arcanine', types: ['fire'], maxHp: 680, radius: 18, shots: { a: 'fire', b: 'normal' }, cards: ['walls', 'fan', 'moon'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.5, 0.5], [0.53, 0.47], [0.333, 0.333, 0.334], [0.333, 0.333, 0.334]] },
  { id: 'torchic-wound', sprite: 'blaziken', types: ['fire', 'fighting'], maxHp: 760, radius: 20, shots: { a: 'fire', b: 'fighting' }, cards: ['fan', 'rain', 'moon', 'drop'], hpScale: [0.43, 0.43, 0.5, 0.45], weights: [[0.5, 0.5], [0.333, 0.333, 0.334], [0.25, 0.25, 0.25, 0.25], [0.25, 0.25, 0.25, 0.25]], wound: true },
];

export const TORCHIC_FIGHTS = Object.fromEntries(TORCHIC_BOSSES.map((b) => [b.id, fightsOf(b)])) as Record<TorchicBossId, ReturnType<typeof fightsOf>>;

const roomOf = (id: TorchicBossId): TorchicRoomId => (id === 'torchic-wound' ? 'wound-torchic' : id);

/** The arenas: one per shadow (a way on at the top) and the wound's. */
export const TORCHIC_ROOMS = Object.fromEntries(TORCHIC_BOSSES.map((b) => [roomOf(b.id), bossArena(roomOf(b.id), b.id, !b.wound)])) as Record<TorchicRoomId, RoomDef>;

/** Each chapter's road (data/dungeons.ts): the dungeon whose look and music it borrows and its two mid-bosses. */
export const TORCHIC_ROADS: readonly [SendaRoad, SendaRoad, SendaRoad] = [
  { base: 'forest', mid: ['torchic-magcargo', 'torchic-breloom'], wound: 'wound-torchic' },
  { base: 'swamp', mid: ['torchic-toxicroak', 'torchic-hitmonlee'], wound: 'wound-torchic' },
  { base: 'crypt', mid: ['torchic-lucario', 'torchic-arcanine'], wound: 'wound-torchic' },
];

/** The road's bosses as the story sees them: two mid-bosses and the wound, each with its lines. */
const BOSSES: readonly StoryBoss[] = [
  { floor: 3, pre: 1, post: 1 },
  { floor: 6, pre: 2, post: 1 },
  { floor: 7, pre: 2, post: 1 },
];

export const TORCHIC_QUEST: StoryQuest = {
  line: 'torchic',
  chapters: [
    {
      before: [{ scene: 'dark' }, { scene: 'kindling', figure: { anim: 'Idle' } }, { scene: 'pose', figure: { anim: 'Idle' } }],
      after: [{ scene: 'kindling', figure: { anim: 'Idle' } }, { scene: 'kindling', figure: { anim: 'Hop' } }, { scene: 'kindling', figure: { anim: 'Idle' } }],
      fragments: [2, 5],
      bosses: BOSSES,
    },
    {
      before: [{ scene: 'dark' }, { scene: 'kindling', figure: { anim: 'Hop', form: 'combusken' } }, { scene: 'pose', figure: { anim: 'Idle', form: 'combusken' } }, { scene: 'kindling', figure: { anim: 'Idle', form: 'combusken' } }],
      after: [{ scene: 'lantern', figure: { anim: 'Idle', form: 'combusken', x: 0.4 } }, { scene: 'lantern', figure: { anim: 'Idle', form: 'combusken', x: 0.4 } }, { scene: 'hearth', figure: { anim: 'Idle', form: 'combusken', x: 0.4 } }],
      fragments: [2, 5],
      bosses: BOSSES,
    },
    {
      before: [{ scene: 'ashes' }, { scene: 'ashes', figure: { anim: 'Idle', form: 'combusken' } }, { scene: 'pose', figure: { anim: 'Idle', form: 'combusken' } }],
      after: [{ scene: 'ashes', figure: { anim: 'Idle', form: 'combusken' } }, { scene: 'hearth', figure: { anim: 'Walk', form: 'combusken' } }, { scene: 'hearth', figure: { anim: 'Idle', form: 'blaziken', x: 0.4 } }, { scene: 'phantump' }],
      fragments: [2, 5],
      bosses: BOSSES,
    },
  ],
};
