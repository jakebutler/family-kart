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
- Respawns must be safe: use `noRespawn` over gaps.

## Hazards

`packages/gp/types.ts` lists the kinds under `GpMobKind`, and `mobs.ts` says
which fields each reads. Give each one a `look`, and your cast draws that look.

- Everything is fair: it is visible or announced 1.2 seconds ahead, it leaves a
  way past, and it bumps, slows or launches. Save `spin` for two or three.
- They must be alive: a personality, a wind-up, a reaction. A cow that chews and
  moos beats a box that slides.
- Use `lap0` and `lap1` so that the third lap is not the first lap again.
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
- `festive(stage)` adds the Christmas layer: strings of lights on buildings and
  palms or lanterns, wreaths, one great tree or local answer to one. It must be
  lovely at night.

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
