# Building a Grand Prix course

How to turn a starter loop into a course that a family fights over on Christmas
morning. Read `SIX-GRAND-PRIX.md` first: it says who plays and what they asked
for. Snoqualmie Falls GP is the worked example; yours should beat it.

## Files

A course is five files. Nobody else edits yours, and you edit no others without
good reason.

| File                             | What it holds                                                 |
| -------------------------------- | ------------------------------------------------------------- |
| `packages/gp/courses/<key>.ts`   | The road and everything that affects racing: a `Plan`         |
| `packages/view/gp/themes/<key>/` | Everything you see: a `Theme`, split in files by subject      |
| `tools/shots/<key>.ts`           | Camera places for review pictures                             |
| `tools/props/<key>.ts`           | Your models one by one, for the turntable                     |
| `tests/gp-course-<key>.test.ts`  | What must stay true: both ways of every split work, and so on |

Shared parts: `packages/gp/courses/kit.ts` (plans, coins, rings, pads),
`packages/view/gp/{stage,plants,town,shapes,kit,rails,motes,cast,water}.ts`.
Model code in `themes/falls/` shows the house style. If a shared part lacks
something small, add it in your own folder.

## Tools

```bash
node tools/gp-audit.mjs <key>             # is it fair, legal and driveable?
node tools/gp-link.mjs <key>              # does every shader compile? After each merge.
node tests/late.mjs <key>                 # is anything still built for the graphics chip during a race?
node tools/gp-shoot.mjs <key> map ride    # from above, and as drivers see it
node tools/gp-shoot.mjs <key> ride:300-520:10 --lap 3
node tools/gp-shoot.mjs <key> look:320,14,3,5,20,0,2
node tools/gp-props.mjs <key> truck,cow   # models on a turntable, in seconds
node tools/gp-sketch.mjs <key> 60 150 330 # a driver's view without a browser
node tools/gp-sketch.mjs town lamp,rock   # the same for models of tools/props
node tools/gp-shoot.mjs <key> ride --sky frost   # any light: noon sunset night
node tools/gp-weigh.mjs <key>             # draws, triangles, memory, build time
node tools/gp-cost.mjs <key> --split 1    # what a frame with four views costs, step by step
```

Pictures go to `shots/`, which git ignores; use `--out` for elsewhere.

`gp-sketch` waits for no turn and needs about ten seconds of computing for a
course. It draws scenery and stamps in plain colours under one sun, without
surfaces, shadows, karts or moving things. Use it for outlines, joints and things
that float; judge surfaces and light with `gp-shoot`. `--pick 440,325` names what
shows at a pixel.

## Order of work

1. **Road first.** Plan, audit, map, and computer drivers round it on all three
   skill levels. Do not decorate a road that is not fun yet.
2. **Block in** the big moments with simple shapes. Look at the whole ride.
3. **Models**, on the turntable, then in place.
4. **Life**: hazards, animals, crowds, traffic, weather, particles.
5. **Light and colour** for each lap.
6. **Jokes, signs, family names, Christmas.**
7. **Review** the whole ride for each lap as if you had to find ten faults. Fix
   them and do it again. At least three full rounds.

## The road

- A lap is 1100 to 1300 m, three laps, 2:30 to 3:00 for a good Standard driver.
- Half-widths: 8 to 10 m on most roads, 6 at the least on bridges, 12 to 17 for
  water and set pieces. Four karts must be able to fight side by side.
- Radius 21 m is a hairpin and wants brakes; 30 to 60 m is a corner; more than
  60 m is a sweep. **There is no drifting and no hop to learn.** Never ask for
  either. A few hairpins are fine; most corners should flow.
- Give two real **splits** and two or three **small shortcuts** (a shoulder
  zone, a jump line, a deck). Each way must suit a different driver: the safe
  way is easy, the bold way is up to a second faster, and neither always wins.
- Something new every five or six seconds: a jump, a bend, a vista, a hazard, a
  joke. No straight longer than about 120 m without an event on it.
- Height sells 3D. Use 15 to 30 m of it. Look back over the course from the top;
  pass under or over another part of the lap at least once.
- One flight and one swim, each 8 to 12 seconds, in different parts of the lap.
  Flights offer a high line of rings and a low line; both end safely on the road.
- **Open water has its surface at height 0 on every course.** Below that you
  swim. Place the rest of the course above it.
- `level`: 0 ground, 1 bridges and upper floors, −1 under water. Where the lap
  crosses itself keep 5.5 m or more between road and road.
- Item boxes every 120 to 160 m, coins that draw the good line, pads on exits.
- Checkpoints: an `arm` at 0, a `split` at about 25, 50 and 75 percent, and the
  `lap` at 0, as in Falls.
- Sections name the places. Names go on the TV: short, funny, specific.
- A rescued kart goes back to the last piece of road that it drove on. Mark
  every gap and cliff face with `GP_ZONE.fall`, so that this is never one.
  (`noRespawn` only thins out a list that the engine does not use.)

### Speeds, slopes and jumps

Measured on Standard rally with a middle kart. Picnic is 10% slower.

| Where | Metres per second                                                |
| ----- | ---------------------------------------------------------------- |
| Road  | 22, or 25 to 28 with a boost                                     |
| Water | 19                                                               |
| Air   | 25 level, sinking 2; 18 nose up, sinking 1; 28 diving, sinking 8 |

- **Slopes** hardly slow a kart: 20 m/s at the top of 30%. The audit warns above
  34% and fails above 50%.
- **A crest never throws a kart by itself.** Put a ramp on its last 6 to 8 m.
  `vy` is the speed upwards at the lip, and at least what the slope gives.
- A ramp starts a trick that pays a boost on landing. No button is needed.

| Ramp `vy` | On the flat | On a crest, 25% up and 25% down |
| --------- | ----------- | ------------------------------- |
| 5         | 9 m         |                                 |
| 7.6       | 13 m        |                                 |
| 9         | 16 m        | 22 m, 1.0 s, 2.4 m high         |
| 12        | 21 m        | 28 m, 1.3 s, 4.3 m high         |
| 15        |             | 34 m, 1.5 s, 6.5 m high         |

- Nobody steers much in the air: keep the road straight as far as they fly.
- **Glides** need an `air` entry that starts before the launch and ends beyond
  the landing, and `GP_ZONE.glide | GP_ZONE.fall` on the drop. Karts can land, on
  road or water, as soon as that marking ends. From 10 m up they fly about 125 m
  if nobody steers, 35 m if they dive and 160 m if they pull up. With `lat0` and
  `lat1` only one lane of the road launches; the rest needs a deck or a road
  that is safe to drive down.
- **Water** ends at a ramp that rises to the surface. If the bed drops away
  instead, karts fall out over the edge, as from a waterfall.
- At most 31 rings, and exactly three splits.

### Roads over roads

- Nothing reaches through a floor: karts, items, hazards and rescues stay on
  their own. The audit needs 4.6 m between surfaces, edges and lean included.
- A **tower** works with a radius of 20 m, half-widths of 6 m and 5.5 m a turn.
  Give it no lean (`flat`). The way in passes under the first floor, so dip it by
  2 m and start to climb 15 m before the bend. `tests/gp-tower.ts` has one, with
  rows of seats and a leap from the roof onto a road.
- Rows of `blocks` need gaps of 3 m, and 4 m to feel good. Computer drivers pick
  a side of any block longer than 16 m with 3.4 m free on both sides.

## New ways to move

A course lists them in `fittings.rides` (types in `packages/gp/rides/types.ts`),
apart from loops, rings and corkscrews, which are legs of the road and list
themselves. `courses/lab1.ts` and `lab3.ts` have every kind of mag road and
cable at work, `lab2.ts` the balls, troughs, cannons and low gravity. Drive one
with `gp-lab`, like any course.

### Roads that hold on: `mag`

On a mag road karts stick to the road whatever way it points. Everything works
as on any other road (steering, slides, boosts, jumps, bumps, items, hazards,
coins), because the engine drives them on a flat copy of it. Nobody can fall off,
stop, or turn round: slower than 12 m/s a gentle push helps.

**Legs of the road.** They return the road to level ground, facing the same way,
moved aside by `shift` (metres to the right; below 0 to the left):

```ts
import { corkscrew, loop, ring } from '../rides/shapes'
legs: [
  { len: 60 },
  { shape: loop({ radius: 12, shift: 16 }) },
  { len: 40 },
  { shape: corkscrew({ length: 100, turns: 1, radius: 6 }) },
  { len: 40 },
  { shape: ring({ radius: 30, shift: -18 }) },
]
```

Leave the heights in `y` alone there: the shape adds its own on top of the height
at its start, so `y` must be level from its start to its end.

| Shape                              | Road  | Time at 22 m/s | Slowest | Height        |
| ---------------------------------- | ----- | -------------- | ------- | ------------- |
| `loop` radius 8                    | 73 m  | 3.2 s          | 19.8    | 17 m          |
| `loop` radius 10                   | 91 m  | 4.0 s          | 19.4    | 22 m          |
| `loop` radius 12 (a good one)      | 109 m | 4.8 s          | 19.1    | 26 m          |
| `loop` radius 15                   | 136 m | 6.0 s          | 18.7    | 33 m          |
| `loop` radius 20                   | 180 m | 8.1 s          | 18.3    | 44 m          |
| `corkscrew` 80 m, radius 0         | 80 m  | 3.5 s          | 21      | rolls on axis |
| `corkscrew` 90 m, radius 6         | 99 m  | 4.5 s          | 21      | 12 m          |
| `corkscrew` 110 m, radius 7        | 120 m | 5.4 s          | 21      | 14 m          |
| `corkscrew` 180 m, 2 turns, rad. 6 | 199 m | 9.0 s          | 20      | 12 m          |
| `ring` radius 25                   | 185 m | 8.4 s          | 18.1    | 51 m down     |
| `ring` radius 35                   | 259 m | 11.8 s         | 18      | 71 m down     |
| `ring` radius 42                   | 311 m | 14.2 s         | 18      | 85 m down     |

- `radius` of a loop is that at its top. Karts leave a loop as fast as they came, so end a
  loop on a pad, a ramp or a fast bend, not on a hairpin.
- `shift` of a loop: the whole width of the road, shoulders and all, **and 4 m**
  (12 m wide: 16). Of a ring: the whole width and 2 m. With less, the way out
  cuts through the way in. `gp-audit` measures it.
- 30 m of straight road before each shape (to see it coming) and 25 m after.
  A pad 15 to 25 m before a loop makes it a shout.
- A ring goes over the top and **down** below its start: it needs that much room
  beneath, or sky.
- A corkscrew takes at least 80 m for a turn. Turns are whole numbers. Positive
  goes up the right side first.
- Width 11 to 13 m in all (`left` and `right` 5.5 to 6.5). Wider roads cut into
  themselves at the top of a small loop: keep half the width below two thirds of
  the radius.

**Pipes** are entries in `rides`, laid over ordinary legs (which may bend and
climb as they like):

```ts
{ kind: 'mag', s0: 640, s1: 860, pipe: 7.5 }            // all the way round
{ kind: 'mag', s0: 320, s1: 500, pipe: 9, open: 170 }   // open at the top
{ kind: 'mag', s0: 320, s1: 500, pipe: 8, out: true }   // on its outside
```

- Radius 6.5 to 9. Below 6 four karts have no room and the lens hits the wall.
  Above 10 nobody bothers to go over the top.
- 150 to 250 m long (7 to 11 s). `ease` (24 m) at each end is where the flat road
  curls up; it counts as part of the stretch. Keep `left` and `right` between
  5.5 and 8 at the ends, and equal.
- Laterals are metres along the wall: the floor is 0, the ceiling is `Math.PI *
pipe` (23.6 for radius 7.5). Coins that wind round: `row(n, s, 4, (i) => i *
2.5)`; boxes in a hoop: `lanes: [-18, -12, -6, 0, 6, 12, 18]`.
- Bends push karts up the outer wall, which is the fun of it. Radius 70 to 120
  is good. `guide` 0 to 1 (0.45) steers for the driver.
- `out: true` is untried in a race; ask me before you build on it.

**Wall rides**: roll the road with `Plan.twist` (stations and degrees, positive
lifts the left side) and lay a mag ride over it.

```ts
twist: [[100, 0], [140, 78], [220, 78], [260, 0]],
rides: [{ kind: 'mag', s0: 100, s1: 260, guide: 1 }]
```

Take 40 m to roll 80 degrees. Raise `y` there by the half width, so that the low
edge does not cut into the ground. Works in bends and on straights.

**Rules on mag roads**

- Heights (`y`) of boxes and rings are metres **above the road there**, along the
  road's own up. On ordinary road they are heights in the world. Coins count from
  the road everywhere, apart from airspaces. Leave `y` out and boxes and coins
  float where karts pass.
- Pads, boxes, hazards, `ramps` and items work. Low hazards that a child can go
  round: one at a time, 40 m apart, never in the first or last 20 m. No glider,
  no water, no `decks`, `blocks`, forks or `updrafts` there.
- The road around needs `open` and `aloft` in `theme.spans` only where it hangs
  in the air **before or after** the mag stretch. Land under the stretch itself
  stays below its lowest point by itself.
- One mag stretch must not touch the next: 20 m of ordinary road between them.
- Do not start the lap or put a checkpoint of kind `arm` or `lap` on one.

**How it looks.** Without a word from you it is drawn as a toy track. The theme
says otherwise with `mag(ride, stage)`: return a `MagLook` (paint per cell, glow,
the back, `rim` along the open edges, `ribs` around it), or draw it yourself and
return `true`. The two mouths of a closed pipe are open edges: a `rim` gives them
a clean lip. `onMag(track, s, lateral, up)` (`packages/view/gp/mag.ts`) gives a
place on it with its three axes, for lamps, arches and signs.

### Cables: `rail`

```ts
{
  kind: 'rail', s0: 900, s1: 1140,
  lines: [
    { at: [[900, -6, 1], [960, -6, 5], [1140, -6, 1.5]], gaps: [[1010, 1020]] },
    { at: [[900, -2, 1], [1140, -2, 1.5]] },
    { at: [[900, 2, 1], [1140, 2, 1.5]] },
    { at: [[900, 6, 1], [960, 6, 5], [1140, 6, 1.5]] },
  ],
  snags: [{ s: 985, line: 1 }],
}
```

Points on a line are `[station, metres right, metres above the road]`, joined by a
smooth curve. Karts snap to the nearest line, steer to hop to the next (0.35 s;
holding on goes further), and leave the end with a jump and a boost. 26 m/s on
average, 29 at most, stick forward leans in for more.

- Lines 3.5 to 4.5 m apart. Below 3 karts overlap, above 5.5 a hop looks odd.
- Three to five lines, 150 to 260 m (6 to 10 s).
- Gaps of 6 to 14 m, snags 1 to 2 m; **the next line must be free** 10 m before to
  10 m after. At least 25 m between two things to dodge on the same line. Nobody
  falls: whoever misses a gap hops over it and loses a little speed.
- Coins and boxes: leave `y` out, and they float over the cable that is within
  1.6 m of their lateral, and over a gap at the height of the hop. Rows of 5 or
  6 on one line, the next row on the neighbour: that teaches hopping.
- `lap0` and `lap1` on a line or a snag: only there on these laps of the leader.
  Nothing draws those for you: they are the theme's, as their opening is a show.
- `fly: 38`: the first 38 m are a leap through the air, from a roof onto the
  cables. All karts fly the arc that `at` draws, spin on the way, may slide over
  to another cable, and come down with a hard clank and a boost.
- The road (its `y`) still runs underneath as the base of the heights. If nobody
  should see it, give the theme a span with `body: 'none', open: true, aloft: true`
  and the course `wall: 'none'` there.
- Start: lines should come to within 1 to 1.5 m of the road, or below the edge
  that karts leap from. `leap` (7) is the speed upwards at the end; land them on
  40 m of straight road.
- Karts bump each other here too. Whoever hops onto a taken cable throws its owner
  on to the next one, or takes a little speed where there is no next one. Whoever
  runs into a slower kart sends it over. Then both have peace for 0.7 s.
  Slipstreams work along a cable.
- **Cables beside a road** that one may leave alone: `board: 'air'`, a ramp (vy 8
  to 9) whose lip is 4 to 10 m before the start, lines 1.5 to 2.5 m up at the
  edge of the road. Only those who jump on are caught, within 2.4 m to a side.
  About four in ten computer drivers take the ramp.

The theme's `cables(ride, stage)` returns a `CableLook` (colours, twin cables,
posts, your own snag) or draws them and returns `true`; `onLine(track, line, s,
side, up)` in `packages/view/gp/cables.ts` gives places along one.

### The audit

`gp-audit` knows all of this: roll per metre, bends too tight for the width, room
over every road whatever way is up, the way from one stretch to the next, cables
without a way round what is in the way, and pickups where nobody passes. Its
races tell how fast karts are on each ride and how long.

### Numbers in the simulation

`k.flat` is set for a kart on a mag road and `k.ride` is the index of the ride it
is on. Speed over the ground is `paceOf(k)` from `packages/gp`, never
`Math.hypot(k.vx, k.vz)`: going up a loop that is nearly 0. Events: `enter` and
`exit` (a: index in RIDE_KINDS), `clank` (snaps to a line), `swap` (hops).

`packages/gp/courses/lab2.ts` has all of what follows on one lap. Several rides may
overlap: a `trough` or `gravity` changes the road, while `ball`, `cannon` and `rail`
take over the kart.

### In a ball: `ball` and `trough`

```ts
rides: [
  { kind: 'ball', s0: 96, s1: 470 },
  // How far each edge stands up, as a number or as [station, metres].
  { kind: 'trough', s0: 104, s1: 246, left: [[104, 2.6], [150, 6]], right: 3 },
  { kind: 'trough', s0: 306, s1: 466, left: 5.5, right: 5.5, flat: 1 },
],
crates: crates([...crateRow(178, 1, 4)]), // station, lateral, how many
hazards: hazards([{ kind: 'bumper', look: 'post', s: 150, lat: -2.5, r: 0.9, power: 7 }]),
blocks: [{ s0: 248, s1: 306, lat0: 3.4, lat1: 4.6, look: 'divider' }],
```

- The kart is packed at `s0` and squeezed out at `s1` with `boost` seconds of
  boost. A ball is 3.8 m across. It rolls by itself, faster downhill; the stick
  leans it, it swings, climbs walls and bounces.
- **Slope** 8 to 14% on average, up to 55% in a short drop. 370 m that fall 47 m
  take 14 s, about 26 m/s, up to 36. Below 3% it is dull.
- **Width** 8 m to each side in a trough, 11 or 12 where posts or chutes stand.
  A chute needs 6 m between its walls, 7 to feel good. Three or four balls side
  by side is where the fun is, so do not go far beyond 24 m.
- **Trough**: an edge of 2.5 m is a gutter, 5 to 6.5 m on 8 m of width is a
  half-pipe. Raise the outside of a bend more than the inside. Balls and karts
  that reach the lip fast fly up over it, turn, and come back down: leave 8 m of
  air above. No bank needed: set `flat` in the plan over the whole run. Shoulders
  0, walls on. It also works for karts without a ball.
- **Bends** of radius 38 to 55 feel best. S-bends swing the balls up one wall and
  then the other. 40 to 60 m from one bend to the next.
- **Crates** burst, give a coin at times and come back after 12 s. They never
  stop anybody. A ramp works: put it _before_ the road falls away.
- Posts are `bumper` hazards. Leave 4 m beside each for a ball to pass.
- The road is drawn from the walls down by itself, in the paint of your `look`.
  Rails stand on the lip. Verges start from the flat edge, so give a flume a
  `span` or a low verge.
- Your own skin of the ball: colour only for now (`look` is passed on).

### Thrown: `cannon`

```ts
{ kind: 'cannon', s0: 520, s1: 720, seconds: 3.4, up: 26, hold: 0.45,
  style: 'tumble', pace: 'hit', rings: [[0.35, -3], [0.55, 2], [0.75, 0]] }
```

- From `s0` to `s1` in `seconds`, whatever anybody does. The road between them is
  not driven on: mark it `GP_ZONE.fall` with `wall: 'none'`, and give the theme a
  span `{ s0: s0 + 4, s1: s1 - 6, open: true }` so that it is not drawn. Its
  stations still count for ranking, so its length along the lap must be about
  the length of the flight over the ground.
- The flight follows the road's plan and the straight line between the heights
  of both ends, plus an arc of `up` metres. So it may climb 300 m: lay the pins
  up there. It may bend, gently.
- `climb` shapes a flight between two heights: `'ease'` leaves and arrives level,
  `'road'` stays as far above the pins as `up` says, and `[[0.3, 0.6], [0.7, 0.95]]`
  goes through points (share of the way, share of the height). On the way down
  use one of them, or it ends in a dive.
- `pace: 'hit'` starts at full speed (a bat), `'rocket'` starts slowly, `'fall'`
  gathers speed and brakes over the last quarter. `tilt: 25` holds the nose up,
  belly to the wind, and `shake: 0.05` rattles the kart.
  `style`: `tumble` head over heels, `nose` first, or `sit`.
- 50 to 90 m/s and 2.5 to 4.5 s feel great; the camera opens up by itself.
  `hold` is the wait in the barrel: 0.3 to 0.6 s, for the wind-up of whatever
  throws you. The event `launch` comes when it goes off. In a role,
  `f.boarded?.(i)` is the time since somebody last got into ride `i`, in seconds:
  a batter swings so that he hits at `hold`.
- The stick picks the lane within the road's width (`spread`), at up to 15 m/s
  sideways. **A flight is a race too**, so give everybody something to steer for:
  - `rings: [[u, lateral, radius, worth], ...]` (radius 3.4 and worth 1 as they
    come). A ring wins 0.12 s for each point of its worth, a coin, and a longer
    boost after the landing. Put a small one worth 3 (radius 1.6 to 2, drawn in
    all colours) 5 to 7 m to the side of a wide one at the same `u`: the brave
    go for it. Three or four sets between 0.25 and 0.9, 0.15 apart.
  - `debris: [{ u, lat, r, sway, every, lap0, look, cheer, ouch }]` hangs in the
    way or sways. Who hits it spins once, loses 0.3 s and a ring. Who misses it by
    less than 0.8 m is paid as for a ring. Keep it 0.08 away from rings, and
    leave 4 m free on one side. Draw it with `theme.toys.debris(d)`, or put
    your own there with `debrisAt(track, ride, i, tick, lap, out)`.
  - Close behind somebody a kart is sucked along.
  - Measured over 4.8 s with three sets and three things in the way: 4.5 s for hard
    drivers, 4.7 normal, 4.9 easy, 5.1 for a phone that is put down (4.7 with
    steering help). When all four fly, somebody
    overtakes about every second time.
- Land on 30 m of straight, clear road. No boxes or hazards in the first 15 m.
- `flightPlace(track, cannon, u, lateral, out)` in `rides/cannon.ts` gives any
  place of the flight, for scenery to fly past: that is what makes it look fast.

### Little gravity: `gravity`

```ts
{ kind: 'gravity', s0: 745, s1: 965, g: 0.3 }
```

- `g` is the share of the usual weight: 0.3 for a space station, 0.16 for the
  moon. It fades in and out over 10 m, and works on `mag` roads too, also on
  the outside of a ring.
- In the air the stick moves the kart across, leaning back holds it up and
  leaning forward brings it down. It always lands softly. Flips turn slowly.
- Any leap over 0.75 s pays a boost that grows with the time, up to 2 s, and
  sends `float`.
- A ramp with `vy: 11` at 0.3 gives 3 s and 85 m of flight, 7 m high. `vy: 8`
  gives 2 s and 55 m. Without a ramp any crest lets go of the kart, which is
  fine. Put 100 m between ramps, and nothing on the ground right after them.
  Coins and rings up there want `y`.
- `flicker: { every: 14, run: 1.2, lap0: 3 }` lets gravity fail now and then, for
  everybody at once, after a warning. Karts lift off gently. `flickerOf(ride,
tick, lap)` is 1 while it lasts and counts up before: use it for lamps.
- Karts fly further than anywhere else, so keep walls on the road, or bends
  above radius 60.

### Loose balls and goals

```ts
balls: looseBalls([{ s: 1052, lateral: -6, s0: 1014, s1: 1130 }]), // and more
goals: goalsOf([{ s: 1098, lateral: -7, wide: 8, keeper: 'keeper' }]),
```

- Real balls: they roll, hop, bounce off walls, posts and each other. A kart
  shoots one by driving into it. Karts drive through goals and keepers. A shot bends towards the goal that it nearly
  hits, more so with steering help. Whoever touched it last scores: three coins
  (`coins`), 1.6 s of boost (`boost`), event `goal`.
- `s0` and `s1` are its pen, which it never leaves. It comes back after a goal,
  or some seconds after it was forgotten. Nobody can get stuck on one.
- A ball is 2.2 m across (`r: 1.1`), and looks giant at 1.6. `loft: 0` keeps it on
  the ground, `mass` makes it lazier.
- **Pitch**: 26 to 34 m wide and 100 to 140 m long, straight. Balls 25 m in, goals
  35 to 55 m beyond the first balls, 8 m wide, with 6 m of free road beside or
  between them for those who do not care. Three balls for one pass of four karts
  give one goal every three passes; put out five or six, and more on lap 3
  (`lap0: 3`).
- `keeper` is the name of who stands there. It stops about half of the shots.
  `pace` (2.3 m/s) makes it better or worse.
- `theme.toys` takes your own shapes for `ball`, `goal`, `keeper` and `crate`.

### Pinball: `flipper` and `bumper`

They are hazards, so write them with `hazards()`:

```ts
{ kind: 'bumper', s: 1212, lat: 0 },
{ kind: 'bumper', s: 1266, lat: 0, wide: 9, every: 4 }, // to and fro
{ kind: 'flipper', s: 1236, lat: -10.5, side: -1, every: 1.5 },
{ kind: 'flipper', s: 1236, lat: 10.5, side: 1, every: 1.5 },
```

- A **bumper** kicks a kart aside at 9 m/s (`power`) and a little onward, never
  back. `r: 1.3`. Groups of three in a triangle, 12 m from row to row and 7 m
  apart, keep karts bouncing. 5 m between two for a clean line through.
- A **flipper** turns about its pin at `lat`, `side` -1 at the left edge and 1 at
  the right, `len` 5.5 m. It strikes every `every` seconds and throws karts
  forward and across at 32 m/s. At rest it only shoves them aside. **Leave out
  `every`**, and it waits drawn back and strikes whoever touches it, which small
  children like best. Call `swingFlipper(o, p, f, len)` in `play` if you bring
  your own shape for that. Computer drivers aim for flippers about two times
  out of three. Two of them with 9 m between their tips make a gate
  that is worth aiming for. Keep 60 m clear beyond it.
- Events `flipper` and `bumper` carry the hazard's id. In a role, `f.struck?.(p.id)`
  goes from 1 to 0 after every hit: use it for flashes. `flipperRole(len, colors)`
  and `bumperRole(r, colors)` in `packages/view/gp/pinball.ts` are plain ones.
- They work in a trough and on a `mag` road.

### Toy size

`fittings.small: [{ s0, s1 }]` says where karts are the size of toys. Nothing
changes in how they drive: the theme builds a bigger world there. At each end
they get a zap (`shrink`, `grow`), and in between the camera sits lower and looks
up. A stretch with `s1 < s0` runs over the start line. Hide the seam behind a door, a pipe or a flash, and build the world 8 to 12
times as big. `smallAt(track, s)` tells the scenery.

## Hazards

`packages/gp/types.ts` lists the kinds under `GpMobKind`, and `mobs.ts` says
which fields each reads. Give each one a `look`, and your cast draws that look.
Write them with `hazards()` from `mobs.ts`, which counts in seconds:

```ts
hazards: hazards([
  { kind: 'roll', look: 'orange', s: 420, s1: 260, every: 22, r: 2, bounce: 4 },
  { kind: 'patrol', look: 'keeper', s: 700, wide: 8, every: 4, lap0: 2 },
])
```

| Kind      | What it does                                                   | Usual effect |
| --------- | -------------------------------------------------------------- | ------------ |
| `cross`   | Crosses the road once per `every`                              | bump         |
| `roll`    | Rolls from `s` to `s1`, towards karts if `s1` is smaller       | bump         |
| `patrol`  | To and fro, across by `wide` or along to `s1`                  | bump         |
| `spinner` | A bar that turns once per `every`                              | bump         |
| `drop`    | Falls on its marker, then rests or rolls to `s1`               | bump         |
| `swim`    | Crosses the water, or swims to `s1`                            | bump         |
| `swoop`   | Dives across the road or a flight, or along to `s1`            | takes coins  |
| `escort`  | Something huge that travels from `s` to `s1`                   | bump, tows   |
| `wind`    | Carries karts by `across` and `along` m/s between `s` and `s1` | none         |
| `zone`    | A patch from `s` to `s1` that changes `grip` and `pace`        | none         |
| `spring`  | Throws karts up                                                | launch       |
| `flipper` | A pinball flipper that throws karts on: see above              | throw        |
| `bumper`  | Round and springy: kicks karts aside                           | kick         |

- `fx` changes the effect of any of them. An `escort` with `fx: 'none'` is
  something to ride inside, such as a wave.
- **Stunt boosts** need no button: a `spring` or any `launch`, racing close to an
  `escort` (`draft` metres), and driving under a ball while it is up in a bounce.
- Nothing here can follow the leaders, because each phone works out every
  hazard from the clock alone. Time an `escort` so that it meets them.
- `every` must hold the warning and the whole journey, which is a quarter longer
  on Picnic. The audit checks that. Leave `every` out for things that never go
  away.
- In flights and in water give an absolute height `y`.

- Everything is fair: it is visible or announced 1.2 seconds ahead, it leaves a
  way past, and it bumps, slows or launches. Save `spin` for two or three.
- Let them talk: `cheer` is shown to a driver who makes a stunt of one ("Home
  run!") and `ouch` to a driver who runs into one ("Squeezed!"). Two or three
  words, funny, never mean.
- They must be alive: a personality, a wind-up, a reaction. A cow that chews and
  moos beats a box that slides.
- Use `lap0` and `lap1` so that the third lap is not the first lap again. They
  work on hazards, pads and rings. For a solid thing that stands there on some
  laps only, use a `patrol` with `wide: 0`.
- Aim for 8 to 12 hazards of 5 or more kinds, with quiet stretches between.

## The look

Renderer: see "Light, surfaces and glow" below.

- **Silhouettes first.** Every section needs a landmark that you can name from
  its outline alone, and that draws the eye down the road. Big and few beats
  small and many. Then fill the middle ground, then the foreground.
- **No empty ground.** From the driver's seat there must be a foreground (rail,
  verge, props), a middle ground (buildings, trees, crowds) and a backdrop
  (hills, skyline, sea) at every station and in every direction the chase camera
  looks. Walk the whole ride and fix each bare frame.
- **Colour.** Pick five or six hues for the course and one accent per section.
  Neighbouring surfaces differ in value, not only in hue. Road stays calm and
  readable, and hazards stand out against it.
- **Scale.** A kart is 1.9 m long and 1.3 m high. Doors are 2.2 m, a storey 3 m.
  Make landmarks 1.3 to 2 times too big: this is a toy world.
- **Motion everywhere**: flags (`sway`), crowds (`cheer`), traffic, birds, smoke,
  water, spinning signs.
- Nothing round has corners and nothing flat is bare: `KIND` gives each surface
  its material. Say what a thing is made of, always.
- **Round and crafted, like a good toy.** Shapes are smooth where they are round
  and have bevels where they are not: see "Making things look good". A facet that
  shows at 1280 by 720 is a fault. No photos.
- **Signs**: letters at least 0.8 m high to read at speed. The atlas holds 64
  slots of 512 by 128; `picture` draws murals, clocks, faces and posters with
  canvas code. Nothing smaller than a third of its slot.
- People come from `people.ts`: `person` for a crowd, `figure` for a part to play.
- **Budgets**: see "What it may cost" below. Phones get `far` versions and no
  small plants.
  Everything still is one mesh; everything that moves is a `Rig` with one call.
- Themes are downloaded one at a time, when their course opens. Code in the game
  must never import a theme by itself; tools and tests import
  `packages/view/gp/all`, which holds them all.
- `festive(stage)` adds the Christmas layer: strings of lights on buildings and
  palms or lanterns, wreaths, one great tree or local answer to one. It must be
  lovely at night.

## Making things look good

The pen makes shapes round and smooth by itself. What is left to you is form:
layers, edges, trim, and enough of it near the road. Judge from 1 m for whatever
stands within 6 m of the road, and from the driver's seat for the rest.

### What the pen does

- **Normals.** Faces that meet at less than `b.crease` degrees are shaded as one
  round skin: 48 as it comes, 30 for `rock`, 75 for open ground. Set 0 where every
  facet should show (a cut gem), 180 for a pillow. Set it back to `undefined`.
- **Sides.** `lathe`, `tube`, `ball`, `cone`, `hoop` and `pipe` get as many sides
  as their size and distance need. The number you pass is only for afar.
- **Bevels.** Every `box` and `plate` has rounded edges that fit its size.
  `b.bevel = 0.09` is a soft one, for bread or cushions; 0 is a knife; `undefined`
  is as it comes.
- `b.crisp = true` draws just what you asked for: no more sides and no bevels. For
  hundreds of tiny parts, such as spokes and buttons.
- `b.sheet(p, q, r)` is a triangle seen from both sides: cloth, sails, straw.
  Everything else is culled from behind, so mind the winding: `b.quad(a, b, c, d)`
  has `a b` along the near edge and `c d` along the far one, left to right.
- `const from = b.mark(); ...; b.soften(from)` rounds a shape that you made from
  corners of your own, with new triangles.
- `lump` with `KIND.leaf` grows a bush with leaves. With other kinds it is a rock,
  a cushion or a hill.

### What makes a model good

1. **Outline first.** Taper legs, flare feet, overhang roofs and lids. Nothing in
   the world is a plain box.
2. **Three sizes of detail.** The mass, its parts (frames, planks, panels), then
   trim (bolts, seams, handles). With only the first it looks unfinished.
3. **Things have thickness.** Boards end, cloth hangs in a curve and has a hem,
   glass sits inside a frame, posts stand on plates.
4. **Break the repeat.** Turn, stretch and tint neighbours by `hash(seed)`: 5 % in
   brightness, a few degrees, one plank that is newer.
5. **A kind for each material.** `KIND.gloss` for paint, `rubber`, `steel`,
   `fabric`, `planks`, `straw`: the same shape in the right one looks twice as good.
   `node tools/gp-props.mjs kinds` shows them.
6. Put a dark gap under and between things. `b.shade` and the last number of
   `b.vert` darken corners that light would not reach.

### Ready to use

| What                                     | How                                                                           |
| ---------------------------------------- | ----------------------------------------------------------------------------- |
| Trees, bushes, hedges, flowers, reeds    | `b.stamp(PLANTS.oak, { x, z, size, turn, hues })`                             |
| A crowd that cheers, standing or seated  | `person(b, seed, { x, y, z, turn, sits, who, shirt })`                        |
| Somebody with a job                      | `figure(b, { pose, hands, hat, shirt, apron, gloves, top })`                  |
| Cars at the kerb                         | `car(b, far, '#2f7fd0', 'beetle')`: also `sedan van pickup fifties`           |
| Bench, stall, umbrella, tyres, hay, lamp | `town.ts`                                                                     |
| Bungalow, one good window, boat, bunting | `town.ts`: `bungalow`, `sash`, `boat`, `bunting`                              |
| Rock, with moss on top                   | `b.kind = KIND.rock`, then `b.lump(color, x, y, z, rx, ry, rz, seed, 1, top)` |
| Grandstand, hot-air balloon              | `kit.ts`                                                                      |
| Barriers                                 | `style` of a `Rail`: `jersey board arrows guard pipes picket planks hedge`    |

`node tools/gp-props.mjs people|plants|cars|rails|town` shows them on a turntable.

- **`figure`** works in scenery and in models that move. `pose` is `stand wave
cheer hips hold none`. Or give `hands: [left, right]`, two points in metres in
  front of a grown-up on y = 0, and draw what they hold there: elbows bend to fit.
  Hands reach 0.48 m from the shoulders at 0.2, 1.36. `shirt: 'uniform'` brings
  braid, buttons, epaulettes and a belt. `hat` is one of `cap straw beanie shako
chef sailor hard`, painted with `hair`; `under` is the hair below it.
- Do not draw people, trees or cars of boxes yourself. If one is missing, add an
  outfit or a model there, and every course has it.

### Many of the same: stamps

Whatever stands somewhere more than about ten times should be a `Model`:

```ts
const crate: Model = {
  key: 'crate',
  size: 1.2, // metres from its foot to its furthest point
  hues: ['#c98d52', '#2f7fd0'], // what slots 1 and 2 stand for
  reach: [12, 30, 80, Infinity], // metres up to which each level is shown
  draw(b, level) {
    b.slot = 1 // painted with the stamp's own first hue; 0 is as given
    b.box('#ffffff', 0, 0.5, 0, 1, 1, 1)
  },
}
b.stamp(crate, { x: 3, z: 1, turn: 0.4, hues: ['#a9713f'] })
```

- One copy costs 64 bytes and no time to build, and all of a level are one draw.
  The same shape drawn into the plot costs its triangles again each time.
- Levels fade into each other. Aim for 1, 1/4, 1/12 and 1/50 of the triangles, and
  keep outline and colour the same. The last must still have a leafy or round edge.
- Stamp in `near` and `far` alike: a stamp picks its own level. Do not ask for
  `far` around it.
- `b.limb` marks arms and head, which the crowd shader moves. `b.cheer` hops.

### Near and far

- `far` in `stand(at, (b, far) => ...)` asks for the simple version of a whole
  model. It is drawn when its 40 m tile is far away, and always on phones. Leave out
  trim, keep the outline and the main colours, and use an eighth of the triangles.
- Hazards and everything else in `cast` switch at 70 m on High (nearer in a small
  pane), and within that always have their finest shape. Spend there: 5,000 to
  25,000 triangles for something that you nearly hit.
- **Rooms.** `theme.rooms` lists stretches from which only some of the scenery can be
  seen: inside a hall, under water, in a canyon. It is the cheapest gain there is.

### What it may cost

| On High                     | One view    | Four views together |
| --------------------------- | ----------- | ------------------- |
| Triangles, shadows included | 2.5 million | 5 million           |
| Draws                       | 500         | 1,500               |

- In the whole course, up to 1.7 million triangles of scenery drawn into the plot,
  without stamps. That is what building takes time for: each 100,000 take about 0.2 s
  of work in the build container, which should be less than half of that on a Mac.
- Medium leaves out the finest level of stamps. Phones start at the third and have
  half the leaves on far trees; keep them below 250,000 triangles in one view.
- **No step longer than 50 ms.** `plant`, `build`, `fixtures`, `cast` and the rest may
  be generators: `yield 'harvest'` after each building or 5,000 triangles. For a cast,
  `return yield* castSteps(track, phone, roles, idle)` pauses after each model.
- `node tools/gp-weigh.mjs <key>` gives draws, triangles and memory, and
  `gp-shoot.mjs <key> start --times 1` what took how long, with the longest steps.

- With three or four views `GpWorld.plan` takes some away by itself: plants change to
  the next level sooner, patterns fade nearer by, leaves sway less, half the loose bits
  and rain fall, and far scenery is paler. Karts, hazards and items keep all they have.
- `Sieve` in `world.ts` draws the outlines of scenery and stamps first, so that hidden
  leaves are never painted. A new vertex movement must be in both of its shaders.

Nothing here touches the race: no track, record or computer driver has to be run
again after a change to a shape. Look at it on the turntable, then on the course.

## Light, surfaces and glow

You get sun shadows, contact shade, mirrored surroundings, beams of light in
dusty air and a glow around bright things without asking. This is what you
choose.

### Skies

`sky.laps` holds a `LapSky` for each lap, and the weather blends between them in
five seconds. Start from `SKIES` in `skies.ts` and change what your place needs:

```ts
laps: [SKIES.noon, { ...SKIES.sunset, at: [262, 11] }, SKIES.frost]
```

Try one on any course with `--sky noon|sunset|night|frost` in `gp-shoot` and
`gp-props`.

| Field                 | What it does                             | Noon | Sunset | Night     | Frost     |
| --------------------- | ---------------------------------------- | ---- | ------ | --------- | --------- |
| `at[1]`, sun's height | Low is long shadows. Never below 10      | 48   | 14     | 34        | 42        |
| `sunPower`            | Sun, or moon                             | 2.5  | 2.7    | 1.15      | 1.5       |
| `hemiPower`           | Light in the shade                       | 1.75 | 1.6    | 0.95      | 1.1       |
| `night` (0)           | Lamps, windows, neon, stars and moon     | 0    | 0      | 1         | 1         |
| `frost` (0)           | White frost on what faces up             | 0    | 0      | 0         | 0.8       |
| `exposure` (1)        | Brightness of the finished picture       | 1    | 1.06   | 1.1       | 1.12      |
| `bloom` (1)           | Glare around what is very bright         | 1    | 1.2    | 1.35      | 1.4       |
| `saturation` (1.08)   | Strength of colour                       | 1.08 | 1.12   | 1.12      | 1.1       |
| `gain`, `lift`        | Tint of the bright and of the dark parts | none | none   | blue lift | cool both |

- `sun` is the colour of light, `hemiSky` of the shade, `hemiGround` of what the
  ground throws back up. Contrast between `sun` and `hemiSky` makes the mood.
- Dusk is `night: 0.4` to `0.6` on a sunset sky: lamps are on and the sky still
  burns. It is the prettiest light there is for neon.
- Keep a night readable: karts, road edge and hazards must show without lamps.
- `frost` turns grass, verges, leaves, roofs and ledges white from above, with a
  sparkle in lamp and moon light. Asphalt and dirt get a thin film. Windows,
  glowing things and places under a roof stay clear. It blends between laps, so a
  green orchard can freeze over on the last one: 0.4 is a touch, 0.8 is thick, 1
  is nearly snow. It works by day too, and gives any course a white Christmas.
- Rain and a low sun soften shadows on their own.
- `wet` (0 to 1) keeps streets wet without rain, `snow` (0 to 1) lets it snow, and
  `dust` (1) is how much the air shows of beams that fall into it: 0.3 for a
  clear morning, 2 for a barn or a smoky hall.
- Turn the sun so that the longest straight is lit from the side. With the sun
  behind the camera everything looks flat.
- The sky's `horizon` code may use `uNight`. Dim painted snow and white walls
  with it, and light painted windows.
- For fireworks in `horizon` call `fireworkAt(p, t, seed)`: `p` from where it
  bursts, `t` from 0 to 1. A rocket climbs, stars fly out with tails, sink and
  glitter. `themes/francisco/sky.ts` shows six at a time.
- For mountains in `horizon` call `cragAt(d, az, crest, lean, rock, snow, wood,
rough)` from `sky.ts`: ridges and spurs, broad fields of snow, forest at the foot
  and the light of the sun. `themes/falls/sky.ts` shows how. A flat triangle in one
  colour looks like cardboard beside the rest.

### Air of its own for a part of the lap

`sky.places` gives a stretch its own air: a tunnel, a fog bank, a cave, an orbit.
Each camera breathes the air of the place it is in, also with four on the screen.

```ts
sky: {
  laps,
  horizon,
  places: [
    { s0: 410, s1: 520, ease: 18, air: { fog: '#c9d6d8', near: 4, far: 70, dust: 2 } },
    { s0: 900, s1: 1180, air: (lap) => (lap === 3 ? { exposure: 1.2 } : {}) },
  ],
}
```

- `air` is any part of a `LapSky`, or a function of the lap. What it leaves out
  stays as the lap has it. The sun does not move with it.
- `ease` is over how many metres it comes and goes (12). For a climb through
  clouds give `share: (s, y) => 0..1` instead: `y` is the height of the lens.
- `apart: 'orbit'` marks a world of its own. In the sky's `horizon` code `uPlace`
  is then the share of it from 0 to 1, and `uEye` is the place of the lens.

### Lamps

```ts
const at = stage.site(320, 11)
stage.stand(at, (b, far) => streetLamp(b, far))
stage.lamp(at, '#ffc27a', 16) // colour, metres, power 1, 4 m up
stage.lamp(at, '#ff4fa3', 12, 1.8, 7) // neon: stronger, 7 m up
stage.lamps.add(x, y, z, '#ff9a3c', 9, 2) // anywhere
```

- Place them in `plant`, `build`, `fixtures` or `festive`, never later: all lamps
  are painted once into one map seen from above. A thousand cost what one does.
- They shine on ground, walls, karts, hazards, grass and water, in step with
  `night`. By day they are off, so they never spoil a noon lap.
- Light reaches `radius` metres sideways, and as far up and down (6 m at least).
  It throws no shadows and passes through walls: keep the radius of a lamp
  inside a building smaller than the building.
- `power`: 0.6 for a string of bulbs, 1 for a street lamp, 1.5 to 2 for neon and
  fires, 3 for a floodlight. Where lamps overlap their colours add up.
- One every 18 to 26 m along a road, on alternating sides, gives pools of light
  with dusk between them. Light all of it and it looks like day again. Weak light
  is held back and strong light is capped, so only the pools stand out.
- The finish gives `night` real blacks, more contrast and an eye that opens less.
  Do not add `lift` or `exposure` to make a night readable: add a lamp.
- Within some 40 m of the lens the finish lifts what no lamp reaches, and
  headlights spill to the sides, so a stretch without lamps can still be driven.
- A pale colour with `glow` becomes a paper lantern, bright in the middle and warm
  toward its rim. A strong colour becomes neon.
- On a stack of roads all light hangs between the lowest and highest lamp of the
  spot. Where a bridge and the road below both have lamps, use a small radius.
- Lamps cannot move. A moving light is a `glow` on its model. Only the karts
  have real headlights, and those light the road ahead of them at night.
- Signs dim at night unless their look has `lit: true` or a lamp is near.

### Near the lens

- Rivals leave the picture within a fifth of a second, seen through like glass,
  when they hide more than a tenth of it. Their shields, flames and rings go with
  them: set `shells.owner` or `decals.owner` to the seat while you add yours. The
  shield of somebody else is only a thin rim.
- Clouds of dust, blasts and rings fade out before they reach the lens. Never let
  something thin and wide hang there: it lies over the whole picture.
- Whatever has `sway` ends in a clean edge within some 2.8 m of the lens. Give it
  to leaves, flags and garlands beside the road, never to posts.
- Never dissolve a thing in a grid of dots. Fade it like `veiled` in `coat.ts`,
  its depth first and its colours once, or cut a clean hole like `peep`.

### Surfaces

Set `b.kind` before a shape. It gives the colour you paint a surface; shapes stay
as they are. `node tools/gp-props.mjs kinds` shows them all.

| `KIND`   | For                                              | Good to know                                                   |
| -------- | ------------------------------------------------ | -------------------------------------------------------------- |
| `road`   | Asphalt, concrete                                | Puddles come with rain                                         |
| `wet`    | Asphalt after rain, a city at night              | Mirrors sky, and lamps at night                                |
| `leaf`   | Meadow where flat, leaves where steep or swaying | Flat ground rolls smoothly. Grass grows on it near the road    |
| `snow`   | Snow and frost                                   | Rolls smoothly. Sparkles near the lens                         |
| `sand`   | Beach, desert, infields                          | Rolls smoothly. Ripples                                        |
| `rock`   | Cliffs; dirt and gravel where flat               |                                                                |
| `wood`   | Planks, trunks                                   | Grain runs along the longer way of the world, not of the board |
| `brick`  | Walls, paving                                    | Paint it the colour of the brick; mortar is added              |
| `tile`   | Pools, roofs, lacquered fronts                   | 0.7 m squares, shiny                                           |
| `stucco` | Plaster, adobe                                   |                                                                |
| `metal`  | Hangars, silos, containers, rails                | Panels 2.4 by 1.6 m                                            |
| `gloss`  | Cars, ships, aircraft, signs                     | Strong shine on flat colour. No seams                          |
| `glass`  | Windows, windscreens                             | See below                                                      |
| `foam`   | A strip where water meets sand                   | Moves. Paint it the colour of the water                        |
| `room`   | Inside a hall, a cabin or a shop                 | Its `glow` is the same by day and at night: about 0.4 on walls |
| `plain`  | Painted wood or metal, everything else           | Brushed paint, a little weathered                              |

These say more precisely what a thing is made of. Use them wherever they fit:

| `KIND`                       | What it is                                                              |
| ---------------------------- | ----------------------------------------------------------------------- |
| `concrete`, `plaster`        | Poured slabs with pores and cracks; smooth wall with trowel marks       |
| `dirt`, `lawn`               | Earth with pebbles; mown grass with stripes                             |
| `bark`, `planks`, `straw`    | Trunks; sawn boards with gaps and nails; thatch, hay, baskets           |
| `foliage`, `hedge`           | Single leaves that light shines through; a clipped mass of them         |
| `roof`                       | Rows of tiles with moss, along the slope                                |
| `fabric`, `carpet`, `rubber` | Woven cloth; pile; tyres, mats and bumpers                              |
| `cardboard`, `flute`, `tape` | Its flat face; its cut edge with the waves inside; shiny parcel tape    |
| `steel`, `chrome`, `foil`    | Brushed; polished, mirrors all round it; crumpled                       |
| `peel`, `candy`              | Citrus skin with pores, light comes through a little; sugar with a coat |
| `bulb`                       | A lamp of glass. `phase` below 0.5 breathes, above it blinks            |

- Paint greens as fresh as you like: all grass goes through `turfed` in `light.ts`,
  which makes it deeper and lays it out in patches, so that karts stand out.
- Each kind is a picture of 896 by 896 points that knows height, roughness and
  tint, laid on the best side of the shape in real metres. It mirrors, wears and
  gathers dirt by itself. Paint only the colour, and do not paint in shade.
- The pen has more than `kind`: `glow` (light of its own), `phase` (0 to 1, a die
  of its own for windows and bulbs), `sway` (metres it moves in the wind), `wet`
  (it stands in water: a tinted bed with nets of light, and a damp edge above).
- Hazards and other moving models take the same kinds: set `kind` on the `Bag` of
  each joint. The pattern stays put on the joint while it moves.

- **Windows**: `glass` mirrors the sky by day and shines in its painted colour at
  night, so paint it as it should look lit: `#ffd98a`, not blue. Set `b.phase` to
  a different number (0 to 1) for each window: about a quarter stay dark. Always
  put `b.phase = 0` back.
- Kinds are in world metres, so they line up across shapes and never stretch.
- `plot.turf` sets the grass that grows on flat `leaf` by the road: `density` (0
  for none, 1 usual), `height`, `tip` (straw `#e3cf7a`, frost `#dcecff`) and
  `flowers`. Change it in `plant`: `stage.plot.turf.density = 0.3`.

### The road's surface

`paint` gives a colour for each cell of the road: 2 m long, five across. The
renderer lays the rest over it, by the look's `kind` and the real racing line:
dark rubber and skid marks before bends, tar seams, concrete joints, planks,
ruts and pebbles, and grass or dust creeping in at the edges.

- Tones that are close to each other blend, so a little change from cell to cell
  gives soft patches. For a stripe, a check or an arrow use a clearly different
  colour, by at least 60 of 255 in one channel: it keeps its crisp edge.
- `worn` in a `Look` says how much of the wear shows: 1 as it comes, 0 for a
  road of water, ice or light. `flow: true` blends all its colours, as in a wave.

### Glow

- `b.glow` from 0 to 1 makes a colour shine by itself; put it back to 0 after.
  At night it is three times as strong. A lamp's bulb wants 1, a lit sign 0.5, a
  hot vent 0.8.
- Bloom starts where something is brighter than white. By day only the sun, its
  glints and `glow` near 1 get there; at night most glowing things do.
- Paint glowing things in strong colour (`#ff2f8f`, not `#ffb0d8`). Pale colours
  burn out to white, and strong ones keep their hue and tint the halo.
- Glow alone lights nothing around it. Neon needs `glow` for the tube **and** a
  `stage.lamp` for the wall and street. That pair is the whole trick.
- Small is fine: a 0.1 m tube reads from 60 m at night, because of its halo.

### Hazards, karts and moving things

Every `Rig` casts and receives shadows, takes light from lamps and has contact
shade. Its surfaces are those of the scenery: see `KIND`. A model without any
kind is lacquer (`gloss`).

A `Flock` (many copies of one small thing) does the same when it is given a
`Bag`. For a material of three's own, such as a picture on a box, call
`polished(material, { rough, metal, coat, through })` from `polish.ts` once: it
then has sun, shadow, lamps and mirrors. `through` lets the sun shine through
latex or paper.

### Water

`water.front(sheet, stage)` in the theme (or `behind`, for what
shows through the surface) lays water with `sheet.vert(x, y, z, u, v, FLOW.kind, foam)`,
joins rows with `sheet.grid(rows)` and ends each piece with `sheet.cut()`.
`sheet.flat(x0, z0, x1, z1, y)` is a whole pond. `u` and `v` are metres, and water
runs toward growing `u`. `foam` is 0 to 1.

| Kind           | For                                                                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `river`        | Anything deeper than a wheel: sea, river, pool. Draw the ground below it: it finds its own depth, clears toward the shore, foams there and mirrors what stands beside it. |
| `creek`        | Shallow and quick, over stones, down a slope of any kind.                                                                                                                 |
| `fall`, `veil` | Falling water, thick or torn thin: `u` metres down, `v` across. `sheet.drop(...)` makes one.                                                                              |
| `current`      | A see-through skin of water that races over a road or a wall.                                                                                                             |
| `barrel`       | The hollow of a breaking wave from inside: `u` metres along, `v` the angle round it. Use `BARREL_PANES` flat panes, or it shows corners.                                  |
| `swell`        | The back of that wave: `v` metres round it.                                                                                                                               |
| `mist`         | Fog that lies low.                                                                                                                                                        |

- One sheet per place: two that lie on each other look like glass on glass.
- A `river` that ends in the open needs ground above it at its edge, or its rim shows.
- Colours: `water: { shoal, basin }` in the theme, for shallow and for deep.
- `water.churn(stage)` names up to 8 places `{ x, z, r, power }` where something falls
  in: the water boils white there and rings run out.
- Karts leave wakes, spray and drops on the lens by themselves. Nets of light on
  the bed need `b.wet = 1` on the ground below.

### Effects

`fx(kit)` of a theme is called every frame. `kit` has the tools, and `effects.ts`
has whole effects to call with it. `at` and `way` are `{ x, y, z }`, `way` has
length one, `power` goes from 0 to 1, and `dt` is seconds:

| Call                                                              | What you get                                                   |
| ----------------------------------------------------------------- | -------------------------------------------------------------- |
| `grind(kit, at, way, power, dt)`                                  | Sparks of steel on steel                                       |
| `fountain(kit, at, { color, tall, wide, power }, dt)`             | A jet of juice or water that rains back down                   |
| `portal(kit, at, yaw, { color, wide, tall, power }, dt)`          | A swirling window with a burning rim                           |
| `plume(kit, at, way, power, dt, { color, size, vacuum, v })`      | Exhaust of a rocket that flies along `way`; longer in a void   |
| `plasma(kit, at, way, power, dt, { color, size, v })`             | Burning air round something that falls from the sky            |
| `floaters(kit, at, wide, dt, { colors, rate, size })`             | Bits that hang in the air without weight                       |
| `spindrift(kit, at, way, power, dt, wide)`                        | Spray that wind tears off a crest                              |
| `kit.flare(x, y, z, color, reach, power)`                         | Light on everything near, for this frame. Four at once         |
| `kit.heat(x, y, z, size, power)`                                  | Air that shimmers, for this frame                              |
| `kit.trails.draw(name, TRAIL.light, x, y, z, wide, color, alpha)` | A ribbon behind whatever has this name: also rubber, rut, foam |
| `kit.motes.burst(spec, n, x, y, z, speed, up)`                    | Loose bits: `motes.ts` has dozens of kinds                     |
| `buildBank(heaps, color, alpha)` in `particles.ts`                | Clouds that stand still and can be flown through               |

Loose bits cost nothing until they are drawn, and High has room for 16,000.
Throw them by the handful: the renderer adds small ones by itself.

### What things cost

| Thing                             | On High                                                  |
| --------------------------------- | -------------------------------------------------------- |
| Shadows of scenery                | One draw of all of it when the sun moves, else nothing   |
| Shadows of karts and hazards      | Each moving model near the camera is drawn once more     |
| Lamps, shade, clouds, surfaces    | The same for none or many. No draws, no triangles        |
| Loose bits, trails, rain          | One draw each, worked out on the graphics chip           |
| Grass                             | One draw, up to 9,000 tufts of 12 triangles in each pane |
| Finish: shade, beams, glow, grade | Some 16 small passes a pane, the same for every course   |

So triangles and moving models are yours to spend, within the budgets above, and
light is free. A phone gets lamps, glow and night, with plainer surfaces and no
shadows, bloom or grass: check `--quality low` once for each lap.

## Words

Plain, short and kind. First names only. Every course has at least fifteen signs
and jokes, most of them only found on the second or third race. No real
companies' logos or slogans; invent businesses. Places and streets are real.

## Done means

- `node tools/gp-audit.mjs <key>` has no errors, and every warning is answered.
- Computer drivers finish on all levels; Expert beats Standard beats Family; the
  lead changes; both ways of each split get used and pay about the same.
- `npx tsc --noEmit` and your tests pass; prettier has run.
- Ride filmstrips of laps 1, 2 and 3 every 30 m have no bare, broken, clipped,
  floating, flickering or unreadable frame.
- You would be proud to have your name on it.
