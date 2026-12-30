# Frozen Ossuary (0.19.0): fifth main dungeon and the Sima's biome draw

Objective: continue the main story past Nihilego with a fifth dungeon, and let its biome and bosses into the Sima. Branch `feat/frozen-ossuary`.
Related: #68 (now in scope, L4); #70 stays pending. Runners: `npx vitest`, `npm run prove`, a real browser. Local branch only: unreleased story (#19).

## Specs

- S1 L1/L2: "Osario Helado: quinta mazmorra principal", id `frozen-ossuary`, unlocked by `toxic-swamp`.
- S2 "Mapa nuevo más allá de la ciénaga, con su boca de mazmorra y vecinos."
- S3 "Diez plantas con enemigos de hielo (Snorunt, Sneasel, Cryogonal, Spiritomb) y una mecánica propia: suelo helado que resbala y un frío que aprieta si te quedas quieto."
- S4 "Jefe intermedio y Froslass de guardiana, con cinemáticas, música, cooperativo y sitio en la Sima. Froslass ya sale en la Senda de Piplup, así que aquí necesita cartas nuevas."
- S5 "Encontrarías a uno de los que te piden buscar en las súplicas [...] y el pueblo reaccionaría al volver. Sería la primera súplica con respuesta, y Necrozma seguiría sin nombrarse."
- S6 L3: "en la sima del eclipse ya debe de entrar nuevo bioma al pool y los nuevos jefes no?!" The biome joins a pool and both new bosses join the boss draw.
- S7 Reading of S6: the strata were in a fixed order, so there was no biome pool. The run seed draws four of the five biomes, none repeated; the abyss stays last. Stage subtitles stay tied to depth.
- S8 L4: "un nuevo personaje en la aldea [...] que nos haga retos mas dificiles (la dificultad lunatic)".
- S9 L4: "tenemos que hacer un modo que sea dificil de verdad ahora el juego es demasiado facil". Lunatic must be measurably harder than Nightmare, and still proven beatable.

## Tasks

- T1 S1, S3 dungeon, enemies, ice floor and cold, look, sprites.
- T2 S4 mid-boss and Froslass: cards, arenas, proofs.
- T3 S6, S7 Sima: biome draw, both bosses in the draw, resume of old runs.
- T4 S2 overworld map, entrance, unlock chain, records, shrine, music.
- T5 S4, S5 story: guardian cinematics, the answered plea, town reactions, i18n es/en.
- T7 S8, S9 Lunatic tier and the villager who offers it. Before T6.
- T6 GDD, lore references, browser check, gate.

## Parity checklist

- [ ] Solo, co-op host and guest, late joiner, reconnect, retry
- [ ] Save, migrate, sanitize, resume (runs started before this version included)
- [ ] All tiers, urgent floors, gates, events, altars
- [ ] Every enemy and boss: brain, telegraph, tier trick, sprites, i18n es/en, proof
- [ ] Sima: biome, enemies, both bosses, music, names, daily descent
- [ ] Shrine, records, coins, essences, tutor, evolutions
- [ ] Map, waystone, plaque, icon, report form, server lists
- [ ] GDD, lore references, sim and prove
- [ ] Lunatic: every challenge, dungeon and boss it covers, solo and co-op, records, server lists, i18n

## Log

- L1 owner, 2026-12-30: "y si ponla al dia. ahora vamos a preparar la siguiente version. ya podriamos ir con algo más de juego no? podemos ampliar ya historia?"
- L2 proposal: S1 to S5 quote it. It suggested Cubone's mother for S5.
- L3 owner, 2026-12-30: "vamos a ello! y en la sima del eclipse ya debe de entrar nuevo bioma al pool y los nuevos jefes no?!"
- D1 agent, told to the owner, open to veto: Cubone's mother cannot be the one found (her skull came back and the Senda closes that grief: `story.cubone.2.boss.7.post.1`). Mightyena, the shopkeeper's sister (`sima.plea.shop.1`), takes the place, as mid-boss.
- L4 owner, 2026-12-30: "y podemos añadir un nuevo personaje en la aldea o en la aldea a la que viajabamos por historia (no se si es ahora) que nos haga retos mas dificiles (la dificultad lunatic) tenemos que hacer un modo que sea dificil de verdad ahora el juego es demasiado facil"
- N1 agent: the owner's own design for Lunatic is in #68 (2026-11-12 and 2026-11-13: every boss of a Senda in a row with no healing, for its shiny; Lunatic versions of the Shrine fights). The villager of S8 offers those. #68 marks moving the starters' shiny as "needs the owner's confirmation before implementing": ask before T7 touches it.
- N2 explorer map, 2026-12-30 (read, not tested). Silently missed unless listed: `ROOMS`, `ENEMY_BEHAVIOUR`, brain dispatch in `core/enemies.ts` and guest side `core/victim.ts`, `TRICK_TABLES`, `GUARDIAN_TRICKS`, `PARTY_TRICKS`, boss list in `sim/prove.ts:80-92`, `sim/bands.ts:100-108`, `ENDLESS.echoes`, `ENDLESS_POOL`, `SIMA_SQUADS`, `herald.ts:165`, `FLOOR_KINDS` in `app/run-resume.ts:133`, `pause-map.ts:96`, `floor-art.ts:183`, `renderer.ts:712-739`, `sprite-anim.ts:291`, `DUNGEON_ICONS`/`BAND_ICONS`, `fetch-portraits.mjs`, `guardians.ts:27`, `guardian-cinematics.ts:96`, `progression.ts:57`, `evolutions.ts:32-43`, `tutor.ts:90`, `GAUNTLETS` (`shrine.ts:29`), `report-forms.ts:50`, `tools/lore/build-graph.mjs`.
- N3 Sima: readers without the run seed: `endlessSpawns` (`core/endless.ts:58`), `generatedFloor`, `floorEventPool` (called from `step.ts`), `rareArrival`; `fairness.expectedLevel` must stay seed-independent. `SIMA_BANDS` is also read by depth in `data/achievements.ts:82`. Band names fuse ordinal and biome in i18n ("Estrato II · ..."): split them. Resume drops saves of another version. The daily board changes layout on release day.
