// Where things stand from the timber run to the leap.
import type { Steps } from '../../steps'
import { fan } from '../../kit'
import { reach } from '../../land'
import { type Bag, KIND } from '../../mesh'
import type { Site, Stage } from '../../stage'
import { car } from '../../town'
import {
  carver,
  beaverDam,
  burrow,
  cabin,
  campfire,
  canoe,
  cave,
  crookedShed,
  dock,
  feather,
  gnome,
  hangar,
  kennel,
  lantern,
  lookout,
  mine,
  picnic,
  research,
  ropeBridge,
  tent,
  treehouse,
  windsock,
  woodpile,
} from './camp'
import { BAYS } from './crag'
import { den } from './den'
import { POND } from './ground'
import {
  GOLD,
  longSign,
  RED,
  shopSign,
  spot,
  sub,
  WARN_LONG,
  WOOD_LONG,
} from './parts'

/** Steve and Mary live here, straight ahead of everyone on the trestle. */
export const CABIN = { x: 342, z: -57, yaw: 1.42 }

/** A point given in a building's own frame. */
export const from = (at: Site, x: number, y: number, z: number) => {
  const [c, s] = [Math.cos(at.yaw), Math.sin(at.yaw)]
  return {
    ...at,
    x: at.x + x * c - z * s,
    y: at.y + y,
    z: at.z + x * s + z * c,
  }
}

/** Lanterns by the road, on the ledges of the rock. */
function lanterns(
  stage: Stage,
  list: readonly (readonly [number, number, number?])[],
) {
  for (const [s, side, out = 1.1] of list) {
    const p = stage.sample(s)
    const lat = side * (reach(p, side) + out)
    const at = stage.onRoad(s, lat)
    const yaw = at.yaw + (side < 0 ? -Math.PI / 2 : Math.PI / 2)
    const place = { ...at, y: at.y + 0.3, yaw }
    stage.stand(place, lantern)
    stage.lamp(from(place, 0, 0, 1), '#ffc877', 19, 1.6, 3)
  }
}

export function* woodland(stage: Stage): Steps<void> {
  const letter = stage.letter.bind(stage)
  const wood = shopSign('#6d4329', '#ffeccb', '#caa06a')

  // ---- Timber run ----------------------------------------------------------
  const board = (s: number, side: number, text: string, w = 6.6, out = 1.9) => {
    const p = stage.sample(s)
    stage.notice(
      s,
      side * (reach(p, side) + out),
      text,
      w,
      w / 6.2,
      WOOD_LONG,
      3,
    )
  }
  board(192, -1, 'QUIET: TREES THINKING', 7)
  board(219, 1, 'MOSS: PLEASE KNOCK', 5.4, 0.5)
  board(326, -1, 'SQUIRRELS HAVE RIGHT OF WAY', 7.4)
  lanterns(stage, [
    [186, 1],
    [206, -1],
    [234, -1],
    [250, 1],
    [270, -1],
    [288, 1],
    [312, -1],
    [330, 1],
    [348, -1],
    [368, 1, 1.6],
    [388, -1, 1.6],
    [408, 1, 1.6],
  ])
  // Doors in the cedars that split the road.
  const isle = stage.track.blocks.filter((b) => b.look === 'cedar')
  isle.forEach((o) => {
    const lat = (o.lat0 + o.lat1) / 2
    for (let k = 0; k < 4; k++) {
      const s = o.s0 + 9 + (k * (o.s1 - o.s0 - 18)) / 3
      const at = stage.onRoad(s, lat)
      const trunk = { ...at, y: at.y + 0.7 }
      if (k % 2 === 0)
        stage.stand(trunk, (b, far) =>
          sub(b, 0, 0, 1.42, 0, () => burrow(b, [RED, '#2f7f6a'][k >> 1], far)),
        )
      else if (k === 1)
        letter(trunk, '2ND TALLEST TREE', 3.4, 1.35, 2.9, 0.85, wood)
      if (k % 2 === 0)
        stage.lamp(from(trunk, 0, 0, 2.6), '#ffc877', 8, 0.9, 1.6)
    }
  })
  yield 'doors'
  // A village in the treetops, with a bridge over the road.
  const left = stage.site(306, -16.5)
  const right = stage.site(306, 16.5)
  const deck = 13.4
  for (const [at, seed] of [
    [left, 3],
    [right, 6],
  ] as const) {
    stage.stand(at, (b, far) => treehouse(b, far, seed, deck - at.y))
    stage.lamp({ ...at, x: at.x, z: at.z }, '#ffc877', 13, 1, deck - at.y + 1.6)
  }
  const mid = stage.onRoad(306)
  stage.stand({ ...mid, y: 0 }, (b, far) =>
    ropeBridge(b, far, [-13.2, deck, 0], [13.2, deck, 0], 1.7),
  )
  letter(
    { ...mid, y: 0 },
    'NO SWINGING BEFORE NOON',
    deck - 0.9,
    0.95,
    7,
    1.12,
    WOOD_LONG,
  )
  yield 'timber run'

  // ---- Creek ------------------------------------------------------------------
  stage.notice(374, -10.6, 'BRIDGE OPENS 1987', 6.6, 1.06, WARN_LONG, 2.9)
  stage.stand(spot(stage, 212, -62, 0.2), (b, far) =>
    tent(b, far, '#ff8a3d', 1),
  )
  stage.stand(spot(stage, 219, -66, 0.1), (b, far) =>
    tent(b, far, '#2f7fd0', 2),
  )
  stage.stand(spot(stage, 214, -56, 0), (b, far) => campfire(b, far))
  stage.lamp(spot(stage, 214, -56), '#ff9a4a', 14, 1.4, 1.4)
  stage.stand(spot(stage, 221, -20, 0.6), picnic)
  stage.stand(
    spot(stage, 214, -17, 0.9, stage.land.height(214, -17) + 0.5),
    (b, far) => car(b, far, '#ff8a3d', 'fifties'),
    1.1,
  )
  yield 'creek'

  // ---- Steve and Mary's -----------------------------------------------------------
  const home = spot(stage, CABIN.x, CABIN.z, CABIN.yaw, 4.9)
  stage.stand(home, cabin, 1.15)
  letter(home, "STEVE & MARY'S", 6.1, 7.85, 7.2, 1.55, wood)
  stage.stand(from(home, 13.4, 0, 1), crookedShed, 1, -0.15)
  letter(
    from(home, 13.4, 0, 1),
    'STEVE BUILT THIS',
    3.4,
    2.6,
    5.4,
    0.9,
    WOOD_LONG,
  )
  letter(
    from(home, 13.4, 0, 1),
    'MARY FIXED IT',
    2.3,
    2.75,
    5.2,
    0.86,
    WOOD_LONG,
  )
  yield 'cabin'
  stage.stand(from(home, -10.6, -0.2, 5), kennel, 1.2, 0.3)
  letter(
    from(home, -10.6, -0.2, 5),
    'OTTO',
    2.6,
    1.55,
    2,
    0.6,
    shopSign('#c9402f'),
  )
  stage.stand(from(home, 9, -0.2, 6.6), woodpile, 1, -0.2)
  stage.close(from(home, 5.2, -0.3, 11.4), (b: Bag) => gnome(b), 1.3)
  stage.close(from(home, 6.2, -0.3, 11.9), (b: Bag) => gnome(b, '#36a657'), 1.1)
  stage.stand(
    from(home, -15, -0.2, 0),
    (b, far) => car(b, far, '#4f8fc0', 'pickup'),
    1.15,
    0.6,
  )
  stage.lamp(from(home, -3, 0, 9), '#ffcf8a', 17, 1.5, 3.4)
  stage.lamp(from(home, 4, 0, 9), '#ffcf8a', 15, 1.3, 3.4)
  stage.lamp(from(home, 13, 0, 5), '#ffcf8a', 9, 0.9, 3)
  yield 'yard'
  // Their own landing on the pond.
  stage.stand(spot(stage, 311, -69, 1.3, POND.y), dock)
  stage.lamp(spot(stage, 308, -68, 0, POND.y), '#ffcf8a', 13, 1.1, 2.6)
  stage.stand(spot(stage, 279, -76, 0.3, POND.y - 0.3), (b, far) =>
    beaverDam(b, far, 13),
  )
  letter(
    spot(stage, 279, -74, -0.95, POND.y),
    'DAM GOOD WORK',
    2.9,
    0,
    5,
    1.1,
    'wood',
  )
  stage.stand(
    spot(stage, 297, -66, 0.4, POND.y + 0.1),
    (b, far) => canoe(b, far, RED),
    1.1,
  )
  stage.notice(
    407,
    -10.6,
    'COOKIES: NEXT CABIN',
    7,
    1.12,
    longSign('#8f2440'),
    3,
  )
  stage.notice(500, 7.6, 'ELK CROSSING', 4, 1.15)
  // The fire look-out sees everything but the next bend.
  const post = spot(stage, 350, -80, 1.1)
  stage.stand(post, lookout)
  stage.lamp(post, '#ffcf8a', 18, 1.2, 12.6)
  yield 'cabin'

  // ---- Switchback -------------------------------------------------------------------
  for (const [n, model, text] of [
    [0, mine, 'MINE. NOT YOURS.'],
    [1, cave, 'B. FOOT. KNOCK LOUDLY.'],
  ] as const) {
    const bay = BAYS[n]
    const p = stage.sample(bay.s)
    const at = stage.onRoad(
      bay.s,
      bay.side * (reach(p, bay.side) + bay.deep - 0.2),
    )
    const place = { ...at, yaw: at.yaw - Math.PI / 2, y: at.y + 0.1 }
    stage.stand(place, model)
    letter(place, text, n ? 6 : 4.6, 0.9, 6.6, 1.06, WOOD_LONG)
    stage.lamp(from(place, 1, 0, 2.4), '#ffb45a', 11, 1.1, 2.6)
  }
  yield 'caves'
  yield* den(stage)
  const stall = stage.site(545, reach(stage.sample(545), 1) + 5.4)
  // His stage of planks keeps the smallest bear above the barrier.
  Object.assign(stall, { y: stall.p.y + 1.1 })
  stage.stand(stall, carver, 1.15)
  stage.lamp(from(stall, 0, 0, 3), '#ffcf8a', 13, 1.1, 3)
  letter(stall, 'BEARS $5. REAL ONES FREE.', 7.6, -2, 8.4, 1.36, WOOD_LONG, -1)
  stage.stand(stall, (b) => {
    b.kind = KIND.wood
    for (const x of [-4.6, 2.6]) b.box('#7a4a2c', x, 3.4, -2.2, 0.3, 9, 0.3)
    b.kind = KIND.plain
  })
  const lab = spot(stage, 379, 14.5, 2.2, 17.4)
  stage.stand(lab, research)
  letter(lab, 'BIGFOOT RESEARCH', 4.4, 2.9, 7.2, 1.2, longSign('#24503c'))
  letter(lab, '0 SIGHTINGS. 0!', 3.2, 3.2, 5.6, 0.92, WARN_LONG)
  // The side that they never look at.
  letter(
    { ...lab, yaw: lab.yaw + Math.PI / 2 },
    'NOTHING ESCAPES US',
    3.75,
    3.6,
    6,
    0.98,
    longSign('#24503c'),
  )
  stage.lamp(from(lab, 0, 0, 4), '#ffcf8a', 14, 1.2, 3)
  stage.stand(spot(stage, 371, 24, -1.2), (b, far) =>
    tent(b, far, '#ffc531', 3),
  )
  stage.stand(spot(stage, 377, 27, -2), (b, far) => tent(b, far, '#36a657', 4))
  stage.stand(spot(stage, 381, 22, 0), campfire)
  stage.lamp(spot(stage, 381, 22), '#ff9a4a', 13, 1.4, 1.4)
  stage.notice(576, 11.4, 'BIGFOOT XING', 4.6, 1.3)
  stage.notice(612, 14.6, 'HE’S BEHIND YOU', 6.6, 1.06, WARN_LONG)
  lanterns(stage, [
    [528, 1, 1.3],
    [556, 1, 1.3],
    [574, -1, 1],
    [616, -1, 1],
  ])
  yield 'switchback'

  // ---- The leap ------------------------------------------------------------------------
  const club = stage.site(626, 21)
  stage.stand(club, hangar)
  letter(club, 'GLIDER CLUB', 3.6, 3.3, 5, 1.15, shopSign('#24466b'))
  stage.stand(stage.site(644, 14), windsock)
  stage.notice(
    622,
    11.6,
    'DID YOU PACK WINGS?',
    7,
    1.12,
    longSign('#5b3a8f'),
    2.9,
  )
  stage.notice(637, 11.4, 'NO REFUNDS PAST HERE', 7, 1.12, WARN_LONG, 2.9)
  for (let i = 0; i < 6; i++)
    for (const side of [-1, 1]) {
      const s = 628 + i * 5
      const p = stage.sample(s)
      const at = stage.onRoad(s, side * (reach(p, side) + 0.7))
      stage.stand({ ...at, yaw: at.yaw + (side < 0 ? Math.PI : 0) }, (b, far) =>
        feather(
          b,
          far,
          [RED, GOLD, '#2f7fd0', '#36a657', '#7a55c4', '#ff8a3d'][i],
        ),
      )
      if (i % 2)
        stage.lamp(
          at,
          ['#ff8a6a', '#ffd98a', '#8fc0ff', '#8fffb0', '#c9a0ff', '#ffb27a'][i],
          10,
          1,
          3.4,
        )
    }
  for (let k = 0; k < 8; k++) {
    const q = stage.site(640 + k * 1.5, 12.4 + (k % 3) * 0.7)
    stage.stand({ ...q, y: Math.max(q.y, q.p.y - 0.6) }, (b, far) =>
      fan(b, 0, 0, 0, 640 + k * 3, far),
    )
  }
  yield 'leap'
}
