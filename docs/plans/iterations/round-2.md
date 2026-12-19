# Round 2 — software architecture, determinism, performance, zero-regression

Lens: principal-engineer integration safety. Plan: `docs/plans/GRAND-PRIX.md` rewritten from v2 to v3.

Verified against the live tree on `feature/grand-prix-showcase`, including `apps/host/main.ts` (`configured` 122–126, `sendView` 175–186, `render` 188–194, `send` 528–592, `fresh` 597–611, `listen` 709–819, `begin` 862–947, `countIn` 961–981, `hud` 1276–1380, `frame` 1385–1567), plus replay, trial, broadcast, audio, music, setup, cup, sim, view, pad, contracts, routes, studio, `tests/integration.test.ts`, Vite, tsconfig, package.json. `npm run check` currently reports **182** vitest cases.

## (a) Top 15 problems found in v2

1. **The compatibility bridge was treated as a silent adapter.** v2 claimed `ordered()` / `rank()`, HUD percent, music lift and audio landmarks would work “without edits” if `stepGp` wrote `k.s` / `k.x`. That is false. HUD uses `k.s / LENGTH` (`main.ts:547`, `:1325`, `:1379`), music lifts at `LENGTH * 0.72` (`music.ts:77-79`), audio landmarks walk `k.s` (`audio.ts:151`), broadcast percent and “m to go” use `LENGTH` (`broadcast.ts:201`, `:316`), copilot uses `LENGTH` and `pose` (`copilot.ts:20-31`), pad HUD uses `driver.s / length` (`pad/hud.ts:69`, `camera.ts:310`). Unwrapped 3-lap `s` against a one-lap `LENGTH` silently lies.

2. **`setRoute(null)` for Falls would render Snow Circuit.** `LENGTH`, `course` and `giftRows` are module mutables (`sim/index.ts:17-41`). `districtOf(null)` returns `'snow'` (`view/district.ts:7-8`) and `Track` then builds the stadium (`view/index.ts:85-142`). v2 never specified a GP session object, so a Falls load that is “not a RaceRoute” falls through to the default loop.

3. **The 8 KiB wire cap was ignored.** Remote frames are capped at 8 KiB (`apps/lan/bridge.ts:28`). Arena tests assert `JSON.stringify(view) < 8192` (`arena.test.ts:410`). Current road snapshots are ~1066 bytes. `sendView` broadcasts the live `Race` (`main.ts:175-186`, `:1555-1557`). A full `race.gp` with karts, projectiles and tune cannot ship. v2 said phones already interpolate world poses; road-race phones interpolate `s,x,v,turn` (`pad/camera.ts:21-31`). Only arena interpolates world pose (`pad/camera.ts:46-74`).

4. **Course packets cannot carry Falls.** `coursePackets` / `courseReceiver` require `parseRaceRoute` (`contracts/course.ts:5-42`). A GP track is not a `RaceRoute`. Sending it would fail the receiver; sending `null` would make the phone `setRoute(null)` and draw Snow Circuit.

5. **Trial ghosts cannot store GP poses.** `trial.ts:6-18` clamps samples to `s ≤ 6001` and `x ∈ [-5, 5]`. Falls roads are 16–24 m wide and 3-lap unwrapped `s` is a different format. `ghost.ts:112` places the ghost with `pose(trace.s, trace.x)`. Editing `trial.ts` would risk the 1-lap trial suite.

6. **GP countdown stayed on the wall clock.** v2 §4.11 and §11 kept `performance.now()` 3-2-1 (`main.ts:961-981`, `:1406-1421`) and tried to record gas for rocket start. Pause, frame drops and `needsNeutral` (`main.ts:1572-1579`) then desynchronise the rocket window. Round 1 already flagged this; v2 did not move the GP countdown into sim ticks.

7. **No frozen TypeScript contracts or public signatures.** Parallel Grok agents cannot build `physics.ts` against a prose `GpKart` sketch. v2 listed files, not `initGp` / `stepGp` / `project` / `compactGpView` signatures, tick order, or hash inputs.

8. **Track projection was a sentence.** Falls puts a glide deck over a gorge, a riverbed under a bridge, and a trestle over a creek. A 2D nearest-sample search will snap karts to the wrong ribbon. v2 had no window, no `level`, no y-weight, no sample-index continuity.

9. **The 240 s hard limit would DNF a family 3-lap heat.** `createRace` uses `HARD_LIMIT_MS = 240_000` (`sim/index.ts:74-75`, `:101`). After `setRoute(null)`, `LENGTH` is 320, so the deadline stays 240 s. Picnic target is 58 s × 3 plus a slow last place. GP must overwrite `race.deadline` without editing `createRace`.

10. **Host input plumbing drops GP verbs.** `listen()` stores only `{steer, brake, use}` (`main.ts:788`) and ignores `use` while braking (`main.ts:785-786`). GP needs gas, drift, look, pitch, itemHold, and brake+item back-fire. `needsNeutral` only checks steer/brake (`main.ts:780-783`). Keyboard Space is brake on legacy test drive (`main.ts:1449`, coach `:971`); v2 remapped Space to drift without a GP-only branch.

11. **Falls would be named and scored as Snow Circuit.** `course?.name || 'Snow Circuit'` appears at `main.ts:159`, `:537`, `:1523`. `song()` falls back to the Snow theme (`songbook.ts:256-257`). Cup begin hashes `JSON.stringify(course)` (`main.ts:884-888`); with `course === null` that hash is the hash of `null`. Trial keys do the same (`main.ts:918-929`).

12. **No golden hashes, kill switch, or bounded edit list.** v2 said “existing tests stay green” and listed a few host files. It did not freeze which legacy files may change, the maximum shape of each edit, a `?gp=0` switch, or a pre-change state hash for every current course.

13. **No performance, GC, or snapshot budgets.** v2 had no `stepGp` time cap, no draw-call/triangle budget for 4-way split, no compact view codec, and no ban on per-tick allocations. Arena is statically imported (`view/index.ts:5`); copying that pattern would put Falls meshes in every host/pad load.

14. **View/audio were allowed to infer events.** Replay, HUD and audio today watch field deltas (`main.ts:1491-1502`, `audio.ts:151-177`). v2 never required a `GpEvent` queue, so a skipped render frame would drop hop/land/boost cues, and two agents could disagree about when a lap banner fires.

15. **Several cited line numbers and claims were wrong or incomplete.** `listen` is 709–819, not 714–797. Drift handling is `skill.ts:205-234`, not 201–234. `countIn` is 961–981. Phone cameras do not interpolate road-race world poses. `song()` / postcard / cards maps have no `falls` key. Surprise-me (`setup.ts:251-254`) would eventually pick Falls at random and break the “legacy until selected” rule if the card is added carelessly.

Also verified and folded in: `replay.ts:95` stops capturing after the first finish on non-arena races; `replay.ts:217` labels `LENGTH - focus.s`; `giftRows` empty on trials (`setRoute(..., mode !== 'trial')` at `main.ts:221`); passport `stops` has no `falls` (`passport.ts:6-13`) so `finish('falls')` is already a no-op; cup `freezeHeat` only needs `k.finish` (`sim/cup.ts:147-166`); `createRace` grid `x` uses 2.15 m lanes sized for `HALF = 5`.

## (b) Changes

- Status set to v3. Added **Engine contract (frozen after round 2; changes must be additive)** with `Race.gp`, `Input`/`Status`, `GpTrack`/`GpSample`, `GpKart`, `GpProjectile`, `GpEvent`, `GpState`, `GpTune` pointer, compact `GpView`, public signatures, tick order, hash, host step branch, and 180-tick GP countdown.
- Replaced the silent bridge with a crash-net bridge plus **§1B reader inventory**: every host/view/pad path that reads `s`/`x`/`LENGTH`/`course`/`giftRows`, with bridge / branch / disabled.
- GP session is `setGpTrack`, never a fake `RaceRoute`. `LENGTH` stays 320 during GP; readers use `raceSpan` / `progress01`.
- Track compiler, windowed y-aware projection, multi-level `hintLevel`, variable-width corridor.
- Determinism: fixed order, `gpSample`, lint grep, quantized `hashGp`, `liveTune` exclusion, sim-tick countdown.
- Performance budgets: 0.30 ms sim, split-screen draw/tri/fog, phone adaptive camera, 7500-byte snapshot, zero hot-loop allocs.
- Zero-regression: kill switch, golden hashes first, CI gate including existing e2e, exact editable-file table, lazy `import()` so GP is not in the default bundle.
- Agent-proof waves, dependency graph, per-module acceptance tests. Only the Wave 5 integrator edits `main.ts`, `view/index.ts`, and pad files.
- Game-design numbers from v2 / round 1 kept: hop 4.05 / 26 g, tiers 54/108/168, rocket windows, item table, camera table, rescue 146 ticks, coin 0.35% vmax, shell speeds, feel checklist.
- Technical design corrections only where v2 was wrong: GP countdown in sim ticks; phone interpolation of `GpView`; music lift on leader lap 3; Space=drift only on GP; brake+item allowed only on GP; GP deadline 420 s / 90 s grace; Falls excluded from Surprise until Phase 6; legacy trial file untouched.

## (c) Open risks

- Golden hashes must land before any other implementation commit; regenerating them later would hide a regression.
- `Math.sin` / `Math.hypot` can differ by 1 ulp across JS engines. Hashing quantizes to 1e-3 m, but a checkpoint exactly on a boundary still needs the half-open crossing test.
- Compact snapshot bitfields assume Falls authors ≤ 32 boxes and ≤ 64 coins. A later course that exceeds that must add chunks additively.
- Multi-level projection y-weight 2.4 is a starting constant; a kart falling through the glide deck onto the gorge floor needs a couch test.
- 0.30 ms `stepGp` may fail on a slow CI VM; keep the MacBook as the budget machine and record CI separately.
- Lazy-load of GP view on phones depends on `Status.engine`; an old cached pad bundle talking to a new host must keep working on legacy courses (additive status fields).
- Integrator wave is a serial bottleneck. If Wave 5 is split, two agents will collide on `main.ts`.
- Picnic 3-lap + items + rescues can still approach the 420 s deadline; confirm on a real kid run.
- Tuning panel `liveTune` must never leak into cup IndexedDB; cup schema is unchanged and will not store a tune hash unless a later additive field is planned.
- Later lenses (netcode jitter, course art, accessibility) still need their own passes.
