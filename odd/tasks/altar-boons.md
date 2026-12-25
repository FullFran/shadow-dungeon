# Altar boons (#63)

Run-only upgrades picked at altars that change how moves behave. Branch `feat/altar-boons` (on top of `feat/town-item-merchant`), delivery `ask-on-risk`, tests with Vitest (`npx vitest run <files> --testTimeout=30000`).
Full design: `gh issue view 63 --comments`. Where this document and the issue differ, this document wins (see L2).

## Specs

- **S1 Boon.** "A run-only upgrade, lost when the run ends, that changes the behaviour of a slot (`fast`, `heavy`, `boost`, `area`) or of a mechanic (perfect dodge, roll, counter, kills). Slot boons reuse the tutor's rank-effect engine (`RankEffect` + `applyRankEffect`), applied to whatever move sits in that slot, so every species gets them for free."
- **S2 Catalogue** (provisional numbers, data in `src/data/boons.ts`):

| Id | Applies to | Effect | Engine |
|---|---|---|---|
| embers | fast | 25 % chance to burn | `dot` |
| echo | heavy | lingering zone at impact | `zone` at `impact` |
| chain-spark | fast | the hit jumps to another enemy for 40 % | `chain` |
| seal | heavy | mark that bursts for 50 % after 1.2 s | `mark` |
| shards | any projectile move | shot splits in 2 for 35 % | `split` |
| seeker | any projectile move | homing 180°/s | `homing` |
| aftershock | area | a ring around you a moment after the move | `zone` at `self` |
| flurry | multi-hit moves | +1 hit | `hits` |
| sap | any slot | target deals 25 % less for 3 s | `weaken` |
| phantom-riposte | perfect dodge | fires a homing shot of your type | new hook (`landHitOnPlayer`) |
| ember-trail | roll | leaves a short burning trail | new hook (roll start) |
| detonation | your kills | defeated enemy bursts in a small ring | new hook (`enemyDefeated` in `strikeEnemy`) |
| keen-counter | Contrapaso | the counter also chains | new hook (`strikeCountered`) |

- **S3 Rules.** "a card is offered only if it changes the move in that slot right now (no `homing` on a melee move, no `dot` on a move that already burns, no `zone` over a ranked zone). A boon never overwrites a field the move already has from its rank." "At most 2 boons per slot; the same boon never twice." "Healing boons stay out; any sustain must respect the shared 2 %/s cap". A boon's own hits (splits, zones, bursts, chains, riposte, trail) never trigger another boon.
- **S4 Altar.** A room with an altar; interact to open a pick of three boons (fewer when fewer are eligible; no altar prompt when none is). Free, no reroll, the Sima uses the same table (assumption: defaults told to the owner on 2026-12-25, not objected to). Never on boss, urgent, handmade or start floors' start room or stairs room, never in the same room as the floor event, never in shrine trials or on the Camino Hundido. "Target about 3 to 4 altars per main-dungeon run, measured per dungeon and tier, as data." An unvisited altar is simply lost: going down never auto-picks.
- **S5 Its own roll.** The altar is NOT a `SimaEventKind`: it has its own salt, chance table and room, so floor events, enemies and existing seeds stay exactly as they were. The offer is seeded by run seed, floor and player with its own salt, like `offerItems`.
- **S6 Co-op.** Every peer places the same altar from the seed; using it is local to each player (one pick each), and neither the altar's use nor the boons travel. Their hits reach the host through `HitClaim` like rank effects.
- **S7 Persistence.** `PlayerState.boons` and the altar's used flag survive reload-resume (`src/app/run-resume.ts`, validated; absent in old records = none), bonfire (`src/core/bonfire.ts`) and "Restart floor". "A bonfire return or "restart floor" keeps the picked boon and never hands out a second pick for the same altar."
- **S8 No boons, no change.** A run without boons is byte-identical to before (golden digest, `npm run prove`).
- **S9 UI.** Altar art in the room and minimap marker, prompt on keyboard, pad and touch, pick cards (reuse `src/app/item-pick.ts`), HUD list, Esc menu with descriptions, end-of-run list; i18n es/en (`boon.<id>`, `boon.<id>.description`).
- **S10 Harnesses and balance.** The sim bot takes card 0; `src/sim/tank.ts` audits boon builds. "Do not change boss or enemy stats or the fairness rules. Run the existing sims on the base commit and on the branch and report the difference. A band that breaks goes to the owner with numbers and is never widened silently."

## Tasks

- [x] T1 (S1, S2, S3, S8) Data, fold into `playerMove` with its cache key, eligibility, seeded offer, the four mechanic hooks. Route: delegated writer (long-session backstop).
- [x] T2 (S4, S5, S6, S7, S8) Altar roll and placement, pick, co-op, resume, bonfire, restart. Route: same writer as T1.
- [x] T3 (S9) UI, input, i18n, art, browser check.
- [ ] T4 (S10) Bot, tank audit, balance before/after, GDD.

## Parity checklist

- [ ] Every dungeon: iterate `DUNGEONS`, `CHALLENGES`, `SENDA_ROADS`; the Camino Hundido and shrine trials have none.
- [ ] Every playable species: iterate `PLAYABLE_SPECIES` x slots x `BOONS`; no boon that no starting loadout can be offered.
- [ ] Solo and co-op (`tests/net/coop-rank-effects.test.ts` covers the boon spawns).
- [ ] Reload-resume, bonfire, restart floor.
- [ ] Keyboard, pad, touch.
- [ ] i18n es/en, GDD §3.
- [ ] Sim bot, tank audit, prove unchanged.

## Log

- L1 2026-12-25, the owner: "vamos a continuar! que cosas metemos en la siguiente versión ?" (altar boons proposed as part of 0.17.0), "me cuadra!", "pues vamos a ello!"
- L2 2026-12-25, change to the issue's design: it asked for a new floor event kind owned by the host. A floor holds one event only, so altars at 3 to 4 per run would displace vaults and merchants, and the host's `done` would close the altar for the other players. Hence S5 and S6.
- L3 2026-12-25, T1 and T2 done by one writer (RED seen, then 6689 tests, typecheck and prove green); diff read by the parent. Decisions: the altar is derived from the run, never stored; "used" is the floor each held boon remembers; a bonfire return keeps later boons; a boon's hits neither take nor spend next-hit buffs nor heal through Shell Bell; phantom riposte once per roll; detonation only on kills by moves and direct hits. Altars per run: Crypt 2.95 (its plain generated floors are the ceiling), Forest 3.31, Caves 3.39, Swamp 3.35, challenges and Senda roads 2.21, Sima 6.71 in 20 floors, Camino Hundido 0. For T4: echo leaves one zone per enemy hit on multi-hit or piercing heavies.
- L4 2026-12-25, T3 goes inline (route correction: one interface behaviour, same files the parent has just read).
- L5 2026-12-25, T3 done: 6696 tests, typecheck and build green. Played in a browser at 1280x720 (keyboard) and 844x390 (touch): altar, window, pick, HUD chip, Esc menu, map, end screen. Not checked by hand: a real gamepad and a real co-op session. Player-facing name: "favores" / "boons". Dev only: `?nearAltar=1`.
