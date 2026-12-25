# Sima shuffle: random bosses and two rifts

Objective: no two descents into the Sima del Eclipse feel the same. Branch `feat/sima-shuffle`. Related: #45. Runners: `npx vitest`, `npm run prove`, a real browser.

## Specs

- S1 L1: "mas aleatorio que siempre salga el aegilash y demas no tiene gracia en el mismo orden". The boss of floors 5, 15, 25... is drawn from the run seed, none repeated until its bag has run out. The Eclipse Echo stays on 10, 20, 30... and the wounds on 35, 55, 75...
- S2 L2: "que haya mas pull de jefes reutiliza los de las sendas si no esta y todo!". The pool: the five guardians, the three mid-bosses (Sableye, Lanturn, Salazzle) and every shadow of the Sendas. Floor 5 draws only from the first eight (the shadows are proven from floor 12).
- S3 The proposal L2 accepted: after each boss two rifts open instead of one exit. Each names what it brings, one good thing and one bad, and lasts until the next choice.
- S4 The proposal L2 accepted: everything comes from the run seed, so the daily descent is the same for everyone and co-op sees the same bosses and the same rifts.
- S5 Every boss that can come out, at every depth it can come out, is proven beatable (`npm run prove`).

## Tasks

- T1 S1, S2, S4, S5 shuffled bosses: data, draw, music, lore, proofs. Inline. Commit 3c215ee9.
- T2 S3, S4 rifts: data and core rules (draw, effects, two exits, votes), resume. Inline. Commit 3c215ee9.
- T3 S3, S4 rifts: net, drawing, prompt, HUD, log, i18n, sim. Inline. Commit 3c215ee9.
- T4 GDD, browser check, gate. Inline.

Route evidence: no Writer trigger (each task builds on the one before, all through `src/core/run.ts`).

## Parity checklist

- [x] Solo, co-op host and guest, late joiner, reconnect, retry (tests/core/sima-rifts, tests/net/{rifts,drop-grace})
- [x] Save and resume a run mid-rift (tests/app/run-resume)
- [x] Daily and free descent (both start from the run seed; same seed, same bosses and rifts (tests/core/sima-{guards,rifts}))
- [x] Every boss in the pool: both exits reachable in its arena, its music, its name (faceless until beaten), its proof (tests/core/sima-{guards,rifts}; prove 460/460 cards, 24/24 solver fights)
- [x] Every rift: both effects tested, i18n es/en, colour, HUD chip (tests/core/sima-rifts, tests/net/rifts; browser, desktop and 844x390)
- [x] Stray, wound, herald and eclipse floors keep their rules (tests/core/sima-{guards,rifts})
- [x] Keyboard, pad and touch prompts (keyboard and touch seen in the browser; pad uses the same prompt window, not tried)
- [x] Sim bots, GDD (src/sim/runner.ts takes the first rift; docs/gdd.md, README, lore references)

Pending, not dropped: shuffled strata (the third idea of the proposal), left until these two have been played.

## Log

- L1 owner, 2026-12-25: "ahora, me gustaria hacer algo mas divertido la sima del eclipse :v mas aleatorio que siempre salga el aegilash y demas no tiene gracia en el mismo orden, que se te ocurre?"
- L2 owner, 2026-12-25, on the proposal (shuffled bosses, two rifts after each boss; shuffled strata later): "venga! pues hazlo!!! y que haya mas pull de jefes reutiliza los de las sendas si no esta y todo!"
- E1 2026-12-25: typecheck, full suite (7290 tests in 3 shards), prove, build and `go test ./...` green. Rift names moved below the gate on a dark plate after a phone check.
- Release step: sync `server/internal/lore/data` with `docs/lore` (source.json carries the `main` commit).
