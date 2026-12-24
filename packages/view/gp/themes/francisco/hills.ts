import { JAPANTOWN } from '../../../../gp/courses/francisco'
import { pick } from '../../course'
import { reach } from '../../land'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, hang, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { car, crowd, streetLamp, stringLights } from '../../town'
import { strip, tower } from './draw'
import { mochiCat, person } from './festival'
import { cherry, hydrangea, pine } from './flora'
import { bareWalls, hut, pane, storeysOf, victorian } from './houses'
import { NEON } from './letters'
import { BRASS, CREAM, DUSK, GOLD, INK, PAPER, RED } from './palette'
import { shore } from './coast'

/** Where cable cars cross. */
export const CROSSINGS = [291, 347] as const
const HOME = { s: 214, lat: -22 }
const crossing = (s: number) => CROSSINGS.some((c) => Math.abs(s - c) < 9.5)

/** Row houses on one side, each a step higher than the last. */
function* row(
  stage: Stage,
  side: number,
  s0: number,
  s1: number,
  out: number,
  taken: [number, number][],
) {
  const c0 = tower(stage)
  for (let s = s0; s < s1; s += 2) {
    if (crossing(s)) continue
    const p = stage.sample(s)
    const lat = side * (reach(p, side) + out + 5)
    const at = stage.site(s, lat, p.y + 0.1)
    if (taken.some(([x, z]) => Math.hypot(x - at.x, z - at.z) < 7.7)) continue
    const near = stage.land.nearest(at.x, at.z)
    if (near.d < 6.5) continue
    if (Math.hypot(at.x - c0.x, at.z - c0.z) < 56) continue
    // With no neighbour before it, drivers see the wall on that side.
    const open = !taken.some(([x, z]) => Math.hypot(x - at.x, z - at.z) < 9.4)
    taken.push([at.x, at.z])
    const seed = s * 1.37 + side * 31
    stage.land.cast(at.x, at.z, 6, 6, 0.3)
    const c = CROSSINGS.find((c) => Math.abs(s - c) < 19)
    const sides = c ? Math.sign(s - c) * side : 0
    stage.stand(at, (b, far) => {
      victorian(b, far, seed, { sides })
      // Those who climb the tower look down on the backs of them all.
      const [dx, dz] = [c0.x - at.x, c0.z - at.z]
      const d = Math.hypot(dx, dz)
      const faces = (turn: number) => {
        const a = (turn * Math.PI) / 2 - at.yaw
        return d < 200 && (Math.sin(a) * dx + Math.cos(a) * dz) / d > 0.15
      }
      bareWalls(b, seed, storeysOf(seed), (turn) =>
        turn === 2
          ? faces(2)
          : !sides && ((open && turn === 2 - side) || faces(turn)),
      )
    })
    yield 'houses'
  }
}

/** Where the cable cars run: up on the right, and down beside the middle. */
const TRACKS = [6.4, -1.6]

/** Setts, two rails and a slot in which the cable hums. */
function* tracks(stage: Stage) {
  for (let s = 188; s < 408; s += 2) {
    if (s % 40 === 8) yield 'tracks'
    const [p, q] = [stage.sample(s), stage.sample(s + 2)]
    const painted = JAPANTOWN.crests.some((c) => s >= c - 10 && s < c)
    const [near, far] = stage.plot.at(s)
    for (const x of TRACKS) {
      const setts = pick(['#7d6f70', '#857678', '#76696c'], s * 0.7 + x)
      if (!painted)
        for (const b of [near, far])
          strip(b, p, q, [
            [x - 0.96, 0.024, setts, KIND.brick],
            [x + 0.96, 0.024, setts],
          ])
      for (const d of [-0.62, 0.62])
        strip(near, p, q, [
          [x + d - 0.055, 0.036, '#cdd5de', KIND.steel],
          [x + d + 0.055, 0.036, '#cdd5de'],
        ])
      strip(near, p, q, [
        [x - 0.05, 0.034, '#262a36', KIND.plain],
        [x + 0.05, 0.034, '#262a36'],
      ])
    }
  }
}

/** The street that crosses, flat, with rails and a slot for the cable. */
function crossStreet(stage: Stage, s: number) {
  const at = stage.onRoad(s)
  const l = reach(at.p, -1)
  const r = reach(at.p, 1)
  const long = 58
  stage.stand(at, (b, far) => {
    b.kind = KIND.road
    for (const [x, w] of [
      [-l - long / 2, long],
      [r + long / 2, long],
    ]) {
      b.box('#5d6374', x, -3.8, 0, w, 7.7, 8.4)
      b.kind = KIND.plain
      for (const z of [-4.6, 4.6]) b.box('#cfc7ba', x, -3.7, z, w, 7.9, 1)
      b.kind = KIND.road
    }
    // Rails right over the race track.
    b.kind = KIND.metal
    const wide = far ? 40 : long * 2 + l + r
    for (const z of [-0.75, 0.75])
      b.box('#d5dce4', (r - l) / 2, 0.06, z, wide, 0.07, 0.14)
    b.kind = KIND.plain
    b.box('#2b3145', (r - l) / 2, 0.045, 0, wide, 0.05, 0.12)
    if (far) return
    for (const x of [-l - 1.3, r + 1.3]) {
      // A bell on a post for each side.
      b.tube(INK, x, 0, 3.6, 0.14, x, 4.2, 3.6, 0.1, 6)
      b.kind = KIND.gloss
      b.cone(GOLD, x, 3.5, 3.6, 0.5, 0.7, 8, 0, 0.9)
      b.kind = KIND.plain
      b.glow = 0.7
      b.box('#ff4a3a', x, 4.4, 3.6, 0.42, 0.42, 0.42)
      b.glow = 0
    }
  })
  stage.lamp(stage.onRoad(s, r + 3), '#ffbf74', 15, 1.1, 5)
}

/** A round bay in the wall that drivers see first, with a pointed roof. */
function corner(b: Bag, far: boolean, y: number) {
  const [x, r] = [-3.7, 2.05]
  const sides = far ? 10 : 28
  const ring = (rows: [number, number][], color: string) =>
    lathe(b, color, x, 0, 0, rows, sides)
  b.kind = far ? KIND.plain : KIND.wood
  ring(
    [
      [0.5, 1.7],
      [r - 0.2, 2.5],
      [r, 2.8],
      [r, y + 2.7],
    ],
    '#7fcfc4',
  )
  b.kind = KIND.plain
  for (let k = 0; k < 4; k++) {
    const at = 4.3 + k * 3.2
    // A sill and a cornice run round every storey.
    for (const [dy, out] of [
      [-1.34, 0.16],
      [1.3, 0.12],
    ])
      ring(
        [
          [r - 0.05, at + dy - 0.14],
          [r + out, at + dy - 0.08],
          [r + out, at + dy + 0.08],
          [r - 0.05, at + dy + 0.14],
        ],
        PAPER,
      )
    for (let i = -2; i <= 2; i++) {
      const a = -Math.PI / 2 + i * 0.66
      if (far && i % 2) continue
      pane(
        b,
        far,
        x + Math.sin(a) * (r - 0.04),
        at,
        Math.cos(a) * (r - 0.04),
        far ? 1.3 : 0.86,
        1.9,
        PAPER,
        k * 7 + i + 3,
        a,
      )
    }
  }
  b.kind = KIND.roof
  ring(
    [
      [r + 0.75, y + 2.55],
      [r + 0.62, y + 2.95],
      [r * 0.72, y + 4.3],
      [r * 0.34, y + 6.2],
      [0.06, y + 8],
    ],
    '#a8503c',
  )
  b.kind = KIND.gloss
  if (!far) {
    ring(
      [
        [r + 0.5, y + 2.4],
        [r + 0.82, y + 2.5],
        [r + 0.76, y + 2.66],
      ],
      PAPER,
    )
    b.tube(GOLD, x, y + 7.8, 0, 0.07, x, y + 9.3, 0, 0.03, 8)
    ball(b, GOLD, x, y + 8.3, 0, 0.26, 0.26, 14, 9)
  }
  b.kind = KIND.plain
}

/** Home: a red door, a roof with a view, and two people who wave. */
export function home(b: Bag, far: boolean) {
  victorian(b, far, 5, {
    wall: '#7fcfc4',
    trim: PAPER,
    door: '#e02d22',
    tall: 3,
    top: 3,
    roof: '#8a5a46',
  })
  const y = 12.6
  corner(b, far, y)
  bareWalls(b, 5, 3, (turn) => turn === 3)
  b.kind = KIND.wood
  b.box('#c98d52', 0, y + 0.1, 0, 7.6, 0.2, 10.4)
  b.kind = KIND.plain
  // The red door is as big as it is dear.
  b.box(PAPER, 2.05, 2.7, 5.16, 2.1, 3.2, 0.1)
  b.kind = KIND.gloss
  b.box('#e02d22', 2.05, 2.6, 5.24, 1.6, 2.8, 0.14)
  b.kind = KIND.plain
  if (far) return
  b.box(GOLD, 2.6, 2.5, 5.36, 0.16, 0.16, 0.12)
  for (const z of [-5, 5.1]) b.box(PAPER, 0, y + 1, z, 7.6, 0.14, 0.14)
  for (const x of [-3.75, 3.75]) b.box(PAPER, x, y + 1, 0, 0.14, 0.14, 10.2)
  for (let i = 0; i < 6; i++)
    for (const z of [-5, 5.1])
      b.box(PAPER, -3.7 + i * 1.48, y + 0.5, z, 0.12, 1, 0.12)
  for (let i = 1; i < 6; i++)
    for (const x of [-3.75, 3.75])
      b.box(PAPER, x, y + 0.5, -5 + i * 1.7, 0.12, 1, 0.12)
  for (const [x, z] of [
    [-3.6, 5],
    [3.6, 5],
    [-3.6, -4.9],
    [3.6, -4.9],
  ])
    b.box(DUSK, x, y + 1.8, z, 0.12, 3.6, 0.12)
  const corners = [
    [-3.6, y + 3.5, 5],
    [3.6, y + 3.5, 5],
    [3.6, y + 3.5, -4.9],
    [-3.6, y + 3.5, -4.9],
  ] as const
  corners.forEach((c, i) =>
    stringLights(b, c, corners[(i + 1) % 4], {
      n: 9,
      colors: ['#ffc85a', '#ff8a4a'],
      size: 0.2,
    }),
  )
  person(b, -1.4, y + 0.2, 4, 2, '#2f7fd0', 1)
  person(b, 0.1, y + 0.2, 4.1, 9, '#e85a9a', 1)
}

/** Things on the roof that need a frame of their own. */
function roofTop(stage: Stage) {
  const p = stage.sample(HOME.s)
  const at = stage.site(HOME.s, HOME.lat, p.y + 0.1)
  const k = 1.25
  stage.stand(at, (b, far) => {
    b.place(at.x, at.y, at.z, at.yaw, k)
    home(b, far)
  })
  const put = (x: number, y: number, z: number) => {
    const c = Math.cos(at.yaw)
    const s = Math.sin(at.yaw)
    return {
      ...at,
      x: at.x + (x * c - z * s) * k,
      y: at.y + y * k,
      z: at.z + (x * s + z * c) * k,
    }
  }
  stage.close(put(2.4, 12.8, 3.4), (b) => {
    b.box('#c98d52', 0, 0.25, 0, 1.3, 0.5, 1.3)
    b.place(
      put(2.4, 12.8, 3.4).x,
      put(2.4, 12.8, 3.4).y + 0.5,
      put(2.4, 12.8, 3.4).z,
      at.yaw,
    )
    mochiCat(b, false, 0.42)
  })
  stage.close(put(-2.4, 12.8, 0), (b) => {
    // A telescope for looking at the bridge, and a grill.
    b.tube(DUSK, 0, 0, 0, 0.09, 0, 1.3, 0, 0.09, 5)
    b.tube(BRASS, -0.6, 1.1, 0, 0.2, 0.7, 1.7, 0, 0.13, 8)
    b.tube('#33304a', 2.4, 0, -2, 0.1, 2.4, 0.8, -2, 0.1, 4)
    b.kind = KIND.gloss
    b.tube(RED, 2.4, 0.8, -2, 0.5, 2.4, 1.2, -2, 0.62, 9)
    b.kind = KIND.plain
  })
  stage.letter(put(0, 0, 0), 'JAKE & KRISTA', 16.7, 6.95, 8.4, 1.4, NEON.gold)
  stage.lamp(put(0, 0, 0), '#ffc46a', 17, 1.6, 18)
  stage.lamp(put(1, 0, 8), '#ffb765', 11, 1.2, 4)
}

/** The town behind the front row: street after street of painted houses. */
function* backdrop(stage: Stage, taken: [number, number][]) {
  const { land } = stage
  const c = tower(stage)
  let seed = 11
  for (let x = land.x0 - 90; x < land.x1 + 120; x += 10.4) {
    yield 'town'
    for (let z = land.z0 - 80; z < land.z1 + 90; z += 15) {
      seed += 1.31
      const col = Math.round((x - land.x0) / 10.4)
      // Every seventh plot is a street.
      if (((col % 7) + 7) % 7 === 0) continue
      const px = x + hash(seed) * 1.6
      const pz = z + (hash(seed * 1.7) - 0.5) * 3
      if (shore(px, pz) > -20) continue
      if (Math.hypot(px - c.x, pz - c.z) < 58) continue
      const near = land.nearest(px, pz)
      const s = near.p.s
      if (near.d < 25 || near.d > 118) continue
      if (s > 0 && s < 92 && near.side > 0 && near.d < 44) continue
      if (s > 440 && s < 1240) continue
      if (taken.some(([a, b]) => Math.hypot(a - px, b - pz) < 10)) continue
      if (hash(seed * 2.9) < 0.1) continue
      // Front rows look at the road, the others down the hill.
      const yaw = Math.round(hash(seed * 3.7)) * Math.PI
      const y = Math.min(
        land.height(px, pz),
        land.height(px + 3, pz + 4),
        land.height(px - 3, pz - 4),
      )
      // Walls count when they look at the road, or up at the tower.
      const seen = (turn: number) => {
        const a = (turn * Math.PI) / 2 - yaw
        const [nx, nz] = [Math.sin(a), Math.cos(a)]
        const sees = (x: number, z: number) =>
          (nx * (x - px) + nz * (z - pz)) / Math.hypot(x - px, z - pz)
        return (
          [-70, -40, -14, 14].some((d) => {
            const p = stage.sample(s + d)
            return sees(p.x, p.z) > 0.12
          }) || sees(c.x, c.z) > 0.3
        )
      }
      stage.plot.at(s).forEach((b, level) => {
        if (level && hash(seed * 5.3) < 0.25) return
        b.place(px, y, pz, yaw)
        // Whoever stands close to the road has a real front.
        if (near.d < 52 && !level) {
          victorian(b, true, seed)
          bareWalls(b, seed, storeysOf(seed), seen)
        } else hut(b, level === 1 || near.d > 66, seed, seen)
        b.home()
      })
      if (hash(seed * 4.1) < 0.12)
        stage.lamp({ x: px + 5, y, z: pz + 7 }, '#ffb765', 13, 0.8, 5)
    }
  }
}

/** An airship with news for travellers. Its side, at +z, carries the letters. */
function airship(b: Bag, far: boolean) {
  const n = far ? 9 : 20
  b.kind = KIND.gloss
  const hull = (x: number) =>
    4.5 * Math.sqrt(Math.max(0, 1 - Math.abs(x / 13.6) ** 2.4))
  const step = far ? 5.4 : 2.72
  for (let x = -13.6; x < 13.5; x += step) {
    const k = Math.round(x / step)
    const tone = Math.abs(x + step / 2) > 10.6 ? RED : k % 2 ? PAPER : CREAM
    b.tube(tone, x, 0, 0, hull(x), x + step, 0, 0, hull(x + step), n, false)
  }
  for (const [y, z, a] of [
    [3.4, 0, 0],
    [-3.4, 0, 0],
    [0, 3.4, 1],
    [0, -3.4, 1],
  ])
    b.box(RED, 11.4, y, z, 3.6, a ? 0.3 : 4, a ? 4 : 0.3, { z: 0.12 })
  b.kind = KIND.plain
  b.box(INK, -1, -4.9, 0, 6, 1.5, 2.2)
  b.kind = KIND.glass
  b.phase = 0.8
  b.box('#ffd98a', -1, -4.8, 0, 5.2, 0.7, 2.3)
  b.phase = 0
  b.kind = KIND.plain
  if (far) return
  // The nose is a cat's, whiskers and all.
  for (const s of [-1, 1]) {
    b.cone(RED, -10.6, 2.4, s * 1.5, 1, 1.9, 4, 0.78, 1)
    for (const y of [-0.4, 0.5])
      b.tube(DUSK, -12.2, y, s * 1.6, 0.06, -13, y * 2, s * 4.4, 0.03, 3)
    b.box(DUSK, -12.5, 0.9, s * 1.35, 0.5, 0.8, 0.5)
  }
  ball(b, '#ff9fb4', -13.6, 0, 0, 0.5, 0.4, 8, 5)
  // It is tied to a roof, in case the fog comes back.
  pipe(b, DUSK, hang([-1, -5.4, 0], [15, -9, 3], 1.6, 8), 0.07, 3)
}

export function* plantHills(stage: Stage) {
  const tree = (
    s: number,
    lat: number,
    tall: number,
    kind: 'cherry' | 'pine',
  ) => {
    const at = stage.site(s, lat)
    // Not up through the floors of the tower.
    const c = tower(stage)
    if (Math.hypot(at.x - c.x, at.z - c.z) < 44) return
    stage.land.cast(at.x, at.z, 3.2, 4, 0.3)
    const seed = s * 0.31 + lat
    stage.stand(at, (b, far) =>
      (kind === 'pine' ? pine : cherry)(b, far, tall, seed),
    )
  }
  // Trees round the tower's foot, and up the bank beside the lane.
  for (const [s, lat, h] of [
    [418, -20, 9],
    [430, -24, 10],
    [444, -20, 8],
    [456, -26, 11],
    [468, -22, 9],
    [484, -16, 10],
    [500, -18, 9],
    [520, -17, 11],
    [538, -20, 9],
  ])
    tree(s, lat, h, s % 4 ? 'pine' : 'cherry')
  // Street trees, each in a square of earth between the parked cars.
  for (const [s, side] of [
    [193, 1],
    [207, 1],
    [219, 1],
    [243, 1],
    [258, 1],
    [271, 1],
    [241, -1],
    [255, -1],
    [313, 1],
    [331, 1],
    [367, 1],
    [380, 1],
    [394, 1],
  ]) {
    const p = stage.sample(s)
    const lat = side * (reach(p, side) + (s < 225 ? 3.6 : 2.6))
    const at = stage.site(s, lat, p.y + 0.16)
    stage.land.cast(at.x, at.z, 2.4, 3, 0.3)
    stage.stand(at, (b, far) => {
      cherry(b, far, 5.2 + hash(s) * 1.2, s * 0.7)
      b.kind = KIND.dirt
      b.box('#6a5140', 0, 0.02, 0, 1.5, 0.08, 1.5)
      if (far) return
      b.kind = KIND.concrete
      for (const k of [-1, 1]) {
        b.box('#a7a29c', k * 0.8, 0.06, 0, 0.14, 0.2, 1.74)
        b.box('#a7a29c', 0, 0.06, k * 0.8, 1.74, 0.2, 0.14)
      }
      b.kind = KIND.plain
    })
  }
  yield 'park'
  // Hydrangeas spill down both sides of the lane.
  for (let s = 414; s < 474; s += 2.6) {
    yield 'hydrangeas'
    for (const side of [-1, 1]) {
      const p = stage.sample(s)
      for (let k = 0; k < (side < 0 ? 3 : 2); k++) {
        // The last row hides behind the first two.
        if (k === 2 && Math.round(s / 2.6) % 2) continue
        const lat = side * (reach(p, side) + 1.6 + k * 2.2 + hash(s + k) * 0.8)
        const at = stage.site(s, lat)
        const seed = s * 1.3 + k * 7 + side
        stage.stand(at, (b, far) => {
          if (far && k !== 1) return
          hydrangea(b, far, (far ? 1.7 : 1.1) + hash(seed) * 0.5, seed)
        })
      }
    }
  }
}

/** What makes a ramp of the bed of a truck: wheels, lamps and a promise. */
function towTruck(stage: Stage) {
  const [S0, S1, L0, L1] = [246, 264, -10.4, -4.4]
  const mid = (L0 + L1) / 2
  const rise = (s: number) => ((s - S0) / (S1 - S0)) * 1.6
  for (const s of [255.5, 258.6, 261.7])
    stage.stand(stage.onRoad(s, mid), (b, far) => {
      const r = Math.min(0.62, rise(s) * 0.5 + 0.12)
      for (const e of [-1, 1]) {
        const x = (e * (L1 - L0)) / 2
        b.kind = KIND.rubber
        b.tube(
          '#2b2d38',
          x - e * 0.05,
          r,
          0,
          r,
          x + e * 0.36,
          r,
          0,
          r,
          far ? 8 : 22,
        )
        b.kind = KIND.steel
        b.tube(
          '#d9dde3',
          x + e * 0.3,
          r,
          0,
          r * 0.6,
          x + e * 0.4,
          r,
          0,
          r * 0.44,
          far ? 6 : 18,
        )
        b.kind = KIND.gloss
        b.box('#e2472d', x + e * 0.18, r * 2 + 0.12, 0, 0.5, 0.1, 1.7)
        b.kind = KIND.plain
      }
    })
  // Lamps that turn, at both corners of the far end.
  for (const lat of [L0 - 0.35, L1 + 0.35]) {
    const at = stage.onRoad(S1 - 0.4, lat)
    stage.stand(at, (b, far) => {
      b.kind = KIND.steel
      b.tube('#39435c', 0, 0, 0, 0.09, 0, 3.1, 0, 0.09, far ? 4 : 10)
      b.kind = KIND.gloss
      b.glow = 1
      ball(b, '#ffa21e', 0, 3.4, 0, 0.3, 0.36, far ? 6 : 16, far ? 4 : 10)
      b.glow = 0
      b.kind = KIND.plain
    })
    stage.lamp(at, '#ffa21e', 9, 1, 3.2)
  }
  // The board hangs high over the way up.
  const at = stage.onRoad(S0 - 1, mid)
  stage.stand(at, (b, far) => {
    b.kind = KIND.steel
    for (const x of [-3.5, 3.5])
      b.tube('#39435c', x, -0.2, 0, 0.13, x, 6.6, 0, 0.11, far ? 5 : 12)
    b.box('#39435c', 0, 6.5, 0, 7.2, 0.18, 0.18)
    b.kind = KIND.gloss
    b.box('#e2472d', 0, 5.5, 0, 6.6, 1.7, 0.16)
    b.kind = KIND.plain
    if (far) return
    // A hook as large as the promise.
    b.kind = KIND.steel
    pipe(
      b,
      '#c4ccd4',
      Array.from({ length: 12 }, (_, i): [number, number, number] => {
        const a = 1.4 - i * 0.42
        return [Math.cos(a) * 0.42, 7.6 + Math.sin(a) * 0.42, 0]
      }),
      0.1,
      8,
    )
    b.kind = KIND.plain
  })
  stage.letter(at, "JAKE'S TOWING: HOP ON", 5.5, 0.12, 6.3, 1.4, {
    back: '#ffc531',
    edge: DUSK,
    ink: DUSK,
    lit: true,
  })
}

export function* hills(stage: Stage) {
  const taken: [number, number][] = []
  const h = stage.site(HOME.s, HOME.lat)
  taken.push([h.x, h.z], [h.x + 3, h.z + 3])
  yield* row(stage, 1, 232, 410, 5.6, taken)
  yield* row(stage, 1, 414, 462, 7.4, taken)
  yield* row(stage, -1, 230, 410, 5.6, taken)
  yield* row(stage, -1, 414, 470, 9, taken)
  roofTop(stage)
  for (const s of CROSSINGS) crossStreet(stage, s)
  yield 'cross streets'
  yield* tracks(stage)
  yield* backdrop(stage, taken)
  // Beside the street, where everybody looks who climbs it, and clear of the tower.
  const ship = { ...stage.onRoad(334, -27), y: stage.sample(330).y + 25 }
  stage.stand(ship, airship)
  stage.signs.add(
    'FOG DELAY: 1 MINUTE OR 1 SUMMER',
    { back: INK, edge: GOLD, ink: CREAM, lit: true },
    ship.x - Math.sin(ship.yaw) * 4.7,
    ship.y,
    ship.z + Math.cos(ship.yaw) * 4.7,
    ship.yaw,
    18,
    3.6,
    false,
  )
  towTruck(stage)
  // Street lamps on alternating sides.
  let side = 1
  for (const s of [200, 222, 244, 284, 304, 338, 360, 398, 424, 448]) {
    const p = stage.sample(s)
    const at = stage.site(s, side * (reach(p, side) + 1.5), p.y)
    stage.stand(at, (b, far) => streetLamp(b, far, INK, 5.6, 1.6))
    stage.lamp(at, '#ffc27a', 18, 1.5, 5)
    side = -side
  }
  // Paper lamps on the wall lead down the lane, and in under the tower.
  for (let s = 422; s < 472; s += 7) {
    const at = stage.onRoad(s, 2.4)
    stage.stand({ ...at, y: at.y + 1.16 }, (b, far) => {
      if (!far) b.box(DUSK, 0, 0.06, 0, 0.8, 0.14, 0.8)
      b.glow = 0.5
      b.box('#ffe2a0', 0, 0.62, 0, 0.62, 1, 0.62)
      b.glow = 0
      b.box(DUSK, 0, 1.2, 0, 0.9, 0.16, 0.9)
      if (far) return
      for (const x of [-0.31, 0.31])
        for (const z of [-0.31, 0.31]) b.box(DUSK, x, 0.62, z, 0.07, 1, 0.07)
    })
    stage.lamp(at, '#ffc36a', 11, 1.2, 2)
  }
  // Wires from roof to roof.
  for (const s of [236, 276, 306, 366]) {
    const p = stage.sample(s)
    const w = reach(p, 1) + 7
    stage.close(stage.onRoad(s), (b) => {
      for (const z of [0, 1])
        pipe(b, '#3a4054', hang([-w, 13, z], [w, 13.6, z], 1.6, 8), 0.035, 3)
    })
  }
  // Parked by Jake, on the steepest bit.
  const steep = stage.site(310, 12.4, stage.sample(310).y + 1.2)
  stage.close(
    steep,
    (b) => car(b, false, '#ffc531', 'beetle'),
    1.15,
    Math.PI / 2,
    -0.95,
  )
  stage.close(stage.site(312.5, 12.4, stage.sample(312).y), (b) => {
    b.tube(RED, 0, 0, 0, 0.3, 0, 1.1, 0, 0.26, 7)
    b.box(RED, 0, 0.75, 0, 0.9, 0.26, 0.26)
  })
  stage.notice(304, 11.6, 'PARKED BY JAKE', 4.4, 1.2, 'warn', 3.4)
  // The rest of the street is parked as well as it can be.
  const looks = ['fifties', 'van', 'sedan', 'beetle', 'pickup'] as const
  const paints = [RED, '#5fb8d0', CREAM, '#f2b04a', '#7fbf8a', '#c08ad0', INK]
  for (const [i, [s, side]] of (
    [
      [236, 1],
      [250, 1],
      [265, 1],
      [276, -1],
      [325, 1],
      [334, -1],
      [361, 1],
      [372, -1],
      [386, 1],
      [232, -1],
    ] as const
  ).entries()) {
    const p = stage.sample(s)
    const q = stage.sample(s + 4)
    const at = stage.site(s, side * (reach(p, side) + 2.7), p.y + 0.18)
    stage.close(
      at,
      (b) => car(b, false, paints[i % 7], looks[i % 5]),
      1.1,
      (side * Math.PI) / 2,
      -Math.atan2(q.y - p.y, 4),
    )
  }
  yield 'cars'
  // People wait at the crossings, and let the karts go first.
  for (const [s, side, n] of [
    [227, 1, 4],
    [227, -1, 5],
    [284, 1, 4],
    [298, -1, 5],
    [340, -1, 4],
    [354, 1, 5],
  ])
    crowd(stage, s, side * (reach(stage.sample(s), side) + 1.7), n)
  yield 'people'
  // Names of real streets, and advice.
  stage.notice(232, 11.8, 'POST ST', 4, 1.3, 'street', 3.4)
  stage.notice(280, 11.8, 'CABLE CARS ALWAYS WIN', 5.6, 1.4, 'warn', 3.6)
  stage.notice(286, -13, 'SUTTER ST', 4, 1.3, 'street', 3.4)
  stage.notice(340, 11.8, 'BUSH ST', 4, 1.3, 'street', 3.4)
  stage.notice(238, -13, 'UP: 25%. DOWN: WHEEE!', 5.6, 1.4, 'warn', 3.6)
  stage.notice(
    416,
    10.8,
    'SLOWEST STREET, FASTEST KARTS',
    6.4,
    1.5,
    'board',
    3.6,
  )
}
