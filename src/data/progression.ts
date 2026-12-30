import type { SpeciesId } from './species';
import { STORY_BOSSES } from './story/bosses';

/**
 * In-run progression (docs/gdd.md §3 "Progresión dentro de la partida"):
 * experience from defeated enemies and the level curve. Everything resets
 * when the run ends. Values are provisional.
 */
export const PROGRESSION = {
  /** Base experience per defeated enemy, by species (the player species gives none). */
  xpBySpecies: {
    mimikyu: 0,
    zorua: 0,
    litwick: 0,
    cubone: 0,
    poochyena: 10,
    gastly: 12,
    aegislash: 60,
    phantump: 12,
    'pumpkaboo-small': 5,
    'pumpkaboo-super': 22,
    foongus: 11,
    spinarak: 10,
    hoothoot: 12,
    trevenant: 50,
    decidueye: 90,
    // Experimental roster: by threat (HP, telegraph speed, area denial).
    zubat: 7,
    tentacool: 12,
    chinchou: 12,
    corphish: 14,
    clauncher: 14,
    wooper: 15,
    grimer: 16,
    koffing: 13,
    ekans: 13,
    croagunk: 18,
    stunky: 9,
    houndour: 15,
    slugma: 14,
    litleo: 13,
    duskull: 13,
    golett: 22,
    pawniard: 7,
    sableye: 50,
    impidimp: 9,
    shroomish: 10,
    drifloon: 11,
    krabby: 11,
    shellos: 15,
    remoraid: 11,
    lanturn: 55,
    dhelmise: 110,
    venipede: 7,
    salandit: 12,
    skrelp: 12,
    salazzle: 55,
    nihilego: 110,
    // The Crypt's second wave (data/crypt-enemies.ts).
    honedge: 9,
    bronzor: 18,
    yamask: 13,
    murkrow: 10,
    klefki: 16,
    // Frozen Ossuary (data/ossuary-enemies.ts).
    snorunt: 9,
    sneasel: 14,
    cryogonal: 17,
    spiritomb: 18,
    'ossuary-mightyena': 55,
    'ossuary-froslass': 110,
    // Evolved forms: about their base form's times the threat ratio (data/encounters.ts SPECIES_THREAT).
    mightyena: 16,
    haunter: 19,
    gengar: 24,
    dusclops: 20,
    bisharp: 15,
    breloom: 16,
    drifblim: 17,
    morgrem: 15,
    noctowl: 18,
    ariados: 15,
    golbat: 13,
    kingler: 17,
    octillery: 17,
    crawdaunt: 21,
    arbok: 20,
    skuntank: 15,
    weezing: 19,
    muk: 23,
    toxicroak: 25,
    houndoom: 22,
    glalie: 26,
    weavile: 24,
    'eclipse-nest': 12,
    'eclipse-hunter': 0,
    'eclipse-echo': 60,
    'sima-herald': 90,
    // A Senda's shadows pay like a mid-boss; its wound, like Mimikyu's, pays nothing (it ends the run).
    ...Object.fromEntries(STORY_BOSSES.filter((b) => !b.wound).map((b) => [b.id, 50])),
  } as Record<SpeciesId, number>,
  /** Experience grows with depth: base * (1 + perDepth * (floor - 1)). */
  xpPerDepth: 0.5,
  /**
   * Total experience needed to reach each level: index 0 is level 1 (the run
   * start), the last entry is the level cap.
   */
  levelXp: [0, 25, 60, 110, 175, 255, 350, 460, 585, 725] as readonly number[],
  /** Max HP gained per level above 1 (healed at once on level-up). */
  hpPerLevel: 8,
  /** Damage multiplier gained per level above 1 (additive: level 5 hits 1.2 times as hard). */
  damagePerLevel: 0.05,
} as const;
