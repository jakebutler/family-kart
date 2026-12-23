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
node tools/gp-shoot.mjs <key> map ride    # from above, and as drivers see it
node tools/gp-shoot.mjs <key> ride:300-520:10 --lap 3
node tools/gp-shoot.mjs <key> look:320,14,3,5,20,0,2
node tools/gp-props.mjs <key> truck,cow   # models on a turntable, in seconds
node tools/gp-shoot.mjs <key> ride --sky frost   # any light: noon sunset night
node tools/gp-weigh.mjs <key>             # draws, triangles, memory, build time
```

Pictures go to `shots/`, which git ignores; use `--out` for elsewhere.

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
- Facets are the style. No smooth-shaded blobs, no photos, no noise textures.
- **Signs**: letters at least 0.8 m high to read at speed. The atlas holds 64
  slots of 512 by 128; `picture` draws murals, clocks, faces and posters with
  canvas code. Nothing smaller than a third of its slot.
- People have simple cheerful faces, as `fan` in `kit.ts` does.
- **Budgets** on High: scenery up to 450,000 triangles in the whole course, and
  180,000 in one view; 14 moving draw calls; `far` versions at a quarter of the
  near one's triangles or less. Phones get `far` versions and no small plants.
  Everything still is one mesh; everything that moves is a `Rig` with one call.
- Themes are downloaded one at a time, when their course opens. Code in the game
  must never import a theme by itself; tools and tests import
  `packages/view/gp/all`, which holds them all.
- `festive(stage)` adds the Christmas layer: strings of lights on buildings and
  palms or lanterns, wreaths, one great tree or local answer to one. It must be
  lovely at night.

## Light, surfaces and glow

You get sun shadows, soft shade in corners, reflections and a glow around bright
things without asking. This is what you choose.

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
- Turn the sun so that the longest straight is lit from the side. With the sun
  behind the camera everything looks flat.
- The sky's `horizon` code may use `uNight`. Dim painted snow and white walls
  with it, and light painted windows.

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
  with dusk between them. Light all of it and it looks like day again.
- On a stack of roads all light hangs between the lowest and highest lamp of the
  spot. Where a bridge and the road below both have lamps, use a small radius.
- Lamps cannot move. A moving light is a `glow` on its model. Only the karts
  have real headlights, and those light the road ahead of them at night.
- Signs dim at night unless their look has `lit: true` or a lamp is near.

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
| `plain`  | Everything else                                  | A soft sheen like toy paint                                    |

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

Every `Rig` casts and receives shadows, takes light from lamps and has a little
shine: `rig.shine.value` is 0.12 as it comes, 0.8 on karts. Raise it for cars,
trams and aircraft.

### What things cost

| Thing                             | On High                                                  |
| --------------------------------- | -------------------------------------------------------- |
| Shadows of scenery                | One draw of all of it when the sun moves, else nothing   |
| Shadows of karts and hazards      | Each moving model near the camera is drawn once more     |
| Lamps, shade, clouds, surfaces    | The same for none or many. No draws, no triangles        |
| Grass                             | One draw, up to 9,000 tufts of 12 triangles in each pane |
| Finish: glow, grade, smooth edges | 11 small passes a pane. The same for every course        |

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
