import { pausesOnLeave } from './pause-on-leave';
import { hiddenSteps, stepsWhileHidden } from './hidden-host';
import { ROTATE_EVENT } from '../ui/orientation-gate';
import { packMinimap, unpackMinimap, type ResumeWriter, type RunPart } from './run-resume';
import { signParts, tutorialSign } from '../ui/tutorial-sign';
import { h } from '../ui/window';
import { TUTORIAL_HINTS, hintsFor, signText, tutorialApplies, type TutorialDevice, type TutorialHint, type TutorialMoment } from './tutorial';
import { figurationsAt, type FigurationMode } from '../adapters/figurations';
import { SIMA_SHADOWS } from '../data/sima-story';
import { withHerald } from '../core/herald/floor';
import { crossFogWall } from '../core/fog-wall';
import { simaSceneDue } from './sima-scene-due';
import { progressSharedTrial, progressTrial, startTrial, trialEpoch, trialHurt, trialStepMs, type BossStop, type TrialState } from '../core/shrine';
import { atHeraldCard } from '../core/herald/brain';
import type { HeraldDef } from '../data/herald';
import { echoTitle } from '../core/eclipse-escalation';
import { echoMimic } from '../core/eclipse-echo';
import { speakerFace } from '../adapters/portrait';
import { echoLine, echoName } from '../adapters/eclipse-echo-view';
import { heraldCardName, heraldHere, heraldIntro } from './herald-run';
import { acceptPact, declinePact, eatBought, merchantItem, nearSimaEvent, pactEffects, rewardsItems, spendCoins, type SimaEventState, type SimaRecord } from '../core/sima-events';
import { addTime } from '../core/endless';
import { addItem } from '../core/items';
import type { PactEffect, SimaEvents } from '../data/sima';
import { announcedOnEntry, simaNews } from '../adapters/sima-events-view';
import { boonOptions } from './altar-model';
import { altarOffer, floorAltar, nearAltar, pickBoon } from '../core/altar';
import { altarUsed, type HeldBoon } from '../core/boons';
import type { AltarMark } from '../adapters/altar-view';
import { RIFTS } from '../data/sima-rifts';
import type { RunRift } from '../core/sima-rifts';
import { openSimaChoice, type SimaChoiceOption } from './sima-choice';
import type { ItemId } from '../data/items';
import { MOVES, type MoveId } from '../data/moves';
import { SPECIES, type SpeciesId } from '../data/species';
import { SPRITE_KEYS } from '../data/sprites';
import type { UpgradeLevels } from '../data/upgrades';
import { floorEventRules, rareArrival } from '../core/floor-spawns';
import { roomCleared } from '../core/rooms';
import { collapseProximity } from '../core/collapse';
import { atLeavingPoint, bossFell, bossPickDue, chooseItem, dungeonOf, floorPlanOf, followToFloor, isBossFloor, progressRun, picksAfterReturn, returnToFloor, roomExits, runClockStep, riftUnder, setClock, startRun, strayHere, withFogWall, withRewardOffer, floorMusic, type RunState } from '../core/run';
import { lookText, simaFoeLook, type SimaMemory } from './sima-lore';
import { simaCardKey, type SimaSceneId } from '../data/sima-scenes';
import type { SimaSceneInfo } from './sima-cinematic';
import { isHeraldFloor } from '../data/endless';
import { ROOMS } from '../data/rooms';
import { ENDLESS } from '../data/endless';
import { bonfireFloor, bonfireLights, bonfireReturn, bonfireSnapshot, bonfireSpot, carryBoons, respawnsLeft } from '../core/bonfire';
import { nextSpectate, spectateTarget, type Watchable } from './spectate';
import { defeatTellsGuests, faintedHintKey, wipeAction } from './wipe';
import { reviveAvailable } from '../core/revive';
import { hadInput, isActive, keepReady, partyAgreed, waitingFor, type GatherMember } from '../core/gather';
import { runUpgrades, scaleCoins } from '../core/endless';
import { restartsLeft, worldDifficulty } from '../core/difficulty';
import { atCard, fightOf } from '../core/cards';
import { CAPTURE, cardInfo } from '../data/cards';
import { behaviourFor } from '../core/tricks';
import { DEFAULT_DIFFICULTY, type Difficulty } from '../data/difficulty';
import { bandLoreKey, bandStartsAt, simaBandAt, simaPalette } from '../core/sima';
import { tickDue, type RunClock } from '../adapters/clock-hud';
import { loadTestFloor } from '../core/test-floor';
import { GUARDIAN_CINEMATICS, type CinematicPhase } from '../data/guardian-cinematics';
import { CARD_MS } from './guardian-cinematic';
import { cutShortAction, quitSession, type CutShort } from './after-run';
import { challengeOfRoad, dungeonById, musicFor, type DungeonId } from '../data/dungeons';
import type { MusicContext } from '../data/music';
import { trackNote, type CaptureNotice, type DungeonIntro, type NowPlaying, type SpellBanner } from '../adapters/intro-card';
import { bossBar } from '../core/boss';
import { bossMoment } from '../core/boss-moment';
import { bossNotice, pickWaits, takePhaseTip, type BossNotice } from '../ui/boss-notice';
import { perilousInSight, perilousTipText, takePerilousTip } from '../ui/perilous-tip';
import { cardResult, cardResultBanner, cardTick, RESULT_MS, takeCardTip, TIP_MS, type CardResultBanner } from '../ui/card-clock';
import { fightKind } from '../ui/combat-hud-model';
import { fogRadiusTiles } from '../core/fog';
import { spellCardKey } from '../data/enemies';
import { WISP_BERRY } from '../core/wisp';
import { clickLockActive, configureLock, enemyUnderCursor } from '../core/lockon';
import type { GameEvent, LockType, PlayerInput, RemotePlayer, WorldState } from '../core/state';
import { step } from '../core/step';
import { coinBreakdown, emptyTally, tallyFloor, tallyStep, type CoinBreakdown, type CoinTally } from '../core/coins';
import { tallyKills, type KillsByType } from '../core/run-report';
import { partySizeOf } from '../core/party';
import { advanceClock, FIXED_DT_MS, frameTime } from '../core/timestep';
import { tileOf } from '../core/tiles';
import { distance, length, vec, type Vec2 } from '../core/vec';
import type { SheetStore } from '../adapters/assets';
import { floorEntrySounds, type AudioEngine } from '../adapters/audio';
import { heldItems, passiveStatus, type HeldItem } from '../adapters/hud';
import type { FloorCard } from '../adapters/card';
import { createMemory, revealAround, type MinimapMemory } from '../adapters/minimap';
import { emptyLog, eventMessages, itemPickedText, pruneLog, pushMessage, type LogTone, type MessageLog } from '../adapters/message-log';
import { attachInput, toPlayerInput } from '../adapters/input';
import { applyEvents, initialJuice, rumbleLevel, tickJuice } from '../adapters/juice';
import { FxDirector } from '../adapters/fx/director';
import { sharedFxStore } from '../adapters/fx/store';
import { FxSystem } from '../adapters/fx/system';
import { createRenderer } from '../adapters/renderer';
import { cameraView, followCamera, lerpVec } from '../adapters/view';
import { fitCanvasToWindow } from '../adapters/fit';
import { BASE_VIEW } from '../adapters/viewport';
import { isTouchUi } from '../adapters/touch-mode';
import { holdWakeLock } from '../adapters/wake-lock';
import { IDLE_TOUCH, mergeInputs, slotCastMode, touchToPlayerInput } from '../adapters/touch';
import type { Gamepads } from '../adapters/gamepad';
import { hapticPulse, vibrate } from '../adapters/haptics';
import { createTouchControls } from '../ui/touch-controls';
import { slotButtonState } from '../adapters/touch-slots';
import { enterImmersive } from '../ui/fullscreen';
import { devPerfProbe } from '../adapters/perf-probe';
import { perfSampler } from '../adapters/perf-sampler';
import type { NetSession } from '../net/session';
import { t } from '../i18n';
import { displayName } from '../net/nickname';
import type { RosterEntry } from '../net/protocol';
import { PRESS_GRACE_MS, PRESS_NEXT_GRACE_MS, pressGuard } from './press-guard';
import { openItemPick, pickCards, pickIndexForKey, pickPausesSimulation } from './item-pick';
import { openMemoryCard } from './memory-card';
import { FRAGMENT_REACH, fragmentSpot, type StoryRun } from '../core/story';
import { lineFace, type PlayerLook } from '../data/dialogue-speakers';
import { chapterOf, STORY_LOW_HP, STORY_MID_FLOOR, storyKeys, storyOf, type StoryTrigger } from '../data/story-quests';
import { simulationPaused, type MenuActions, type PauseContext } from './menu';
import { buildPauseMap, cropPauseMap } from './pause-map';
import { createNetOverlay } from './net-overlay';
import { hudScaleFor } from '../ui/hud-layout';
import { slotCount } from '../adapters/hud';
import { mountPlayHints } from '../ui/play-hints';
import { mountLocationPlaque } from '../ui/location-plaque';
import { dungeonPlace, shrinePlace, simaBandPlace } from '../ui/location-plaque-model';
import { bossPlaque, cardPlaque, introPlaque } from '../adapters/floor-plaque';
import { hintBand } from '../ui/play-hints-model';
import { trackLastDevice } from '../adapters/last-device';
import { wordingKey } from '../ui/device-wording';
import { padActionName } from '../ui/pad-wording';
import { bossStackRect, liftHintBand } from '../ui/hud-layout';
import type { PadStyle } from './gamepad-help-data';
import { boundTo, fillBindings, inputLabel, primaryOf, type BindAction } from '../adapters/bindings';
import { armSprout, disarmSprout, useConsumable } from '../core/consumables';
import type { BagSlot } from '../core/consumable-stock';
import { CONSUMABLE_EFFECTS } from '../data/consumables';
import type { ConsumableId } from '../data/consumables';
import { addToBag, dropBought, firstFilled, hasRoomFor, nextSlot, spendFromBag } from './bag-model';
import { mountBagHud } from '../ui/bag-hud';

/** Endless, shared run: the host sends its clock about this often (and on every floor change). */
const CLOCK_SEND_MS = 1000;


/** `eclipse`: the endless dungeon's clock ran out (a score end). */
export type GameResult = 'defeat' | 'victory' | 'eclipse';

/** Shown on the end screens. */
/** The guardians whose echoes the Sima holds (their names wait until the player has beaten them). */
const GUARDIAN_ECHOES: readonly string[] = ENDLESS.echoes.map((e) => ROOMS[e.room].spawns[0]!.species);

export interface RunSummary {
  /** The dungeon of the run (records are kept per dungeon). */
  dungeon: DungeonId;
  floor: number;
  seed: number;
  level: number;
  items: readonly ItemId[];
  /** The altar boons held at the end (absent: none). */
  boons?: readonly HeldBoon[];
  /** Pokémonedas this peer earned (each peer of a shared run earns for itself). */
  coins: CoinBreakdown;
  /** Endless dungeon: the clock left when the run ended (the score's tie-break). */
  clockMs?: number;
  /** The run's tier (the host's in a shared run). */
  difficulty: Difficulty;
  /** Sima: the floor events taken this run (end screen). */
  simaEvents?: readonly SimaRecord[];
  /** A boss shrine trial (core/shrine.ts): its stops, how many fell, the fight time, captures and whether no hit was taken. */
  trial?: TrialSummary;
  /** A shared run the host cut short before it ended here (after-run.ts `CutShort`): paid as a defeat. */
  cutShort?: CutShort;
  /** Enemies this peer saw fall, per type (achievements and missions, core/run-report.ts). */
  kills?: KillsByType;
  /** The guardian's floor was cleared with no hit taken on it (set on a victory only). */
  guardianNoHit?: boolean;
  /** Played in a party of two or more. */
  coop?: boolean;
}

export interface TrialSummary {
  stops: readonly BossStop[];
  /** Bosses beaten (all of them on a victory). */
  beaten: number;
  /** Simulated fight time (pauses excluded). */
  ms: number;
  captures: number;
  noHit: boolean;
}

export interface GameOptions {
  /** The local player's species (default Mimikyu); `loadout` must be its own moves. */
  species?: SpeciesId;
  loadout: readonly (MoveId | null)[];
  /** Permanent upgrade levels of the local player (the shop's), applied at run start. */
  upgrades?: UpgradeLevels;
  /** The move tutor's Mejoras of the species (core/tutor.ts `runRanks`), applied at run start like the upgrades. */
  moveRanks?: Readonly<Partial<Record<MoveId, number>>>;
  /** Awakening steps of the species (Mimikyu's, core/evolution.ts `stageBonus`), counted everywhere like the Mejoras. */
  awakened?: number;
  /** The local player wears its line's shiny skin (cosmetic; odd/tasks/shiny-echo.md). */
  shiny?: boolean;
  /** The local player's line was picked as female (cosmetic; odd/tasks/pokemon-gender.md). */
  female?: boolean;
  lockType: LockType;
  clickToLock: boolean;
  seed?: number;
  /** The dungeon to run (the Crypt by default); a shared run uses the host's. */
  dungeon?: DungeonId;
  /** The run's tier (easy by default); a shared run uses the host's. */
  difficulty?: Difficulty;
  /** Development only: start on this floor of the run (`?floor=` on the dev server). */
  startFloor?: number;
  /** The Sima rift the run starts under (a guest that joins mid-run, core/sima-rifts.ts). */
  startRift?: RunRift;
  /** Development only: the endless clock starts at this many ms (`?clock=` on the dev server). */
  startClockMs?: number;
  /** Development only, solo: replace the first floor with the test arena and these enemies (`?spawn=` on the dev server). */
  testSpawns?: readonly SpeciesId[];
  /** Development (`?boss=<seed>`): the start floor's herald is this seed's. */
  heraldSeed?: number;
  /** A boss shrine trial (core/shrine.ts), these arenas in order instead of the dungeon's floors; no coins, no restarts. Solo or a whole online room (party-scaled; a guest follows the host's arena). */
  trial?: readonly BossStop[];
  /** Sound effects from core events and the floor music: Crypt, collapse or guardian (ducked while the Esc menu is open). */
  audio?: Pick<AudioEngine, 'handleEvents' | 'play' | 'setMusic' | 'setDucked' | 'setRumble'>;
  /** The M key. */
  onToggleMute?(): void;
  /** Esc: shows the menu overlay (with the held items listed) and returns a function that removes it. */
  openMenu?(actions: MenuActions, held: readonly HeldItem[], context: PauseContext): () => void;
  /** "Quit to main menu" in the Esc menu. */
  onQuit?(): void;
  onEnd(result: GameResult, summary: RunSummary): void;
  /**
   * Solo only: plays a guardian cinematic over the game (before the guardian
   * fight and after it falls) and returns a function that removes it, or null
   * when there is nothing to play; `onDone` runs when it ends or is skipped.
   * The run stands still meanwhile. Shared runs get the name card on the
   * canvas instead and never pause.
   */
  playCinematic?(request: { species: SpeciesId; phase: CinematicPhase }, onDone: () => void): (() => void) | null;
  /** A herald was met on this floor (the local bestiary, town/bestiary.ts). */
  onHeraldMet?(seed: number, name: string): void;
  /**
   * Solo only: a herald's intro cutscene over the game (ui/herald-intro.ts),
   * or null when nothing plays; the run stands still meanwhile. Shared runs
   * get the name card on the canvas instead and never pause.
   */
  playHeraldIntro?(def: HeraldDef, onDone: () => void): (() => void) | null;
  /**
   * A Senda chapter (docs/story-quests.md, app/story.ts): the Pokémon's inner
   * voice in the log, the memory fragments on their floors, and each boss's
   * epithet and lines. Presentation only: the simulation never sees it.
   */
  story?: StoryRun;
  /** Shared run (`?net=local`): this peer's session, role and player id. Absent solo. */
  net?: { session: NetSession; role: 'host' | 'guest'; localId: string; keepSession?: boolean };
  /** Touch settings, read live (src/adapters/touch.ts); the on-screen controls exist only while `html.touch` is set. */
  touch?: { autoAim(): boolean; haptics(): boolean };
  /** The controller: in combat it plays, otherwise it acts as keys (adapters/gamepad.ts). */
  gamepad?: Pick<Gamepads, 'take' | 'setCombat' | 'lost' | 'rumble'>;
  /**
   * The Sima as this player remembers it (app/sima-lore.ts): names, epithets
   * and silhouettes of its bosses. Presentation only; absent, every boss goes
   * by its own name.
   */
  simaMemory?: SimaMemory;
  /**
   * The Sima's cinematics (data/sima-scenes.ts): whether this device has seen
   * one, and, solo only, playing it over the game (null when nothing plays;
   * the run stands still meanwhile). A shared run logs its line instead.
   */
  simaScenes?: { seen(id: SimaSceneId): boolean; play(id: SimaSceneId, info: SimaSceneInfo, onDone: () => void): (() => void) | null };
  /** The Crypt's tutorial signs this device has seen (app/tutorial.ts); absent: no signs. */
  tutorial?: { seen(hint: TutorialHint): boolean; mark(hint: TutorialHint): void };
  /** The in-game control hint bar (src/ui/play-hints.ts): the settings switch, read live, and the pad layout the hints draw. */
  hints?: { enabled(): boolean; padStyle?(): PadStyle };
  /** The one-time tip on the first boss phase change: whether it was shown on this device, and the mark once it is (Settings `bossPhaseTipSeen`). Absent: no tip. */
  bossTip?: { seen(): boolean; mark(): void };
  /** The one-time tip on the first perilous attack (the red "!"; Settings `perilousTipSeen`, src/ui/perilous-tip.ts). Absent: no tip. */
  perilousTip?: { seen(): boolean; mark(): void };
  /** The one-time tip on the spell card clock, the first time one shows (Settings `cardTimerTipSeen`). Absent: no tip. */
  cardTip?: { seen(): boolean; mark(): void };
  /**
   * Solo only: reload-proof play (app/run-resume.ts). `from` is a stored run to continue: it comes back exactly as it was,
   * paused with the menu open. `writer` keeps the record (floor changes, every few seconds, on leaving the page) and
   * clears it when the run ends; `crashed` says whether the page threw since it opened.
   */
  resume?: { from?: RunPart; writer: ResumeWriter; crashed(): boolean };
  /** The Sima's figuraciones setting in effect (adapters/figurations.ts), read live; absent: off. Drawn only, never simulated. */
  figurations?(): FigurationMode;
  /** The consumables packed for this run (odd/tasks/items-bag.md); absent: no bag (the shrine's trials). */
  bag?: readonly (BagSlot | null)[];
  /** A unit from the bag took effect: the caller spends it from the stored stock at once (only used units are spent). */
  onConsumableUsed?(id: ConsumableId): void;
}

/** The shapes figuraciones take: the shadows of those who did not come back. The player's own joins them per run. */
const LOST_SHAPES: readonly string[] = [...new Set(SIMA_SHADOWS.map((b) => SPRITE_KEYS[b.sprite as keyof typeof SPRITE_KEYS]).filter(Boolean))];

/** What a fainted player sends in a shared run: nothing (an ally standing by gets it up: core/revive.ts). */
function idleInput(from: PlayerInput): PlayerInput {
  return { ...from, move: vec(0, 0), roll: false, slots: from.slots.map(() => false), slotMouse: from.slotMouse.map(() => false), click: false, lock: false, wheel: 0 };
}

export interface RunningGame {
  /** Applies changed lock settings mid-run (from the Esc menu). */
  setLock(settings: { lockType: LockType; clickToLock: boolean }): void;
  /** The host cut the shared run short: it ends now (paid as a defeat), or its end screen due shows now; `onEnd` runs once either way. */
  cutShort(reason: CutShort): void;
  /** Where the run stands, for the technical report (issue #6): dungeon, floor, tier, shared or not. */
  info(): { dungeon: string; floor: number; difficulty: string; coop: boolean };
  stop(): void;
}

/**
 * The play session: fixed-step simulation, interpolated rendering, juice and
 * the run (generated floors 1-3 -> stairs -> boss floor; death or the boss falling ends it),
 * with sound driven by the same events and the music following the room.
 * Esc opens the menu: game input is cut off and, per the pause policy in
 * `menu.ts`, the simulation stands still until it closes. A boss down (when
 * the run goes on), a chest or a cleared wave room offer three held items
 * (item-pick.ts): solo, input is cut off and the game pauses until one is
 * picked; a shared run keeps running and only clicks on the cards or 1/2/3 pick.
 */
/** Player id -> nickname (or the "Jugador-XYZ" fallback) for the tags over remote players. */
export function rosterNames(roster: readonly RosterEntry[]): Map<string, string> {
  return new Map(roster.map((r) => [r.id, displayName(r.name, t('nickname.default'), r.peer)]));
}

export function startGame(canvas: HTMLCanvasElement, sheets: SheetStore, options: GameOptions): RunningGame {
  const keyboard = attachInput(canvas);
  /** On-screen controls (hidden by CSS unless html.touch); Pause stands in for Esc. */
  const touch = createTouchControls({
    tapTarget: canvas,
    // Charged moves charge while held; the main attack fires on press; the other slots fire on release (drag to aim).
    castMode: (id) => {
      const slot = ['fast', 'heavy', 'boost', 'area'].indexOf(id);
      const moveId = slot >= 0 ? world.player.loadout[slot] : null;
      return slotCastMode(slot, moveId ? MOVES[moveId] : null);
    },
    buttons: [
      { id: 'pause', label: t('touch.pause'), className: 'top', onPress: () => showMenu() },
      { id: 'map', label: t('touch.map'), className: 'top', onPress: () => (showMinimap = !showMinimap) },
      { id: 'lock', label: t('touch.lock'), swipe: true },
      { id: 'roll', label: t('touch.roll') },
      { id: 'boost', label: t('touch.boost'), className: 'small' },
      { id: 'area', label: t('touch.area'), className: 'small' },
      { id: 'heavy', label: t('touch.heavy'), className: 'big' },
      { id: 'fast', label: t('touch.fast'), className: 'big' },
    ],
  });
  (canvas.parentElement ?? document.body).append(touch.element);
  /** The control hint bar (null without the option: the sim and tests). */
  const hints = options.hints ? mountPlayHints(canvas.parentElement ?? document.body, options.hints) : null;
  /**
   * The bag (odd/tasks/items-bag.md): what is left of it, the slot selected, and a use waiting for the next step (the
   * use key, the controller's RT, or a tap on the selected slot of the bag HUD; a tap on another slot selects it).
   */
  let bag: (BagSlot | null)[] = options.bag ? [...options.bag] : [];
  let bagSelected = firstFilled(bag);
  let useQueued = false;
  let retreating = false;
  const bagHud = options.bag
    ? mountBagHud(canvas.parentElement ?? document.body, (index) => {
        if (index === bagSelected) useQueued = true;
        else if (bag[index]) bagSelected = index;
      })
    : null;
  /** The location plaque (src/ui/location-plaque.ts) names each floor, stratum and boss on arrival; it replaces the canvas floor card and dungeon title. Null in the sim and tests. */
  const plaque = options.hints ? mountLocationPlaque(canvas.parentElement ?? document.body) : null;
  let plaqued: { card: FloorCard | null; intro: DungeonIntro | null } = { card: null, intro: null };
  /** The device used last, for the move slots' key glyphs (the hint bar tracks its own). */
  const device = trackLastDevice();
  let inputSuspended = false;
  /** Keyboard + mouse, touch and the controller, suspended and disposed together. */
  const input = {
    take: () => keyboard.take(),
    setSuspended(next: boolean) {
      inputSuspended = next;
      keyboard.setSuspended(next);
      touch.setSuspended(next);
      if (next) options.gamepad?.setCombat(false);
    },
    dispose() {
      keyboard.dispose();
      touch.dispose();
      options.gamepad?.setCombat(false);
    },
  };
  // Touch devices: keep the screen awake while the run lasts.
  const releaseWakeLock = isTouchUi() ? holdWakeLock() : () => {};
  // Phones: fullscreen and landscape for the run, where the browser allows it (src/ui/fullscreen.ts).
  if (isTouchUi()) void enterImmersive();
  const renderer = createRenderer(canvas, sheets);
  const fx = new FxSystem(sharedFxStore());
  const fxDirector = new FxDirector(fx);
  const net = options.net;
  /** F3 in a shared run: the net stats overlay. */
  const overlay = net ? createNetOverlay(canvas.parentElement ?? document.body, net.session, net.role, net.localId) : null;
  const runOptions = {
    ...(options.species ? { species: options.species } : {}),
    loadout: options.loadout,
    lockType: options.lockType,
    clickToLock: options.clickToLock,
    // Modo puro: no shop upgrades in the endless dungeon (core/endless.ts).
    ...(runUpgrades(dungeonById(options.dungeon), options.upgrades) ? { upgrades: options.upgrades } : {}),
    // The Mejoras count everywhere, the pure dungeon and the shrine included (odd/tasks/move-progression.md).
    ...(options.moveRanks ? { moveRanks: options.moveRanks } : {}),
    ...(options.awakened ? { awakened: options.awakened } : {}),
    ...(options.shiny ? { shiny: true } : {}),
    ...(options.female ? { female: true } : {}),
    // Co-op scaling (core/party.ts): the room's roster at the start counts for floor 1; later floors count the players present.
    ...(net ? { localId: net.localId, role: net.role, party: net.session.roster().length } : {}),
    ...(options.difficulty && options.difficulty !== DEFAULT_DIFFICULTY ? { difficulty: options.difficulty } : {}),
  };
  // The boss shrine: its first arena at its expected level, no items or upgrades (scaled for the room's party online).
  const trialStart = options.trial && options.trial.length > 0 ? startTrial(options.seed ?? 1, runOptions, options.trial) : null;
  const started = trialStart ?? startRun(options.seed ?? 1, runOptions, options.startFloor, options.dungeon, options.startRift);
  /** The shrine trial under way, and whether a hit was taken in it («Sin rasguños»). */
  let trial: TrialState | null = trialStart?.trial ?? null;
  let trialHit = false;
  // Development server only: `?trialSkip=1` starts a shrine trial with its first arena already won (screenshots of the pause and the next arena).
  if (import.meta.env.DEV && trial && new URLSearchParams(window.location.search).get('trialSkip') === '1') started.world = { ...crossFogWall(started.world), enemies: crossFogWall(started.world).enemies.map((e) => ({ ...e, alive: false, hp: 0 })) };
  let run: RunState = options.startClockMs !== undefined && started.run.clockMs !== undefined ? setClock(started.run, options.startClockMs) : started.run;
  let world: WorldState = !net && options.testSpawns?.length ? loadTestFloor(started.world, options.testSpawns) : started.world;
  fxDirector.prepare(world.player.loadout);
  if (options.heraldSeed !== undefined && !net) world = withHerald(world, options.heraldSeed, started.run.floor);
  // Development server only: the live world for headless checks (the roll direction playtest read the player's position from it).
  if (import.meta.env.DEV) (globalThis as { __mzWorld?: () => WorldState }).__mzWorld = () => world;
  // Development only: rewrites the live world (headless screenshots set a card's clock or a boss's HP: tools/mobile).
  if (import.meta.env.DEV) (globalThis as { __mzPatch?: (patch: (w: WorldState) => WorldState) => void }).__mzPatch = (patch) => (world = patch(world));
  // A guest joining a room's trial under way starts on the host's arena (its `start` floor is the arena, `trialEpoch`).
  if (trial && net?.role === 'guest' && (options.startFloor ?? 1) > 1) {
    const caught = progressSharedTrial(trial, run, world, 0, 'guest', options.startFloor ?? 1);
    trial = caught.trial;
    run = caught.run;
    world = caught.world;
  }
  /** What goes on the wire as the floor (the snapshots' epoch): the arena in a trial, else the floor. */
  const netFloor = (): number => (trial ? trialEpoch(trial) : run.floor);
  // Four-slots: the Boost and Area buttons only show when their slot holds a move.
  touch.setHidden('boost', !world.player.loadout[2]);
  touch.setHidden('area', !world.player.loadout[3]);
  // Development server only: `?bossHp=0.4` starts the floor's enemies at that share of their HP (to look at Aegislash's phase 2).
  const devBossHp = import.meta.env.DEV ? Number.parseFloat(new URLSearchParams(window.location.search).get('bossHp') ?? '') : Number.NaN;
  if (devBossHp > 0 && devBossHp <= 1) world = { ...world, enemies: world.enemies.map((e) => ({ ...e, hp: Math.max(1, Math.round(e.maxHp * devBossHp)) })) };
  // Development server only: `?card=N` starts a spell-card guardian on its card N (0-based; screenshots of each card).
  const devCard = import.meta.env.DEV ? Number.parseInt(new URLSearchParams(window.location.search).get('card') ?? '', 10) : Number.NaN;
  if (Number.isFinite(devCard)) {
    const tier = worldDifficulty(world);
    // A herald (core/herald/brain.ts) starts on its card N the same way.
    world = { ...world, enemies: world.enemies.map((e) => { if (e.herald) return atHeraldCard(world, e, devCard); const fight = e.boss ? fightOf(behaviourFor(e.species, tier)) : undefined; return fight ? atCard(e, fight, devCard) : e; }) };
  }
  // Development server only: `?cardHp=0` starts that card with only this share of its segment left (0: at its floor, so it breaks as it starts: the capture screenshot).
  const devCardHp = import.meta.env.DEV ? Number.parseFloat(new URLSearchParams(window.location.search).get('cardHp') ?? '') : Number.NaN;
  if (Number.isFinite(devCard) && devCardHp >= 0 && devCardHp <= 1) {
    world = { ...world, enemies: world.enemies.map((e) => (e.boss?.hpFloor !== undefined ? { ...e, hp: Math.max(1, Math.floor(e.boss.hpFloor + (e.hp - e.boss.hpFloor) * devCardHp)) } : e)) };
  }
  // Development server only: `?nearEvent=1` starts a Sima floor beside its event (screenshots of the shrine, the nest...).
  const devNearEvent = import.meta.env.DEV && new URLSearchParams(window.location.search).get('nearEvent') === '1';
  if (devNearEvent && world.simaEvent) world = { ...world, player: { ...world.player, pos: { x: world.simaEvent.pos.x, y: world.simaEvent.pos.y + 34 } } };
  // Development server only: `?nearAltar=1` starts beside the floor's altar of boons, if it has one.
  const devAltar = import.meta.env.DEV && new URLSearchParams(window.location.search).get('nearAltar') === '1' ? floorAltar(run, worldDifficulty(world)) : null;
  if (devAltar) world = { ...world, player: { ...world.player, pos: { x: devAltar.pos.x, y: devAltar.pos.y + 44 } } };
  // Development server only: `?onStairs=1` starts a generated floor on its stairs (screenshots of the leave prompt).
  const devStairs = import.meta.env.DEV && new URLSearchParams(window.location.search).get('onStairs') === '1' ? world.arena.stairs : undefined;
  if (devStairs) world = { ...world, player: { ...world.player, pos: { x: devStairs.x + devStairs.width / 2, y: devStairs.y + devStairs.height / 2 } } };
  // A boss room opens behind its fog wall (core/fog-wall.ts; not the shrine's arenas).
  if (!trial) world = withFogWall(run, world);
  let lockSettings = { lockType: options.lockType, clickToLock: options.clickToLock };
  /** World as the current floor was entered, for "Restart floor". */
  let floorStart = world;
  /** Pokémonedas tally of the run, and as the current floor was entered ("Restart floor" must not pay twice). */
  let tally: CoinTally = emptyTally();
  let floorStartTally = tally;
  /** Enemies fallen per type, as the floor was entered too, and whether a hit was taken on this floor (achievements and missions). */
  let kills: KillsByType = {};
  let floorStartKills = kills;
  let floorHit = false;
  /** The run's tier, and the solo "Restart floor" uses spent on this floor (limited on hard and nightmare). */
  const difficulty = worldDifficulty(world);
  let restartsUsed = 0;
  let prev = world;
  let accumulator = 0;
  let juice = initialJuice();
  let realMs = 0;
  let lastFrame = performance.now();
  let lastHurtAt = Number.NEGATIVE_INFINITY;
  const defeatedAt = new Map<string, number>();
  let moving = false;
  let lastInput: PlayerInput | null = null;
  let pixelScale = 1;
  /** World pixels the camera shows, from the window (resize). */
  let viewWidth: number = BASE_VIEW.width;
  let viewHeight: number = BASE_VIEW.height;
  /** CSS pixels per world pixel (the canvas is this much bigger on screen than the world it shows). */
  let zoom = 1;
  let hudScale = 1;
  let ended = false;
  /** `onEnd` ran (exactly once per run), and the end screen waiting to run it. */
  let finished = false;
  let finishNow: (() => void) | null = null;
  let endTimer = 0;
  let raf = 0;
  /** The guardian cinematic on screen (solo), while it plays. */
  let closeCinematic: (() => void) | null = null;
  /** Smoothed camera focus; the visible rect it gives is also the lock-on view. */
  let camera = world.player.pos;
  let view = cameraView(camera, BASE_VIEW.width, BASE_VIEW.height, world.arena);
  /**
   * What the simulation sees of the camera (lock-on only considers enemies inside it): always the 512x320 view the game was
   * balanced for, so a bigger window shows more of the floor without changing who can be locked or hit.
   */
  let lockView = view;
  let closeMenu: (() => void) | null = null;
  /** The held item pick overlay, while open. */
  let closePick: (() => void) | null = null;
  const overlayParent = canvas.parentElement ?? document.body;
  // The Crypt's contextual tutorial (app/tutorial.ts; odd/tasks/menu-redesign.md T7): one neutral sign at a time, the first time each thing happens on this device.
  const teaching = options.tutorial !== undefined && tutorialApplies({ dungeon: run.dungeon, trial: trial !== null, story: options.story !== undefined, dev: options.startFloor !== undefined || (options.testSpawns?.length ?? 0) > 0 });
  /** Tutorial signs, and the perilous tip that shows the same way (anywhere, once per device: src/ui/perilous-tip.ts). */
  const signQueue: (TutorialHint | 'perilous')[] = [];
  let sign: { hint: TutorialHint | 'perilous'; element: HTMLElement; shownAtMs: number } | null = null;
  /** The last input came from a gamepad (the sign then names its buttons). */
  let padInUse = false;
  /** The wording for the input in use (src/ui/device-wording.ts): the tutorial, the leave and shrine choices. */
  const hintDevice = (): TutorialDevice => (isTouchUi() ? 'touch' : padInUse ? 'pad' : 'keys');
  const SIGN_MS = 7000;
  function teach(moment: TutorialMoment): void {
    const tutorial = options.tutorial;
    if (!teaching || !tutorial) return;
    const pending = new Set<string>([...signQueue, ...(sign ? [sign.hint] : [])]);
    signQueue.push(...hintsFor(moment, new Set(TUTORIAL_HINTS.filter((hint) => tutorial.seen(hint) || pending.has(hint)))));
  }
  /** Solo, a sign waits for a press with the run paused (odd/tasks/menu-redesign.md S13); a shared run never stops, so there it fades by itself. */
  const signWaits = !net;
  function dismissSign(): void {
    sign?.element.remove();
    sign = null;
  }
  const onSignKey = (e: KeyboardEvent) => {
    if ((!sign && !storyBox) || !signWaits || !['Enter', 'Space', 'NumpadEnter', 'Escape'].includes(e.code)) return;
    // The press closes the story line or the sign only: the run must not read it as a roll or a pick.
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    if (storyBox) {
      // A press already in progress (the attack key held when the line appeared) must not dismiss it unread.
      if (storyGuard.accept(performance.now())) nextStoryLine();
    } else dismissSign();
  };
  if (signWaits) window.addEventListener('keydown', onSignKey, true);
  function tickSign(): void {
    if (sign && !signWaits && realMs - sign.shownAtMs >= SIGN_MS) {
      sign.element.remove();
      sign = null;
    }
    // Never over the floor 1 title.
    if (sign || signQueue.length === 0 || (intro && realMs - intro.shownAtMs < 4000)) return;
    const hint = signQueue.shift()!;
    // The perilous tip was marked seen when it was queued; a tutorial sign is marked as it shows.
    if (hint !== 'perilous') options.tutorial?.mark(hint);
    const device = hintDevice();
    const text = hint === 'perilous' ? perilousTipText(device) : signText(hint, device);
    const element = tutorialSign(`${t('tutorial.sign.label')} · ${t(`tutorial.${hint}.title`)}`, text, signWaits ? t(`tutorial.continue.${device}`) : undefined);
    if (signWaits) {
      element.classList.add('is-waiting');
      element.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dismissSign();
      });
    }
    overlayParent.append(element);
    sign = { hint, element, shownAtMs: realMs };
  }
  const audio = options.audio;
  /** Floor 1 entry title and the "♪ title" note of the last music change (presentation only). */
  let intro: DungeonIntro | null = null;
  /** The Sima's boss of this floor as this player remembers it: the name it goes by, and whether it is a silhouette (app/sima-lore.ts). */
  const shownAs = new Map<string, string>();
  const silhouettes = new Set<string>();
  /** The Sima boss of this floor as this player remembers it (app/sima-lore.ts). */
  let currentLook: ReturnType<typeof simaFoeLook> = null;
  /** The floors whose boss already offered its pick this run: "Restart floor" and a bonfire return give no second one. */
  let bossPicks = new Set<number>();
  let nowPlaying: NowPlaying | null = null;
  let playing: MusicContext | null = null;
  /** The boss spell card on screen, and the last card seen (host and guest alike read it from the boss state). */
  let spell: SpellBanner | null = null;
  /** The big notice of a boss phase change or final defeat, while it shows (every peer reads the moment from its own world). */
  let moment: BossNotice | null = null;
  /** "¡Técnica dominada!": the last card this player captured, while its notice shows. */
  let capture: CaptureNotice | null = null;
  /** The spell card clock (ui/card-clock.ts): how the last card ended while its banner shows, and the one-time tip while it shows. */
  let cardEnd: CardResultBanner | null = null;
  let cardTipAt: { shownAtMs: number } | null = null;
  let cardTipAsked = false;
  let lastCard: string | null = null;
  // Each peer of a shared run plays the music of its own floor (nothing goes over the network).
  // Behind a boss's fog there is none (core/run.ts `floorMusic`): the boss track starts after the crossing and its cinematic.
  const music = () => {
    const context = floorMusic(run, world);
    audio?.setMusic(context);
    if (context && context !== playing) nowPlaying = { title: trackNote(context), shownAtMs: realMs };
    playing = context;
  };
  /** Endless, shared run: simulated time since the host last sent its clock. */
  let clockSentMs = 0;
  /** Endless: the last time added to the run clock, shown under it for a moment. */
  let clockBonus: RunClock['bonus'] = null;
  const lowMs = dungeonOf(run).endless?.clock.lowMs ?? 0;
  /** Endless: a tick every second once the clock is low, and "+N s" when time is added. */
  const watchClock = (beforeMs: number | undefined, bonusMs = 0, reason?: string) => {
    if (bonusMs > 0) clockBonus = { ms: bonusMs, shownAtMs: realMs, ...(reason ? { reason } : {}) };
    if (beforeMs !== undefined && run.clockMs !== undefined && tickDue(beforeMs, run.clockMs, lowMs)) audio?.play('click');
  };
  /** Title card of the current floor; game input keeps working while it shows. */
  let card: FloorCard | null = null;
  /** Floor events (sima-events.ts): the shrine's or merchant's choice on screen and its pick handler. */
  let closeChoice: (() => void) | null = null;
  /** The open choice is the bonfire question after a wipe (./wipe.ts). */
  let bonfireAsked = false;
  let choicePick: ((index: number) => void) | null = null;
  /** The player walked away from (or used) the shrine or merchant: it opens again only after leaving its reach. */
  let choiceDismissed = false;
  /** The altar's window was already offered on this approach (walk away to be asked again). */
  let altarAsked = false;
  /**
   * Leaving the floor (core/gather.ts): this player confirmed on the stairs (or a cleared room's exit) and stands there,
   * was already asked (again only after walking off), the prompt is the open choice; its last input (real ms), and how
   * many teammates the party still waits for (HUD).
   */
  let ready = false;
  let leaveAsked = false;
  let leaveOpen = false;
  let lastInputAt = 0;
  let waiting = 0;
  /**
   * The mid-boss bonfire (core/bonfire.ts): this peer's run, world, coin tally and merchant spending as it was lit, the respawns used this
   * run, and a full wipe waiting for the decision (the host's, or this player's solo).
   */
  let bonfire: { run: RunState; world: WorldState; tally: CoinTally; spent: number; tonics?: number } | null = null;
  let bonfireUsed = 0;
  let wiped = false;
  /** Co-op, fainted: the teammate the camera follows (./spectate.ts), and the button that moves on to the next one (touch and mouse; Q on the keyboard; the D-pad sides on a pad). */
  let watching: string | null = null;
  const spectateButton = document.createElement('button');
  spectateButton.className = 'spectate-next';
  spectateButton.type = 'button';
  spectateButton.hidden = true;
  overlayParent.appendChild(spectateButton);
  /** The teammates this peer can watch, in roster order. */
  const watchable = (): Watchable[] => [...world.remotes].sort((a, b) => a.id.localeCompare(b.id)).map((r) => ({ id: r.id, standing: r.player.hp > 0 }));
  const watchNext = () => {
    if (watching !== null) watching = nextSpectate(watchable(), watching);
  };
  spectateButton.addEventListener('click', watchNext);
  /** Pokémonedas spent at the merchant (taken off the run's pay), and as the floor was entered ("Restart floor"). */
  let simaSpent = 0;
  let floorStartSpent = 0;
  /** This floor's merchant purchases, and whether the shrine's time and the event's item pick were already given (no double pay on "Restart floor"). */
  let merchantBerries = 0;
  let merchantSold = false;
  /**
   * Tonics bought from the merchant: on this floor, still in the bag, and as the floor was entered. They are this run's
   * only: used before the packed ones, never taken from the stored stock nor added to it, and gone again when a rewind
   * gives their price back.
   */
  let merchantTonics = 0;
  let boughtTonics = 0;
  let floorStartTonics = 0;
  const rewindTonics = (before: number) => {
    ({ bag, bought: boughtTonics } = dropBought(bag, 'dew-tonic', boughtTonics, before));
    if (!bag[bagSelected]) bagSelected = firstFilled(bag);
  };
  let shrineTimePaid = false;
  let eventRewarded = false;
  /** The event as last seen (each peer reads its changes from its own world), and the events taken this run. */
  let lastEvent: SimaEventState | undefined;
  const simaLog: SimaRecord[] = [];
  /** Fog-of-war memory of the current floor's minimap (presentation state; reset on each floor and on restart). */
  let minimap: MinimapMemory | null = null;
  let showMinimap = true;
  /** Message log at the bottom left, on the real (pause-aware) clock. */
  let log: MessageLog = emptyLog();
  /** Restoring a stored run: the floor's entry lines, voices and sounds stay quiet (nothing new happened). */
  let quiet = false;
  const say = (text: string, tone: LogTone) => {
    if (!quiet) log = pushMessage(log, text, tone, realMs);
  };
  /**
   * The Senda's spoken lines (odd/tasks/menu-redesign.md S13, owner: "que en el
   * modo un jugador paren el juego hasta que le des"): alone, each line waits in
   * a dialog box with the run paused until a press; in a shared run (never
   * paused) they go to the log as before. Either way the log keeps them.
   */
  const storyLines: { text: string; face: ReturnType<typeof lineFace> }[] = [];
  let storyBox: HTMLElement | null = null;
  /** Issue #53: a line that appears mid-fight (a boss's last words) ignores the attack clicks still coming; a deliberate press or tap after the grace goes on. */
  const storyGuard = pressGuard();
  /** The player's look, for its portrait beside its own lines (issue #47). */
  const myLook = (): PlayerLook => ({ species: world.player.species, ...(options.shiny ? { shiny: true } : {}), ...(options.female ? { female: true } : {}) });
  const tell = (text: string, tone: LogTone, face: ReturnType<typeof lineFace> = null) => {
    say(text, tone);
    if (net || quiet) return;
    storyLines.push({ text, face });
    if (!storyBox) nextStoryLine();
  };
  function nextStoryLine(): void {
    const answered = storyBox !== null;
    storyBox?.remove();
    storyBox = null;
    const next = storyLines.shift();
    if (next === undefined) return;
    const { text, face } = next;
    storyGuard.arm(performance.now(), answered ? PRESS_NEXT_GRACE_MS : PRESS_GRACE_MS);
    const device = hintDevice();
    // The speaker's Mystery Dungeon portrait (issue #47), loaded now; none, or a file that fails, leaves no frame.
    const frame = h('span', { className: 'story-box-face' });
    const img = face ? speakerFace(face.sprite, face.emotion, () => frame.remove()) : null;
    if (img) frame.append(img);
    const body = h('div', { className: 'story-box-body' }, [h('p', { className: 'story-box-text', textContent: text }), h('p', { className: 'story-box-next' }, signParts(t(`tutorial.continue.${device}`)).map((part) => (part.key ? h('kbd', { textContent: part.text }) : document.createTextNode(part.text))))]);
    storyBox = h('div', { className: 'story-box', role: 'status' }, img ? [frame, body] : [body]);
    storyBox.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (storyGuard.accept(performance.now())) nextStoryLine();
    });
    overlayParent.append(storyBox);
  }
  /** The Senda chapter of this run, its memory fragment on this floor (where it lies, which), the fragments read, the low-HP line said, the bosses whose last lines were said. */
  const story = options.story ? { run: options.story, chapter: chapterOf(storyOf(options.story.line)!, options.story.chapter) } : null;
  let memory: { pos: Vec2; index: number } | null = null;
  const memoriesRead = new Set<number>();
  let lowHpSaid = false;
  const bossesMourned = new Set<number>();
  let closeMemory: (() => void) | null = null;
  /** The Pokémon's own words in the log: «Mimikyu: …». */
  const voice = (trigger: StoryTrigger) => {
    if (!story) return;
    tell(t('story.voice').replace('{species}', t(`species.${world.player.species}`)).replace('{text}', t(storyKeys.voice(story.run.line, story.run.chapter, trigger))), 'level', lineFace(null, trigger, myLook()));
  };
  /** A Senda's floor: the voice, the fragment it hides, its boss's epithet and first words. */
  const storyFloor = () => {
    memory = null;
    if (!story) return;
    if (run.floor === 1) voice('arrive');
    if (run.floor === STORY_MID_FLOOR) voice('mid');
    const index = story.chapter.fragments.indexOf(run.floor);
    // Development server only: `?fragmentHere=1` lays it at the player's feet (screenshots of the card).
    const here = import.meta.env.DEV && new URLSearchParams(window.location.search).get('fragmentHere') === '1';
    const spot = index >= 0 && !memoriesRead.has(index) ? (here ? world.player.pos : fragmentSpot(world.arena.rooms, world.player.pos)) : null;
    if (spot) memory = { pos: spot, index };
    // A boss behind a fog wall speaks once the fog is crossed (crossedFog).
    if (!world.fogWall) storyBoss();
  };
  /** The chapter's boss of this floor: its epithet on the name card and its first words. */
  const storyBoss = () => {
    if (!story) return;
    const { line, chapter } = story.run;
    const boss = story.chapter.bosses.find((b) => b.floor === run.floor);
    const foe = world.enemies.find((e) => e.boss);
    if (!boss || !foe) return;
    intro = { name: t(`species.${foe.species}`), subtitle: t(storyKeys.bossTitle(line, chapter, boss.floor)), shownAtMs: realMs };
    for (let i = 0; i < boss.pre; i++) {
      const text = t(storyKeys.bossPre(line, chapter, boss.floor, i));
      tell(text, 'warn', lineFace(text, 'bossPre', myLook()));
    }
  };
  /** After a step: a boss of the chapter fell (its last words), the low-HP line, a fragment picked up. */
  const watchStory = (events: readonly GameEvent[]) => {
    if (!story || ended) return;
    const { line, chapter } = story.run;
    const boss = story.chapter.bosses.find((b) => b.floor === run.floor);
    if (boss && !bossesMourned.has(boss.floor) && events.some((e) => e.type === 'enemyDefeated' && prev.enemies.some((x) => x.id === e.enemyId && x.boss))) {
      bossesMourned.add(boss.floor);
      for (let i = 0; i < boss.post; i++) {
        const text = t(storyKeys.bossPost(line, chapter, boss.floor, i));
        tell(text, 'good', lineFace(text, 'bossPost', myLook()));
      }
    }
    if (!lowHpSaid && world.player.hp > 0 && world.player.hp < world.player.maxHp * STORY_LOW_HP) {
      lowHpSaid = true;
      voice('lowHp');
    }
    if (memory && !closeMemory && world.player.hp > 0 && distance(world.player.pos, memory.pos) <= FRAGMENT_REACH) {
      const { index } = memory;
      memory = null;
      memoriesRead.add(index);
      const name = t(storyKeys.fragmentName(line, chapter, index));
      say(t('story.fragment.found').replace('{name}', name), 'item');
      audio?.play('click');
      if (!net) input.setSuspended(true);
      closeMemory = openMemoryCard(overlayParent, name, t(storyKeys.fragmentText(line, chapter, index)), Boolean(net), hideMemory);
    }
  };
  function hideMemory(): void {
    if (!closeMemory) return;
    closeMemory();
    closeMemory = null;
    if (!net && !closeMenu && !closePick && !closeChoice) input.setSuspended(false);
    lastFrame = performance.now();
  }
  /** The spirit light's cache was reached on this floor (its line shows once). */
  let wispFound = false;
  /** The Sima's depth band of the current floor (data/sima.ts); null in other dungeons. */
  const simaBand = () => {
    const bands = dungeonOf(run).endless?.bands;
    return bands ? simaBandAt(bands, run.floor) : null;
  };
  function announceFloor(descended: boolean): void {
    if (!quiet) teach({ floorStart: run.floor, events: [] });
    const lore = dungeonOf(run).lore;
    const bands = dungeonOf(run).endless?.bands;
    // The floor's own lore line, when the dungeon has one (the Crypt; the Sima's by depth band).
    const floorKey = bands ? bandLoreKey(bands, run.floor) : lore.floorKeys?.[run.floor - 1];
    const floorLore = floorKey ? { lore: t(floorKey) } : {};
    const band = simaBand();
    const place = trial ? shrinePlace() : band ? simaBandPlace(band) : dungeonPlace(dungeonOf(run));
    card = { dungeon: t(trial ? place.nameKey : lore.nameKey), floor: run.floor, kind: run.kind, escape: run.escape, shownAtMs: realMs, place, ...floorLore };
    // Floor 1 opens with the dungeon's own title instead of the floor card (Touhou-style stage title).
    if (run.floor === 1) {
      intro = { name: t(lore.nameKey), subtitle: t(lore.subtitleKey), shownAtMs: realMs, place, ...floorLore };
      card = null;
    }
    // The Sima's first floor of a new depth band: the band's own title card, and the track note again (Touhou style).
    if (bands && band && bandStartsAt(bands, run.floor)) {
      intro = { name: `${t(band.stratumKey)} · ${t(band.nameKey)}`, subtitle: t(band.subtitleKey), shownAtMs: realMs, place, ...floorLore };
      card = null;
      if (playing) nowPlaying = { title: trackNote(playing), shownAtMs: realMs };
    }
    if (run.kind !== 'normal') say(t(`card.${run.kind}`), 'warn');
    // The Forest's spirit light (core/wisp.ts).
    wispFound = false;
    if (world.wisp) say(t('forest.wisp.appear'), 'info');
    // A rare spawn makes itself heard (data/dungeon.ts `SpawnEntry.rare`).
    const rare = rareArrival(dungeonOf(run), run.floor, world.enemies);
    if (rare) say(t(`floor.rare.${rare}`), 'info');
    // A Sima floor event makes itself known (not the monster house or the ambush: those are surprises).
    if (world.simaEvent && announcedOnEntry(world.simaEvent.kind)) say(t(`sima.log.${world.simaEvent.kind}.here`), 'warn');
    if (altarMark()?.used === false) say(t('altar.log.here'), 'info');
    // The Eco del Eclipse copies a player of the party (core/eclipse-echo.ts `echoMimic`): the same pick on every peer (the host's roster).
    const party = net ? net.session.roster().map((r) => ({ id: r.id, species: r.species })) : [{ id: world.localId, species: world.player.species }];
    // Behind the fog the Eco waits outside the world (core/fog-wall.ts): it already wears the copy it will cross with.
    const mimic = (world.fogWall?.enemies ?? world.enemies).some((e) => e.species === 'eclipse-echo') ? echoMimic(run.floor, party) : null;
    const { echoMimic: _old, ...plain } = world;
    world = mimic ? { ...plain, echoMimic: mimic } : plain;
    prev = { ...prev, ...(mimic ? { echoMimic: mimic } : {}) };
    if (mimic) say(echoLine(mimic, run.floor), 'warn');
    // A guardian echo of the endless dungeon: only a short name card, no cinematic.
    const plan = floorPlanOf(run);
    // A lost shadow waits behind its fog (core/run.ts `withFogWall`).
    const echo = plan.kind === 'room' && plan.role === 'echo' ? (world.enemies[0] ?? world.fogWall?.enemies[0]) : undefined;
    shownAs.clear();
    silhouettes.clear();
    const look = echo && plan.kind === 'room' && options.simaMemory ? simaFoeLook(plan.room, echo.species, options.simaMemory, GUARDIAN_ECHOES) : null;
    currentLook = look;
    if (heraldCard()) {
      // A herald met without a fog (behind one, its card waits for the crossing: crossedFog).
    } else if (echo && look) {
      // The Sima as this player remembers it (app/sima-lore.ts): a faceless guardian, someone's shadow, or its name and a line.
      const text = lookText(look, run.floor, t);
      intro = { name: text.name, subtitle: text.subtitle, shownAtMs: realMs };
      card = null;
      if (look.shown !== echo.species) shownAs.set(echo.id, look.shown);
      if (look.silhouette) silhouettes.add(echo.id);
      if (text.log) say(text.log, 'warn');
    } else if (echo) {
      // The echo's name card replaces the floor card (they would overlap).
      // The Sima's own boss has its own line under its name.
      const subtitle = echo.species === 'eclipse-echo' ? 'sima.echo.subtitle' : 'endless.echo';
      // The Eclipse Echo's title names who it copies and counts its encounters («Eco de Zorua · III»).
      const name = echo.species === 'eclipse-echo' ? echoTitle(echoName(world.echoMimic), run.floor) : t(`species.${echo.species}`);
      intro = { name, subtitle: t(subtitle).replace('{floor}', String(run.floor)), shownAtMs: realMs };
      card = null;
    }
    if (!quiet) for (const id of floorEntrySounds(run.kind, descended)) audio?.play(id);
    minimap = world.arena.tiles ? createMemory(world.arena.tiles) : null;
    storyFloor();
  }

  /**
   * A herald in the room: its own name, epithet and epigraph (core/herald);
   * remembered on this device. Solo plays its intro cutscene instead
   * (heraldMoment); a shared run shows the name card over the running game.
   * False when no herald is in the room (one behind its fog is not yet).
   */
  function heraldCard(): boolean {
    const herald = heraldHere(world);
    if (!herald) return false;
    intro = net || !options.playHeraldIntro ? { ...heraldIntro(herald.def), shownAtMs: realMs } : null;
    card = null;
    if (net || !options.playHeraldIntro) options.onHeraldMet?.(herald.def.seed, herald.def.name);
    return true;
  }

  function hideMenu(): void {
    if (!closeMenu) return;
    closeMenu();
    closeMenu = null;
    // A solo pick still open keeps game input cut off.
    input.setSuspended(closePick !== null && !net);
    audio?.setDucked(false);
  }

  function hideChoice(): void {
    if (!closeChoice) return;
    closeChoice();
    closeChoice = null;
    bonfireAsked = false;
    choicePick = null;
    choiceDismissed = true;
    leaveOpen = false;
    if (!net && !closeMenu && !closePick) input.setSuspended(false);
  }

  function showChoice(title: string, hint: string, options: readonly SimaChoiceOption[], onPick: (index: number) => void): void {
    hideChoice();
    choiceDismissed = false;
    if (!net) input.setSuspended(true);
    choicePick = (index) => {
      if (options[index] && !options[index]!.disabled) onPick(index);
    };
    closeChoice = openSimaChoice(overlayParent, title, hint, options, Boolean(net), (i) => choicePick?.(i), hideChoice);
  }

  /** Run Pokémonedas still in hand (the merchant takes them off the pay). */
  // A shrine trial pays no run coins (main.ts pays a gauntlet's first clear).
  const coinsInHand = (): number => trial ? 0 : scaleCoins(coinBreakdown(tally, null, difficulty), dungeonOf(run).endless?.coinScale ?? 1).total - simaSpent;

  /** "+30 % daño", "enemigos +20 % rápidos"...: a pact's effects as text. */
  function effectText(effect: PactEffect): string {
    const pct = (v: number) => String(Math.round((v - 1) * 100));
    const parts: string[] = [];
    if (effect.playerDamage && effect.playerDamage !== 1) parts.push(t('sima.effect.playerDamage').replace('{n}', pct(effect.playerDamage)));
    if (effect.healShare) parts.push(t('sima.effect.heal'));
    if (effect.timeMs) parts.push(t('sima.effect.time').replace('{s}', String(Math.round(effect.timeMs / 1000))));
    if (effect.enemySpeed && effect.enemySpeed !== 1) parts.push(t('sima.effect.enemySpeed').replace('{n}', pct(effect.enemySpeed)));
    if (effect.enemyDamage && effect.enemyDamage !== 1) parts.push(t('sima.effect.enemyDamage').replace('{n}', pct(effect.enemyDamage)));
    return parts.join(', ');
  }

  function openShrine(events: SimaEvents): void {
    const pact = events.shrine.pacts.find((p) => p.id === world.simaEvent?.pact);
    if (!pact) return;
    // The curse as it will bite at this difficulty (nightmare: harder).
    const curse = pactEffects(pact, worldDifficulty(world), events);
    showChoice(t('sima.shrine.title'), t(wordingKey('sima.shrine.hint', hintDevice())).replace('{floors}', String(events.shrine.floors)), [
      { name: t(`sima.pact.${pact.id}.name`), description: `${t('sima.shrine.blessing')}: ${effectText(pact.blessing)}. ${t('sima.shrine.curse')}: ${effectText({ enemySpeed: curse.enemySpeed, enemyDamage: curse.enemyDamage })}.`, look: 'rare' },
      { name: t('sima.shrine.decline'), description: t('sima.shrine.declineText'), look: 'common' },
    ], (index) => {
      if (index === 0) {
        const taken = acceptPact(world, events, worldDifficulty(world));
        world = taken.world;
        if (taken.bonusMs > 0 && run.clockMs !== undefined && !shrineTimePaid) {
          const before = run.clockMs;
          const after = addTime(before, taken.bonusMs);
          run = { ...run, clockMs: after };
          watchClock(undefined, after - before, 'shrine');
          shrineTimePaid = true;
        }
        audio?.play('levelUp');
      } else world = declinePact(world);
      hideChoice();
    });
  }

  function openMerchant(events: SimaEvents): void {
    const { merchant } = events;
    const item = merchantSold ? null : merchantItem(run.seed, run.floor, world.localId, world.player.items);
    const coins = coinsInHand();
    const price = (n: number) => t('sima.merchant.price').replace('{n}', String(n));
    showChoice(t('sima.merchant.title'), t('sima.merchant.hint').replace('{coins}', String(Math.max(0, coins))), [
      {
        name: t('sima.merchant.berry'),
        description: `${t('sima.merchant.berryText').replace('{n}', String(Math.round(merchant.berryHeal * 100)))} ${price(merchant.berryPrice)}`,
        look: 'uncommon',
        disabled: coins < merchant.berryPrice || merchantBerries >= merchant.berries,
      },
      {
        name: t('consumable.dew-tonic'),
        description: `${t(hasRoomFor(bag, 'dew-tonic') ? 'sima.merchant.tonicText' : 'sima.merchant.bagFull').replace('{n}', String(Math.round(CONSUMABLE_EFFECTS.tonicHeal * 100)))} ${price(merchant.tonicPrice)}`,
        look: 'uncommon',
        disabled: coins < merchant.tonicPrice || merchantTonics >= merchant.tonics || !hasRoomFor(bag, 'dew-tonic'),
      },
      {
        name: item ? t(`item.${item}`) : t('sima.merchant.soldOut'),
        description: item ? `${t(`item.${item}.description`)} ${price(merchant.itemPrice)}` : '',
        look: 'rare',
        disabled: !item || coins < merchant.itemPrice,
      },
      { name: t('sima.merchant.leave'), description: t('sima.merchant.leaveText'), look: 'common' },
    ], (index) => {
      if (index === 0) {
        simaSpent += merchant.berryPrice;
        merchantBerries++;
        world = { ...world, player: eatBought(world.player, merchant.berryHeal) };
        audio?.play('berry');
        say(t('sima.log.merchant.berry'), 'item');
      } else if (index === 1) {
        simaSpent += merchant.tonicPrice;
        merchantTonics++;
        boughtTonics++;
        bag = addToBag(bag, 'dew-tonic');
        if (!bag[bagSelected]) bagSelected = firstFilled(bag);
        audio?.play('item');
        say(t('sima.log.merchant.tonic'), 'item');
      } else if (index === 2 && item) {
        simaSpent += merchant.itemPrice;
        merchantSold = true;
        world = { ...world, player: addItem(world.player, item) };
        audio?.play('item');
        say(itemPickedText(world.player.species, item), 'item');
      }
      hideChoice();
    });
  }

  /** A teammate for the gather rule, as this peer sees it: standing, active (heard from on this floor, not AFK), ready on the leaving point. */
  const teammate = (r: RemotePlayer): GatherMember => {
    const status = net?.session.status(r.id, netFloor());
    return { alive: r.player.hp > 0, active: status?.active ?? false, ready: (status?.ready ?? false) && atLeavingPoint(run, world, r.player.pos) };
  };

  /** Each step: whether the party agreed to leave the floor (solo: this player confirmed); sends this player's status and counts who is missing. */
  function gather(): boolean {
    // A shrine trial has no way down, only its arena's fog to gather at (core/shrine.ts).
    const atPoint = (!trial || world.fogWall !== undefined) && atLeavingPoint(run, world, world.player.pos);
    ready = keepReady(ready, atPoint);
    if (!atPoint) leaveAsked = false;
    if (leaveOpen && !atPoint) hideChoice();
    const active = isActive(realMs - lastInputAt, document.hidden);
    net?.session.setStatus({ ready, afk: !active });
    const members: GatherMember[] = [{ alive: world.player.hp > 0, active, ready }, ...(net ? world.remotes.map(teammate) : [])];
    waiting = ready ? waitingFor(members) : 0;
    return partyAgreed(members);
  }

  /** Stepping on the stairs (or a cleared room's exit) asks "¿Bajar?" once; confirming marks this player ready (solo: it leaves). */
  function watchLeave(): void {
    if (ready || leaveAsked || (trial && !world.fogWall) || ended || closeChoice || closePick || closeMenu || closeCinematic || closeMemory) return;
    if (world.player.hp <= 0 || !atLeavingPoint(run, world, world.player.pos)) return;
    leaveAsked = true;
    const shared = net !== undefined;
    // The stairs ask to go down, a room's exit to move on, a boss room's fog to cross it.
    const kind = world.fogWall ? 'fog.' : floorPlanOf(run).kind === 'room' ? 'exit.' : '';
    // A Sima rift says what it brings, good and bad (data/sima-rifts.ts).
    const rift = world.fogWall ? undefined : riftUnder(run, world.player.pos);
    showChoice(rift ? t(`sima.rift.${rift}.name`) : t(`leave.${kind}title`), t(rift && shared ? 'leave.rift.hintShared' : shared ? `leave.${kind}hintShared` : wordingKey('leave.hint', hintDevice())), [
      { name: t(rift ? 'leave.rift.go' : `leave.${kind}go`), description: rift ? t(`sima.rift.${rift}.text`) : t(shared ? 'leave.goShared' : `leave.${kind}goText`), look: 'rare' },
      { name: t('leave.stay'), description: t(rift ? 'leave.rift.stayText' : `leave.${kind}stayText`), look: 'common' },
    ], (index) => {
      if (index === 0) {
        ready = true;
        lastInputAt = realMs;
      }
      hideChoice();
    });
    leaveOpen = true;
  }

  /** A full wipe may go back to the bonfire: one is lit behind the party (a late joiner knows only that it passed one) and the tier allows another respawn. */
  const bonfireOpen = (): boolean => {
    if (trial || respawnsLeft(difficulty, bonfireUsed) === 0) return false;
    if (bonfire) return true;
    if (net?.role !== 'guest') return false;
    // A Sima bonfire covers only its own boss floor.
    if (dungeonOf(run).endless) return bonfireFloor(run);
    for (let f = 1; f < run.floor; f++) if (bonfireFloor({ dungeon: run.dungeon, floor: f })) return true;
    return false;
  };

  /** Each step after a full wipe with a bonfire behind: solo and the host choose (asked again if dismissed); a guest waits for the host's word. */
  function onWipe(): void {
    wiped = true;
    // A stale choice (a "¿Bajar?" left open, a Sima merchant) must not hide the bonfire question: guests wait on it (#50).
    const action = wipeAction(net?.role ?? 'solo', ended, closeChoice ? (bonfireAsked ? 'bonfire' : 'other') : null);
    if (action === 'none') return;
    if (action === 'replace') hideChoice();
    const left = respawnsLeft(difficulty, bonfireUsed);
    const texts = dungeonOf(run).endless ? 'bonfire.sima' : 'bonfire';
    showChoice(t('bonfire.title'), t(net ? 'bonfire.hintShared' : wordingKey('leave.hint', hintDevice())), [
      // The Sima's bonfire is this floor's fog, and its clock keeps running (core/bonfire.ts).
      { name: t('bonfire.go'), description: left === null ? t(`${texts}.goText`) : t(`${texts}.goLeft`).replace('{n}', String(left)), look: 'rare' },
      { name: t('bonfire.give'), description: t(`${texts}.giveText`), look: 'common' },
    ], (index) => {
      hideChoice();
      if (index === 0) return respawn(bonfire!.run.floor);
      net?.session.sendRetry(run.floor, false);
      end('defeat');
    });
    bonfireAsked = true;
  }

  /** Everyone back at the bonfire: this peer's own snapshot (or, without one, the bonfire floor anew); the host tells the guests. */
  function respawn(floor: number): void {
    bonfireUsed += 1;
    const fresh = bonfire ? null : returnToFloor(run, world, floor);
    // A Sima boss floor anew is met behind its fog again, like the snapshot the others kept.
    const back = bonfire ?? (dungeonOf(run).endless ? { run: fresh!.run, world: withFogWall(fresh!.run, fresh!.world) } : fresh!);
    // The Sima's clock never goes back with it (core/bonfire.ts `bonfireReturn`); a pick still on offer stays open.
    // An offer of the bonfire's own floor stays; one from a later floor's boss comes again with that boss.
    run = { ...bonfireReturn(back.run, run), offer: run.floor === back.run.floor ? run.offer : null };
    // The floors after the bonfire come again, and pay again; its own boss does not.
    bossPicks = picksAfterReturn(bossPicks, back.run.floor);
    // Those floors' events come again too: the end screen lists each once.
    simaLog.splice(0, simaLog.length, ...simaLog.filter((r) => r.floor < back.run.floor));
    // The altar boons picked since are kept (core/bonfire.ts `carryBoons`).
    world = { ...carryBoons(back.world, world), lock: configureLock(back.world.lock, lockSettings) };
    if (bonfire) {
      tally = bonfire.tally;
      simaSpent = bonfire.spent;
      rewindTonics(bonfire.tonics ?? 0);
    }
    floorStart = world;
    floorStartTally = tally;
    floorStartSpent = simaSpent;
    floorStartTonics = boughtTonics;
    restartsUsed = 0;
    wiped = false;
    hideChoice();
    ready = false;
    leaveAsked = false;
    prev = world;
    accumulator = 0;
    juice = initialJuice();
    fxDirector.reset();
    fxDirector.prepare(world.player.loadout);
    lastHurtAt = Number.NEGATIVE_INFINITY;
    defeatedAt.clear();
    lastInput = null;
    camera = world.player.pos;
    music();
    say(t('bonfire.back'), 'good');
    if (net?.role === 'host') net.session.sendRetry(run.floor, true);
    keepRun();
  }

  /** Each step: the mid-boss just fell, so its bonfire lights and this peer's state is kept (core/bonfire.ts). */
  function watchBonfire(): void {
    if (trial || !bonfireLights(run, world, bonfire !== null)) return;
    world = { ...world, bonfireLit: true };
    bonfire = { run, world: bonfireSnapshot(world), tally, spent: simaSpent, tonics: boughtTonics };
    say(t('bonfire.lit'), 'good');
    teach({ events: [], bonfire: true });
    audio?.play('item');
  }

  /** The party went through a boss room's fog: it seals behind, and the boss shows itself (its cinematic solo). */
  function crossedFog(): void {
    hideChoice();
    ready = false;
    leaveAsked = false;
    prev = world;
    camera = world.player.pos;
    say(t('leave.fog.sealed'), 'warn');
    storyBoss();
    heraldCard();
    // The boss shows itself: the Sima's boss scenes, the guardian's cinematic (a card in a shared run), the herald's intro; then its music.
    simaMoment('crossed', () => guardianMoment('pre', () => heraldMoment(() => music())));
  }

  /** Each step: tells the log what the floor's event did, records it, hands out its item pick, and opens the shrine or merchant on reaching them. */
  function watchSimaEvent(): void {
    const events = floorEventRules(dungeonOf(run));
    if (!events) return;
    const now = world.simaEvent;
    for (const key of simaNews(lastEvent, now)) say(t(key), 'warn');
    if (now?.done && now.outcome && lastEvent && !lastEvent.done && lastEvent.kind === now.kind) {
      simaLog.push({ floor: run.floor, kind: now.kind, outcome: now.outcome });
      if (rewardsItems(now) && !eventRewarded) {
        eventRewarded = true;
        run = withRewardOffer(run, world);
        offerPick();
      }
    }
    lastEvent = now;
    if (closeChoice || closePick || closeMenu || closeCinematic || ended) return;
    const atShrine = nearSimaEvent(world, events, 'shrine');
    const atMerchant = nearSimaEvent(world, events, 'merchant');
    if (!atShrine && !atMerchant) {
      choiceDismissed = false;
      return;
    }
    if (choiceDismissed) return;
    choiceDismissed = true;
    // The shrine's pact binds the whole group: the host decides.
    if (atShrine && net?.role === 'guest') say(t('sima.shrine.hostDecides'), 'warn');
    else if (atShrine) openShrine(events);
    else openMerchant(events);
  }

  /** The floor's altar of boons for this player: none in a shrine trial or on a test arena. */
  function altarMark(): AltarMark | null {
    if (trial || options.testSpawns || !world.arena.tiles) return null;
    const altar = floorAltar(run, worldDifficulty(world));
    return altar && { pos: altar.pos, used: altarUsed(world.player, run.floor) };
  }

  /** Each step: opens the altar's window on reaching it, once per approach. Each player of a shared run picks its own; nothing travels. */
  function watchAltar(): void {
    if (closeChoice || closePick || closeMenu || closeCinematic || ended) return;
    if (!altarMark() || !nearAltar(run, world)) {
      altarAsked = false;
      return;
    }
    if (altarAsked) return;
    altarAsked = true;
    const cards = altarOffer(run, world);
    const { floor } = run;
    // It opens under a player who may be mid-fight: a press meant for an enemy must not pick a card unseen.
    pickGuard.arm(performance.now());
    showChoice(t('altar.title'), t(wordingKey('altar.hint', hintDevice())), boonOptions(cards, world.player.loadout), (index) => {
      if (!pickGuard.accept(performance.now())) return;
      const card = cards[index];
      if (card && run.floor === floor) {
        world = pickBoon(run, world, index);
        audio?.play('levelUp');
        say(t('altar.log.taken').replace('{name}', t(`species.${world.player.species}`)).replace('{boon}', t(`boon.${card.id}`)), 'item');
      }
      hideChoice();
    });
  }

  /** A boss down and the run goes on: its item pick, once (each peer its own offer, like a vault's). Shrine trials hold no items. */
  function watchBossPick(): void {
    if (trial || !bossPickDue(run, world, bossPicks)) return;
    // "¡JEFE DERROTADO!" first, then its last lines, then the reward: it is asked again each step until both are done.
    if (pickWaits(moment, realMs, storyBox !== null || storyLines.length > 0)) return;
    bossPicks.add(run.floor);
    say(t(strayHere(run) ? 'sima.stray.reward' : 'pick.boss'), 'item');
    run = withRewardOffer(run, world);
    offerPick();
  }

  const pickGuard = pressGuard();

  function hidePick(): void {
    if (!closePick) return;
    closePick();
    closePick = null;
    if (!net && !closeMenu) input.setSuspended(false);
  }

  /** Takes card `index` of the offer; "Restart floor" keeps the item, and so does a bonfire lit on this floor (its boss gives no second pick). */
  function choose(index: number): void {
    if (!closePick) return;
    const item = run.offer?.[index];
    const picked = chooseItem(run, world, index);
    if (picked.run === run) return;
    floorStart = chooseItem(run, floorStart, index).world;
    if (bonfire && bonfire.run.floor === run.floor) bonfire = { ...bonfire, world: chooseItem(run, bonfire.world, index).world };
    run = picked.run;
    world = picked.world;
    audio?.play('item');
    if (item) say(itemPickedText(world.player.species, item), 'item');
    hidePick();
  }

  /** Shows the held item offer, if any. */
  function offerPick(): void {
    hidePick();
    if (!run.offer || run.offer.length === 0 || ended) return;
    // Solo: menu clicks must not attack and held keys must not stick (the game pauses meanwhile).
    if (!net) input.setSuspended(true);
    pickGuard.arm(performance.now());
    // The boss's reward opens as it falls: a click still meant for the boss must not pick a card unseen (issue #53).
    closePick = openItemPick(overlayParent, pickCards(run.offer, world.player.items), Boolean(net), (index) => {
      if (!net && !pickGuard.accept(performance.now())) return;
      choose(index);
    });
  }

  function restartFloor(): void {
    hideMenu();
    // A shared run cannot rewind one peer; harder tiers allow fewer restarts per floor.
    if (net || trial || restartsLeft(difficulty, restartsUsed) === 0) return;
    restartsUsed += 1;
    // A boon picked on this floor is kept, so its altar stays spent.
    floorStart = carryBoons(floorStart, world);
    world = { ...floorStart, lock: configureLock(floorStart.lock, lockSettings) };
    tally = floorStartTally;
    kills = floorStartKills;
    floorHit = false;
    simaSpent = floorStartSpent;
    rewindTonics(floorStartTonics);
    merchantBerries = 0;
    merchantSold = false;
    merchantTonics = 0;
    lastEvent = world.simaEvent;
    hideChoice();
    ready = false;
    leaveAsked = false;
    prev = world;
    accumulator = 0;
    juice = initialJuice();
    fxDirector.reset();
    fxDirector.prepare(world.player.loadout);
    lastHurtAt = Number.NEGATIVE_INFINITY;
    defeatedAt.clear();
    lastInput = null;
    camera = world.player.pos;
    // Back in the antechamber of a boss floor: its silence again (core/run.ts `floorMusic`).
    music();
    announceFloor(false);
    keepRun();
  }

  // Reload-proof play (app/run-resume.ts): a solo run keeps its record, and a stored one comes back paused.
  const resume = net ? undefined : options.resume;
  /** How often the record is refreshed while playing, and how soon after a hit (so a killed tab cannot undo a blow). */
  const KEEP_EVERY_MS = 3000;
  const KEEP_AFTER_HIT_MS = 500;
  let sinceKeptMs = 0;
  let hurtSinceKept = false;
  /** The state last written, to skip a second write of the same moment (the menu opening, then the page hiding). */
  let kept: { world: WorldState; run: RunState } | null = null;
  function capturePart(): RunPart {
    return {
      run,
      world,
      floorStart,
      tally,
      floorStartTally,
      kills,
      floorStartKills,
      floorHit,
      restartsUsed,
      simaSpent,
      floorStartSpent,
      bossPicks: [...bossPicks],
      simaLog: [...simaLog],
      memoriesRead: [...memoriesRead],
      bossesMourned: [...bossesMourned],
      lowHpSaid,
      merchantBerries,
      merchantSold,
      merchantTonics,
      boughtTonics,
      floorStartTonics,
      shrineTimePaid,
      eventRewarded,
      bonfire,
      bonfireUsed,
      trial,
      trialHit,
      realMs,
      ...(minimap ? { minimap: packMinimap(minimap.seen) } : {}),
      ...(options.bag ? { bag: [...bag] } : {}),
    };
  }
  /** Writes the record now (never in a shared run or after the end). A player who is down leaves none: a reload must not undo the blow. */
  function keepRun(): void {
    if (!resume || ended) return;
    sinceKeptMs = 0;
    hurtSinceKept = false;
    if (world.player.hp <= 0) return resume.writer.suspend();
    if (kept && kept.world === world && kept.run === run) return;
    kept = { world, run };
    resume.writer.save(capturePart(), resume.crashed());
  }
  /** A stored run back, exactly as it was and paused: the menu is open, "Continuar" plays on. */
  function restoreRun(p: RunPart): void {
    quiet = true;
    run = p.run;
    world = { ...p.world, lock: configureLock(p.world.lock, lockSettings) };
    floorStart = { ...p.floorStart, lock: configureLock(p.floorStart.lock, lockSettings) };
    tally = p.tally;
    floorStartTally = p.floorStartTally;
    kills = p.kills;
    floorStartKills = p.floorStartKills;
    floorHit = p.floorHit;
    restartsUsed = p.restartsUsed;
    simaSpent = p.simaSpent;
    floorStartSpent = p.floorStartSpent;
    bossPicks = new Set(p.bossPicks);
    simaLog.splice(0, simaLog.length, ...p.simaLog);
    for (const i of p.memoriesRead) memoriesRead.add(i);
    for (const i of p.bossesMourned) bossesMourned.add(i);
    lowHpSaid = p.lowHpSaid;
    merchantBerries = p.merchantBerries;
    merchantSold = p.merchantSold;
    merchantTonics = p.merchantTonics ?? 0;
    boughtTonics = p.boughtTonics ?? 0;
    floorStartTonics = p.floorStartTonics ?? 0;
    shrineTimePaid = p.shrineTimePaid;
    eventRewarded = p.eventRewarded;
    bonfire = p.bonfire;
    bonfireUsed = p.bonfireUsed;
    trial = p.trial;
    trialHit = p.trialHit;
    realMs = p.realMs;
    lastEvent = world.simaEvent;
    fxDirector.reset();
    fxDirector.prepare(world.player.loadout);
    touch.setHidden('boost', !world.player.loadout[2]);
    touch.setHidden('area', !world.player.loadout[3]);
    prev = world;
    accumulator = 0;
    camera = world.player.pos;
    view = cameraView(camera, viewWidth, viewHeight, world.arena);
    lockView = cameraView(camera, BASE_VIEW.width, BASE_VIEW.height, world.arena);
    music();
    announceFloor(false);
    quiet = false;
    // Nothing new happened: no title cards or music notes over a floor already under way.
    intro = null;
    card = null;
    nowPlaying = null;
    const seen = minimap ? unpackMinimap(p.minimap, minimap.cols, minimap.rows) : null;
    if (minimap && seen) minimap.seen.set(seen);
    say(t('resume.restored'), 'info');
    // An item pick still on offer stays open under the menu; the menu itself is the pause.
    offerPick();
    showMenu();
  }

  // Leaving the page (another tab, another window, the browser's help) pauses a solo run (app/pause-on-leave.ts).
  const onLeavePage = () => {
    if (pausesOnLeave({ shared: Boolean(net), ended, menuOpen: closeMenu !== null })) showMenu();
  };
  const onHidden = () => {
    if (document.hidden) {
      // A hidden tab is a break for the report's performance sampler, never a slow frame.
      perfSampler()?.pause();
      onLeavePage();
      keepRun();
      if (stepsWhileHidden({ role: net?.role ?? null, ended })) startHiddenTicks();
    } else stopHiddenTicks();
  };
  window.addEventListener('blur', onLeavePage);
  // A phone turned to portrait covers the game with the rotate notice (ui/orientation-gate.ts): a solo run waits under it.
  window.addEventListener(ROTATE_EVENT, onLeavePage);
  document.addEventListener('visibilitychange', onHidden);
  // A reload or a closed tab: the record is current when the page goes (also when the tab was never hidden first).
  const onPageHide = () => keepRun();
  window.addEventListener('pagehide', onPageHide);
  const pausePalette = () => {
    const band = simaBand();
    return band ? simaPalette(band) : dungeonOf(run).palette;
  };
  function showMenu(): void {
    if (closeMenu || ended || !options.openMenu) return;
    keepRun();
    // Release everything held: menu clicks must not attack, and keys held now must not stick.
    input.setSuspended(true);
    audio?.setDucked(true);
    closeMenu = options.openMenu(
      {
        resume: hideMenu,
        restart: restartFloor,
        ...(net ? {} : { restartsLeft: trial ? 0 : restartsLeft(difficulty, restartsUsed) }),
        quit: () => {
          // Leaving on purpose abandons the run: it must not come back on the next reload.
          resume?.writer.end();
          hideMenu();
          // An online room keeps this player: a guest only leaves the run, the host brings the room back (`onQuit`).
          quitSession(net);
          options.onQuit?.();
        },
      },
      heldItems(world.player.items),
      {
        info: { species: world.player.species, dungeon: run.dungeon, floor: run.floor, difficulty, elapsedMs: realMs, coins: Math.max(0, coinsInHand()), loadout: world.player.loadout, xp: world.player.xp, passive: passiveStatus(world.player), ...(world.player.boons ? { boons: world.player.boons } : {}), coop: Boolean(net) },
        map: { model: cropPauseMap(buildPauseMap(world, minimap, view, altarMark())), palette: pausePalette() },
      },
    );
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    // The player's bindings (issue #62); the pad's synthetic keys read the defaults.
    const is = (action: BindAction) => boundTo(action, e.code, undefined, e.isTrusted);
    // A memory fragment's card: Esc puts it away (Enter is its own button).
    if (closeMemory && !closeMenu && e.code === 'Escape') {
      e.preventDefault();
      hideMemory();
      return;
    }
    // The shrine's or merchant's choice: 1 to 4 pick, Esc walks away.
    if (closeChoice && !closeMenu && (e.code === 'Escape' || pickIndexForKey(e.code, 4) !== null)) {
      e.preventDefault();
      if (e.code === 'Escape') hideChoice();
      else choicePick?.(pickIndexForKey(e.code, 4)!);
      return;
    }
    if (is('menu')) {
      e.preventDefault();
      if (closeMenu) hideMenu();
      else showMenu();
    } else if (e.code === 'F1') {
      // F1 opens the browser's help in another tab (ticket SD-LJJ7QL): never here.
      e.preventDefault();
    } else if (e.code === 'F3' && overlay) {
      // F3 would open the browser's find bar.
      e.preventDefault();
      overlay.toggle();
    } else if (closePick && !closeMenu && pickIndexForKey(e.code, run.offer?.length ?? 0) !== null) {
      choose(pickIndexForKey(e.code, run.offer?.length ?? 0)!);
    } else if (is('item') && !closeMenu && options.bag) useQueued = true;
    else if (is('itemNext') && !closeMenu && options.bag) bagSelected = nextSlot(bag, bagSelected, 1);
    else if (is('mute') && !closeMenu) options.onToggleMute?.();
    else if (is('spectate') && watching !== null && !closeMenu) watchNext();
    else if (is('map') && !closeMenu) {
      // Tab would move the page focus; here it shows or hides the minimap.
      e.preventDefault();
      showMinimap = !showMinimap;
    }
  };

  function resize(): void {
    // The canvas covers the window; the view follows its aspect (src/adapters/viewport.ts).
    const fit = fitCanvasToWindow(canvas, isTouchUi());
    pixelScale = fit.pixelScale;
    viewWidth = fit.viewWidth;
    viewHeight = fit.viewHeight;
    zoom = fit.zoom;
    // The HUD scale follows the window on desktop (small panels on big screens), the canvas on touch.
    hudScale = hudScaleFor(window.innerWidth, window.innerHeight, pixelScale, isTouchUi());
  }

  /** The guardian of this floor, if it has a cinematic. */
  const guardianHere = (): SpeciesId | null => {
    if (!isBossFloor(run)) return null;
    const boss = world.enemies.find((e) => GUARDIAN_CINEMATICS[e.species]);
    return boss ? boss.species : null;
  };

  /**
   * Before or after a guardian fight: solo plays the cinematic (the run stands
   * still and input is cut off until it ends), a shared run shows the name
   * card over the running game. `then` runs once it is over.
   */
  function guardianMoment(phase: CinematicPhase, then: () => void): void {
    const species = guardianHere();
    if (!species) return then();
    if (net || !options.playCinematic) {
      intro = { name: t(`species.${species}`), subtitle: t(`guardian.${species}.title`), shownAtMs: realMs };
      return then();
    }
    input.setSuspended(true);
    audio?.setDucked(true);
    closeCinematic = options.playCinematic({ species, phase }, () => {
      closeCinematic = null;
      audio?.setDucked(false);
      if (!closeMenu && !closePick) input.setSuspended(false);
      lastFrame = performance.now();
      then();
    });
    if (!closeCinematic) {
      audio?.setDucked(false);
      input.setSuspended(false);
      then();
    }
  }

  /**
   * The Sima's own moments (data/sima-scenes.ts), the first time this device
   * meets them: a stratum's threshold, its own shadow, the first herald (before
   * its own cutscene), somebody's shadow. Solo plays the cinematic (the run and
   * its clock stand still); a shared run logs its line. `then` runs after.
   */
  function simaMoment(phase: 'entry' | 'crossed', then: () => void): void {
    const scenes = options.simaScenes;
    const endless = dungeonOf(run).endless;
    if (!scenes || !endless || trial) return then();
    const bands = endless.bands;
    const band = simaBand();
    const look = currentLook;
    const due = simaSceneDue(phase, {
      stratum: bands && band && bandStartsAt(bands, run.floor) ? (band.scene ?? null) : null,
      herald: isHeraldFloor(endless, run.floor),
      ownShadow: world.enemies.some((e) => e.species === 'eclipse-echo'),
      stray: strayHere(run) ? (look && !look.silhouette ? 'someone-known' : 'someone') : null,
      fogged: world.fogWall !== undefined,
    });
    if (!due || scenes.seen(due)) return then();
    if (net) {
      say(t(simaCardKey(due)), 'warn');
      return then();
    }
    const foe = world.fogWall?.enemies[0] ?? world.enemies[0];
    const other = due.startsWith('someone') && foe ? { sprite: SPRITE_KEYS[SPECIES[foe.species].sprite], known: due === 'someone-known' } : undefined;
    input.setSuspended(true);
    audio?.setDucked(true);
    closeCinematic = scenes.play(due, { species: world.player.species, floor: run.floor, ...(other ? { other } : {}) }, () => {
      closeCinematic = null;
      audio?.setDucked(false);
      if (!closeMenu && !closePick) input.setSuspended(false);
      lastFrame = performance.now();
      then();
    });
    if (!closeCinematic) {
      audio?.setDucked(false);
      input.setSuspended(false);
      then();
    }
  }

  /** Before a herald fight, solo: its intro cutscene (the run stands still, input cut off until it ends). `then` runs once it is over. */
  function heraldMoment(then: () => void): void {
    const herald = heraldHere(world);
    if (!herald || net || !options.playHeraldIntro) return then();
    input.setSuspended(true);
    audio?.setDucked(true);
    closeCinematic = options.playHeraldIntro(herald.def, () => {
      closeCinematic = null;
      audio?.setDucked(false);
      if (!closeMenu && !closePick) input.setSuspended(false);
      lastFrame = performance.now();
      then();
    });
    if (!closeCinematic) {
      audio?.setDucked(false);
      input.setSuspended(false);
      then();
    }
  }

  /**
   * A won run is unmistakable (owner, 2026-11-02: "que se note mas cuando ganas
   * que ella se penso que habia perdido"): a dark band across the screen with
   * VICTORIA in gold and who fell, before the guardian's last words or the end
   * screen. Original look, CSS only (index.html `.victory-band`).
   */
  let victoryBand: HTMLElement | null = null;
  function showVictoryBand(): void {
    const fallen = guardianHere();
    victoryBand = h('div', { className: 'victory-band', role: 'status' }, [
      h('p', { className: 'victory-band-title', textContent: t('victory.band') }),
      ...(fallen ? [h('p', { className: 'victory-band-text', textContent: t('screen.victory.text').replace('{name}', t(`species.${fallen}`)) })] : []),
    ]);
    overlayParent.append(victoryBand);
  }
  /** The key the bag HUD names for using a consumable (the player's binding). */
  const bagKeyLabel = (): string | null => {
    const input = primaryOf('item');
    return input ? inputLabel(input, t, true) : null;
  };
  /** A boss arena: a guardian's floor, behind a boss fog, or a boss standing (no exit cord there). */
  const inBossArena = (): boolean => isBossFloor(run) || world.fogWall !== undefined || world.enemies.some((e) => e.alive && e.boss !== undefined);
  /** Uses the selected slot (core/consumables.ts): its events, or none when refused (the unit stays, a line says why). */
  function useFromBag(): GameEvent[] {
    const slot = bag[bagSelected];
    if (!slot || ended || closeMenu || closePick) return [];
    const outcome = useConsumable(world, slot.id, { bossArena: inBossArena(), shared: Boolean(net) });
    if (outcome.refused) {
      say(t(`bag.refused.${outcome.refused}`), 'warn');
      return [];
    }
    world = outcome.state;
    return outcome.events;
  }
  /** A consumable took effect (used by hand, or the sprout on fainting): its unit leaves the bag and the stored stock. */
  function consumableTookEffect(id: ConsumableId): void {
    bag = spendFromBag(bag, id);
    if (!bag[bagSelected]) bagSelected = nextSlot(bag, bagSelected, 1);
    // A tonic bought in the run goes first: it never was in the stored stock.
    if (id === 'dew-tonic' && boughtTonics > 0) boughtTonics--;
    else options.onConsumableUsed?.(id);
    say(t('bag.used').replace('{name}', t(`consumable.${id}`)), 'item');
    // The mist lamp lights the whole floor's map (presentation only).
    if (id === 'fog-lamp' && minimap) minimap.seen.fill(1);
    if (id === 'exit-cord') retreating = true;
  }
  /** `retreat`: left with the exit cord (a defeat that keeps every Pokémoneda earned). */
  function end(result: GameResult, cut?: CutShort, retreat = false): void {
    if (ended) return;
    ended = true;
    // A finished run never comes back: the record goes now, before the end screen, so a reload on it cannot undo a defeat.
    resume?.writer.end();
    hidePick();
    if (result === 'victory' && !cut && !trial) showVictoryBand();
    audio?.setMusic(null);
    // What the merchant took comes off the pay.
    // A shrine trial pays nothing here (main.ts pays a gauntlet's first clear).
    const coins = trial ? coinBreakdown(emptyTally(), null, difficulty) : spendCoins(scaleCoins(coinBreakdown(tally, retreat ? null : result, difficulty), dungeonOf(run).endless?.coinScale ?? 1), simaSpent);
    const trialSummary: TrialSummary | null = trial
      ? { stops: trial.stops, beaten: trial.index + (result === 'victory' ? 1 : 0), ms: tally.playedMs, captures: tally.captures ?? 0, noHit: !trialHit }
      : null;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(endTimer);
      options.onEnd(result, {
        // A Senda's later road counts as its challenge (records, missions, achievements, a retry).
        dungeon: challengeOfRoad(dungeonById(run.dungeon)).id,
        floor: run.floor,
        seed: run.seed,
        level: world.player.level,
        items: world.player.items,
        ...(world.player.boons ? { boons: world.player.boons } : {}),
        coins,
        difficulty,
        ...(run.clockMs !== undefined ? { clockMs: run.clockMs } : {}),
        ...(simaLog.length > 0 ? { simaEvents: [...simaLog] } : {}),
        ...(trialSummary ? { trial: trialSummary } : {}),
        ...(cut ? { cutShort: cut } : {}),
        kills,
        ...(result === 'victory' && !trial ? { guardianNoHit: !floorHit } : {}),
        ...(partySizeOf(world) > 1 ? { coop: true } : {}),
      });
    };
    finishNow = finish;
    if (cut) return finish();
    // Let the last hit land on screen before the result screen; a fallen guardian has its last words first.
    endTimer = window.setTimeout(() => {
      victoryBand?.remove();
      victoryBand = null;
      if (result !== 'victory' || !guardianHere()) return finish();
      guardianMoment('post', () => (net || !options.playCinematic ? window.setTimeout(finish, CARD_MS) : finish()));
    }, victoryBand ? 2400 : 700);
  }

  function enterFloor(next: { run: RunState; world: WorldState }): void {
    fxDirector.reset();
    fxDirector.prepare(next.world.player.loadout);
    // The first card of an unpicked offer goes down with the player (core/run.ts `goDown`): the bonfire of this floor keeps it too.
    const unpicked = run.offer?.[0];
    if (unpicked) {
      if (bonfire && bonfire.run.floor === run.floor) bonfire = { ...bonfire, world: chooseItem(run, bonfire.world, 0).world };
      say(itemPickedText(world.player.species, unpicked), 'item');
      hidePick();
    }
    const left = floorPlanOf(run);
    const taken = next.run.rift;
    if (taken && taken.from !== run.rift?.from) say(t(`sima.rift.${taken.id}.name`), 'item');
    tally = tallyFloor(tally, run.floor, next.run.escape?.floor === run.floor ? next.run.escape.ms : null, left.kind === 'room' && left.role === 'midboss');
    floorStartTally = tally;
    floorStartKills = kills;
    floorHit = false;
    // A Sima bonfire goes out on the way down: it covers only its own boss floor.
    if (dungeonOf(next.run).endless) bonfire = null;
    run = next.run;
    world = trial ? next.world : withFogWall(next.run, next.world);
    floorStart = world;
    restartsUsed = 0;
    hideChoice();
    ready = false;
    leaveAsked = false;
    floorStartSpent = simaSpent;
    floorStartTonics = boughtTonics;
    merchantBerries = 0;
    merchantSold = false;
    merchantTonics = 0;
    shrineTimePaid = false;
    eventRewarded = false;
    lastEvent = world.simaEvent;
    prev = world;
    camera = world.player.pos;
    defeatedAt.clear();
    music();
    announceFloor(true);
    // The guardian's floor opens with its cinematic (a herald's with its intro); a pick carried down the stairs (shared run) waits for it.
    simaMoment('entry', () => guardianMoment('pre', () => heraldMoment(offerPick)));
    keepRun();
  }

  /** The shrine trial after a step: the next arena (after a pause naming it), or its end. */
  function trialProgress(hostEpoch: number | null, agreed: boolean): { run: RunState; world: WorldState; entered: boolean; outcome: GameResult | null; bonusMs?: number; crossed?: boolean } {
    // Online, a guest follows the host's arena (`hostEpoch`) instead of loading the next one itself.
    const p = net ? progressSharedTrial(trial!, run, world, FIXED_DT_MS, net.role, hostEpoch, agreed) : progressTrial(trial!, run, world, FIXED_DT_MS, agreed);
    if (trial!.pauseMs === null && p.trial.pauseMs !== null) {
      const next = p.trial.stops[p.trial.index + 1];
      if (next) say(t('shrine.next').replace('{name}', t(`species.${next.boss}`)), 'good');
    }
    trial = p.trial;
    return p;
  }

  /** Runs the steps `frameMs` adds to the accumulator, or exactly `fixedSteps` (the hidden host's timer, which keeps its own accumulator). */
  function simulate(frameMs: number, fixedSteps?: number): void {
    let steps = fixedSteps ?? 0;
    if (fixedSteps === undefined) {
      const clock = advanceClock(accumulator, frameMs);
      accumulator = clock.accumulatorMs;
      steps = clock.steps;
    }
    for (let i = 0; i < steps; i++) {
      const keys = toPlayerInput(input.take(), view, pixelScale);
      const aimContext = {
        view,
        pixelScale,
        playerPos: world.player.pos,
        facing: world.player.facing,
        enemies: world.enemies,
        lockType: world.lock.lockType,
        locked: world.lock.targetId !== null,
        autoAim: options.touch?.autoAim() ?? true,
      };
      // The controller plays only while nothing is open: a shared run keeps going under a pick, where it acts as keys.
      options.gamepad?.setCombat(!inputSuspended && !closeMenu && !closePick && !closeChoice && !closeMemory && !(signWaits && (sign !== null || storyBox !== null)));
      const padNow = options.gamepad?.take() ?? IDLE_TOUCH;
      if (padNow.item) useQueued = true;
      if (padNow.itemCycle) bagSelected = nextSlot(bag, bagSelected, padNow.itemCycle > 0 ? 1 : -1);
      // Fainted in co-op: the D-pad sides (which switch target while standing) watch the next or previous teammate.
      if (padNow.swipe && watching !== null && !closeMenu) watching = nextSpectate(watchable(), watching, padNow.swipe > 0 ? 1 : -1);
      const padInput = touchToPlayerInput(padNow, aimContext);
      if (hadInput(padInput)) padInUse = true;
      else if (hadInput(keys)) padInUse = false;
      const raw = mergeInputs(mergeInputs(keys, touchToPlayerInput(touch.take(), aimContext)), padInput);
      const playerInput = { ...(net && world.player.hp <= 0 ? idleInput(raw) : raw), view: lockView };
      if (hadInput(raw)) lastInputAt = realMs;
      moving = length(playerInput.move) > 0;
      lastInput = playerInput;
      prev = world;
      const behindFog = world.fogWall !== undefined;
      let netEvents: GameEvent[] = [];
      if (net) {
        const synced = net.session.beforeStep(world, netFloor());
        world = synced.world;
        netEvents = synced.events;
      }
      // The bag: a packed sprout stays armed; a queued use takes effect right before the step, its events join the step's.
      if (options.bag) world = bag.some((slot) => slot?.id === 'second-sprout') ? armSprout(world) : disarmSprout(world);
      const usedEvents = useQueued ? useFromBag() : [];
      useQueued = false;
      const before = world;
      world = step(world, playerInput, FIXED_DT_MS);
      if (usedEvents.length > 0) world = { ...world, events: [...usedEvents, ...world.events] };
      const agreed = gather();
      // The endless dungeon's clock runs in simulated time (it stands still with a paused solo run); the host's is the one that counts.
      const clockBefore = run.clockMs;
      // Guests run their copy too, for a smooth display; the host's clock (`takeClock`) corrects it and decides the end.
      // Behind a boss's fog it stands still (core/run.ts `runClockStep`): the same on every peer, the world carries the fog.
      run = runClockStep(run, world, FIXED_DT_MS);
      if (net && run.clockMs !== undefined) {
        if (net.role === 'host') {
          clockSentMs += FIXED_DT_MS;
          if (clockSentMs >= CLOCK_SEND_MS || run.clockMs <= 0) {
            clockSentMs = 0;
            net.session.sendClock(run.clockMs, run.floor);
          }
        } else {
          const hostClock = net.session.takeClock();
          if (hostClock) run = setClock(run, hostClock.ms);
          if (hostClock && hostClock.ms <= 0) end('eclipse');
        }
      }
      watchClock(clockBefore);
      if (bossFell(run, before, world)) {
        audio?.play('bossDefeated');
        music();
        if (roomExits(run).some((e) => e.rift)) say(t('sima.rift.open'), 'good');
      }
      // The first perilous wind-up this device ever sees (the red "!"): its tip, ahead of any tutorial sign.
      if (options.perilousTip && !options.perilousTip.seen() && perilousInSight(world) && takePerilousTip(options.perilousTip)) signQueue.unshift('perilous');
      // A boss changes phase or falls: a large centred notice (about 3 s), a cue, and the first time a one-line tip on what a phase change means.
      const turning = bossMoment(before, world);
      if (turning) {
        const tip = turning.kind === 'phase' && takePhaseTip(options.bossTip);
        moment = bossNotice(turning, { showTip: tip, shownAtMs: realMs });
        if (turning.kind === 'phase') audio?.play('cardDeclare');
        say(`${moment.heading} ${moment.name}`, turning.kind === 'phase' ? 'warn' : 'good');
      }
      // Captured spell cards (guardians' and heralds' alike, core/cards.ts `updateCapture`) are counted from the step's events.
      // A trial's time does not run while the party waits behind its arena's fog (core/shrine.ts `trialStepMs`).
      tally = tallyStep(tally, before, world, trial ? trialStepMs(before, FIXED_DT_MS) : FIXED_DT_MS);
      kills = tallyKills(kills, before, world);
      net?.session.afterStep(world, netFloor());
      const events = netEvents.length > 0 ? [...netEvents, ...world.events] : world.events;
      const won = events.find((e) => e.type === 'cardCaptured');
      if (won && won.type === 'cardCaptured') capture = { shownAtMs: realMs, coins: CAPTURE.coins, heal: won.heal };
      // The spell card clock: a word as each card ends, a tick in its last seconds, and the first time a clock shows, the tip.
      const ended = cardResult(before, world);
      if (ended) cardEnd = cardResultBanner(ended.outcome, won !== undefined, realMs);
      if (cardEnd && realMs - cardEnd.shownAtMs >= RESULT_MS) cardEnd = null;
      const leftAfter = bossBar(world)?.cardLeftMs;
      const tick = cardTick(bossBar(before)?.cardLeftMs, leftAfter);
      if (tick) audio?.play(tick === 'last' ? 'cardTickLast' : 'cardTick');
      // The tip waits for the location plaque to go (they share the top of a phone).
      if (leftAfter !== undefined && !cardTipAsked && !plaque?.showing()) {
        cardTipAsked = true;
        if (takeCardTip(options.cardTip)) cardTipAt = { shownAtMs: realMs };
      }
      if (cardTipAt && realMs - cardTipAt.shownAtMs >= TIP_MS) cardTipAt = null;
      juice = applyEvents(juice, events, world.player.pos);
      fxDirector.handleEvents(events, world.player);
      audio?.handleEvents(events);
      const pulse = hapticPulse(events);
      if (pulse !== null && isTouchUi() && options.touch?.haptics()) vibrate(pulse);
      if (pulse !== null && padInUse) options.gamepad?.rumble(pulse);
      for (const line of eventMessages(events, (id) => shownAs.get(id) ?? world.enemies.find((e) => e.id === id)?.species ?? null, world.player.species)) say(line.text, line.tone);
      for (const event of events) {
        if (event.type === 'playerHurt' || event.type === 'disguiseBroken' || event.type === 'collapseHurt') {
          lastHurtAt = realMs;
          hurtSinceKept = true;
        }
        if (event.type === 'enemyDefeated') defeatedAt.set(event.enemyId, realMs);
        if (event.type === 'consumableUsed') consumableTookEffect(event.item);
        if (event.type === 'berryEaten' && event.berryId.includes(WISP_BERRY) && !wispFound) {
          wispFound = true;
          say(t('forest.wisp.found'), 'good');
        }
      }
      teach({ events });
      if (trial && trialHurt(events)) trialHit = true;
      if (trialHurt(events)) floorHit = true;
      // The exit cord: the run ends here, every Pokémoneda kept.
      if (retreating) {
        end('defeat', undefined, true);
        break;
      }
      const hostFloor = net?.role === 'guest' ? net.session.takeFloorChange() : null;
      const progress = trial ? trialProgress(hostFloor, agreed) : progressRun(run, world, agreed);
      // An echo's time bonus changes the run without a floor change (entering a floor goes through enterFloor below).
      if (!progress.entered) run = progress.run;
      // The host's party went through the fog (a guest crosses on the host's snapshot, net/session.ts).
      if (progress.crossed) world = progress.world;
      if (behindFog && !world.fogWall && !progress.entered) crossedFog();
      // Why the time came: a new floor, a felled echo, the crystal or a cleared wave room.
      const plan = floorPlanOf(run);
      const reason = progress.entered ? 'descend' : plan.kind === 'room' && plan.role === 'echo' ? (strayHere(run) ? 'stray' : 'echo') : world.simaEvent?.kind;
      watchClock(undefined, progress.bonusMs, reason);
      // A guest follows the host's word after a wipe: back to the bonfire, or the end.
      const retry = net?.role === 'guest' && !trial ? net.session.takeRetry() : null;
      if (retry?.go) respawn(retry.floor);
      else if (retry) end('defeat');
      else if (progress.outcome === 'defeat' && bonfireOpen()) onWipe();
      else if (progress.outcome) {
        // A host defeated with no bonfire to go back to still tells the guests, who may count one of their own (#50).
        if (net && defeatTellsGuests(net.role, progress.outcome)) net.session.sendRetry(run.floor, false);
        end(progress.outcome);
      }
      else if (progress.entered) {
        enterFloor(progress);
        if (net) net.session.sendFloor(netFloor(), run.rift);
        if (net && run.clockMs !== undefined) net.session.sendClock(run.clockMs, run.floor);
      } else if (!trial && hostFloor !== null && hostFloor > run.floor) enterFloor(followToFloor(run, world, hostFloor, net?.session.hostRift()));
      else {
        if (wiped) {
          // Someone got up before the decision (a revive): the wipe is over.
          wiped = false;
          hideChoice();
        }
        watchSimaEvent();
        watchAltar();
        watchBossPick();
        watchLeave();
        watchBonfire();
        watchStory(events);
      }
      if (juice.hitstopMs > 0 && fixedSteps === undefined) {
        // Hitstop: freeze the simulation from this step on; drop the backlog.
        accumulator = 0;
        break;
      }
    }
  }

  /**
   * Paused: no game time at all (animations, juice and the clock stand still); resuming does not catch up.
   * A shared run never pauses: the others keep playing. Except a guest whose link to the host dropped: its run
   * stands still while the session waits for the host to come back (net/session.ts PEER_GRACE_MS).
   */
  function simulationStands(): boolean {
    return (
      (net?.role === 'guest' && net.session.reconnecting()) ||
      simulationPaused(closeMenu !== null, !net) || pickPausesSimulation(closePick !== null, Boolean(net)) || closeCinematic !== null || pickPausesSimulation(closeChoice !== null, Boolean(net)) || pickPausesSimulation(closeMemory !== null, Boolean(net)) || (signWaits && (sign !== null || storyBox !== null))
    );
  }

  // The host of a shared run with its tab hidden: requestAnimationFrame stops, so a timer keeps the world (and the
  // snapshots the guests play from) going, without drawing (app/hidden-host.ts, issue #50). Browsers throttle it to
  // about one tick a second; each tick runs the fixed steps for the time since the last one, up to a cap.
  let hiddenTimer: ReturnType<typeof setInterval> | null = null;
  let hiddenLast = 0;
  let hiddenAccumulator = 0;
  function startHiddenTicks(): void {
    if (hiddenTimer !== null) return;
    hiddenLast = performance.now();
    hiddenAccumulator = 0;
    hiddenTimer = setInterval(hiddenTick, FIXED_DT_MS);
  }
  function stopHiddenTicks(): void {
    if (hiddenTimer === null) return;
    clearInterval(hiddenTimer);
    hiddenTimer = null;
    // The next animation frame starts from now: the hidden span was already stepped.
    lastFrame = performance.now();
  }
  function hiddenTick(): void {
    if (!document.hidden || !stepsWhileHidden({ role: net?.role ?? null, ended })) {
      stopHiddenTicks();
      return;
    }
    const now = performance.now();
    const elapsed = simulationStands() ? 0 : now - hiddenLast;
    hiddenLast = now;
    const clock = hiddenSteps(hiddenAccumulator, elapsed);
    hiddenAccumulator = clock.accumulatorMs;
    const ms = clock.steps * FIXED_DT_MS;
    realMs += ms;
    juice = tickJuice(juice, ms);
    log = pruneLog(log, realMs);
    if (clock.steps > 0 && !(ended && world.player.hp <= 0)) simulate(0, clock.steps);
  }

  function frame(now: number): void {
    // The hidden host's timer is stepping the world (some browsers still fire a stray frame): no double stepping.
    if (hiddenTimer !== null) {
      raf = requestAnimationFrame(frame);
      return;
    }
    const paused = simulationStands();
    const time = frameTime(lastFrame, now, paused);
    const frameMs = time.frameMs;
    lastFrame = time.lastFrameMs;
    realMs += frameMs;
    resize();
    // A shared run never stops: hitstop would silence this peer past the others' render delay and slow the host's world for everyone.
    const frozen = !net && juice.hitstopMs > 0;
    juice = tickJuice(juice, frameMs);
    log = pruneLog(log, realMs);
    tickSign();
    const perf = devPerfProbe();
    // The report's performance sampler (issue #71): local memory only; a standing (paused) world is a break, not frames.
    const sampler = perfSampler();
    if (sampler && paused) sampler.pause();
    const timed = perf !== null || (sampler !== null && !paused);
    const simAt = timed ? performance.now() : 0;
    // The controller playing went away (issue #32): the run's menu opens, as Start would (solo, the run waits; a shared run never stops, the player stands still).
    if (options.gamepad?.lost() && padInUse) showMenu();
    if (!frozen && !(ended && world.player.hp <= 0)) simulate(frameMs);
    if (resume && !ended && frameMs > 0) {
      sinceKeptMs += frameMs;
      if (world.player.hp <= 0 || sinceKeptMs >= KEEP_EVERY_MS || (hurtSinceKept && sinceKeptMs >= KEEP_AFTER_HIT_MS)) keepRun();
    }
    fx.store.tick(realMs);
    fx.update(frameMs);
    fxDirector.observe(world, realMs);
    const simMs = timed ? performance.now() - simAt : 0;
    if (perf) {
      perf.record('frame', frameMs);
      perf.record('sim', simMs);
    }

    const alpha = frozen ? 1 : accumulator / FIXED_DT_MS;
    // Co-op, fainted: the camera follows a standing teammate instead of the body.
    watching = net && world.player.hp <= 0 && !ended ? spectateTarget(watchable(), watching) : null;
    spectateButton.hidden = watching === null;
    if (watching !== null) spectateButton.textContent = isTouchUi() ? t('spectate.next') : device.current() === 'gamepad' ? t('spectate.nextKey.pad') : fillBindings(t('spectate.nextKey'));
    const watched = watching !== null ? world.remotes.find((r) => r.id === watching) : undefined;
    camera = followCamera(camera, watched ? watched.player.pos : lerpVec(prev.player.pos, world.player.pos, alpha), frameMs);
    view = cameraView(camera, viewWidth, viewHeight, world.arena);
    lockView = cameraView(camera, BASE_VIEW.width, BASE_VIEW.height, world.arena);
    if (minimap && world.arena.tiles) revealAround(minimap, world.arena.tiles, world.arena.rooms ?? [], tileOf(world.player.pos), world.fog ? fogRadiusTiles(world.fog) : undefined);
    device.poll();
    const bar = bossBar(world);
    // A boss spell card (Decidueye, Sableye, Aegislash's phase 2) shows its name once when it starts.
    const cardKey = bar ? (heraldCardName(world, bar.enemyId, bar.stance) ?? spellCardKey(bar.species, bar.stance)) : null;
    const cardNow = cardKey && world.enemies.some((e) => e.id === bar!.enemyId && e.ai.mode !== 'approach' && e.ai.mode !== 'idle') ? bar!.stance : null;
    // Not while the game stands still (an item pick, the menu, a cinematic): the declaration waits to be seen.
    if (!paused && cardNow && cardKey && cardNow !== lastCard) {
      // A card fight's declaration is a dramatic moment: the card's own name big, its Touhou name small above it (adapters/intro-card.ts).
      const herald = heraldCardName(world, bar!.enemyId, bar!.stance);
      const card = cardInfo(cardNow);
      spell = {
        ...(herald ? { name: herald, shownAtMs: realMs, declare: true as const, heraldName: herald } : card ? { name: t(`boss.stance.${cardNow}`), title: t(cardKey), shownAtMs: realMs, declare: true as const } : { name: t(cardKey), shownAtMs: realMs }),
        stance: cardNow,
        species: bar!.species,
      };
    }
    if (!paused && cardNow) lastCard = cardNow;
    // The rumble stops while paused or after the run ends.
    const rumble = closeMenu || ended ? 0 : rumbleLevel(collapseProximity(world));
    audio?.setRumble(rumble);
    const exits = roomExits(run).map((e) => ({ rect: e.rect, ...(e.rift ? { color: RIFTS[e.rift].color, label: t(`sima.rift.${e.rift}.name`) } : {}) }));
    const band = simaBand();
    // Click-to-lock hover: the enemy a click would lock (same rule as the core).
    const hovered =
      clickLockActive(world.lock) && !closeMenu && lastInput
        ? enemyUnderCursor({ playerPos: world.player.pos, cursor: lastInput.aim, view: lastInput.view, enemies: world.enemies })
        : null;
    if (isTouchUi()) {
      // The slot buttons carry the move names, cooldowns and ranks (the canvas slot windows stay off the thumbs).
      (['fast', 'heavy', 'boost', 'area'] as const).forEach((id, i) => {
        const moveId = world.player.loadout[i];
        touch.setSlot(id, moveId ? t(`move.${moveId}`) : '', slotButtonState(world.player, i));
      });
    }
    const drawAt = timed ? performance.now() : 0;
    renderer.draw({
      fx,
      prev,
      current: world,
      alpha,
      juice,
      view,
      pixelScale,
      hudScale,
      device: device.current(),
      padStyle: options.hints?.padStyle?.() ?? 'xbox',
      floor: run.floor,
      exits,
      exitOpen: exits.length > 0 && roomCleared(world),
      rift: run.rift?.id ?? null,
      timeMs: realMs,
      sinceHurtMs: realMs - lastHurtAt,
      defeatedAt,
      moving,
      hoverId: hovered && hovered.id !== world.lock.targetId ? hovered.id : null,
      card: plaque ? null : card,
      rumble,
      minimap: showMinimap ? minimap : null,
      log,
      coins: Math.max(0, coinsInHand()),
      // The Sima's look follows its depth band (palette, decoration, backdrop, abyss).
      palette: band ? simaPalette(band) : dungeonOf(run).palette,
      decor: band ? (band.decor ?? null) : (dungeonOf(run).decor ?? null),
      sima: band ? { floor: run.floor, abyss: band.abyss === true } : null,
      intro: plaque ? null : intro,
      nowPlaying,
      spell,
      moment,
      capture,
      cardResult: cardEnd,
      cardTip: cardTipAt,
      clock: run.clockMs !== undefined ? { ms: run.clockMs, lowMs, bonus: clockBonus } : null,
      touchUi: isTouchUi(),
      touchAim: isTouchUi() ? touch.aimPreview() : null,
      ...(net ? { names: rosterNames(net.session.roster()) } : {}),
      waiting: wiped && net?.role === 'guest' ? t('bonfire.waitHost') : waiting > 0 ? t('leave.waiting').replace('{n}', String(waiting)) : null,
      bonfire: bonfire && bonfire.run.floor === run.floor ? bonfireSpot(run, world) : null,
      memory: memory ? memory.pos : null,
      altar: altarMark(),
      shownAs,
      silhouettes,
      // Under low lucidity, shapes that are not there (presentation only: the world never sees them).
      figurations:
        run.clockMs !== undefined && options.figurations
          ? figurationsAt({ mode: options.figurations(), clockMs: run.clockMs, timeMs: realMs, view, player: world.player.pos, sprites: [...LOST_SHAPES, SPRITE_KEYS[SPECIES[world.player.species].sprite]], salt: run.floor })
          : [],
      spectating: watched && net ? t('spectate.watching').replace('{name}', rosterNames(net.session.roster()).get(watched.id) ?? t(`species.${watched.player.species}`)) : null,
      // Whether a teammate can still bring this fainted player back on this floor, or only the next floor will (#50).
      spectateHint: watched && net ? t(faintedHintKey(reviveAvailable(world))) : null,
    });
    if (timed) {
      const renderMs = performance.now() - drawAt;
      if (perf) {
        perf.record('render', renderMs);
        perf.record('bullets', world.projectiles.length);
        perf.record('enemies', world.enemies.length);
      }
      if (sampler && !paused) {
        const samplerAt = perf ? performance.now() : 0;
        // Active enemies and those inside the camera's view, in one pass over the enemies already in memory.
        let active = 0;
        let visible = 0;
        for (const enemy of world.enemies) {
          if (!enemy.alive) continue;
          active++;
          if (enemy.pos.x >= view.x && enemy.pos.x <= view.x + view.width && enemy.pos.y >= view.y && enemy.pos.y <= view.y + view.height) visible++;
        }
        sampler.frame(now, simMs, renderMs, active, visible, world.projectiles.length);
        // The sampler's own cost per frame, for the before/after benchmark (tools/mobile/bench.mjs).
        perf?.record('sampler', performance.now() - samplerAt);
      }
    }
    overlay?.update(realMs);
    if (plaque && (card !== plaqued.card || intro !== plaqued.intro)) {
      // A new place title wins over the floor card of the same moment; a boss's name card (no place) is the blood plaque.
      const titled = intro !== null && intro !== plaqued.intro ? intro : null;
      const floorCard = card !== null && card !== plaqued.card ? card : null;
      plaqued = { card, intro };
      if (titled) plaque.show(titled.place ? introPlaque(titled, run.floor, difficulty) : bossPlaque(titled, run.floor, trial !== null));
      else if (floorCard) plaque.show(cardPlaque(floorCard, difficulty));
    }
    if (hints) {
      // The bar sits in the free stretch of the bottom edge (src/ui/play-hints-model.ts `hintBand`), in CSS px.
      const css = (zoom / pixelScale) * hudScale;
      const space = { width: canvas.width / hudScale, height: canvas.height / hudScale, scale: hudScale };
      // A boss fight lifts it over the boss bar (src/ui/hud-layout.ts `liftHintBand`): they would share the bottom edge.
      const slots = slotCount(world.player.loadout);
      const fight = fightKind(world);
      const band = liftHintBand(hintBand(space, slots), fight === 'boss' && !isTouchUi() ? bossStackRect(space, slots, false) : null, space);
      hints.update(
        {
          place: 'run',
          minimap: minimap !== null && world.arena.tiles !== undefined,
          spectating: watching !== null,
          fight,
          suppressed: closeMenu !== null || closePick !== null || closeChoice !== null || closeMemory !== null || closeCinematic !== null || ended,
          band: { left: band.left * css, right: (space.width - band.right) * css, bottom: band.bottom * css },
        },
        realMs,
      );
    }
    // The bag's slots, the selection and the key that uses it (the controller's RT; none on touch: a tap uses it).
    bagHud?.update(bag, bagSelected, isTouchUi() ? null : padInUse ? padActionName('item') : bagKeyLabel(), (id) => t(`consumable.${id}`));
    raf = requestAnimationFrame(frame);
  }

  resize();
  if (resume?.from) restoreRun(resume.from);
  else {
    music();
    lastEvent = world.simaEvent;
    announceFloor(false);
    // Development start below floor 1 (`?floor=`): the guardian's cinematic on its floor.
    simaMoment('entry', () => guardianMoment('pre', () => heraldMoment(offerPick)));
    // The record exists from the first moment (it replaces the town's), not only after the first few seconds.
    keepRun();
  }
  window.addEventListener('keydown', onKeyDown);
  // The report's performance window starts with this run (the town's or an earlier run's frames are forgotten).
  perfSampler()?.begin('run');
  raf = requestAnimationFrame(frame);
  // A shared run that starts in a hidden tab (the host clicked away during the countdown).
  if (document.hidden && stepsWhileHidden({ role: net?.role ?? null, ended })) startHiddenTicks();
  return {
    setLock(settings) {
      lockSettings = settings;
      world = { ...world, lock: configureLock(world.lock, settings) };
    },
    info: () => ({ dungeon: trial ? `trial:${trial.stops[trial.index]?.dungeon ?? '?'}` : dungeonById(options.dungeon).id, floor: run.floor, difficulty, coop: Boolean(net) }),
    cutShort(reason) {
      const action = cutShortAction({ ended, finished });
      if (action === 'end') end('defeat', reason);
      else if (action === 'finish') finishNow?.();
    },
    stop() {
      closeMenu?.();
      closeMenu = null;
      closePick?.();
      closePick = null;
      closeChoice?.();
      closeChoice = null;
      closeCinematic?.();
      closeCinematic = null;
      closeMemory?.();
      closeMemory = null;
      audio?.setDucked(false);
      audio?.setRumble(0);
      cancelAnimationFrame(raf);
      stopHiddenTicks();
      input.dispose();
      releaseWakeLock();
      // A room's session outlives its run: the room goes back to the town together.
      if (!net?.keepSession) net?.session.leave();
      overlay?.dispose();
      hints?.dispose();
      plaque?.dispose();
      bagHud?.dispose();
      device.dispose();
      spectateButton.remove();
      sign?.element.remove();
      victoryBand?.remove();
      // The run is over for this page (quit, end screen, another screen): no record of it stays.
      resume?.writer.end();
      window.removeEventListener('blur', onLeavePage);
      window.removeEventListener(ROTATE_EVENT, onLeavePage);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('keydown', onSignKey, true);
      storyBox?.remove();
      window.removeEventListener('keydown', onKeyDown);
    },
  };
}
