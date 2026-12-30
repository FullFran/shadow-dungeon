import { CAPTURE, CARD_FLOOR, cardInfo, ECHO_CARDS, segmentFloorShare, type CardFightDef, type CardId, type CardOutcome, type CardStepDef, type SpellCardDef } from '../data/cards';
import type { DanmakuPattern, EnemyAttackDef } from '../data/enemies';
import { contactPlayer, enterMode, modeOver, moveEnemy, perpendicular, replaceEnemy, towardTarget } from './brain';
import { crossed, firePattern, laneGapOf, patternAttackMs, patternMelee, patternParts, ringDirections, shoot } from './danmaku';
import { confineCircle } from './geometry';
import type { AiState, BossState, EnemyState, GameEvent, WorldState } from './state';
import { add, distance, normalize, scale, vec, type Vec2 } from './vec';
import { TIERS, TURN_FLOOR } from '../data/difficulty';
import { worldDifficulty } from './difficulty';

/**
 * Spell-card fights (data/cards.ts): the engine any boss with a
 * `spellCards` field runs instead of its own state machine.
 *
 * - `idle`: waits for its target; then declares card 0.
 * - `transform`: a declaration (the card's name on screen, `ai.attack` says
 *   how the previous card ended); invulnerable, no attack.
 * - `approach` (rest), `telegraph`, `attack`, `recover`: the card's moves in
 *   order, looped; the move in play is `ai.attack` (its index), its part
 *   `boss.comboIndex`, as the caves' danmaku bosses do.
 *
 * Every step the card's clock runs (`boss.cardMs`, host only); the card ends
 * when the boss's HP reaches the card's floor (`boss.hpFloor`: hits never go
 * below it while the card plays; and the segment's last HP holds,
 * `boss.holdFloor`, until the card floor's share of the timer: data/cards.ts
 * `CARD_FLOOR`; never on the last card, whose floor is 0: the hit that takes
 * the boss's last HP kills it)
 * or when the timer runs out (the rest of the
 * segment is lost; on the last card that is the boss's end). A survival card
 * only ends with its timer. Ending clears every enemy shot and declares the
 * next card. Captures are judged by each peer for its own player
 * (`updateCapture`), from what the snapshots show.
 */

const withAi = (enemy: EnemyState, ai: AiState): EnemyState => ({ ...enemy, ai });
const withBoss = (enemy: EnemyState, boss: Partial<BossState>): EnemyState => ({ ...enemy, boss: { ...enemy.boss!, ...boss } });

/** `ai.attack` of a boss in its "tu turno" window (mode `recover`): every peer reads it from the snapshot. */
export const TURN = 'turn';

/** Whether a boss is in its "tu turno" window. */
export const inTurn = (enemy: Pick<EnemyState, 'ai'>): boolean => enemy.ai.mode === 'recover' && enemy.ai.attack === TURN;

/**
 * The "tu turno" window after a combo of `card` at the world's tier, in real
 * time (data/difficulty.ts `turnMs`, `TURN_FLOOR`): none in a survival card
 * (nothing to punish), a little shorter in a last spell, never under the
 * floors. A Sima pact that quickens the enemies lengthens it in enemy time,
 * so the real window keeps its length.
 */
export function turnMsFor(state: Pick<WorldState, 'difficulty' | 'simaPact'>, card?: Pick<SpellCardDef, 'survival' | 'lastSpell'>): number {
  if (card?.survival) return 0;
  const base = TIERS[worldDifficulty(state)].turnMs;
  const real = card?.lastSpell ? Math.max(TURN_FLOOR.lastSpellMinMs, base * TURN_FLOOR.lastSpellShare) : Math.max(TURN_FLOOR.minMs, base);
  return real * Math.max(1, state.simaPact?.enemySpeed ?? 1);
}

/**
 * Opens a "tu turno" window (the souls rhythm in tiny turns): the boss holds
 * in `recover` (`ai.attack` = `TURN`) for `durationMs`, starts nothing, and
 * every enemy shot still flying fades within `TURN_FLOOR.fadeMs`.
 */
export function startTurn(state: WorldState, enemy: EnemyState, durationMs: number, events: GameEvent[]): { state: WorldState; enemy: EnemyState } {
  events.push({ type: 'bossTurn', enemyId: enemy.id, durationMs });
  const projectiles = state.projectiles.map((p) => (p.owner === 'enemy' && p.remainingMs > TURN_FLOOR.fadeMs ? { ...p, remainingMs: TURN_FLOOR.fadeMs } : p));
  const { aimPoint: _aim, ...ai } = enemy.ai;
  return { state: { ...state, projectiles }, enemy: withAi(enemy, { ...enterMode(ai, 'recover', durationMs), attack: TURN, contact: 'none' }) };
}

/** A pattern card's combo: at most this many of its moves in a row before "tu turno" (one: every move is its own combo, the souls rhythm in tiny turns). */
export const COMBO_STEPS = 1;

/** Pause between a declaration and the card's first move. */
export const FIRST_MOVE_MS = 400;

/** The fight a behaviour carries, if it fights with spell cards. */
export const fightOf = (def: unknown): CardFightDef | undefined =>
  def !== null && typeof def === 'object' && 'spellCards' in def ? ((def as { spellCards?: CardFightDef }).spellCards ?? undefined) : undefined;

/** Share of max HP left once card `index` is over: the floor of its segment (shares are normalised; data/cards.ts `segmentFloorShare`). */
export const cardFloorShare = (fight: CardFightDef, index: number): number => segmentFloorShare(fight.cards.map((c) => c.hpShare), index);

/** Where each card's segment ends, as shares of max HP (the boss bar's notches; the last is 0). */
export const cardFloors = (fight: CardFightDef): number[] => fight.cards.map((_, i) => cardFloorShare(fight, i));

/**
 * The spell card a boss plays or declares, on any peer: its stance while it
 * declares (and during every card of a pattern fight), or the hosted card
 * (`boss.spell`) while its own engine plays the card's moves.
 */
export function spellOf(boss: Pick<BossState, 'stance' | 'spell'> | undefined): CardId | undefined {
  if (!boss) return undefined;
  if (cardInfo(boss.stance)) return boss.stance as CardId;
  return boss.spell && cardInfo(boss.spell) ? boss.spell : undefined;
}

/** Whether a boss is declaring a card (a short invulnerable break): `transform` with the card's id as its stance (a hosted boss's own `transform`, Sableye's blink, is not one). */
export const isDeclaring = (enemy: Pick<EnemyState, 'boss' | 'ai'>): boolean => enemy.ai.mode === 'transform' && cardInfo(enemy.boss?.stance) !== undefined;

/** The card a boss plays or declares: by index on the host, by its card id (`spellOf`) on any peer. */
export function currentCard(fight: CardFightDef, boss: Pick<BossState, 'stance' | 'card' | 'spell'>): { card: SpellCardDef; index: number } | null {
  // An unregistered id (a test's own card) still names itself through the stance.
  const id = spellOf(boss) ?? boss.stance;
  if (boss.card !== undefined && fight.cards[boss.card]?.id === id) return { card: fight.cards[boss.card]!, index: boss.card };
  const index = fight.cards.findIndex((c) => c.id === id);
  return index >= 0 ? { card: fight.cards[index]!, index } : null;
}

/** The move of the card in play (stance + `ai.attack`), while it winds up, strikes or recovers. */
export function cardStep(fight: CardFightDef, enemy: Pick<EnemyState, 'boss' | 'ai'>): CardStepDef | undefined {
  if (!enemy.boss || enemy.ai.mode === 'transform' || enemy.ai.mode === 'idle') return undefined;
  const found = currentCard(fight, enemy.boss);
  if (found?.card.moves) return undefined;
  const index = Number(enemy.ai.attack);
  return found && Number.isInteger(index) ? found.card.steps[index] : undefined;
}

/** The lowest HP a hit may leave the boss at: the floor of the card in play, raised by its hold while the card floor holds (0 outside a card fight). */
export const cardHpFloor = (enemy: Pick<EnemyState, 'boss'>): number => Math.max(enemy.boss?.hpFloor ?? 0, enemy.boss?.holdFloor ?? 0);

/** HP of its segment a card keeps while the card floor holds: the boss stays this far above the segment's floor. */
export const HOLD_HP = 1;

/**
 * The hold of a card (data/cards.ts `CARD_FLOOR`): until `share × timer` of
 * the card has run, the segment keeps its last `HOLD_HP` (the boss cannot be
 * broken yet); the segment's floor itself from then on (or with no card
 * floor). Hits that would go past it are absorbed: "¡Aguanta!". A player
 * who would not empty the segment before then never meets it.
 */
export function holdFloor(top: number, floor: number, cardMs: number, timerMs: number, share: number): number {
  const holdMs = share * timerMs;
  if (holdMs <= 0 || cardMs >= holdMs) return floor;
  return floor + Math.min(HOLD_HP, Math.max(0, top - floor));
}

/** The card floor share of the world's tier. */
export const cardFloorOf = (state: Pick<WorldState, 'difficulty'>): number => CARD_FLOOR[worldDifficulty(state)];

/**
 * Whether a card's segment is the boss's last (its floor is 0): the last
 * card has no hold, so the hit that takes the boss's last HP kills it
 * (owner, 2026-11-12: "tenemos que quitar que si le das el golpe de que
 * apenas le queda vida que no aguante. en le resto de fases si"). True for
 * the last card a fight plays: a guardian's or hosted boss's last spell, a
 * Senda boss's, a herald's, a Sima echo's last kept card.
 */
export const isLastSegment = (floor: number): boolean => floor <= 0;

/**
 * A card boss after its clock moved (host): its hold for the card in play
 * (`holdFloor`, absent once the card floor stops holding, on a survival
 * card, or on the last card: `isLastSegment`) and whether it sits on it now
 * (`held`, synced for the guests' feedback).
 */
export function holdBoss(state: Pick<WorldState, 'difficulty'>, enemy: EnemyState, top: number, floor: number, cardMs: number, card: Pick<SpellCardDef, 'timerMs' | 'survival'>): EnemyState {
  const { holdFloor: _last, held: _held, ...boss } = enemy.boss!;
  const hold = card.survival || isLastSegment(floor) ? floor : holdFloor(top, floor, cardMs, card.timerMs, cardFloorOf(state));
  if (hold <= floor) return enemy.boss!.holdFloor === undefined && !enemy.boss!.held ? enemy : { ...enemy, boss };
  return { ...enemy, boss: { ...boss, holdFloor: hold, ...(enemy.hp <= hold ? { held: true as const } : {}) } };
}

/**
 * Whether a hit of `damage` on `enemy` meets its card floor (the "¡Aguanta!"
 * feedback): on the host, it would take the boss under its hold; on a guest
 * (no hold in the snapshot), the boss sits on it.
 */
export function cardHolds(enemy: Pick<EnemyState, 'boss' | 'hp'>, damage: number): boolean {
  if (damage <= 0) return false;
  const hold = enemy.boss?.holdFloor;
  if (hold !== undefined) return enemy.hp - damage < hold;
  return enemy.boss?.held === true;
}

/** `holdBoss` for card `index` of a card fight (exported for the tests). */
export const holdCard = (state: WorldState, enemy: EnemyState, fight: CardFightDef, index: number, cardMs: number): EnemyState =>
  holdBoss(state, enemy, enemy.maxHp * (index === 0 ? 1 : cardFloorShare(fight, index - 1)), enemy.maxHp * cardFloorShare(fight, index), cardMs, fight.cards[index]!);

/**
 * How a spell card guards (combat.ts asks before a hit lands): `all` while it
 * declares and during a survival card, `front` for a Shield card (not while
 * it recovers: the opening), null otherwise. Read from the stance alone, so a
 * guest's local hits agree with the host.
 */
export function cardGuard(enemy: Pick<EnemyState, 'boss' | 'ai'>): 'all' | 'front' | null {
  const info = cardInfo(spellOf(enemy.boss));
  if (!info) return null;
  if (isDeclaring(enemy) || info.survival) return 'all';
  if (info.guard === 'front' && enemy.ai.mode !== 'recover') return 'front';
  return null;
}

/** Time left on the card in play (host: the snapshot does not carry the clock), or null. */
export function cardTimeLeftMs(fight: CardFightDef, enemy: Pick<EnemyState, 'boss' | 'ai'>): number | null {
  const boss = enemy.boss;
  if (!boss || boss.cardMs === undefined || isDeclaring(enemy)) return null;
  const found = currentCard(fight, boss);
  return found ? Math.max(0, found.card.timerMs - boss.cardMs) : null;
}

const scaled = (attack: EnemyAttackDef, power: number): EnemyAttackDef => (power === 1 ? attack : { ...attack, power: Math.round(attack.power * power) });

/** The melee part (sweep or zone) of the move in play against `player`, at the fight's power. */
export function cardMelee(enemy: EnemyState, fight: CardFightDef, player: Vec2): { attack: EnemyAttackDef; touches: boolean } | null {
  const step = cardStep(fight, enemy);
  const melee = step ? patternMelee(enemy, step.pattern, player) : null;
  return melee ? { ...melee, attack: scaled(melee.attack, fight.power) } : null;
}

/** Announces card `index` (its name: `bossStance`) and starts its declaration; `outcome` says how the previous card ended. */
function declare(enemy: EnemyState, fight: CardFightDef, index: number, outcome: CardOutcome, events: GameEvent[]): EnemyState {
  const card = fight.cards[index]!;
  const ms = card.phase2 ? fight.phase2BreakMs : fight.breakMs;
  events.push({ type: 'bossStance', enemyId: enemy.id, stance: card.id });
  events.push({ type: 'enemyTelegraph', enemyId: enemy.id, attack: 'declare', durationMs: ms });
  const hpFloor = enemy.maxHp * cardFloorShare(fight, index);
  const { aimPoint: _aim, chain: _chain, ...ai } = enemy.ai;
  // A new card starts without the last one's hold.
  const { holdFloor: _pace, held: _held, ...fresh } = enemy.boss!;
  const next = withBoss({ ...enemy, boss: fresh }, { stance: card.id, ...(card.moves ? { spell: card.id } : {}), card: index, cardMs: 0, hpFloor, comboIndex: 0, combosDone: 0, stanceMs: 0, stanceDamage: 0 });
  return withAi(next, { ...enterMode(ai, 'transform', ms), contact: 'none', attack: outcome });
}

/** A card's end: every enemy shot vanishes, and the boss's summons leave with it (no threat survives into a declaration). */
function clearThreats(state: WorldState, fight: CardFightDef): WorldState {
  const dismiss = fight.dismiss ?? [];
  const enemies = dismiss.length === 0 ? state.enemies : state.enemies.map((e) => (e.alive && dismiss.includes(e.species) ? { ...e, alive: false, spent: true } : e));
  return { ...state, enemies, projectiles: state.projectiles.filter((p) => p.owner !== 'enemy') };
}

/** Card `index` is over: its shots vanish, a timed-out segment is lost, and the next card is declared (or the boss falls). */
function endCard(state: WorldState, enemy: EnemyState, fight: CardFightDef, index: number, outcome: Exclude<CardOutcome, 'start'>, events: GameEvent[]): WorldState {
  events.push({ type: 'spellCardEnd', enemyId: enemy.id, card: fight.cards[index]!.id, outcome });
  const cleared = clearThreats(state, fight);
  const hp = outcome === 'timeout' ? Math.min(enemy.hp, enemy.boss!.hpFloor ?? 0) : enemy.hp;
  if (hp <= 0) {
    events.push({ type: 'enemyDefeated', enemyId: enemy.id });
    return replaceEnemy(cleared, { ...enemy, hp: 0, alive: false });
  }
  const following = Math.min(index + 1, fight.cards.length - 1);
  return replaceEnemy(cleared, declare({ ...enemy, hp }, fight, following, outcome, events));
}

/** Every pattern a move fires: its own and its layers. */
const patternsOf = (step: CardStepDef): readonly DanmakuPattern[] => [step.pattern, ...(step.layers ?? [])];

/** Length of a move's attack window: the longest of its pattern and layers. */
export const stepAttackMs = (step: CardStepDef): number => Math.max(...patternsOf(step).map(patternAttackMs));

function startStep(state: WorldState, enemy: EnemyState, card: SpellCardDef, index: number, target: Vec2, events: GameEvent[]): EnemyState {
  const step = card.steps[index]!;
  const p = step.pattern;
  const pierce = (p.kind === 'sweep' || p.kind === 'zone') ? p.attack.pierceRoll === true : 'shot' in p && p.shot.pierceRoll === true;
  events.push({ type: 'enemyTelegraph', enemyId: enemy.id, attack: card.id, durationMs: step.telegraphMs, ...(pierce ? { pierceRoll: true as const } : {}) });
  const toPlayer = towardTarget(target, enemy);
  let attackDir = toPlayer;
  let aimPoint: Vec2 | undefined;
  if (p.kind === 'zone') aimPoint = p.at === 'self' ? enemy.pos : target;
  // Closing walls: the gap row is the one the player stands in now.
  if (p.kind === 'walls') aimPoint = vec(0, target.y);
  // A closing ring: centred where the target stands as the move starts (every layer that closes shares it).
  if (p.kind === 'closing' || (step.layers ?? []).some((l) => l.kind === 'closing')) aimPoint = target;
  if (p.kind === 'lanes') {
    // The wall starts at the far end from the player and comes at them; the mark is the safe lane.
    attackDir = target.y > state.arena.height / 2 ? vec(0, 1) : vec(0, -1);
    aimPoint = vec(laneGapOf(p, state.arena.width, target.x, 0), attackDir.y > 0 ? 0 : state.arena.height);
  }
  const { aimPoint: _old, ...ai } = enemy.ai;
  const next = withBoss(enemy, { comboIndex: 0 });
  return { ...next, facing: toPlayer, ai: { ...enterMode(ai, 'telegraph', step.telegraphMs), attackDir, contact: 'none', attack: String(index), ...(aimPoint ? { aimPoint } : {}) } };
}

/** Fires part `index` of every pattern of the move that has one. */
function fireParts(state: WorldState, enemy: EnemyState, fight: CardFightDef, step: CardStepDef, before: number, now: number, target: Vec2): { state: WorldState; last: number | null } {
  let next = state;
  let last: number | null = null;
  for (const [i, p] of patternsOf(step).entries()) {
    const parts = patternParts(p);
    if (!parts) continue;
    const ks = before < 0 ? [0] : crossed(before, now, parts.every, parts.count);
    for (const k of ks) {
      next = firePattern(next, enemy, fight.maxShots, p, k, fight.power, target);
      if (i === 0) last = k;
    }
  }
  return { state: next, last };
}

/** Patterns whose aim follows the target through the wind-up (the rest keep the aim the move started with: lanes, walls, turrets, zones). */
const AIMS_WHILE_WINDING: ReadonlySet<DanmakuPattern['kind']> = new Set(['rings', 'spiral', 'sweep', 'fan', 'wave', 'closing', 'scatter', 'homing', 'laser', 'familiars']);

/** One step of the moves of the card in play. */
function playCard(state: WorldState, start: EnemyState, fight: CardFightDef, card: SpellCardDef, target: Vec2, ms: number, events: GameEvent[]): WorldState {
  let enemy = start;
  const ai = enemy.ai;
  const boss = enemy.boss!;
  const toPlayer = towardTarget(target, enemy);
  const step = cardStep(fight, enemy);
  switch (ai.mode) {
    case 'approach': {
      if (ai.cooldownMs <= 0) {
        enemy = startStep(state, enemy, card, boss.combosDone % card.steps.length, target, events);
        break;
      }
      // Rest: drift to keep its distance, circling a little.
      const dist = distance(enemy.pos, target);
      const radial = dist < fight.keepDistance - 30 ? scale(toPlayer, -1) : dist > fight.keepDistance + 60 ? toPlayer : vec(0, 0);
      const dir = normalize(add(radial, scale(perpendicular(toPlayer, ai.strafeSign), 0.6)));
      enemy = { ...moveEnemy(state, enemy, scale(dir, (fight.walkSpeed * ms) / 1000)), facing: toPlayer };
      break;
    }
    case 'telegraph': {
      if (!step) {
        enemy = withAi(enemy, enterMode(ai, 'approach'));
        break;
      }
      const p = step.pattern;
      if (AIMS_WHILE_WINDING.has(p.kind)) enemy = { ...enemy, facing: toPlayer, ai: { ...ai, attackDir: toPlayer } };
      // A mark on the player follows them, then holds still for the last `lockMs` (walk out of it).
      if (p.kind === 'zone' && p.at === 'target' && ai.modeDurationMs - ai.modeMs > p.lockMs) enemy = withAi(enemy, { ...enemy.ai, aimPoint: target });
      if (!modeOver(ai)) break;
      events.push({ type: 'enemyAttack', enemyId: enemy.id, attack: card.id });
      if (p.kind === 'zone' && p.at === 'target' && enemy.ai.aimPoint) enemy = { ...enemy, pos: confineCircle(state.arena, enemy.ai.aimPoint, enemy.radius) };
      enemy = withAi(enemy, { ...enterMode(enemy.ai, 'attack', stepAttackMs(step)), contact: 'none' });
      state = fireParts(state, enemy, fight, step, -1, 0, target).state;
      break;
    }
    case 'attack': {
      if (!step) {
        enemy = withAi(enemy, enterMode(ai, 'approach'));
        break;
      }
      const fired = fireParts(state, enemy, fight, step, ai.modeMs - ms, ai.modeMs, target);
      state = fired.state;
      if (fired.last !== null) enemy = withBoss(enemy, { comboIndex: fired.last });
      const melee = cardMelee(enemy, fight, state.player.pos);
      if (melee) {
        const hit = contactPlayer(state, enemy, melee.attack, melee.touches, events);
        state = hit.state;
        enemy = withAi(enemy, { ...enemy.ai, contact: hit.contact });
      }
      if (modeOver(ai)) {
        const p = step.pattern;
        if (p.kind === 'zone' && p.ring) {
          const from = enemy.ai.aimPoint ?? enemy.pos;
          for (const dir of ringDirections(toPlayer, p.ring.count, p.ring.gap, 0, 0)) state = shoot(state, enemy, fight.maxShots, p.ring.shot, dir, add(from, scale(dir, enemy.radius + p.ring.shot.radius)), fight.power);
        }
        // A combo is `COMBO_STEPS` of the card's moves (or the rest of a pass): "tu turno" opens as it ends (its opening, at least as long as the move's own).
        const done = boss.combosDone + 1;
        const combo = done % card.steps.length === 0 || (done % card.steps.length) % COMBO_STEPS === 0;
        const turn = combo ? turnMsFor(state, card) : 0;
        enemy = withAi(withBoss(enemy, { combosDone: done }), { ...enterMode(enemy.ai, 'recover', step.recoverMs), contact: 'none' });
        if (turn > 0) {
          const opened = startTurn(state, enemy, Math.max(turn, step.recoverMs), events);
          state = opened.state;
          enemy = opened.enemy;
        }
      }
      break;
    }
    case 'recover': {
      if (!modeOver(ai)) break;
      const { attack: _turn, ...rest } = ai;
      enemy = withAi(enemy, { ...enterMode(rest, 'approach'), cooldownMs: card.restMs, strafeSign: ai.strafeSign === 1 ? -1 : 1 });
      break;
    }
    default:
      enemy = withAi(enemy, { ...enterMode(ai, 'approach'), cooldownMs: card.restMs });
      break;
  }
  return replaceEnemy(state, enemy);
}

/** The boss already on card `index` (its segment full, the declaration starting): the dev `?card=N` and tests. */
export function atCard(enemy: EnemyState, fight: CardFightDef, index: number, events: GameEvent[] = []): EnemyState {
  const i = Math.max(0, Math.min(fight.cards.length - 1, Math.floor(index)));
  const hp = Math.max(1, enemy.maxHp * (i === 0 ? 1 : cardFloorShare(fight, i - 1)));
  return declare({ ...enemy, hp }, fight, i, 'start', events);
}

/** One step of a spell-card fight (host): the declaration, the card's clock and its end, then the card's moves. */
export function updateCardFight(state: WorldState, start: EnemyState, fight: CardFightDef, target: Vec2, ms: number, events: GameEvent[]): WorldState {
  if (!start.boss || fight.cards.length === 0) return state;
  let enemy = start;
  const ai = enemy.ai;
  if (ai.mode === 'idle') {
    if (distance(enemy.pos, target) <= fight.aggroRange) enemy = declare(enemy, fight, 0, 'start', events);
    return replaceEnemy(state, enemy);
  }
  const found = currentCard(fight, enemy.boss!);
  if (!found) return replaceEnemy(state, declare(enemy, fight, 0, 'start', events));
  if (ai.mode === 'transform') {
    // The card starts: hurtable from now, so its hold applies from now too.
    if (modeOver(ai)) enemy = holdCard(state, withAi(enemy, { ...enterMode(ai, 'approach'), cooldownMs: FIRST_MOVE_MS, contact: 'none' }), fight, found.index, 0);
    return replaceEnemy(state, enemy);
  }
  const { card, index } = found;
  const cardMs = (enemy.boss!.cardMs ?? 0) + ms;
  enemy = withBoss(enemy, { cardMs, card: index });
  const floor = enemy.boss!.hpFloor ?? 0;
  const broken = !card.survival && enemy.hp <= floor;
  if (broken || cardMs >= card.timerMs) return endCard(state, enemy, fight, index, card.survival ? 'survived' : broken ? 'broken' : 'timeout', events);
  return playCard(state, holdCard(state, enemy, fight, index, cardMs), fight, card, target, ms, events);
}

/** A Sima echo's stage of a card fight (data/cards.ts `ECHO_CARDS`). */
export type EchoStage = 1 | 2 | 3;

/**
 * The stage of a guardian echo on floor `floor`. A run meets a guardian twice
 * only once the whole bag has come out (core/sima-story.ts `guardAt`), far
 * below `fullFromFloor`, so a repeat always plays the whole fight.
 */
export function echoStageAt(floor: number): EchoStage {
  if (floor >= ECHO_CARDS.fullFromFloor) return 3;
  return floor >= ECHO_CARDS.phase2FromFloor ? 2 : 1;
}

/** Which of a fight's cards an echo of `stage` plays: phase 1 (the cards before its first `phase2` one), then phase 2, then the survival card and the last spell. */
export function echoKeeps(fight: CardFightDef, stage: EchoStage): boolean[] {
  const awaken = fight.cards.findIndex((c) => c.phase2);
  return fight.cards.map((c, i) => {
    if (stage === 3) return true;
    if (c.survival || c.lastSpell) return false;
    return stage === 2 || awaken < 0 || i < awaken;
  });
}

const echoCache = new WeakMap<CardFightDef, Map<EchoStage, CardFightDef>>();

/** The fight an echo of `stage` plays: its kept cards (their shares as they were, times the fight's `echoHp` ratio), each timer `ECHO_CARDS.timerScale` as long. */
export function echoCards(fight: CardFightDef, stage: EchoStage): CardFightDef {
  const byStage = echoCache.get(fight) ?? new Map<EchoStage, CardFightDef>();
  echoCache.set(fight, byStage);
  const hit = byStage.get(stage);
  if (hit) return hit;
  const keeps = echoKeeps(fight, stage);
  const echo: CardFightDef = { ...fight, cards: fight.cards.filter((_, i) => keeps[i]).map((c) => ({ ...c, hpShare: c.hpShare * (fight.echoHp?.[c.id] ?? 1), timerMs: Math.round(c.timerMs * ECHO_CARDS.timerScale) })) };
  byStage.set(stage, echo);
  return echo;
}

/** The share of the full fight's HP an echo of `stage` keeps (its max HP is scaled by it, so every segment stays the guardian's own). */
export function echoShare(fight: CardFightDef, stage: EchoStage): number {
  const total = fight.cards.reduce((sum, c) => sum + c.hpShare, 0);
  const kept = echoCards(fight, stage).cards.reduce((sum, c) => sum + c.hpShare, 0);
  return total > 0 ? kept / total : 1;
}

/** The card fight a boss plays in `state`: its tier's, or in a Sima echo the echo's stage of it (absent: it fights without cards). */
export function fightFor(state: Pick<WorldState, 'enemyScale'>, fight: CardFightDef | undefined): CardFightDef | undefined {
  if (!fight || !state.enemyScale?.echo) return fight;
  return echoCards(fight, state.enemyScale.echoStage ?? 1);
}

/** How a hosted boss plays one step of a card's moves: its own engine, restricted to `card.moves` (and never awakening on its own). */
export type HostedPlay = (state: WorldState, enemy: EnemyState, card: SpellCardDef) => WorldState;

/**
 * One step of a hosted spell-card fight (host): the same declaration,
 * clock, segment and end as `updateCardFight`, but the card's moves are the
 * boss's own (data/cards.ts `moves`), played by its engine through `play`.
 * After a declaration the boss starts its card fresh: `opening` is the
 * stance its engine starts a cycle from (the first move, or Trevenant's
 * slam), in `approach` with the first move's short wait; a `phase2` card
 * puts its engine in phase 2 for good. A card without `moves` is a pattern
 * card: `updateCardFight` plays it, as it does a guardian's.
 */
export function updateHostedCardFight(state: WorldState, start: EnemyState, fight: CardFightDef, target: Vec2, ms: number, events: GameEvent[], play: HostedPlay, opening: (card: SpellCardDef) => string): WorldState {
  if (!start.boss || fight.cards.length === 0) return state;
  let enemy = start;
  const ai = enemy.ai;
  if (ai.mode === 'idle') {
    if (distance(enemy.pos, target) <= fight.aggroRange) enemy = declare(enemy, fight, 0, 'start', events);
    return replaceEnemy(state, enemy);
  }
  const found = currentCard(fight, enemy.boss!);
  if (!found) return replaceEnemy(state, declare(enemy, fight, 0, 'start', events));
  // A pattern card among the hosted ones (odd/tasks/boss-patterns.md): the shared engine plays its steps, the boss's own waits.
  if (!found.card.moves) {
    // A phase-2 pattern card (Dhelmise's chain on Normal) wakes its engine for good, as a hosted phase-2 card does.
    const woken = found.card.phase2 && start.boss.phase !== 2 ? withBoss(start, { phase: 2 }) : start;
    return updateCardFight(state, woken, fight, target, ms, events);
  }
  const { card, index } = found;
  if (isDeclaring(enemy)) {
    if (!modeOver(ai)) return replaceEnemy(state, enemy);
    // Its engine announces each move itself as it starts it.
    const stance = opening(card) as BossState['stance'];
    const boss = withBoss(enemy, { stance, spell: card.id, stanceMs: 0, comboIndex: 0, combosDone: 0, ...(card.phase2 || enemy.boss!.phase === 2 ? { phase: 2 as const } : {}) });
    const { aimPoint: _aim, attack: _outcome, ...rest } = ai;
    // Hurtable from now: its hold applies from now too.
    return replaceEnemy(state, holdCard(state, withAi(boss, { ...enterMode(rest, 'approach'), cooldownMs: FIRST_MOVE_MS, contact: 'none' }), fight, index, 0));
  }
  const cardMs = (enemy.boss!.cardMs ?? 0) + ms;
  enemy = withBoss(enemy, { cardMs, card: index });
  const floor = enemy.boss!.hpFloor ?? 0;
  const broken = !card.survival && enemy.hp <= floor;
  if (broken || cardMs >= card.timerMs) return endCard(state, enemy, fight, index, card.survival ? 'survived' : broken ? 'broken' : 'timeout', events);
  enemy = holdCard(state, enemy, fight, index, cardMs);
  // "Tu turno": its engine waits; then it takes up its own recovery, already over (it rests and goes on as it always did).
  let playing = enemy;
  if (inTurn(enemy)) {
    if (!modeOver(ai)) return replaceEnemy(state, enemy);
    const { attack: _turn, ...rest } = enemy.ai;
    const { restMs, ...boss } = enemy.boss!;
    playing = { ...enemy, boss, ai: { ...rest, mode: 'recover', modeMs: 0, modeDurationMs: 0, contact: 'none', cooldownMs: Math.max(rest.cooldownMs, restMs ?? 0) } };
  }
  const played = play(state, playing, card);
  // Each of its own moves is a combo: as its engine enters a recovery, the turn opens (at least as long as that recovery).
  const after = played.enemies.find((e) => e.id === enemy.id);
  const turn = after?.alive && playing.ai.mode !== 'recover' && after.ai.mode === 'recover' ? turnMsFor(state, card) : 0;
  if (!after || turn <= 0) return played;
  const opened = startTurn(played, after, Math.max(turn, after.ai.modeDurationMs), events);
  // The rest its engine already set (Salazzle, Nihilego) waits for the turn to end.
  return replaceEnemy(opened.state, after.ai.cooldownMs > 0 ? withBoss(opened.enemy, { restMs: after.ai.cooldownMs }) : opened.enemy);
}

/** The moves a hosted card plays at this party size: its own, then the party's area move (data/party-tricks.ts `partyMoves`) once per loop. */
export const hostedMoves = <T extends string>(card: SpellCardDef, def: { partyMoves?: readonly string[] }): T[] => [...(card.moves ?? []), ...(card.survival ? [] : (def.partyMoves ?? []))] as T[];

/**
 * Every peer, for its own player, after each step: follows the spell card
 * in play and whether the player was hurt during it; when the card ends
 * broken or survived (the declaration that follows says so in `ai.attack`,
 * or the boss fell) and the player was never hit, the card is captured: a
 * share of max HP back now and the coins at the end (core/coins.ts counts
 * `cardCaptured`). A timed-out card, or one whose end was not seen, gives
 * nothing.
 */
export function updateCapture(state: WorldState, events: GameEvent[]): WorldState {
  // Any hit counts, whatever slot or shield took it: a Disguise breaking is a hit too.
  const hurt = events.some((e) => e.type === 'playerHurt' || e.type === 'disguiseBroken');
  let capture = state.capture;
  let player = state.player;
  if (capture) {
    const watched = capture;
    const boss = state.enemies.find((e) => e.id === watched.enemyId);
    const declaring = boss?.alive === true && isDeclaring(boss);
    const over = !boss || !boss.alive || spellOf(boss.boss) !== watched.card || declaring;
    if (over) {
      // A boss that fell on a timed-out last card (a herald fading) seen in this step's events captures nothing.
      const fadedOut = events.some((e) => e.type === 'spellCardEnd' && e.enemyId === watched.enemyId && e.outcome === 'timeout');
      const outcome = !boss ? null : !boss.alive ? (fadedOut ? 'timeout' : 'broken') : declaring ? boss.ai.attack : null;
      const won = !watched.hit && !hurt && player.hp > 0 && (outcome === 'broken' || outcome === 'survived');
      if (won) {
        const heal = Math.min(player.maxHp - player.hp, Math.round(player.maxHp * (TIERS[worldDifficulty(state)].captureHeal ?? CAPTURE.healShare)));
        player = { ...player, hp: player.hp + heal };
        events.push({ type: 'cardCaptured', enemyId: watched.enemyId, card: watched.card, heal });
      }
      capture = undefined;
    } else if (hurt && !watched.hit) capture = { ...watched, hit: true };
  }
  if (!capture) {
    const boss = state.enemies.find((e) => e.alive && spellOf(e.boss) && !isDeclaring(e) && e.ai.mode !== 'idle');
    if (boss) capture = { enemyId: boss.id, card: spellOf(boss.boss)!, hit: hurt };
  }
  if (capture === state.capture && player === state.player) return state;
  const { capture: _old, ...rest } = state;
  return { ...rest, player, ...(capture ? { capture } : {}) };
}
