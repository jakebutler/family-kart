import {
  CABLES,
  cableHeight,
  JAPANTOWN,
} from '../../../../gp/courses/francisco'
import type { GpSnag } from '../../../../gp/rides/types'
import type { GpSample } from '../../../../gp/types'
import { pick } from '../../course'
import { LAMP } from '../../kit'
import { reach } from '../../land'
import { type Bag, KIND } from '../../mesh'
import { ball, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import type { Act, Theme } from '../../theme'
import { onBridge } from './coast'
import { type Rib, strip } from './draw'
import { CREAM, DUSK, ORANGE, PAPER } from './palette'

const { towers, deck: DECK, saddle: SADDLE, cables: DOWN, lip } = JAPANTOWN
export const TOWERS = towers
const LEAP_END = lip + JAPANTOWN.leap
const SHADE = '#c9472c'
const DARK = '#a83a26'
const CONCRETE = ['#aab1bb', '#b6bcc5', '#9fa7b2']
/** Height of the towers, and the station where the deck leaves the cape. */
export const TOP = 70
const ROOT = lip - 8
/** Metres from the middle of the road to the middle of a tower's leg. */
const LEG = 12.8
/** Where the causeway comes ashore. */
const ASHORE = 1268

/** One leg: slimmer towards the top in steps, with flutes that catch light. */
export function leg(b: Bag, far: boolean, x: number) {
  b.kind = KIND.concrete
  // A pier shaped like a boat, against the current.
  b.box(CONCRETE[0], x, -4, 0, 9.5, 16, 13)
  b.box(CONCRETE[1], x, 4.6, 0, 8.6, 1.6, 12)
  if (!far) b.box(CONCRETE[2], x, 5.9, 0, 7, 1, 9.6)
  b.kind = KIND.steel
  const steps = [
    [6.2, DECK + 12, 4.6, 6.4],
    [DECK + 12, 47, 4.1, 5.6],
    [47, 59, 3.6, 4.9],
    [59, TOP, 3.1, 4.2],
  ]
  // Floodlights keep the towers orange all night.
  b.glow = 0.1
  for (const [y0, y1, w, d] of steps) {
    const y = (y0 + y1) / 2
    b.box(ORANGE, x, y, 0, w, y1 - y0, d)
    if (!far) {
      for (const s of [-1, 1]) {
        for (const z of [-0.3, 0, 0.3])
          b.box(SHADE, x + (s * w) / 2, y, z * d, 0.3, y1 - y0 - 1.6, d * 0.14)
        for (const k of [-0.27, 0.27])
          b.box(SHADE, x + k * w, y, (s * d) / 2, w * 0.18, y1 - y0 - 1.6, 0.3)
      }
      // Bands of rivets where two pieces meet.
      b.box(DARK, x, y1 - 0.3, 0, w + 0.5, 0.7, d + 0.5)
      for (let i = 0; i < 6; i++)
        for (const s of [-1, 1])
          ball(
            b,
            ORANGE,
            x + (i / 5 - 0.5) * (w - 0.5),
            y1 - 0.3,
            s * (d / 2 + 0.26),
            0.11,
            0.11,
            6,
            4,
          )
    } else b.box(DARK, x, y1 - 0.3, 0, w + 0.4, 0.6, d + 0.4)
  }
  b.box(ORANGE, x, TOP + 0.8, 0, 3.8, 1.6, 4.8)
  b.box(ORANGE, x, TOP + 2, 0, 2.6, 0.9, 3.2)
  b.glow = 0
  b.kind = KIND.plain
  b.glow = 0.9
  lathe(
    b,
    '#ff4a3a',
    x,
    TOP + 2.4,
    0,
    [
      [0.55, 0],
      [0.62, 0.5],
      [0.3, 1.1],
      [0, 1.25],
    ],
    far ? 6 : 12,
  )
  b.glow = 0
}

/**
 * Beams between the legs. The top one is the gate that everybody flies through.
 * The cables lie on the one at `top`.
 */
export function struts(b: Bag, far: boolean, top: number) {
  const inner = LEG - 1.6
  b.kind = KIND.steel
  b.glow = 0.1
  for (const [y, h, d] of [
    [DECK - 3.6, 3.2, 4],
    [DECK + 13, 3.4, 3.4],
    [top - 7.6, 3, 3.2],
    [TOP - 3.4, 4.4, 3],
  ]) {
    b.box(ORANGE, 0, y, 0, inner * 2, h, d)
    if (far) continue
    // Upright ribs, as on a grille of the thirties.
    for (let i = 0; i < 11; i++)
      for (const s of [-1, 1])
        b.box(SHADE, (i - 5) * 1.9, y, (s * d) / 2, 0.8, h - 0.9, 0.28)
    b.box(DARK, 0, y + h / 2, 0, inner * 2, 0.36, d + 0.5)
    b.box(DARK, 0, y - h / 2, 0, inner * 2, 0.36, d + 0.5)
    // Corners stepped like stairs.
    for (const s of [-1, 1])
      for (const [k, w] of [
        [0, 2.6],
        [1, 1.7],
        [2, 0.9],
      ])
        b.box(
          ORANGE,
          s * (inner - w / 2),
          y - h / 2 - 0.45 - k * 0.9,
          0,
          w,
          0.92,
          d - 0.3,
        )
  }
  // The saddles that carry the cables.
  b.box(ORANGE, 0, top - 2.4, 0, inner * 2, 1.7, 4.4)
  for (const x of CABLES) {
    b.box(DARK, x, top - 1.2, 0, 1.7, 0.9, 5.2)
    if (!far)
      for (const s of [-1, 1])
        b.tube(
          SHADE,
          x - 0.95,
          top - 0.95,
          s * 1.6,
          0.2,
          x + 0.95,
          top - 0.95,
          s * 1.6,
          0.2,
          8,
        )
  }
  b.glow = 0
  b.kind = KIND.plain
  if (far) return
  // A ladder of lamps shows the way up at night.
  for (let y = DECK + 8; y < TOP - 8; y += 6)
    for (const s of [-1, 1]) {
      b.glow = 0.8
      b.box(LAMP, s * (LEG - 2.3), y, 0, 0.22, 0.5, 0.5)
      b.glow = 0
    }
}

/** A place on the deck: above the water it is straight, then the road's own. */
function sampleOf(stage: Stage, s: number): GpSample {
  const p = stage.sample(s)
  if (s >= DOWN) return p
  const at = onBridge(stage, s, 0, DECK)
  const [sin, cos] = [Math.sin(at.yaw), Math.cos(at.yaw)]
  return {
    ...p,
    x: at.x,
    y: DECK,
    z: at.z,
    tx: sin,
    ty: 0,
    tz: -cos,
    nx: -cos,
    ny: 0,
    nz: -sin,
    leftW: 8.5,
    rightW: 8.5,
    leftShoulder: 0.8,
    rightShoulder: 0.8,
  }
}

/** Deck, railings and the truss below them. */
function* roadway(stage: Stage) {
  const { plot } = stage
  for (let s = ROOT; s < ASHORE; s += 4) {
    if (s % 40 === 0) yield 'deck'
    const p = sampleOf(stage, s)
    const q = sampleOf(stage, Math.min(ASHORE, s + 4))
    const [near, far] = plot.at(s)
    const own = s < DOWN - 2
    const l = -reach(p, -1)
    const r = reach(p, 1)
    const k = Math.round(s / 4)
    if (own) {
      // Nobody drives here, but everybody looks down on it.
      const top: Rib[] = [
        [l, 0, pick(CONCRETE, k), KIND.concrete],
        [l + 1.1, 0, ORANGE, KIND.plain],
        [l + 1.35, 0, pick(['#79808d', '#737a87'], k), KIND.road],
        [r - 1.35, 0, ORANGE, KIND.plain],
        [r - 1.1, 0, pick(CONCRETE, k), KIND.concrete],
        [r, 0, ORANGE],
      ]
      strip(near, p, q, top)
      strip(far, p, q, top)
      if (k % 2)
        for (const x of [-3.1, 0, 3.1])
          strip(near, p, q, [
            [x - 0.12, 0.03, x ? PAPER : '#ffd65a', KIND.plain, 0.05],
            [x + 0.12, 0.03, ORANGE],
          ])
    }
    // The girder at each side, and the soffit between them.
    const body: Rib[] = [
      [r, 0, ORANGE, KIND.steel, 0.06],
      [r + 0.5, 0, ORANGE, KIND.steel, 0.06],
      [r + 0.5, -1.3, DARK, KIND.steel, 0.04],
      [r + 0.1, -1.5, '#8b5548', KIND.steel, 0.04],
      [l - 0.1, -1.5, DARK, KIND.steel, 0.04],
      [l - 0.5, -1.3, ORANGE, KIND.steel, 0.06],
      [l - 0.5, 0, ORANGE, KIND.steel, 0.06],
      [l, 0, ORANGE],
    ]
    strip(near, p, q, body)
    strip(far, p, q, body)
    // Railing: a broad hand rail, a lower one, and slats.
    for (const side of [-1, 1]) {
      const x = side < 0 ? l - 0.2 : r + 0.2
      const beam = (y0: number, y1: number, w: number, c: string): Rib[] => [
        [x - w, y0, c, KIND.steel, 0.08],
        [x - w, y1, c, KIND.steel, 0.1],
        [x + w, y1, c, KIND.steel, 0.08],
        [x + w, y0, c],
      ]
      strip(near, p, q, beam(1.12, 1.34, 0.16, ORANGE))
      strip(near, p, q, beam(0.14, 0.3, 0.1, SHADE))
      strip(far, p, q, beam(0.2, 1.34, 0.12, ORANGE))
      for (const u of [0, 1, 2, 3]) {
        const m = sampleOf(stage, s + u)
        const at = {
          x: p.x + ((q.x - p.x) * u) / 4 - m.nx * x,
          y: p.y + ((q.y - p.y) * u) / 4 - m.ny * x,
          z: p.z + ((q.z - p.z) * u) / 4 - m.nz * x,
        }
        near.kind = KIND.steel
        near.place(at.x, at.y, at.z, p.yaw)
        if (u) near.box(ORANGE, 0, 0.7, 0, 0.1, 0.95, 0.24)
        else near.box(SHADE, 0, 0.62, 0, 0.32, 1.44, 0.42)
        near.home()
        near.kind = KIND.plain
      }
    }
  }
}

/** The truss under the deck, and piers under the causeway. */
function* below(stage: Stage) {
  for (let s = ROOT; s < ASHORE - 8; s += 8) {
    if (s % 40 < 8) yield 'truss'
    const p = sampleOf(stage, s)
    const q = sampleOf(stage, s + 8)
    const n = Math.round((s - ROOT) / 8)
    const long = Math.hypot(q.x - p.x, q.z - p.z)
    const yaw = Math.atan2(q.x - p.x, -(q.z - p.z))
    const tilt = Math.atan2(q.y - p.y, long)
    const deep = s < DOWN ? 5.4 : 3.4
    stage.stand({ x: p.x, y: p.y - 1.4, z: p.z, yaw, s, p }, (b, far) => {
      b.kind = KIND.steel
      for (const x of [-8.2, 8.2]) {
        b.box(
          ORANGE,
          x,
          -deep + tilt * long * 0.5,
          -long / 2,
          0.55,
          0.55,
          long + 0.1,
          { x: tilt },
        )
        b.box(SHADE, x, -deep / 2, 0, 0.42, deep, 0.42)
        if (far) continue
        const up = n % 2 ? 1 : -1
        b.tube(
          SHADE,
          x,
          up > 0 ? -deep : 0,
          0,
          0.19,
          x,
          (up > 0 ? 0 : -deep) + tilt * long,
          -long,
          0.19,
          4,
        )
      }
      if (!far) b.box(DARK, 0, -deep, 0, 16.6, 0.36, 0.36)
      b.kind = KIND.plain
    })
    // Piers with round heads stand in the water.
    if (s < DOWN + 14 || n % 4) continue
    stage.stand({ x: p.x, y: 0, z: p.z, yaw: p.yaw, s, p }, (b, far) => {
      b.kind = KIND.concrete
      const top = p.y - 1.4 - deep
      for (const x of [-6, 6])
        b.tube(CONCRETE[1], x, -9, 0, 1.7, x, top, 0, 1.25, far ? 6 : 14)
      b.box(CONCRETE[0], 0, top - 0.7, 0, 16.5, 1.5, 3)
      b.box(CONCRETE[2], 0, 1, 0, 17.5, 1.6, 5)
      b.kind = KIND.plain
    })
  }
}

/** Lamp posts of the thirties: a slim leg and a lantern on a bent arm. */
function lamps(stage: Stage) {
  let n = 0
  for (let s = ROOT + 12; s < ASHORE - 6; s += 24, n++) {
    const p = sampleOf(stage, s)
    const side = n % 2 ? 1 : -1
    const x = side * (reach(p, side) + 0.4)
    const at = {
      x: p.x - p.nx * x,
      y: p.y - p.ny * x,
      z: p.z - p.nz * x,
      yaw: p.yaw,
      s,
      p,
    }
    stage.stand(at, (b, far) => {
      b.kind = KIND.steel
      b.tube(ORANGE, 0, 0, 0, 0.24, 0, 7.2, 0, 0.14, far ? 4 : 10)
      if (!far) {
        b.box(SHADE, 0, 0.6, 0, 0.8, 1.2, 0.8)
        pipe(
          b,
          ORANGE,
          [
            [0, 6.6, 0],
            [-side * 0.5, 7.5, 0],
            [-side * 1.5, 7.9, 0],
            [-side * 2.4, 7.7, 0],
          ],
          0.12,
          8,
        )
      }
      b.kind = KIND.plain
      b.glow = 0.9
      b.box(LAMP, -side * 2.4, 7.2, 0, 0.8, 0.8, 0.5)
      b.glow = 0
      if (!far) b.box(DUSK, -side * 2.4, 7.66, 0, 1, 0.2, 0.7)
    })
    stage.lamp(
      { x: at.x + p.nx * side * 2.4, y: at.y, z: at.z + p.nz * side * 2.4 },
      '#ffb45e',
      20,
      1.5,
      6.6,
    )
  }
}

/** How steeply the cables run: metres up for every metre ahead. */
const slope = (s: number) => (cableHeight(s + 2) - cableHeight(s - 2)) / 4

/** Ropes that carry the deck, and what holds the four cables together. */
function* ropes(stage: Stage) {
  for (let s = TOWERS[0] - 24; s < DOWN - 8; s += 8) {
    if (s % 40 < 8) yield 'ropes'
    if (TOWERS.some((t) => Math.abs(s - t) < 5)) continue
    const before = s < TOWERS[0]
    // On this side of the first tower the cables come up from the cape.
    const y = before ? backstay(s) : cableHeight(s)
    if (y < DECK + 2.6) continue
    const n = Math.round(s / 8)
    stage.stand(onBridge(stage, s, 0, 0), (b, far) => {
      if (far && n % 2) return
      b.kind = KIND.steel
      b.glow = 0.05
      // One rod in two ties all four, low enough that no lens looks at it.
      if (n % 2 === 0 && slope(s) > -0.3)
        b.box(DARK, 0, y - 1.5, 0, 12.3, 0.16, 0.18)
      for (const side of [-1, 1])
        for (const z of far ? [0] : [-0.22, 0.22])
          b.tube(
            '#d9694a',
            side * 6.1,
            y - 0.9,
            z,
            0.075,
            side * 9.3,
            DECK + 0.4,
            z,
            0.075,
            far ? 3 : 6,
          )
      // Where the cables plunge, the lens is as low as the clamps: none there.
      if (!far && !before && slope(s) > -0.3)
        for (const x of CABLES) {
          // Clamps, bolted round each cable.
          b.tube(SHADE, x, y - 0.36, -0.26, 0.43, x, y - 0.36, 0.26, 0.43, 14)
          if (n % 2 === 0) b.box(DARK, x, y - 1.12, 0, 0.12, 0.72, 0.14)
        }
      b.glow = 0
      b.kind = KIND.plain
    })
  }
}

/** Height of the cables between the cape and the first tower. */
function backstay(s: number) {
  const u = (s - (TOWERS[0] - 40)) / 40
  return DECK - 2 + (SADDLE - DECK + 2) * u - 5 * u * (1 - u)
}

/** The first pieces of the cables, which nobody rides. */
function stays(stage: Stage) {
  for (const x of CABLES)
    for (const [s0, s1, high] of [
      [TOWERS[0] - 40, TOWERS[0], backstay],
      [TOWERS[0], LEAP_END, cableHeight],
    ] as const) {
      const n = Math.max(2, Math.round((s1 - s0) / 4))
      stage.plot.at(s0).forEach((b, level) => {
        b.kind = KIND.steel
        b.glow = 0.12
        pipe(
          b,
          ORANGE,
          Array.from({ length: n + 1 }, (_, i) => {
            const s = s0 + ((s1 - s0) * i) / n
            const at = onBridge(stage, s, x, high(s) - 0.36)
            return [at.x, at.y, at.z] as const
          }),
          0.36,
          level ? 4 : 10,
        )
        b.glow = 0
        b.kind = KIND.plain
      })
    }
}

/** Where the cables end: a wall of concrete that every kart leaps over. */
function anchorage(stage: Stage) {
  const at = onBridge(stage, DOWN - 4, 0, DECK)
  stage.stand(at, (b, far) => {
    b.kind = KIND.concrete
    for (const [y, h, z, d] of [
      [0.5, 1, 0.6, 6],
      [1.15, 0.5, 0.2, 4.4],
      [1.55, 0.4, 0, 3],
    ])
      b.box(pick(CONCRETE, y * 7), 0, y, z, 18.4, h, d)
    b.kind = KIND.plain
    if (far) return
    // A rising sun on its back, seen by nobody but the gulls and the lens.
    b.glow = 0.15
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI
      b.box(
        i % 2 ? ORANGE : CREAM,
        Math.cos(a) * 2,
        0.2 + Math.sin(a) * 0.8,
        -2.6,
        1.6,
        0.26,
        0.16,
        { z: a },
      )
    }
    b.glow = 0
    b.kind = KIND.steel
    for (const x of CABLES) b.box(DARK, x, 1.5, 1.4, 1.5, 1, 1.6)
    b.kind = KIND.plain
  })
}

function* masts(stage: Stage) {
  for (const s of TOWERS) {
    stage.stand(onBridge(stage, s, 0, 0), (b, far) => {
      for (const x of [-LEG, LEG]) leg(b, far, x)
    })
    yield 'legs'
    stage.stand(onBridge(stage, s, 0, 0), (b, far) =>
      struts(b, far, cableHeight(s)),
    )
    for (const y of [DECK + 4, 40, 58])
      for (const side of [-1, 1])
        stage.lamp(onBridge(stage, s, side * 9, 0), '#ff8a4a', 22, 1.4, y)
    yield 'struts'
  }
}

export const bridge: Act = [
  masts,
  roadway,
  below,
  lamps,
  ropes,
  stays,
  anchorage,
]

/** Things in the way on a cable. Local +z faces whoever comes along. */
function snag(b: Bag, { look }: GpSnag, far: boolean) {
  if (look === 'painter') {
    // A cradle hooked over the cable. The painter himself belongs to the cast.
    b.kind = KIND.wood
    b.box('#c98d52', 0, 0.3, 0, 2.6, 0.18, 1.5)
    b.kind = KIND.steel
    for (const x of [-1.2, 1.2]) {
      b.tube('#8b95a5', x, 0.3, -0.6, 0.07, x, 2.2, -0.6, 0.07, far ? 3 : 7)
      b.tube('#8b95a5', x, 0.3, 0.6, 0.07, x, 1.3, 0.6, 0.07, far ? 3 : 7)
    }
    b.box('#8b95a5', 0, 2.2, -0.6, 2.5, 0.12, 0.12)
    b.kind = KIND.plain
    for (let i = 0; i < 5; i++)
      b.box(i % 2 ? PAPER : '#e5382f', (i - 2) * 0.5, 1.2, 0.62, 0.5, 0.36, 0.1)
    if (far) return
    // Two buckets, one of them kicked over.
    b.kind = KIND.gloss
    lathe(
      b,
      '#dfe5ec',
      -0.8,
      0.4,
      0.2,
      [
        [0.24, 0],
        [0.3, 0.55],
        [0.26, 0.55],
        [0.24, 0.46],
        [0, 0.46],
      ],
      12,
    )
    b.lump(ORANGE, 0.7, 0.42, 0.3, 0.6, 0.06, 0.4, 2, 1)
    b.kind = KIND.plain
    return
  }
  // A workman's lamp on a striped board.
  b.kind = KIND.steel
  b.box('#4a5468', 0, 0.16, 0, 0.7, 0.5, 0.9)
  b.kind = KIND.plain
  for (let i = 0; i < 6; i++)
    b.box(
      i % 2 ? PAPER : '#e5382f',
      (i - 2.5) * 0.34,
      0.86,
      0,
      0.35,
      0.62,
      0.14,
    )
  if (!far)
    for (const x of [-0.8, 0.8]) b.box('#4a5468', x, 0.5, 0.02, 0.1, 0.7, 0.1)
  b.kind = KIND.gloss
  b.glow = 1
  ball(b, '#ffc22e', 0, 1.5, 0, 0.3, 0.34, far ? 6 : 12, far ? 4 : 8)
  b.glow = 0
  b.kind = KIND.steel
  if (!far) b.box('#4a5468', 0, 1.2, 0, 0.46, 0.12, 0.46)
  b.kind = KIND.plain
}

export const cables: Theme['cables'] = (ride) =>
  ride.look === 'bridge'
    ? {
        // Fresh lacquer, polished by everybody who comes this way.
        kind: KIND.gloss,
        color: (line, row) =>
          row % 9 === 0 ? CREAM : line % 2 ? '#ef6136' : ORANGE,
        glow: 0.08,
        radius: 0.36,
        posts: null,
        snag,
      }
    : {
        kind: KIND.steel,
        color: () => '#39435c',
        glow: 0.06,
        radius: 0.09,
        twin: 0.62,
        posts: null,
        snag,
      }
