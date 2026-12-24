# Six Grand Prix: design brief

Five old circuits become full Grand Prix levels, to the standard of Snoqualmie
Falls GP or better. This is a Christmas present: it must be ready to play on
**Christmas morning, 25 December 2026**. The answers below come from Jake.

## Who and where

- Players: kids of 7 to 12, and adults who rarely play. Fun within 30 seconds
  of picking up a phone. Hazards bump, slow or launch; they seldom punish.
- Hardware: Apple silicon Mac, one TV (up to four panes), phones as pads.
  There is room for much richer graphics than Falls uses today.
- Tone: **wilder than Falls**. Recognisable places, impossible moments.
- Loved in Falls: flying and swimming, route choices, living hazards, tight
  racing. Every course needs all four.
- Disliked in Falls: drifting (another agent is **removing it entirely**), and
  places that look unfinished: flat hills, empty stretches, plain textures. Fix
  the look on all six courses, Falls included.

## Rules that follow

- **No drifting.** Do not design for it, teach it or name it. Every corner must
  be comfortable on steering alone. Do not edit `packages/gp/drift.ts` or the
  steering parts of `physics.ts`, `apps/pad` and `gp-hud.ts`; the other agent
  owns them.
- **Boosts come from the track and stunts**: pads, rings, jumps, tight lines
  through corners. No extra button.
- Roughly 3 laps of 1200 m, about 2:30 to 3:00.

## Track list

| Key | New name | Place | Replaces |
|---|---|---|---|
| `falls` | Snoqualmie Falls GP | Snoqualmie | Evergreen Rally |
| `lindsay` | Lindsay Citrus Crossing GP | Lindsay | Citrus Crossing |
| `francisco` | Japantown GP | San Francisco | Japantown Dash |
| `longbeach` | Retro Row GP | Long Beach | Retro Row |
| `segundo` | Jetstream Junction GP | El Segundo | Jetstream Junction |
| `rosemary` | Rosemary Row GP | Murrieta | Rosemary Run |

Snow Circuit stays as the short warm-up. The other old circuits go.

## Big moments

- **Lindsay.** Giant oranges spill from a truck and bounce down the hill at the
  karts. The last lap is a frost night: cold and dark, orchard heaters glowing,
  wind machines pushing karts sideways.
- **Japantown.** Spiral up a towering Peace Pagoda and glide off its roof above
  the fog and the Golden Gate Bridge. Steep San Francisco hills with huge air
  and cable cars crossing the road.
- **Long Beach.** Race across the deck of the Queen Mary, leap off the bow and
  swim the harbor among sea life. Ride inside a curling monster wave.
- **El Segundo.** Up the ramp and down the aisle of a jumbo jet, out through the
  nose. Race a departing jet down the runway, take off with it, glide over the
  beach and splash down.
- **Murrieta.** Start **out of the house** and head to the local sports park,
  with hazards from the fields: soccer (giant balls, goals, a keeper) and
  baseball (pitching machine, bases, a slide into home). Come back along the
  **little neighborhood creek**, which also works as a shortcut.

## Family on the signs

Jake approved first names in the public repository. Use them, and invent more
names and jokes to go with them. First names only.

| Course | Residents and friends |
|---|---|
| Snoqualmie | Steve and Mary (aunt and uncle); Otto, a playful little German shepherd |
| Lindsay | Bill and Carolyn (Mom and Dad) |
| San Francisco | Jake and Krista |
| Long Beach | Julia (sister); Jojo, the fat tabby |
| El Segundo | Steve and Mary |
| Murrieta | Jed, Theresa and the kids: Emerson, Eliza and Everlyn (nieces and nephew) |

Jokes are kind. Pets appear in person, not only on signs.

## Also in the present

- **Grand Prix Cup**: a tournament across different courses, with standings and
  a podium.
- **Time trials with ghosts** on the GP courses.
- **Holiday switch**, on by default in December: lights, wreaths, gift-wrapped
  item boxes, Santa hats, and local touches such as lit palms.
- **Drivers**: new outfits for the fox, rabbit, bear and dragon, and one new
  character tied to each course.
- Replays were not asked for on GP courses. Road trip stamps keep working if
  they come cheaply, because the course keys do not change.

## How it is built and checked

Build all five, reviewing harshly along the way, then show Jake. Send pictures
as each course comes together.
