# Family Kart Grand Prix — master plan

Status: v5 (round-4, family playability / controls / onboarding / accessibility / fairness). Iterations are logged in `docs/plans/iterations/`.

Goal: reproduce the signature experience of a Mario Kart race (real steering, hop-drift with
mini-turbo tiers, tricks off ramps, gliding, underwater driving, item roulette with shells,
lightning and stars, rubber-band racing, three laps and a final-lap music lift) inside Family
Kart, then push past it with family-specific places and ideas. One showcase course is built
first and used to tune everything. The other six courses follow once the showcase feels right.

Hard rule: nothing that works today may break. The current road-relative engine
(`packages/sim/index.ts` `step()`), balloon battle (`packages/sim/arena.ts`), cups, trials,
replays, Track Studio, remote relay, the 182 vitest cases in `tests/*.test.ts`, and every
Playwright suite in `tests/*.mjs` keep working unchanged.

This v5 keeps every still-valid v2/v3/v4 game-design number, the Falls bible, and the
frozen engine contract, then spends the round on family play: a two-thumb phone layout
with a dedicated Drift button and a default gas button, per-seat assists that never
secretly steer a Racer, Drift School, mixed-age fairness numbers, TV readability, and
a parent playtest script. Round-4 contract changes are additive only.

---

## 0. Design north star (race feel)

A Grand Prix heat must feel like a Mario Kart race even with the sound off: the kart hops and
snaps into a drift, sparks climb blue → orange → purple, a trick pops the kart on a ramp, the
camera leans into the slide, the FOV kicks on boost, items spin in a roulette, and the last
lap lifts the music. Young kids must still finish. Adults must still have a skill ceiling
(hop timing, counter-steer, trick window, rocket start, trailing a shell, brake-drift on Dash).

Reference titles: Mario Kart 8 Deluxe (150cc race grammar) and Mario Kart World (hop, glide,
water, spectacle). Family Kart copies the *grammar and timings*, never Nintendo assets, names
or melodies.

Feel pillars, in priority order:

1. **The kart is a toy with weight.** Hop, lean, squash on land, bounce off walls, shove lighter
   karts. Inputs read on the same tick they arrive.
2. **Drift is the skill.** Hop → snap → hold → spark tier → release whoosh. Counter-steer is
   how you aim the slide. Mini-turbo is the reward.
3. **Speed is staged.** 50cc teaches, 100cc races, 150cc is the signature, 200cc (Dash) asks
   you to brake-drift. Camera, FOV, engine pitch and speed lines sell every stage.
4. **Items remix the pack.** Roulette pacing, position-weighted tables, trailing shields, blue
   shell spectacle, star music, lightning shrink. Comebacks stay possible; first place stays
   skillful.
5. **The race is a show.** Flyover, character sting, Ranger countdown, lap banners, final-lap
   jingle, finish shot, podium, award. The driving sits inside that ceremony.

Default target for the showcase: **100cc, 3 laps, ~2:00–2:30** for a clean human lap-set on
Falls. 150cc is ~12% faster. 50cc is ~18% slower and more assisted.

---

## 1. Architecture decision

### 1.1 Why a new engine
The current race engine stores a kart as distance along the centerline (`s`), lateral offset
(`x`, clamped to ±5 m, `HALF` at `packages/sim/index.ts:19`), speed and a smoothed steer value.
Steering moves the kart sideways directly and a centering term pulls it back to the middle
every tick (`packages/sim/index.ts:219-229`). That cannot express heading, slip, spin-outs,
offroad, walls, jumps, gliding or water. Wide roads also break the road-relative model inside
tight bends.

Today's "drift" is a corner-charge meter (`packages/sim/skill.ts:205-234`): steer into a bend
for 18 ticks, release at 28–30, get a burst. PLAY.md teaches "steer into a bend and let go on
gold." Grand Prix replaces that grammar on GP courses only. Legacy courses keep the gold-meter
corner boost so existing tests, trials and muscle memory stay intact.

`LENGTH`, `gates`, `giftRows` and `course` are **module-level mutables**
(`packages/sim/index.ts:17-24`, written only by `setRoute` at `:30-41`). Any GP path that
calls `setRoute(null)` leaves `LENGTH === 320`, `course === null`, `giftRows === []`. The
legacy `Track` constructor then builds Snow Circuit (`packages/view/index.ts:61`,
`districtOf(null) === 'snow'` at `packages/view/district.ts:7-8`). GP must never construct
that stadium path.

### 1.2 Pattern to copy: the arena precedent, with three corrections
Balloon battle already runs a second, world-space engine beside the road engine. The host
branches on `race.arena` (`apps/host/main.ts:1480-1482`), the renderer branches on `r.arena`
(`packages/view/index.ts:221-228`), and **only the arena path** interpolates world poses
(`apps/host/replay.ts:33-53`, `apps/pad/camera.ts:46-74`). Road-race replay and phone cameras
interpolate `s,x,v,turn` (`replay.ts:21-30`, `pad/camera.ts:21-31`).

The Grand Prix engine ("GP") follows the same *branch* pattern with `race.gp`, and does **not**
copy three arena shortcuts:

1. Arena snapshots the whole `Race` at 12 Hz (`main.ts:175-186`, `:1555-1557`). Arena tests
   keep that JSON under 8192 bytes (`tests/arena.test.ts:410`). A full `GpState` will not fit.
   GP sends a compact view (§1F).
2. Arena is statically imported by `packages/view/index.ts:5`. GP view and sim load only when
   `falls` is selected (§1G).
3. Arena still writes legacy `Kart` fields. GP does the same as a crash net, then **every**
   host/view/pad reader of `s/x/LENGTH/course/giftRows` is listed in §1B and given an explicit
   GP handling. Unbranched readers are treated as bugs.

### 1.3 Module layout (all new files unless noted)
| Path | Responsibility |
|---|---|
| `packages/gp/types.ts` | Frozen contracts in §Engine contract. No functions that tick. |
| `packages/gp/hash.ts` | `gpSample`, `hashGp`, `hashTune`. No `Math.random`. |
| `packages/gp/tune.ts` | `GpTune` defaults, min, max, step. `DEFAULT_TUNE`, `clampTune`. |
| `packages/gp/track.ts` | Compiler, windowed y-aware projection, corridor, `at()`. |
| `packages/gp/session.ts` | Process-local `currentTrack`. Host/view/pad set it; sim reads it. |
| `packages/gp/physics.ts` | Ground, air, glide, water, walls, kart contacts, hop. |
| `packages/gp/drift.ts` | Hop-drift, snap, charge, mini-turbo, tricks, rocket. |
| `packages/gp/items.ts` | Boxes, roulette, distribution, projectiles, trailing. |
| `packages/gp/hazards.ts` | Scripted NPC hazards as pure functions of tick. |
| `packages/gp/race.ts` | `initGp`, `stepGp`, laps, checkpoints, ranking bridge, rescue, finish. |
| `packages/gp/ai.ts` | CPU drivers. Host calls `gpBot`; `stepGp` never calls AI. |
| `packages/gp/stats.ts` | Per-kart stats mapped to SI units. |
| `packages/gp/view-codec.ts` | `compactGpView`, `applyGpView`, payload-size assert. |
| `packages/gp/courses/falls.ts` | Showcase authoring data. |
| `packages/gp/index.ts` | Public re-exports listed in the engine contract. |
| `packages/view/gp/*.ts` | Course mesh, water, waterfall, glider, items, hazards, kart FX. |
| `packages/view/gp/falls.ts` | Landmark recipes, sky, crowd, weather swaps (§9). |
| `packages/view/gp/water.ts` | River plane, waterfall sheet, mist, underwater fog/caustics/bubbles. |
| `packages/view/gp/weather.ts` | Lap lighting, rain streaks, rainbow, vertex-tint swap. |
| `packages/view/gp/camera.ts` | GP chase, flyover, finish, podium cameras. |
| `apps/host/gp-hud.ts` | Lap counter, item slot, coins, banners, wrong-way, position toast. |
| `apps/host/gp-flow.ts` | Intro flyover, character sting, countdown presentation, podium, awards. |
| `apps/host/gp-tune.ts` | Live tuning panel (host only). |
| `apps/host/gp-audio.ts` | GP cues drained from `GpEvent`. |
| `apps/host/gp-trial.ts` | 3-lap GP trial records and world-pose ghosts. Legacy `trial.ts` untouched. |
| `apps/host/gp-flag.ts` | Kill switch `gpAllowed()`. |
| edits: see §1G | Narrow branches only (`if (race.gp)` / `if (gpSession())`). |

`packages/gp` must not import Three.js, DOM, `apps/*`, or `packages/view`. `packages/view/gp`
may import `packages/gp` types and `session`, never `stepGp`.

### 1.4 Session, not `setRoute`
```ts
// packages/gp/session.ts
import type { GpTrack } from './types'
let current: GpTrack | null = null
export function setGpTrack(track: GpTrack | null) { current = track }
export function gpTrack(): GpTrack | null { return current }
```

Selecting `falls`:
1. `setRoute(null, false)` so legacy gifts stay off.
2. `setGpTrack(compileTrack(fallsCourse))`.
3. Construct the view only after `gpTrack()` is set. `Track` constructor, if `gpTrack()`,
   dynamic-imports `packages/view/gp` and **returns before** the stadium/`buildCourse` path.

Leaving `falls` or entering battle: `setGpTrack(null)` then the existing `setRoute(...)`.

`LENGTH` stays 320 during a GP heat. GP code never reads `LENGTH`. Every host reader uses
`raceSpan(race)` from the engine contract.

### 1.5 Compatibility bridge (crash net, not a silent adapter)
`stepGp` writes legacy `Kart` fields every tick so a missed branch cannot throw:
- `k.s` = unwrapped race progress: armed ? `(lap - 1) * lapLength + wrapS` : `GRID_S` (−4).
  `wrapS` is the projected station in `[0, lapLength)`.
- `k.x` = lateral offset, **unclamped to HALF**. Legacy `HALF` is 5; Falls roads are 16–24 m.
- `k.v` = horizontal speed `hypot(vel.x, vel.z)`.
- `k.turn` = smoothed steer in `[-1, 1]`.
- `k.next` = checkpoints crossed this race, starting at −1, arming to 0 at the start line.
  Falls: 4 marks per lap × 3 laps ⇒ finish writes `k.next = 12` and `k.finish` in ms.
- `k.finish` in ms, `k.retired`, `k.resets` (rescue count).
- `k.gift` stays `grantState()` zeros. `k.drift` stays unset.

`ordered()` / `rank()` then work **if and only if** `k.next` and `k.s` are written as above.
HUD percent, music lift, audio landmarks, copilot, trial ghosts, replay labels, broadcast
minimap and phone percent do **not** work from the bridge. §1B is mandatory.

GP never calls legacy `crossing()`, `recover()`, `drive()`, `step()`, `checkGifts()`, or
`bumpers()`.

Race length for GP readers: `raceSpan(r) = r.gp ? r.gp.laps * r.gp.lapLength : LENGTH`.
Showcase: 3 × 1150 = 3450 m. Current races still finish at one `LENGTH`
(`packages/sim/index.ts:141-156`).

Deadline: `createRace` uses `Math.max(240_000, ceil(LENGTH/7)*1000)` (`index.ts:101`). After
`setRoute(null)` that is 240 s. A Picnic 3-lap heat can exceed 240 s. `initGp` **overwrites**
`race.deadline` to `420_000` and uses a 90 s grace after the first `k.finish`. Legacy
`createRace` is not edited.

### 1.6 What stays on the legacy engine
Snow Circuit, Rosemary Run, Citrus Crossing, Japantown Dash, Jetstream Junction, Evergreen
Rally, Retro Row, Studio tracks, balloon battle, current cups and trials: unchanged until
Phase 7 opt-in. Selecting **Snoqualmie Falls Grand Prix** (`falls`) is the only way into GP
until extrapolation. Evergreen Rally (`snoqualmie`) is never rewritten.

---

## Engine contract (frozen after round 2; changes must be additive)

Anything in this section is the parallel-agent API. Later rounds may **add** optional fields
and new event kinds. They may not rename, remove, or change the meaning of a field, the
signature of a listed function, tick order, hash input, or bridge semantics.

### C1. Race attachment
```ts
// packages/sim/index.ts — the ONLY edit to this file
export type Race = {
  ghost?: { seat: number; s: number; x: number; turn: number; ms: number }
  arena?: import('./arena').Arena
  gp?: import('../gp/types').GpState
  spent?: Record<number, number>
  views?: number[]
  cpu?: number[]
  difficulty?: 'easy' | 'normal' | 'hard'
  hazards?: boolean
  seed: number
  tick: number
  karts: Kart[]
  deadline: number
  done: boolean
}
```
`step()`, `createRace()`, `setRoute()`, `pose()`, `crossing()`, `ordered()`, `rank()` keep
their current bodies. `createRace` never sets `gp`. Host `configured()` calls `initGp` after
`createRace` when the session is GP.

### C2. Input and wire (additive, old pads still parse)
```ts
// packages/contracts/index.ts
export type Input = {
  steer: number
  brake: boolean
  use?: boolean
  gas?: boolean      // missing ⇒ auto-gas (legacy). GP default pad sends gas explicitly.
  drift?: boolean
  look?: boolean
  pitch?: number     // −1 dive … +1 climb
  itemHold?: boolean // true while the item button is held (trail). use remains the edge.
}

// controls object gains optional:
//   gas: z.boolean().optional()
//   drift: z.boolean().optional()
//   look: z.boolean().optional()
//   pitch: z.number().min(-1).max(1).optional()
//   itemHold: z.boolean().optional()
// A packet that omits them must still parse. tests/integration.test.ts:97-125 stays green.

export type Status = {
  // existing fields unchanged
  engine?: 'road' | 'arena' | 'gp'
  courseKey?: string
  gp?: {
    lap: number
    laps: number
    coins: number
    item: GpItemId | null
    itemCount: number
    roulette: number
    spark: 0 | 1 | 2 | 3
    wrongWay: boolean
    leaderLap?: number     // additive; phones use this or max kart lap for weather/hazards
    weather?: 0 | 1 | 2    // additive; 0 lap1, 1 lap2 rain, 2 lap3 sunset
  }
}
```
Legacy `listen()` (`main.ts:780-788`) still requires neutral steer/brake. GP also requires
`!gas && !drift && !look` before `needsNeutral` clears. Legacy item use stays
`phase === 'race' && !m.brake` (`main.ts:785-786`). GP accepts `use` while braking (back-fire)
and records `itemHold`.

### C3. Track format
```ts
export type GpSurface = 'road' | 'dirt' | 'grass' | 'ice' | 'water' | 'boost'
export type GpWall = 'none' | 'rail' | 'cliff' | 'fall'
export type GpZoneFlag =
  | 'ramp' | 'glide' | 'water' | 'fall' | 'pad' | 'updraft' | 'ring'
  | 'shortcut' | 'photo'   // additive; shortcut marks risk/reward cuts, photo marks postcard cams

export type GpSample = {
  i: number            // 0 .. n-1, n = lapLength / 2, last sample meets first
  s: number            // arc length, s[0] = 0, s[i] ≈ 2*i, s[n-1] < lapLength
  x: number; y: number; z: number
  tx: number; ty: number; tz: number  // unit tangent
  nx: number; ny: number; nz: number  // unit left normal (banked)
  yaw: number          // atan2(tx, -tz), 0 = −Z, clockwise-positive like studio.ts
  pitch: number
  bank: number         // radians, positive banks left
  leftW: number        // road half-width to the left, metres
  rightW: number
  leftShoulder: number
  rightShoulder: number
  surface: GpSurface
  wallL: GpWall
  wallR: GpWall
  zones: number        // bit mask of GpZoneFlag
  level: number        // 0 ground, 1 bridge/glide deck, −1 underwater. Continuity key.
  line: number         // AI lateral, metres, +right
}

export type GpRamp = { s: number; length: number; vy: number }
export type GpGlideLaunch = { s: number; vy: number }
export type GpUpdraft = { s: number; lateral: number; radius: number; lift: number }
export type GpBoostRing = { s: number; lateral: number; y: number; radius: number }
export type GpBoostPad = { s: number; lateral: number; halfW: number; halfL: number }
export type GpWaterVolume = {
  s0: number; s1: number
  yMin: number; yMax: number
}
export type GpFallZone = { s0: number; s1: number; drop: number } // drop default 6
export type GpBoxRow = { id: number; s: number; lanes: number[] } // lanes = lateral metres
export type GpCoin = { id: number; s: number; lateral: number }
export type GpCheckpoint = { s: number; kind: 'arm' | 'split' | 'lap' }
export type GpRespawn = { s: number; lateral: number; yaw: number }
export type GpHazardDef = {
  id: number
  kind: 'train' | 'log' | 'elk' | 'bigfoot' | 'salmon' | 'curtain'
    | 'pinecone' | 'eagle' | 'ranger' | 'flume' | 'drone'   // additive
  s: number
  periodTicks: number
  // kind-specific scalars live in a fixed tuple so hashing stays trivial
  a: number; b: number; c: number
}

export type GpCourse = {
  key: 'falls'
  name: 'Snoqualmie Falls Grand Prix'
  lapLength: 1150
  laps: 3
  pins: { x: number; y: number; z: number; leftW: number; rightW: number
          leftShoulder: number; rightShoulder: number
          bank: number; surface: GpSurface
          wallL: GpWall; wallR: GpWall; zones: number; level: number }[]
  ramps: GpRamp[]
  glide: GpGlideLaunch[]
  updrafts: GpUpdraft[]
  rings: GpBoostRing[]
  pads: GpBoostPad[]
  water: GpWaterVolume[]
  falls: GpFallZone[]
  boxes: GpBoxRow[]
  coins: GpCoin[]
  checkpoints: GpCheckpoint[]  // Falls: s = 0, 280, 560, 860, 1150
  respawns: GpRespawn[]
  hazards: GpHazardDef[]
  introShots: { s: number; camX: number; camY: number; camZ: number
                lookX: number; lookY: number; lookZ: number }[]
}

export type GpTrack = {
  key: 'falls'
  name: string
  lapLength: number
  laps: number
  samples: GpSample[]          // length = lapLength/2, closed
  ramps: GpRamp[]
  glide: GpGlideLaunch[]
  updrafts: GpUpdraft[]
  rings: GpBoostRing[]
  pads: GpBoostPad[]
  water: GpWaterVolume[]
  falls: GpFallZone[]
  boxes: GpBoxRow[]
  coins: GpCoin[]
  checkpoints: GpCheckpoint[]
  respawns: GpRespawn[]
  hazards: GpHazardDef[]
  introShots: GpCourse['introShots']
  hash: string                 // hash of compiled samples + features, hex
}

export type GpHit = {
  i: number          // sample index of the segment start
  s: number          // wrapped station
  lateral: number    // +right of tangent
  y: number          // road height at (s, lateral)
  dist: number       // 3D distance to the ribbon point
  level: number
  sample: GpSample
}
```

Sample spacing is 2.0 m. Compiler builds a closed centripetal Catmull-Rom through `pins`
with y, then resamples by arc length. `samples.length * 2` must be within 0.05 m of
`lapLength`. `samples[0]` is the start/finish pose.

### C4. Kart, projectile, event, state
```ts
export type GpMode =
  | 'ground' | 'air' | 'glide' | 'spin' | 'squash' | 'rescue' | 'bullet'
  | 'leap'   // additive; Salmon Leap autopilot
export type GpItemId =
  | 'acorn' | 'peel' | 'bouncer' | 'triplePeel' | 'tripleBouncer'
  | 'seeker' | 'tripleSeeker' | 'mushroom' | 'tripleMushroom'
  | 'bubble' | 'horn' | 'jay' | 'star' | 'bolt' | 'bill' | 'fake'
  | 'salmon' | 'pie' | 'stomp' | 'mist' | 'logRoll'   // additive originals
export type GpClass = 'picnic' | 'rally' | 'gp' | 'dash'
export type GpFlow = 'flyover' | 'sting' | 'countdown' | 'race' | 'finish'

export type GpKart = {
  seat: number
  x: number; y: number; z: number
  vx: number; vy: number; vz: number
  yaw: number; yawRate: number
  pitch: number; roll: number
  mode: GpMode
  inWater: boolean
  surface: GpSurface
  groundedTicks: number
  airTicks: number
  hopTicks: number
  hopVy: number
  driftOn: boolean
  driftDir: -1 | 0 | 1
  driftType: 'out' | 'in'
  driftCharge: number
  driftTier: 0 | 1 | 2 | 3
  snapTicks: number
  driftAngle: number
  boostTicks: number
  boostMul: number
  boostSrc: number
  trickPending: boolean
  trickKind: number
  trickWindow: number
  coins: number
  item: GpItemId | null
  itemCount: number
  trail: boolean
  rouletteTicks: number
  starTicks: number
  shrinkTicks: number
  shockTicks: number
  invulnTicks: number
  lap: number            // 1..laps while racing; 0 on grid
  wrapS: number
  projI: number          // last projection sample index (continuity)
  lastSafeS: number
  lastSafeX: number
  lastSafeYaw: number
  lastSafeI: number
  rescueTicks: number
  slipTicks: number
  rocket: 0 | 1 | 2 | 3  // 0 none, 1 burnout, 2 good, 3 perfect
  gasOn3: number         // ticks of gas during countdown "3"
  gasFirstAfter2: number // countdown tick of first gas after "2", or −1
  wrongWayTicks: number
  stats: GpStats
  cloakTicks?: number    // additive; Mist Cloak remaining, missing ⇒ 0
  pieTicks?: number      // additive; Cherry Pie splat remaining, missing ⇒ 0
  leapTicks?: number     // additive; Salmon Leap remaining, missing ⇒ 0
}

export type GpStats = {
  speed: number; accel: number; mass: number
  turnRate: number; grip: number; mt: number
  offroad: number; glide: number
  driftType: 'out' | 'in'
}

export type GpProjectile = {
  id: number
  kind: 'bouncer' | 'seeker' | 'jay' | 'peel' | 'fake' | 'horn'
    | 'pie' | 'logRoll' | 'stomp'   // additive
  owner: number
  x: number; y: number; z: number
  vx: number; vy: number; vz: number
  yaw: number
  age: number
  bounce: number
  target: number         // seat or −1
  live: boolean
}

export type GpEventKind =
  | 'hop' | 'land' | 'snap' | 'spark' | 'tier' | 'mt' | 'trick' | 'trickLand'
  | 'pad' | 'slipCharge' | 'slipFire' | 'rocket' | 'burnout'
  | 'wall' | 'scrape' | 'bump' | 'coin' | 'box' | 'roulette' | 'rouletteStop'
  | 'itemFire' | 'bounce' | 'explode' | 'horn' | 'bolt' | 'shrink'
  | 'starOn' | 'starOff' | 'jay' | 'rescue' | 'wrongWay' | 'lap' | 'finalLap'
  | 'spin' | 'squash' | 'waterIn' | 'waterOut' | 'glideOn' | 'glideOff'
  | 'fall' | 'finish'
  | 'cloakOn' | 'cloakOff' | 'pie' | 'stomp' | 'leap' | 'snatch' | 'weather' | 'bark'  // additive

export type GpEvent = {
  tick: number
  kind: GpEventKind
  seat: number
  a: number
  b: number
}

export type GpBoxState = { id: number; cool: number } // cool ticks until respawn; 0 = live
export type GpCoinState = { id: number; cool: number }

export type GpState = {
  v: 1
  key: 'falls'
  trackHash: string
  tune: GpTune
  tuneHash: string
  liveTune: boolean          // true only in Test drive with the panel open
  flow: GpFlow
  flowTick: number
  countdownTick: number      // 0..179 during countdown; 180 = GO
  lapLength: number
  laps: number
  klass: GpClass
  karts: GpKart[]            // same order as Race.karts, ascending seat
  projectiles: GpProjectile[] // creation order, compact live===false at end of tick
  nextProjId: number
  boxes: GpBoxState[]
  coins: GpCoinState[]
  events: GpEvent[]          // written this tick, drained by host after stepGp
  eventCap: 64
  leaderLap: number
  finished: number
}

export type GpInit = {
  klass: GpClass
  laps: number
  hazards: boolean
  tune: GpTune
  liveTune: boolean
  assists: boolean[]         // per seat, Smart Steer
  autoGas: boolean[]
  parts?: { body: number; wheels: number; glider: number }[]  // additive; omit ⇒ stock §3.2
}
```

Preallocate: `karts` length = roster, `projectiles` capacity 40, `events` capacity 64,
`boxes`/`coins` length = authored counts. Hot loops index; they do not `push` except when a
live slot is reused from a free list built at `initGp`.

### C5. Compact phone / director snapshot
Joinstick remote frames are capped at 8 KiB (`apps/lan/bridge.ts:28`,
`packages/contracts/course.ts:3`, `tests/arena.test.ts:410`). Current road `view` JSON is
~1066 bytes. GP **must not** `JSON.stringify` `race.gp`.

```ts
export type GpViewKart = [
  x: number, y: number, z: number, yaw: number, pitch: number, roll: number,
  mode: number, v: number, lap: number, wrapS: number,
  flags: number, item: number, coins: number, tier: number
] // 14 numbers, 2-decimal quantize except flags/item/coins/tier/lap/mode

export type GpViewProj = [
  id: number, kind: number, x: number, y: number, z: number, yaw: number
]

export type GpView = {
  t: 'gpview'
  tick: number
  flow: number
  karts: GpViewKart[]          // ≤4
  proj: GpViewProj[]           // ≤40
  boxes: number                // bit i set ⇒ boxes[i] live; Falls authors ≤ 32 boxes
  coins: number                // bitfield or 32-bit chunks; Falls ≤ 64 coins
  events: [kind: number, seat: number, a: number][]  // this snapshot's new events, ≤16
}

export type GpViewMsg = {
  t: 'view'
  epoch: number
  race: {
    seed: number
    tick: number
    done: boolean
    deadline: number
    views?: number[]
    cpu?: number[]
    karts: { seat: number; s: number; x: number; v: number; turn: number
             next: number; finish: number | null; retired: boolean
             resets: number }[]
    gpView: GpView
  } | null
}
```

Hard cap: `JSON.stringify(gpViewMsg).length < 7500`. A vitest builds a worst-case 4 kart +
40 projectile + 16 event snapshot and asserts the cap. Host `sendView` for `race.gp` sends
`GpViewMsg`, never the live `Race`. Phone `applyGpView` rebuilds a presentation `Race` with
`race.gp` poses so `Track.draw` can run. Hazards are **not** in the snapshot: they are pure
functions of `tick` (`hazardPose(track, tick)`), same as `hazardFrame` today.

Split-screen (`personal()` false, `main.ts:107`) still sends no race view. Compact snapshots
exist for director and remote only, matching today (`main.ts:1555-1557`).

Course geometry is **not** shipped as `coursePackets`. `coursePackets` calls `parseRaceRoute`
(`packages/contracts/course.ts:35-42`). GP phones read `Status.engine === 'gp'` and
`Status.courseKey === 'falls'` and load the local Falls mesh. `sendView` preload for GP
sends `{ t: 'course', i: 0, part: '', last: true, gp: 'falls' }` **or** skips packets; pad
`courseReceiver` must ignore unknown `gp` packets without throwing. Additive zod is not
required if the pad checks `t === 'course' && 'gp' in data` before `parseRaceRoute`.

### C6. Public function signatures
```ts
// packages/gp/index.ts
export function gpSample(seed: number, seat: number, channel: number): number
export function hashTune(tune: GpTune): string
export function hashGp(race: Race): string
export function compileTrack(course: GpCourse): GpTrack
export function project(
  track: GpTrack, x: number, y: number, z: number, hintI: number, hintLevel: number
): GpHit
export function at(track: GpTrack, s: number, lateral?: number): {
  x: number; y: number; z: number
  tx: number; ty: number; tz: number
  yaw: number; pitch: number; bank: number
  leftW: number; rightW: number
  i: number; level: number
}
export function groundHeight(track: GpTrack, hit: GpHit): number
export function corridor(track: GpTrack, s: number): {
  left: number; right: number
  leftShoulder: number; rightShoulder: number
  wallL: GpWall; wallR: GpWall
}
export function hazardPose(track: GpTrack, tick: number, hazardsOn: boolean): GpHazardPose[]
export function hazardPoseLap(
  track: GpTrack, tick: number, hazardsOn: boolean, leaderLap: number
): GpHazardPose[]  // additive; hazardPose(...) === hazardPoseLap(..., 1)
export function initGp(race: Race, track: GpTrack, init: GpInit): void
export function stepGp(race: Race, inputs: ReadonlyMap<number, Input>): void
export function gpBot(race: Race, seat: number, skill: 'easy'|'normal'|'hard'): Input
export function compactGpView(race: Race): GpView
export function applyGpView(base: Race, view: GpView, track: GpTrack): Race
export function raceSpan(race: Race): number
export function progress01(race: Race, seat: number): number
export function setGpTrack(track: GpTrack | null): void
export function gpTrack(): GpTrack | null
export function defaultTune(): GpTune
export function statsFor(seat: number): GpStats
```

`stepGp` is a pure reducer: same seed, same `GpInit`, same input stream ⇒ identical
`hashGp`. It reads `gpTrack()`; the host must set the session before `initGp`. It writes
`race.tick++` itself. Host must not also increment tick.

### C7. Tick order (fixed)
1. If `race.done`, return.
2. Clear `gp.events` length to 0 (reuse array).
3. `flow === 'countdown'`: for seats 0..3 sample rocket gas; `countdownTick++`; at 180 set
   `flow = 'race'`, `flowTick = 0`, apply rocket/burnout; write bridge; `race.tick++`; return.
   Karts stay frozen on the grid.
4. `flow !== 'race'`: still `race.tick++` only if host asked to step flyover (host does not).
5. Hazards: `hazardPose` for this tick (no alloc; write into a preallocated pose array).
   During a race, `stepGp` may call additive `hazardPoseLap(..., gp.leaderLap)` instead;
   lap-1 results stay identical to `hazardPose`.
6. For `seat` 0..3 in order: if `active`, read input (missing ⇒ rest), apply auto-gas /
   Smart Steer / drift-assist / item auto-use (§2A; assist-off skips helpers), then
   drift → physics → item use.
7. Projectiles in `id` ascending order.
8. Kart–kart contacts: pair `(i,j)` with `i < j`, seats ascending.
9. Boxes, coins, pads, rings, water volumes, fall tests.
10. Checkpoints, laps, wrong-way, rescue, finish, ranking bridge fields.
11. Compact dead projectiles to the end; keep creation order of live ones.
12. First finisher sets `deadline = min(deadline, finish + 90_000)`.
13. `race.tick++`. If `tick * 1000 / 60 >= deadline`, retire remaining. `done` when none active.

CPU: host writes `gpBot` into the input map **before** `stepGp`, same place rivals run today
(`main.ts:1472-1478`). `stepGp` never looks at `race.cpu`.

### C8. Hash
```ts
// Quantize: Math.round(n * 1000) for metres, Math.round(n * 10000) for angles.
// FNV-1a 32-bit over a preallocated Int32Array. No JSON. No locale.
export function hashGp(race: Race): string
```
Feed, in order: `race.seed`, `race.tick`, `gp.flow`, `gp.countdownTick`, `gp.tuneHash`,
then each kart in seat order (the v3 numeric fields listed in `GpKart`, omitting the three
round-3 optional timers), then each projectile in id order, then box cools, coin cools,
`nextProjId`. Round 3 appends, in seat order, `cloakTicks`, `pieTicks`, `leapTicks`
(missing ⇒ 0). The v3 prefix of the feed is unchanged. Tuning panel defaults:
`liveTune === false` and `tuneHash === hashTune(defaultTune())`. A ranked cup,
trial or replay hash includes `tuneHash`. If `liveTune` is true, `hashGp` still runs, and
the host refuses to write cup/trial/replay records.

### C9. Host step branch (exact)
```ts
// apps/host/main.ts inside the existing while (acc >= 1) loop, replacing 1480-1482
if (race.gp) stepGp(race, lastInput)
else if (race.arena) stepArena(race, lastInput)
else step(race, lastInput, settings.mode === 'cup' ? cup.onSwap : undefined)
```
After `stepGp`, host drains `race.gp.events` into `gp-audio` / HUD / FX. View never infers
hop, land, boost, lap or item fire from state deltas.

### C10. GP countdown in sim ticks
Legacy countdown stays wall-clock (`main.ts:961-981`, `:1406-1421`). GP:
- Flyover and sting are host presentation; sim is not stepped; `race.tick` stays 0.
- `countIn` for GP sets `phase = 'countdown'`, `gp.flow = 'countdown'`, `countdownTick = 0`.
- Each host frame during GP countdown still accumulates 60 Hz steps, and each step calls
  `stepGp`, which only samples gas and advances `countdownTick`.
- Display: `3` while `countdownTick < 60`, `2` while `< 120`, `1` while `< 180`, then GO.
- Rocket windows use `countdownTick`, never `performance.now()`.
- Pause during countdown still `reset()` unless `resuming` (`main.ts:1004-1006`).
- Resume calls GP `countIn` again; karts reset via `initGp`; countdown restarts at tick 0.
- Post-GO 700 ms hold and `needsNeutral` stay as today (`main.ts:1418-1430`, `:1572-1579`).

### Contract additions (round 4)

Live `packages/gp/types.ts` is still the round-2 freeze (`GpInit` has `assists` and
`autoGas` only). Round-3 additives in this plan (`parts`, original items, optional
timers, `hazardPoseLap`) remain pending in that file. Round 4 adds **only optional**
fields. Do not rename `assists` or `autoGas`. Missing round-4 fields mean: Smart Steer
from `assists[seat]`, Auto gas from `autoGas[seat]`, other assists off, `seatClass`
equals `klass`.

```ts
// packages/contracts/index.ts — optional, old packets still parse
export type Input = {
  // ...frozen fields...
  tilt?: boolean     // additive; pad is sending tilt steer this packet
  climb?: boolean    // additive; glide climb chip; host may also read pitch > 0.5
}

// Status.gp additive
coach?: number          // Drift School beat 0..6; 0 = not in school
assist?: number         // bit0 smart, bit1 autoGas, bit2 driftAssist, bit3 autoItem
layout?: 0 | 1 | 2 | 3  // 0 gas+drift, 1 auto gas, 2 tilt, 3 one-handed

// packages/gp/types.ts — GpInit additive
driftAssist?: boolean[]
autoItem?: boolean[]
wallSoft?: boolean[]
rescueFast?: boolean[]
seatClass?: GpClass[]     // length = seats; omit ⇒ every seat uses klass
school?: boolean          // Drift School rules: no items, no hazards, 1 lap cap

// GpTune additive keys (hashTune includes them once added)
smartSteerYaw: number     // default 0.22; Picnic Kid 0.35 via assist, not a second sim
wallSoftMul: number       // default 0.64 when wallSoft
rescueFastMul: number     // default 0.75 when rescueFast
spinPicnicSec: number     // default 0.70
spinRallySec: number      // default 0.90
lightningPicnicTicks: number // default 300
jayRepeatSec: number      // default 8
draftGapSec: number       // default 8
draftBoostSec: number     // default 1.00
draftBoostMul: number     // default 1.18
gapPicnicSec: number      // default 45
gapRallySec: number       // default 55
```

Hash: after the round-3 timer append, feed per seat `driftAssist`, `autoItem`,
`wallSoft`, `rescueFast` as 0/1, then `seatClass` or `klass`, then `school` 0/1.
`hashTune` picks up new tune keys automatically if they live on `GpTune`.

`stepGp` tick order step 6: apply Auto gas, then Smart Steer, then drift-assist hold,
then item auto-use, then drift → physics → item use. Assist-off seats skip every
helper. Drift-implies-gas is a **pad** rule; keyboard sends `gas` and `drift`
independently.

`Input.gas` missing still means auto-gas for **legacy** engines. GP pads always send
`gas` explicitly, including Auto-gas seats (`gas: !brake`).

Hash append is additive after the round-3 timer feed. The v3 prefix stays unchanged.

---

## 1B. Reader inventory (`s` / `x` / `LENGTH` / `course` / `giftRows`)

Rule: if a path can run while `race.gp` is set, it is listed. Handling is one of
**bridge** (legacy field is sufficient), **branch** (code checks `race.gp` / `gpTrack()`),
or **disabled** (GP does not enter that path). A missed row is a hard-rule break.

### Host `apps/host/main.ts`
| Location | Reads | GP handling |
|---|---|---|
| `configured` `:122-126` | creates Race | **branch**: after `createRace`, `initGp` when session is GP |
| `modeName` `:159` | `course?.name` | **branch**: `gpTrack()?.name ?? course?.name ?? 'Snow Circuit'` |
| `sendView` `:175-186` | whole `race`, `coursePackets(course)` | **branch**: GP sends `GpViewMsg`; no `parseRaceRoute` packets |
| `render` `:188-194` | `track.draw(race)` | **bridge** into view; view branches on `r.gp` |
| `applySettings` `:214-222` | `circuits[key][2]()`, `setRoute`, `new Track` | **branch**: GP session sequence in §1.4; never `new Track` while `course===null` unless `gpTrack()` |
| `send` `:537` | `course?.name` | **branch**: GP course name; `engine: 'gp'`; fill `Status.gp` |
| `send` `:540-549` | `k.s / LENGTH` percent | **branch**: `progress01(race, seat)` |
| `send` `:553` | `giftRows.length` | **branch**: GP sets `party: true` so the item button shows |
| `send` `:590` | `'Steer • Auto gas'` | **branch**: GP copy `'Gas • Drift'` |
| `begin` `:884-888` | `JSON.stringify(course)` cup hash | **branch**: hash `gpTrack().hash` + klass + tuneHash |
| `begin` `:918-929` | trial key from `course` JSON | **branch**: GP trial key from `track.hash`; construct `GpTrial` |
| `begin` `:937` | `readCourse()` | **disabled** for GP (copilot gold-meter). Call `readCourse` only when `!race.gp` |
| `countIn` `:971-976` | `giftRows`, coach copy | **branch**: GP coach lists Gas / Drift / Item |
| `hud` `:1309` | `guide()` copilot | **disabled** for GP (`guide` early-out if `race.gp`) |
| `hud` `:1311-1314` | `k.drift.charge` gold meter | **disabled** for GP; `gp-hud` draws spark pip |
| `hud` `:1324-1325` | `k.s / LENGTH` metres | **branch**: lap `n/3` and metres on current lap |
| `hud` `:1378-1379` | progress bar `k.s / LENGTH` | **branch**: `progress01` |
| `frame` `:1446-1450` | keyboard Space = brake | **branch**: GP Space/Shift = drift, Down = brake, W/Up = gas; KEYS seat in mixed heats |
| `frame` `:1480-1482` | `step` / `stepArena` | **branch**: §C9 |
| `frame` `:1518-1526` | clock uses `course?.name` | **branch**: GP name |
| `boot` `:1647-1654` | `circuits[key][2]()` | **branch**: `falls` is not a `RaceRoute`; boot uses GP session |
| `boot` `:1666` | cup restore `setRoute(circuits[key])` | **branch**: saved cup key `falls` restores GP session |
| `qualifies` `:936` | `!course` | **branch**: GP never qualifies the 4-phone Snow metric |

### Host presentation
| File:line | Reads | GP handling |
|---|---|---|
| `replay.ts:21-30` | lerp `s,x,v,turn` | **branch**: if both frames have `gp`, lerp `x,y,z,yaw,pitch,roll` with shortest yaw; skip lerp on `resets` change |
| `replay.ts:95` | `!r.arena && clip.length` stops capture after first finish | **branch**: treat `r.gp` like arena so the 3.6 s clip can include the winner's finish even if capture started at first `k.finish` — keep the same 3.6 s window (`replay.ts:8-11`) |
| `replay.ts:217` | `LENGTH - focus.s` | **branch**: `raceSpan - focus.s` |
| `replay.ts:202-205` | `finishShot` via `track.draw(..., 'finish')` | **branch**: view GP finish camera |
| `trial.ts:6-18` | samples `s` max 6001, `x` in `[-5,5]` | **disabled**. Host uses `apps/host/gp-trial.ts`. Legacy file unchanged |
| `trial.ts:48-70` | `r.arena` early-out; ghost `s,x,turn` | **disabled** for GP |
| `ghost.ts:112-119` | `pose(trace.s, trace.x)` | **branch**: GP ghost uses stored world pose |
| `broadcast.ts:17-49` | `pose((i*LENGTH)/300)`, `pose(k.s,k.x)` | **branch**: GP map from `gpTrack().samples` x/z; dots from `gp.karts[seat].x/z` |
| `broadcast.ts:201-202` | `LENGTH - first.s` | **branch**: remaining = `raceSpan - first.s` |
| `broadcast.ts:222` | `first.s - second.s` gap | **bridge**: unwrapped `k.s` gap is valid |
| `broadcast.ts:316` | `k.s / LENGTH` | **branch**: `progress01` |
| `music.ts:6` | `song(course?.name)` | **branch**: Falls theme key; `song()` today falls back to Snow (`songbook.ts:256-257`) |
| `music.ts:77-79` | `k.s >= LENGTH * 0.72` | **branch**: lift when `gp.leaderLap === 3` (leader started lap 3). Do not use 72% of 3450 |
| `music.ts:237-239` | +7 BPM | **branch**: GP +9 BPM after final-lap jingle (§10) |
| `audio.ts:113-114` | `isRally(course)`, `route = course` | **branch**: GP soundscape from events + `gp.karts` |
| `audio.ts:151` | `next = max(k.s)` landmarks | **disabled** for GP (course landmarks absent). GP fires `waterfall` / train from `GpEvent` |
| `audio.ts:284` | pace `v/17` | **branch**: `v / vmax_class` |
| `copilot.ts:20-31` | `LENGTH`, `pose(s).curvature`, `k.s` | **disabled** for GP |
| `awards.ts:18-38` | `k.drift.chains`, `ordered` | **branch**: GP awards from `GpState`; fallback copy if none |
| `passport.ts:52-63` | `destination(id)`, `k.drift.chains` | **disabled** for Falls in showcase (`falls` is not a `Stop`). `finish('falls')` returns undefined today because `!destination(id)`. Leave passport.ts untouched until Phase 7 |
| `solo.ts:50-77` | `settings.key` storage, `k.finish`, `drift.chains` | **bridge** for finish/place. Boosts read 0 unless GP writes a chain count into a GP award path. Solo medals for `falls` use new localStorage keys; existing keys untouched |
| `cup.ts` / `sim/cup.ts:147-166` | `k.finish`, `k.retired` | **bridge**: `stepGp` writes those fields. `freezeHeat` unchanged |
| `cup.ts:135` `onSwap` | gift theft | **disabled**: GP has no Swap. Hide steal toggle when key is `falls` |
| `effects.ts:79` | `song(course?.name)` | **branch**: same as music |
| `art.ts:3` / `destination.ts` | lobby scene by key | **branch**: add `falls` backdrop; unknown keys already fall through |
| `setup.ts:17-50` | `circuits` keys | **branch**: add `falls` entry whose loader is unused; `applySettings` must not call it as a `RaceRoute` |
| `setup.ts:251-254` | Surprise me `Math.random` course | **branch**: exclude `falls` until Phase 6 feel checklist passes |
| `cards.ts` / `postcards.ts` | course art maps | **branch**: add `falls` art; missing postcard would render empty SVG |

### View
| File:line | Reads | GP handling |
|---|---|---|
| `view/index.ts:61` | `districtOf(course)` | **branch**: if `gpTrack()`, skip legacy fog/stadium |
| `view/index.ts:84` | `giftRows.length` | **disabled**: GP boxes drawn by `view/gp` |
| `view/index.ts:85-142` | `course` else stadium | **branch**: GP mesh; never fall through |
| `view/index.ts:221-228` | `r.arena` | **branch**: `if (r.gp) return gpView.draw(...)` before arena |
| `view/index.ts:229` | `k.s > LENGTH/2` start banner | **disabled** for GP; GP arch uses lap events |
| `view/index.ts:230-231` | `festival.update`, `ghost.update` | **disabled** for GP festival; ghost **branch** |
| `view/index.ts:244-261` | `pose(k.s,k.x)`, y=0, lean `k.turn` | **branch**: world pose from `r.gp.karts` |
| `view/index.ts:271` | wrap `LENGTH` cull | **branch**: 3D distance cull using gp poses |
| `view/index.ts:283-286` | FOV 61 + `k.v` | **branch**: GP camera table §9.3 |
| `view/camera.ts:10-107` | `pose`, `LENGTH`, `k.s` | **disabled** for GP; `view/gp/camera.ts` owns chase/director/finish |
| `view/gifts.ts` | `pose`, giftRows | **disabled** |
| `view/festival2.ts:170,247` | `LENGTH`, `k.s` | **disabled** for GP |
| `view/ghost.ts` | `pose` | **branch** as above |
| cameras far `:32-34`, default 250 | fog | **branch**: GP fog/far in §1F |

### Pad
| File:line | Reads | GP handling |
|---|---|---|
| `pad/camera.ts:3,171` | `setRoute(route)`, `new Track` | **branch**: if `status.engine==='gp'`, `setGpTrack(compileTrack(falls))` and load GP view |
| `pad/camera.ts:21-31` | lerp `s,x,v,turn` | **branch**: lerp `gpView` kart poses |
| `pad/camera.ts:46-74` | arena world lerp | unchanged |
| `pad/camera.ts:281-288` | `courseReceiver` / `parseRaceRoute` | **branch**: GP packet ignored by route parser |
| `pad/camera.ts:310` | `raceHud(..., route?.length ?? 320)` | **branch**: GP uses `Status.gp` / `progress01` |
| `pad/hud.ts:69` | `driver.s / length` | **branch**: `Status.driving.percent` already sent by host; keep using status when present (`hud.ts:143-144`) |
| `pad/main.ts:144-154` | sends steer/brake/use | **branch**: GP also sends gas/drift/look/pitch/itemHold; Drift implies gas on the pad |
| `pad/main.ts:215-231` | `'Auto gas'` copy | **branch**: GP copy `'Gas • Drift'`; Auto gas is a switch, default off |

### Sim / routes (must stay dark)
| File | GP handling |
|---|---|
| `packages/sim/index.ts` `step` | **disabled**: host never calls it when `race.gp` |
| `packages/sim/rivals.ts` | **disabled**: host calls `gpBot` |
| `packages/sim/gifts.ts` | **disabled**: `giftRows` empty after `setRoute(null,false)` |
| `packages/sim/skill.ts` | **disabled** on GP heats |
| `packages/routes/*`, Studio | **disabled**: Falls is not a Studio route; Studio export stays legacy |

### Tests that freeze legacy numbers
`tests/integration.test.ts:54-81` asserts `LENGTH` and `giftRows` after `setRoute`. GP tests
must `setRoute` back and `setGpTrack(null)` in `afterEach`. Existing tests never select
`falls`.

---

## 1D. Track projection and corridor

### Compile
1. Read `GpCourse.pins` (≥ 8). Fail compile if any pin is non-finite.
2. Closed centripetal Catmull-Rom in xyz. Resample every 2.0 m by arc length.
3. Tangents from central differences, renormalised. If `|tangent| < 1e-6`, fail compile.
4. Left normal = normalize(`(-tz, 0, tx)`), then rotate by `bank` around the tangent.
5. `level` copied from pins, interpolated by nearest pin, then repaired so a bridge deck
   keeps `level = 1` for its whole span and the road beneath keeps `level = 0`.
6. Write `hash` from quantized samples.

### Windowed nearest search
Each kart stores `projI` and `level`. Search window: `projI - 12 .. projI + 18` (wrapping
indices). That covers 24 m reverse and 36 m forward, enough for one tick at Dash vmax plus
a rescue teleport that **resets** `projI` to `lastSafeI`.

For each candidate segment `i`:
- Project the kart xz onto the segment, clamp t to `[0,1]`.
- Compute 3D point on the ribbon at `(s, lateral=0)` plus banked height.
- Score = `dx² + dz² + 2.4 * dy²`. The y weight stops the glide deck from stealing a kart
  on the road below, and stops the underwater bed from stealing a kart on Mill Pond Bridge.

Keep the best score whose `|level - hintLevel| ≤ 1`. If the best score is worse than 18²
and the kart is not in a fall/glide zone, expand to a full scan once, then rescue if still
lost. Full scan is O(n) with n ≈ 575 and is forbidden in the common path.

After a hit, `wrapS = samples[i].s + t * 2`, `lateral` from the signed left-normal.
`k.projI = i`. Continuity: `|i - hintI|` modulo n must be ≤ 18 unless a rescue or lap wrap
occurred. Lap wrap: crossing `s = 0` forward sets `i` near 0 and increments lap only if the
lap checkpoint bit is set.

### Multi-level rule
Falls overlaps in xz at:
- Glider Leap deck vs Plunge Pool / gorge floor
- Mill Pond Bridge vs water exit
- Timber Bridge deck vs creek

Projection **must** use `hintLevel` and y-weight. Mode `glide` forces `hintLevel = 1` until
landing. Mode `ground` in a water volume forces `level = −1`. Authoring sets `level` on
every sample; a test walks the compiled track and asserts that any two samples with
`hypot(dx,dz) < 8` and `|dy| > 3` have different `level`.

### Corridor / walls
At station `s`, interpolate widths:
```
leftBound  = -(leftW + leftShoulder)
rightBound =  (rightW + rightShoulder)
```
Road surface if `lateral ∈ [-leftW, rightW]`. Shoulder if outside the road but inside the
bound. Beyond the bound:
- `wall = rail|cliff`: collide (§4.8)
- `wall = fall` or zone `fall`: no wall; if `y < groundHeight - drop` (default 6 m), rescue
- `wall = none` and not a fall zone: treat as rail (authoring error; compile warns)

Variable width is per-sample, linearly interpolated. Hairpin bottlenecks (Timber Bridge 9 m)
are authored widths, not a global `HALF`.

Shoulder surface comes from the sample (`grass`/`dirt`). Offroad caps in §4.2 apply on
shoulder and on authored dirt/grass road.

---

## 1E. Determinism

- GP sim runs only on the host at 60 Hz (`HZ` from `packages/sim`).
- No `Math.random`, `Date`, `performance`, DOM, or Three.js inside `packages/gp`.
- Lint test `tests/gp-lint.test.ts` reads every `packages/gp/**/*.ts` file as text and fails
  on `Math.random`, `Date.now`, `new Date`, `performance.`, `window`, `document`, `three`.
- Random choices: `gpSample(seed, seat, channel)` — same mixer as `rivalSample`
  (`packages/sim/skill.ts:7-13`). Channels are assigned in `packages/gp/hash.ts` as a frozen
  enum (item roll, CPU rocket, CPU trick, …).
- Iteration order: §C7. Never `for (const k of map.values())` on a `Map` of seats; use
  `race.karts` which `createRace` already builds in roster order, then sort by `seat` if a
  test constructed karts out of order.
- `Math.sin` / `Math.cos` / `Math.atan2` / `Math.hypot` are allowed; they match the rest of
  the sim. Hashing quantizes so a 1-ulp platform difference cannot flip a checkpoint.
- No `==` on floats for checkpoints: same half-open crossing as `crossing()`
  (`old < line && s >= line`).
- NaN: `stepGp` asserts `Number.isFinite` on pose and speed in test builds; a NaN fails the
  determinism test.
- Tuning: `initGp` copies `defaultTune()` into `race.gp.tune`. Sliders write that copy only
  when `liveTune` is true (Test drive + panel). Ranked cups, trials, and replay hashes
  require `liveTune === false`. Changing a slider mid-race in Test drive sets `liveTune`.
- Rocket start is inside countdown ticks (§C10). Wall-clock 3-2-1 remains legacy-only.
- Pause stops the host accumulator (`frame` returns when phase is pause). Resume rebuilds
  via `initGp` for a fresh countdown, matching today's `countIn` restart.
- Replay records `structuredClone(race)` (`replay.ts:93-103`). `GpState` must stay
  structured-cloneable: no functions, no Maps, no class instances.

---

## 1F. Performance budgets

Target machine: the same MacBook that already runs 4-way split Snow Circuit, plus a TV
browser, plus up to four iPhones.

### Simulation (host, per tick)
| Budget | Limit |
|---|---|
| `stepGp` 4 karts + 40 projectiles + hazards | **< 0.30 ms** median, < 0.60 ms p95, Node vitest bench |
| Projection | windowed; full scan ≤ 1 per kart per race except rescue |
| Allocations in `stepGp` | **zero** new objects; events overwrite slots |
| `hashGp` | < 0.05 ms |

A vitest runs 3 laps × 4 CPUs and records `performance.now` around `stepGp`. Fail if median
≥ 0.30 ms on the CI laptop. If CI is slower, record the machine and keep the 0.30 ms budget
as the MacBook gate in `docs/plans`.

### Render (host)
| Budget | 1-pane | 4-way split |
|---|---|---|
| Draw calls | ≤ 120 | ≤ 280 total (shared scene, 4 cameras) |
| Triangles | ≤ 90k | ≤ 180k submitted |
| Kart + item + hazard meshes | instanced where count > 8 | same |
| LOD | trees/crowd beyond 70 m drop to impostors | same |
| Fog | near 28, far 160 on gorge; camera.far = fog.far + 18 | same |
| Shadows | blob shadows only, no shadow maps | same |
| Frame | p95 ≤ 16.7 ms at 100% scale on the MacBook | skipIfBusy already in `Track.draw` |

Water: one translucent river plane, one waterfall sheet, ≤ 80 mist sprites. No planar
reflection.

Round-3 additive caps, still inside the draw/tri budgets via instancing and the LOD
drop order in §9.1: ≤ 48 rain streaks, ≤ 64 underwater bubbles, ≤ 4 caustic/shaft
planes, crowd instanced, landmarks batched to 1–2 draws each. Phone halves rain, mist
and bubbles.

### Phone camera
Keep the existing adaptive loop (`apps/pad/camera.ts:94-111`): quality 0.61–0.94, skip draw
if slower than 30 ms, pause view after 1 s without snapshots. GP mesh on phone uses the
same `handset=true` path (no antialias). Phone does not simulate.

### Memory
| Item | Limit |
|---|---|
| Compiled Falls track | ≤ 1.5 MB |
| GP view GPU resources | ≤ 48 MB |
| Replay ring | existing capacity (`replay.ts:9-10`); each clone ≤ 24 KB |
| Phone snapshot buffer | 5 frames (`pad/camera.ts:312`) × ≤ 7.5 KB |

### Network
| Packet | Limit |
|---|---|
| GP `view` JSON | **< 7500** bytes (hard 8192 with Joinstick wrapper) |
| `status` | existing; GP adds < 200 bytes |
| Course transfer | none for Falls mesh; optional 1-packet `gp: 'falls'` |

### GC
No per-tick `[]`, `{}`, `.map`, `.filter`, or template strings inside `stepGp`, `project`,
`physics`, `items`, `hazards`. Host HUD may allocate at ≤ 20 Hz, matching broadcast
(`broadcast.ts:282-283`).

---

## 1G. Zero-regression strategy

### Kill switch
`apps/host/gp-flag.ts`:
```ts
export function gpAllowed(q = new URLSearchParams(location.search), store = localStorage) {
  if (q.get('gp') === '0') return false
  try { if (store.getItem('kart:gp') === '0') return false } catch {}
  return true
}
```
If `falls` is selected while disabled, warn and load Snow Circuit. Default is allowed on
this branch. Phones never see the switch.

### Golden hashes (land BEFORE any sim/host behaviour change)
Add `tests/legacy-golden.test.ts` that, for every current course key plus battle:
- `setRoute` the real route, `createRace([0,1,2,3], 1)`, 900 ticks of `trace()` plus
  `Rival('normal')` on seats 1–3, gifts on.
- Hash `tick`, and each kart `s,x,v,turn,next,finish,retired,resets` quantized to 1e-3.
- Store the hex hashes in the test file.

This test is the first commit of implementation. After every later commit it must stay
green. Do not regenerate hashes to "fix" a failure.

### CI gate
- `npm run check` (prettier, `tsc --noEmit`, 182 existing vitest + new gp/golden tests).
- `npm run e2e` (`tests/session.mjs`) unchanged.
- Also keep green: `e2e:webkit`, `e2e:extras`, `e2e:remote`, and the other `tests/*.mjs`
  suites the repo already uses (`phone`, `setup-live`, `cup-live`, `trial-live`, `studio`,
  `library`, `four-views`, `controller`, `recovery`, `battle-live`, `solo-live`,
  `roadtrip-live`, `pad-steering`).
- New GP tests live in `tests/gp-*.test.ts`. A new `tests/gp-live.mjs` may be added; it
  must not edit `session.mjs`.

### Bundle splitting
`packages/gp` and `packages/view/gp` enter the host/pad bundles only through
`import()` after `falls` is selected. `packages/view/index.ts` must not statically import
`./gp`. Vite already code-splits dynamic import. A vitest or a small node script after
`vite build` asserts the main host chunk does not contain the string `Snoqualmie Falls
Grand Prix` mesh builder name `buildFalls`.

### Exact legacy edit list and maximum shape
| File | Maximum edit |
|---|---|
| `packages/sim/index.ts` | Add optional `gp?:` on `Race` only. No other line changes. |
| `packages/contracts/index.ts` | Optional `Input`/`Status` fields; optional zod keys on `controls`. Old packets still parse. |
| `apps/host/main.ts` | Branch points listed in §1B. No rewrite of `listen` join/hello, cup, pause overlay, or boot room logic beyond course load. GP may add a KEYS seat, Drift School gate, Rematch, dropped-phone copy. |
| `apps/host/setup.ts` | Add `falls` card; exclude it from Surprise; GP class chips, per-seat Kid/Family/Racer, mixed-class guard, visible only when `falls` is selected. |
| `apps/host/replay.ts` | Interpolate `gp` poses when present; GP finish label uses `raceSpan`. Legacy lerp untouched. |
| `apps/host/broadcast.ts` | `if (race.gp)` map/percent/headline; legacy path byte-identical. |
| `apps/host/music.ts` | `if (race.gp)` theme + final-lap lift; legacy `late()` untouched. |
| `apps/host/audio.ts` | `if (race.gp)` pitch + event cues; legacy soundscape untouched. |
| `apps/host/copilot.ts` | Early return when the pane's race is GP (pass a flag or check a host variable). Legacy bends unchanged. |
| `apps/host/awards.ts` | GP award branch; legacy award code unchanged. |
| `apps/host/effects.ts` | Add Cue names to the union. Existing cues unchanged. |
| `apps/host/songbook.ts` | Add Falls theme entry. `song()` fallback unchanged. |
| `apps/host/postcards.ts`, `cards.ts`, `destination.ts`, `art.ts` | Add `falls` art only. |
| `apps/host/garage.ts` | GP branch: eight bars + drift-type chip. Legacy "Every kart handles the same." stays on legacy courses. Optional parts UI hidden until stock Drive checklist passes. |
| `packages/view/kart.ts` | Optional GP child groups only (`glider`, `prop`, `flourish`). Existing bodies unchanged. |
| `packages/view/drivers.ts` | Optional victory/defeat clips. Existing idle `animate` signature unchanged. |
| `packages/view/index.ts` | Constructor and `draw` branch to dynamic GP view. Legacy stadium/course path unchanged when `!gpTrack() && !r.gp`. |
| `packages/view/ghost.ts` | If `r.gp`, draw ghost from GP trial pose. |
| `apps/pad/main.ts`, `camera.ts`, `hud.ts`, `index.html`, `steering.ts`, `style.css`, `console.css` | GP layout, gas/drift, tilt, coach marks when `status.engine==='gp'`. Legacy pad unchanged. Wave 5 integrator only. |
| `apps/host/cup.ts` | No change required if `main.ts` supplies a Falls hash. |
| `apps/host/trial.ts` | **No edit.** |
| `packages/sim/{arena,skill,gifts,contacts,rivals,cup,studio}.ts` | **No edit.** |
| `packages/routes/**`, `apps/studio/**`, `apps/lan/**` | **No edit.** Optional HTTPS LAN is a reverse proxy on `port+1` (§2.8); default HTTP join stays. |
| Existing `tests/*.test.ts`, `tests/*.mjs` | **No edit.** New files only. |
| `vite.config.ts` | Edit only if a manual chunk name is required; prefer default split. |
| `tsconfig.json` | `include` already covers `packages/**/*.ts`. No edit unless a new root appears. |
| `package.json` | Add no runtime deps. Scripts may add `test:gp` that still runs inside `check`. |

If an agent believes a file outside this table must change, it stops and the plan is
updated first.

### Lobby / query
`options()` (`setup.ts:61-63`) accepts `course=falls` only when `gpAllowed()`. Unknown keys
still become `snow`. `saveOptions` writes `course=falls` like any other key.

Keyboard rehearsal coach still says Space = Brake on legacy (`main.ts:971`). GP coach is a
separate string.

---

## 2. Controls

Owner requirements, kept as the product rule: **dedicated Drift button**; **Auto gas is a
switch, default off**; **gas button is the default, like the real game**; **tilt steering
is an option, default off**. A player who turns assists off must feel the kart go where
they steer, with no hidden centering.

Legacy phone layout is unchanged when `status.engine !== 'gp'`. Today's pad is arrows +
analog rail + brake, auto gas, gold-meter boost (`apps/pad/index.html`, `steering.ts`,
PLAY.md). GP replaces that grammar on GP heats only.

### 2.1 Input contract (additive, backward compatible)
`Input` gains optional fields: `gas?: boolean`, `drift?: boolean`, `look?: boolean`,
`pitch?: number` (−1 dive … +1 climb, used in glide), `itemHold?: boolean`.
The `controls` wire message gains the same as optional zod fields. A missing `gas` means
"auto gas" (today's behaviour), so old pads and the legacy engine are unaffected. The host's
`needsNeutral` check (`apps/host/main.ts:780-783`, today steer/brake only) also requires
`!gas && !drift && !look` before a GP epoch starts. Legacy epochs keep the old check.

`use` stays a fresh press (`main.ts:785-787`). GP adds hold-to-trail via `itemHold`. Legacy
gifts still consume a single press and still ignore `use` while `brake` is true. GP allows
brake+item to fire backward.

Pad rule, not a new wire field: while Drift is held, the GP pad sends `gas: true` even if
the GAS key is up (**Drift implies gas**). Host `stepGp` still reads `gas` and `drift`
separately so keyboard and CPU stay honest. Round-4 optional Input fields are listed in
**Contract additions (round 4)**; none are required for the default layout.

### 2.2 Why two thumbs need a different map than Switch

Mario Kart on Switch holds **A (gas)** and **R (drift)** with two digits of the right hand,
steers with the left stick, and taps **L** for items. A phone has two thumbs. The live pad
already spends the left thumb on steer (`steering.ts`) and the right thumb on brake.

If the right thumb must **rock** between GAS and DRIFT, those two holds are mutually
exclusive unless Drift implies gas. Covering both keys with one thumb fails on iPhone SE
and fails for a 6-year-old's thumb pad (~12–16 mm). Slide-to-drift gestures fail under
panic. Auto-gas frees the right thumb for Drift, but the owner asked for a gas button as
the default.

**Default mapping (v5): Drift-holds-gas.** Left thumb steers. Right thumb holds GAS, slides
onto DRIFT to hop/drift (gas stays on because Drift implies gas), slides back to GAS to
keep accelerating, lifts to BRAKE to stop. Item is a tap; trail is a hold. This is the
only two-thumb map that keeps a real gas button **and** simultaneous steer+gas+drift.

### 2.3 Default phone layout (landscape)

The pad already forces a landscape controller: portrait phones CSS-rotate `#controller`
90° (`apps/pad/style.css:210-218`). GP keeps that. Design sizes below are **CSS points
after that rotation**, matching `pad-steering.mjs` viewports.

Safe insets: honour `env(safe-area-inset-*)` as today. Home-indicator phones lose ~21 pt
on the landscape bottom; buttons sit above that inset.

Thumb zones (right-handed):
- Left thumb rest: lower-left 44% — steer rail and arrows. Easy reach.
- Right thumb rest: lower-right 42% — GAS. Easy reach.
- Right thumb stretch: DRIFT, immediately inboard of GAS. Easy-to-medium.
- Right thumb drop: BRAKE, below GAS. Medium.
- Either thumb stretch: ITEM, centre column. Medium. Kids tap; they do not trail yet.
- LOOK is adult chrome, 44 pt, Rally+ only. Picnic hides LOOK.

Minimum hit targets: **56 pt** (live test floor). Kid defaults below are larger. A
"Larger buttons" accessibility switch (§2E) adds 8 pt.

#### iPhone SE-class landscape (667×375 pt; also the 568×252 test floor scaled)

Header uses ~72 pt. Control deck uses the remaining ~280 pt.

```
SE landscape, right-handed, gas-button default
┌──────────────────────────────────────────────────────────────┐
│ ● P1  LAP 1/3   2nd                          [view] [leave]  │ 72
├────────────────────────────┬──────────┬──────────────────────┤
│                            │          │                      │
│     ◀              ▶       │   ITEM   │   DRIFT      GAS     │
│    88pt           88pt     │   72pt   │   84pt      96pt     │
│                            │          │                      │
│      TAP OR SLIDE          │   LOOK   │         BRAKE        │
│      =====●===========     │   44pt   │         64pt         │
│                            │          │                      │
└────────────────────────────┴──────────┴──────────────────────┘
        left 44%                 14%              right 42%
```

On the 568×252 floor, scale GAS to 80 pt, DRIFT to 72 pt, BRAKE to 56 pt, ITEM to 64 pt.
Never go below 56 pt. Steer arrows stay at least 72 pt on SE.

#### Large phone landscape (932×430 pt class)

```
Large landscape, right-handed
┌────────────────────────────────────────────────────────────────────┐
│ ● P1 Blaze     LAP 1/3      2nd                         [view]     │
├──────────────────────────────┬────────────┬────────────────────────┤
│                              │            │                        │
│      ◀                ▶      │    ITEM    │    DRIFT       GAS     │
│     104pt            104pt   │    80pt    │    96pt       112pt    │
│                              │            │                        │
│       TAP OR SLIDE           │    LOOK    │          BRAKE         │
│       ======●============    │    48pt    │          72pt          │
│                              │            │                        │
└──────────────────────────────┴────────────┴────────────────────────┘
```

Columns stay 44 / 14 / 42. Mirror (`.mirrored`, `kart:mirrored`) swaps steer and the
action cluster, same as today's Swap sides. Persist per phone.

Colours: GAS gold `#ffcf33` on navy (readable, not the brake red). DRIFT seat-colour
rim + white "DRIFT" label. BRAKE keeps today's red pedal. ITEM uses the held-item icon
(§5.3). Held keys use today's `.held` press (translate + yellow), 70 ms.

Spark pip: three dots above DRIFT, blue / orange / purple, matching TV. Phone does not
need the TV pane to teach the tier.

#### Two-thumb chord table (default layout)

| Intent | Left thumb | Right thumb | Wire |
|---|---|---|---|
| Accelerate straight | rail centre or lift | hold GAS | `gas` |
| Steer + gas | rail | hold GAS | `steer` + `gas` |
| Hop | rail | tap DRIFT < 8 ticks | `drift` pulse; pad also sets `gas` |
| Drift | rail into the bend | hold DRIFT | `steer` + `drift` + implied `gas` |
| Charge / counter-steer | rail | hold DRIFT | same |
| Mini-turbo | rail | release DRIFT, land on GAS | `gas`, `drift` false |
| Brake | rail | BRAKE | `brake`; gas false |
| Reverse | rail | hold BRAKE after stop | `brake` |
| Item tap | brief lift or stretch | tap ITEM | `use` edge |
| Trail | — | hold ITEM ≥ 8 ticks | `itemHold` |
| Look back | — | LOOK | `look` |
| Glide cruise | rail | hold GAS | `gas`, pitch 0 |
| Glide dive | rail | BRAKE | `brake`, `pitch = −1` |
| Glide climb | rail | CLIMB chip (glide only) | `pitch = +1` |

Item while drifting: left thumb may stretch to ITEM; steer eases for ~0.2 s. Acceptable
for kids. Adults who hate that use Tilt or Auto-gas.

GAS and DRIFT sit 8 pt apart. Sliding from GAS onto DRIFT must not drop `gas` on the
wire: the pad treats DRIFT as gas-or. A slide that leaves both keys sends `gas` false
unless Auto-gas is on.

### 2.4 Alternate layouts (lobby, per phone, persisted)

Show these as three chips under Swap sides. Default chip: **Gas + Drift**.

1. **Gas + Drift** (default). §2.3.
2. **Auto gas.** GAS key hidden. Right thumb rest is DRIFT (96 pt). BRAKE stays.
   Kart accelerates unless braking. Matches today's PLAY.md muscle memory. Owner
   switch: Auto gas. Rocket burnout cannot happen (§4.11).
3. **Tilt.** Steer rail dims; tilt drives `steer`. Left thumb rest becomes DRIFT
   (96 pt) with ITEM above it. Right thumb holds GAS. Closest to Switch A+R.
   If tilt permission fails, fall back to Gas + Drift and say so.

One-handed mode (§2E) is a fourth chip, not the default.

Slide-to-drift (flick the rail to hop) is **out**. Kids flick by accident; adults
cannot hold a flick. Dedicated Drift stays a button.

### 2.5 Keyboard, mixed seats, gamepad

GP only: Arrow Up / W gas, Arrow Down brake/reverse, ← → / A D steer, Space or Shift drift
(hold), X item (hold to trail), C look back, R climb in glide, S camera toggle (unchanged).
Gamepad API: left stick, A gas, B brake, R1 / RT drift, L1 / LT item, R3 look.

Legacy test drive keeps Space = brake (`main.ts:1449`, coach `:971`). The keydown allow-list
(`main.ts:1611-1613`) gains GP keys only when `race.gp` is set.

**Mixed heat:** one keyboard seat plus one to three phones in the same GP race. Today
keyboard is solo/test-drive (`main.ts:1441-1452`) and a second phone is denied in solo
(`listen` `soloFull`). GP Race mode: host assigns the keyboard to one empty seat from
the lobby ("This seat uses the keyboard"). That seat's pane is labelled KEYS. Phone
seats stay phones. Fill-CPUs still fills the rest. Pause P still works. This is a GP
branch in `main.ts` roster / `lastInput`, not a rewrite of join.

### 2.6 Hop as a first-class verb
A tap of Drift (< 8 ticks) with `|steer| ≤ 0.28` is a **neutral hop**: the kart hops, does
not lock a drift, and can clear a banana or a low shell. MK players use this constantly.
Holding Drift after a steered hop enters the drift. Releasing Drift ends the hop/drift.

### 2.7 Feedback: visual, audio, haptics

**iOS Safari has no `navigator.vibrate`.** Do not call it and do not promise rumbles.

Possible, in order:
1. **Visual (required):** key `.held`, spark pip, ITEM pulse on roulette stop, BRAKE
   caption. Reduced-motion keeps colour change, drops pulse scale.
2. **TV audio (required):** hop, snap, tier tick, item sting. The living-room speakers
   are the haptic channel kids already use.
3. **Phone audio (optional, default off):** short Web Audio blip. Four phones plus TV
   is noise. Lobby "Phone sounds" default off.
4. **iOS switch tick (best-effort):** on iOS 17.4+, toggling a hidden
   `<input type="checkbox" switch>` can produce a Taptic tick. Fire at most once per
   hop, once per tier-up, once per item get. If it throws or does nothing, ignore.
   Never gate gameplay on it.
5. Android Chrome `vibrate(12)` on the same events, same rate limit.

Phone chrome never covers the TV. During race the pad header shows lap, place, item,
spark. Copy: "Eyes on the TV."

### 2.8 Tilt steering

Default off. Option, as the owner asked.

#### Permission and secure context
- iOS 13+ Safari: `DeviceOrientationEvent.requestPermission()` **must** run inside the
  tap that turns Tilt on. Call it from that click handler, never from `load`.
- `requestPermission` and motion sensors need a **secure context**. `localhost` and the
  existing HTTPS remote relay qualify. Home LAN today is plain HTTP
  (`apps/lan/server.ts` prints `http://IP:port/pad/`). On HTTP the Tilt chip stays
  visible, disabled, with: "Tilt needs a secure phone link. Arrows still steer."
- Wake Lock already fails the same way (`main.ts` pad comment: HTTP still works).
- If permission is denied: chip off, copy "Tilt is blocked. You can still use arrows."
- If events stay silent for 500 ms after grant: same fallback.

#### HTTPS LAN (optional, does not replace HTTP)
Default LAN stays HTTP so current QR join keeps working. Optional Phase 6/7 helper,
**without rewriting** `apps/lan/server.ts`:

1. Host script (document in PLAY.md, not a new runtime dep) uses `mkcert` if present,
   else `openssl`, to make a local CA and a server cert for `localhost` plus every
   printed LAN IPv4.
2. A tiny HTTPS reverse proxy listens on `port+1` and forwards to the existing HTTP
   game. TV lobby shows a second QR: **Secure phones**.
3. iPhone trust, parent steps, once per phone:
   - AirDrop or Safari-download the CA profile.
   - Settings → Profile Downloaded → Install.
   - Settings → General → About → Certificate Trust Settings → enable full trust
     for the Family Kart local CA.
   - Open the Secure phones QR (`https://IP:port+1/pad/`).
4. If the parent skips this, buttons still work on the original HTTP QR.

Do not ask a 6-year-old to install a profile. Tilt is a parent/older-kid option.

#### Which axis is steer
`DeviceOrientation` `beta` / `gamma` are **device** axes, portrait-natural, not
screen axes. The pad may be physically portrait with a CSS-rotated UI.

```
angle = screen.orientation?.angle ?? window.orientation ?? 0
if (angle === 90)        raw =  beta     // landscape, home-indicator right
else if (angle === 270
      || angle === -90)  raw = -beta     // landscape, other way
else if (angle === 180)  raw = -gamma    // upside-down portrait
else                     raw =  gamma    // portrait, including CSS-rotated pad
```

Sign: positive `raw` steers right. If a couch test finds one iPad inverted, flip with
a persisted "Invert tilt" — do not guess per model.

#### Calibration, curve, recenter
- On enable, average 20 frames (~330 ms) as `zero`. Show "Hold still…".
- Deadzone **3°**. Inside deadzone, `steer = 0`.
- Full lock at **±18°** from zero.
- Expo **1.35**: `steer = sign(x) * |x|^1.35` after deadzone remap to `[-1,1]`.
- Low-pass 8 Hz so a walking kid does not weave.
- Recenter: long-press the Tilt chip **0.6 s**, or the on-pad Recenter button in tilt
  layout. Also recenter when returning from background.
- Sensitivity lobby slider: Low 24° / Normal 18° / High 12° full lock.
- Rail remains live as a fallback even in tilt layout: touching the rail overrides
  tilt until the finger lifts.

### 2.9 Glide pitch vs the cluster
v4 "swipe up on the right half" collides with GAS/DRIFT. v5: during `mode === 'glide'`
only, a **CLIMB** chip appears above BRAKE (56 pt). GAS held = cruise. BRAKE = dive.
CLIMB = pitch +1. Keyboard R. Tilt-back may also climb if tilt is on (`pitch` from
beta), with the same deadzone. No swipe zones on the action cluster.

### 2.10 needsNeutral and stuck thumbs
GP epoch start requires steer 0, brake false, gas false, drift false, look false.
`pointercancel`, `blur`, `pagehide`, `visibilitychange` already `clear()` on the pad
(`main.ts` pad). GP `clear()` also releases gas/drift/itemHold/look/pitch. A stuck GAS
after a phone sleep must not rocket-start or drive off during pause.

---

## 2A. Per-seat assists

Assists are **per seat**, not a global Family/Standard/Expert rename. Today's Skill
picker (`setup.ts`) still drives **CPU** difficulty. GP adds a seat chip.

### Assist set

| Assist | What it does | What it never does | Default Kid / Family / Racer |
|---|---|---|---|
| Smart Steer | Near a wall or fall lip, yaw nudge ≤ **0.22 rad/s** (Picnic Kid **0.35**) toward the road tangent. Soft brake if a telegraphed train gate is down and the kart is inside 18 m (§6.2). | Never steers through a corner. Never hops. Never drifts. Never picks a shortcut. Never exceeds 30% of player yaw authority. | on / off / off |
| Auto gas | Gas held unless braking. Parent switch per seat. | Cannot burnout. Does not steer. | off / off / off |
| Drift assist | After the **player** starts a drift, holds `drift` until curvature ahead < 0.012 for 18 ticks or the player taps Drift again. | Never starts a drift. Never hops. Player release always wins. | on / off / off |
| Item auto-use | On roulette stop, auto-fires **self** items only: mushroom, triple mushroom, star, bubble, salmon, cloak. Delay 0.8 s so the kid sees the icon. | Never auto-fires shells, peels, Jay, lightning, Bill, pie, stomp, log, fake, horn. Never fires backward. | on / off / off |
| Wall softness | Wall speed loss × **0.64** (Picnic Kid). Restitution unchanged so the bump still reads. | Does not ghost through walls. | on / off / off |
| Rescue speed | Rescue timeline × **0.75** (≈ 1.82 s vs 2.43 s). Same drop pose. | Does not skip the eagle. Items still kept. | on / off / off |

Picnic heat default preset: **Kid** for every human seat until a parent changes it.
Rally default: **Family**. Grand Prix / Dash default: **Racer**. Auto gas stays off
until a parent turns it on for that seat, matching the owner rule that the gas button
is the default.

### Lobby, without slowing start
Each occupied seat on the TV lobby shows one chip: **Kid · Family · Racer**. One tap
cycles. Long-press opens the six toggles for that seat only. Defaults apply if nobody
touches chips. Start still waits for Ready, as today. Persist per driver name in
`localStorage` `kart:gpAssist:<seatOrName>`.

Phone lobby may show the same chip for **this** seat only (Auto gas, Tilt, layout).
Smart Steer stays a TV/parent control so a 6-year-old cannot flip the pack mid-ready.

### Assist-off contract (the old auto-steer must not return)
Today's engine adds a centering term every tick (`packages/sim/index.ts:219-229`). GP
physics (§4.2) has **no** centering term. Smart Steer is the only heading helper, and
only when that seat's assist is on **and** the kart is within 1.4 m of a wall/fall lip
or in the train-gate brake rule.

Pass test: Racer seat, Smart Steer off, steer held at 0, kart placed 2.0 m off centre
on Railroad Ave straight, gas held 2.0 s: heading change **< 0.02 rad**, lateral drift
from yaw **< 0.15 m**. If the kart walks back to centre, the build fails.

CPU rubber band (§3.3) still never writes human `steer`.

---

## 2B. Onboarding

No paragraph mid-race. Coach marks are ≤ 6 words.

### First-time Drift School (60 s, skippable after first clear)
Trigger: first GP heat on this browser for this seat, or lobby "Learn drift".
Course: Falls Railroad Ave start straight s 0–120, then Depot Hairpin. Picnic, Kid
assists, hazards off, items off, 1 lap cap, CPUs off. Snow Circuit GP remake (§17) may
host School later; showcase uses Falls so the first wow is the real course.

Timeline:
| t | TV | Phone | Ranger (≤ 1.4 s, captioned) |
|---|---|---|---|
| 0–8 s | "Hold GAS" | GAS pulses | "Hold the gold button!" |
| 8–16 s | "Steer with the arrows" | rail pulses | "Steer with your other thumb!" |
| 16–26 s | cones on the straight | DRIFT pulses | "Tap Drift to hop!" |
| 26–40 s | hairpin arrows | DRIFT hold | "Hold Drift around the corner!" |
| 40–50 s | spark pip | spark pip | "Wait for blue sparks, then let go!" |
| 50–60 s | finish ribbon | "You did it" | "Nice driving!" |

Success: one hop, one drift with tier ≥ 1, finish the hairpin on the road. Fail: retry
the missed beat only, not the whole 60 s. Skip: host Skip, or any seat that already
cleared School.

School writes `kart:gpSchool:<name> = 1`. It does not write cup or trial records.

### Progressive disclosure
| Class | Shown on first heat | Hidden until |
|---|---|---|
| Picnic | GAS, steer, BRAKE, DRIFT, ITEM tap, hop | LOOK, trail hint, purple-tier callout, shortcuts |
| Rally | + LOOK, trail ("hold the item") | brake-drift |
| Grand Prix | all verbs | — |
| Dash | + brake-drift coach on hairpin | — |

Sparks stay visible on Picnic. Hiding tiers would hide the toy. Purple can still happen
on the Switchback; the coach just does not demand it.

Phone coach marks: first heat only, one mark at a time, dismiss on the verb. Never
cover GAS.

### Learnability metrics (host debug, `?tune=1`)
Per seat, first three Picnic heats:
- time to first hop, first drift lock, first blue spark
- hairpin drift-enter rate
- wall hits per lap
- finish / DNF
- School skip vs clear

Targets after School: 6-year-old Kid Picnic finishes 3 laps; first blue spark within
the first two heats; adult Racer Rally completes School in one try.

---

## 2C. Fairness and mixed ages

A 6-year-old and a parent share one TV. Rank still comes from driving. Catch-up is
items and a **visible** ranger draft, never a hidden human speed cheat.

### Per-seat class (optional)
Heat class (§3.1) sets CPU speed, item cruelty, spin time, hazard Picnic scaling.
Optional per-seat override `seatClass[seat]` scales **that kart's** vmax/grip/accel
only. Missing ⇒ heat class.

Allowed mixes in a family evening: Picnic+Rally, Rally+GP. **Picnic+Dash is blocked**
in the lobby (copy: "Too fast for a mixed race"). Item tables still use **rank**, not
class.

### Handicaps — what we use
| Lever | Per seat? | Rule |
|---|---|---|
| Assists | yes | §2A |
| seatClass | optional | above |
| Item luck | heat class, not a secret dice buff | Picnic uses Picnic weights (§5.2) |
| Rubber band on humans | **no** hidden vmax | §3.3 |
| CPU band | yes vs best human | unchanged caps |
| Ranger draft | Picnic/Rally humans only | below |

### Catch-up without patronising
If a **human** is last and more than **8.0 s** behind the leader at a lap line, and
has stayed on the road for 3.0 s, grant one **Ranger draft**: a 1.00 s mushroom-class
boost at +18% vmax, TV banner "Ranger draft!", max **twice** per race. No banner that
says the player is little. Racer seats with every assist off do **not** receive draft
(they asked for a straight race). CPUs never receive draft.

Items remain the main catch-up (§5.2). Last place still sees stars and Bill on Rally+.

### Finish-gap guarantee
Picnic: after the winner finishes, remaining humans get the existing 90 s grace, and
CPUs ease so the last human is not more than **45 s** behind the winner. If a human
would DNF on the 420 s deadline, rescue-speed assist turns on for that seat only.
Rally: **55 s**. Grand Prix / Dash: no gap guarantee; 90 s grace stays.

"No one finishes a minute behind" is the Picnic/Rally couch rule. Measure winner
`finish` vs last human `finish`.

### Protect the leader from griefing
- Opening-lap mercy stays (§5.2).
- Jay: after a Jay hit, 1st cannot be Jay-targeted again for **8.0 s**. Horn window
  unchanged.
- Lightning: at most **once per lap**. Picnic duration **5.0 s** (300 ticks), not 7.5.
- Trailing items and Super Horn stay the skill defence.
- Spin grace 1.40 s stays, so a pile-up cannot stunlock.

### Picnic item cruelty
Picnic already halves Lightning, Bill, Pie weights and Pie splat. v5 also:
- Jay fly speed × 0.85 on Picnic.
- Bigfoot Stomp radius × 0.80 on Picnic.
- Fake Crate weight 0 on Picnic (kids cannot read the darker "?" yet).
- Cherry Pie splat Picnic **0.35 s** stays; centre 30% clear stays.

### Spin-out durations
| Heat | Shell/peel/jay spin | Stumble (pie/log/stomp) |
|---|---|---|
| Picnic | **0.70 s** (42 ticks) | × 0.75 |
| Rally | 0.90 s | × 0.90 |
| Grand Prix | 1.05 s (§4.13) | 1.00 |
| Dash | 1.05 s | 1.00 |

Kid seat on a Rally heat still uses Rally spin. Per-seat spin would make bumps feel
unfair in a shared pack.

---

## 2D. Family session flow

Target: lobby → race in the taps a parent can do with a kid talking.

1. Scan QR (existing). Seats fill.
2. Course card. Falls is a card; Surprise still skips Falls until Phase 6 checklist.
3. Class chips: Picnic / Rally / Grand Prix / Dash. One tap. Default Rally.
4. Seat chips Kid / Family / Racer. Optional.
5. Ready on phones. Start on TV.
6. Optional Drift School if any human seat has not cleared it. Skip visible.
7. Race.
8. Results. Primary button **Rematch** (same course, class, seats). Secondary **Next**.
   Rematch is two taps from podium skip: Skip ceremony, Rematch.

Podium 6 s is skippable with the same confirm as flyover skip.

### Pause, drop, reconnect
Disconnect already pauses (`linkLost` → `pause('Controller disconnected')`) with a
20 s wait (`pausedUI`). GP TV copy: **"P2 dropped the phone. Pick it up!"** plus the
seat colour and ●▲■★. Phone copy: "Reconnecting… Keep this tab open" (existing).

Same token reclaim (existing hello path) restores the seat. GP resume still
`needsNeutral`. If the kid cannot ready, parent taps Resume after Ready.

Do not auto-retire a kid at 20 s. Keep Retire missing as a parent button.

Host P pauses. Window blur pauses (existing). A phone lock counts as disconnect after
350 ms race timeout (`checkPads`) — expected. Coach parents: keep the pad tab open,
Auto-Lock longer, optional Low Power off.

### Phone battery and thermal
GP default phone view: **controls only** (today's `controlsOnly`). TV is the picture.
Race view remains a toggle. Chase camera on four phones plus TV is the thermal spike.
Wake Lock when the origin is secure. HTTP LAN: pad already works without wake lock;
suggest charging.

Dim unused chrome in race. Cap phone camera at the existing adaptive 30 ms skip.

### Keyboard + phones
§2.5. One KEYS seat. Other humans on phones. CPUs fill. Split-screen shows every
human pane, including KEYS.

---

## 2E. Accessibility

All optional, persisted, default off except where noted. None change sim hashes except
assists already in `GpInit`.

| Mode | What |
|---|---|
| Swap sides | existing mirror |
| Larger buttons | +8 pt on GAS/DRIFT/BRAKE/ITEM/arrows |
| High contrast | white key rims 3 pt, labels 800 weight, spark pips outlined in black |
| Hold-to-steer | arrows only, full lock while held, rail hidden. For switch-like use or kids who slide by accident. Deadzone n/a. |
| One-handed | all actions on the right 58% (or left if mirrored): small rail 28% width, GAS/DRIFT stacked. Left 42% empty. Steer sensitivity unchanged. |
| Reduced motion | `prefers-reduced-motion` plus lobby toggle: no FOV kick, no camera shake, no water wobble, no speed lines, pie splat opacity 0.40 |
| Captions | ranger barks and hazard tells as TV captions, 28 pt, 2.0 s, bottom of the pane or full TV in director |
| Colour | identity is colour **and** ●▲■★ (`contracts` `colors` / `symbols`). HUD never uses colour alone. |

Calm camera (§9.8) stays the motion-sickness preset: Picnic may default it on.

Photosensitivity: §9.9.

## 3. Speed classes, kart stats, rubber band

### 3.1 Speed classes (player-facing)
Lobby picker, persisted. CPUs use the heat class. Optional per-seat class is §2C.

| Class | MK analogue | vmax scale | grip scale | Accel scale | Assists default | Who |
|---|---|---|---|---|---|---|
| Picnic | 50cc | 0.82 | 1.12 | 1.08 | Kid preset default (§2A) | youngest kids |
| Rally | 100cc | 0.92 | 1.05 | 1.00 | Family preset default | family default |
| Grand Prix | 150cc | 1.00 | 1.00 | 1.00 | none | signature |
| Dash | 200cc | 1.18 | 0.84 | 1.12 | none | brake-drift required |

Mirror / Swap sides stays (§2.3). Heat class scales CPU speed, item cruelty, spin and
hazards. Optional `seatClass` (§2C) scales that kart's vmax/grip/accel only. Item tables
still key off rank.

Dash brake-drift: while drifting, brake does **not** cancel the drift; it scrubs 14 m/s² and
tightens radius 12%. On Picnic/Rally/Grand Prix, brake cancels drift and dumps charge (MK
150cc rule).

### 3.2 Per-kart stats (showcase roster)
Stats are 1–5 bars in Garage, mapped to SI units in `packages/gp/stats.ts`. Drift type is
visible in Garage as "Slide out" (outside) or "Carve in" (inside).

| Seat | Driver / kart | Speed | Accel | Weight | Handling | Grip | Mini-turbo | Offroad | Glide | Drift |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | Blaze / Comet GT | 4 | 3 | 3 | 4 | 3 | 4 | 3 | 3 | outside |
| 1 | Skye / Twin Jet | 5 | 3 | 2 | 5 | 3 | 3 | 2 | 5 | **inside** |
| 2 | Bruno / Rock Hopper | 3 | 2 | 5 | 2 | 4 | 3 | 5 | 2 | outside |
| 3 | Moss / Leaf Rocket | 3 | 5 | 3 | 4 | 4 | 5 | 4 | 4 | outside |

Mapped 150cc defaults (tune ranges in §14):

- `vmax` m/s: speed 1→21.2, 3→23.4, 5→25.2
- `accel` 0→vmax seconds: accel 1→3.4 s, 3→2.6 s, 5→2.1 s (0 coins; 10 coins ×0.88 time)
- `mass`: weight 1→0.78, 3→1.00, 5→1.28
- `turnRate` peak rad/s: handling 1→1.55, 5→2.15
- mini-turbo thresholds scale `1.12 - 0.06*stat` (stat 5 charges ~18% sooner)

Today all four karts share steering, weight and speed (PLAY.md). GP is the first time they
drive differently. Visual differences already exist in `packages/view/kart.ts`; GP adds lean,
hop, drift angle, sparks, glider, propeller.

The 1–5 bars above stay the round-1 numbers. Identity below is look, sound, animation and
presentation. Physics still reads `statsFor(seat)`. A kid with the sound off must still tell
the four karts apart by silhouette, spark colour and glider shape.

#### 3.2.1 Identity cards (showcase, stock parts)

**Blaze / Comet GT — the red dart.** Open-wheel formula already in `formula()`. GP adds a
low fox-tail antenna (2 cones), a cream number-1 roundel, and exhaust that spits short orange
needles. Drift: outside slide, sparks lean with the tail. Glider: a narrow delta kite, rust
`#ff5940` with a cream leading edge, 1.6 m span, opens with a snap. Underwater: a single
brass propeller on the turbine, fast spin, small bubble trail. Trick: a tight barrel with
the tail streaming. Horn: two-tone fox bark, high then higher. Victory: hops twice, tail
flicks, points at the camera. Defeat: sits, ears flatten, one puff of smoke. Signature
flourish: on a purple mini-turbo the antenna draws a 0.4 s comet streak in seat colour.
Engine: bright mid buzz, pitch climbs fastest of the four.

**Skye / Twin Jet — the blue dart that carves.** Twin nacelles already in `jet()`. GP adds
icy running-light strips that pulse on boost, and rabbit-ear vanes on the roll hoop that
twitch with steer. Drift: **inside** carve, smaller angle, sparks stay close to the tyres.
Glider: the widest wing, 2.4 m, pale `#d7f4ff` with cyan ribs; sink is already the best
(glide stat 5). Underwater: twin micro-jets instead of a propeller, bubble rings from both
nacelles. Trick: a long front flip that hangs 2 extra view ticks at the apex (sim window
unchanged). Horn: a clean two-note whistle. Victory: a pirouette on the rear wheels, ears
up. Defeat: one ear droops, kart lists. Signature flourish: boost rings in the gorge flash
cyan when Skye passes through, even if she misses the ring (presentation only). Engine:
thin turbine whine.

**Bruno / Rock Hopper — the yellow boulder.** Rally buggy already in `buggy()`. GP adds a
spare-tyre that actually spins on hop, mud flaps, and a roof lamp bar that lights in rain
and underwater. Drift: widest outside slide, sparks fat and orange even at blue (colour
still follows tier; size is the tell). Glider: a stubby canvas hang-glider, 1.8 m, ochre
`#ffc427` with a bear-paw stamp; sink is worst (glide stat 2), so Bruno dives earlier.
Underwater: a chunky caged propeller, slow spin, big bubbles. Trick: a belly-flop hop that
squashes harder on land (view scale y 0.78). Horn: a low bear harrumph plus a truck toot.
Victory: rears up, slams the front tyres, dust ring. Defeat: sits heavy, lamp bar blinks
once. Signature flourish: wall hits throw extra shale chips; kart-shoves feel like a bump
from a bigger toy (mass already 1.28). Engine: lumpy V-twin.

**Moss / Leaf Rocket — the green all-rounder.** Winged roadster already in `roadster()`.
GP adds maple-seed rotors on the brass pipes that spin with speed, and leaf sparks on
mini-turbo. Drift: outside, tidy, charges fastest (mini-turbo stat 5). Glider: living
dragon-wing membranes, 2.1 m, `#20dda4` with lime veins; they flap once on open. Underwater:
the brass pipes become twin intakes, a spiral of leaf-green bubbles. Trick: a corkscrew
that sheds three leaf quads. Horn: a wooden flute chirp. Victory: wings flare, a ring of
maple keys. Defeat: wings fold, one pipe coughs a leaf. Signature flourish: coin pickups
pop a tiny maple key that spins into the HUD counter. Engine: warm two-stroke with a reed
overtone.

Shared rules: reuse `buildKart(seat)` meshes. GP only **adds** optional child groups
(`glider`, `prop`, `flourish`) on the returned `body`. Do not rewrite `kart.ts` bodies.
Driver idle already lives in `packages/view/drivers.ts`; GP sting / victory / defeat are
extra 0.6–1.2 s clips driven by tick, never by wall clock.

#### 3.2.2 Garage, parts, extra drivers

Showcase roster stays **four seats**. Portraits, 4-way split, item tables, and phone
claiming are built around Blaze / Skye / Bruno / Moss. Family-member playable avatars are
**later** (Phase 7+): they need new portraits, new `drivers` rows, and a 5th+ seat story
the current host does not have. Family cameos in the crowd (§9.6) ship in the showcase.

Kart customization is **optional Phase 6**, default off, stock parts = the table above.
Three slots, MK8-style, procedural only:

| Slot | Choices (4) | Stat trade (bars, clamped 1–5) |
|---|---|---|
| Body | Stock / Light shell / Armour tub / Long tail | Light: weight −1, accel +1. Armour: weight +1, accel −1. Tail: mini-turbo +1, handling −1 |
| Wheels | Stock / Slicks / Buttons / Rollers | Slicks: speed +1, offroad −1. Buttons: offroad +1, speed −1. Rollers: handling +1, grip −1 |
| Glider | Stock / Kite / Parafoil / Seed | Kite: glide +1, speed −1. Parafoil: glide +1, handling −1. Seed: accel +1, glide −1 |

Parts never change drift type. Garage copy teaches "Slide out" vs "Carve in" on the stock
kart first. Ranked cups hash the part ids additively on `GpInit.parts`. If `parts` is
omitted, `statsFor(seat)` is exactly the table above. Test drive may swap parts; cups
lock the parts chosen at heat start.

Garage today says "Every kart handles the same." GP Garage replaces that line with the
eight bars and the drift-type chip. Legacy courses keep the old line.

### 3.3 Rubber band (three layers, MK-like)
1. **Items** (§4.2 / §5.2): the main catch-up. Last place sees stars, lightning, triple
   mushrooms, Cascade Bill. First place sees acorns, peels, bouncers.
2. **Coins**: leader who keeps 10 acorns is faster; getting hit dumps 3. Skill keeps the lead.
3. **CPU speed**: CPUs ease off when far ahead of the best human and push when far behind.
   Cap: Picnic ±12% vmax, Rally ±8%, Grand Prix ±5%, Dash ±3%. Never rubber-band a human
   with a hidden vmax change. Never exceed the class vmax × 1.12 even when pushing.
4. **Ranger draft** (§2C): visible Picnic/Rally catch-up, max twice, never on a full Racer seat.

---

## 4. Physics spec (`packages/gp/physics.ts`)

Units: metres, seconds, radians. dt = 1/60. All numbers below are **Grand Prix / 150cc /
stat-3 kart** defaults. §14 lists min/max for the tuning panel. Runtime reads `race.gp.tune`.

### 4.1 State per kart
See `GpKart` in the engine contract. The v2 sketch is superseded by that frozen type.

### 4.2 Ground model
- Engine: forward accel `a = stats.accel * (1 - v/vmax)^0.55` while gas. Time 0→vmax ≈ 2.6 s
  at 0 coins, ≈ 2.3 s at 10 coins.
- Brake decel 26 m/s² (range 22–32). Reverse up to 7.0 m/s when stopped and braking.
- vmax = `stats.speed` (23.4 m/s at stat 3) × class × surface × boost × shrink × coins.
- Coins: each acorn +0.35% vmax and +2.5% accel. 10 acorns ≈ +3.5% vmax. v1's +1% each
  (+10%) overpowered mini-turbo; this is the MK coin weight.
- Steering: target yaw rate = `steer * turnRate(v)`; `turnRate` peaks at 9.5 m/s (2.05 rad/s
  at handling 3) and falls to 1.15 rad/s at vmax. yawRate eases toward target at 0.28 per
  tick on road (snappier than v1's 0.2).
- Grip: velocity split into forward and lateral in the kart frame; lateral decays by
  `grip * dt`. Road 11/s, dirt 7/s, grass 5.5/s, ice 3.2/s, drift 2.8/s (outside) / 3.4/s
  (inside). Produces a readable slide without a tyre model.
- Drag: `v *= 1 - 0.0016` per tick on road. Offroad cap: grass 52% vmax, dirt 64%, unless
  star / mushroom / mini-turbo / boost pad.
- Slope: downhill +accel 0.35 * grade * g; uphill the reverse. Crests unload the kart into
  air (§4.5).

Weight shows up in accel, wall bounce, kart shoves and how far a hop travels. Heavy karts
(Bruno) feel planted; light karts (Skye) change direction faster and get pushed around.

### 4.3 Hop
- Drift press on ground: `vy = 4.05` m/s, gravity 26 m/s² → hang ≈ 0.31 s, peak ≈ 0.32 m.
  v1's 2.6 m/s / 24 g peaked at 0.14 m, too small to read or to hop a peel.
- Hop squash: visual scale y 0.86 for 4 ticks on takeoff, 1.12 stretch at apex (view only).
- Neutral hop (`|steer| ≤ 0.28`): no drift lock. Hitbox height during hop peak clears banana
  (banana height 0.28 m) if the hop is within 6 ticks of overlap.
- Cooldown: 4 ticks after landing before another hop. Landing during that window still
  accepts a buffered drift press from the last 5 air ticks (MK buffer).

### 4.4 Hop-drift, snap, inside/outside, counter-steer, mini-turbo (`drift.ts`)

**Enter.** Drift held, `|steer| > 0.28`, `v > 8.5` m/s, grounded or in hop: lock
`dir = sign(steer)`, start snap.

**Snap (the MK "kick").** First 7 ticks of a drift: extra yaw rate `dir * 1.15` rad/s, lateral
outward kick 1.6 m/s (outside) or 0.7 m/s (inside), visual drift angle ramps to 22° (out) /
14° (in). After snap, the kart is clearly sideways. This is the moment players feel.

**Hold.** While Drift held and grounded:
- Outside: `yawRate = dir * (0.62 + 0.38 * steerInto) * driftRate`, drift angle 18–34°.
  Steer into (`steer * dir > 0.2`) tightens and charges fast. Neutral holds a wide slide.
  Counter-steer (`steer * dir < -0.2`) opens the line, drops yawRate to 38%, bleeds charge.
- Inside (Skye): kart carves toward the apex. `yawRate = dir * (0.78 + 0.28 * steerInto) *
  driftRate`, drift angle 10–20°, less outward slide, charge ×1.08. Counter-steer still
  widens but the kart stays closer to the inside line.
- Charge: `+1.00` per tick base, `×1.55` while steering into the drift, `×0.50` while
  counter-steering, `×0.20` while neutral. Mini-turbo stat scales the tier thresholds, not
  the per-tick gain.

**Tiers (stat-3, Grand Prix).** Spark colour is the player's only meter; HUD may echo it.

| Tier | Charge ticks | Time | Spark | Boost duration | vmax mul | Whoosh |
|---|---|---|---|---|---|---|
| 0 | 0–53 | <0.90 s | none / faint white | 0 | 1.00 | hop only |
| 1 mini-turbo | ≥54 | 0.90 s | blue `#3db8ff` | 0.55 s | 1.22 | short |
| 2 super | ≥108 | 1.80 s | orange `#ff9a2e` | 1.05 s | 1.28 | medium |
| 3 ultra | ≥168 | 2.80 s | purple `#d46bff` | 1.65 s | 1.34 | long + FOV |

Ranges: blue 48–66 ticks, orange 96–126, purple 150–190. Mini-turbo may push speed
**above** vmax; after the boost, speed decays toward vmax at 9% per second.

**Release.** Drift released on ground: if tier ≥ 1, fire that mini-turbo. If hop still in
air, buffer the release and fire on landing (MK landing mini-turbo). Brake, wall hit with
closing speed > 6 m/s, spin-out, or falling off: cancel charge, no boost.

**Spark audio.** Loop pitch 1.00 / 1.16 / 1.34 by tier. Tier-up plays a distinct tick so a
player looking at the TV still hears the upgrade. Audio reads `GpEvent` `spark` / `tier`.

**Drift hop chaining.** Landing from a drift and immediately hopping again keeps `dir` if
Drift is still held and `|steer|` still matches (MK chain). Charge persists across a hop
chain. Charge does **not** persist through a full release.

### 4.5 Elevation, jumps and tricks
- Track gives `groundHeight` from the projection hit: centerline y + bank × lateral.
- On ground: y follows ground; vertical velocity tracked from the slope.
- Lip detection: if ballistic prediction is above the ground next tick by > 0.06 m, the kart
  is airborne. Gravity 26 m/s² (snappy, arcade). Air steer 55% of ground yaw rate. Air drift
  is not charged.
- Ramp zones add a launch impulse (`vy` 6.5–9.5 depending on ramp). Coyote: leaving ground
  with Drift pressed in the last 4 ticks still counts as a hop.
- **Trick:** while airborne from a ramp, lip or hop-off-crest, a Drift **press** (edge, not
  hold) within 14 ticks of leaving the ground (range 10–18) starts a trick. MK requires the
  press soon after launch. Keep 14 ticks after takeoff. Stick direction picks the trick:
  neutral = hop-twist, left/right = barrel, up = front flip (view). Landing with a completed
  trick: 0.75 s boost at +24% vmax, squash 6 ticks, spark burst. Landing without a trick:
  4-tick squash, no boost, no penalty.
- Trick boost and mini-turbo: if both would fire on the same landing, keep the longer
  remaining boost and the higher vmax mul (they do not add).

### 4.6 Glide
- Glide zones launch with `vy` 9.2 m/s and set mode `glide` (glider opens over 10 ticks).
- Gravity 4.2 m/s², steer 62% rate, air drag low.
- **Pitch (MK mapping):** stick/tilt **up** or a dedicated climb (gas released while not
  braking, or `pitch = +1`) = climb: −speed, slower descent, more air time. Stick **down**
  or brake = dive: +speed, faster descent. Neutral / gas held = level cruise.
- Phone: GAS held = cruise; BRAKE = dive; CLIMB chip (glide only, §2.9) or tilt-back =
  climb. No swipe on the action cluster. Keyboard: W cruise, S dive, R or Up-arrow climb.
  During glide, Up-arrow is climb and W is cruise; gas is not required to stay airborne.
- Updrafts (zones) add +3.5 m/s² lift. Boost rings: 0.8 s at +20% glide speed, 1.4 m radius.
- Soft landing on road: mode ground, 6-tick squash, keep 92% speed. Missed landing ⇒ rescue.
- Glider stat changes sink rate ±12% and steer ±8%.

### 4.7 Water
- Water zones: gravity × 0.42, vmax × 0.86, accel × 0.78, grip × 0.82, hop height × 0.70,
  drift charge × 0.90. Jumps float; landing splash 0.4 s.
- Propeller deploys in 8 ticks. Camera: +6% FOV, 0.6 Hz wobble ±0.04 rad, blue grade.
- Audio: engine low-pass 900 Hz, bubble loop, splash on enter/exit (`waterIn`/`waterOut`).
- Salmon bumps (§6) apply a 0.35 s stumble, not a full spin, unless hit while shrunk.

### 4.8 Walls, falls and rescue
- Corridor at station s: see §1D.
- Wall: reflect lateral velocity with restitution 0.32, lose 22% speed, 0.12 s screen shake,
  sparks, drift charge cancels. Heavy karts lose 4% less speed. A glancing scrape (closing
  < 4 m/s) loses 8% and keeps the drift.
- Fall zones (gorge, river edge without wall): drop below ground − 6 m ⇒ rescue.
- **Ranger rescue** (bald-eagle Lakitu equivalent):
  - Trigger also if wrong-way and off-road for 90 ticks, or pinned against a wall at v < 1
    for 150 ticks.
  - Timeline: whistle 8 ticks, lift 36 ticks, carry 72 ticks, drop 30 ticks. Total ≈ 2.43 s.
    Rescue-speed assist (§2A) scales the timeline by 0.75.
  - Place at `lastSafe` facing the tangent, `v = 0`, 90 ticks invulnerability, items and
    coins kept, drift cleared. Reset `projI` to `lastSafeI`.
  - Camera: pull up with the eagle, then settle back to chase over 20 ticks.

### 4.9 Kart-to-kart contacts
- Circles radius 1.05 m × size (shrink 0.55). Impulse exchange weighted by `stats.weight`.
  Heavier karts push lighter ones. Closing bump: both lose 6–14% speed by closing speed;
  the lighter kart takes 60% of the lateral impulse.
- Star or Cascade Bill karts spin others out on contact.
- Full-size kart over a shrunk kart ⇒ squash: victim spin 0.9 s, flat animation 0.5 s.
- Side scrape: sparks, 4% speed loss, no spin. Matches today's readable bump language
  (`packages/sim/contacts.ts`) without copying the road-relative solver.

### 4.10 Slipstream
- Cone: 4.5–13.0 m behind another kart, `|lateral| < 2.2` m, heading within 18°.
- Charge 66 ticks (1.10 s) in the cone ⇒ slipstream ready; hold 12 more ticks ⇒ boost
  1.35 s at +14% vmax. Leaving the cone decays charge at 3/tick.
- Wind-line visuals and a rising whoosh while charging. Breaking the draft dumps the boost
  if it has not fired.

### 4.11 Rocket start
GP countdown is 180 sim ticks (§C10). Display still shows 3, 2, 1, GO. Each seat's `gas` is
sampled every countdown tick.

MK rule, adapted to a gas button:
- Gas held for ≥ 10 ticks during the **"3"** window (`countdownTick` 0–59) ⇒ **burnout**:
  at GO the kart spins 0.75 s, then crawls. Auto-gas seats cannot burnout (gas is ignored
  until GO).
- Gas first pressed after **"2"** appears (`countdownTick ≥ 60`) and still held at GO ⇒ rocket.
  - Perfect: first press within 10 ticks after "2" (`countdownTick` 60–69) ⇒ 1.15 s boost
    at +30% vmax.
  - Good: first press later, still before GO, held at GO ⇒ 0.70 s boost at +22%.
- Gas not held at GO ⇒ normal launch, no penalty.

Visual: exhaust pops, kart squats, FOV kick. CPU rocket chance: Picnic 0%, Rally 35%,
Grand Prix 70%, Dash 90% (keyed hash).

Legacy heats keep the 3 s wall clock and never sample rocket gas.

### 4.12 Boost stacking and pads
Boost sources: mini-turbo, trick, mushroom, slipstream, rocket, pad, star, bullet.
Rule: a new boost **refreshes** duration to `max(remaining, new)` and vmax mul to
`max(current, new)`. Durations never add. Star overrides vmax mul while active. Brake
cancels mushroom/pad/slipstream/trick/mini-turbo; star and bullet ignore brake.

Boost pads on track: 0.90 s at +26% vmax, ignore offroad for the duration.

### 4.13 Spin-out, shock, squash
- Shell / peel / jay blast: 1.05 s spin on Grand Prix/Dash, 0.90 s Rally, **0.70 s Picnic**
  (§2C), speed × 0.22, lose 3 acorns, 1.40 s grace.
- Lightning: **not** a full spin. 0.28 s stumble, drop held item, shrink (§5.4).
- Shock from a near-miss explosion: 0.40 s wobble, 15% speed loss.
- Grace: cannot be spun again; star/shock still apply.

---

## 5. Items (`packages/gp/items.ts`)

### 5.1 Boxes, roulette, slots
- Item box rows at authored stations, 4 boxes across a 16–22 m road (MK double-row on wide
  straights). Boxes respawn 150 ticks (2.50 s) after pickup.
- Pickup only if `item == null` and roulette is idle. One slot. Triples use `itemCount` 3.
- Item is decided on pickup (keyed hash of seed, seat, box id, lap, place) from the
  position table, then revealed after roulette.
- Roulette: 84 ticks (1.40 s). A fresh item press after 36 ticks (0.60 s) stops it early.
  Icons cycle every 4 ticks. Tick SFX rises in pitch. Result sting + phone haptic pulse.
- Fake box uses the same pickup volume and a darker "?" so kids can learn the tell.
- Falls authors **28** boxes (7 rows × 4). Compact snapshot cap stays 32.

### 5.2 Distribution (4-seat tables)
Place is rank at pickup. Each cell is a weight; rows sum to 100. Picnic uses the same
tables with Lightning, Cascade Bill **and Cherry Pie** weights halved and Acorn/Peel raised
(less cruel). Pie splat duration is also halved on Picnic (0.35 s). Picnic Fake Crate
weight is 0; Jay speed × 0.85; lightning 5.0 s and once per lap (§2C).

v3 omitted Fake Crate from the weight table even though §5.3 listed it. v4 puts Fake on
the table, mostly in 1st, matching MK. Other v3 weights shrink only as far as needed to
fit Fake plus five original items. Comeback items (Jay, Star, Bolt, Bill) stay last-place
heavy. 1st still never sees Bill.

**Grand Prix / Rally / Dash, 4 players**

| Item | 1st | 2nd | 3rd | 4th |
|---|---|---|---|---|
| Acorn (coin) | 22 | 8 | 2 | 0 |
| Peel | 18 | 10 | 6 | 2 |
| Bouncer Shell | 14 | 12 | 6 | 2 |
| Triple Peels | 10 | 6 | 3 | 1 |
| Triple Bouncers | 6 | 8 | 4 | 2 |
| Seeker Shell | 4 | 12 | 10 | 6 |
| Triple Seekers | 0 | 4 | 8 | 6 |
| Turbo Mushroom | 4 | 8 | 8 | 6 |
| Triple Mushrooms | 0 | 2 | 6 | 8 |
| Bubble Shield | 2 | 3 | 4 | 4 |
| Super Horn | 0 | 2 | 3 | 3 |
| Steller's Jay (blue) | 0 | 2 | 6 | 8 |
| Superstar | 0 | 0 | 3 | 8 |
| Thunderbolt | 0 | 0 | 2 | 6 |
| Cascade Bill | 0 | 0 | 2 | 10 |
| Fake Crate | 8 | 4 | 2 | 0 |
| Salmon Leap | 4 | 6 | 8 | 8 |
| Cherry Pie | 6 | 8 | 6 | 4 |
| Bigfoot Stomp | 0 | 3 | 5 | 6 |
| Mist Cloak | 2 | 2 | 4 | 6 |
| Log Roll | 0 | 0 | 2 | 4 |

2-player: treat leader as 1st, trailer as 3rd. 3-player: 1st / 2nd / 4th rows.
First item box of the race (lap 1, first row): 1st–2nd cannot roll Jay, Thunderbolt,
Star, Bill, or Bigfoot Stomp (opening-lap mercy, extended to the new shockwave).

### 5.3 Item list (showcase)
Mario Kart analogues keep the round-1 numbers. Originals are family- and PNW-themed, with
a tell a kid can see and a way out.

| Item | Mario Kart analogue | Behaviour |
|---|---|---|
| Bouncer Shell | green shell | Forward 46 m/s (≈2.0× vmax). Brake+item fires backward at 40 m/s. Hold trails. Reflects off walls up to 6 times, 7.5 s life, spins out any kart including owner after the first bounce. |
| Seeker Shell | red shell | Follows the racing line toward the next kart ahead at 42 m/s, homes when within 48 m and 28° of heading, blocked by trailing items and Super Horn. No target: flies straight 3 s then dies. |
| Triple Seekers | triple red | Three orbiting shells, fire one per press, orbiting shells block one hit each. |
| Triple Bouncers | triple green | Same orbit/block rules. |
| Steller's Jay | blue shell | Jay flies the track at 38 m/s toward 1st, then dives. Blast radius 4.2 m: 1st spins, karts within radius stumble. Super Horn within 6 m of the dive destroys it. Dodge window: mushroom/star through the dive. |
| Thunderbolt | lightning | Every opponent shrinks 450 ticks (7.5 s), drops held item, 0.28 s stumble. User immune. Duration is equal for every victim. |
| Superstar | star | 450 ticks (7.5 s) invincibility, +18% vmax, offroad ignored, contact spins others, star music overrides course music, rainbow trail. |
| Peel | banana | Tap: drop 1.6 m behind. Hold: trail. Brake+item: drop. Hop can clear. Lasts until hit or 20 s. |
| Triple Peels | triple banana | Orbit, drop one per press, each orbiting peel blocks one hit. |
| Turbo Mushroom (×1, ×3) | mushroom | 1.00 s boost at +26% vmax, ignores offroad. Triple fires one per press. |
| Bubble Shield | original (blooper/shield hybrid) | Soap bubble absorbs one hit, pops after 600 ticks (10 s). Does not stop Thunderbolt or a squash. |
| Super Horn | super horn | 0.25 s honk, destroys projectiles and peels within 6.5 m, stumbles karts within 3.2 m. The Jay counterplay. Also pops a nearby Cherry Pie and a Log Roll. |
| Cascade Bill | bullet bill | 210 ticks (3.5 s) autopilot along the racing line at 1.45× vmax, invincible, knocks karts aside. Player steer nudges ±2.5 m. Ends with a 0.4 s settle. |
| Fake Crate | fake item box | Drop behind (or trail). Looks like a real box at 8 m. Spin-out on touch. Owner immune for 30 ticks. |
| Golden Acorn | coins | Track pickups, max 10, +0.35% vmax and +2.5% accel each; lose 3 on spin-out. Acorn item grants 2 coins immediately. |
| Salmon Leap | original | 1.15 s autopilot hop-swim along the racing line at 1.22× vmax. Auto-hops once at fire, clearing peels and low logs. Steer nudges ±1.6 m. Lands with a splash. Not invincible: a shell still hits. Underwater the leap is a 1.15 s dolphin kick at the same mul. |
| Cherry Pie | original | Lob 28 m/s toward the next kart ahead (or straight if none). Hit: 0.70 s cherry splat on that pane (Picnic 0.35 s), 18% speed loss, no spin, no coin dump. Miss: pie slides 1.2 s as a peel-like trap. Bubble pops it. Horn pops it. Hop does **not** clear a sliding pie (it is wide); steer around. |
| Bigfoot Stomp | original | User hops in place (view) and a 7.5 m ring expands at 14 m/s. Kart on the ground inside the ring: 0.55 s stumble, 20% speed loss. **Hop the ring** to clear it (same verb as peel). Star / Bill / Salmon Leap ignore it. Does not shrink. |
| Mist Cloak | original | 240 ticks (4.0 s). Seekers and the Jay lose lock. Kart mesh opacity 0.35, still solid. Shells, peels, logs, stomps still hit on contact. Star is stronger and rarer; cloak is the mid-pack hide. |
| Log Roll | original | Drop a 1.1 m radius log that rolls forward on the racing line at 11 m/s for 4.0 s, then dies. Hop clears. Hitting it is a 0.45 s stumble + 20% speed loss (same as the Timber Run hazard logs, so kids learn one log rule). |

Acorn lines: 5–8 coins on racing lines, 1 coin respawns 180 ticks after pickup. Falls
authors **56** coins. Compact snapshot cap stays 64.

**Cuts.** Rain Cloud was considered and rejected as an item: lap-2 rain is already the
weather show, and a personal rain-slow stacks too close to Thunderbolt. Log flume stays a
course hazard / shortcut, not a second log item. Eagles snatching items is a Rally+ gorge
hazard (§6), not a roulette result.

Projectile motion uses world pose and `project()` for ground height. Seekers steer toward
the next kart ahead by unwrapped progress (`k.s`), which the bridge provides. Cloaked
karts are skipped by seeker target pick; the shell continues toward the next uncloaked
kart, or flies straight.

Timers that do not fit an existing `GpKart` field use the additive optional fields
`cloakTicks`, `pieTicks`, `leapTicks` (§C4). Hash feed appends them after `nextProjId`.

### 5.4 Shrink (Thunderbolt)
- Scale 0.55, vmax × 0.70, accel × 0.75, handling × 0.88, hop × 0.80.
- Picnic duration 300 ticks (5.0 s). Rally+ 450 ticks. At most one lightning per lap.
- Can still drift, hop, use items. Full-size contact = squash.
- Last 45 ticks: flash to warn recovery. Camera stays readable (do not shrink the FOV).

### 5.5 Trailing and defence
Hold item: peel/shell/triple orbits or sits 1.5 m behind. A Seeker that hits a trailing
item destroys both and does not spin the kart. This is the signature "hold a green behind
you" skill. HUD shows a small shield pip while trailing. A trailing Bubble does not exist;
Bubble is instant. Mist Cloak cannot be trailed.

### 5.6 Projectile readability
Shells cast a blob shadow, leave a short trail, and whistle by pitch. Incoming Jay: TV
banner "Steller's Jay!" plus a sky shadow 1.2 s before the dive. Incoming Seeker: rear
warning chevron if `look` or if the shell is within 18 m behind. Cherry Pie: a spinning
magenta disc with a cream lattice, readable at 20 m. Log Roll: same log mesh as the
Timber Run hazard, plus a small item-ribbon so kids know a racer threw it. Bigfoot Stomp:
the ring is a gold ground circle, 0.4 s telegraph squash on the user before it expands.
View reads projectile state plus `GpEvent`; it does not guess a dive from mesh animation.

### 5.7 Original-item counterplay, kids, audio, AI
| Item | Counterplay | Kid read | Visual | Audio | AI |
|---|---|---|---|---|---|
| Salmon Leap | Shell or bump during the leap; leap is short | Silver fish under the kart, splash | Instanced salmon mesh, 0.4 s | River whoosh + splash | Fire on a straight or to hop a peel cluster; Picnic 30% of the time holds it unused |
| Cherry Pie | Steer around; Bubble; Horn; splat ends on its own | Purple pie on the lens, kart still drives | Lattice pie + 8 crumb sprites | Wet splat, then a short slide whistle | Fire when a kart is 12–28 m ahead; never fire backward |
| Bigfoot Stomp | Hop the gold ring | Giant footprint flash, then a ring | 12-gon ring, 1 draw | Deep boom + bird flush | Fire when ≥2 karts are within 8 m; Expert waits for a pack |
| Mist Cloak | Drive into them; they still bump | Kart goes foggy, outline stays | Opacity + mist puff | Soft hush | Use when a Jay banner is up or when leading into a seeker-heavy pack |
| Log Roll | Hop or go wide | Rolling log with a ribbon | Shared log mesh | Wood rumble | Drop when a kart is within 15 m behind, same as Peel |

---

## 6. NPC hazards and living world (showcase)
Pure functions of tick (like `hazardFrame` in `packages/sim/skill.ts:50-82`), so visuals and
simulation agree on every frame and phones can render them from `tick` alone.

The frozen signature `hazardPose(track, tick, hazardsOn)` stays. It is defined as lap-1
behaviour so the planned equality test at tick 0 / 60 / 2400 still has one meaning. Race
and view call the additive function
`hazardPoseLap(track, tick, hazardsOn, leaderLap)` (§C6). Phones take `leaderLap` as the
max `lap` among `GpView.karts`. Hazards remain absent from the compact snapshot.

Hazards off: lobby switch, same as today (`settings.hazards`). Picnic defaults hazards on
but every telegraph below is 1.5× longer. Dash uses the table as written. A hazard never
fires without a tell a kid can see from the chase cam.

### 6.1 Timing, tell, hit, difficulty

| Hazard | Where | Period / trigger | Telegraph | Hit | Picnic | Rally+ |
|---|---|---|---|---|---|---|
| Valley steam train | Railroad Ave crossing s=78 | Every 40.0 s (2400 ticks). Lap 1: 3 cars. Lap 2: 4 cars. Lap 3: 5 cars + caboose | Bell + flashing lamps + gates 4.0 s early (Picnic 6.0 s). Ground chevrons | Solid wall while passing. Hit = spin-out | Gates 6 s; train 3 cars all laps | Lap-scaled length |
| Crossing ranger | s=74, left shoulder | Present whenever the train tell is live | Ranger waves a stop disc | Soft: 12% speed loss if you brush the ranger (not a spin) | Same | Same |
| Rolling logs | Timber Run slope s=300 | Every 11.0 s. 2 logs lap 1–2, 3 logs lap 3 | Truck horn 1.2 s; logs visible on the bank 0.8 s before they roll | 1.1 m radius, 9 m/s downhill, 0.45 s stumble + 20% speed | 1 log, 7 m/s | Table |
| Elk herd | Falls Switchback meadow s=548 | Crosses every 18.0 s, 4.5 s on the road | 3.5 s rustle + elk bugle; dust on the shoulder | Solid, slow. Hit = 0.70 s stumble, not a spin | 2 elk, rustle 5.0 s | 3 elk lap 1, 4 elk lap 3 |
| Bald eagle (visual) | Gorge and river | Always circling | None needed | None | Visual | Visual |
| Bald eagle snatch | Glider Leap, only while `mode==='glide'` and holding an item | Earliest 8.0 s after launch, then every 14.0 s | Eagle cry + shadow 1.4 s before the stoop | Held item drops (not a spin). Dive misses if you climb or dive hard (±pitch ≥ 0.6) | **Off** (eagles only circle) | On |
| Waterfall curtain | Plunge entry s=792 | Always | Mist wall visible 30 m out | 10% speed loss, camera soak 0.8 s | Same | Same |
| Salmon | Plunge Pool s=820–900 | Sine leaps, 6 fish | Fish flash silver 0.4 s before they cross the line | 0.35 s stumble; full spin only if already shrunk | 4 fish, slower | 6 fish |
| Falling pinecones | Timber canopy s=250–360 | Every 7.0 s, 3 cones | Cone shadows on the road 0.6 s | 0.25 s wobble, 8% speed. Hop avoids | 2 cones | 3 cones |
| Mist curtain | Timber Run s=268 and Switchback s=590 | Lap 2–3 only, 2.5 s pulses | Fog thickens 1.0 s first | No hit; visibility only. Coins stay bright | Lap 3 only | Lap 2–3 |
| Bigfoot | Mill Pond rise s=968, right bank | **Lap 3 only** steps onto the road for 2.4 s, every 16.0 s of lap 3 | Laps 1–2: silhouette in the firs + a stick-knock 2.0 s. Lap 3: wave, then step | Solid while on road. Hit = spin-out | Steps 1.6 s, tell 3.0 s | Table |
| Log flume | Shortcut mouth s=1004 | Logs in the flume every 9.0 s | Water roar + log nose 1.0 s | Same as rolling logs | 1 log | 2 logs |
| Ranger drone | Follows the pack at y+8, presentation | Always | Soft rotor | None. Never blocks | On | On |

Train period 40 s is the v3 number. A Grand Prix heat is ~140 s, so the train crosses
about three times. Lap-3 length is extra cars on the same period, not a second train.

`hazardPoseLap` writes into a preallocated array. View and sim call the same function.

### 6.2 Fairness rules
- Every solid hazard has a tell ≥ 1.2 s (Picnic ≥ 1.8 s) except the always-visible curtain.
- No hazard fires on the grid or during the first 8 s after GO.
- Rescue invulnerability also ignores hazards.
- Star, Bill and Salmon Leap pass through elk, logs, salmon and pinecones; they still stop
  for the train (the train is a wall, not a bump).
- Smart Steer never drives a Picnic kart into a telegraphed train; it brakes to a crawl
  if the gates are down and the kart is inside 18 m.
- CPU hazard awareness: shift line laterally away from active hazards in the next 60 m
  (§7).

### 6.3 Living world (presentation, not sim)
These never enter `hazardPose`. They are tick-driven view toys.

- **Spectators:** 24 near fans at the depot, 12 at the overlook, 8 at Mill Pond. Same
  batched body + waving arm as `festival2.ts` `fan()`. Shirt colours cycle the four driver
  colours plus ranger green. Beyond 70 m they become 2-tri impostors.
- **Train passengers:** 6 waving quads in the carriage windows, visible when the train is
  on the crossing. They cheer on lap 3.
- **Family cameos:** four extra fans, one per seat, wearing that seat's colour with a
  taller silhouette. Lobby can rename them with 8-character initials stored locally. No
  photos, no image files.
- **Bald eagles:** 3 circling billboards on the gorge, 1 perched on the depot turret.
  Wing flap is a 2-frame scale, not a skeleton.
- **Ranger drone:** one quadcopter, 4 discs + a box, follows the leader at +8 m, banks
  with yaw. Picnic may hide it ("Calm camera").
- **Salmon in the river plane:** 8 non-colliding fish on sine paths, separate from the 6
  hazard salmon.

---

## 7. CPU drivers (`packages/gp/ai.ts`)
- Racing line: authored lateral offset per track sample, plus generated alternates.
- Pure-pursuit steering toward a look-ahead point (distance = 8 + 0.45 * v metres).
- Speed target from curvature ahead; hop-drift when a bend is long enough to reach the
  difficulty's tier goal.
- Drift: CPU hop timing ±4 ticks noise by difficulty. Family CPUs often cash blue; Expert
  holds for orange/purple on long bends.
- Items: fire Seeker when a target is ahead within 60 m; drop Peel when a kart is within
  15 m behind; Superstar and Mushrooms on straights or offroad shortcuts; Thunderbolt when
  in the back half; hold Peel or Bouncer behind as a shield when leading; Super Horn when
  Jay dive is < 1.0 s away. Originals follow §5.7: Salmon Leap on a straight or peel
  cluster; Cherry Pie at 12–28 m ahead; Bigfoot Stomp when ≥2 karts are within 8 m;
  Mist Cloak on a Jay banner or while leading; Log Roll when a kart is within 15 m behind.
  Picnic uses Salmon Leap and Mist Cloak; it fires Pie and Stomp at half rate.
- Difficulty profiles map from today's Family / Standard / Expert (`easy|normal|hard`):
  reaction noise, line accuracy, drift tier goal, item aggression, rubber band (§3.3).
- Hazard awareness: shift line laterally away from active hazards in the next 60 m.
- Rocket start as §4.11. CPUs trick 40/70/90% of ramps by difficulty.
- `gpBot` returns a full `Input` including `gas: true`, `drift`, `use`, `itemHold`.

---

## 8. The showcase course: "Snoqualmie Falls Grand Prix"

The existing Evergreen Rally stays untouched. The showcase is a new course key `falls`.
Three laps of 1.15 km. Wide roads (16–24 m) with deliberate bottlenecks (9–10 m).
Target lap times, clean Grand Prix, stat-3: Picnic 58 s, Rally 52 s, Grand Prix 47 s,
Dash 41 s. A 3-lap heat ≈ 2:20 at Grand Prix.

Lap length **1150** and checkpoints **s = 0, 280, 560, 860, 1150** stay as frozen in
`GpCourse`. Section ranges below sum to 1150. Checkpoints sit inside named sections:
280 in Timber Run, 560 on the Falls Switchback, 860 in the Plunge Pool, 1150 at the lap
line. Missed checkpoint: lap does not count (MK key-checkpoint rule). Rescue places the
kart after the last valid checkpoint.

Authoring data shape is `GpCourse` in the engine contract. Sample spacing 2.0 m. Compiler
builds a closed spline with y. View builds from `GpTrack.samples`, never from `pose()`.

This bible is the authoring spec for `packages/gp/courses/falls.ts` and the mesh. Widths
are full road metres; pins store half-widths `leftW` / `rightW`. Elevation `y` is
centerline metres. Bank is degrees, positive banks left. Real Snoqualmie Falls drop 268 ft
(82 m); the toy gorge is compressed so a chase cam can read it (§9.3).

Toy geography, compressed from the real valley: start on Railroad Avenue by the 1890
depot and Train Shed; hairpin past downtown and a pie-cafe window; timber forest toward
the old mill; creek and covered bridge; climb to the falls overlook with the lodge on the
cliff and Mount Si behind; glide beside the falls across the gorge; plunge into the river;
surface at Mill Pond; home along the river to Railroad Avenue. The falls are treated as a
landmark, not a gag. A lore card (§11.2) names the Snoqualmie Indian Tribe and the sacred
site. No ceremony is staged on the falls.

### 8.1 Master table

| # | Section | s (m) | Width L/R | y start→end | Feature |
|---|---|---|---|---|---|
| 1 | Railroad Ave start | 0–120 | 11/11 | 0.0→0.2 | Depot, Train Shed, Big Log, train crossing, boxes at 100 |
| 2 | Depot Hairpin | 120–220 | 10/10 | 0.2→0.4 | Right hairpin, pie cafe, grass mushroom cut |
| 3 | Timber Run | 220–400 | 8/8 | 0.4→−1.4 | S-bends, logs, pinecones, checkpoint 280 |
| 4 | Creek Log Ramp | 400–440 | 7/7 | −1.4→1.6 | Teaching trick ramp over the creek |
| 5 | Timber Bridge | 440–500 | 4.5/4.5 | 1.6→2.0 | 9 m covered trestle bottleneck |
| 6 | Falls Switchback | 500–640 | 9/9 | 2.0→24.0 | Climb +22 m, elk, lodge, boxes, checkpoint 560 |
| 7 | Glider Leap | 640–780 | deck 8/8 then air | 24.0→1.2 | Gorge glide, mist updrafts, rings, rainbow on lap 3 |
| 8 | Plunge Pool | 780–920 | 8/8 | 1.2→0.4 | Curtain, underwater riverbed, salmon, sunken truck, checkpoint 860 |
| 9 | Mill Pond Rise | 920–1020 | 7/7 | 0.4→1.2 | Splash exit, Bigfoot lap 3, flume shortcut |
| 10 | Home stretch | 1020–1150 | 10/10 | 1.2→0.0 | Pads, boxes, river overlook, finish arch |

Compile tests: lap length 1150 ± 0.05, closed seam, multi-level pairs, corridor widths
match this bible within 0.5 m, checkpoints lie on samples.

### 8.2 Section bible

#### 8.2.1 Railroad Ave start — s 0–120
- **Road.** `leftW=11`, `rightW=11`, shoulders 1.6 / 1.6. Surface `road`. Walls `rail` /
  `rail`. Bank 0. y = 0.00 at s=0, 0.10 at s=60, 0.20 at s=120. Straight, heading −Z.
- **Set pieces.** Left: 1890 Queen Anne depot (recipe §9.4) with turret and two eyebrow
  dormers. Right: Train Shed, a long open timber hall with two museum cars peeking out.
  s=36 right: Centennial Log pavilion, one 6.4 m Douglas-fir log on two cradles (reuse
  `lumber()` scale). Finish arch at s=0/1150, cedar posts, cream banner "FALLS GP".
- **Hazards.** Train crossing at s=78. Ranger at s=74 when the tell is live. Gates at
  s=70 and s=86.
- **Items / coins / pads.** Box row id 0 at s=100, lanes −6, −2, 2, 6. Coin line s=40–64,
  6 coins, lateral 0. No pad (rocket start is the boost).
- **Camera.** Flyover shot 1: depot three-quarter, train shed behind. Chase: wide, FOV
  base. Director: low trackside as the train passes.
- **Lines.** Racing line centre. Slipstream lane ±2 m. No shortcut.
- **Lap changes.** Lap 1 morning cloud. Lap 2 wet sheen on the asphalt (visual). Lap 3
  sunset, depot windows warm `#ffcc80`, longer train.

#### 8.2.2 Depot Hairpin — s 120–220
- **Road.** Width 20 m (`10/10`), shoulders 2.0 inside / 1.2 outside. Bank −8° (right
  hairpin). y stays 0.2→0.4. Surface `road`. Inner wall `none` with shoulder `grass`
  (the cut). Outer wall `rail`.
- **Set pieces.** Outside: false-front downtown, 4 batched boxes, cream and cedar. A pie
  cafe window at s=168 right: warm pane, one pie disc, two coffee cups. Twin Peaks egg,
  family-safe. Inside: grass island with 3 maples.
- **Shortcut A (risk/reward, item-gated).** Inner grass from s=148 to s=196, width 5.5 m,
  surface `grass`. Without mushroom/star/Bill/Salmon Leap the grass cap (52% vmax) loses
  ~0.6 s. With mushroom it gains ~0.4 s. Checkpoint 280 is **after** the hairpin, so the
  cut cannot skip a mark. Picnic Smart Steer does not take the cut.
- **Items / coins.** No boxes. 4 coins on the outer racing line s=150–190, lateral +6.
- **Camera.** Chase yaw lag shows the depot receding. Director: high over the island.
- **Drift.** Long right. Purple ultra if held from s=140. Dash brake-drift lives here.
- **Lap changes.** Lap 2 rain streaks; cafe lights on. Lap 3 sunset rim on the false fronts.

#### 8.2.3 Timber Run — s 220–400
- **Road.** Width 16 m (`8/8`), shoulders 1.4 dirt. Two S-bends: left s=240–290, right
  s=310–360. Bank +7° then −7°. y = 0.4 at 220, −0.6 at 310, −1.4 at 400. Surface `road`.
  Walls `cliff` left / `cliff` right (cut banks).
- **Set pieces.** Douglas firs from `fir()` both sides, fern cards, moss discs. Logging
  truck parked on the left bank at s=300, the log source. Canopy closes: fog near 22.
- **Hazards.** Rolling logs at s=300. Pinecones s=250–360. Mist curtain s=268 on lap 2–3.
- **Alternate lines.** High line (outside) avoids logs but is longer. Low line (inside)
  is shorter and takes the log lane; hop the logs. Both pass checkpoint 280.
- **Items / coins / ramps.** Box row id 1 at s=248, lanes −5, −1.6, 1.6, 5. Coin chain
  s=300–340, 7 coins, weaving ±2 m through the S. No boost pad.
- **Camera.** Slight pull-in, fog closer. Director: low through the S as a log rolls.
- **Drift.** Blue-orange chain. Hop the logs; do not purple unless the road is clear.
- **Checkpoint.** Split at s=280, centre.
- **Lap changes.** Lap 2 mist pulses. Lap 3 a third log; sunset shafts through the firs.

#### 8.2.4 Creek Log Ramp — s 400–440
- **Road.** Width 14 m (`7/7`). y = −1.4 at 400, ramp lip −0.2 at 418, landing 1.6 at
  440. Surface `road`, zone `ramp` s=408–422, `vy` 7.4. Walls `rail`. Creek plane at
  y=−2.4 under the gap; missing the landing is a fall zone drop 6.
- **Set pieces.** Creek rocks from `outcrop()`. Two fallen firs as rails. Spray sprites
  at the plunge of the creek, 8 of the 80 mist budget.
- **Trick.** Teaching ramp. Drift press within 14 ticks: hop-twist / barrel / flip.
- **Coins.** 3 coins in the air over the creek, y ≈ 1.8, lateral 0. Collecting them
  wants a clean trick jump.
- **Camera.** Chase lifts 0.4 m on the lip. Director: side-on silhouette against the creek.
- **Lap changes.** Lap 2 creek runs higher (visual plane +0.15 m, no sim change). Lap 3
  sunset glint on the water.

#### 8.2.5 Timber Bridge — s 440–500
- **Road.** Bottleneck width **9 m** (`4.5/4.5`), shoulders 0.4. y = 1.6→2.0. Surface
  `road`. Walls `rail` / `rail`. Covered trestle: plank rhythm from evergreen `trestle()`,
  roof of 8 cedar slabs. Level **1** on the deck. Creek remains level 0 below.
- **Set pieces.** Covered bridge mouth signs. Lantern boxes, unlit lap 1, lit lap 2–3.
- **Bottleneck.** No drift needed. Bump city. Wide karts (Bruno) feel the rails.
- **Items / coins.** No boxes (too narrow). 4 coins centre line s=455–485.
- **Camera.** FOV −2° in the cover, then release. Director: from the creek looking up
  through the trestle.
- **Lap changes.** Lap 2 rain drum on the roof (audio). Lap 3 sunset through the slats.

#### 8.2.6 Falls Switchback — s 500–640
- **Road.** Width 18 m (`9/9`), shoulders 1.8. Climb y = 2.0 at 500, 10.0 at 560, 18.0
  at 610, **24.0 at 640** (the +22 m climb from y=2). Bank +10° / −10° on the two
  stacked turns. Surface `road`. Left wall `cliff`, right wall `rail` then `fall` on the
  overlook lip s=620–640 (drop 6 → rescue).
- **Set pieces.** First full view of the falls at s=560 (34 m toy drop, §9.3). Lodge on
  the cliff right, recipe §9.4. Hydro plant 2 at the base, a small cream blockhouse and
  two pipes. Mount Si double-haystack on the sky cylinder. Elk meadow left s=540–575.
- **Hazards.** Elk herd s=548. Mist curtain s=590 lap 2–3.
- **Shortcut B (risk).** Overlook ledge s=612–636, right, width 3.2 m, wall `fall`.
  Saves ~0.35 s, can fall. No item gate. Smart Steer refuses it. Rescue is the cost.
- **Items / coins / pads.** Box row id 2 at s=528, lanes −6, −2, 2, 6. Coin line s=575–610
  6 coins on the inside of the second bend. Boost pad s=632, lateral 0, halfW 2.2,
  halfL 2.4, to feed the leap.
- **Camera.** Chase look-ahead 8.5 m so the falls read. Flyover shot 2: lodge + falls.
  Director: from the lower overlook.
- **Drift.** Banked orange drifts. Purple possible on the second bend if elk are clear.
- **Checkpoint.** Split at s=560.
- **Lap changes.** Lap 2 rain on the climb, lodge windows lit. Lap 3 sunset on the lodge
  roof, rainbow **not yet** (rainbow belongs to the gorge, lap 3).

#### 8.2.7 Glider Leap — s 640–780
- **Launch deck.** s=640–668, width 16 m (`8/8`), y=24.0, zone `glide` + `ramp`,
  `GpGlideLaunch.vy` 9.2. Walls `fall` both sides after s=652. Level **1**.
- **Air.** s=668–760 no road. Gorge floor y=−8, river. Mode `glide`, `hintLevel=1`.
  Missed landing ⇒ rescue.
- **Landing.** s=760–780, width 16 m, y=2.4→1.2, level 0. Soft land 92% speed.
- **Updrafts (mist columns).** Three `GpUpdraft`:
  - s=690, lateral −3.0, radius 4.5, lift 3.5
  - s=718, lateral +2.5, radius 5.0, lift 3.5
  - s=742, lateral 0.0, radius 4.0, lift 3.5
  Lift 3.5 m/s² is the §4.6 number.
- **Boost rings.** Four `GpBoostRing`, radius 1.4, +20% glide speed for 0.8 s:
  - s=684, lateral 0, y=22.5
  - s=710, lateral −2.2, y=20.0
  - s=736, lateral +2.0, y=17.2
  - s=758, lateral 0, y=14.0 (this one sits just before landing; dive to take it)
- **Rainbow.** View plane in the mist, **lap 3 only**, plus a faint lap-1 afternoon arc
  at 0.25 opacity so the first glide still feels magic. Not a collider.
- **Alternate lines.** Climb the updrafts for rings 2–3 and a safer landing. Dive ring 4
  for speed into the plunge. Neutral cruise takes rings 1 and 4.
- **Hazards.** Eagle snatch on Rally+ if holding an item. Visual eagles always.
- **Items / coins.** No boxes in the air. 5 coins along the ring line.
- **Camera.** Glide cam §9.3: height +2.2 m, distance +1.8 m. Flyover shot 3: along the
  gorge, falls on the left. Director: falls-on-left profile of a gliding kart.
- **Lap changes.** Lap 2 mist thicker (same 80 sprites, larger scale). Lap 3 rainbow
  full, sunset through the spray.

#### 8.2.8 Plunge Pool — s 780–920
- **Entry.** s=780–800, y=1.2→−0.4, width 16 m. Curtain at s=792. Zone `water` from
  s=800. Dive lip at s=800.
- **Riverbed.** s=800–900, y=−3.6, width 16 m (`8/8`), surface `water`, level **−1**.
  `GpWaterVolume` s0=800, s1=904, yMin=−5.2, yMax=0.2. Walls `cliff`.
- **Exit climb.** s=900–920, y=−3.6→0.4, still wet until 904.
- **Set pieces.** Riverbed pebbles, 12 fern clumps, **sunken logging truck** on the left
  at s=848 (cab + bunk, 14 boxes, moss `#3d6b3a`). Light shafts: 4 additive planes.
  Salmon. Bubble columns at s=830 and s=880.
- **Shortcut C (risk).** Right-hand sunken culvert s=836–868, width 4.0 m, extra salmon.
  Saves ~0.3 s. Checkpoint 860 is on the **main** bed; the culvert rejoins at 872, so a
  kart that takes the culvert must still cross 860 on the main ribbon. Author the
  culvert as a lateral bulge of the same samples (wider `rightW`), not a second spline.
- **Hazards.** Curtain. Salmon. Underwater drift still works (§4.7).
- **Items / coins.** Box row id 3 at s=868, lanes −5, −1.6, 1.6, 5 (underwater boxes,
  same pickup rules). Coin line s=820–850, 6 coins, slight sine.
- **Camera.** Water wobble §9.3. Underwater post §9.5. Flyover shot 4: from below the
  river plane looking up at the falls. Director: riverbed truck as a kart swims past.
- **Checkpoint.** Split at s=860.
- **Lap changes.** Lap 2 shafts weaker (rain). Lap 3 sunset shafts, warmer caustic.

#### 8.2.9 Mill Pond Rise — s 920–1020
- **Road.** Width 14 m (`7/7`). Splash exit ramp s=920–938, zone `ramp`, `vy` 6.8, y
  0.4→1.8. Then y=1.8→1.2 at 1020. Surface `road`, shoulders `grass`. Walls `rail`.
  Mill Pond Bridge is the road; pond water to the right at y=0.2, level 0 vs deck.
- **Set pieces.** Mill Pond crescent, Mount Si reflection as a darkened sky tint on the
  pond plane (no planar reflection: a painted gradient). Old mill silhouette, 6 boxes,
  no ruin-gore. Bigfoot spawn on the right bank s=968.
- **Hazards.** Bigfoot lap 3. Log flume mouth s=1004 if the shortcut is open.
- **Shortcut D (item-gated).** Log flume s=948–1010, left, width 4.4 m, surface `water`,
  walls `rail`. Needs mushroom/star/Bill/Salmon Leap to beat the main rise; otherwise
  the water mul loses time. Logs in the flume (§6). Rejoins before s=1020. Does not skip
  checkpoint 860 (already passed) or the lap line.
- **Items / coins.** Box row id 4 at s=990, lanes −4.5, −1.5, 1.5, 4.5. 4 coins on the
  rise s=940–960.
- **Camera.** Trick cam on the splash exit. Director: pond + Mount Si.
- **Trick.** Exit ramp is the second trick spot.
- **Lap changes.** Lap 2 pond chop. Lap 3 Bigfoot; sunset on the pond.

#### 8.2.10 Home stretch — s 1020–1150
- **Road.** Width 20 m (`10/10`), shoulders 1.6. y=1.2→0.0. Surface `road`. Walls `rail`.
  Gentle left s=1080–1120, bank +4°.
- **Set pieces.** River overlook right, falls visible far left through mist. Crowd 8.
  Finish arch. Depot returns on the left.
- **Items / coins / pads.** Box row id 5 at s=1048 and id 6 at s=1104, 4 lanes each.
  Boost pads s=1036 and s=1072, lateral ±3.5 (two pads, choose a lane). Coin line
  s=1110–1136, 5 coins to the line.
- **Camera.** Pads + slipstream. Finish shot. Director: arch + falls in one frame.
- **Lap changes.** Lap 2 rain. Lap 3 final-lap music, crowd swell, sunset, longer train
  if the 40 s clock lands here.

Box rows: 7 × 4 = 28. Coins: 6+4+7+3+4+6+5+6+4+5 = 50, plus 6 spare on the flume
shortcut = 56. Both under the compact caps.

### 8.3 Lap-to-lap show (deterministic)
Weather and landmark swaps read `gp.leaderLap`. They do **not** change §4 grip, vmax or
item tables. Rain is a look and a sound. Kids who learned lap 1 can still drive lap 3.

| Beat | Lap 1 | Lap 2 | Lap 3 |
|---|---|---|---|
| Sky / light | Late morning, broken cloud | Heavier cloud, rain streaks | Sunset, warm key, long shadows as vertex tint |
| Falls | Full mist, faint rainbow 0.25 | Thicker mist, no rainbow | Full rainbow, peach spray |
| Train | 3 cars | 4 cars | 5 cars + caboose |
| Bigfoot | Silhouette + knock | Silhouette + knock | Steps onto Mill Pond rise |
| Elk | 3 | 3 | 4 |
| Logs | 2 | 2 | 3 |
| Music | Course theme | Theme + rain bed | Final-lap lift (§10) |
| Crowd | Wave on overtakes | Umbrella discs | Louder, caboose cheer |

### 8.4 Intro shots (`introShots`, 7.5 s)
1. Depot three-quarter, s≈20.
2. Hairpin cafe and island, s≈170.
3. Timber S with a log, s≈310.
4. Bridge mouth, s≈450.
5. Switchback, lodge and falls, s≈600.
6. Gorge profile, kart-height, s≈720.
7. Plunge riverbed looking up, s≈850.
8. Mill Pond + Mount Si, s≈970.
9. Finish arch, s≈1140.

### 8.5 Authoring notes
Pins: at least one pin every 20 m, extra pins at width changes, bank peaks, and zone
edges. `level` 1 on the bridge and the launch deck; `level` −1 on the riverbed; else 0.
Glide air has no samples of its own; landing samples resume at s=760. Multi-level test
in §1D still applies at the leap, the bridge, and the pond.

Evergreen Rally (`snoqualmie`) is never rewritten. Its 12 m stacked-box waterfall stays
on that course only.

---

## 9. Visuals

All art is procedural low-poly in the existing style: `packages/view/geometry.ts` `box` +
`batch`, Lambert, vertex colours, canvas textures, no image files, no model files, no
shadow maps. Evergreen Rally already builds firs, a stacked-box waterfall, a trestle, a
cabin and instanced dust (`packages/view/evergreen.ts`). Falls reuses those recipes and
pushes scale, water, weather and crowd. Readability first: racing-line coins, curb colour
on the inside of every drift corner, glide rings visible 80 m out, train gates readable
4 s early.

`packages/view/gp/course.ts` builds from `GpTrack.samples`, never from `pose()`.

### 9.1 Budgets and LOD (stay inside §1F)
§1F still rules: 120 / 280 draw calls, 90k / 180k triangles, blob shadows, fog far 160
on the gorge, ≤ 80 mist sprites, one river plane, one waterfall sheet, no planar
reflection.

How the denser bible stays inside that:

| Layer | Technique | Cap |
|---|---|---|
| Road ribbon | One batched mesh per 80 m chunk, 8 chunks | 8 draws |
| Firs | `InstancedMesh` of `fir()` near, `distantFir` after 70 m | 2 draws near + 1 impostor |
| Crowd | `festival2` batched fan, instanced; impostor after 70 m | 2 draws |
| Landmarks | `batch()` each building to 1 mesh | depot, shed, lodge, mill, truck, hydro, cafe |
| Waterfall | 1 sheet + 1 foam plane | 2 draws |
| Mist / rain / bubbles | `InstancedMesh` | 80 mist + 48 rain + 64 bubbles |
| Coins / boxes | Instanced | 2 draws |
| Karts | Existing `buildKart` + optional glider/prop | 4 karts |

If a 4-way split frame exceeds 16.7 ms p95, drop in this order: rain count 48→16, mist
80→40, crowd impostors from 50 m, waterfall foam off, caustics off. Never drop rings,
gates, coins, or karts.

Phone `handset=true`: mist 32, rain 12, bubbles 24, crowd impostors only, waterfall sheet
without foam.

### 9.2 Sky, lighting, palettes
Sky is a canvas cylinder in the `coast-sky.ts` language, forest palette as the start,
plus a **Mount Si** double-haystack silhouette (two cones, snow only on the higher peak)
and a far fir band. Sun disc position moves with lap: lap 1 high right, lap 2 hidden,
lap 3 low left.

| Token | Lap 1 | Lap 2 | Lap 3 |
|---|---|---|---|
| Sky zenith | `#3d7ea6` | `#4a5d6a` | `#3a2a62` |
| Horizon | `#d7efe4` | `#9aafb4` | `#ffb070` |
| Fog | `#c5ddd4` near 28 far 160 | `#8aa0a4` near 18 far 120 | `#c98a78` near 26 far 150 |
| Key light | `#fff3d8` | `#d5dde0` | `#ffc090` |
| Ground hemi | `#8fbc7a` | `#6d8a70` | `#c4845a` |
| Road | `#5c6168` | `#4a5058` wet sheen | `#6a5348` warm |
| Fir near | `#134340` `#19874c` | same, 8% darker | same, warm rim |
| Water | `#3a8fa3` | `#2f6f80` | `#c46a58` reflect tint |
| Lodge | `#efe2c8` walls, `#6b3a2a` roof | windows `#ffd27a` | peach walls |

Lighting is hemisphere + one directional, matching Garage (`apps/host/garage.ts`). No
shadow maps. Lap-3 "long shadows" are a darker vertex-colour skirt on the sun side of
batched landmarks, baked at build, swapped by a second colour buffer. Rain is 48
instanced streaks, camera-facing, length 0.7 m, opacity 0.35.

Underwater fog swap is §9.5, not a fourth sky.

### 9.3 Waterfall, river, gorge
Real falls: 268 ft. Toy falls: **34 m** of visible drop from the overlook lip y=24 to
the plunge pool y=−3.6, plus a 12 m mist column above the lip. Chase cam at the
switchback looks slightly up; the lodge sits on the lip; fog eats the base. Lore cards
quote 268 ft. Do not try to model 82 m of mesh; the budget and the chase cam cannot
read it.

**Waterfall sheet.** One plane, 18 m wide, 34 m tall, slight S-curve (8×16 segments).
Canvas texture 256×512, painted once: vertical streaks `#e8ffff`, `#8ceefe`, `#68c8f7`,
foam blobs at the bottom. Scroll UV at 0.55 / s. Vertex colours: white at the lip,
cyan mid, foam green-white at the pool. Second plane: foam skirt, 18×6 m, additive,
opacity 0.55, UV scroll sideways.

**Mist.** 80 sprites from the existing dust puff material, tint `#e7fbff`, life
reconstructed from tick (same trick as `dustTrails`), so split-screen and replay agree.

**Rainbow.** One additive arc, 7 thin torus segments, lap-3 opacity 0.55, lap-1 0.25,
lap-2 0. Hidden underwater.

**River.** One translucent plane `#3a8fa3` opacity 0.62, UV scroll 0.12 / s. From
underwater the same plane is the ceiling, opacity 0.40, plus the caustic (§9.5).

**Gorge walls.** Icosahedron rock from evergreen `outcrop()`, moss caps `#77a43d`,
instanced. Depth sold by fog, not by extra geometry past 160 m.

**Hydro plant.** Cream blockhouse 6×4×5 m, two pipe cylinders, a dark door. Sits at the
base left of the falls, visible from the plunge exit, not from the start.

### 9.4 Landmark recipes
Counts are mesh primitives before `batch()`. After batch, each landmark is 1–2 draws.

**1890 depot.** Body box 10×4.2×7, cedar `#83452e`. Roof two plates, pine `#164d41`.
Turret: cylinder r=1.1 h=3.2 + cone. Two eyebrow dormers: half-cylinders. Porch: 6
posts. Windows: 8 cream panes. ~40 primitives. Turret eagle perch: 3 boxes.

**Train Shed.** Open hall 22×5×8, 10 posts, roof plate, two museum cars (each 8 boxes +
4 wheel discs). ~70 primitives.

**Train (hazard).** Engine: boiler cylinder, cab box, cowcatcher plate, 4 wheels.
Cars: 3 / 4 / 5 by lap, plus a caboose on lap 3, each 6 boxes. Shared materials. One group, moved by `hazardPoseLap`.

**Big Log pavilion.** 4 posts, roof plate, one `lumber()` log scaled 1.0.

**Pie cafe.** False front 6×4×0.4, window 1.6×1.2 cream, pie disc, two cup cylinders.
Keep it a window, not a branded diner.

**Downtown false fronts.** 4 boxes, alternating cream `#ffdb8c` and cedar.

**Covered Timber Bridge.** Reuse evergreen trestle rhythm, plus 8 roof slabs, 4 lanterns.

**Salish-style lodge.** Body 16×7×10, cream `#efe2c8`. Roof `#6b3a2a`, two wings. 12
windows. Chimney. Sits on the cliff right of the lip, 6 m back from the rail. ~50
primitives. Not a copy of any real interior.

**Mill Pond mill.** Silhouette only: 6 boxes, stack cylinder, no interior. Pond plane
separate.

**Sunken logging truck.** Cab 2.2×1.6×1.8, bunk 3.4×0.4×1.6, 4 wheels, moss boxes.
~14 primitives. Blob shadow on the riverbed.

**Finish arch.** Two cedar posts 0.5×4.2, cream banner, checkered strip.

**Bigfoot.** 9 primitives: torso, head, two arms, two legs, brow, two eyes. Height 2.6 m.
Wave is arm rotation from tick. Family-safe, no teeth.

**Elk.** 8 primitives each, instanced, max 4.

**Eagle.** Body + two wing plates, 5 primitives, 3 instances.

### 9.5 Underwater post
When the local human kart has `inWater`:
- Fog colour `#1a5a68`, near 6, far 42. Restore course fog on `waterOut`.
- Canvas caustic 128×128, two scrolling layers, projected as one additive plane 0.08 m
  above the riverbed, opacity 0.28. Off on phone.
- Bubbles: `InstancedMesh` 64, reconstructed from tick + seat, rise 0.6 m/s.
- Light shafts: 4 additive quads, lap-3 warmer.
- Camera: existing +6% FOV, 0.6 Hz wobble. Blue grade is fog, not a full-screen shader.
- Music low-pass stays §10.

No refraction render target. No second scene.

### 9.6 Crowd, FX, karts
Crowd and cameos: §6.3. Particles: boost flames already in `boostJets`; GP adds spark
instancing by tier colour, wall shale chips, splash discs, pie crumbs (8), stomp ring
(1 mesh). Cap 120 live particles host-wide.

Karts: §3.2.1 and the next subsection.

### 9.7 Kart presentation (GP)
Per-kart stats and visible differences (size, exhaust, glider style, underwater
propeller). Wheels spin with speed. Body lean in turns (max 0.18 rad), hop squash/stretch,
drift angle matching sim `driftAngle`, spark colour by tier, skid marks, boost flames,
shrink animation, star rainbow shader, spin-out animation, trick flip, squash-flat,
rescue hang. Today `buildKart` lean is `k.turn * 0.08` (`packages/view/index.ts:259`);
GP reads world roll/pitch from `GpKart`. Reuse `buildKart` meshes; do not rewrite
`kart.ts` unless a GP attachment point is missing, and then only add optional nodes.

Glider opens over 10 ticks (§4.6). Propeller deploys in 8 ticks (§4.7). Signature
flourishes are view-only and never affect sim.

### 9.8 Camera (GP chase) — feeling of speed
Current chase (`packages/view/camera.ts:52-65`) sits 5.55 m back, FOV 61, with a small
speed kick (`packages/view/index.ts:283-286`). GP camera (`packages/view/gp/camera.ts`):

| Param | Default | Range | Notes |
|---|---|---|---|
| Distance | 5.35 m + 1.6*(v/vmax) | 4.6–7.4 | pulls back with speed |
| Height | 2.45 m | 2.1–3.0 | |
| Look-ahead | 6.8 m | 5.5–8.5 | |
| FOV base | 60° | 56–66 | split-screen |
| FOV speed | +9° * (v/vmax) | +6–12 | |
| FOV boost | +7° | +4–10 | 8-tick ease in, 14-tick ease out |
| FOV star/bill | +5° extra | | |
| Yaw lag | 0.11 s | 0.07–0.16 | weight |
| Drift look | 38% of drift angle | 25–50% | camera leans into the slide |
| Land punch | 0.08 m dip, 6 ticks | | |
| Wall shake | 0.12 s, 0.04 rad | | |
| Glide | height +2.2 m, distance +1.8 m | | see the gorge |
| Water | wobble 0.6 Hz | | |
| Rescue | follow eagle | | |

Speed lines: screen-edge streaks, opacity `clamp((v/vmax - 0.70)/0.30, 0, 1)` plus 0.35
during boost. Off on Picnic optional (lobby "Calm camera"). Reduced motion forces them off.

Look-back (`look`): yaw camera 180° over 6 ticks, hold while pressed, max 1.2 s.

Finish shot: keep `finishShot` language (`camera.ts:70-107`) but feed world pose. Winner
gets a 2.4 s orbit; other humans keep chase until they finish.

Phone chase camera interpolates GP world poses from `GpView`. v2 claimed phones already
interpolated world poses on road races; they do not (`apps/pad/camera.ts:21-31`).

Director mode uses `direct()` timing (`camera.ts:10-24`) but GP camera positions from world
pose, not `pose(k.s)`. Extra director cuts listed in §8.2.

Cherry Pie splat: a canvas overlay on **that seat's pane only**, 0.70 s (Picnic 0.35 s),
opacity 0.72, lattice readable, centre 30% clearer so the road remains. Split-screen
neighbours stay clean.

### 9.9 HUD (`apps/host/gp-hud.ts`)
Per pane: place (1st–4th, punch-scale on change), lap `1/3`, acorns `n/10`, item roulette,
drift spark pip, wrong-way, incoming Jay. Minimap **on** in 2–4 way split (course outline +
dots + ●▲■★). Position change toast 0.8 s. Lap banner §11. Original items use distinct
icons: fish, pie, footprint, mist, log.

Legacy `hud()` in `main.ts:1276-1380` early-outs into `gpHud` when `race.gp`.

**3 m / 4-way split sizes** (TV 1080p, pane ~960×540):
| Element | Size | Notes |
|---|---|---|
| Place | 64 pt | punch to 76 pt for 0.25 s |
| Lap | 28 pt | `1/3` |
| Item icon | 72 pt | unique silhouette, not colour alone |
| Spark pip | 18 pt dots | blue/orange/purple + white core |
| Acorns | 24 pt | `n/10` |
| Minimap | 120×120 pt | dots 10 pt with seat symbol |
| Wrong-way | 36 pt | plus ranger sign |
| Caption | 28 pt | §2E |

2-way split may scale ×1.15. Director/full uses ×1.3.

Identity: colour **and** `●▲■★` (`packages/contracts` `colors` / `symbols`). Current
palette `#ff4e44` `#2986ff` `#ffba17` `#15c99a` stays; symbols carry colour-blind players.

**Motion:** lobby Calm camera sets `calmCamera`. Reduced motion (§2E) zeros shake, FOV
kick, water wobble, speed lines.

**Photosensitivity:** lightning full-pane white ≤ 2 frames then a 0.4 s dim; no strobe.
Star rainbow cycles ≤ 3 Hz. Train lamps flash ≤ 2 Hz. Picnic lightning uses the same cap.

Cherry Pie splat stays on that pane only, centre 30% clear.

## 10. Audio and feeling of speed

Current engine pitch is scaled to `v/17` (`apps/host/audio.ts:284-301`). GP scales to
`v/vmax_class` so 150cc still screams at the new 23 m/s top speed.

Required cues (`apps/host/gp-audio.ts`, extend `Cue` in `apps/host/effects.ts`):
hop, land, drift-spark loop (3 pitches), mini-turbo whoosh (3 lengths), trick, trick-land,
boost pad, slipstream charge/fire, rocket, burnout, wall, scrape, kart bump, coin,
roulette tick/stop, each item fire, shell bounce, explosion, horn, lightning crack,
shrink, star start/end, jay cry, rescue whistle, wrong-way, lap, final-lap jingle,
countdown 3-2-1, GO, finish, podium.
Round-3 cues: salmon whoosh, pie splat, stomp boom, mist hush, log rumble, train bell,
elk bugle, eagle cry, pinecone tick, rain bed, ranger bark, per-kart horn, per-kart engine
colour (§3.2.1).

Star music: original 7.5 s loop, ducks course music to 0.25. Final lap: original 1-bar
jingle then course music +9 BPM and extra hat (today's lift is +7 BPM at 72% distance,
`music.ts:77-79` and `:237-239`). Underwater: low-pass course music 1.2 kHz. Glide: wind
bed by airspeed.

Mute and Music lobby switches keep working.

**Mix (living room):** music 0.70, engines 0.55, items 0.85, ranger voice 0.90, UI 0.60.
Star music ducks course to 0.25. Lightning crack peaks 3 dB under the GO sting. A parent
effects slider 0–1 persists. Phone sounds default off (§2.7). Captions do not require mute.

Host drains `gp.events` once per stepped tick, including when the renderer skips a frame.
Events are the only trigger for one-shot cues.

---

## 11. Signature race-flow moments

Today a race is: 3-2-1-GO (`countIn`), drive, finish shot, results overlay, optional
`showAwards` (`apps/host/awards.ts`). GP adds the MK ceremony. Flow is host presentation
driven by sim ticks so pause/replay stay aligned. Skippable after the first visit per
course per browser (`localStorage kart:gpIntroSeen`).

| Beat | Duration | What happens |
|---|---|---|
| Course flyover | 7.5 s (skip after 1.0 s) | Camera rides `introShots`: depot → falls → gorge → pool → arch. Course name plate. Music intro sting. Sim not stepped. |
| Grid + character sting | 2.4 s | Chase cams settle behind each kart. Each driver plays a 0.6 s idle wave, name plate. Sim not stepped. |
| Ranger countdown | 3.0 s = 180 ticks | Family equivalent of Lakitu: a park ranger on a hovering rescue eagle holds 3 lamps. 3 / 2 / 1 / GO with existing `count`/`go` cues. Rocket-start sampling (§4.11) on sim ticks. |
| GO | 0.7 s | Banner, engine release. Matches today's post-GO hold (`main.ts:1418`). |
| Lap 2 banner | 1.2 s | "LAP 2" when that kart crosses the line (`GpEvent` `lap`). Rain bed fades in. |
| Final lap | 1.6 s | When **leader** starts lap 3: "FINAL LAP" banner, jingle, music lift, crowd swell, sunset lighting, rainbow arms. Other karts see the banner as they start lap 3. |
| Wrong-way | while true | If heading · tangent < −0.35 for 40 ticks: "WRONG WAY" + ranger U-turn sign. Clears when heading recovers. |
| Finish | existing + 2.4 s | Winner finish shot. Checkered flash. Kart victory bounce. |
| Results | until confirm | Times, places. Existing cup points if cup. |
| Podium | 6.0 s | Top 3 on a Falls overlook podium, 3rd then 2nd then 1st hop up. 4th waves from the grass. Confetti (`celebrate()`). Per-kart victory / defeat emotes §3.2.1. |
| Award | 3.0 s | GP awards: Mini-turbo ace (most ultras), Clean glide, Coin hoarder, Photo finish. Falls back to existing `showAwards` copy when none apply. |

Pause during flyover skips to countdown. Disconnect still pauses. GP dropped-phone copy,
reconnect, and Rematch are §2D.

Intro camera must not run the sim. GP countdown **does** step `stepGp` so rocket inputs are
tick-aligned. Legacy countdown still uses the host wall clock; GO starts tick 0 as today
(`main.ts:1406-1421`).

F6 "complete three races in 30 s" evidence applies to legacy Snow Circuit. GP flyover skip
must still allow a Test drive start without waiting 7.5 s after the first visit.

### 11.2 Beyond-MK delights
Prioritised by delight per engineering hour. Showcase means Falls Phase 6. Later means
Phase 7 or after the feel checklist.

| Delight | What | When | Hours (rough) |
|---|---|---|---|
| Lap weather + rainbow | §8.3, view only | **Showcase** | 4 |
| Ranger barks | 12 short lines, drained from events: GO, lap, Jay, train, rescue, finish. Original voice, no licensed clips. Text banner if muted | **Showcase** | 3 |
| Lore cards | 6 cards on the skippable flyover plate: falls 268 ft and the Snoqualmie Tribe; 1898 underground hydro plant; 1890 depot; Mill Pond oxbow; elk in the valley; Mount Si | **Showcase** | 2 |
| Twin Peaks-safe eggs | Pie cafe window, Big Log, owl silhouette in a fir at s=334, lodge on the cliff. No character names, no plot, no darkness | **Showcase** | 2 |
| Postcard stills | After podium, one canvas postcard of the falls overlook, saved like existing `postcards.ts` art maps | **Showcase** | 3 |
| Family cameo fans | §6.3 initials | **Showcase** | 2 |
| Photo mode | Pause → Photo: freeze view, orbit cam, no sim. Host only | Later | 6 |
| Ghosts of family bests | Already planned as `gp-trial.ts` world-pose ghosts | Showcase if Phase 6 time; else later | 5 |
| Falls Run missions | 3 challenges: clean glide through 4 rings; 10 coins underwater; beat the train to the hairpin. Local bests | Later | 8 |
| Day-to-night cup | 4 heats, lighting from morning to night | Later, with §17 | 6 |
| Playable family avatars | New drivers | Later | 12 |
| Commentary director | Broadcast-mode ranger play-by-play | Later | 8 |

Showcase delights must not add sim state except where §5–§6 already did. Lore, eggs,
barks, postcards and cameos are host/view.

Ranger bark examples (original): "Gates coming down!" / "Nice drift!" / "Eagle rescue!" /
"Final lap — look for the rainbow!" / "Salmon on the line!" Keep each under 1.4 s.

## 12. Live tuning panel

File: `apps/host/gp-tune.ts`. Open with `?tune=1` or Pause → Tune (keyboard T). Hidden
from phones. Does not appear in production screenshots unless opened.

Panel groups, each slider bound to `GpTune` (`packages/gp/tune.ts`):

- Speed: class scales, vmax by stat, accel curve, brake, reverse, drag
- Grip: road/dirt/grass/drift lateral decay, turnRate peak/floor, yaw ease
- Hop/drift: hop vy, gravity, enter steer, enter speed, snap ticks, snap yaw, charge
  multipliers, tier ticks ×3, boost duration ×3, boost mul ×3
- Air: gravity, trick window, trick boost, ramp vy
- Glide: gravity, sink, climb/dive, ring boost
- Water: gravity/vmax/accel/grip muls
- Camera: every row in §9.3
- Items: roulette ticks, respawn, shell speeds, star/lightning duration, coin vmax,
  pie splat ticks, cloak ticks, stomp radius, salmon leap ticks, log life
- Flow: flyover length, rescue timeline, slipstream ticks
- Feel toggles: speed lines, camera shake, calm camera
- Family: spinPicnicSec, spinRallySec, lightningPicnicTicks, jayRepeatSec, draftGapSec,
  gapPicnicSec, gapRallySec, smartSteerYaw, wallSoftMul, rescueFastMul (§13B knob map)

Each slider shows default / min / max / step. Buttons: Reset defaults, Copy JSON, Paste
JSON, "Apply to next race". Live-apply is allowed in Test drive only and sets
`race.gp.liveTune = true`.

Every constant in §3–§11 that is a number lives in `GpTune`. Code reads tune, never a
magic number. Camera numbers may live in the same object even though camera is view-side;
the sim ignores camera keys, and `hashTune` includes every key so a camera-only change
still changes the recorded tune hash.

Default races copy `defaultTune()` at `initGp` and ignore the panel.

---

## 13. Feel checklist (human playtest)

Tick on a real TV + phone, Grand Prix class, Falls, one adult and one child if possible.
A build is not "MK-like" until every **Must** is ticked. **Should** can slip a phase.

### Start
- [ ] Must: Flyover shows the falls and the gorge; skip works.
- [ ] Must: 3-2-1-GO lamps read from the couch.
- [ ] Must: Rocket start whoosh is obvious; burnout sputter is obvious; auto-gas cannot burnout.
- [ ] Should: Character sting makes each kid recognise their driver.

### Drive
- [ ] Must: Kart goes where you steer; no hidden auto-steer through corners.
- [ ] Must: Racer / Smart Steer off: 2 s straight with steer 0 does not walk back to centre (§2A test).
- [ ] Must: Hop is visible on the TV; neutral hop clears a peel.
- [ ] Must: Steered hop **snaps** the kart sideways within ~0.12 s.
- [ ] Must: Counter-steer aims the slide; holding into the drift charges faster.
- [ ] Must: Sparks go blue → orange → purple; release whoosh matches the colour.
- [ ] Must: Purple needs a long corner, not a flick.
- [ ] Must: Skye carves tighter (inside); Bruno shoves and slides wider.
- [ ] Must: Grass is obviously slow; star/mushroom ignore it.
- [ ] Must: Wall hit cancels drift and feels like a bump, not a stop.
- [ ] Must: Dedicated Drift is a hold; gas button is the default; Auto gas is a switch.
- [ ] Must: Holding Drift keeps the kart accelerating even if the thumb left GAS.
- [ ] Should: Slipstream whoosh after sitting in the cone ~1 s.
- [ ] Should: Dash class requires brake-drift on the Depot Hairpin.

### Air / glide / water
- [ ] Must: Creek ramp launch; trick press soon after lip gives a landing boost.
- [ ] Must: Glider opens; up floats, down dives; missing the road triggers rescue.
- [ ] Must: CLIMB chip appears only while gliding; GAS/DRIFT still work.
- [ ] Must: Underwater is slower, floatier, readable; propeller visible.
- [ ] Must: Rescue takes ~2.4 s, drops you facing forward, items kept.

### Items
- [ ] Must: Roulette ~1.4 s, early stop works, result is readable on TV and phone.
- [ ] Must: 1st place mostly acorns/peels/bouncers; last place can roll star/lightning/bill.
- [ ] Must: Green bounces off walls; red seeks; trailing a shell blocks a red.
- [ ] Must: Jay flies to 1st with a banner; Super Horn can swat it.
- [ ] Must: Star music + rainbow + offroad; lightning shrinks everyone else equally.
- [ ] Must: 10 acorns feel helpful, not like a permanent mushroom.

### Race show
- [ ] Must: Lap 2 banner; FINAL LAP jingle + faster music when the leader starts lap 3.
- [ ] Must: Wrong-way sign if you turn around.
- [ ] Must: Position number punches when you pass or get passed.
- [ ] Must: Finish shot, podium, award, existing replay clip still plays.
- [ ] Must: Split-screen 2–4 players stays readable; phone view matches the TV kart.

### Family
- [ ] Must: Picnic + Smart Steer + Auto gas: a young kid finishes 3 laps.
- [ ] Must: No mechanic requires reading a paragraph mid-race.
- [ ] Must: Evergreen Rally, battle, cups, trials, Studio still play as before.
- [ ] Must: Family checklist §13B passes on a real couch with a child if one is available.

### Speed
- [ ] Must: Grand Prix feels faster than today's 17 m/s cruise; FOV and engine pitch rise.
- [ ] Must: Boost FOV kick is felt, then settles.
- [ ] Should: Speed lines on boost without nauseating the back seat.

### Wow / place (round 3)
- [ ] Must: From the hairpin you can tell this is Snoqualmie: depot, falls, lodge, Mount Si.
- [ ] Must: Glider leap shows the gorge, mist updrafts, rings; lap 3 shows the rainbow.
- [ ] Must: Underwater reads as a riverbed with salmon and the sunken truck, not a blue filter.
- [ ] Must: The four karts are distinct with the sound off (silhouette, glider, flourish).
- [ ] Must: Cherry Pie, Bigfoot Stomp, Salmon Leap, Mist Cloak and Log Roll each have a
      visible tell and a way out a kid can learn in one heat.
- [ ] Must: Train gates, elk rustle and lap-3 Bigfoot telegraph before they hit.
- [ ] Must: Lap 2 rain and lap 3 sunset/rainbow/longer train are obvious from the couch.
- [ ] Should: A lore card or pie-cafe egg makes an adult grin without scaring a young kid.
- [ ] Must: 4-way split still holds the §1F frame budget with weather on.

### Engineering gates (must, before calling Phase 6 done)
- [ ] Must: `tests/legacy-golden.test.ts` hashes unchanged.
- [ ] Must: GP view JSON < 7500 bytes in the worst-case fixture.
- [ ] Must: `stepGp` median < 0.30 ms on the MacBook bench.
- [ ] Must: kill switch `?gp=0` hides Falls and leaves Snow Circuit playable.
- [ ] Must: old `controls` packets still parse; GP packets send explicit `gas` and `drift`.

---

## 13B. Family checklist (pass/fail)

Couch: TV at ~3 m, HDMI MacBook, 1–4 iPhones on home Wi-Fi, optional keyboard seat.
Pass means every Must is true. Fail means stop and use the knob map.

### Controls
- [ ] Must: 6-year-old can hold GAS with the right thumb and steer with the left on an SE-class phone.
- [ ] Must: Same child can slide GAS → DRIFT and the kart hops; gas does not cut out.
- [ ] Must: Drift is a dedicated button, not steer+brake.
- [ ] Must: Auto gas off by default; turning it on hides GAS and the kart still drives.
- [ ] Must: Swap sides still works; layout mirrored; persisted after reload.
- [ ] Must: Tilt default off. On HTTP LAN the chip explains tilt is unavailable; arrows work.
- [ ] Must: Keys ≥ 56 pt; default GAS ≥ 80 pt on the 568×252 floor.
- [ ] Must: Pause / phone lock does not leave GAS stuck.

### Assists and agency
- [ ] Must: Kid preset finishes Picnic. Racer preset has no wall nudge on the straight test.
- [ ] Must: Parent can set Kid/Family/Racer per seat in one tap without opening a settings maze.
- [ ] Must: Item auto-use never fires a shell at a sibling.

### Onboarding
- [ ] Must: First-time seat sees Drift School or a Skip. School ≤ 60 s.
- [ ] Must: Coach marks ≤ 6 words. No mid-race paragraph.
- [ ] Must: Picnic hides LOOK and Fake Crate; sparks still show.

### Fairness
- [ ] Must: Picnic last human finishes within 45 s of the winner, or the gap rule failed.
- [ ] Must: Picnic spin ≤ 0.70 s. Lightning Picnic ≤ 5.0 s and once per lap.
- [ ] Must: Jay does not hit 1st twice within 8 s.
- [ ] Must: Ranger draft, if it fires, is visible and never on a full Racer seat.

### Readability and comfort
- [ ] Must: Place, lap, item icon readable at 3 m in 4-way split (§9.9 sizes).
- [ ] Must: ●▲■★ plus colour on every pane. High-contrast optional.
- [ ] Must: Lightning flash ≤ 2 frames full-white; star rainbow ≤ 3 Hz.
- [ ] Must: Reduced motion kills shake, FOV kick, water wobble.
- [ ] Must: Ranger lines captioned when captions on.

### Session
- [ ] Must: Rematch in two taps after skip.
- [ ] Must: Dropped phone pauses with "P# dropped the phone."
- [ ] Must: Reconnect same seat; Ready; resume.
- [ ] Must: Keyboard + phones in one GP heat.
- [ ] Must: Legacy courses unchanged.

### Owner playtest script (25 minutes)
1. **Join.** Two phones, TV lobby. Note time from QR to Ready. Target < 90 s.
2. **School.** Youngest seat, Picnic, Kid. Watch thumbs. Note: missed GAS? missed DRIFT? phone too small? School skip?
3. **Picnic heat.** Hazards on. Note finish gap, spins, tears, "I can't turn."
4. **Assist off.** Adult Rally, Racer. Hands off steer on the start straight. Kart must not recentre.
5. **Drift.** Adult hairpin: hop, snap, blue, release. Then Switchback orange/purple.
6. **Items.** Last place should see a comeback item within two boxes. Leader should get a peel or acorn.
7. **Drop.** Mid-race, lock one phone. TV must pause and name the seat. Unlock, Ready, resume.
8. **Rematch.** Skip podium, Rematch. Same seats, no re-scan.
9. **Keyboard.** One KEYS seat + one phone. Both drive.
10. **Tilt (optional).** Only if HTTPS LAN or remote. Recenter. Flip phone landscape both ways. Steer sign must stay correct.
11. **Legacy.** Snow Circuit still auto-gas, gold meter, Space = brake.

Write notes as: seat, age, class, preset, complaint, lap.

### Knob map (tuning panel `?tune=1`)

| Complaint | Turn this |
|---|---|
| Kid cannot hop bananas | `hopVy` up, or banana height (item) — hop first |
| Kart snaps too hard | `snapYaw` / `snapKickOut` down |
| Drift won't start | `driftEnterSteer` down, `driftEnterSpeed` down |
| Purple too easy | `tierPurple` up |
| Kid flies off every bend | Kid Smart Steer on; `classPicnicGrip` up; not hidden centreing |
| Adult says "game is steering me" | that seat Racer; confirm §2A straight test |
| Walls stop the kart dead | `wallSpeedLoss` down; Kid wallSoft |
| Spins last forever | `spinPicnicSec` / `spinSec` |
| Last place a minute behind | Picnic gap rule; item table last-place weights; not human vmax |
| Camera makes someone sick | `calmCamera` 1, `cameraShake` 0, `camFovBoost` down |
| TV HUD too small | §9.9 sizes, not a physics knob |
| Phone buttons missed | Larger buttons; check SE 56 pt floor |
| Tilt weaves | deadzone up, expo up, sensitivity Low |
| Too loud | Music off; effects slider §10 |

---

## 14. Tuning defaults (quick table)

All live in `GpTune`. Defaults below; panel clamps to min/max.

| Key | Default | Min | Max | Step |
|---|---|---|---|---|
| hopVy | 4.05 | 3.2 | 4.8 | 0.05 |
| gravity | 26 | 22 | 32 | 0.5 |
| driftEnterSteer | 0.28 | 0.18 | 0.40 | 0.01 |
| driftEnterSpeed | 8.5 | 6 | 12 | 0.1 |
| snapTicks | 7 | 4 | 12 | 1 |
| chargeIntoMul | 1.55 | 1.2 | 2.0 | 0.05 |
| tierBlue | 54 | 48 | 66 | 1 |
| tierOrange | 108 | 96 | 126 | 1 |
| tierPurple | 168 | 150 | 190 | 1 |
| mtBlueSec | 0.55 | 0.40 | 0.80 | 0.05 |
| mtOrangeSec | 1.05 | 0.80 | 1.40 | 0.05 |
| mtPurpleSec | 1.65 | 1.30 | 2.10 | 0.05 |
| trickWindow | 14 | 10 | 18 | 1 |
| rocketPerfectTicks | 10 | 6 | 16 | 1 |
| slipstreamTicks | 66 | 48 | 90 | 1 |
| rescueTicks | 146 | 110 | 180 | 1 |
| rouletteTicks | 84 | 60 | 120 | 1 |
| starTicks | 450 | 360 | 540 | 15 |
| lightningTicks | 450 | 300 | 540 | 15 |
| coinVmaxEach | 0.0035 | 0.002 | 0.006 | 0.0005 |
| camFovBase | 60 | 56 | 66 | 1 |
| camFovBoost | 7 | 4 | 10 | 0.5 |
| shellBouncerSpeed | 46 | 38 | 54 | 1 |
| spinPicnicSec | 0.70 | 0.50 | 0.90 | 0.05 |
| spinRallySec | 0.90 | 0.70 | 1.05 | 0.05 |
| lightningPicnicTicks | 300 | 240 | 450 | 15 |
| jayRepeatSec | 8 | 4 | 12 | 0.5 |
| draftGapSec | 8 | 5 | 12 | 0.5 |
| gapPicnicSec | 45 | 30 | 60 | 1 |
| gapRallySec | 55 | 40 | 75 | 1 |
| smartSteerYaw | 0.22 | 0.10 | 0.35 | 0.01 |
| wallSoftMul | 0.64 | 0.40 | 1.00 | 0.02 |
| rescueFastMul | 0.75 | 0.55 | 1.00 | 0.05 |

`GpTune` is a flat `Record` of those keys plus every other numeric default named in §3–§11.
`defaultTune()` returns a frozen object. `clampTune` applies min/max.

---

## 15. Phases and agent-proof work breakdown

### 15.1 Interface-first order
Implementation agents work in this order. A later module may start only when the listed
upstream artifacts exist as compiling TypeScript (stubs allowed if signatures match §C6).

```
Wave 0 (serial, one agent)
  golden hashes
  packages/gp/types.ts
  packages/gp/hash.ts
  packages/gp/tune.ts
  packages/sim/index.ts   Race.gp optional field only
  packages/contracts      additive Input/Status
  apps/host/gp-flag.ts

Wave 1 (parallel, after Wave 0)
  A  packages/gp/track.ts + courses/falls.ts + session.ts
  B  packages/gp/stats.ts
  C  packages/gp/view-codec.ts   (needs types only)

Wave 2 (parallel, after A+B)
  D  packages/gp/physics.ts
  E  packages/gp/drift.ts        (needs physics hop helpers; stub physics OK)
  F  packages/gp/hazards.ts      (needs track)

Wave 3 (after D+E)
  G  packages/gp/race.ts         initGp/stepGp/bridge/countdown
  H  packages/view/gp/camera.ts  (needs types + at())

Wave 4 (parallel, after G)
  I  packages/gp/items.ts
  J  packages/gp/ai.ts
  K  packages/view/gp/* mesh/FX  (needs track + GpState)
  L  host gp-hud / gp-flow / gp-audio / gp-trial / gp-tune

Wave 5 (serial integrator)
  host/view/pad branches from §1B and §1G
  lazy import wiring
  gp-live smoke
```

No agent edits a file owned by another wave except the integrator in Wave 5, who is the
only writer of `apps/host/main.ts`, `packages/view/index.ts`, and `apps/pad/*`.

### 15.2 Module dependency graph
```
types ─┬─ hash ─┬─ tune
       ├─ track ─┬─ session
       │         ├─ physics ─┬─ drift ─┐
       │         ├─ hazards ───────────┼─ race ─┬─ items
       │         └─ view-codec         │        ├─ ai
       └─ stats ───────────────────────┘        └─ host integrator
track + types ─ view/gp ─ view/index branch
```

### 15.3 Phase mapping
1. Wave 0–3: GP engine core + showcase track geometry (flat-enough to drive) + keyboard
   driving + hop/drift tiers + tests. Tuning panel skeleton. Golden hashes already green.
2. Elevation, jumps, tricks, glide, water, rescue, camera v1. Multi-level projection tests.
3. Phone controls (default Gas+Drift, Drift-implies-gas, auto gas, tilt, haptics fallback),
   host HUD, rocket start in sim ticks, compact snapshots, Drift School skeleton.
4. Items, distribution, trailing, hazards.
5. CPU drivers, speed classes, rubber band.
6. Race flow (flyover, banners, final lap, podium), Falls visual bible (§9), lap weather,
   kart flourishes, original-item FX, ranger barks, lore cards, audio, feel checklist,
   Family checklist §13B. Optional garage parts (§3.2.2) only after stock karts pass the
   Drive checklist. Optional HTTPS LAN proxy for tilt.
7. Extrapolate to the other courses (§17).

Phase 6 is the first time the showcase is allowed to be called "feels like Mario Kart."
Phases 1–5 may look plain; they must still pass the Drive section of the checklist.

### 15.4 Per-module acceptance tests
| Module | Acceptance |
|---|---|
| golden | hashes match stored hex for every legacy course + battle |
| types/tune/hash | `defaultTune` frozen; `hashTune` stable; lint grep clean |
| track | compile Falls; seam closed; windowed project matches full scan on 200 random poses; multi-level y-separation; corridor widths match §8 within 0.5 m; 28 boxes; 56 coins |
| physics | hop peak 0.32 m ±0.03; grass cap; wall restitution; no NaN after 600 ticks |
| drift | neutral hop vs lock; snap yaw; tiers at 54/108/168; landing buffer; Dash brake-drift holds |
| race | 3-lap finish writes `k.finish`; `k.next===12`; countdown 180 ticks; rocket windows; rescue lands on road; `hashGp` identical across two runs |
| items | trailing block; horn vs jay; 1st never Bill in 200 draws; 4th rolls Bill at least once; pie splat ends; cloak drops seeker lock; stomp hop-clears |
| hazards | `hazardPose` equals view pose at tick 0, 60, 2400; `hazardPoseLap(..., 1)` matches; lap 3 train longer; Bigfoot absent on lap 1 |
| ai | 100 seeded CPU races finish 3 laps, no kart outside corridor except fall zones |
| view-codec | worst-case JSON < 7500; `applyGpView` round-trips pose within 0.01 m |
| host integrator | legacy golden still green; `?gp=0` hides Falls; selecting rosemary never sets `race.gp` |
| pad | old `controls` packet still parses; GP packet with gas/drift parses; Drift hold sends gas; SE keys ≥ 56 pt |
| assists | Racer straight-line test §2A; Kid Picnic CPU race finishes; auto-item never fires a shell |
| school | 60 s cap; skip after first clear; no cup write |

---

## 16. Testing
- Determinism hash test, 100 seeded CPU races finishing 3 laps on every difficulty and
  every speed class, no NaN, no kart outside the corridor except in fall zones, rescue
  always lands on road.
- Item unit tests per item, including trailing block, horn vs jay, distribution smoke
  (1st never rolls Bill in 200 draws; 4th rolls Bill at least once), pie splat duration,
  cloak vs seeker lock, stomp hop-clear, salmon leap peel-clear, log hop-clear.
- Hazard lap tests: lap 1 Bigfoot never on road; lap 3 train consist longer than lap 1;
  Picnic eagle snatch never fires.
- Physics unit tests: hop height, neutral hop vs drift lock, snap yaw, tier ticks, mini-
  turbo duration, trick window edges, glide range, water limits, rocket perfect/good/burnout,
  brake cancels drift on 150 and holds on 200, boost refresh-not-stack.
- Flow tests: 3-lap finish writes `k.finish`, lap banners at 1150/2300, final lap when
  leader crosses 2300, wrong-way after 40 ticks, countdown is 180 `stepGp` calls.
- Replay interpolates GP poses; cup heat on `falls` stores 3-lap times.
- Compact snapshot size; phone interpolation uses `gpView`.
- Assist-off straight-line test; Picnic spin 42 ticks; lightning picnic 300 ticks; Jay
  8 s repeat lock; ranger draft max twice; mixed keyboard+phone roster smoke.
- `tests/gp-lint.test.ts` bans nondeterministic APIs in `packages/gp`.
- `tests/legacy-golden.test.ts` proves legacy behaviour unchanged.
- Existing `npm run check` (182 tests today) and browser suites unchanged and green.
  Legacy courses never set `race.gp`. `setGpTrack(null)` in every GP test `afterEach`.

---

## 17. Extrapolation to the other six courses

Each course stays on the legacy engine until it gets a GP remake. Evergreen Rally is
**not** remade; Falls is the Snoqualmie GP. Other remakes keep the same place identity.
Shared GP rules (classes, items, flow, checklist) apply to every remake. Course-specific
work is geometry, hazards, intro shots, music sting, one signature set piece, one local
item reskin or original, and one living-world beat. Each remake is a new `GpCourse` plus
`compileTrack`. New item ids, if any, are additive union members. The frozen signatures
do not change.

Falls originals (Salmon Leap, Cherry Pie, Bigfoot Stomp, Mist Cloak, Log Roll) stay in
the global GP table unless a remake swaps **one** of them for a local original of the
same weight. Comeback MK analogues never leave the table.

### Snow Circuit — practice stadium
A short 3-lap drift school, 320 m × 3, Picnic default. Signature: a banked oval with one
teaching ramp and a foam pit that is water-lite (slow, splash, no propeller). Hazard:
none, or a single rolling crate with a 2 s tell. Item: none new. Living world: the
existing stadium crowd. This course exists so a kid can learn hop, sparks and rocket
before Railroad Avenue. No flyover longer than 4 s.

### Rosemary Run — Murrieta home, sports park, school
Neighbourhood GP. Signature set piece: a driveway hop into a sprinkler "water" lane that
is a shallow splash, then a school-crossing bottleneck with a crossing-guard ranger.
Second beat: sports-park dirt infield as a mushroom cut around a baseball diamond, risk
= slower dirt unless boosted. Hazards: bouncing balls with gold warning marks (today's
`festival2` language), sprinkler pulses, the crossing guard's stop disc. Local item:
**Sprinkler Pop** — a 5 m wet patch that cuts grip for 2 s; hop or go around; Picnic
patches are smaller. Living world: sprinklers tick from `hazardPose`, kids on bikes as
visual-only far impostors, porch lights on lap 3. Sunset is the home-street default, not
a lap-3 unlock. Keep the streets readable; this is the first family GP after Falls.

### Citrus Crossing — Lindsay groves and rail
Long straights for slipstream. Signature: a dirt grove shortcut under orange trees, two
train crossings, and an irrigation splash that is the course's water beat (short, 40 m,
oranges bobbing as coins). Hazards: trains with bells, rolling fruit crates, a grove
sprayer mist curtain. Local item: **Orange Peel-out** — a triple-peel reskin that also
leaves a 1 s sticky patch; hop clears. Living world: pickers waving from ladders
(visual), a fruit-stand crowd at the finish, dusk on lap 3 so the oranges glow. Do not
reuse the Snoqualmie train mesh without a citrus recolour; same timing grammar.

### Japantown Dash — San Francisco
Hills, tight streets, plaza fountain splash. Signature: a downhill hairpin where inside
drift (Skye) shines, then a fountain plunge of 30 m, then a climb. Hazards: a cable-car
cameo on a crossing with a bell tell, soft crowd walls that bump rather than spin,
paper-lantern poles as rails. Local item: **Lantern Lift** — a 2 s glide hop over a
blocked alley; landing is marked with paper lanterns. Living world: festival fans,
gulls, fog that thickens on lap 2 like Falls rain. Keep streets 12–16 m; bottlenecks
8 m. No real business names on shopfronts; colours and lanterns carry the place.

### Jetstream Junction — El Segundo airport
Longest glide after Falls. Signature: a runway launch, a glide over taxiways with
updrafts from jet blast (telegraphed by a heat shimmer, not a real engine), landing on a
terminal service road bottleneck. Hazards: shuttle buses with amber lights 3 s early,
a plane flyover that is visual plus a 0.4 s camera shake, never a collider. Local item:
**Tailwind** — 1.4 s slipstream-like boost that also works in the air; counterplay is
simply to not be behind. Living world: windsocks, baggage carts as slow solids on
Picnic-off difficulty, tower lights on lap 3. Keep the glide readable: rings every
~25 m, miss = rescue, same as Falls.

### Retro Row — Long Beach 4th Street sunset
Visual showpiece. Signature: sunset lighting from lap 1 (this course owns dusk), a tram
hop, a pier jump into a short underwater beat under the pier pilings, then a climb back
to the neon row. Hazards: tram with a bell, pedestrian soft hazards on Picnic-wide
sidewalks, a gull that steals a held item only on Dash. Local item: **Neon Bubble** —
Bubble Shield reskin with a longer pop flash; same rules. Living world: shop neon as
emissive vertex colours, crowd on the sidewalk, a lighthouse sweep as a rotating light
cookie (no shadow map). The pier jump is the postcard.

### Evergreen Rally — Snoqualmie
**Unchanged legacy.** Do not convert. Its stacked-box waterfall, timber bridge and
logging camp stay as they are. A Falls GP finish can stamp Snoqualmie without retiring
the Evergreen stamp; exact stamp rules wait for Phase 7 so current passport tests stay
green. `passport.ts` `stops` does not include `falls` today (`passport.ts:6-13`).

Road-trip stamps: same wait. Each remake adds `falls`-style intro shots, a lore card
set, and a postcard. Day-to-night cup lighting is a Phase 7 wrapper around these
palettes, not a second mesh.

---

## 18. Out of scope for the showcase
Anti-gravity, 24-player grids, open-world free roam, battle-mode GP items, online ranked,
user-authored GP tracks in Studio. Playable family-member avatars, photo-mode orbit,
Falls Run missions, day-to-night cup, and broadcast commentary wait for §11.2 Later.
Garage part swaps stay optional and off until stock karts pass the Drive checklist.
Slide-to-drift gestures, `navigator.vibrate` on iPhone, and Picnic+Dash mixed heats are
out. Revisit after Falls passes the feel checklist and the Family checklist.

Studio, `parseRaceRoute`, and `coursePackets` stay on the 10 m legacy road. GP tracks are
not Studio exports.
