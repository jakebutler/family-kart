# Battles: room to play

Jake's words after playing them on 24 December: "the battles are really
difficult - overly so. they feel too cramped and i'm always bumping into walls
and obstacles. i never felt like i could actually target an opponent because of
this. the battles need to be iterated on significantly."

The players are children of 7 to 12 and grown-ups who rarely play, up to four
on one TV, each with a quarter of it. They steer with a phone. What counts is
that they see somebody, drive at them, and hit them, again and again.

The Grand Prix courses stay exactly as they are.

## What was wrong

- A kart at full speed needed a circle 17 m across to turn round. Lanes in the
  Box Fort were 8 m wide, and in Balloon Park something solid stood every 12 m.
- Shells flew exactly where the nose pointed.
- The computer drivers knew every way and aimed ahead of their targets. The
  "child" that the balance was tested with was one of them, only slower.

## What every arena must have

Numbers are for the ground that people really use, in metres.

1. **Room.** At least 14 between solid things that one drives between, or else
   they touch. No gap in between: a gap of 3 to 13 is a trap. Lanes of the maze
   are 14 or more. Doors, flaps, tunnels and portals are 9 wide or more, ramps
   and decks 10 or more.
2. **Few things, and big ones.** Three to six landmarks that everybody can name,
   rather than thirty bits. No posts, trunks, legs or lamps that stop a kart:
   whatever is thinner than 2 is scenery and gives way, or stands at the rim.
3. **Round.** Solid things are discs or have rounded ends, so that a kart slides
   off. No dead ends, no inside corners that catch a nose. Every place has at
   least two ways out.
4. **Sight.** What is solid but not tall is lower than 1.1, so that one sees who
   is behind it. Tall things are landmarks, and few.
5. **Falling is fun.** Off any edge one drops onto ground that is wide open.
6. **Boxes in the open**, in groups of two or three abreast, so that nobody has
   to aim for one. From anywhere the next group is less than 25 away.
7. **Somebody to hit.** Not so large that one drives about alone. The middle
   draws people in.

Boxes are taken from 3.2 m away, or 2.6 m with an item in hand. The new turning circle is about 10 m across at
full speed, and a kart that brakes and steers swings round on the spot.

## The three

- **Balloon Park** is the easy one: a round, open lawn, about 104 x 76. The
  bandstand turns in the middle, one broad bridge, the fountain that throws
  karts up, two gentle hills. Everybody sees everybody.
- **Jojo's Box Fort** is the maze where people meet round corners: about 105 x
  75, lanes 14 or wider, big blocks of cardboard with rounded corners, few of
  them. The surprise comes from the corners, not from lack of room. Jojo sleeps
  in a wide court in the middle.
- **The Mantelpiece** is the odd one: portals. Two snow globes instead of four,
  each about 74 to 80 across with two of the towns in it, so that the four of
  them meet all the time. Portals are wide, stand free with room before them,
  and also jump from one side of a globe to the other. Through a portal one can
  see and shoot.

## Aiming

`BattleDriver.aim` is the seat that a driver has in its sights, or -1, and
`aimT` says for how many ticks. The engine picks the target: in front, near
enough, in plain sight. Whoever throws something then hits what it aims at, more
or less: the shell flies ahead of the target and bends a little. The event
`lock` (`seat`, `a`: whom) comes when somebody gets into the sights of a driver
who holds something to throw.

The view draws a ring round whoever is aimed at, in the pane of the one who
aims. Arrows at the rim of the pane point to those who are out of the picture.

## How it is measured

`tools/battle-feel.ts` lets four "people" play who see only what is in their
pane, react a quarter of a second late, steer in steps and know no ways. It
prints for each arena: bumps a minute, the part of the time with somebody in
the picture, the longest search for somebody, hits for each throw, pops for
each person, and how they do against computer drivers.

    ./node_modules/.bin/esbuild tools/battle-feel.ts --bundle --platform=node | node - park

Goals for a person: fewer than 4 bumps a minute, somebody in the picture for
more than 60 % of the time (45 % in the maze), never alone for more than 8 s,
more than half of the aimed throws hit, and at least three pops a battle.

What came out for one person against three computer drivers on Standard, over 14
battles each. "Before" is the version of 24 December that Jake played.

| Arena           | Bumps a minute | Somebody in the picture | Pops a battle |
| --------------- | -------------- | ----------------------- | ------------- |
| Before, all     | 25 to 34       | 12 to 32 %              | 1.4 to 2.3    |
| Balloon Park    | 3              | 57 %                    | 8             |
| The Mantelpiece | 2              | 47 %                    | 8             |
| Jojo's Box Fort | 5              | 37 %                    | 7             |

What helped most, besides room: `turnRate` in `initBattle`. The numbers of a
Grand Prix capped it, so the best at handling turned worst. Four bumps out of
five came from people who turned back for somebody behind them and ran wide.
Rounder outer corners in the fort and computer drivers that seek out people who
are alone in the same room made no difference.

Children on Family drive with help. They push the stick all the way over to
somebody behind a wall and see the wall late, so the help (`wayRound` in
`packages/battle/drive.ts`) looks one second ahead along the way that the kart
really takes. It leaves the stick alone where that is free. Otherwise it goes
past the wall first, as near to what they want as it can, and where there is no
way past it slows down and turns. Two children against two computer drivers, 20
battles each:

| Arena           | Bumps a minute before | After |
| --------------- | --------------------- | ----- |
| Balloon Park    | 3.1                   | 0.1   |
| The Mantelpiece | 4.0                   | 0.8   |
| Jojo's Box Fort | 8.4                   | 0.2   |
