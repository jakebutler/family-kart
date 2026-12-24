# Family Kart Grand Prix — master plan

Status: v6 FINAL (round-5, execution / verification / bulletproofing), with a post-MVP-I status note in the executive summary. Iterations are logged in `docs/plans/iterations/`.

Hard rule: nothing that works today may break. Legacy road races, balloon battle, cups, trials, replays, Track Studio, remote relay, the original 182 vitest cases, golden hashes, and every Playwright suite in `tests/*.mjs` stay green.

---

## Executive summary (one screen)

**What.** A Mario Kart-style Grand Prix inside Family Kart: real heading and slip, hop-drift with blue/orange/purple mini-turbos, tricks, gliding, underwater driving, item roulette (shells, lightning, star, plus family originals), three laps, final-lap music. Showcase course: **Snoqualmie Falls Grand Prix** (`falls`), 3 × 1200 m. Six other courses remake later. Evergreen Rally stays the legacy Snoqualmie track.

**How.** A second 60 Hz world-space engine on `race.gp`, same branch pattern as balloon battle. Host Mac runs the sim. iPhones are controllers. TV is split-screen. Legacy courses never set `race.gp`. Kill switch: `?gp=0` or `localStorage kart:gp=0`.

**Where we are (19 Dec 2026, after MVP-I).** Waves 0, 1, 2, 3, 1R, 1C, 2R, MVP-S and MVP-I are committed (`0aedac5`). Falls is selectable in Single player and Race, drivable with keyboard or a phone (GAS, DRIFT, BRAKE, ITEM, Auto gas and Tilt switches), with 3 CPU rivals, the MVP items, 28 boxes, 56 coins, hazards, HUD and the `T` tune panel. Rendering is the `packages/view/gp` world (pass 2), previewable in `node tools/gp-lab.mjs` → `GP-Lab.html`. Gates: `npm run check` 295/295, golden hashes unchanged, `tests/gp-live.mjs` plus the legacy `e2e`, `e2e:extras`, `pad-steering`, `solo-live`, `setup-live`, `battle-live` and `cup-live` suites all pass. Deferred from MVP-I: GP cup, trial and replay; flyover and podium; phone climb during glide; Picnic assists UI; remaining items and hazards; weather; garage parts. Next: the owner's couch playtest (§22), then Wave 4. The rest of this section records the state at the round-5 freeze.

**Falls rebuild (22 Dec 2026).** The Falls route, driving, flight, swimming, hazards and renderer were rebuilt on `claude/modest-fermi-2jto48`. §1F, §2.5, §2.9, §4.6, §4.7, §6, §8 and Appendix B describe the rebuilt course. Where an older section (including §8.2 to §8.5 of earlier revisions, §15 and §19) names a station from the 1150 m route, `packages/gp/courses/falls.ts` wins.

**State at the round-5 freeze.** Wave 0 (`0062bbc`) and Wave 1 (`eea70f0`) are committed. The working tree already has `physics.ts`, `drift.ts`, `hazards.ts`, `race.ts`, `testing.ts`, empty `items.ts`, family tune keys, and `GpInit` assist arrays. `npx vitest run`: **260** cases. A quiet full run was **260/260**. An earlier full run failed only the 10k projection bench (45.7 ms vs 20 ms); isolated, that bench is ~19–24 ms. Physics, drift, hazards, and the 3-lap scripted finish are green (scripted GP times 146.9–158.4 s). The owner still cannot drive Falls: host, pad, view, items, and `gpBot` are unwired. `gpAllowed()` is unused. Selecting `falls` is not a lobby path.

**Order from here.**

1. Wave 1R — residual track safety (`at`/`corridor` still return new objects; bench gate 40 ms).
2. Wave 1C — one additive contract pass. Skip keys already in the working tree.
3. Wave 2R — residual sim fixes that tests do not yet catch (missing `gas` auto-accelerates; wrap window; flyover auto-step; scratch not in `GpState`; water charge ×0.90).
4. Wave MVP-S — 28 box pickups, 56 coins, MVP item set, `gpBot` that finishes 3 laps.
5. **Wave MVP-I** — keyboard + phone Gas/Drift, greybox Falls, HUD, 3 CPUs, train/logs/salmon, tune panel. First build the owner plays.
6. Later showcase waves — remaining items/hazards, tilt, Drift School, flyover/podium, full visual bible.
7. Extrapolate six courses. Evergreen stays legacy.

**How we know it works.** `tests/legacy-golden.test.ts` hashes stay frozen. `tests/gp-*.test.ts` lock hop 0.32 m, tiers 54/108/168 at `mt=1`, rescue 146 ticks, countdown 180, 3-lap `k.next===12`. Worst-case GP snapshot < 7500 bytes. Owner couch loop: tune JSON export/import, quick restart, feel notes (§22). Feel checklist §13 and Family checklist §13B. `?gp=0` still loads Snow Circuit.

**MVP cut (first playable tonight).** Drivable Falls, real physics, gas/brake/drift/hop/mini-turbo, glide, underwater, ramps, walls, rescue, 3 laps, 3 CPU rivals, items acorn/peel/bouncer/seeker/mushroom/star/bolt/jay/salmon/pie, 28 boxes + 56 coins, hazards train+logs+salmon, readable greybox + depot/falls/water, keyboard + phone Gas/Drift with Auto-gas switch, HUD, countdown, tune export/import, quick restart. Flow ceremony, podium, tilt, garage, weather, remaining items/hazards, Drift School: later.

**Default heat.** Rally (100cc), 3 laps, ~2:00–2:30 clean. Grand Prix class is the signature 150cc tune. Picnic for youngest kids after MVP.

---

## Implementation snapshot (live tree, 19 Dec 2026)

Branch `feature/grand-prix-showcase`. Commits: `dedb909` golden hashes, `0062bbc` Wave 0, `eea70f0` Wave 1, `446b742` plan round 4.

| Landed              | Path                                                        | Notes vs v5 plan                                                                                                                                                                                                                                                                     |
| ------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Golden hashes       | `tests/legacy-golden.test.ts`                               | snow `fced18bf`, rosemary `b9e5b296`, lindsay `e5148a25`, francisco `3746f2ad`, segundo `71fefe0d`, snoqualmie `b3dc4b67`, longbeach `969da7af`, battle `d6d7f72a`, plus `:classic` variants. Do not regenerate.                                                                     |
| Types / hash / tune | `packages/gp/types.ts`, `hash.ts`, `tune.ts`                | Committed Wave 0 is the round-2 freeze. Working tree already has the 12 family tune keys and optional `GpInit`/`GpState` assist arrays. Round-3 unions, kart timers, original-item tune keys, `Input.tilt/climb`, and `Status.gp.leaderLap` are still absent. §C11 is the checklist. |
| Kill switch         | `apps/host/gp-flag.ts`                                      | `gpAllowed()`. Host does not call it yet.                                                                                                                                                                                                                                            |
| Contracts           | `packages/contracts/index.ts`                               | `Input` gas/drift/pitch/itemHold; `Status.engine/courseKey/gp`. `Status.gp` lacks `leaderLap`/`weather`.                                                                                                                                                                             |
| Race attachment     | `packages/sim/index.ts`                                     | `gp?: GpState` only.                                                                                                                                                                                                                                                                 |
| Track               | `packages/gp/track.ts`, `session.ts`, `courses/falls.ts`    | 575 samples, lap 1150, hash `e6b140c2` (will change if pins change).                                                                                                                                                                                                                 |
| Stats               | `packages/gp/stats.ts`                                      | `statsFor(seat, klass = 'gp')`.                                                                                                                                                                                                                                                      |
| Codec               | `packages/gp/view-codec.ts`                                 | `coinChunks` when coins > 32. Falls authors 56 coins. `gp.boxes` is **7 row states**, so `view.boxes` currently packs 7 bits.                                                                                                                                                        |
| Tests               | `tests/gp-*.test.ts`, `legacy-golden`, `gp-lint`, `gp-core` | Working-tree suite is **260** vitest cases. Original 182 remain.                                                                                                                                                                                                                     |

**Compiled Falls (authoritative stations).** Start y=0.00 at s=0. Widths match §8 within 0.5 m at named stations. Switchback y=23.29 at s=640, y=24.04 at s=650 (launch deck). Compiled glide/level-1 samples begin at **s=646**, not 640: pin-hold plus `mixSample` (`u < 0.5`) delay the deck by 6 m. Landing level 0 begins at **s=762**. Checkpoints: `{s:0, arm}`, `{280, split}`, `{560, split}`, `{860, split}`, `{s:0, lap}`. 7 box rows × 4 lanes = 28 pickups, 56 coins, 29 respawns (every 40 m), 13 hazards, 9 intro shots, 159 pins. Min centreline radius 16.03 m. Max grade 0.176 off ramp/glide (limit 0.18); 0.247 on ramp/glide. Seam between last and first sample is 2.000 m.

**Required code fixes (do not skip).** See Wave 1R and Wave 2R in §15. Plan text below matches the code unless a fix is flagged.

**Not on the committed branch.** Host, pad, view GP mesh, `ai.ts`, and a working item sim. Selecting `falls` is not wired. The owner still cannot drive Falls.

**Working tree at plan freeze (uncommitted, in flight).** Adopt `physics.ts`, `drift.ts`, `hazards.ts`, `race.ts`, `testing.ts`, empty `items.ts`, family tune keys, `GpInit` assist arrays, and matching `tests/gp-*.test.ts`. Do not start a second implementation.

Green at this freeze, keep them green: hop 0.32 m, grass cap, rail bounce, 600-tick finite, water cap, glide to the far road, rescue onto road + `resets`, purple/blue/orange mini-turbo, landing-buffered mini-turbo, countdown 180, rocket windows, auto-gas no burnout, `hashGp` identity, 3-lap scripted finish (`k.next===12`, times ~147–158 s), hazard suite, golden hashes. `race.ts` already treats the lap line as s=0 (`CHECKS = [0, 280, 560, 860]`). Physics already passes per-seat `out` into `project()`. `at()` / `corridor()` write internal scratch, then still return a new object. `items.ts` is an empty stub. `ai.ts` does not exist.

**Required fixes before MVP-I** (tests currently miss these):

- GP `fillDrive`: missing `input.gas` becomes `!brake` (legacy auto-gas). Countdown already treats missing gas as false. Race ticks must match: missing gas is false unless that seat’s `autoGas` is on.
- `crossForward` wrap uses `prev > lap * 0.55 && now < lap * 0.45`. Plan window is `oldWrap > lapLength * 0.5 && wrapS < 2`. Tighten unless a legal tape needs more; the current 3-lap tape already finishes.
- `stepGp` increments `flowTick` and `race.tick` for every non-race, non-countdown flow. Restore §C7: host does not step flyover/sting.
- `initGp` builds **7** `GpBoxState` rows. Item boxes are 28 pickups. Expand to 28 states (row-major: row 0 lanes 0–3, …). Codec packs those 28 bits. `applyGpView` must use pickup count, not `track.boxes.length`.
- Drift/physics scratch (`pendingMt`, `hopCool`, `launched`, `ringMask`, `rescueAge`, `wallPin`, `offWrong`, `slipHold`, `spinLeft`, `squashLeft`) lives in module arrays, not `GpState`. Headless tests pass because `initGp` resets scratch. `structuredClone(race)` and a mid-race replay lose landing-buffer and hop cooldown. Move the fields onto `GpKart` (optional, missing ⇒ 0) or a `GpState.scratch` blob before host replay. Hash them in the Wave 1C append.
- `at()` / `corridor()` still allocate. Wave 1R.
- 10k projection gate 20 ms flakes under full-suite load. Wave 1R raises the gate to 40 ms.

---

## 0. Design north star (race feel)

A Grand Prix heat must feel like a Mario Kart race with the sound off: hop and snap into a drift, sparks climb blue → orange → purple, a trick pops on a ramp, the camera leans into the slide, FOV kicks on boost, items spin in a roulette, last lap lifts the music. Young kids still finish. Adults still have a skill ceiling (hop timing, counter-steer, trick window, rocket start, trailing a shell, brake-drift on Dash).

Reference grammar only: Mario Kart 8 Deluxe (150cc) and Mario Kart World (hop, glide, water, spectacle). Never Nintendo assets, names, or melodies.

Feel pillars, in priority order:

1. **The kart is a toy with weight.** Hop, lean, squash on land, bounce off walls, shove lighter karts. Inputs read on the same tick.
2. **Drift is the skill.** Hop → snap → hold → spark tier → release whoosh. Counter-steer aims the slide.
3. **Speed is staged.** Picnic teaches, Rally races, Grand Prix is the signature, Dash asks for brake-drift. Camera, FOV, engine pitch and speed lines sell every stage.
4. **Items remix the pack.** Position-weighted tables, trailing shields, Jay spectacle, star music, lightning shrink.
5. **The race is a show.** Flyover, sting, Ranger countdown, lap banners, final-lap jingle, finish, podium, award. Driving sits inside that ceremony. Ceremony is post-MVP.

Player-facing class names: **Picnic / Rally / Grand Prix / Dash**. Type ids: `picnic` / `rally` / `gp` / `dash`. CPU skill stays today’s Family / Standard / Expert (`easy` / `normal` / `hard`). Assist presets: **Kid / Family / Racer**.

---

## 1. Architecture decision

### 1.1 Why a new engine

The current race engine stores `s`, lateral `x` clamped to ±5 m (`HALF` at `packages/sim/index.ts:19`), speed and smoothed steer. A centering term pulls the kart to the middle every tick (`packages/sim/index.ts:219-229`). That cannot express heading, slip, spin-outs, offroad, walls, jumps, gliding or water.

Today's "drift" is a corner-charge meter (`packages/sim/skill.ts:205-234`). PLAY.md teaches "steer into a bend and let go on gold." Grand Prix replaces that grammar on GP courses only. Legacy courses keep the gold-meter so existing tests, trials and muscle memory stay intact.

`LENGTH`, `gates`, `giftRows` and `course` are module-level mutables (`packages/sim/index.ts:17-24`, written only by `setRoute` at `:30-41`). `setRoute(null)` leaves `LENGTH === 320`, `course === null`. The legacy `Track` constructor then builds Snow Circuit (`packages/view/index.ts:61`, `districtOf(null) === 'snow'`). GP must never construct that stadium path.

### 1.2 Pattern to copy: the arena precedent, with three corrections

Balloon battle already runs a world-space engine beside the road engine (`race.arena`, `main.ts:1480-1482`, `view/index.ts:221-228`). GP uses `race.gp` and does **not** copy three arena shortcuts:

1. Arena snapshots the whole `Race` at 12 Hz. GP sends a compact view (§1F, §C5).
2. Arena is statically imported (`view/index.ts:5`). GP view and sim load only when `falls` is selected (§1G).
3. Arena still writes legacy `Kart` fields. GP does the same as a crash net. Every host/view/pad reader of `s/x/LENGTH/course/giftRows` is listed in §1B.

### 1.3 Module layout

| Path                           | Responsibility                                      | Status                              |
| ------------------------------ | --------------------------------------------------- | ----------------------------------- |
| `packages/gp/types.ts`         | Contracts. No tick functions.                       | Wave 0; additives in Wave 1C        |
| `packages/gp/hash.ts`          | `gpSample`, `hashGp`, `hashTune`                    | Wave 0                              |
| `packages/gp/tune.ts`          | `DEFAULT_TUNE`, `clampTune`, `TUNE_SPEC`            | Wave 0; family keys in working tree |
| `packages/gp/track.ts`         | Compiler, projection, corridor, `at()`              | Wave 1; Wave 1R fixes               |
| `packages/gp/session.ts`       | Process-local `currentTrack`                        | Wave 1                              |
| `packages/gp/stats.ts`         | `statsFor(seat, klass)`                             | Wave 1                              |
| `packages/gp/view-codec.ts`    | `compactGpView`, `applyGpView`                      | Wave 1; 28 box bits in MVP-S        |
| `packages/gp/courses/falls.ts` | Showcase authoring                                  | Wave 1                              |
| `packages/gp/physics.ts`       | Ground, air, glide, water, walls, contacts, hop     | Wave 2 in flight; Wave 2R fixes     |
| `packages/gp/drift.ts`         | Hop-drift, snap, charge, mini-turbo, tricks, rocket | Wave 2 in flight; tests green       |
| `packages/gp/hazards.ts`       | Scripted NPC hazards                                | Wave 2 in flight; tests green       |
| `packages/gp/race.ts`          | `initGp`, `stepGp`, laps, rescue, finish            | Wave 3 in flight; 3-lap tape green  |
| `packages/gp/items.ts`         | Boxes, roulette, projectiles                        | stub; Wave MVP-S                    |
| `packages/gp/ai.ts`            | `gpBot`                                             | missing; Wave MVP-S                 |
| `packages/view/gp/*.ts`        | Course mesh, water, camera, FX                      | Wave MVP-I greybox                  |
| `apps/host/gp-*.ts`            | HUD, flow, tune, audio, trial                       | Wave MVP-I subset                   |
| `apps/host/gp-flag.ts`         | Kill switch                                         | Wave 0; unwired                     |

`packages/gp` must not import Three.js, DOM, `apps/*`, or `packages/view`. `packages/view/gp` may import `packages/gp` types and `session`, never `stepGp`.

### 1.4 Session, not `setRoute`

Selecting `falls`:

1. `setRoute(null, false)` so legacy gifts stay off.
2. `setGpTrack(compileTrack(fallsCourse))`.
3. Construct the view only after `gpTrack()` is set. `Track` constructor, if `gpTrack()`, dynamic-imports `packages/view/gp` and **returns before** the stadium/`buildCourse` path.

Leaving `falls` or entering battle: `setGpTrack(null)` then the existing `setRoute(...)`.

`LENGTH` stays 320 during a GP heat. GP code never reads `LENGTH` except `raceSpan`’s legacy fallback. Every host reader uses `raceSpan(race)`.

### 1.5 Compatibility bridge (crash net)

`stepGp` writes legacy `Kart` fields every tick:

- `k.s` = unwrapped race progress: armed ? `(lap - 1) * lapLength + wrapS` : `GRID_S` (−4).
- `k.x` = lateral offset, **unclamped to HALF**. Falls full road widths are 9–22 m.
- `k.v` = `hypot(vel.x, vel.z)`.
- `k.turn` = smoothed steer in `[-1, 1]`.
- `k.next` starts at −1, arms to 0 at the start line. Falls: 4 marks per lap × 3 laps ⇒ finish writes `k.next = 12` and `k.finish` in ms. Marks per lap: split 280, split 560, split 860, lap line at **s=0**.
- `k.finish` in ms, `k.retired`, `k.resets`.
- `k.gift` stays `grantState()` zeros. `k.drift` stays unset.

`ordered()` / `rank()` work only if `k.next` and `k.s` are written as above. HUD percent, music lift, audio landmarks, copilot, trial ghosts, replay labels, broadcast minimap and phone percent do **not** work from the bridge. §1B is mandatory.

GP never calls legacy `crossing()`, `recover()`, `drive()`, `step()`, `checkGifts()`, or `bumpers()`.

`raceSpan(r) = r.gp ? r.gp.laps * r.gp.lapLength : LENGTH`. Showcase: 3 × 1150 = 3450 m.

Deadline: `initGp` **overwrites** `race.deadline` to `420_000` and uses a 90 s grace after the first `k.finish`. Legacy `createRace` is not edited.

### 1.6 What stays on the legacy engine

Snow Circuit, Rosemary Run, Citrus Crossing, Japantown Dash, Jetstream Junction, Evergreen Rally, Retro Row, Studio tracks, balloon battle, current cups and trials: unchanged until Phase 7 opt-in. Selecting **Snoqualmie Falls Grand Prix** (`falls`) is the only way into GP until extrapolation. Evergreen Rally (`snoqualmie`) is never rewritten.

---

## Engine contract (frozen after round 2; later changes additive)

Anything in this section is the parallel-agent API. Later rounds may **add** optional fields and new event kinds. They may not rename, remove, or change the meaning of a field, a listed signature, tick order, hash input, or bridge semantics.

**Live source of truth for landed types:** `packages/gp/types.ts`. The sketches below match that file plus already-landed Wave 1 signatures. Pending additives are listed only in §C11 so implementers apply them in one pass.

### C1. Race attachment

`packages/sim/index.ts` already has `gp?: import('../gp/types').GpState`. No other edit to this file. `createRace` never sets `gp`. Host `configured()` calls `initGp` after `createRace` when the session is GP.

### C2. Input and wire (landed, additive)

Landed on `Input`: `gas?`, `drift?`, `pitch?`, `itemHold?`. Landed on `controls` zod: the same optional keys. Landed on `Status`: `engine?: 'road'|'arena'|'gp'`, `courseKey?`, `gp?: { lap, laps, coins, item, itemCount, roulette, spark, wrongWay }`.

Missing `gas` still means auto-gas for **legacy** engines. GP pads always send `gas` explicitly. **Required fix:** GP `fillDrive` currently treats missing `gas` as `!brake`. After Wave 2R, missing `gas` on a GP tick is false unless `autoGas[seat]` is true.

Pending C2 fields: §C11 (`tilt`, `climb`, `Status.gp.leaderLap/weather/coach/assist/layout`).

Legacy `listen()` still stores `{steer, brake, use}` and ignores `use` while braking. GP host work (MVP integrator) must copy gas/drift/pitch/itemHold, accept brake+item, and extend `needsNeutral` with `!gas && !drift`.

### C3. Track format (landed)

Live types match Wave 1. Zone bits (`packages/gp/types.ts` `GP_ZONE`):

| Flag     | Bit |
| -------- | --- |
| ramp     | 1   |
| glide    | 2   |
| water    | 4   |
| fall     | 8   |
| pad      | 16  |
| updraft  | 32  |
| ring     | 64  |
| shortcut | 128 |
| photo    | 256 |

`GpCourse.key` is `string` (Falls uses `'falls'`). `GpState.key` stays the literal `'falls'` until extrapolation widens it additively.

Sample spacing 2.0 m. `samples.length === 575`. `samples.length * 2 === lapLength`. `samples[0]` is the start pose at `(0, 0, 0)`. The last sample sits 2.0 m before the first; the loop is closed by the segment from sample 574 to sample 0.

Falls checkpoints, as authored:

```
{ s: 0, kind: 'arm' }
{ s: 280, kind: 'split' }
{ s: 560, kind: 'split' }
{ s: 860, kind: 'split' }
{ s: 0, kind: 'lap' }
```

The lap line is **s=0**, the same station as arm. There is no checkpoint at s=1150. Crossing s=0 forward after the three splits increments the lap (or finishes on lap 3).

### C4. Kart, projectile, event, state (landed = round-2 freeze)

Live `GpItemId` / `GP_ITEMS`: `acorn`, `peel`, `bouncer`, `triplePeel`, `tripleBouncer`, `seeker`, `tripleSeeker`, `mushroom`, `tripleMushroom`, `bubble`, `horn`, `jay`, `star`, `bolt`, `bill`, `fake`.

Live `GpMode`: `ground|air|glide|spin|squash|rescue|bullet`.

Live projectile kinds: `bouncer|seeker|jay|peel|fake|horn`.

Live events: hop, land, snap, spark, tier, mt, trick, trickLand, pad, slipCharge, slipFire, rocket, burnout, wall, scrape, bump, coin, box, roulette, rouletteStop, itemFire, bounce, explode, horn, bolt, shrink, starOn, starOff, jay, rescue, wrongWay, lap, finalLap, spin, squash, waterIn, waterOut, glideOn, glideOff, fall, finish.

Live hazards: train, log, elk, bigfoot, salmon, curtain, pinecone, eagle, ranger, flume, drone.

Committed `GpInit`: `klass`, `laps`, `hazards`, `tune`, `liveTune`, `assists`, `autoGas`. Working tree also has optional `driftAssist`, `autoItem`, `wallSoft`, `rescueFast`, `seatClass`, `school`, `parts`.

Pending C4 members: §C11.

Preallocate: `karts` length = roster, `projectiles` capacity 40, `events` capacity 64, `coins` length = authored coin count (Falls 56). **Box states:** authored rows stay 7; runtime pickups are 28 (Wave MVP-S). Until that lands, `initGp` writes 7 row cools.

### C5. Compact phone / director snapshot (landed)

`GpView` fields: `t`, `tick`, `flow`, `karts` (≤4 × 14 numbers), `proj` (≤40), `boxes` (32-bit), `coins` (low 32 coin bits), optional `coinChunks` when `coins.length > 32` (Falls 56 coins ⇒ 2 chunks), `events` ≤16.

Hard cap: `JSON.stringify(gpViewMsg).length < 7500`. Hazards are pure functions of tick, not in the snapshot.

`applyGpView(base, view, track)` accepts `track: GpTrack | null`.

Course geometry is **not** shipped as `coursePackets`. Phones read `Status.engine === 'gp'` and `Status.courseKey === 'falls'` and load the local Falls mesh.

**Box bits after MVP-S:** 28 pickup bits in `view.boxes`. Today the field packs 7 row bits. Codec tests that only check JSON size stay green either way; MVP-S adds a 28-bit live-box assertion.

### C6. Public function signatures

Landed:

```ts
gpSample(seed, seat, channel): number
hashTune(tune): string
hashGp(race): string
hashStr(s): string
compileTrack(course): GpTrack
project(track, x, y, z, hintI, hintLevel, out?: GpHit): GpHit
  // default out is a module scratch hit; copy before the next project() call
at(track, s, lateral?): { x,y,z, tx,ty,tz, yaw, pitch, bank, leftW, rightW, i, level }
  // Wave 1R must add an out-param or scratch; current at() allocates
groundHeight(track, hit): number
corridor(track, s): { left, right, leftShoulder, rightShoulder, wallL, wallR }
  // Wave 1R must stop allocating
segmentIndex(track, s): number
setGpTrack(track | null): void
gpTrack(): GpTrack | null
defaultTune(): GpTune
clampTune(tune): GpTune
statsFor(seat, klass = 'gp'): GpStats
classScale(klass): { vmax, grip, accel }
compactGpView(race): GpView
applyGpView(base, view, track | null): Race
buildGpViewMsg(race, epoch): GpViewMsg
fallsCourse: GpCourse
hazardPose(track, tick, hazardsOn): GpHazardPose[]
hazardPoseLap(track, tick, hazardsOn, leaderLap, klass?: GpClass): GpHazardPose[]
initGp(race, track, init: GpInit): void
stepGp(race, inputs: ReadonlyMap<number, Input>): void
raceSpan(race): number
progress01(race, seat): number
gpRest(): Input
gpScriptedDrive(race, seat): Input
```

Pending signatures (implement with the matching wave):

```ts
gpBot(race, seat, skill: 'easy'|'normal'|'hard'): Input
```

`stepGp` is a pure reducer. It reads `gpTrack()`. It writes `race.tick++` itself.

### C7. Tick order (fixed)

1. If `race.done`, return.
2. Clear `gp.events` length to 0.
3. `flow === 'countdown'`: sample rocket gas; `countdownTick++`; at 180 set `flow = 'race'`, apply rocket/burnout; write bridge; `race.tick++`; return.
4. `flow !== 'race'`: `race.tick++` only if the host asked to step flyover (host does not). **Required fix:** in-flight `stepGp` currently increments `flowTick` and `race.tick` for every non-race, non-countdown flow. Restore the frozen rule before MVP-I.
5. Hazards: `hazardPoseLap(..., gp.leaderLap)` into a preallocated array. Lap-1 equals `hazardPose`.
6. For seat 0..3: assists (§2A), then drift → physics → item use.
7. Projectiles in `id` order.
8. Kart–kart contacts, pairs `i < j`.
9. Boxes, coins, pads, rings, water, fall tests.
10. Checkpoints, laps, wrong-way, rescue, finish, ranking bridge.
11. Compact dead projectiles.
12. First finisher sets `deadline = min(deadline, finish + 90_000)`.
13. `race.tick++`. Retire on deadline. `done` when none active.

Live `stepGp` today: hazards → per-seat fillDrive/drift/physics/useItem → integrate projectiles → contacts → slipstream → `stepItems` stub → pads → checkpoints/bridge → compact → deadline → `tick++`. Slipstream sits after contacts. That order is now the live race loop; Wave MVP-S inserts real box/coin pickup in step 9 without reshuffling seats. Do not invent a second tick order.

CPU: host writes `gpBot` into the input map **before** `stepGp`. `stepGp` never looks at `race.cpu`.

### C8. Hash

Quantize metres `* 1000`, angles `* 10000`. Feed: `race.seed`, `race.tick`, `gp.flow`, `gp.countdownTick`, `gp.tuneHash`, karts in seat order, projectiles in id order, box cools, coin cools, `nextProjId`.

When Wave 1C lands optional kart timers, append after `nextProjId`, seat order, missing ⇒ 0: `cloakTicks`, `pieTicks`, `leapTicks`, then the Wave 2R scratch fields (`pendingMt`, `hopCool`, `launched`, `ringMask`, `rescueAge`, `wallPin`, `offWrong`, `slipHold`). Then round-4 assist bits, `seatClass` or `klass`, `school` 0/1. The v3 prefix stays unchanged.

`liveTune === false` and `tuneHash === hashTune(defaultTune())` on ranked paths. If `liveTune` is true, host refuses cup/trial/replay records.

### C9. Host step branch (exact)

```ts
if (race.gp) stepGp(race, lastInput)
else if (race.arena) stepArena(race, lastInput)
else step(race, lastInput, settings.mode === 'cup' ? cup.onSwap : undefined)
```

After `stepGp`, host drains `race.gp.events`. View never infers hop/land/boost/lap/item from deltas.

### C10. GP countdown in sim ticks

Legacy countdown stays wall-clock. GP: flyover/sting do not step sim; countdown is 180 `stepGp` calls; display 3/2/1/GO at ticks 60/120/180; rocket uses `countdownTick`. Pause during countdown still `reset()` unless `resuming`. Resume calls GP `countIn` again.

Live `initGp` starts `flow = 'countdown'` and skips flyover. MVP keeps that. Wave 5 may start in `flyover` without changing countdown length.

### C11. Contract additions checklist (apply in one Wave 1C pass)

Committed `packages/gp/types.ts` is the round-2 freeze. The working tree already contains some round-4 keys. Apply **in this order**, skipping any row that is already present. Do not rename `assists` or `autoGas`. Missing optional fields mean 0 / heat class / assists from the two landed arrays.

**Working-tree status at this freeze**

| Row                                               | Status                                                                       |
| ------------------------------------------------- | ---------------------------------------------------------------------------- |
| 1–7 unions + hash/codec arrays                    | pending (`leap`, `salmon`/`pie`/`stomp`/`mist`/`logRoll`, extra proj/events) |
| 8 kart timers `cloakTicks`/`pieTicks`/`leapTicks` | pending                                                                      |
| 8b kart scratch fields listed in §C8              | pending (Wave 2R may land the fields; 1C hashes them)                        |
| 9 `GpInit.parts`                                  | already in working tree                                                      |
| 10 assist arrays + `seatClass` + `school`         | already in working tree                                                      |
| 11 family tune keys                               | already in working-tree `GpTune` and `TUNE_SPEC`                             |
| 12 original-item tune keys + `waterCharge`        | pending                                                                      |
| 13 hash append                                    | pending (`hashGp` still ends at `nextProjId`)                                |
| 14–15 `Input.tilt/climb`, `Status.gp` extras      | pending                                                                      |
| 16 hazard signatures / pose extras                | already in working-tree `hazards.ts` / `GpHazardPose`                        |

**Step 1 — `packages/gp/types.ts` unions (append only)**

1. `GpMode` += `'leap'`
2. `GpItemId` += `'salmon' | 'pie' | 'stomp' | 'mist' | 'logRoll'`
3. `GpProjectile['kind']` += `'pie' | 'logRoll' | 'stomp'`
4. `GpEventKind` += `'cloakOn' | 'cloakOff' | 'pie' | 'stomp' | 'leap' | 'snatch' | 'weather' | 'bark'`
5. Update `GP_MODES`, `GP_ITEMS`, `GP_PROJ_KINDS`, `GP_EVENT_KINDS` in the same order. Keep the `AssertEq` checks compiling.
6. Update `hash.ts` `MODES` / `ITEMS` / `PROJ` arrays to the same order.
7. Update `view-codec.ts` consumers automatically via the exported arrays. Codec tests that iterate `GP_ITEMS` must stay green.

**Step 2 — optional kart / init fields** 8. `GpKart.cloakTicks?: number` `pieTicks?: number` `leapTicks?: number`
8b. Optional scratch on `GpKart` (or `GpState`): `pendingMt`, `hopCool`, `launched`, `ringMask`, `rescueAge`, `wallPin`, `offWrong`, `slipHold`, `spinLeft`, `squashLeft`. Missing ⇒ 0. 9. `GpInit.parts?: { body: number; wheels: number; glider: number }[]` 10. `GpInit.driftAssist?: boolean[]` `autoItem?: boolean[]` `wallSoft?: boolean[]` `rescueFast?: boolean[]` `seatClass?: GpClass[]` `school?: boolean`

**Step 3 — `GpTune` keys (append to the type and `TUNE_SPEC`)** 11. Family: `smartSteerYaw` 0.22, `wallSoftMul` 0.64, `rescueFastMul` 0.75, `spinPicnicSec` 0.70, `spinRallySec` 0.90, `lightningPicnicTicks` 300, `jayRepeatSec` 8, `draftGapSec` 8, `draftBoostSec` 1.00, `draftBoostMul` 1.18, `gapPicnicSec` 45, `gapRallySec` 55 12. Original items + water charge (add in Wave 1C so `hashTune` stays stable afterwards): `pieSplatTicks` 42, `pieSplatPicnicTicks` 21, `cloakTicks` 240, `stompRadius` 7.5, `salmonLeapTicks` 69, `logRollLife` 240, `fakePicnicWeight` 0, `waterCharge` 0.90

**Step 4 — hash** 13. After `nextProjId`, feed the three kart timers and the scratch fields, then per-seat assist bits, `seatClass` or `klass`, `school`.

**Step 5 — `packages/contracts/index.ts`** 14. `Input.tilt?: boolean` `Input.climb?: boolean` plus matching optional zod keys 15. `Status.gp.leaderLap?: number` `weather?: 0|1|2` `coach?: number` `assist?: number` `layout?: 0|1|2|3`

**Step 6 — signatures** 16. `hazardPose` / `hazardPoseLap` land with `hazards.ts` (already in the working tree). Optional trailing `klass?: GpClass` is allowed. `GpHazardPose` already has `radius` and `halfLength`.

**Already in (do not redo)**

- `Race.gp`
- Input gas/drift/pitch/itemHold and controls zod
- Status engine/courseKey/gp base
- `GP_ZONE` bits
- `coinChunks`
- `statsFor(seat, klass)`
- `project(..., out?)`
- Zone flags shortcut/photo
- Hazard kinds including ranger/flume/drone
- Working tree only: family tune keys, `GpInit`/`GpState` assist arrays, `parts`, `hazardPoseLap(..., klass?)`, `GpHazardPose.radius/halfLength`, `initGp`/`stepGp`/`raceSpan`/`progress01`

MVP may ship before later originals exist in `items.ts`, but Wave 1C still lands the union members so later item work does not reshuffle codec indices. New members append; never insert. MVP items `salmon` and `pie` need those union members before MVP-S.

---

## 1B. Reader inventory (`s` / `x` / `LENGTH` / `course` / `giftRows`)

Rule: if a path can run while `race.gp` is set, it is listed. Handling is **bridge**, **branch**, or **disabled**. A missed row is a hard-rule break. Line numbers are from the live tree at plan time; if a file moved, search the symbol.

### Host `apps/host/main.ts`

| Location                         | Reads                                         | GP handling                                                                  |
| -------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------- |
| `configured` `:122-126`          | creates Race                                  | **branch**: after `createRace`, `initGp` when session is GP                  |
| `modeName` `:159`                | `course?.name`                                | **branch**: `gpTrack()?.name ?? course?.name ?? 'Snow Circuit'`              |
| `sendView` `:175-186`            | whole `race`, `coursePackets(course)`         | **branch**: GP sends `GpViewMsg`; no `parseRaceRoute` packets                |
| `render` `:188-194`              | `track.draw(race)`                            | **bridge** into view; view branches on `r.gp`                                |
| `applySettings` `:214-222`       | `circuits[key][2]()`, `setRoute`, `new Track` | **branch**: §1.4; never `new Track` while `course===null` unless `gpTrack()` |
| `send` `:537`                    | `course?.name`                                | **branch**: GP name; `engine: 'gp'`; fill `Status.gp`                        |
| `send` `:540-549`                | `k.s / LENGTH`                                | **branch**: `progress01`                                                     |
| `send` `:553`                    | `giftRows.length`                             | **branch**: GP sets `party: true` so the item button shows                   |
| `send` `:590`                    | `'Steer • Auto gas'`                          | **branch**: GP copy `'Gas • Drift'`                                          |
| `listen` `:780-788`              | steer/brake/use                               | **branch**: copy GP verbs; `needsNeutral` includes gas/drift                 |
| `begin` `:884-888`               | cup hash `JSON.stringify(course)`             | **branch**: `gpTrack().hash` + klass + tuneHash                              |
| `begin` `:918-929`               | trial key                                     | **branch**: GP trial key from `track.hash`                                   |
| `begin` `:937`                   | `readCourse()`                                | **disabled** for GP                                                          |
| `countIn` `:971-976`             | coach copy                                    | **branch**: GP coach lists Gas / Drift / Item                                |
| `hud` `:1309-1314`               | copilot, gold meter                           | **disabled** for GP                                                          |
| `hud` `:1324-1325`, `:1378-1379` | `k.s / LENGTH`                                | **branch**: lap `n/3`, `progress01`                                          |
| `frame` `:1446-1450`             | Space = brake                                 | **branch**: GP Space/Shift = drift, Down = brake, W/Up = gas                 |
| `frame` `:1480-1482`             | step / stepArena                              | **branch**: §C9                                                              |
| `frame` `:1518-1526`             | clock uses `course?.name`                     | **branch**: GP name                                                          |
| `boot` `:1647-1666`              | circuits / cup restore                        | **branch**: `falls` uses GP session                                          |
| `qualifies` `:936`               | `!course`                                     | **branch**: GP never qualifies the 4-phone Snow metric                       |

### Host presentation

| File:line                                | GP handling                                                        |
| ---------------------------------------- | ------------------------------------------------------------------ |
| `replay.ts:21-30`                        | **branch**: lerp GP world pose; skip lerp on `resets` change       |
| `replay.ts:95`                           | **branch**: treat `r.gp` like arena for the 3.6 s clip             |
| `replay.ts:217`                          | **branch**: `raceSpan - focus.s`                                   |
| `replay.ts:202-205`                      | **branch**: view GP finish camera                                  |
| `trial.ts`                               | **disabled**. Use `gp-trial.ts`. Legacy file untouched             |
| `ghost.ts:112-119`                       | **branch**: GP ghost world pose                                    |
| `broadcast.ts` map / remaining / percent | **branch**: samples x/z, `raceSpan`, `progress01`                  |
| `broadcast.ts:222` gap                   | **bridge**: unwrapped `k.s`                                        |
| `music.ts:6`, `:77-79`, `:237-239`       | **branch**: Falls theme; lift when `leaderLap === 3`; +9 BPM       |
| `audio.ts` landmarks / `v/17`            | **disabled** landmarks; **branch** pitch `v / vmax_class`          |
| `copilot.ts`                             | **disabled** for GP                                                |
| `awards.ts`                              | **branch**: GP awards; fallback copy                               |
| `passport.ts`                            | **disabled** for Falls until Phase 7                               |
| `solo.ts`                                | **bridge** finish/place; new localStorage keys for Falls medals    |
| `cup.ts` / `sim/cup.ts`                  | **bridge** `k.finish`; hide Swap when key is `falls`               |
| `effects.ts` / `songbook.ts`             | **branch**: Falls theme; unknown keys already fall through         |
| `setup.ts` circuits / Surprise           | **branch**: add `falls`; exclude from Surprise until MVP+feel pass |
| `cards.ts` / `postcards.ts` / `art.ts`   | **branch**: add `falls` art                                        |

### View / pad / sim

| Path                                                 | GP handling                                                      |
| ---------------------------------------------------- | ---------------------------------------------------------------- |
| `view/index.ts` constructor / draw / kart pose / FOV | **branch**: GP mesh and camera; never fall through to stadium    |
| `view/index.ts:229` start banner `k.s > LENGTH/2`    | **disabled** for GP                                              |
| `view/camera.ts`, `gifts.ts`, `festival2.ts`         | **disabled** for GP                                              |
| `pad/camera.ts`, `hud.ts`, `main.ts`                 | **branch**: GP session, `gpView` lerp, Gas/Drift layout          |
| `pad/main.ts` send path                              | **branch**: GP sends gas/drift/pitch/itemHold; Drift implies gas |
| `packages/sim` `step`, `rivals`, `gifts`, `skill`    | **disabled** when `race.gp`                                      |
| `packages/routes/*`, Studio                          | **disabled**                                                     |

GP tests call `setRoute(null)` and `setGpTrack(null)` in `afterEach`. Existing tests never select `falls`.

---

## 1D. Track projection and corridor (matches Wave 1 code)

### Compile

1. Read `GpCourse.pins` (≥ 8). Fail if any pin is non-finite.
2. Closed centripetal Catmull-Rom in xyz, dense 12 samples per pin span, then resample to `n = round(lapLength / 2)` stations. Authored `lapLength` is kept; stations are `s = i * 2`.
3. Tangents from central differences. Fail if `|tangent| < 1e-6`.
4. Left normal from `(-tz, 0, tx)` in xz, then rotate by `bank` around the tangent.
5. Discrete attrs (`surface`, walls, `zones`, `level`) use the nearer sample: `mixSample` holds `a` when `u < 0.5`, else `b`. Compile-time pin hold uses `u < 1` on the pin span. `repairLevels` fills a single-sample hole so a bridge deck keeps `level = 1`.
6. Hash quantized samples + features. Current Falls hash `b7401745` after aligning the four rings to the glide path.

### Windowed nearest search

Window: `hintI - 12 .. hintI + 18`. `hintI < 0` forces a full scan.

Each candidate projects the kart onto the **3D** segment (x, y and z), clamps `t` to `[0,1]`, computes signed lateral from the left normal, road height, then score `dx² + dz² + 2.4 * dy²`.

Keep the best score with `|level - hintLevel| ≤ 1`. If nothing matches, retry the same window without the level filter. If the best score is worse than `18²`, full-scan once. `writeHit` refines `s` and lateral twice, then copies the sample into `out.sample`.

**Scratch rule.** `project()` without `out` writes a module scratch `GpHit` whose `sample` is a module scratch `GpSample`. The next `project()`, `at()`, `corridor()`, or `groundHeight()` overwrites that memory. Callers that keep a hit must pass their own `out` or copy immediately. Wave 1 tests already `copyHit`. Physics/race must do the same.

`k.projI = hit.i`. Continuity: `|i - hintI|` modulo n ≤ 18 unless rescue or lap wrap. Rescue resets `projI` to `lastSafeI`.

### Multi-level rule

Falls overlaps in xz at Glider Leap vs gorge, Mill Pond vs water exit, Timber Bridge vs creek. Mode `glide` forces `hintLevel = 1` until landing. Water volume forces `level = −1`. Test: any two samples with `hypot(dx,dz) < 8` and `|dy| > 3` have different `level`.

### Corridor / walls

```
leftBound  = -(leftW + leftShoulder)
rightBound =  (rightW + rightShoulder)
```

Road if `lateral ∈ [-leftW, rightW]`. Beyond the bound: `rail|cliff` collide; `fall` or zone `fall` has no wall and rescues if `y < groundHeight - drop` (default 6 m); `none` and not a fall zone is treated as rail.

Hairpin bottleneck is Timber Bridge, 9 m full width (`4.5/4.5`).

**Alloc rule (Wave 1R).** `at()` and `corridor()` currently return new objects. Hot loops in `stepGp` must use out-params or scratch. Tests may keep the allocating wrappers.

---

## 1E. Determinism

- GP sim runs only on the host at 60 Hz.
- `tests/gp-lint.test.ts` bans `Math.random`, `Date.now`, `new Date`, `performance.now`, DOM, Three.js inside `packages/gp`.
- Random choices: `gpSample(seed, seat, channel)` with frozen `GpChannel` in `hash.ts`.
- Iteration order: §C7. Seats ascending.
- `Math.sin` / `cos` / `atan2` / `hypot` allowed. Hashing quantizes.
- Checkpoints: half-open `old < line && s >= line`. Lap line is s=0, not `s >= 1150`. Plan wrap: `oldWrap > lapLength * 0.5 && wrapS < 2`. **Required fix:** in-flight `crossForward` uses `prev > lap * 0.55 && now < lap * 0.45`. Tighten to the plan window unless a scripted 3-lap tape proves a kart can legally cross with `wrapS ≥ 2`. The current tape finishes with the loose window.
- Arming also accepts `prev > lapLength - 8 && now < 12` as a backup. Keep that backup; it is not a lap increment.
- NaN fails the determinism test.
- Tuning panel writes `race.gp.tune` only when `liveTune` is true.
- Replay `structuredClone(race)` requires plain `GpState` **and** the Wave 2R scratch fields on that state. Module arrays are not cloneable.

---

## 1F. Performance budgets

Target: the MacBook that already runs 4-way split Snow Circuit, a TV browser, up to four iPhones.

| Budget                                      | Limit                                                                                                                                                                                                            |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stepGp` 4 karts + 40 projectiles + hazards | MacBook: < 0.30 ms median, < 0.60 ms p95. CI `gp-race` gate today: average < 1.0 ms over 3600 ticks. This freeze: 0.04–0.10 ms average                                                                           |
| Projection 10k hinted poses                 | Wave 1 test currently 20 ms; **Wave 1R raises the gate to 40 ms** because the 20 ms gate flaked at 45.7 ms under full-suite load and passed at ~19–24 ms isolated                                                |
| `hashGp`                                    | < 0.05 ms                                                                                                                                                                                                        |
| Draw calls                                  | ≤ 120 one pane, ≤ 280 four-way                                                                                                                                                                                   |
| Triangles                                   | ≤ 90k / ≤ 180k                                                                                                                                                                                                   |
| Falls measured, high quality, full lap      | One pane: median 16 draws / 28k triangles, peak 21 / 49k. Four-way at the same detail: median 61 draws / 101k triangles, peak 84 / 175k. The first version drew a median of 464 / 574k four-way, peak 561 / 604k |
| Fog                                         | near 28, far 160 on gorge                                                                                                                                                                                        |
| GP view JSON                                | < 7500 bytes                                                                                                                                                                                                     |
| Hot-loop allocs                             | zero new objects in `stepGp` / `project`                                                                                                                                                                         |

If a 4-way frame exceeds 16.7 ms p95, drop rain 48→16, mist 80→40, crowd impostors from 50 m, waterfall foam, caustics. Never drop rings, gates, coins, or karts.

---

## 1G. Zero-regression strategy

### Kill switch

`gpAllowed()` is landed. If `falls` is selected while disabled, warn and load Snow Circuit. Default allowed on this branch.

### Golden hashes

Landed. After every later commit they stay green. Do not regenerate hashes to "fix" a failure.

### CI gate

- `npm run check` (prettier, `tsc --noEmit`, **260** vitest cases in the working tree, growing only by new `tests/gp-*.test.ts`).
- Existing e2e suites unchanged.
- New `tests/gp-live.mjs` may be added; it must not edit `session.mjs`.

### Bundle splitting

GP enters host/pad only through `import()` after `falls` is selected. Main host chunk must not contain `buildFalls`.

### Exact legacy edit list and maximum shape

| File                                                                                                                                          | Maximum edit                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `packages/sim/index.ts`                                                                                                                       | Already done: optional `gp?:` only                                                            |
| `packages/contracts/index.ts`                                                                                                                 | Optional fields only; old packets still parse                                                 |
| `apps/host/main.ts`                                                                                                                           | §1B branches. Integrator only                                                                 |
| `apps/host/setup.ts`                                                                                                                          | `falls` card; Surprise exclude; GP chips                                                      |
| `apps/host/replay.ts`, `broadcast.ts`, `music.ts`, `audio.ts`, `copilot.ts`, `awards.ts`, `effects.ts`, `songbook.ts`                         | `if (race.gp)` branches; legacy path untouched                                                |
| `apps/host/garage.ts`                                                                                                                         | GP bars; legacy line stays on legacy courses                                                  |
| `packages/view/index.ts`, `kart.ts`, `drivers.ts`, `ghost.ts`                                                                                 | GP branch / optional children                                                                 |
| `apps/pad/*`                                                                                                                                  | GP layout when `status.engine==='gp'`. Integrator only                                        |
| `apps/host/trial.ts`, `packages/sim/{arena,skill,gifts,contacts,rivals,cup,studio}.ts`, `packages/routes/**`, `apps/studio/**`, `apps/lan/**` | **No edit**                                                                                   |
| Existing `tests/*.test.ts`, `tests/*.mjs`                                                                                                     | **No edit.** New files only. Wave 1R may edit `tests/gp-track.test.ts` (new file, not legacy) |

If an agent believes a file outside this table must change, it stops (§15 stop list).

### Lobby / query

`course=falls` only when `gpAllowed()`. Unknown keys still become `snow`. Surprise-me excludes `falls` until the MVP feel pass. Legacy coach still says Space = Brake.

---

## 2. Controls

Owner rules: **dedicated Drift button**; **Auto gas is a switch, default off**; **gas button is the default**; **tilt steering is an option, default off**. Assist-off means the kart goes where the player steers.

Legacy phone layout is unchanged when `status.engine !== 'gp'`.

### 2.1 Input contract

Landed optional fields: `gas`, `drift`, `pitch` (−1 dive … +1 climb), `itemHold`. GP `needsNeutral` also requires `!gas && !drift`. GP allows brake+item (back-fire).

Pad rule: while Drift is held, the GP pad sends `gas: true` even if GAS is up (**Drift implies gas**). Host `stepGp` reads `gas` and `drift` separately. Keyboard sends them independently.

### 2.2 Two thumbs

Default mapping: left thumb steers; right thumb holds GAS, slides onto DRIFT (gas stays on), slides back to GAS, drops to BRAKE. Item is a tap; trail is a hold.

### 2.3 Default phone layout (landscape)

CSS-rotate portrait to landscape as today. Hit targets ≥ **56 pt**. Larger-buttons switch adds 8 pt.

SE landscape 667×375 (568×252 floor scales GAS 80 / DRIFT 72 / BRAKE 56 / ITEM 64):

```
│ ● P1  LAP 1/3   2nd                          [view] [leave]  │
│     ◀              ▶       │   ITEM   │   DRIFT      GAS     │
│    88pt           88pt     │   72pt   │   84pt      96pt     │
│      TAP OR SLIDE          │          │         BRAKE        │
│      =====●===========     │          │         64pt         │
        left 44%                 14%              right 42%
```

Large 932×430: arrows 104, ITEM 80, DRIFT 96, GAS 112, BRAKE 72. Mirror swaps sides. GAS gold `#ffcf33`. Spark pip above DRIFT.

| Intent                      | Wire                                           |
| --------------------------- | ---------------------------------------------- |
| Accelerate                  | `gas`                                          |
| Hop                         | `drift` pulse < 8 ticks; pad also sets `gas`   |
| Drift                       | `steer` + `drift` + implied `gas`              |
| Mini-turbo                  | release DRIFT, land on GAS                     |
| Brake / reverse             | `brake`                                        |
| Item tap / trail            | `use` edge / `itemHold` ≥ 8 ticks              |
| Glide cruise / dive / climb | GAS / BRAKE `pitch=−1` / CLIMB chip `pitch=+1` |

CLIMB chip exists only in glide.

### 2.4 Alternate layouts

1. Gas + Drift (default).
2. Auto gas. GAS hidden. Kart accelerates unless braking. Cannot burnout.
3. Tilt. Left thumb takes DRIFT. If permission fails, fall back to Gas + Drift.
4. One-handed (§2E).

Slide-to-drift is out.

### 2.5 Keyboard, mixed seats, gamepad

GP only: Up/W gas, Down brake, ←→/AD steer, Space or Shift drift, X item, **H steering help**. In the air and under water, Up/W climbs once it has been released and pressed again, so a held gas key still cruises. Down dives. R always climbs. S is not used (legacy camera toggle stays S on legacy; GP camera toggle can stay S when not typing). Legacy test drive keeps Space = brake.

Gamepad: left stick, A gas, B brake, R1/RT drift, L1/LT item.

MVP: keyboard Test drive / solo Falls, and phones in a GP race. Mixed keyboard+phones in one heat is post-MVP (§2D) unless the integrator can add one KEYS seat without touching join/hello.

### 2.6 Hop

Tap Drift (< 8 ticks) with `|steer| ≤ 0.28` is a neutral hop. Hold Drift after a steered hop enters the drift.

### 2.7 Feedback

iOS Safari has no `navigator.vibrate`. Required: visual `.held` + TV audio. Optional phone blip default off. iOS switch tick best-effort. Android `vibrate(12)` rate-limited.

### 2.8 Tilt steering (post-MVP)

Default off. iOS `requestPermission` on the Tilt tap. HTTP LAN: chip disabled, copy "Tilt needs a secure phone link. Arrows still steer." HTTPS helper is a reverse proxy on `port+1`; do not rewrite `apps/lan/server.ts`. Do not block shipping on HTTPS.

Axis: landscape 90 → `beta`, 270/−90 → `-beta`, 180 → `-gamma`, else `gamma`. Positive raw steers right. Calibrate 20 frames. Deadzone 3°. Full lock ±18°. Expo 1.35. Low-pass 8 Hz. Recenter long-press 0.6 s. Rail overrides tilt while touched.

### 2.9 Climb and dive

During `glide` and `swim`: `pitch` runs from −1 (dive) to +1 (climb) and is analog on the phone stick and a gamepad. The stick's vertical dead zone drops from 0.56 to 0.24 of its travel while aloft, or 55% of the sideways push if that is larger, so a hard turn does not dive. BRAKE dives. Releasing gas does **not** climb.

### 2.10 needsNeutral

GP epoch start: steer 0, brake/gas/drift false. Pad `clear()` also releases gas/drift/itemHold/pitch.

---

## 2A. Per-seat assists

Assists are per seat. Today's Skill picker still drives CPU difficulty.

| Assist        | Effect                                                                                                                              | Kid / Family / Racer |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Smart Steer   | Wall/fall lip yaw nudge ≤ 0.22 rad/s (Picnic Kid 0.35). Soft brake if train gates down and kart inside 18 m. Never steers a corner. | on / off / off       |
| Auto gas      | Gas unless braking. Parent switch. Default off.                                                                                     | off / off / off      |
| Drift assist  | After the player starts a drift, holds `drift` until curvature < 0.012 for 18 ticks. Never starts a drift.                          | on / off / off       |
| Item auto-use | Self items only: mushroom, triple mushroom, star, bubble, salmon, cloak. Delay 0.8 s. Never fires shells.                           | on / off / off       |
| Wall softness | Wall speed loss × 0.64                                                                                                              | on / off / off       |
| Rescue speed  | Rescue timeline × 0.75                                                                                                              | on / off / off       |

Picnic default Kid, Rally Family, Grand Prix/Dash Racer. Auto gas stays off until a parent turns it on.

Live physics already applies Smart Steer when `gp.assists[seat]`, auto-gas, wall softness, rescue-speed mul, and train-gate brake. Drift assist is a stub that does not hold drift after release. Item auto-use is unwired.

**MVP assists:** Smart Steer on for Kid, Auto gas switch, assist-off straight test. Drift assist / auto-item / wall softness / rescue speed land with Wave 1C fields and can default off until the Family pass. Rally MVP default assist preset is Family, which currently means Smart Steer **off**.

Assist-off test: Racer, Smart Steer off, steer 0, kart 2.0 m off centre on Railroad Ave, gas 2.0 s: heading change **< 0.02 rad**, lateral drift **< 0.15 m**.

---

## 2B. Onboarding (post-MVP except a 6-word coach)

Drift School: 60 s, Falls start straight, skippable after first clear, `kart:gpSchool:<name>`. MVP shows TV/phone coach "Hold GAS" / "Tap DRIFT" only. Full School is the Family wave.

Learnability targets after School: 6-year-old Kid Picnic finishes 3 laps; first blue spark within two heats.

---

## 2C. Fairness and mixed ages (numbers stay; mixed class post-MVP)

Optional `seatClass[seat]` scales that kart only. Picnic+Dash blocked. Item tables use rank.

Ranger draft: human last, > 8.0 s behind at a lap line, on road 3.0 s, 1.00 s boost at +18% vmax, max twice, Picnic/Rally, never on a full Racer seat.

Finish gap: Picnic 45 s, Rally 55 s after the winner. GP/Dash: 90 s grace only.

Jay repeat lock 8.0 s. Lightning once per lap. Picnic lightning 300 ticks. Picnic spin 0.70 s (42 ticks), Rally 0.90 s, GP/Dash 1.05 s. Picnic Fake Crate weight 0. Picnic Jay speed × 0.85.

MVP fairness: Picnic spin/lightning numbers exist in tune after Wave 1C; first playable heat is Rally.

---

## 2D. Family session flow

MVP: QR join, Falls card, class chip, Ready, 180-tick countdown, race, results, **Restart** (same seats, no re-scan). Rematch-from-podium, dropped-phone kid copy, and KEYS+phones mixed heat are the Family wave. Disconnect already pauses.

Phone default on GP: controls only. Race view is a toggle.

---

## 2E. Accessibility (post-MVP except Swap sides)

Swap sides stays. Larger buttons, high contrast, hold-to-steer, one-handed, reduced motion, captions: Family wave. Identity is colour **and** ●▲■★.

---

## 3. Speed classes, kart stats, rubber band

### 3.1 Speed classes

| Class      | id       | vmax | grip | accel | Who            |
| ---------- | -------- | ---- | ---- | ----- | -------------- |
| Picnic     | `picnic` | 0.82 | 1.12 | 1.08  | youngest       |
| Rally      | `rally`  | 0.92 | 1.05 | 1.00  | family default |
| Grand Prix | `gp`     | 1.00 | 1.00 | 1.00  | signature      |
| Dash       | `dash`   | 1.18 | 0.84 | 1.12  | brake-drift    |

Dash: brake while drifting scrubs 14 m/s² and tightens radius 12%. Other classes: brake cancels drift.

`statsFor(seat, klass)` applies `classScale(klass)` to vmax, grip, and accel time.

### 3.2 Per-kart stats

| Seat | Driver / kart       | Spd | Acc | Wt  | Hnd | Grp | MT  | Off | Glide | Drift  |
| ---- | ------------------- | --- | --- | --- | --- | --- | --- | --- | ----- | ------ |
| 0    | Blaze / Comet GT    | 4   | 3   | 3   | 4   | 3   | 4   | 3   | 3     | out    |
| 1    | Skye / Twin Jet     | 5   | 3   | 2   | 5   | 3   | 3   | 2   | 5     | **in** |
| 2    | Bruno / Rock Hopper | 3   | 2   | 5   | 2   | 4   | 3   | 5   | 2     | out    |
| 3    | Moss / Leaf Rocket  | 3   | 5   | 3   | 4   | 4   | 5   | 4   | 4     | out    |

150cc maps: vmax 21.2 / 23.4 / 25.2; accel time 3.4 / 2.6 / 2.1 s; mass 0.78 / 1.00 / 1.28; turnRate handling 1 → 1.55, 5 → 2.15; mt threshold scale `1.12 - 0.06*stat`.

#### 3.2.1 Identity (showcase-complete; MVP uses stock meshes)

Reuse `buildKart(seat)`. GP only adds optional child groups `glider`, `prop`, `flourish`. Do not rewrite kart bodies.

| Kart                | Drift                        | Glider                              | Underwater                       | Horn                       | Flourish                       |
| ------------------- | ---------------------------- | ----------------------------------- | -------------------------------- | -------------------------- | ------------------------------ |
| Blaze / Comet GT    | outside slide                | delta kite 1.6 m, rust `#ff5940`    | single brass propeller           | two-tone fox bark          | purple MT comet streak 0.4 s   |
| Skye / Twin Jet     | **inside** carve             | widest wing 2.4 m, `#d7f4ff`        | twin micro-jets                  | two-note whistle           | rings flash cyan on pass       |
| Bruno / Rock Hopper | widest outside slide         | stubby hang-glider 1.8 m, `#ffc427` | caged propeller, big bubbles     | bear harrumph + truck toot | extra shale chips on wall hits |
| Moss / Leaf Rocket  | tidy outside, fastest charge | dragon-wing 2.1 m, `#20dda4`        | twin intakes, leaf-green bubbles | wooden flute chirp         | coin pickup maple key          |

A kid with the sound off still tells the four karts apart by silhouette, spark colour and glider shape. MVP: lean, hop squash, drift angle, spark colour. Full flourishes post-MVP.

#### 3.2.2 Garage parts (optional, off until stock Drive checklist)

Three slots, stock default. Parts never change drift type. Ranked cups hash part ids on `GpInit.parts`. If `parts` is omitted, `statsFor(seat, klass)` is the table above.

| Slot   | Choices                            | Trade (bars, clamp 1–5)                                                                    |
| ------ | ---------------------------------- | ------------------------------------------------------------------------------------------ |
| Body   | Stock / Light / Armour / Long tail | Light: weight −1, accel +1. Armour: weight +1, accel −1. Tail: MT +1, handling −1          |
| Wheels | Stock / Slicks / Buttons / Rollers | Slicks: speed +1, offroad −1. Buttons: offroad +1, speed −1. Rollers: handling +1, grip −1 |
| Glider | Stock / Kite / Parafoil / Seed     | Kite: glide +1, speed −1. Parafoil: glide +1, handling −1. Seed: accel +1, glide −1        |

Garage "Every kart handles the same." stays on legacy courses. Family avatars wait for Phase 7.

### 3.3 Rubber band

1. Items. 2. Coins. 3. CPU vmax cap Picnic ±12%, Rally ±8%, GP ±5%, Dash ±3%, never above class vmax × 1.12. Never rubber-band a human. 4. Ranger draft (§2C).

---

## 4. Physics spec

Units: metres, seconds, radians. dt = 1/60. Numbers are Grand Prix / 150cc / stat-3. Runtime reads `race.gp.tune`. Authoritative defaults and clamps: `TUNE_SPEC` in `packages/gp/tune.ts`.

### 4.2 Ground

- Accel `a = stats.accel * (1 - v/vmax)^0.55` while gas. 0→vmax ≈ 2.6 s at 0 coins, ≈ 2.3 s at 10 coins.
- Brake 26 m/s². Reverse up to 7.0 m/s.
- vmax = `stats.speed` × class × surface × boost × shrink × coins.
- Coins: +0.35% vmax and +2.5% accel each. 10 coins ≈ +3.5% vmax.
- Yaw: peak 2.05 rad/s at 9.5 m/s, floor 1.15 at vmax, ease 0.28 per tick.
- Grip: road 11/s, dirt 7, grass 5.5, ice 3.2, drift 2.8 out / 3.4 in.
- Drag `v *= 1 - 0.0016`. Offroad cap grass 52% vmax, dirt 64%, unless star/mushroom/mini-turbo/pad.
- Slope ±0.35 * grade * g.

No centering term.

### 4.3 Hop

`vy = 4.05`, gravity 26 → hang ≈ 0.31 s, peak ≈ 0.32 m. Neutral hop clears a 0.28 m peel if within 6 ticks of overlap. Cooldown 4 ticks. Buffer 5 air ticks. Visual squash y 0.86 for 4 ticks on takeoff (view only).

### 4.4 Hop-drift

Enter: Drift held, `|steer| > 0.28`, `v > 8.5`, grounded or hop. Snap 7 ticks: extra yaw `dir * 1.15` rad/s, kick 1.6 m/s out / 0.7 in, visual angle 22° / 14°.

Hold outside: `yawRate = dir * (0.62 + 0.38 * steerInto) * driftRate`, angle 18–34°. Inside (Skye): `(0.78 + 0.28 * steerInto)`, angle 10–20°, charge ×1.08.

Charge +1.00/tick, ×1.55 into, ×0.50 counter, ×0.20 neutral.

Reference ticks below assume `stats.mt === 1`. Runtime threshold = table × `stats.mt`, with `stats.mt = 1.12 - 0.06 * mtBar` (§3.2). Tests pin `stats.mt = 1`.

| Tier | Charge ticks (`mt=1`) | Spark            | Boost  | vmax mul |
| ---- | --------------------- | ---------------- | ------ | -------- |
| 1    | ≥54                   | blue `#3db8ff`   | 0.55 s | 1.22     |
| 2    | ≥108                  | orange `#ff9a2e` | 1.05 s | 1.28     |
| 3    | ≥168                  | purple `#d46bff` | 1.65 s | 1.34     |

Release on ground fires the tier. Air release buffers to landing. Brake, hard wall (closing > 6 m/s), spin, or fall cancels charge. Mini-turbo may exceed vmax; after the boost, speed decays toward vmax at 9% per second. Charge persists across a hop chain while Drift stays held.

### 4.5 Elevation, jumps, tricks

Lip: airborne if next ballistic y is > 0.06 m above ground. Air steer 55%. Ramp `vy` 6.5–9.5. Trick: Drift **press** within 14 ticks of leaving the ground. Landing trick boost 0.75 s at +24% vmax. Trick and mini-turbo do not add; keep longer duration and higher mul. Coyote: leaving ground with Drift pressed in the last 4 ticks still counts as a hop.

Falls ramps: creek s=408 vy 7.4; leap s=640 vy 9.2; mill exit s=920 vy 6.8. Physics launches a ramp at the lip (`s >= ramp.s + ramp.length - 2.4`). Glide launch window is `g.s - 2 .. g.s + 16` (Falls 650–668).

### 4.6 Glide

Launch from the lip at s=656 with `vy` 3.4. Climb, dive and bank are free inside a corridor: soft limits at the canyon walls and a ceiling that falls from 33 m to 11 m toward the mill. Diving trades height for speed and climbing trades it back. Updrafts lift 7 m/s². Rings give 0.8 s at +20%. Four rock pillars stand in the canyon and block at the height they are drawn. Touching the river turns the glide into a swim, so there is no failed landing.

### 4.7 Water

Volume s=694–976, yMin −9.6, yMax 0. `pitch` rises and sinks at up to 6.4 m/s (`swimRise`, `swimDive`). Close to the bed a level kart settles onto its wheels and can hop and drift there. Currents carry a kart along at its road speed. Leaving the surface while rising breaches with `vy` 7.4. Gravity ×0.42, vmax ×0.86, accel ×0.78, grip ×0.82, drift charge ×0.90.

### 4.8 Walls, falls, rescue

Restitution 0.32, lose 22% speed. Glancing scrape < 4 m/s loses 8% and keeps drift. Fall drop 6 m. Rescue timeline: whistle 8, lift 36, carry 72, drop 30 = **146 ticks**. Place at `lastSafe`, `v = 0`, 90 ticks invuln, items kept. Also rescue if wrong-way off-road 90 ticks, or pinned v<1 for 150 ticks. Live wrong-way counts `along < -1.5` rather than heading·tangent < −0.35. Keep the live test; HUD still uses 40 ticks (`wrongWayTicks`).

### 4.9 Contacts

Radius 1.05 m × size (shrink 0.55). Mass-weighted impulse. Star/Bill spin others. Full-size over shrunk = squash 0.9 s. Closing bump: both lose 6–14% speed; lighter kart takes 60% of lateral impulse.

### 4.10 Slipstream

Cone 4.5–13.0 m behind, `|lat| < 2.2`, heading within 18°. Charge 66 ticks, hold 12, boost 1.35 s at +14%. Leaving the cone decays charge at 3/tick.

### 4.11 Rocket start

180 countdown ticks. Gas ≥ 10 ticks during "3" (ticks 0–59) ⇒ burnout: spin 0.75 s. First gas at ticks 60–69 and held at GO ⇒ perfect 1.15 s at +30%. Later first gas, held at GO ⇒ good 0.70 s at +22%. Auto-gas cannot burnout. CPU rocket: Picnic 0%, Rally 35%, GP 70%, Dash 90%.

### 4.12 Boosts

Refresh duration to `max(remaining, new)` and mul to `max`. Star overrides mul. Brake cancels mushroom/pad/slip/trick/mini-turbo. Pads 0.90 s at +26%.

### 4.13 Spin / shock / squash

GP spin 1.05 s, speed ×0.22, lose 3 coins, grace 1.40 s. Lightning: 0.28 s stumble, drop item, shrink. Shock 0.40 s wobble, 15% speed loss.

---

## 5. Items

### 5.1 Boxes, roulette

Falls: 7 rows × 4 = **28** pickups. Respawn 150 ticks. One slot. Roulette 84 ticks, early stop after 36. Fake box darker `?`. Live `initGp` stores 7 row cools; MVP-S expands to 28 pickup cools.

### 5.2 Distribution (4-seat, rows sum 100)

Picnic halves Lightning, Bill, and Cherry Pie weights, raises Acorn/Peel, Fake weight 0.

| Item             | 1st | 2nd | 3rd | 4th |
| ---------------- | --- | --- | --- | --- |
| Acorn            | 22  | 8   | 2   | 0   |
| Peel             | 18  | 10  | 6   | 2   |
| Bouncer          | 14  | 12  | 6   | 2   |
| Triple Peels     | 10  | 6   | 3   | 1   |
| Triple Bouncers  | 6   | 8   | 4   | 2   |
| Seeker           | 4   | 12  | 10  | 6   |
| Triple Seekers   | 0   | 4   | 8   | 6   |
| Mushroom         | 4   | 8   | 8   | 6   |
| Triple Mushrooms | 0   | 2   | 6   | 8   |
| Bubble           | 2   | 3   | 4   | 4   |
| Horn             | 0   | 2   | 3   | 3   |
| Jay              | 0   | 2   | 6   | 8   |
| Star             | 0   | 0   | 3   | 8   |
| Bolt             | 0   | 0   | 2   | 6   |
| Bill             | 0   | 0   | 2   | 10  |
| Fake             | 8   | 4   | 2   | 0   |
| Salmon Leap      | 4   | 6   | 8   | 8   |
| Cherry Pie       | 6   | 8   | 6   | 4   |
| Bigfoot Stomp    | 0   | 3   | 5   | 6   |
| Mist Cloak       | 2   | 2   | 4   | 6   |
| Log Roll         | 0   | 0   | 2   | 4   |

2-player: leader = 1st row, trailer = 3rd. 3-player: 1st/2nd/4th. Opening-lap first row: 1st–2nd cannot roll Jay, Bolt, Star, Bill, or Stomp.

**MVP table:** only acorn, peel, bouncer, seeker, mushroom, star, bolt, jay, salmon, pie. Drop every other row, then renormalise with largest remainder so each place column sums to 100. Keep 1st-never-star/bolt/jay and last-place comeback. Opening-lap first row still cannot roll Jay, Bolt, or Star.

| Item        | 1st | 2nd | 3rd | 4th |
| ----------- | --- | --- | --- | --- |
| Acorn       | 30  | 12  | 3   | 0   |
| Peel        | 25  | 15  | 11  | 4   |
| Bouncer     | 19  | 19  | 11  | 4   |
| Seeker      | 6   | 18  | 18  | 12  |
| Mushroom    | 6   | 12  | 14  | 12  |
| Jay         | 0   | 3   | 11  | 16  |
| Star        | 0   | 0   | 5   | 16  |
| Bolt        | 0   | 0   | 3   | 12  |
| Salmon Leap | 6   | 9   | 14  | 16  |
| Cherry Pie  | 8   | 12  | 10  | 8   |

Full table returns in the items-complete wave.

### 5.3 Item list

| Item                              | Behaviour                                                                                                    | MVP                                   |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------- |
| Bouncer                           | Forward 46 m/s, back 40, trail, 6 wall bounces, 7.5 s                                                        | yes                                   |
| Seeker                            | 42 m/s, home within 48 m and 28°                                                                             | yes                                   |
| Jay                               | 38 m/s to 1st, blast 4.2 m, horn window 6 m                                                                  | yes                                   |
| Bolt                              | Shrink others 450 ticks (Picnic 300), equal duration                                                         | yes                                   |
| Star                              | 450 ticks, +18% vmax, star music                                                                             | yes                                   |
| Peel                              | Drop 1.6 m behind, trail, hop clears, 20 s                                                                   | yes                                   |
| Mushroom                          | 1.00 s at +26% vmax                                                                                          | yes                                   |
| Acorn                             | +2 coins, max 10 track coins                                                                                 | yes                                   |
| Salmon Leap                       | 1.15 s at 1.22× vmax, auto-hop                                                                               | yes                                   |
| Cherry Pie                        | Lob 28 m/s, splat 0.70 s (Picnic 0.35), 18% slow, no spin                                                    | yes                                   |
| Triple Peels / Bouncers / Seekers | Orbit; fire one per press; each orbiting item blocks one hit                                                 | later                                 |
| Triple Mushrooms                  | Fire one per press                                                                                           | later                                 |
| Bubble Shield                     | Absorbs one hit, pops after 600 ticks (10 s). Does not stop Bolt or squash                                   | later                                 |
| Super Horn                        | 0.25 s honk; destroys projectiles and peels within 6.5 m; stumbles karts within 3.2 m; pops Pie and Log Roll | later (MVP Jay dodge = mushroom/star) |
| Cascade Bill                      | 210 ticks (3.5 s) autopilot at 1.45× vmax; steer nudges ±2.5 m; 0.4 s settle                                 | later                                 |
| Fake Crate                        | Drop behind or trail; looks real at 8 m; spin on touch; owner immune 30 ticks                                | later                                 |
| Bigfoot Stomp                     | 7.5 m ring expands at 14 m/s; ground hit = 0.55 s stumble + 20% slow; **hop the ring**                       | later                                 |
| Mist Cloak                        | 240 ticks (4.0 s); seekers and Jay lose lock; mesh opacity 0.35; contact items still hit                     | later                                 |
| Log Roll                          | 1.1 m radius, 11 m/s for 4.0 s; hop clears; hit = 0.45 s stumble + 20% slow                                  | later                                 |

Track coins: Falls **56**, respawn 180 ticks, max 10 held. Coin pickup is MVP-S, same wave as boxes.

### 5.4 Shrink (Thunderbolt)

Scale 0.55, vmax ×0.70, accel ×0.75, handling ×0.88, hop ×0.80. Picnic 300 ticks, Rally+ 450. At most one lightning per lap. Last 45 ticks flash. Camera FOV does not shrink.

### 5.5 Trailing and defence

Hold item: peel/shell/triple sits 1.5 m behind. A seeker that hits a trailing item destroys both and does not spin the kart. Bubble is instant, not trailed. Mist Cloak cannot be trailed.

### 5.6 Projectile readability

Shells cast a blob shadow and whistle. Incoming Jay: TV banner "Steller's Jay!" plus sky shadow 1.2 s before the dive. Incoming seeker: rear chevron if a shell is within 18 m behind. Pie: magenta disc readable at 20 m. Stomp: gold ground circle, 0.4 s telegraph.

### 5.7 Original-item counterplay

| Item          | Counterplay                            | Kid read                                |
| ------------- | -------------------------------------- | --------------------------------------- |
| Salmon Leap   | Shell or bump during the leap          | Silver fish under the kart              |
| Cherry Pie    | Steer around; Bubble; Horn; splat ends | Pie on that pane only, centre 30% clear |
| Bigfoot Stomp | Hop the gold ring                      | Footprint flash, then ring              |
| Mist Cloak    | Drive into them; they still bump       | Kart goes foggy, outline stays          |
| Log Roll      | Hop or go wide                         | Rolling log with a ribbon               |

---

## 6. NPC hazards and living world

`hazardPose` is lap-1. Race/view call `hazardPoseLap`. Phones use max kart `lap`.

| Hazard             | s             | Period         | Warning                | Effect and counterplay                                                   | Picnic                    |
| ------------------ | ------------- | -------------- | ---------------------- | ------------------------------------------------------------------------ | ------------------------- |
| Valley steam train | 66            | 40 s           | Bell, lamps, gates 4 s | Solid. 3, 4, then 6 cars by lap. The overpass at s=30–100 is always open | 3 cars                    |
| Crossing ranger    | 61            | with the train | Stop disc              | Stumble, but stands outside the road                                     | Same                      |
| Falling pinecones  | 190, 204, 214 | 7 s            | Shadow 0.8 s           | Stumble. They roll on after landing                                      | Longer warning            |
| Mist               | 232, 552      | 2.5 s pulses   | Thickens               | Visibility only, from lap 2                                              | Lap 3                     |
| Rolling logs       | 316, 326, 336 | 8 s            | 1.2 s                  | Stumble. Neighbours roll opposite ways. 2 on lap 1, then 3               | 1 log, slower             |
| Elk herd           | 513–517       | 15 s           | Bugle 3 s              | Stumble. 2, 3, then 4 elk                                                | 2 elk, slower             |
| Bigfoot            | 596           | 10 s           | 1.6 s                  | Solid from lap 2, hit = spin. His stomp sends rings along the road       | Lap 3                     |
| Bald eagle         | 764           | 9 s            | Cry and shadow 1.4 s   | Takes 2 coins and knocks a flyer down. Change height or barrel roll      | Off                       |
| Geysers            | 812, 858, 912 | 7 s            | Bubbles 1 s            | Throws swimmers and flyers up, toward the high line                      | Longer warning            |
| Salmon runs        | 826, 880      | 5 s            | Flash 0.5 s            | Stumble. Swim over or under                                              | Smaller                   |
| Whirlpool          | 890           | 12 s           | Swirl 1.5 s            | Skim the rim to be slung out faster. The middle spins the kart           | Off                       |
| Log flume          | 1020          | 9 s            | Roar                   | Same as rolling logs                                                     | Slower                    |
| Mill curtain       | 1028          | always         | Always visible         | 10% speed loss                                                           | Same                      |
| Mill saw           | 1048          | 5.5 s sweep    | Always visible         | Solid, hit = spin. Pass behind the blade                                 | Half speed, shorter sweep |
| Ranger drone       | with the pack | always         | Rotor                  | None                                                                     | None                      |

Hopping clean over a log, cone or stomp ring counts as a trick and gives a boost on landing. A star or bubble prevents the stumble or spin, but solid hazards still block. DRIFT while aloft is a barrel roll, which shakes off the eagle. Picnic warnings are ×1.5. No hazard in the first 8 s after GO (`HAZARD_GRACE_TICKS = 480`). Rescue invulnerability ignores hazards. What each `a`, `b` and `c` means is written above its function in `hazards.ts`.

### 6.2 Fairness

Every solid hazard has a tell ≥ 1.2 s (Picnic ≥ 1.8 s) except the always-visible curtain. CPU shifts line away from active hazards in the next 60 m.

### 6.3 Living world (presentation, post-MVP)

24 depot fans, 12 overlook, 8 Mill Pond. Train passengers: 6 waving quads. Family cameos: four fans, 8-character initials. Eagles: 3 circling + 1 depot perch. Drone follows the leader. 8 non-colliding river salmon, separate from the 6 hazard fish.

Authored hazard tuples live in `falls.ts` (`periodTicks`, `a,b,c`). Do not retune those without a track hash change and a playtest note.

---

## 7. CPU drivers

Racing line from sample `line`. Pure pursuit look-ahead `8 + 0.45 * v`. Hop-drift when the bend can reach the difficulty tier. Family CPUs cash blue; Expert holds orange/purple. `gpBot` returns full `Input` with `gas: true`.

`gpScriptedDrive` already finishes 3 laps without drifting (look-ahead `8 + 0.34 v`, brake if `|err| > 0.55` and `v > 16`). MVP `gpBot` may start from that tape, then add hop-drift and mushroom/star/seeker/peel.

MVP AI: finish 3 laps, stay on road, use mushroom/star, fire seeker if ahead, drop peel if trailed. Full item brain later.

Difficulty maps from Family/Standard/Expert. CPU never writes human steer.

---

## 8. Showcase course: Snoqualmie Falls Grand Prix

Key `falls`. 3 laps × 1200 m, clockwise. The route is authored as straights and corners (`LEGS`), heights (`ROAD_Y`) and widths, and two straights flex so that the lap closes. A CPU finishes in about 3:00, close to the first version. View and sim both read `GpTrack.samples`.

Checkpoints: **0 arm, 300, 620, 930, 0 lap**. Missed split: lap does not count.

### 8.1 Master table

| #   | Section         | s         | Height         | What a driver decides                                                                                 |
| --- | --------------- | --------- | -------------- | ----------------------------------------------------------------------------------------------------- |
| 1   | Railroad Avenue | 0–102     | 0.6→2.2        | Cross the tracks at s=66 or take the overpass on the right                                            |
| 2   | Depot Hairpin   | 102–172   | 2.2→−1.4       | Grass cut inside, s=116–150, for a kart with a boost                                                  |
| 3   | Timber Run      | 172–354   | −2.6→1.2→−2.8  | Cedar Split: low road on the right or boardwalk with a jump on the left. Then Fern Gully and its logs |
| 4   | Creek Log Jump  | 354–416   | −2.8→0.2       | Trick over the creek, gap at s=386–400                                                                |
| 5   | Timber Trestle  | 416–520   | 0.2→9.8        | Narrow climbing curve, 12.4 m wide                                                                    |
| 6   | Switchback      | 520–622   | 9.8→23.6       | Left then right. Rock ledge inside, s=582–612, past Bigfoot                                           |
| 7   | Glider Leap     | 622–700   | 27.2           | Pads at s=632, lip at s=656                                                                           |
| 8   | Falls Gorge     | 700–958   | bed −7 to −8.6 | One canyon, 26 to 34 m wide: fly the upper rings or swim the lower ones                               |
| 9   | Mill Run        | 958–1060  | −6→3.2         | Upper landing stage for gliders, ramp for swimmers, then the mill                                     |
| 10  | Valley Run      | 1060–1200 | 3.2→0.6        | Fast sweeper, pads at s=1112, boxes at s=1132                                                         |

### 8.2 Building blocks

- **Decks** (`decks`) are second roads above the first: the overpass, the boardwalk and the landing stage. A lane overhead is a roof, not ground, in both the sim and the drawing.
- **Blocks** (`blocks`) are solid shapes on the course: the great cedars and four rock pillars. Those with a `top` can be flown over.
- **Air** (`air`) gives the flight ceiling. **Currents** (`currents`) are underwater lanes.
- Boxes: 8 rows × 4 = 32, one row at flying height and one under water. Coins: 64.

### 8.3 Lap-to-lap show (view/audio only; grip unchanged)

| Beat    | Lap 1                    | Lap 2                     | Lap 3                     |
| ------- | ------------------------ | ------------------------- | ------------------------- |
| Sky     | Late morning             | Rain streaks              | Sunset                    |
| Falls   | Mist, faint rainbow 0.25 | Thicker mist              | Full rainbow              |
| Train   | 3 cars                   | 4 cars                    | 6 cars                    |
| Bigfoot | Hidden                   | Steps onto the Switchback | Steps onto the Switchback |
| Elk     | 2                        | 3                         | 4                         |
| Logs    | 2                        | 3                         | 3                         |
| Music   | Theme                    | Theme + rain bed          | Final-lap lift            |

Weather is post-MVP.

### 8.4 Intro shots

Ten shots at s=26, 140, 268, 392, 470, 600, 740, 860, 1000 and 1150.

### 8.5 Authoring notes

Pins every 5 m. `level` is 1 on the trestle and launch deck and −1 in the river. Evergreen Rally is never rewritten.

---

## 9. Visuals

Procedural low-poly, `box` + `batch`, Lambert, vertex colours, canvas textures, no image files, no shadow maps. `packages/view/gp/course.ts` builds from `GpTrack.samples`, never from `pose()`. MVP greybox: road ribbon, rail/cliff colour, water plane, simple 34 m falls sheet, depot block, lodge block, karts with hop/lean/sparks. Full bible below is showcase-complete.

### 9.1 Budgets and LOD

Falls now merges scenery, water, effects and hazards into a few draws per pane. Each kart is one draw. Split screen shows the same detail as a single view. It is cheap because each pane leaves out what cannot be seen:

- `packages/view/gp/sights.ts` lists the parts of the scenery and water that can be seen from each 10 m of road, once for a lens near the road and once for one that flies. A pane draws the listed parts that are in view and face the lens, in full. Past the haze everything has one colour, so there only what stands against the sky is listed. Four panes that look from off the course, and phones, use simpler shapes far from the lens.

Run `node tools/gp-sight.mjs course` after changing the scenery and `node tools/gp-sight.mjs karts` after changing a kart. `tests/gp-sight.test.ts` and `tests/gp-lab.mjs` fail when a list is out of date. Until it is made again, split screen goes back to simpler shapes far away, or draws the karts' buried triangles too.

The table below is the original plan.

Stay inside §1F: 120/280 draws, 90k/180k tris, fog far 160, ≤ 80 mist, one river plane, one waterfall sheet.

| Layer                 | Technique                           | Cap                 |
| --------------------- | ----------------------------------- | ------------------- |
| Road ribbon           | Batched mesh per 80 m, 8 chunks     | 8 draws             |
| Firs                  | Instanced near, impostor after 70 m | 2 near + 1 impostor |
| Crowd                 | festival2 fan, impostor after 70 m  | 2 draws             |
| Landmarks             | `batch()` each building             | 1–2 draws each      |
| Waterfall             | 1 sheet + 1 foam plane              | 2 draws             |
| Mist / rain / bubbles | InstancedMesh                       | 80 / 48 / 64        |
| Coins / boxes         | Instanced                           | 2 draws             |

Drop order if 4-way p95 > 16.7 ms: rain 48→16, mist 80→40, crowd impostors from 50 m, foam off, caustics off. Never drop rings, gates, coins, or karts. Phone: mist 32, rain 12, bubbles 24.

### 9.2 Sky palettes

Lap 1 zenith `#3d7ea6` horizon `#d7efe4` fog near 28 far 160. Lap 2 zenith `#4a5d6a` horizon `#9aafb4` fog near 18 far 120. Lap 3 zenith `#3a2a62` horizon `#ffb070` fog near 26 far 150. Mount Si is two cones on the sky cylinder.

### 9.3 Waterfall, river, gorge

Toy falls **34 m** from lip y≈24 to pool y=−3.6, plus a 12 m mist column. Lore quotes 268 ft. Sheet 18 m wide × 34 m tall, UV scroll 0.55/s. River plane opacity 0.62. No planar reflection.

### 9.4 Landmark recipes (primitive counts before batch)

Depot ~40. Train Shed ~70. Lodge ~50. Sunken truck ~14. Bigfoot 9 primitives, height 2.6 m. Elk 8 primitives, max 4. Eagle 5 primitives, 3 instances. Finish arch: two cedar posts 0.5×4.2.

### 9.5 Underwater post

Fog `#1a5a68` near 6 far 42. Caustic opacity 0.28, off on phone. 64 bubbles. 4 light shafts. +6% FOV, 0.6 Hz wobble.

### 9.6–9.7 Kart presentation

Lean max 0.18 rad. Glider opens over 10 ticks. Propeller deploys in 8 ticks. Particle cap 120 host-wide.

### 9.8 Camera

| Param         | Default                        | Range     |
| ------------- | ------------------------------ | --------- |
| Distance      | 5.35 m + 1.6*(v/vmax)          | 4.6–7.4   |
| Height        | 2.45 m                         | 2.1–3.0   |
| Look-ahead    | 6.8 m                          | 5.5–8.5   |
| FOV base      | 60°                            | 56–66     |
| FOV speed     | +9° * (v/vmax)                 | +6–12     |
| FOV boost     | +7°                            | +4–10     |
| FOV star/bill | +5° extra                      |           |
| Yaw lag       | 0.11 s                         | 0.07–0.16 |
| Drift look    | 38% of drift angle             | 25–50%    |
| Land punch    | 0.08 m dip, 6 ticks            |           |
| Wall shake    | 0.12 s, 0.04 rad               |           |
| Glide         | height +2.2 m, distance +1.8 m |           |
| Water         | wobble 0.6 Hz                  |           |

Speed lines opacity `clamp((v/vmax - 0.70)/0.30, 0, 1)` plus 0.35 during boost. Winner finish orbit 2.4 s. Pie splat that pane only, 0.70 s (Picnic 0.35 s), opacity 0.72, centre 30% clearer. Legacy chase stays FOV 61.

### 9.9 HUD

Per pane: place, lap `1/3`, coins `n/10`, item roulette, spark pip, wrong-way, incoming Jay. Minimap on in 2–4 way split. 3 m / 4-way sizes: place 64 pt (punch 76), lap 28, item 72, spark 18, coins 24, minimap 120×120, wrong-way 36, caption 28. Identity is colour and ●▲■★. Lightning full-white ≤ 2 frames. Star rainbow ≤ 3 Hz. Train lamps ≤ 2 Hz.

---

## 10. Audio

GP engine pitch `v / vmax_class`. Cues drain from `GpEvent`. Star music ducks course to 0.25. Final lap +9 BPM. Mix: music 0.70, engines 0.55, items 0.85, ranger 0.90, UI 0.60. MVP: hop, land, drift spark, mini-turbo, wall, coin, item fire, countdown, GO, lap. Full cue list post-MVP.

---

## 11. Race-flow moments

MVP flow: 180-tick Ranger countdown (lamps 3-2-1-GO), race, finish times. Full ceremony is post-MVP. Flyover skip after first visit (`kart:gpIntroSeen`). Intro camera never steps sim. GP countdown does.

| Beat             | Duration                | What                                                    |
| ---------------- | ----------------------- | ------------------------------------------------------- |
| Flyover          | 7.5 s, skip after 1.0 s | `introShots`; sim not stepped                           |
| Grid + sting     | 2.4 s                   | Name plates; sim not stepped                            |
| Ranger countdown | 3.0 s = 180 ticks       | 3 / 2 / 1 / GO; rocket sampling                         |
| GO               | 0.7 s                   | Matches today's post-GO hold                            |
| Lap 2 banner     | 1.2 s                   | `GpEvent` `lap`                                         |
| Final lap        | 1.6 s                   | Leader starts lap 3; jingle; +9 BPM                     |
| Wrong-way        | while true              | live sim: `along < -1.5`; HUD after 40 ticks            |
| Finish           | existing + 2.4 s        | Winner orbit                                            |
| Podium           | 6.0 s, skippable        | Top 3 hop up                                            |
| Award            | 3.0 s                   | Mini-turbo ace, Clean glide, Coin hoarder, Photo finish |

### 11.2 Delights

Showcase-complete: lap weather, 12 ranger barks ≤ 1.4 s, 6 lore cards, Twin Peaks-safe eggs (pie, log, owl at s=334, lodge), postcard, family cameos. Later: photo mode, Falls Run missions, day-night cup, playable avatars, commentary. No character names, no plot.

---

## 12. Live tuning panel

`apps/host/gp-tune.ts`, `?tune=1` or Pause → Tune. Hidden from phones. Sliders bind `TUNE_SPEC`. Buttons: Reset, **Copy JSON**, **Paste JSON**, Apply to next race. Live-apply only in Test drive, sets `liveTune`. Ranked paths ignore the panel.

Every physics/camera/item number lives in `GpTune`. Camera keys hash with the rest.

MVP ships Copy/Paste JSON and Apply to next race. Live mid-race sliders can follow in the same panel if cheap.

---

## 13. Feel checklist (human)

Tick on a real TV + phone. **Must** is required before calling the showcase "MK-like" (Wave 5–6). MVP uses the subset in §15.0 and §22.

### Start

- [ ] Must: Flyover shows falls and gorge; skip works. _(post-MVP)_
- [ ] Must: 3-2-1-GO lamps read from the couch.
- [ ] Must: Rocket whoosh and burnout sputter are obvious; auto-gas cannot burnout.
- [ ] Should: Character sting. _(post-MVP)_

### Drive

- [ ] Must: Kart goes where you steer; no hidden auto-steer.
- [ ] Must: Racer straight test §2A.
- [ ] Must: Hop visible; neutral hop clears a peel.
- [ ] Must: Steered hop snaps within ~0.12 s.
- [ ] Must: Counter-steer aims the slide; into-drift charges faster.
- [ ] Must: Sparks blue → orange → purple; whoosh matches colour.
- [ ] Must: Purple needs a long corner.
- [ ] Must: Skye carves tighter; Bruno shoves and slides wider.
- [ ] Must: Grass is slow; star/mushroom ignore it.
- [ ] Must: Wall hit cancels drift and feels like a bump.
- [ ] Must: Dedicated Drift hold; gas default; Auto-gas switch.
- [ ] Must: Holding Drift keeps accelerating if the thumb left GAS.
- [ ] Should: Slipstream after ~1 s.
- [ ] Should: Dash brake-drift on Depot Hairpin.

### Air / glide / water

- [ ] Must: Creek ramp; trick press gives landing boost.
- [ ] Must: Glider opens; up floats, down dives; miss = rescue.
- [ ] Must: CLIMB chip only while gliding.
- [ ] Must: Underwater slower, floatier, readable.
- [ ] Must: Rescue ~2.4 s, facing forward, items kept.

### Items

- [ ] Must: Roulette ~1.4 s, early stop, readable.
- [ ] Must: 1st mostly acorns/peels/bouncers; last can roll star/lightning.
- [ ] Must: Green bounces; red seeks; trailing blocks a red.
- [ ] Must: Jay flies to 1st with a banner.
- [ ] Must: Star music + rainbow; lightning shrinks others equally.
- [ ] Must: 10 coins helpful, not a permanent mushroom.

### Race show / family / speed / wow

- [ ] Must: Lap 2 banner; FINAL LAP when leader starts lap 3. _(banner post-MVP; 3-lap finish is MVP)_
- [ ] Must: Wrong-way if you turn around.
- [ ] Must: Picnic + Kid finishes 3 laps. _(Family wave)_
- [ ] Must: Evergreen, battle, cups, trials, Studio still play.
- [ ] Must: GP feels faster than today's 17 m/s cruise.
- [ ] Must: Hairpin reads as Snoqualmie: depot, falls, lodge, Mount Si. _(MVP greybox: depot + falls readable)_
- [ ] Must: Golden hashes unchanged; snapshot < 7500; `?gp=0` hides Falls.

### 13B. Family checklist (Wave 6 gate)

- [ ] Must: 6-year-old holds GAS and steers on SE-class phone; GAS→DRIFT hop does not cut gas.
- [ ] Must: Auto-gas off by default; Swap sides persists; keys ≥ 56 pt; SE GAS ≥ 80 pt.
- [ ] Must: Tilt default off; HTTP LAN explains tilt unavailable.
- [ ] Must: Kid preset finishes Picnic; Racer has no wall nudge on the straight test.
- [ ] Must: Item auto-use never fires a shell at a sibling.
- [ ] Must: Drift School or Skip on first seat; coach marks ≤ 6 words.
- [ ] Must: Picnic last human within 45 s of winner; Picnic spin ≤ 0.70 s; lightning ≤ 5.0 s once per lap.
- [ ] Must: Jay does not hit 1st twice within 8 s.
- [ ] Must: Place/lap/item readable at 3 m; lightning ≤ 2 frames; reduced motion kills shake.
- [ ] Must: Rematch in two taps; dropped phone pauses with seat name; keyboard + phones in one heat.

### Knob map (`?tune=1`)

| Complaint                       | Turn this                                           |
| ------------------------------- | --------------------------------------------------- |
| Kid cannot hop bananas          | `hopVy` up                                          |
| Kart snaps too hard             | `snapYaw` / `snapKickOut` down                      |
| Drift won't start               | `driftEnterSteer` / `driftEnterSpeed` down          |
| Purple too easy                 | `tierPurple` up                                     |
| Kid flies off every bend        | Kid Smart Steer; `classPicnicGrip` up               |
| Adult says the game is steering | that seat Racer; confirm §2A                        |
| Walls stop the kart dead        | `wallSpeedLoss` down                                |
| Spins last forever              | `spinPicnicSec` / `spinSec`                         |
| Last place a minute behind      | Picnic gap rule; last-place item weights            |
| Camera sickness                 | `calmCamera` 1, `cameraShake` 0, `camFovBoost` down |
| Phone buttons missed            | Larger buttons; SE 56 pt floor                      |
| Too loud                        | Music off; effects slider                           |

---

## 14. Tuning defaults

Authoritative table: `TUNE_SPEC` / `DEFAULT_TUNE` in `packages/gp/tune.ts`. `clampTune` fills missing keys from defaults. `hashTune` sorts keys.

| Key                  | Default | Min   | Max   | Step   |
| -------------------- | ------- | ----- | ----- | ------ |
| hopVy                | 4.05    | 3.2   | 4.8   | 0.05   |
| gravity              | 26      | 22    | 32    | 0.5    |
| driftEnterSteer      | 0.28    | 0.18  | 0.40  | 0.01   |
| driftEnterSpeed      | 8.5     | 6     | 12    | 0.1    |
| snapTicks            | 7       | 4     | 12    | 1      |
| chargeIntoMul        | 1.55    | 1.2   | 2.0   | 0.05   |
| tierBlue             | 54      | 48    | 66    | 1      |
| tierOrange           | 108     | 96    | 126   | 1      |
| tierPurple           | 168     | 150   | 190   | 1      |
| mtBlueSec            | 0.55    | 0.40  | 0.80  | 0.05   |
| mtOrangeSec          | 1.05    | 0.80  | 1.40  | 0.05   |
| mtPurpleSec          | 1.65    | 1.30  | 2.10  | 0.05   |
| trickWindow          | 14      | 10    | 18    | 1      |
| rocketPerfectTicks   | 10      | 6     | 16    | 1      |
| slipstreamTicks      | 66      | 48    | 90    | 1      |
| rescueTicks          | 146     | 110   | 180   | 1      |
| rouletteTicks        | 84      | 60    | 120   | 1      |
| starTicks            | 450     | 360   | 540   | 15     |
| lightningTicks       | 450     | 300   | 540   | 15     |
| coinVmaxEach         | 0.0035  | 0.002 | 0.006 | 0.0005 |
| camFovBase           | 60      | 56    | 66    | 1      |
| camFovBoost          | 7       | 4     | 10    | 0.5    |
| shellBouncerSpeed    | 46      | 38    | 54    | 1      |
| spinPicnicSec        | 0.70    | 0.50  | 0.90  | 0.05   |
| spinRallySec         | 0.90    | 0.70  | 1.05  | 0.05   |
| lightningPicnicTicks | 300     | 240   | 450   | 15     |
| jayRepeatSec         | 8       | 4     | 12    | 0.5    |
| draftGapSec          | 8       | 5     | 12    | 0.5    |
| gapPicnicSec         | 45      | 30    | 60    | 1      |
| gapRallySec          | 55      | 40    | 75    | 1      |
| smartSteerYaw        | 0.22    | 0.10  | 0.35  | 0.01   |
| wallSoftMul          | 0.64    | 0.40  | 1.00  | 0.02   |
| rescueFastMul        | 0.75    | 0.55  | 1.00  | 0.05   |

Working-tree `TUNE_SPEC` already contains the 12 family keys. Wave 1C still adds the original-item keys and `waterCharge` in §C11. Until those keys exist, code uses the numeric defaults written in §2A / §2C / §4.7 / §5. `hashTune` already changed in the working tree because family keys landed. No ranked GP records exist yet; freeze the hash after original-item keys.

---

## 15. Execution playbook (from current state)

Agents are Grok coding agents. The only human tester is the owner. One integrator owns `apps/host/main.ts`, `packages/view/index.ts`, and `apps/pad/*`. No other agent edits those files.

Every task brief lists: inputs, outputs, files owned, files forbidden, acceptance, done.

Global done for every wave: `npm run check` green; golden hashes unchanged; `setGpTrack(null)` in GP `afterEach`; no `Math.random` in `packages/gp`.

### 15.0 MVP cut line

**In the first playable build**

- Falls session load, kill switch, lazy import
- Greybox ribbon + water + falls sheet + depot/lodge blocks
- Physics: gas, brake, steer, hop, drift, snap, mini-turbo, offroad, walls, ramps, glide, water, rescue, 3 laps, checkpoints at 0/280/560/860/0
- 180-tick countdown and rocket start
- 3 CPU rivals that finish
- Items: acorn, peel, bouncer, seeker, mushroom, star, bolt, jay, salmon, pie; trailing peel/shell; MVP weights in §5.2
- 28 box pickups and 56 coins
- Hazards: train, logs, salmon
- Keyboard GP map; phone Gas+Drift; Drift-implies-gas; Auto-gas switch; keys ≥ 56 pt
- HUD lap/place/item/sparks/coins
- Tune Copy/Paste JSON, Apply next race, Restart
- Smart Steer off straight-line test
- Legacy golden + `?gp=0`
- Wave 2R fixes: missing gas is not auto-gas; wrap window; no flyover auto-step; scratch cloneable

**Out of the first playable (later showcase waves)**

- Flyover, sting, podium, awards, lore, postcards, barks
- Tilt, HTTPS LAN, Drift School, mixed KEYS+phones, Rematch-from-podium
- Weather, crowd, kart flourishes, garage parts
- Items: triples, bubble, horn, bill, fake, stomp, cloak, logRoll
- Hazards: elk, pinecones, eagle snatch, bigfoot, flume, mist curtains
- Full Family checklist, Picnic gap guarantee, ranger draft
- GP trials/ghosts, extrapolation

Owner plays Rally, hazards on, Auto-gas off, one phone + keyboard rehearsal.

### 15.1 Remaining waves

```
DONE  Wave 0  golden, types, hash, tune, flag, contracts, Race.gp   committed
DONE  Wave 1  track, falls, session, stats, view-codec             committed
WIP   Wave 2  physics / drift / hazards                            uncommitted; tests green
WIP   Wave 3  race.ts                                              uncommitted; 3-lap tape green

NEXT  Wave 1R residual track safety                 serial, 1 agent
THEN  Wave 1C contract additions                    serial; skip keys already in the working tree
THEN  Wave 2R residual sim fixes                    adopt in-flight files; add the missing tests
THEN  Wave MVP-S 28 boxes + coins + MVP items + gpBot
THEN  Wave MVP-I integrator + greybox + pad + HUD   serial; first owner build
THEN  Wave 4  remaining items/hazards/AI polish     after MVP notes
THEN  Wave 5  flow, bible visuals, weather, audio   after feel notes
THEN  Wave 6  Family controls/school/fairness
THEN  Wave 7  extrapolation
```

Do not start MVP-I while any Wave 1R / 1C / 2R / MVP-S acceptance test is red. Greybox mesh files may be drafted after Wave 1; they must not edit `view/index.ts` until MVP-I.

### 15.2 Task briefs

#### Wave 1R — residual safety

- **Inputs:** `track.ts`, `gp-track.test.ts`, this plan §1D.
- **Outputs:** `project` documented; `at`/`corridor` out-params that do not allocate; bench gate 40 ms; optional `copyHit` helper.
- **Owns:** `packages/gp/track.ts`, `tests/gp-track.test.ts`.
- **Forbidden:** `falls.ts` layout, host, pad, sim, golden hashes.
- **Accept:** windowed vs full scan 200 poses still < 0.05 m; 10k project median of 3 runs < 40 ms; two successive `project()` calls without copy do not silently corrupt a stored hit if the caller used `out`; `at`/`corridor` usable from a hot loop without alloc. Internal scratch already exists; the remaining bug is the returned object literal.
- **Done:** check green; Falls hash stays `e6b140c2` if samples unchanged.

#### Wave 1C — contract pass

- **Inputs:** §C11, live types/hash/tune/codec/contracts.
- **Outputs:** appended unions, optional fields, tune keys, hash append, Status/Input additives.
- **Owns:** `types.ts`, `hash.ts`, `tune.ts`, `view-codec.ts` (enum order only), `contracts/index.ts`, `tests/gp-core.test.ts`, `tests/gp-codec.test.ts`.
- **Forbidden:** host/pad/view/sim bodies; changing existing enum order.
- **Accept:** old `controls` packet parses; codec round-trips every new item/event; after original-item keys land, `hashTune` stays stable; missing optional timers hash as 0; golden hashes unchanged.
- **Done:** §C11 boxes ticked; golden green.

#### Wave 2R — residual sim fixes

- **Inputs:** in-flight `physics.ts` / `drift.ts` / `race.ts`, §C7, §1E, §4.7, this snapshot.
- **Outputs:** missing-gas rule; wrap window; flyover non-step; water charge 0.90; scratch fields on kart/state; tests that fail on the old bugs.
- **Owns:** `physics.ts`, `drift.ts`, `race.ts`, `tests/gp-physics.test.ts`, `tests/gp-drift.test.ts`, `tests/gp-race.test.ts`. Adopt in-flight files.
- **Forbidden:** host, pad, `falls.ts` unless a station is proven undrivable (then stop). Do not rewrite physics from scratch.
- **Accept:** hop peak 0.32 m ±0.03 still green; glide from s=652 still lands; 3-lap tape still finishes with `k.next===12`; rest input `{steer:0, brake:false}` with **no** `gas` field does not accelerate a non-autoGas seat; wrap at s=0 uses `wrapS < 2`; `flow='flyover'` does not increment `race.tick`; water drift charge ×0.90; `structuredClone` of a mid-hop race continues identically for 30 ticks.
- **Done:** those tests green; golden unchanged.

#### Wave 2A/2B/2C — already green, keep green

Physics, drift, and hazard tests listed in the snapshot stay green through every later wave. Hazards hot path switches to 1R `at`/`corridor` out-params. Do not reopen hop, tiers, rescue, or hazard periods.

#### Wave MVP-S — boxes, coins, items, CPU

- **Inputs:** Wave 1C unions, Wave 2R green `stepGp`, §5.2 MVP table, §7 MVP AI.
- **Outputs:** 28 `GpBoxState` pickups; coin pickup; working `items.ts`; `ai.ts` `gpBot`; `tests/gp-items.test.ts`; `tests/gp-ai.test.ts`; codec 28 box bits.
- **Owns:** `packages/gp/items.ts`, `packages/gp/ai.ts`, `race.ts` box init, `view-codec.ts` box packing, those two test files, `packages/gp/index.ts` exports.
- **Forbidden:** host, pad, view, `falls.ts` layout, golden hashes, remaining item ids beyond the MVP ten plus trailing peel/shell.
- **Accept:** `gp.boxes.length === 28`; driving through a box grants an item and sets that pickup cool to 150; coin pickup increments `k.coins` to max 10; 200 draws, 1st never rolls Jay/Star/Bolt; trailing peel or shell blocks a seeker; pie splat ends at 42 ticks; mushroom 1.00 s; star/bolt 450 ticks; 20 seeded Rally races, 3 CPUs finish 3 laps, none outside the corridor except authored falls.
- **Done:** those tests green; `stepGp` still deterministic.

#### Wave MVP-I — first playable integrator

- **Owns:** `main.ts`, `view/index.ts`, `packages/view/gp/*` greybox, camera v1, `apps/pad/*` GP branch, `gp-hud.ts`, `gp-tune.ts`, `setup.ts` Falls card, `gp-flag` wiring.
- **Forbidden:** rewriting join/hello, cup storage schema, legacy pad when `engine!=='gp'`.
- **Accept:** select Falls, drive with keyboard, drive with one phone, Auto-gas switch, 3 CPUs, 3 laps, items spawn, train visible, `?gp=0` hides Falls, Snow Circuit Space=brake, golden green, snapshot < 7500 if a phone chase is on. Keyboard rest (no gas key) does not move the kart.
- **Done:** owner can complete the §22 MVP script.

#### Wave 4 — remaining items, hazards, AI

- **Owns:** `items.ts`, `hazards.ts`, `ai.ts`, matching tests. Append-only enums already landed in 1C.
- **Forbidden:** host/pad except HUD item icons if MVP-I left a stub; `falls.ts` tuples without a playtest note.
- **Accept:** full §5.2 table sums to 100; triples/bubble/horn/bill/fake/stomp/cloak/logRoll match §5.3; elk/pinecones/eagle/bigfoot/flume/mist match §6; Expert CPU holds orange.
- **Done:** item and hazard tests green; golden unchanged.

#### Wave 5 — ceremony, bible visuals, audio

- **Owns:** `packages/view/gp/*`, `apps/host/gp-*.ts` flow/audio. Integrator still owns `main.ts` / `view/index.ts` wiring.
- **Accept:** flyover skip, podium, final-lap lift on `leaderLap===3`, §9 budgets, §13 Must list except Family-only rows.
- **Done:** owner ticks Drive + Air + Items + Race show Must rows that are not marked Family wave.

#### Wave 6 — Family

- **Owns:** pad assists UI, Drift School, mixed seats, Family checklist.
- **Accept:** §13B every Must row.
- **Done:** owner runs one Picnic Kid heat and one Rally family heat.

#### Wave 7 — extrapolation

- **Owns:** only the new `courses/<key>.ts` plus view recipes for that key.
- **Forbidden:** rewriting Falls, Evergreen, or legacy engines.
- **Accept:** compile tests per new course; golden hashes unchanged; Falls still loads.
- **Done:** owner picks the next place after saying Falls is the course.

### 15.3 Parallelism and integration checkpoints

- 1R then 1C then 2R are serial.
- Greybox view may start after Wave 1 (samples exist) but must not edit `view/index.ts` until MVP-I.
- Pad layout HTML/CSS may be drafted as notes, but only MVP-I edits live pad files.
- MVP-S waits on 1C unions and Wave 2R green.
- Checkpoint A: after Wave 2R, headless hash + 3-lap tape + missing-gas test + clone test.
- Checkpoint A2: after MVP-S, 20 seeded CPU finishes + MVP item tests + 28 boxes.
- Checkpoint B: after MVP-I, owner couch.
- Checkpoint C: after Wave 5, full feel Must list.
- Checkpoint D: after Wave 6, Family checklist.

### 15.4 Stop and escalate

Stop, do not improvise, if:

1. A golden hash fails.
2. A file outside §1G must change.
3. Falls compile tests fail after a layout edit.
4. `project` windowed result diverges from full scan by ≥ 0.05 m.
5. Snapshot JSON ≥ 7500 bytes.
6. `stepGp` median ≥ 0.30 ms on the MacBook after a real bench, not a noisy first run.
7. Legacy course sets `race.gp` or `setRoute(null)` draws Snow while Falls is selected.
8. Assist-off straight test fails (hidden centreing).
9. An item or hazard kind is not in the live union.
10. Two agents need `main.ts` in the same wave.
11. Owner reports nausea, a kid cannot hit GAS, or a kart falls through the glide deck.
12. Determinism hash differs across two identical runs.
13. An agent starts a second `physics.ts` / `race.ts` instead of adopting the in-flight files.
14. `stepGp` auto-steps flyover/sting/finish, or the lap wrap window stays at 0.45 of the lap, after Wave 2R was marked done.
15. A GP rest input with no `gas` field accelerates the kart while Auto-gas is off.
16. Item boxes still use 7 row states after MVP-S was marked done.
17. `structuredClone(race)` mid-drift changes the next 30 ticks.

Escalate to the owner with: wave, test name, hash or screenshot, and the smallest rollback.

### 15.5 Per-module acceptance (numeric)

| Module      | Acceptance                                                                                         |
| ----------- | -------------------------------------------------------------------------------------------------- |
| golden      | stored hex unchanged                                                                               |
| track       | 575 samples; widths ±0.5 m; 28 pickups; 56 coins; checkpoints include s=0 lap                      |
| physics     | hop 0.32±0.03 m; no NaN 600 ticks; missing gas does not accelerate                                 |
| drift       | tiers 54/108/168; landing buffer                                                                   |
| race        | `k.next===12`; countdown 180; rescue 146; wrap at s=0                                              |
| items MVP   | 1st never Jay/Star/Bolt in 200 draws; trailing blocks seeker; pie splat ends at 42 ticks; 28 boxes |
| hazards MVP | train/logs/salmon pose = view at tick 0/60/2400                                                    |
| ai MVP      | 20 seeded Rally races, 3 CPUs finish, none outside corridor except falls                           |
| codec       | JSON < 7500; pose round-trip 0.01 m; 28 box bits after MVP-S                                       |
| integrator  | golden green; `?gp=0`; rosemary never sets `race.gp`                                               |
| pad         | old packet parses; Drift hold sends gas; SE keys ≥ 56 pt                                           |

---

## 16. Testing

- Golden hashes; gp-lint; determinism 100 seeded races once AI exists (MVP: 20).
- Physics/drift/race/items/hazards/codec/track tests as §15.5.
- Wave 2R adds: missing-gas rest, wrap window, flyover non-step, clone continuity, water charge.
- Flow: lap events at wrap, final lap when leader starts lap 3, wrong-way 40 ticks.
- Snapshot size; phone interpolation uses `gpView`.
- Assist-off straight test.
- Existing `npm run check` and browser suites unchanged.
- `tests/gp-live.mjs` optional smoke: load Falls, 10 s drive, return to lobby, load Snow.

---

## 17. Extrapolation to the other six courses

Each course stays on the legacy engine until it gets a GP remake. Evergreen Rally is **not** remade; Falls is the Snoqualmie GP. Shared GP rules (classes, items, flow, checklist) apply to every remake. Course-specific work is geometry, hazards, intro shots, music sting, one signature set piece, one local item reskin or original, and one living-world beat. Each remake is a new `GpCourse` plus `compileTrack`. New item ids, if any, are additive union members. The frozen signatures do not change.

Falls originals (Salmon Leap, Cherry Pie, Bigfoot Stomp, Mist Cloak, Log Roll) stay in the global GP table unless a remake swaps **one** of them for a local original of the same weight. Comeback MK analogues never leave the table.

### Snow Circuit — practice stadium

A short 3-lap drift school, 320 m × 3, Picnic default. Signature: a banked oval with one teaching ramp and a foam pit that is water-lite (slow, splash, no propeller). Hazard: none, or a single rolling crate with a 2 s tell. Item: none new. Living world: the existing stadium crowd. This course exists so a kid can learn hop, sparks and rocket before Railroad Avenue. No flyover longer than 4 s.

### Rosemary Run — Murrieta home, sports park, school

Neighbourhood GP. Signature set piece: a driveway hop into a sprinkler "water" lane that is a shallow splash, then a school-crossing bottleneck with a crossing-guard ranger. Second beat: sports-park dirt infield as a mushroom cut around a baseball diamond, risk = slower dirt unless boosted. Hazards: bouncing balls with gold warning marks, sprinkler pulses, the crossing guard's stop disc. Local item: **Sprinkler Pop** — a 5 m wet patch that cuts grip for 2 s; hop or go around; Picnic patches are smaller. Living world: sprinklers tick from `hazardPose`, kids on bikes as visual-only far impostors, porch lights on lap 3. Sunset is the home-street default. Keep the streets readable; this is the first family GP after Falls.

### Citrus Crossing — Lindsay groves and rail

Long straights for slipstream. Signature: a dirt grove shortcut under orange trees, two train crossings, and an irrigation splash that is the course's water beat (short, 40 m, oranges bobbing as coins). Hazards: trains with bells, rolling fruit crates, a grove sprayer mist curtain. Local item: **Orange Peel-out** — a triple-peel reskin that also leaves a 1 s sticky patch; hop clears. Living world: pickers waving from ladders (visual), a fruit-stand crowd at the finish, dusk on lap 3. Do not reuse the Snoqualmie train mesh without a citrus recolour; same timing grammar.

### Japantown Dash — San Francisco

Hills, tight streets, plaza fountain splash. Signature: a downhill hairpin where inside drift (Skye) shines, then a fountain plunge of 30 m, then a climb. Hazards: a cable-car cameo on a crossing with a bell tell, soft crowd walls that bump rather than spin, paper-lantern poles as rails. Local item: **Lantern Lift** — a 2 s glide hop over a blocked alley; landing is marked with paper lanterns. Living world: festival fans, gulls, fog that thickens on lap 2 like Falls rain. Keep streets 12–16 m; bottlenecks 8 m. No real business names on shopfronts.

### Jetstream Junction — El Segundo airport

Longest glide after Falls. Signature: a runway launch, a glide over taxiways with updrafts from jet blast (telegraphed by a heat shimmer), landing on a terminal service road bottleneck. Hazards: shuttle buses with amber lights 3 s early, a plane flyover that is visual plus a 0.4 s camera shake, never a collider. Local item: **Tailwind** — 1.4 s slipstream-like boost that also works in the air. Living world: windsocks, baggage carts as slow solids on Picnic-off difficulty, tower lights on lap 3. Rings every ~25 m, miss = rescue, same as Falls.

### Retro Row — Long Beach 4th Street sunset

Visual showpiece. Signature: sunset lighting from lap 1, a tram hop, a pier jump into a short underwater beat under the pier pilings, then a climb back to the neon row. Hazards: tram with a bell, pedestrian soft hazards on Picnic-wide sidewalks, a gull that steals a held item only on Dash. Local item: **Neon Bubble** — Bubble Shield reskin with a longer pop flash; same rules. Living world: shop neon as emissive vertex colours, crowd on the sidewalk, a lighthouse sweep as a rotating light cookie (no shadow map). The pier jump is the postcard.

### Evergreen Rally — Snoqualmie

**Unchanged legacy.** Do not convert. Its stacked-box waterfall, timber bridge and logging camp stay as they are. A Falls GP finish can stamp Snoqualmie without retiring the Evergreen stamp; exact stamp rules wait for Phase 7 so current passport tests stay green. `passport.ts` `stops` does not include `falls` today.

Road-trip stamps: same wait. Each remake adds intro shots, a lore card set, and a postcard. Day-to-night cup lighting is a Phase 7 wrapper around these palettes, not a second mesh.

---

## 18. Out of scope for the showcase

Anti-gravity, 24-player grids, open-world free roam, battle-mode GP items, online ranked, Studio GP tracks, playable family avatars, photo mode, Falls Run missions, day-to-night cup, commentary. Garage parts off until stock Drive checklist. Slide-to-drift, iPhone `navigator.vibrate`, Picnic+Dash mixed heats: out.

Studio, `parseRaceRoute`, and `coursePackets` stay on the 10 m legacy road. GP tracks are not Studio exports.

---

## 19. Consistency ledger

| #   | Conflict                                                                | Resolution                                                                                                                                                                    |
| --- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | v5 said 182 vitest cases                                                | Working-tree suite is 260 including golden + gp tests. Original 182 stay.                                                                                                     |
| 2   | §8 / C3 checkpoints `0, 280, 560, 860, 1150`                            | Live Falls lap mark is **s=0 kind `lap`**. 1150 is the lap length, not a checkpoint station.                                                                                  |
| 3   | §1.5 / §8 "roads 16–24 m"                                               | Full widths are **9–22 m**. Start 22, bridge 9.                                                                                                                               |
| 4   | Switchback y=24 at s=640                                                | Compiled y=23.29 at 640, 24.04 at 650. Deck holds 24.                                                                                                                         |
| 5   | Start y 0.00 vs compiled                                                | Match: compiled s=0 y=0.00.                                                                                                                                                   |
| 6   | `statsFor(seat)`                                                        | Live signature `statsFor(seat, klass='gp')`.                                                                                                                                  |
| 7   | `project()` 6-arg sketch                                                | Live optional `out`; default scratch. Callers copy.                                                                                                                           |
| 8   | C5 coins as one bitfield                                                | Live `coins` + `coinChunks` when > 32. Falls uses chunks.                                                                                                                     |
| 9   | Zone flags as names only                                                | Live `GP_ZONE` bits 1..256 as §C3.                                                                                                                                            |
| 10  | `GpCourse.key: 'falls'`                                                 | Live `string`. `GpState.key` remains `'falls'` until extrapolation.                                                                                                           |
| 11  | Seam "last sample meets first"                                          | Last sample is 2.0 m before first; closing segment completes the loop.                                                                                                        |
| 12  | Projection "kart xz onto segment"                                       | Live projects in 3D (x,y,z).                                                                                                                                                  |
| 13  | Compile "resample every 2.0 m of measured length"                       | Live keeps authored 1150 and places `s=i*2`.                                                                                                                                  |
| 14  | `applyGpView(..., track: GpTrack)`                                      | Live allows `track \| null`.                                                                                                                                                  |
| 15  | §4.6 climb = gas released                                               | Round-4 CLIMB chip wins. Gas release does not climb.                                                                                                                          |
| 16  | §2.5 Up=gas vs §4.6 Up=climb                                            | Up/W stay gas/cruise. Climb is R / CLIMB / pitch+1.                                                                                                                           |
| 17  | Class names Picnic vs Family                                            | Picnic/Rally/GP/Dash = speed. Family/Standard/Expert = CPU. Kid/Family/Racer = assists.                                                                                       |
| 18  | Default class                                                           | Rally for lobby and MVP. Grand Prix is the 150cc signature tune.                                                                                                              |
| 19  | Item display "Steller's Jay" vs id                                      | Display Steller's Jay; id `jay`.                                                                                                                                              |
| 20  | Hazard/event/item lists in v5 C4 vs live types                          | Live round-2 lists are current. Additives only via §C11 append.                                                                                                               |
| 21  | §12 original-item tune keys                                             | Still absent from working-tree `TUNE_SPEC`. Wave 1C adds them.                                                                                                                |
| 22  | Round-4 family tune keys                                                | Committed tree lacks them. Working tree already has the 12 family keys; Wave 1C skips them.                                                                                   |
| 23  | Camera FOV 61 vs 60                                                     | Legacy 61. GP 60.                                                                                                                                                             |
| 24  | Compile warns on `wall=none`                                            | Not implemented. Treat as rail. Warning is optional later.                                                                                                                    |
| 25  | Grade limit 0.18                                                        | Enforced except ramp/glide zones. Compiled max 0.176 off those zones, 0.247 on them.                                                                                          |
| 26  | Respawn spacing                                                         | Live every 40 m, 29 points. Test: ≤ 60 m behind every station.                                                                                                                |
| 27  | Boxes 28 / coins 56                                                     | Authoring matches. Runtime `initGp` stores 7 row cools. MVP-S expands to 28 pickups.                                                                                          |
| 28  | Hash includes round-3 timers                                            | Not yet. Wave 1C appends.                                                                                                                                                     |
| 29  | `Status.gp.leaderLap/weather`                                           | Pending Wave 1C.                                                                                                                                                              |
| 30  | §15 Wave 0 as future                                                    | Wave 0 and 1 are committed. Playbook starts at 1R. Uncommitted Wave 2/3 files are adopted, not rewritten.                                                                     |
| 31  | 10k project < 20 ms                                                     | Flakes: 45.7 ms under one full suite, ~19–24 ms isolated, 260/260 on a later full run. Gate becomes 40 ms in Wave 1R.                                                         |
| 32  | Zero-alloc `at`/`corridor`                                              | Internal scratch exists; both still return a new object. Wave 1R adds out-params.                                                                                             |
| 33  | §3.2 "physics reads `statsFor(seat)`"                                   | Reads `statsFor(seat, klass)` at `initGp`.                                                                                                                                    |
| 34  | Round-2 vs round-4 controls                                             | Dedicated Drift hold, gas default, Auto-gas switch: consistent.                                                                                                               |
| 35  | Item auto-use lists salmon/cloak                                        | Those ids land in Wave 1C; auto-use stays Family wave.                                                                                                                        |
| 36  | `k.next===12`                                                           | Still correct: 4 marks × 3 laps, arm writes 0, lap mark is s=0. Live 3-lap tape now writes `k.next===12`.                                                                     |
| 37  | Codec `idx()` unknown → 0                                               | After Wave 1C, unknown still must not happen; append-only enums.                                                                                                              |
| 38  | Host countdown wall clock                                               | Unchanged for legacy. GP uses 180 sim ticks.                                                                                                                                  |
| 39  | Space=brake                                                             | Legacy only. GP Space=drift.                                                                                                                                                  |
| 40  | Music lift 72% LENGTH                                                   | GP lifts on `leaderLap===3`.                                                                                                                                                  |
| 41  | Width test stations                                                     | Live test already uses 11/10/8/7/4.5/9/8/8/7/10. Plan now matches.                                                                                                            |
| 42  | `GpInit.assists/autoGas` only                                           | Committed tree: yes. Working tree already has optional assist arrays, `seatClass`, `school`, `parts`.                                                                         |
| 43  | Race lap line                                                           | In-flight `race.ts` uses `CHECKS = [0, 280, 560, 860]` and treats s=0 as the lap wrap. Plan matches that.                                                                     |
| 44  | `hazardPoseLap` signature                                               | Frozen sketch had 4 args. In-flight code adds optional `klass`. Allowed additive.                                                                                             |
| 45  | `GpHazardPose`                                                          | In-flight code adds `radius` and `halfLength`. Allowed additive.                                                                                                              |
| 46  | §4.4 tiers 54/108/168 vs §3.2 `mt` scale                                | Table is the `stats.mt = 1` reference. Runtime threshold = table × `stats.mt`. Tests pin `mt = 1`. Live purple test now passes.                                               |
| 47  | §1F `stepGp` 0.30 ms vs `gp-race` CI cap 1.0 ms                         | MacBook budget stays 0.30 / 0.60. CI gate stays the live 1.0 ms average until a quieter bench lands. This freeze: 0.04–0.10 ms.                                               |
| 48  | §1E wrap `wrapS < 2` vs live `now < 0.45 * lap`                         | Plan window wins. Wave 2R tightens `crossForward` unless a legal tape needs more.                                                                                             |
| 49  | §C7 flyover does not step vs live `stepGp`                              | Frozen C7 wins. Wave 2R stops auto-stepping non-race flows.                                                                                                                   |
| 50  | MVP items vs Wave 4 after integrator                                    | MVP-S lands the ten-item set and `gpBot` before MVP-I. Wave 4 is the remaining roster.                                                                                        |
| 51  | `hashTune` after family keys                                            | `hashTune` sorts `Object.keys(tune)`. Working-tree family keys already changed the default tune hash versus Wave 0. Ranked GP records do not exist yet.                       |
| 52  | Boxes 28 vs compile `boxes.length === 7`                                | 7 rows × 4 lanes = 28 pickups. Codec must pack 28 bits after MVP-S. Today it packs 7 row bits.                                                                                |
| 53  | Rescue / bounce / water / hash identity / glide / purple / 3-lap finish | Green at this freeze. Keep the tests; do not reopen those numbers.                                                                                                            |
| 54  | §15.5 “1st never Bill”                                                  | Bill is not in the MVP roster. MVP gate is 1st never Jay/Star/Bolt.                                                                                                           |
| 55  | Missing `gas`                                                           | Legacy missing gas = auto-gas. GP countdown already treats missing gas as false. GP `fillDrive` still uses `!brake`. Wave 2R: GP missing gas is false unless `autoGas[seat]`. |
| 56  | §1D discrete hold `u < 1`                                               | Compile pin hold is `u < 1`. Runtime `mixSample` holds nearer sample at `u < 0.5`. Plan now states both.                                                                      |
| 57  | Launch deck s=640 level 1                                               | Compiled glide/level-1 starts at s=646; landing level 0 at s=762. Glide test still passes. Do not retune unless the owner reports a fall-through.                             |
| 58  | §4.7 water drift charge ×0.90                                           | No `waterCharge` key and no live mul. Wave 1C adds the key; Wave 2R applies it.                                                                                               |
| 59  | §11 wrong-way heading·tangent < −0.35                                   | Live sim uses `along < -1.5`. Keep live; HUD still fires at 40 ticks.                                                                                                         |
| 60  | Scratch vs `structuredClone`                                            | `pendingMt` and physics counters live in module arrays. Wave 2R moves them onto cloneable state and hashes them.                                                              |
| 61  | Intermediate freeze “5 tests red”                                       | Stale. This freeze: physics/drift/race/hazards green. Remaining work is residual contract bugs plus items/host.                                                               |
| 62  | C7 live tick order vs frozen list                                       | Live inserts slipstream after contacts and runs pads after the items stub. Keep live order; MVP-S fills step 9 without reshuffling seats.                                     |
| 63  | `initGp` starts in countdown                                            | Matches MVP (no flyover). Wave 5 may start in flyover. Countdown stays 180 ticks.                                                                                             |
| 64  | Rally default assist Family vs Smart Steer off                          | Family preset is Smart Steer off. MVP Rally does not wall-nudge. Kid Picnic is the Family wave.                                                                               |

---

## 20. Risk register (top 20)

| #   | Risk                                   | L   | I   | Detection                               | Mitigation                                                   | Owner           |
| --- | -------------------------------------- | --- | --- | --------------------------------------- | ------------------------------------------------------------ | --------------- |
| 1   | Legacy regression                      | M   | H   | golden hashes, e2e                      | kill switch; §1G file list; stop on hash fail                | every wave      |
| 2   | Falls load draws Snow Circuit          | M   | H   | select falls; `gp-live`                 | session sequence §1.4; never `new Track` without `gpTrack()` | MVP-I           |
| 3   | Hidden auto-steer returns              | M   | H   | §2A straight test; owner hands-off      | no centreing term; Smart Steer wall-only                     | physics + owner |
| 4   | Glide deck / riverbed projection steal | M   | H   | multi-level test; owner glide lap       | hintLevel + y-weight 2.4; copy hits                          | track + race    |
| 5   | Scratch `project` corruption           | H   | H   | unit test two karts projecting          | always pass `out` or copy                                    | Wave 1R / race  |
| 6   | 8 KiB snapshot overflow                | M   | H   | codec worst-case test                   | compact view; 7500 cap                                       | codec / MVP-I   |
| 7   | Phone GAS/DRIFT miss on SE             | M   | H   | pad-steering sizes; kid thumbs          | ≥56 pt; Drift-implies-gas                                    | MVP-I + owner   |
| 8   | Hop too small to clear peel            | M   | M   | hop 0.32 test; TV play                  | hopVy 4.05; tune panel                                       | physics + owner |
| 9   | Missing `gas` auto-accelerates         | H   | H   | Wave 2R rest-input test; owner keyboard | GP missing gas = false unless Auto-gas                       | Wave 2R / MVP-I |
| 10  | Countdown desync / rocket fail         | M   | M   | 180-tick test                           | sim ticks, not wall clock                                    | race / MVP-I    |
| 11  | 4-way split drops frames               | M   | M   | MacBook p95; owner TV                   | greybox first; LOD drop order                                | view            |
| 12  | Item cruelty makes a kid quit          | M   | H   | Picnic heat later; MVP Rally            | trailing; Jay dodge; later Picnic caps                       | items + owner   |
| 13  | CPU stuck or flies off                 | M   | M   | 20 seeded finishes                      | corridor clamp; rescue                                       | ai              |
| 14  | Tune panel leaks into cup hash         | L   | H   | cup record after `?tune=1`              | `liveTune` blocks writes                                     | tune / MVP-I    |
| 15  | Contract enum insert reshuffles codec  | M   | H   | codec iterates arrays                   | append-only §C11                                             | Wave 1C         |
| 16  | Integrator collision on `main.ts`      | M   | H   | two PRs touch main                      | only MVP-I edits main/pad/view index                         | EM / agents     |
| 17  | Projection bench flake blocks CI       | H   | L   | full-suite vitest                       | 40 ms gate; correctness tests stay tight                     | Wave 1R         |
| 18  | 7 row boxes ship as “28 boxes”         | H   | H   | `gp.boxes.length === 28`                | MVP-S expands pickups and codec bits                         | MVP-S           |
| 19  | Owner cannot iterate feel              | M   | H   | no JSON export                          | tune Copy/Paste + Restart in MVP                             | MVP-I           |
| 20  | Replay/clone drops landing MT          | M   | H   | clone-continuity test                   | scratch fields on `GpState`                                  | Wave 2R         |

L/I = likelihood / impact, H/M/L.

---

## 21. Verification matrix

| Owner requirement             | Plan             | Automated proof                                                                        | Human proof                                          |
| ----------------------------- | ---------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Realistic MK physics          | §4               | hop 0.32; grip; no centreing; wall bounce                                              | Drive Must: snap, counter-steer, weight              |
| No excessive auto-steer       | §2A, §4.2        | straight test < 0.02 rad / < 0.15 m                                                    | Racer hands off on start straight                    |
| Drift button                  | §2               | pad packet has `drift`; Space=drift on GP                                              | Dedicated hold, not steer+brake                      |
| Gas default + Auto-gas switch | §2, §2A, Wave 2R | GP packet sends explicit `gas`; missing gas does not accelerate; Auto-gas `gas:!brake` | Default GAS visible; switch hides it                 |
| Tilt option                   | §2.8             | permission/HTTP fallback test when built                                               | Chip off by default; HTTP explains                   |
| Shells / lightning / star     | §5               | bouncer bounce; seeker home; bolt shrink equal; star 450                               | TV: bounce, seek, shrink, rainbow                    |
| More fun power-ups            | §5.3 salmon/pie  | leap peel-clear; pie splat ends                                                        | Kid sees tell and way out                            |
| Ramps / jumps                 | §4.5, §8 ramps   | ramp launch vy; trick window 14                                                        | Creek ramp + trick boost                             |
| Glider                        | §4.6, §8.2.7     | glide mode; miss = rescue; far-road test                                               | Climb/dive; gorge readable                           |
| Underwater                    | §4.7, §8.2.8     | water muls; `inWater`; charge ×0.90 after 2R                                           | Riverbed, slower, floatier                           |
| NPC hazards                   | §6               | train/logs/salmon poses                                                                | Telegraph before hit                                 |
| Embellished visuals           | §9               | budget smoke; falls sheet exists                                                       | Depot, falls, lodge, Mount Si from hairpin           |
| Distinct karts                | §3.2             | statsFor seat diffs; Skye inside drift                                                 | Sound-off silhouette / drift type                    |
| 100× showcase course          | §8, §9           | compile bible widths; 10 sections                                                      | Owner: richer than Evergreen                         |
| Extrapolation plan            | §17              | later compile tests per course                                                         | Owner picks next place after Falls feel              |
| Nothing breaks                | §1G, golden      | golden hex; legacy e2e; `?gp=0`                                                        | Snow Circuit still auto-gas, gold meter, Space=brake |

---

## 22. Playtest loop (owner + agents)

### 22.1 Tools in the MVP build

1. **Quick restart.** Results or Pause → Restart. Same course, class, seats. No QR rescan. Target < 3 s back on the grid.
2. **Tune JSON.** `?tune=1` → Copy JSON. Owner pastes into a note named `falls-tune-YYYYMMDD-HHMM.json`. Paste JSON + Apply next race to try a change. Reset defaults restores `DEFAULT_TUNE`.
3. **A/B presets.** Host keeps `kart:gpTune:A` and `kart:gpTune:B`. Toggle applies on next Restart. Default A is shipping tune.
4. **Feel notes.** Pause → Note, or a paper card: `seat, class, preset, lap, station s, complaint, tune key`. Host can download the last 20 notes as JSON. No paragraph required.
5. **Bad-moment replay.** Existing 3.6 s finish clip is not enough. MVP stores the last 8 s of GP poses in the replay ring when the owner taps Mark. Playback is host-only, same interpolator as GP replay. If Mark is late, ship Restart first and add Mark in the next host pass. Replay requires Wave 2R cloneable scratch.
6. **Hash stamp.** HUD debug (`?tune=1`) shows `tuneHash` and `track.hash` so a note names the build.

### 22.2 Owner MVP script (12 minutes)

1. Load Snow Circuit. Confirm gold meter and Space=brake. 1 min.
2. `?gp=0`, confirm Falls hidden. Remove flag. 1 min.
3. Falls, Rally, keyboard. Rest with no gas: kart stays still. Then hold gas, hop, hairpin drift, blue spark. 3 min.
4. Phone Gas+Drift, Auto-gas off then on. 2 min.
5. One full 3-lap with 3 CPUs. Note glide, water, train, items, boxes, coins. 4 min.
6. Copy tune JSON. Write 3 feel notes. Restart. 1 min.

### 22.3 How agents turn feedback into changes

1. Owner note names a station and a complaint. Agent maps complaint → one knob (§13B knob map) or one course station.
2. Agent changes **one** tune key or one authored station, not both.
3. Agent runs `npm run check`. Golden hashes must stay identical.
4. If the change is tune-only, owner A/B on Restart. If the owner prefers B, B becomes the new default in `TUNE_SPEC` in a dedicated commit.
5. Course pin edits change `track.hash`. Cup/trial keys include that hash, so old Falls records do not silently apply.
6. Forbidden: regenerating golden hashes; "fixing" feel by adding centreing; widening enums in the middle; editing legacy tests.
7. If two notes conflict (kid wants more assist, adult wants less), assists stay per-seat. Do not change Racer physics to satisfy a Kid note.

### 22.4 Iteration cadence

Tonight: MVP script. Next session: three notes, one tune A/B. After three sessions with Drive Must passing, open Wave 4 remaining items. Showcase-complete is Wave 5–6. Extrapolation starts only after Falls Drive Must + owner "this is the course."

---

## Appendix A. Frozen golden hashes

See `tests/legacy-golden.test.ts`. Implementation agents copy nothing from this appendix into code; they run the test.

## Appendix B. Live Falls feature counts

ramps 4; glide 1; updrafts 3; rings 10; pads 7; currents 3; decks 3; blocks 5; water 1; falls 2; box rows 8 (32 pickups); coins 64; checkpoints 5; respawns 30; hazards 27; intro shots 10; pins 237; samples 600; hash `59592715`.
