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

- [x] T1 S1, S3 dungeon, enemies, ice floor and cold, look, sprites. inline, 0dffd907, c701bcde, 25b734ec
- [x] T2 S4 mid-boss and Froslass: cards, arenas, proofs. inline, 684caa91
- [x] T3 S6, S7 Sima: biome draw, both bosses in the draw, resume of old runs. inline, bb4c7c44
- [x] T4 S2 (inline, edc9e6ef) overworld map, entrance, unlock chain, records, shrine, music.
- [x] T5 S4, S5 (inline, edc9e6ef) story: guardian cinematics, the answered plea, town reactions, i18n es/en.
- [x] T7 S8, S9 (inline, 17a47858, 4cb5aea1) Lunatic tier and the villager who offers it. Before T6.
- [x] T6 (inline, c629df1e) GDD, lore references, browser check, gate.

## Parity checklist

- [x] Solo, co-op host and guest, late joiner, reconnect, retry: `tests/net/ossuary-coop.test.ts` (same ice, own cold), `tests/net/*` over every dungeon's shared path; no new wire field.
- [x] Save, migrate, sanitize, resume (runs started before this version included): `tests/app/run-resume.test.ts` (Lunatic oath restored, Lunatic run refused), `tests/app/lunatic-oaths.test.ts` (records merged).
- [x] All tiers, urgent floors, gates, events, altars: `tests/core/{ossuary,gates,dungeon-events,altar,encounters}.test.ts`.
- [x] Every enemy and boss: brain, telegraph, tier trick, sprites, i18n es/en, proof: `tests/core/ossuary-enemies.test.ts`, `npm run prove` 642/642 cards and 60/60 fights.
- [x] Sima: biome, enemies, both bosses, music, names, daily descent: `tests/core/sima-strata.test.ts`, seen in the browser (seed 1, floor 3).
- [x] Shrine, records, coins, essences, tutor, evolutions: `tests/town/shrine-records.test.ts`, `tests/app/shrine-hall.test.ts`; tutor unchanged (D2).
- [x] Map, waystone, plaque, icon, report form, server lists: `tests/town/{invierno,world}.test.ts`, `tests/ui/location-plaque-model.test.ts`; parchment map seen; `go test ./...` green, the server lists no dungeon.
- [x] GDD, lore references, sim and prove: `node tools/lore-graph-check.mjs` OK (295 nodes, 623 edges).
- [x] Lunatic: every challenge, dungeon and boss it covers, solo and co-op, records, server lists, i18n: `tests/core/lunatic.test.ts`, `tests/app/lunatic-oaths.test.ts`, an oath fought in the browser. Heavy Senda proofs (`PROOFS=1`) 3080/3080.

## Log

- L1 owner, 2026-12-30: "y si ponla al dia. ahora vamos a preparar la siguiente version. ya podriamos ir con algo más de juego no? podemos ampliar ya historia?"
- L2 proposal: S1 to S5 quote it. It suggested Cubone's mother for S5.
- L3 owner, 2026-12-30: "vamos a ello! y en la sima del eclipse ya debe de entrar nuevo bioma al pool y los nuevos jefes no?!"
- D1 agent, told to the owner, open to veto: Cubone's mother cannot be the one found (her skull came back and the Senda closes that grief: `story.cubone.2.boss.7.post.1`). Mightyena, the shopkeeper's sister (`sima.plea.shop.1`), takes the place, as mid-boss.
- L4 owner, 2026-12-30: "y podemos añadir un nuevo personaje en la aldea o en la aldea a la que viajabamos por historia (no se si es ahora) que nos haga retos mas dificiles (la dificultad lunatic) tenemos que hacer un modo que sea dificil de verdad ahora el juego es demasiado facil"
- N1 agent: the owner's own design for Lunatic is in #68 (2026-11-12 and 2026-11-13: every boss of a Senda in a row with no healing, for its shiny; Lunatic versions of the Shrine fights). The villager of S8 offers those. #68 marks moving the starters' shiny as "needs the owner's confirmation before implementing": ask before T7 touches it.
- N2 explorer map, 2026-12-30 (read, not tested). Silently missed unless listed: `ROOMS`, `ENEMY_BEHAVIOUR`, brain dispatch in `core/enemies.ts` and guest side `core/victim.ts`, `TRICK_TABLES`, `GUARDIAN_TRICKS`, `PARTY_TRICKS`, boss list in `sim/prove.ts:80-92`, `sim/bands.ts:100-108`, `ENDLESS.echoes`, `ENDLESS_POOL`, `SIMA_SQUADS`, `herald.ts:165`, `FLOOR_KINDS` in `app/run-resume.ts:133`, `pause-map.ts:96`, `floor-art.ts:183`, `renderer.ts:712-739`, `sprite-anim.ts:291`, `DUNGEON_ICONS`/`BAND_ICONS`, `fetch-portraits.mjs`, `guardians.ts:27`, `guardian-cinematics.ts:96`, `progression.ts:57`, `evolutions.ts:32-43`, `tutor.ts:90`, `GAUNTLETS` (`shrine.ts:29`), `report-forms.ts:50`, `tools/lore/build-graph.mjs`.
- N3 Sima: readers without the run seed: `endlessSpawns` (`core/endless.ts:58`), `generatedFloor`, `floorEventPool` (called from `step.ts`), `rareArrival`; `fairness.expectedLevel` must stay seed-independent. `SIMA_BANDS` is also read by depth in `data/achievements.ts:82`. Band names fuse ordinal and biome in i18n ("Estrato II · ..."): split them. Resume drops saves of another version. The daily board changes layout on release day.
- D2 agent: `src/data/tutor.ts` and `BASES` in `dungeons.ts` stay as they are (no Ossuary species is playable, and the base list is only for the older dungeons).
- D3 agent, Lunatic design: a tier of the shrine's oaths only, never of a run (`OATH_TIERS` against `DIFFICULTIES`; settings, leaderboard, room and resume refuse it elsewhere). Rule in `src/data/lunatic.ts`: density 1.4, speed 1.2, gap 0.78, lane 0.9, rest 0.5, no heal between fights or on capture. Openings stay whole: shorter ones left no way to strike.
- D4 agent: `tools/lunatic-band.ts` measures how much of the rule each card takes and its HP. 352 factors, 94 cards eased, 4 gaps where no melee opening exists (Aegislash 3, Decidueye 1; survivable, their timer ends them). Dhelmise takes none of the pattern (ease 0 on her six moves): on Lunatic she keeps the Nightmare pattern with 1 to 1.57 times the HP.
- D5 agent: an oath opens on Lunatic once won on Nightmare; a Senda's oath opens with its chapter III on Nightmare. It pays coins once (600, 1200, 800 a Senda). No shiny moved: #68 asks the owner.
- D6 agent: a Senda's oath card shows its Pokémon and name; eleven cards read «Último...» before (seen in the browser). On phones under 700 px the tabs drop their icon to fit five tiers.
- D7 agent: a Senda's oath is sealed when nobody of its family is in the roster (its Nightmare can be won in a room with another Pokémon; the picker opened empty and crashed, seen in the browser).
- L5 owner, 2026-12-30: "pues vamos a ello! y si, me vale" (Mightyena is the one found, D1 confirmed; release prepared locally).
- L6 owner, 2026-12-31: "si!" to moving the starters' shiny from the Nightmare Senda to the last oath on Lunatic (#68).
- D8 agent: the oath pays the skin to whoever wins it with that family, alone or in a room; skins already earned stay; an oath won alone before this pays on the next load. The gacha lines' oaths still pay coins only (their skin comes from the stall): #68 leaves that open.
