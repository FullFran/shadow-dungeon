# Dreepy, Torchic and Rowlet lines (#70, #33)

Three playable gacha lines with everything an existing line has. Branch `feat/roster-lines` (on top of `feat/altar-boons`), tests with Vitest (`npx vitest run <files> --testTimeout=30000`).
Pattern to copy: the Axew line (`git show --stat 202adedb b25df166 bdb99f65 5c6a09da`). Where this document and issue #70 differ, this document wins. Eevee, Umbreon leaving the gacha and the Lunatic tier are planned for 0.18.0: pending, not dropped.

## Specs

- **S1 The lines.** "Dreepy → Drakloak → Dragapult (Ghost/Dragon). Fits the game's tone. Ranged: Dragapult fires Dreepys as its signature shot." "Torchic → Combusken → Blaziken (Fire, then Fire/Fighting). Fast melee, kicks." The owner on Rowlet: "pues metemos tambien a rowlet en la siguiente version." "Note: Decidueye is already a guardian boss (Misty Forest), so its playable line needs its own Senda bosses and must not reuse the guardian fight."
- **S2 Getting them.** All three by gacha, so also by Mimikyu's direct purchase. Rarity (assumption, provisional): Dreepy `rare`; Torchic and Rowlet `common`.
- **S3 Shiny.** The current system (gacha pulls) for every form, until the Lunatic tier.
- **S4 Playable Decidueye.** The boss keeps the id `decidueye`. The playable form is a new id, `decidueye-partner`, drawn with the `decidueye` sprite and named "Decidueye" on screen. The boss, its cards, witnesses, rooms, Sima echo and lore stay exactly as they are.
- **S5 Movepool.** Full canon learnset like the other lines (level-up, TM, tutor, egg from PokeAPI): tiers, rank effects, offers, recommended and full builds, one stage move per evolution. Dragapult's signature is Dragon Darts, two shots drawn as Dreepys. Blaziken's is Blaze Kick. Decidueye's is Spirit Shackle, and it must not be the guardian's pattern.
- **S6 Sendas.** Three chapters, each with its own road, two shadows of its own and the line's wound, cinematics, fragments and lines es/en. Shadows are new to the game (upstream sheets checked):

| Line | Heart of the story | I | II | III |
|---|---|---|---|---|
| Dreepy | Lived once in an old sea and does not remember dying; afraid that being launched means being thrown away | golurk, cofagrigus | flygon, kingdra | hydreigon, tyrantrum |
| Torchic | Carries a small fire and fears the dark of the Eclipse; learns the fire is to share, not to burn | magcargo, breloom | toxicroak, hitmonlee | lucario, arcanine |
| Rowlet | Sleeps by day in a world without days, admires the forest's guardian and fears ending up like it | ariados, leavanny | scizor, talonflame | crobat, honchkrow |

  A shadow may be swapped for another unused species if its sheet lacks an animation the kit needs; log it. The existing rules hold: shadows do not fly, every card is beatable and meets its kill margin, and enemies can hurt the line.
- **S7 Town, lore, looks.** Per line: a resident neighbour, place and gallery icons, lore gallery and lore graph entries, portraits, female art where it exists (Combusken, Blaziken), GDD tables in Spanish, `docs/story-quests.md`.
- **S8 No line left behind.** No existing line, boss, seed or proof changes. Hardcoded lists the map found that fail silently become derived where it is cheap (`src/sim/prove.ts` gacha set, `src/sim/type-balance.ts` list), and a test requires a `story-prove-<line>` shard and a wound shard for every line.

## Tasks

- [x] T1 (S1, S3, S4, S7) Sprites, portraits and credits of the nine species. Route: same writer as T2.
- [x] T2 (S1-S3, S5-S8) Dreepy line, whole. Route: delegated writer (long-session backstop).
- [x] T3 (S1-S3, S5-S7) Torchic line, whole. Route: delegated writer, after T2 (same shared files).
- [x] T4 (S1-S7) Rowlet line, whole. Route: delegated writer, after T3.
- [x] T5 Nightmare band and proofs once for all, balance sweep per line, browser check, full gate.

## Parity checklist (each line)

- [x] Species, every form playable; normal, shiny and female sprites; portraits; gender.
- [x] Movepool, tutor, tiers, rank effects, builds, altar boons (derived), evolutions, materials.
- [x] Gacha, Mimikyu's purchase, save and sanitize, net, achievements and missions (derived).
- [x] Senda: roads, shadows, wound, cinematics, lines, Sima entry (derived), town resident, lore.
- [x] i18n es/en, GDD, story-quests, credits.
- [x] Proofs, Nightmare band, tank audit (run by hand, L10), balance sweep.

## Log

- L1 2026-12-25, the owner on the 0.17.0 scope with these lines: "me cuadra!", "pues vamos a ello!"; after the altars, told that Dreepy, Torchic and Rowlet come next: "perfecto! si, hazlo!"
- L2 2026-12-25, read-only map done. Decidueye's id also keys the guardian's behaviour, rooms, cards, witnesses, echo and Zorua's road, hence S4. The lines share about twenty files, so they go one after another, never in parallel. The bosses, stories and rarities of S2 and S6 are the agent's proposal, to be shown to the owner.
- L3 2026-12-25, Dreepy line and the nine species' art done (this commit). Checks: full suite 6822 passed, build and lore graph OK; live proofs of its shadows and wound 130 passed (writer's run, before the scene and text fixes below, which change no fight). Seen in Chromium: loadout, lake resident, stall, shiny, the two darts, cinematics I and III, the seven fights starting without errors (only Golurk in frame).
- L4 2026-12-25, parent review fixed: the closing panels of chapters I and III did not match their text (an empty sea, Dragapult before evolving); competitive sources were from memory, now read from data.pkmn.cc (the Dragon Dance set is gen8 OU); a lore citation of Phantump. For T3 and T4: read sources from data.pkmn.cc, and match every panel's scene and figure with its line. Separate commit: gacha lines showed "Disfraz: intacto" on the HUD.
- L5 2026-12-25, `server/internal/lore/data` is synced at deploy, pending until then. Other lines' opt-in proofs go in T5.
- L6 2026-12-25, T3 (Torchic, Combusken, Blaziken) implemented: La Senda de la Brasa (forest, swamp, crypt), wound Blaziken de la Llama Sola, resident on Camino de las Ruinas, Blaze Kick as the evolution move (power 75, within the basic budget). No shadow is a boss in another Senda (Breloom and Toxicroak already existed as regular enemies). Hitmonlee's Shoot comes from its Charge sheet and Lucario's from Attack. Portraits of the six shadows were fetched because they speak or are named in lines. Arcanine uses `walls` and `fan` cards: `rain` had no punish window on Nightmare. Breloom's blades card is named after Bullet Seed, which the game does not draw as a move. Focused proofs pass (151/151); tank audit, balance sweep and browser check stay in T5.
- L7 2026-12-25, parent review of T3: Spanish story quotes now close with the period inside, as in the rest of the game, and the wound is "El Blaziken", masculine like the other shadows. After that: full suite 6922 passed, build OK. Live proofs 151 passed (writer's run, before these text fixes, which change no fight). Seen in Chromium: loadout, resident, cinematics I to III, the seven fights starting without errors with every boss in frame; no fight played through. Known and older than this line: at 1280x720 the story text overlaps the figure, in the `figure()` every Senda shares.
- L8 2026-12-25, T4 (Rowlet, Dartrix, `decidueye-partner`) implemented: La Senda de la Siesta (forest, swamp, crypt; Ariados, Leavanny, Scizor, Talonflame, Crobat, Honchkrow, none a boss elsewhere), wound Decidueye de la Rama Alta, resident on the Mirador, gacha `common`. The guardian `decidueye` is untouched and a test compares its fight against two players. A player form drawn with another id's sheet was wrong in two places (town walker, portrait of a line that names "Decidueye"), both fixed. Air Cutter is the first Flying move: the #67 test pin "no Flying move exists" now lists it, the two bosses drawn as Swift stay as they were, and the new shadows fire no Flying shots. Brave Bird was left out because existing Mandibuzz cards are already named after it. S8 was already covered by `tests/data/proof-shards.test.ts` and the derived lists.
- L9 2026-12-25, parent review of T4. Texts: two lines of chapter III repeated Torchic's almost word for word (rewritten es/en); Leaf Guard is "Defensa Hoja"; the guardian is "it" in English. Scene: Rowlet stood on the ground under the branch the text sits it on; now it sits on it. That fix first read `GROUND` at module level, and with the circular import between story-scenes.ts and the scene files the game did not start, with the suite and the build green. Found in Chromium, fixed before any commit; `tests/adapters/story-scenes.test.ts` now draws every panel of every Senda and rejects a coordinate that is not a number (seen failing with the bug in). Checks: full suite 7072 passed, build and lore graph OK, production build boots. Live proofs 130 passed (writer's run, before these fixes, which change no fight). Seen in Chromium: loadout, shiny, stall, resident, cinematics I to III, the seven fights starting without errors; no fight played through.
- L10 2026-12-25, T5 so far. Quick sweep with full builds at rank +2: 0 failures for the three lines; clears of 60 runs: Dragapult 23, Blaziken 22, Decidueye 22 (Haxorus 25, Luxray 21). `npm run prove`: 217 cards survivable, 24/24 solver fights cleared. Tank audit, run by hand for the three (AUDIT_BUILDS only lists the four starters, a gap every gacha line shares): immortal cards bare 1 to 3 of 62, like Haxorus (2) and Litwick (4 of 46). Decidueye's full build "flips" 2 cards bare (last cards of Aegislash and Dhelmise), over the limit of 1 the starters are tested to, but it is the harness: the build fells the boss, the audit revives it to hold the card, and each felling pays the kill's heal again. In a run the fight is over. Harness left as it is.
- L11 2026-12-25, T5 closed on commit bed02a82. Suite 7072 passed, typecheck and build green, production build boots in Chromium, `npm run prove` green, every opt-in fight proof 2427 passed (18 files). Parity evidence: the species, learnset, gacha, save, net, story, lore and i18n tests iterate every playable line; loadout, stall, resident, cinematics and fight starts seen in Chromium. Not done: no fight played through by hand, `tests/e2e` not run, no two-browser co-op check. Pending: the other gacha lines in the tank audit, story text over the figure at 1280x720 (all Sendas), Brave Bird for Rowlet (name held by two Mandibuzz cards), Air Cutter for Drifblim and Dragonite. Risk: item 6 (the look and feel of the fights is not covered by tests).
