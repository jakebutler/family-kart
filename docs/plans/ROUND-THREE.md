# Round three: from 6 to 9.5

Jake played the deployed game on 24 December and gave it 6 out of 10. His words:

1. "Jojo is actually a cat. I was incorrect. She's still fat. She dark
   brown/black striped with a white belly and paws."
2. "We may have overcompensated on reducing triangles - the gameplay looks a bit
   low fidelity now, particularly some of the hazards. Improve the quality of
   the graphics (kart, course, characters)."
3. "The courses also feel a little repetitive. The different routes or
   combinations of things (e.g. big jump with flying into underwater) are
   basically the same with a different coat of paint. You can do better."
4. "The balloons level uses the old steering and needs to be updated with the
   new controller."
5. "I liked the different camera angles and following along experience after all
   of my balloons were popped."
6. "The one balloon level we have right now is pretty simple, small, and
   cramped. That's fine for one of the balloon levels. Create 2 additional ones.
   One should have some more maze like aspects where people bump into each other
   from around corners surprisingly. One should be very different from the other
   two (have portals that jump you between points in the level or some other
   cool mechanic like that)."

"Really dig deep and impress. 10x the refinement and fun of the game. Push the
limits of what the web app can handle. We're barely scratching the surface of
the horsepower we have available." Then: "keep iterating until you have a
9.5/10."

He is right. All six laps share one script (town, building, hill, a glide in
the middle, water, home), and a frame is about 40 draws and 200,000 triangles
on a machine that can take twenty times that.

**It must be ready on the evening of 24 December, California time.**

`SIX-GRAND-PRIX.md` still holds for who plays, tone, names, humour and no
drifting. Where it and this file disagree, this file wins. The feel of the
steering on ordinary road must not change.

---

## 1. Six courses, six ways to drive

The rule: **each way of moving belongs to one course.** Nobody else may use it.

| Course        | Its own thing                                                                                                                               | What it may no longer have                               |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Falls         | **Fly and dive**: the glider and the river                                                                                                  | nothing changes in the road                              |
| Lindsay       | **Roll**: karts packed inside giant oranges on a marble run; then an open grove where you pick your own way                                 | glider, swimming                                         |
| San Francisco | **Climb and grind**: hill jumps, the pagoda, then grind the cables of the Golden Gate Bridge                                                | swimming; the glide becomes a short leap onto the cables |
| Long Beach    | **Upside down**: a loop, a corkscrew, and all the way round inside the barrel of the wave                                                   | glider, swimming                                         |
| El Segundo    | **Space**: a rocket launch, low gravity in orbit, a fiery return                                                                            | glider, swimming, beach dive                             |
| Murrieta      | **Small and sporty**: shrunk to toy size at home, grown again for ball games with real balls, small again down the drain pipe and the creek | glider, swimming under water                             |

No two courses may have the same order of beats. Compare your lap with the five
others before you build it.

### Lindsay: Citrus Crossing GP

1. _Sweet Brier Avenue_, short, warm, home.
2. _Packing House_: belts, rollers and stamps as now, and then the **orange
   packer**: a machine that closes a giant orange round each kart with a wet
   thump.
3. _The Orange Run_ (350 to 420 m): a marble run down the irrigation flume and
   through the groves. You are in a see-through orange; it rolls, slides, bumps
   off walls and other oranges and picks up speed downhill. High banked bends, a
   half-pipe where you can ride up the walls, three chutes to choose from,
   bumper posts, crates to smash, a jump that skips a bend.
4. _The Juicer_: squeezes you out in a fountain of juice, with a boost.
5. _The Grove_ (300 m, up to 60 m wide): an open field of orange trees in rows.
   Any gap between trees is a road. Tractors, sprinklers, wind machines, a cow.
   Coins and pads tempt you along different lines. Frost and flames on lap 3.
6. _Hay Bounce_: over the rail crossing on trampolines of hay and canvas, back
   to town. On the last lap the water-tower orange rolls behind the leaders.

### San Francisco: Japantown GP

1. _Peace Plaza, Buchanan Mall_: as now, tighter and busier.
2. _The Hills_: three crests with huge air and cable cars. New: **a cable-car
   cable you can grind** along one side, over the traffic.
3. _Crooked Lane_, then the _Pagoda Climb_, as now.
4. _Roof Leap_: off the roof, a short flight, and you land **on the main cables
   of the Golden Gate Bridge**.
5. _The Golden Grind_ (about 250 m): four cables side by side. Steer to hop
   from one to the next, dodge gulls, workmen's lamps and gaps, take coins, dip
   to the deck and climb to the second tower. Sparks, wind, fog below.
6. _Fog Bridge_: jump down to the bridge deck among traffic in the fog, headlamps
   coming at you.
7. _Night Market_ and home. No pond dive: koi leap over the road instead.

### Long Beach: Retro Row GP

1. _Retro Row_.
2. _Cyclone Racer_: the lift hill, the drop through Jojo's mouth, then a **full
   vertical loop**, a **corkscrew**, and the banked bowl.
3. _Queen Mary_: the deck, the shuffleboard, off the bow.
4. _The Big One_ (about 250 m): straight into the barrel of the wave. It is a
   pipe: drive up the walls and over the ceiling, all the way round. Coins and
   boosts wind round it. Jojo surfs beside you.
5. _The Pike is a Pinball Machine_: the whole boardwalk is a table. Flippers
   that throw you forward, bumpers that light up and ring, ramps, a multiball on
   lap 3.
6. Back to the row.

### El Segundo: Jetstream Junction GP

1. _Main Street_, short.
2. _Baggage Claim_ with a carousel that turns.
3. _Aisle Be Back_: through the jumbo.
4. _Runway 25 Left_: race the departing jet, then the runway tips up into a
   **launch ramp**.
5. _Blast Off_: thrown to orbit in a few seconds. The sky turns black, the coast
   curves away below.
6. _The Ring_ (350 to 400 m): a space station that turns. Low gravity: jumps last
   three times as long, and stunts pay. Drive the outside of the ring, hop gaps
   between modules, solar panels, a lost suitcase in orbit, Captain Gil in a
   space suit.
7. _Re-entry_: down in a ball of fire, choose your line, onto the beach, past the
   bonfires and home.

### Murrieta: Rosemary Row GP

1. _The Living Room_: the karts are **toys**. Sofa cliffs, a toy train, building
   blocks, a coffee-table jump, out through the pet door.
2. _Rosemary Row_: **zap**, full size again. The street party.
3. _The Big Match_: an open pitch with **real balls**. Push, bump and shoot them.
   A goal pays whoever scored: siren, net, boost. The keeper dives.
4. _The Diamond_: the pitching machine, the bases, and the **giant bat** that
   hits you out of the park. You are the ball: tumbling, over the stands.
5. _The Drain_: zap, small again. Down a **drain pipe** you can drive all the way
   round, then _The Little Creek_: on the water, not under it. Rapids, lily pads
   that bounce, ducks as big as ships, a leaf that you ride.
6. _Bug's Life_: the lawn as a jungle: grass like trees, ants with crumbs, a
   snail that is in no hurry, a sprinkler storm.
7. _Cannonball!_: zap, off the diving board, over the pool, and home.

### Snoqualmie: Falls GP

The road stays. It is the course for flying and swimming, and now the only one.
Everything seen is remade to the new standard.

---

## 2. New ways to move

Built in `packages/gp/rides/`, one file for each. A course lists them in
`rides: GpRide[]`. Courses that have none must replay exactly as before.

- **`mag`**: the road holds karts to it whatever way it points. The course gives
  the frame (place and up) along it. Physics run on the unrolled road: metres
  along, metres across, metres above. With `pipe: radius` the road closes round,
  and lateral wraps. Helpers build a loop, a corkscrew, a pipe, a ring.
- **`rail`**: karts grind on one of several lines. Steering hops to the next.
  Nobody can fall off. Gaps and things in the way are jumped or dodged.
- **`ball`**: karts are inside a rolling ball: little grip, much swing, bouncy.
- **`trough`**: a cross-section that curves up at the sides, for flumes and
  half-pipes, with or without a ball.
- **`cannon`**: thrown from one place to another along an arc in a fixed time,
  with some say over where one lands.
- **`gravity`**: a stretch with less of it.
- **Loose balls** that karts push, with goals.
- Hazards **`flipper`** and **`bumper`**.

For each: computer drivers that use it well, steering help for small children,
no way to get stuck, a camera that shows it off without making anyone sick, the
right pose on phones, items that work or are put away, the audit, and tests.

---

## 3. The picture

Target: a modern console kart racer. The rubric for any picture at 1920x1080:

- **Nothing round has corners.** Oranges, tyres, heads, wheels, posts and
  boulders are smooth, also in outline.
- **Nothing flat is bare.** Every surface shows what it is made of up close:
  grain, weave, pores, joints, wear, dirt, edges that catch the light.
- **Edges are rounded.** Boxes have a bevel that takes a highlight.
- **Trees have leaves.** Nobody may see a green lump.
- **People look like people**, animals like animals: shaped heads, hands, hair,
  faces, clothes. No stacks of boxes.
- **Light is believable**: soft shade where things meet, light that bounces,
  reflections in paint and wet floors, sun through leaves, haze with depth.
- **Things move**: leaves, flags, water, crowds, machines with working parts.
- **Hazards are the best models on the course**, because they come closest.

Budgets on high quality, for an Apple silicon Mac at up to 4 megapixels:

|                                     | One view    | Four views |
| ----------------------------------- | ----------- | ---------- |
| Triangles a frame, shadows included | 2.5 million | 5 million  |
| Draw calls                          | 500         | 1,500      |
| Texture memory                      | 500 MB      | 500 MB     |

Spend them where the player looks. `medium` stays near today's cost, so the
governor has somewhere to go, but it must give up pixels and finish before it
gives up shapes. Phones keep `low` as it is or better. A course must still open
in about six seconds on an M1, with no step of the build over 50 ms.

Everything is made in code. No downloads from elsewhere, unless the licence is
CC0 and it is worth it.

---

## 4. Balloon Battle

A new battle engine with the steering, camera, stick, item and brake buttons of
the Grand Prix, and three arenas:

1. **Balloon Park**: today's little arena, made beautiful. Small on purpose.
2. **Jojo's Box Fort**: a maze. A living room at night, seen from kart height: a
   fort of cardboard boxes, crinkle tunnels, cat flaps that are secret doors,
   ramps to a second floor, walls that slide and change the maze. Blind corners
   everywhere. In the middle sleeps Jojo, enormous. Now and then she wakes up,
   and a great white paw comes through a hole in the box.
3. **The Mantelpiece**: four snow globes on a shelf above the fire, each with a
   home town inside: Snoqualmie, Lindsay, Long Beach and San Francisco. The only
   way between them is through **portals that you can see through**. Now and then
   somebody shakes a globe: everything in it floats, snow flies, gravity goes.

Keep what Jake liked: once your balloons are gone, the camera takes you along
with the ones still in it, from changing angles.

---

## 5. How we work

- One branch: `claude/hopeful-bardeen-87v7t3`. Work in your own worktree; merge
  that branch into yours before you start and often after. Commit early in small
  pieces. Do not push; Claude in the main session merges.
- Plain prose in comments, as in the code around it. `npx prettier --write` on
  what you touch. No model names in the repository.
- Four cores are shared by many. Picture tools wait for a turn by themselves.
  Run only the tests that concern you. Do not leave servers or browsers running.
- Judge your own pictures at 1920x1080, as if you had to find ten faults. Fix
  them. Do it again. Three rounds at the least. Then say honestly what mark out
  of ten you give it, and why it is not higher.

---

## 6. For whoever builds a course

You own `packages/gp/courses/<key>.ts`, `packages/view/gp/themes/<key>/`,
`tools/shots/<key>.ts`, `tools/props/<key>.ts`, `tests/gp-course-<key>.test.ts`
and your part of `COURSES.md`. Shared files belong to others: ask, or add what
you need in your own folder.

**Do not patch the old course. Lay a new road for the beats in section 1**, then
take over what was good in the old scenery and remake it. If a stretch would
fit any other course, it is not good enough.

Order of work, with a commit after each step:

1. **Read** `COURSE-KIT.md` (with "New ways to move" and "Making things look
   good" as they arrive), `packages/gp/courses/lab1.ts` and `lab2.ts` (every new
   way to move, at work), and your course as it is.
2. **Road** (first hour). Plan, map, audit, and thousands of simulated metres
   with computer drivers on all three levels and with simulated children. Numbers
   to hit: three laps in 2:40 to 3:20 for a good Standard driver, somebody passes
   somebody every 8 to 10 seconds, no dull stretch longer than 6 seconds, both
   ways of a split win about equally often, nobody stuck, ever.
3. **Block in** the big moments and drive the lap with the real camera. Would a
   ten-year-old shout? If a moment is not clear within one second at speed, make
   it bigger, slower to come, or simpler.
4. **Models.** Hazards first: they come closest, and Jake named them. Each has
   working parts, a warning you can read, a face or a joke, and three times the
   detail you think it needs.
5. **Place**: ground, trees, buildings, crowds, distance. Real leaves, shaped
   people, bevelled edges, worn surfaces, no flat walls. Fill the frame: near
   things, middle things, far things.
6. **Laps.** Lap 2 changes the light or the weather and what the hazards do. Lap
   3 opens or breaks something that changes the way you drive.
7. **Christmas**, family names, jokes, one secret, signs worth reading.
8. **Review** at 1920x1080, all laps, one view and four views. Write down the ten
   worst things, fix them, and do it again: at least three full rounds. Compare
   with the best console kart racer you know, not with last week's version.

Ground rules:

- Everything in section 1's third column is out. No glider and no swimming
  outside Snoqualmie.
- Three or more real choices of line per lap, each good for somebody.
- Pictures cost minutes here, and two jobs at a time is all the machine takes.
  Judge roads with `gp-audit`, `map` and simulations. Use `--size 960x540` for
  most rides, 1920x1080 for reviews, the turntable for models.
- Sections have names; music and sounds follow them. Tell `sound` your section
  keys once they are fixed.
- Merge `claude/hopeful-bardeen-87v7t3` into your branch at every step: shapes,
  materials, karts and engine keep improving under you.
- Tell the main session when the road is done (with the map picture and the
  numbers), when the first full look is done, and at the end.
