# Round 5 — execution, verification, and bulletproofing

Lens: engineering manager plus QA lead shipping with AI agents and a busy dad as the only human tester.
Plan: `docs/plans/GRAND-PRIX.md` rewritten from v5 to v6 FINAL.

Grounded in the live tree on `feature/grand-prix-showcase`: committed Wave 0 (`0062bbc`) and Wave 1 (`eea70f0`), plus uncommitted physics/drift/hazards/race. `npx vitest run` at this freeze: **260** cases. A quiet full run was **260/260**. An earlier full run failed only the 10k projection bench (45.7 ms vs 20 ms). Golden hashes unchanged. Compiled Falls hash `e6b140c2`, 575 samples, 7 box rows / 28 pickups, 56 coins, checkpoints `0 arm / 280 / 560 / 860 / 0 lap`. Scripted 3-lap finish times 146.9–158.4 s.

## (a) Top 15 problems found

1. **v5 §15 still treated Wave 0–1 as future work.** Implementation had already landed. Agents following v5 would redo types, hashes, and Falls authoring.
2. **v5 numbers disagreed with compiled Falls.** Checkpoints listed `1150`, roads were “16–24 m”, switchback y=24 at s=640. Live lap mark is s=0, widths 9–22 m, y=23.29 at 640 and 24.04 at 650.
3. **Live signatures had drifted from the frozen sketches.** `statsFor(seat, klass)`, `project(..., out?)` scratch hit, `coinChunks`, `GP_ZONE` bits, `applyGpView(..., track | null)`.
4. **Contract additives from rounds 3 and 4 were scattered.** Implementers had no single ordered checklist against live `types.ts`.
5. **Working-tree Wave 2/3 was invisible to v5.** Physics, drift, hazards, and race files already exist uncommitted. A second implementation would collide.
6. **An intermediate freeze claimed five red tests that now pass.** Purple mini-turbo, landing-buffered mini-turbo, glide to the far road, and the 3-lap scripted finish are green. The remaining suite risk is the flaky 20 ms projection bench.
7. **MVP had no cut line a parent could play tonight.** Ceremony, tilt, garage, weather, and the full item roster were mixed into the first build.
8. **Item lists, distribution tables, and `GpItemId` were easy to desync.** Originals (`salmon`/`pie`/…) are MVP items in prose and still absent from the live union.
9. **`initGp` stores 7 box-row cools while the plan and authoring promise 28 pickups.** Codec currently packs 7 bits. Shipping that would make item boxes feel like row-wide switches.
10. **GP `fillDrive` treats missing `gas` as `!brake`.** That is legacy auto-gas. Countdown already treats missing gas as false. A keyboard rest packet would drive the kart with Auto-gas off.
11. **Lap wrap and flyover tick order drifted in `race.ts`.** Live wrap uses `now < 0.45 * lap`. Live `stepGp` auto-steps non-race flows. Both violate the frozen contract. The 3-lap tape still finishes, so tests do not catch the wrap window.
12. **Drift/physics scratch lives in module arrays.** `pendingMt`, `hopCool`, `rescueAge`, and friends are not on `GpState`. Headless tests pass because `initGp` resets them. `structuredClone` and Mark-replay would drop a landing mini-turbo.
13. **`at()` / `corridor()` still allocate.** Internal scratch landed; the returned object literal did not. Hazards still call the allocating wrappers.
14. **Verification was a feel checklist, not a matrix.** Owner requirements were not mapped to sections, automated tests, and human checks. There was no couch loop (tune JSON, A/B, feel notes, bad-moment replay).
15. **No stop list or risk register with owners.** Agents could regenerate golden hashes, edit `main.ts` in parallel, ship 7-row boxes, or “fix” feel with centreing.

Also folded in: keep hop 4.05 / 26 g, tiers 54/108/168 at `mt=1`, rescue 146 ticks, Drift-implies-gas, Auto-gas default off, Rally as the first heat, Evergreen legacy, `?gp=0`. Compiled glide/level-1 starts at s=646, not 640; glide test still lands. Water drift charge ×0.90 is specified and unimplemented.

## (b) What changed

- Status set to **v6 FINAL**. One-screen executive summary: what, how, current state, order, proof, MVP cut.
- Implementation snapshot matches the live tree, including uncommitted Wave 2/3 and the current green suite. Required fixes are listed separately from passing tests.
- Plan text updated to compiled truth: lap line s=0, widths 9–22 m, switchback heights, `coinChunks`, zone bits, `statsFor(seat, klass)`, scratch `project`, mixSample `u < 0.5`, launch level from s=646.
- **§C11** is one ordered contract checklist with a working-tree status table (family keys and assist arrays already in; round-3 unions still pending). Adds scratch fields and `waterCharge`.
- **§5.2** keeps the integer MVP item table. MVP-S now also owns 28 box pickups and 56 coins.
- **§15** rewritten as a playbook from current state: 1R → 1C → 2R → MVP-S → MVP-I → later waves. Per-task briefs, checkpoints, stop list.
- Restored the full §1B reader inventory, §14 tuning keys, and §17 extrapolation paragraphs so numbers were not dropped in the trim.
- **§19** consistency ledger (64 resolved conflicts). **§20** top 20 risks. **§21** verification matrix. **§22** playtest loop.
- Required code fixes flagged, not silently absorbed: missing-gas auto-accel, 28 vs 7 boxes, cloneable scratch, wrap window, flyover auto-step, water charge, 40 ms bench gate, allocating `at`/`corridor`.

## (c) Open risks

- Host/pad/view are still unwired. The owner cannot play Falls until MVP-I, even though the headless 3-lap tape finishes.
- Missing-gas auto-accel and 7-row boxes are latent until items and keyboard land. Wave 2R and MVP-S must add tests before MVP-I.
- 10k projection still flakes the 20 ms gate (45.7 ms on one full run). Wave 1R raises the gate to 40 ms; correctness tests stay tight.
- Uncommitted Wave 2/3 can still move under other agents. Adopters re-read the files; they do not start over.
- Wave 1C must append enums. Inserting `salmon`/`pie` in the middle would reshuffle codec indices.
- `hashTune` already changed in the working tree because family keys landed. No ranked GP records exist yet; freeze the hash after original-item keys.
- Launch deck compiled 6 m late (s=646). Leave pins unless the owner reports a fall-through at 640–646.
- MVP greybox can look cheap on a TV. Owner couch after MVP-I decides whether Wave 5 art is the next spend.
- Picnic Kid heats, tilt, and Drift School stay after MVP. A 6-year-old is not the first tester of the Rally build.
- 4-way split + water + glide is still unmeasured on the MacBook. Greybox first; drop rain/mist before landmarks.
- Owner feel notes can conflict (kid wants assist, adult wants none). Assists stay per-seat.
- Golden hashes remain the hard stop. A red golden test is never “fixed” by regenerating the file.
