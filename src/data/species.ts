import type { MoveId } from './moves';
import type { SPRITE_KEYS } from './sprites';
import type { PokemonType } from './types';
import { STORY_BOSSES, type StoryBossId } from './story/bosses';
import type { StarterId } from './learnsets';
import { TUTOR_OFFER, tutorOffer } from './tutor';

export type SpeciesId =
  | 'mimikyu'
  | 'zorua'
  | 'litwick'
  | 'cubone'
  | 'poochyena'
  | 'gastly'
  | 'aegislash'
  | 'phantump'
  | 'pumpkaboo-small'
  | 'pumpkaboo-super'
  | 'foongus'
  | 'spinarak'
  | 'hoothoot'
  | 'trevenant'
  | 'decidueye'
  | 'zubat'
  | 'tentacool'
  | 'chinchou'
  | 'corphish'
  | 'clauncher'
  | 'wooper'
  | 'grimer'
  | 'koffing'
  | 'ekans'
  | 'croagunk'
  | 'stunky'
  | 'houndour'
  | 'slugma'
  | 'litleo'
  | 'duskull'
  | 'golett'
  | 'pawniard'
  | 'sableye'
  | 'impidimp'
  | 'shroomish'
  | 'drifloon'
  | 'krabby'
  | 'shellos'
  | 'remoraid'
  | 'lanturn'
  | 'dhelmise'
  | 'venipede'
  | 'salandit'
  | 'skrelp'
  | 'salazzle'
  | 'nihilego'
  // The Crypt's second wave (data/crypt-enemies.ts).
  | 'honedge'
  | 'bronzor'
  | 'yamask'
  | 'murkrow'
  | 'klefki'
  // Frozen Ossuary (data/ossuary-enemies.ts), its line's evolutions included.
  | 'snorunt'
  | 'sneasel'
  | 'cryogonal'
  | 'spiritomb'
  | 'glalie'
  | 'weavile'
  // Its two bosses (data/ossuary-cards.ts): the shopkeeper's lost sister and the keeper of the sleepers.
  | 'ossuary-mightyena'
  | 'ossuary-froslass'
  // Evolved forms of the regulars (data/enemies.ts EVOLVED_ENEMIES).
  | 'mightyena'
  | 'haunter'
  | 'gengar'
  | 'dusclops'
  | 'bisharp'
  | 'breloom'
  | 'drifblim'
  | 'morgrem'
  | 'noctowl'
  | 'ariados'
  | 'golbat'
  | 'kingler'
  | 'octillery'
  | 'crawdaunt'
  | 'arbok'
  | 'skuntank'
  | 'weezing'
  | 'muk'
  | 'toxicroak'
  | 'houndoom'
  // The Sima del Eclipse's own (data/sima.ts): a monster nest and the hunter floor's pursuer.
  | 'eclipse-nest'
  | 'eclipse-hunter'
  // The tutorial dungeon's boss (the way to the town): the player's own shadow, an original creature drawn in code.
  | 'shadow-self'
  // Its own boss, a corrupted shadow of Mimikyu (the busted form's full sheet set, tinted in the eclipse's colours).
  | 'eclipse-echo'
  // The Sendas' shadows and last bosses (docs/story-quests.md, data/story/<line>.ts): a wound is a line's own Pokémon, its wound made flesh (huge, in the eclipse's corruption).
  | StoryBossId
  // The Heralds of the Eclipse (data/herald.ts): one technical species; each herald's look, types and patterns are generated.
  | 'sima-herald'
  // The gacha's evolution lines (data/player-evolutions.ts): playable once owned.
  | 'abra'
  | 'kadabra'
  | 'alakazam'
  | 'piplup'
  | 'prinplup'
  | 'empoleon'
  | 'shinx'
  | 'luxio'
  | 'luxray'
  | 'axew'
  | 'fraxure'
  | 'haxorus'
  | 'dreepy'
  | 'drakloak'
  | 'dragapult'
  | 'rowlet'
  | 'dartrix'
  | 'decidueye-partner'
  | 'torchic'
  | 'combusken'
  | 'blaziken'
  // The starters' evolved forms (data/player-evolutions.ts): playable once evolved.
  | 'zoroark'
  | 'lampent'
  | 'chandelure'
  | 'marowak';
export type PassiveId = 'disguise' | 'illusion' | 'flash-fire' | 'battle-armor';

export interface SpeciesDef {
  id: SpeciesId;
  types: readonly PokemonType[];
  maxHp: number;
  /** Body radius for hurtboxes and collisions, in world pixels. */
  radius: number;
  sprite: keyof typeof SPRITE_KEYS;
  /** Sheet drawn once the passive is spent for the room (Mimikyu's Busted form). */
  spentSprite?: keyof typeof SPRITE_KEYS;
  /** Playable species: walking speed relative to `TUNING.player.moveSpeed` (default 1). */
  speedScale?: number;
  /**
   * Moves the species can equip; empty for enemy-only species in M0. A
   * starter's are its original kit (the first seven, known from the start)
   * and then the move tutor's (data/tutor.ts), learned by buying them.
   */
  movepool: readonly MoveId[];
  /** Default loadout, aligned with the slot layout (fast, heavy, boost, area; null = empty slot). */
  defaultLoadout: readonly (MoveId | null)[];
  passive?: PassiveId;
}

/** The first forms' kits (fast, heavy, boost, area): only moves inside the original kits' budget. */
const ABRA: readonly MoveId[] = ['swift', 'psychic', 'calm-mind', 'dazzling-gleam'];
const PIPLUP: readonly MoveId[] = ['water-gun', 'bubble-beam', 'swords-dance', 'surf'];
const SHINX: readonly MoveId[] = ['spark', 'thunderbolt', 'agility', 'snarl'];
const AXEW: readonly MoveId[] = ['dragon-claw', 'dragon-pulse', 'swords-dance', 'earthquake'];
const DREEPY: readonly MoveId[] = ['dragon-breath', 'shadow-ball', 'double-team', 'surf'];
const TORCHIC: readonly MoveId[] = ['low-kick', 'temper-flare', 'focus-energy', 'heat-wave'];
const ROWLET: readonly MoveId[] = ['leafage', 'razor-leaf', 'swords-dance', 'air-cutter'];

/**
 * A form of a gacha line: its sprite has its own name; its movepool is its
 * kit (the first form's four moves and its stage moves, known from the
 * start) then the line's tutor offer (odd/tasks/roster-parity.md); its
 * default loadout is the first form's kit. It is drawn with the sheet of its
 * own name, unless `sprite` names another (an id that is not a species).
 */
function lineForm(id: SpeciesId, types: readonly PokemonType[], maxHp: number, speedScale: number, kit: readonly MoveId[], line: keyof typeof TUTOR_OFFER, sprite = id as keyof typeof SPRITE_KEYS): SpeciesDef {
  return { id, types, maxHp, radius: 10, sprite, speedScale, movepool: [...kit, ...TUTOR_OFFER[line]], defaultLoadout: kit.slice(0, 4) };
}

/**
 * HP values and speed scales are provisional. The playable starters share
 * one damage and safety budget with distinct shapes: Zorua is fast and
 * fragile, Litwick slow and fragile but ranged, Cubone slow and sturdy.
 * Enemy behaviour lives in its own data/state machines.
 */
/** The starters' own definitions (their evolved forms build on them: `starterForm`). */
const SPECIES_BASE: Record<StarterId, SpeciesDef> = {
  mimikyu: {
    id: 'mimikyu',
    types: ['ghost', 'fairy'],
    maxHp: 100,
    radius: 10,
    sprite: 'mimikyu',
    spentSprite: 'mimikyuBusted',
    movepool: ['shadow-claw', 'shadow-sneak', 'play-rough', 'shadow-ball', 'swords-dance', 'dazzling-gleam', 'shadow-force', ...TUTOR_OFFER.mimikyu],
    defaultLoadout: ['shadow-claw', 'play-rough', 'swords-dance', 'dazzling-gleam'],
    passive: 'disguise',
  },
  zorua: {
    id: 'zorua',
    types: ['dark'],
    maxHp: 90,
    radius: 10,
    sprite: 'zorua',
    speedScale: 1.12,
    movepool: ['fury-swipes', 'feint-attack', 'night-daze', 'foul-play', 'nasty-plot', 'dark-pulse', 'snarl', ...TUTOR_OFFER.zorua],
    defaultLoadout: ['feint-attack', 'night-daze', 'nasty-plot', 'dark-pulse'],
    passive: 'illusion',
  },
  litwick: {
    id: 'litwick',
    types: ['ghost', 'fire'],
    maxHp: 95,
    radius: 10,
    sprite: 'litwick',
    speedScale: 0.95,
    movepool: ['ember', 'astonish', 'hex', 'inferno', 'will-o-wisp', 'flamethrower', 'heat-wave', ...TUTOR_OFFER.litwick],
    defaultLoadout: ['ember', 'hex', 'will-o-wisp', 'flamethrower'],
    passive: 'flash-fire',
  },
  cubone: {
    id: 'cubone',
    types: ['ground'],
    maxHp: 115,
    radius: 10,
    sprite: 'cubone',
    speedScale: 0.92,
    movepool: ['bone-club', 'bone-rush', 'bonemerang', 'stomping-tantrum', 'bulk-up', 'earthquake', 'bulldoze', ...TUTOR_OFFER.cubone],
    defaultLoadout: ['bone-club', 'bonemerang', 'bulk-up', 'earthquake'],
    passive: 'battle-armor',
  },
};

export const SPECIES: Record<SpeciesId, SpeciesDef> = {
  ...SPECIES_BASE,
  poochyena: {
    id: 'poochyena',
    types: ['dark'],
    maxHp: 70,
    radius: 11,
    sprite: 'poochyena',
    movepool: [],
    defaultLoadout: [],
  },
  gastly: {
    id: 'gastly',
    types: ['poison', 'ghost'],
    maxHp: 55,
    radius: 12,
    sprite: 'gastly',
    movepool: [],
    defaultLoadout: [],
  },
  aegislash: {
    id: 'aegislash',
    types: ['steel', 'ghost'],
    maxHp: 600,
    radius: 16,
    sprite: 'aegislashShield',
    movepool: [],
    defaultLoadout: [],
  },
  // Misty Forest (docs/species-candidates.md §2); HP provisional.
  phantump: { id: 'phantump', types: ['ghost', 'grass'], maxHp: 60, radius: 11, sprite: 'phantump', movepool: [], defaultLoadout: [] },
  'pumpkaboo-small': { id: 'pumpkaboo-small', types: ['ghost', 'grass'], maxHp: 30, radius: 9, sprite: 'pumpkabooSmall', movepool: [], defaultLoadout: [] },
  'pumpkaboo-super': { id: 'pumpkaboo-super', types: ['ghost', 'grass'], maxHp: 170, radius: 15, sprite: 'pumpkabooSuper', movepool: [], defaultLoadout: [] },
  foongus: { id: 'foongus', types: ['grass', 'poison'], maxHp: 65, radius: 11, sprite: 'foongus', movepool: [], defaultLoadout: [] },
  spinarak: { id: 'spinarak', types: ['bug', 'poison'], maxHp: 50, radius: 10, sprite: 'spinarak', movepool: [], defaultLoadout: [] },
  hoothoot: { id: 'hoothoot', types: ['normal', 'flying'], maxHp: 55, radius: 11, sprite: 'hoothoot', movepool: [], defaultLoadout: [] },
  trevenant: { id: 'trevenant', types: ['ghost', 'grass'], maxHp: 520, radius: 18, sprite: 'trevenant', movepool: [], defaultLoadout: [] },
  decidueye: { id: 'decidueye', types: ['grass', 'ghost'], maxHp: 780, radius: 15, sprite: 'decidueye', movepool: [], defaultLoadout: [] },
  // Experimental roster (EXPERIMENTAL_ENEMIES in enemies.ts): Flooded Caves, Toxic Swamp and Fire species; HP provisional.
  zubat: { id: 'zubat', types: ['poison', 'flying'], maxHp: 34, radius: 9, sprite: 'zubat', movepool: [], defaultLoadout: [] },
  tentacool: { id: 'tentacool', types: ['water', 'poison'], maxHp: 70, radius: 11, sprite: 'tentacool', movepool: [], defaultLoadout: [] },
  chinchou: { id: 'chinchou', types: ['water', 'electric'], maxHp: 60, radius: 11, sprite: 'chinchou', movepool: [], defaultLoadout: [] },
  corphish: { id: 'corphish', types: ['water'], maxHp: 80, radius: 11, sprite: 'corphish', movepool: [], defaultLoadout: [] },
  clauncher: { id: 'clauncher', types: ['water'], maxHp: 65, radius: 11, sprite: 'clauncher', movepool: [], defaultLoadout: [] },
  wooper: { id: 'wooper', types: ['water', 'ground'], maxHp: 110, radius: 12, sprite: 'wooper', movepool: [], defaultLoadout: [] },
  grimer: { id: 'grimer', types: ['poison'], maxHp: 120, radius: 12, sprite: 'grimer', movepool: [], defaultLoadout: [] },
  koffing: { id: 'koffing', types: ['poison'], maxHp: 70, radius: 12, sprite: 'koffing', movepool: [], defaultLoadout: [] },
  ekans: { id: 'ekans', types: ['poison'], maxHp: 65, radius: 11, sprite: 'ekans', movepool: [], defaultLoadout: [] },
  croagunk: { id: 'croagunk', types: ['poison', 'fighting'], maxHp: 90, radius: 11, sprite: 'croagunk', movepool: [], defaultLoadout: [] },
  stunky: { id: 'stunky', types: ['poison', 'dark'], maxHp: 45, radius: 10, sprite: 'stunky', movepool: [], defaultLoadout: [] },
  houndour: { id: 'houndour', types: ['dark', 'fire'], maxHp: 70, radius: 11, sprite: 'houndour', movepool: [], defaultLoadout: [] },
  slugma: { id: 'slugma', types: ['fire'], maxHp: 85, radius: 11, sprite: 'slugma', movepool: [], defaultLoadout: [] },
  litleo: { id: 'litleo', types: ['fire', 'normal'], maxHp: 60, radius: 10, sprite: 'litleo', movepool: [], defaultLoadout: [] },
  // Crypt of the Sword King remaster; HP provisional.
  duskull: { id: 'duskull', types: ['ghost'], maxHp: 70, radius: 11, sprite: 'duskull', movepool: [], defaultLoadout: [] },
  golett: { id: 'golett', types: ['ground', 'ghost'], maxHp: 160, radius: 14, sprite: 'golett', movepool: [], defaultLoadout: [] },
  pawniard: { id: 'pawniard', types: ['dark', 'steel'], maxHp: 34, radius: 9, sprite: 'pawniard', movepool: [], defaultLoadout: [] },
  sableye: { id: 'sableye', types: ['dark', 'ghost'], maxHp: 460, radius: 13, sprite: 'sableye', movepool: [], defaultLoadout: [] },
  // Misty Forest remaster; HP provisional.
  impidimp: { id: 'impidimp', types: ['dark', 'fairy'], maxHp: 50, radius: 10, sprite: 'impidimp', movepool: [], defaultLoadout: [] },
  shroomish: { id: 'shroomish', types: ['grass'], maxHp: 60, radius: 10, sprite: 'shroomish', movepool: [], defaultLoadout: [] },
  drifloon: { id: 'drifloon', types: ['ghost', 'flying'], maxHp: 55, radius: 11, sprite: 'drifloon', movepool: [], defaultLoadout: [] },
  // Flooded Caves; HP provisional.
  krabby: { id: 'krabby', types: ['water'], maxHp: 55, radius: 10, sprite: 'krabby', movepool: [], defaultLoadout: [] },
  shellos: { id: 'shellos', types: ['water'], maxHp: 95, radius: 12, sprite: 'shellos', movepool: [], defaultLoadout: [] },
  remoraid: { id: 'remoraid', types: ['water'], maxHp: 50, radius: 10, sprite: 'remoraid', movepool: [], defaultLoadout: [] },
  lanturn: { id: 'lanturn', types: ['water', 'electric'], maxHp: 560, radius: 15, sprite: 'lanturn', movepool: [], defaultLoadout: [] },
  dhelmise: { id: 'dhelmise', types: ['ghost', 'grass'], maxHp: 900, radius: 18, sprite: 'dhelmise', movepool: [], defaultLoadout: [] },
  // Toxic Swamp (docs/species-candidates.md §2, Dungeon 4); HP provisional.
  venipede: { id: 'venipede', types: ['bug', 'poison'], maxHp: 32, radius: 9, sprite: 'venipede', movepool: [], defaultLoadout: [] },
  salandit: { id: 'salandit', types: ['poison', 'fire'], maxHp: 55, radius: 10, sprite: 'salandit', movepool: [], defaultLoadout: [] },
  skrelp: { id: 'skrelp', types: ['poison', 'water'], maxHp: 60, radius: 10, sprite: 'skrelp', movepool: [], defaultLoadout: [] },
  salazzle: { id: 'salazzle', types: ['poison', 'fire'], maxHp: 520, radius: 14, sprite: 'salazzle', movepool: [], defaultLoadout: [] },
  nihilego: { id: 'nihilego', types: ['rock', 'poison'], maxHp: 980, radius: 17, sprite: 'nihilego', movepool: [], defaultLoadout: [] },
  // The Crypt's second wave (docs/research/enemy-variety.md §4.2); HP provisional.
  honedge: { id: 'honedge', types: ['steel', 'ghost'], maxHp: 46, radius: 10, sprite: 'honedge', movepool: [], defaultLoadout: [] },
  bronzor: { id: 'bronzor', types: ['steel', 'psychic'], maxHp: 90, radius: 12, sprite: 'bronzor', movepool: [], defaultLoadout: [] },
  yamask: { id: 'yamask', types: ['ghost'], maxHp: 54, radius: 10, sprite: 'yamask', movepool: [], defaultLoadout: [] },
  murkrow: { id: 'murkrow', types: ['dark', 'flying'], maxHp: 42, radius: 10, sprite: 'murkrow', movepool: [], defaultLoadout: [] },
  klefki: { id: 'klefki', types: ['steel', 'fairy'], maxHp: 50, radius: 9, sprite: 'klefki', movepool: [], defaultLoadout: [] },
  // Frozen Ossuary (data/ossuary-enemies.ts); HP provisional.
  snorunt: { id: 'snorunt', types: ['ice'], maxHp: 44, radius: 9, sprite: 'snorunt', movepool: [], defaultLoadout: [] },
  sneasel: { id: 'sneasel', types: ['dark', 'ice'], maxHp: 60, radius: 10, sprite: 'sneasel', movepool: [], defaultLoadout: [] },
  cryogonal: { id: 'cryogonal', types: ['ice'], maxHp: 80, radius: 12, sprite: 'cryogonal', movepool: [], defaultLoadout: [] },
  spiritomb: { id: 'spiritomb', types: ['ghost', 'dark'], maxHp: 105, radius: 12, sprite: 'spiritomb', movepool: [], defaultLoadout: [] },
  glalie: { id: 'glalie', types: ['ice'], maxHp: 130, radius: 14, sprite: 'glalie', movepool: [], defaultLoadout: [] },
  weavile: { id: 'weavile', types: ['dark', 'ice'], maxHp: 100, radius: 11, sprite: 'weavile', movepool: [], defaultLoadout: [] },
  'ossuary-mightyena': { id: 'ossuary-mightyena', types: ['dark', 'ice'], maxHp: 560, radius: 15, sprite: 'mightyena', movepool: [], defaultLoadout: [] },
  'ossuary-froslass': { id: 'ossuary-froslass', types: ['ice', 'ghost'], maxHp: 980, radius: 16, sprite: 'froslass', movepool: [], defaultLoadout: [] },
  // Evolved forms (data/enemies.ts EVOLVED_ENEMIES): about 1.6 times their base form's HP; provisional.
  mightyena: { id: 'mightyena', types: ['dark'], maxHp: 110, radius: 12, sprite: 'mightyena', movepool: [], defaultLoadout: [] },
  haunter: { id: 'haunter', types: ['ghost', 'poison'], maxHp: 80, radius: 12, sprite: 'haunter', movepool: [], defaultLoadout: [] },
  gengar: { id: 'gengar', types: ['ghost', 'poison'], maxHp: 120, radius: 13, sprite: 'gengar', movepool: [], defaultLoadout: [] },
  dusclops: { id: 'dusclops', types: ['ghost'], maxHp: 115, radius: 13, sprite: 'dusclops', movepool: [], defaultLoadout: [] },
  bisharp: { id: 'bisharp', types: ['dark', 'steel'], maxHp: 75, radius: 12, sprite: 'bisharp', movepool: [], defaultLoadout: [] },
  breloom: { id: 'breloom', types: ['grass', 'fighting'], maxHp: 95, radius: 11, sprite: 'breloom', movepool: [], defaultLoadout: [] },
  drifblim: { id: 'drifblim', types: ['ghost', 'flying'], maxHp: 95, radius: 14, sprite: 'drifblim', movepool: [], defaultLoadout: [] },
  morgrem: { id: 'morgrem', types: ['dark', 'fairy'], maxHp: 80, radius: 11, sprite: 'morgrem', movepool: [], defaultLoadout: [] },
  noctowl: { id: 'noctowl', types: ['normal', 'flying'], maxHp: 90, radius: 12, sprite: 'noctowl', movepool: [], defaultLoadout: [] },
  ariados: { id: 'ariados', types: ['bug', 'poison'], maxHp: 80, radius: 11, sprite: 'ariados', movepool: [], defaultLoadout: [] },
  golbat: { id: 'golbat', types: ['poison', 'flying'], maxHp: 65, radius: 11, sprite: 'golbat', movepool: [], defaultLoadout: [] },
  kingler: { id: 'kingler', types: ['water'], maxHp: 90, radius: 12, sprite: 'kingler', movepool: [], defaultLoadout: [] },
  octillery: { id: 'octillery', types: ['water'], maxHp: 85, radius: 11, sprite: 'octillery', movepool: [], defaultLoadout: [] },
  crawdaunt: { id: 'crawdaunt', types: ['water', 'dark'], maxHp: 120, radius: 12, sprite: 'crawdaunt', movepool: [], defaultLoadout: [] },
  arbok: { id: 'arbok', types: ['poison'], maxHp: 105, radius: 12, sprite: 'arbok', movepool: [], defaultLoadout: [] },
  skuntank: { id: 'skuntank', types: ['poison', 'dark'], maxHp: 85, radius: 12, sprite: 'skuntank', movepool: [], defaultLoadout: [] },
  weezing: { id: 'weezing', types: ['poison'], maxHp: 110, radius: 13, sprite: 'weezing', movepool: [], defaultLoadout: [] },
  muk: { id: 'muk', types: ['poison'], maxHp: 180, radius: 14, sprite: 'muk', movepool: [], defaultLoadout: [] },
  toxicroak: { id: 'toxicroak', types: ['poison', 'fighting'], maxHp: 135, radius: 12, sprite: 'toxicroak', movepool: [], defaultLoadout: [] },
  houndoom: { id: 'houndoom', types: ['dark', 'fire'], maxHp: 110, radius: 12, sprite: 'houndoom', movepool: [], defaultLoadout: [] },
  // A nest is drawn in code (the sprite is never shown); the hunter wears Houndour's sheets in the eclipse's shadow.
  'eclipse-nest': { id: 'eclipse-nest', types: ['dark'], maxHp: 150, radius: 15, sprite: 'gastly', movepool: [], defaultLoadout: [] },
  // The player's shadow is drawn in code (adapters/shadow-view.ts; the sprite is never shown) and typeless: every move hurts it, nothing is immune.
  'shadow-self': { id: 'shadow-self', types: [], maxHp: 240, radius: 14, sprite: 'gastly', movepool: [], defaultLoadout: [] },
  'eclipse-echo': { id: 'eclipse-echo', types: ['ghost', 'dark'], maxHp: 800, radius: 14, sprite: 'mimikyuBusted', movepool: [], defaultLoadout: [] },
  // The starters' Sendas' shadows and wounds (data/story/<line>.ts): a sheet in the eclipse's corruption, no moves.
  ...(Object.fromEntries(STORY_BOSSES.map((b): [StoryBossId, SpeciesDef] => [b.id, { id: b.id, types: b.types, maxHp: b.maxHp, radius: b.radius, sprite: b.sprite, movepool: [], defaultLoadout: [] }])) as Record<StoryBossId, SpeciesDef>),
  'eclipse-hunter': { id: 'eclipse-hunter', types: ['dark', 'ghost'], maxHp: 999, radius: 12, sprite: 'houndour', movepool: [], defaultLoadout: [] },
  // Its sheets and types come from the generated herald (core/herald); the radius is HERALD_RADIUS.
  'sima-herald': { id: 'sima-herald', types: ['dark'], maxHp: 1500, radius: 18, sprite: 'gastly', movepool: [], defaultLoadout: [] },
  // The gacha's evolution lines (odd/tasks/gacha-evolutions.md): a first form's kit of one move per slot, all equipped, then the
  // line's tutor offer; each evolution keeps the line's HP and speed and unlocks one more move (data/player-evolutions.ts adds its stage bonus).
  abra: lineForm('abra', ['psychic'], 90, 1.05, ABRA, 'abra'),
  kadabra: lineForm('kadabra', ['psychic'], 90, 1.05, [...ABRA, 'night-shade'], 'abra'),
  alakazam: lineForm('alakazam', ['psychic'], 90, 1.05, [...ABRA, 'night-shade', 'shadow-ball'], 'abra'),
  piplup: lineForm('piplup', ['water'], 105, 0.95, PIPLUP, 'piplup'),
  prinplup: lineForm('prinplup', ['water'], 105, 0.95, [...PIPLUP, 'brick-break'], 'piplup'),
  empoleon: lineForm('empoleon', ['water', 'steel'], 105, 0.95, [...PIPLUP, 'brick-break', 'ice-beam'], 'piplup'),
  shinx: lineForm('shinx', ['electric'], 95, 1.1, SHINX, 'shinx'),
  luxio: lineForm('luxio', ['electric'], 95, 1.1, [...SHINX, 'swift'], 'shinx'),
  luxray: lineForm('luxray', ['electric'], 95, 1.1, [...SHINX, 'swift', 'thunder'], 'shinx'),
  axew: lineForm('axew', ['dragon'], 100, 1, AXEW, 'axew'),
  fraxure: lineForm('fraxure', ['dragon'], 100, 1, [...AXEW, 'x-scissor'], 'axew'),
  haxorus: lineForm('haxorus', ['dragon'], 100, 1, [...AXEW, 'x-scissor', 'brick-break'], 'axew'),
  dreepy: lineForm('dreepy', ['dragon', 'ghost'], 95, 1.05, DREEPY, 'dreepy'),
  drakloak: lineForm('drakloak', ['dragon', 'ghost'], 95, 1.05, [...DREEPY, 'dragon-pulse'], 'dreepy'),
  dragapult: lineForm('dragapult', ['dragon', 'ghost'], 95, 1.05, [...DREEPY, 'dragon-pulse', 'dragon-darts'], 'dreepy'),
  torchic: lineForm('torchic', ['fire'], 100, 1.1, TORCHIC, 'torchic'),
  combusken: lineForm('combusken', ['fire', 'fighting'], 100, 1.1, [...TORCHIC, 'double-kick'], 'torchic'),
  blaziken: lineForm('blaziken', ['fire', 'fighting'], 100, 1.1, [...TORCHIC, 'double-kick', 'blaze-kick'], 'torchic'),
  rowlet: lineForm('rowlet', ['grass', 'flying'], 105, 1.05, ROWLET, 'rowlet'),
  dartrix: lineForm('dartrix', ['grass', 'flying'], 105, 1.05, [...ROWLET, 'leaf-blade'], 'rowlet'),
  // The playable Decidueye: its own id, because `decidueye` is the Misty Forest's guardian; drawn with the same sheet.
  'decidueye-partner': lineForm('decidueye-partner', ['grass', 'ghost'], 105, 1.05, [...ROWLET, 'leaf-blade', 'spirit-shackle'], 'rowlet', 'decidueye'),
  // The starters' evolved forms (odd/tasks/roster-parity.md): the starter's kit, its stage moves, then its tutor offer.
  zoroark: starterForm('zorua', 'zoroark', ['night-slash']),
  lampent: starterForm('litwick', 'lampent', ['lash-out']),
  chandelure: starterForm('litwick', 'chandelure', ['lash-out', 'hyper-beam']),
  marowak: starterForm('cubone', 'marowak', ['fire-blast']),
};

/**
 * An evolved starter: its starter's types, HP, speed, passive and default
 * loadout; its movepool is the starter's kit, `stageMoves` (one per
 * evolution, known once evolved: data/player-evolutions.ts) and the
 * starter's tutor offer. The stage bonus (core/evolution.ts) does the rest.
 */
function starterForm(starter: StarterId, id: SpeciesId & keyof typeof SPRITE_KEYS, stageMoves: readonly MoveId[]): SpeciesDef {
  const base = SPECIES_BASE[starter];
  const kit = base.movepool.filter((m) => !TUTOR_OFFER[starter].includes(m));
  const { spentSprite: _spent, ...rest } = base;
  return { ...rest, id, sprite: id, movepool: [...kit, ...stageMoves, ...TUTOR_OFFER[starter]] };
}

/** The starters, in picker order (Mimikyu first): always playable. */
export const STARTER_SPECIES: readonly StarterId[] = ['mimikyu', 'zorua', 'litwick', 'cubone'];

/**
 * Every species a player can play as: the starters, the forms of the
 * gacha's evolution lines, then the starters' evolved forms (odd/tasks/gacha-evolutions.md). Which of the
 * latter a player has is the save's business (core/collection.ts).
 */
export const PLAYABLE_SPECIES: readonly SpeciesId[] = [
  ...STARTER_SPECIES,
  ...(['abra', 'kadabra', 'alakazam', 'piplup', 'prinplup', 'empoleon', 'shinx', 'luxio', 'luxray', 'axew', 'fraxure', 'haxorus', 'dreepy', 'drakloak', 'dragapult', 'torchic', 'combusken', 'blaziken', 'rowlet', 'dartrix', 'decidueye-partner'] as const),
  // The starters' evolved forms (odd/tasks/roster-parity.md): playable once a starter evolves.
  ...(['zoroark', 'lampent', 'chandelure', 'marowak'] as const),
];

export const isPlayable = (id: unknown): id is SpeciesId => PLAYABLE_SPECIES.some((s) => s === id);
export const isStarter = (id: unknown): id is StarterId => STARTER_SPECIES.some((s) => s === id);

/** A species' original kit: its movepool without the move tutor's moves (known from the start). */
export function originalKit(id: SpeciesId): MoveId[] {
  const taught = tutorOffer(id);
  return SPECIES[id].movepool.filter((m) => !taught.includes(m));
}
