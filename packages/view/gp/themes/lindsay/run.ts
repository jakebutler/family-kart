// The Orange Run: an old flume on a wooden trestle, all the way down from the
// packing house. Over the street, through a water tank, over the street again,
// over a truck, and into the juicer.
import { sampleAt } from '../../course'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { bunting } from '../../town'
import { ball, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { folk, moved } from './folk'
import { crate, slice } from './models'
import { heap } from './fruit'
import { murals } from './mural'
import { inTune, onTable, TABLE, toys, TUNE } from './play'
import {
  CREAM,
  FORK,
  GAP,
  GREEN,
  INK,
  JUICER,
  MINT,
  ORANGE,
  pickOf,
  RED,
  RUST,
  STAVES,
  TIMBER,
  WHITE,
  YOLK,
} from './place'
import { across, type Cut, floorAt, roadSite, skinAt, sweep } from './sweep'
import { FLOOR, floorOf, PANES, sideAt, TANK, WINDOW, windowAt } from './waters'

/** From here on the flume is poured concrete, until the gap. */
export const POURED = { s0: 560, s1: 676 }
export const isPoured = (s: number) => s >= POURED.s0 && s < POURED.s1

/** Where the trestle must leave room below, and arches carry the flume. */
const ARCHES = [
  { s0: 512, s1: 552 },
  { s0: 688, s1: 720 },
]

/** The outside of the trough: staves, hoops and a walkway for the keeper. */
function* outside(stage: Stage) {
  const parts = [
    [366, GAP.s0 + 1],
    [GAP.s1, JUICER - 6],
  ]
  for (const [a, z] of parts) {
    sweep(
      stage,
      a,
      z,
      (_, p) => {
        const [l, r] = [-p.leftW - 0.3, p.rightW + 0.3]
        const cut: [number, number][] = []
        for (const u of [1, 0.8, 0.5, 0.2, -0.2, -0.5, -0.8, -1]) {
          const lat = u > 0 ? u * r : -u * l
          const deep = 0.5 + 1.1 * (1 - Math.abs(u))
          cut.push([lat, floorAt(p, lat) - (Math.abs(u) === 1 ? 0 : deep)])
        }
        return cut
      },
      (s, k) =>
        isPoured(s)
          ? k % 2
            ? '#d8d2c4'
            : '#cfc8b8'
          : STAVES[(k + Math.floor(s / 8)) % 4],
      { step: 4, long: 8, kind: KIND.planks },
    )
    yield 'staves'
    // The lip: a beam all along, striped where it matters.
    for (const side of [-1, 1])
      sweep(
        stage,
        a,
        z,
        (_, p) => {
          const x = side < 0 ? -p.leftW : p.rightW
          const y = floorAt(p, x)
          return [
            [x - 0.24, y - 0.4],
            [x - 0.24, y + 0.13],
            [x - 0.15, y + 0.22],
            [x + 0.15, y + 0.22],
            [x + 0.24, y + 0.13],
            [x + 0.24, y - 0.4],
          ]
        },
        (s, k) =>
          k === 0 || k === 4
            ? isPoured(s)
              ? MINT
              : '#8a5a36'
            : Math.floor(s / 4) % 2
              ? ORANGE
              : CREAM,
        { step: 2, long: 8, kind: KIND.wood },
      )
    yield 'lip'
    // Iron hoops round it, and lamps on posts for the last lap.
    for (let s = Math.ceil(a / 6) * 6, n = 0; s < z - 2; s += 6, n++) {
      const p = sampleAt(stage.track, s)
      across(stage, s, (b, far) => {
        if (far) return
        const line = [-1, -0.8, -0.5, -0.2, 0.2, 0.5, 0.8, 1].map((u) => {
          const lat = u < 0 ? -u * -p.leftW : u * p.rightW
          return [
            lat * 1.03,
            floorAt(p, lat) - (0.56 + 1.1 * (1 - Math.abs(u))),
            0,
          ] as const
        })
        b.kind = isPoured(s) ? KIND.concrete : KIND.steel
        pipe(b, isPoured(s) ? '#bdb5a4' : '#5a4a44', line, 0.2, 5)
        // Each hoop ends in a strap over the lip, with two bolts.
        b.kind = KIND.steel
        for (const e of [-1, 1]) {
          const x = e < 0 ? -p.leftW : p.rightW
          const y = floorAt(p, x)
          b.box('#6d6a70', x, y - 0.08, 0, 0.54, 0.66, 0.34)
          for (const z of [-0.1, 0.1])
            ball(b, '#c9ccd0', x, y + 0.25, z, 0.05, 0.035, 7, 4)
          for (const h of [-0.1, -0.28])
            ball(b, '#c9ccd0', x - e * 0.27, y + h, 0, 0.045, undefined, 6, 4)
        }
        b.kind = KIND.plain
      })
      if (n % 3) continue
      const side = n % 2 ? 1 : -1
      const x = side < 0 ? -p.leftW : p.rightW
      const y = floorAt(p, x)
      across(stage, s, (b, far) => {
        const u = x + side * 0.4
        const top = y + 3.4
        if (far) {
          b.box(GREEN, u, y + 1.4, 0, 0.18, 3.6, 0.18)
          b.glow = 0.7
          ball(b, '#ffb03c', u, top, 0, 0.3, undefined, 5, 3)
          b.glow = 0
          return
        }
        // A lamp like an orange in the hand of an iron branch.
        b.tube(GREEN, u, y - 0.4, 0, 0.11, u, y + 3, 0, 0.07, 8)
        for (const h of [0, 0.9, 2.2])
          b.tube(GREEN, u, y + h, 0, 0.13, u, y + h + 0.1, 0, 0.13, 8)
        b.kind = KIND.steel
        b.tube('#a5752e', u, top - 0.42, 0, 0.09, u, top - 0.24, 0, 0.2, 10)
        b.kind = KIND.peel
        b.glow = 0.5
        ball(b, '#ffa02c', u, top, 0, 0.29, undefined, 14, 9)
        b.glow = 0
        b.kind = KIND.leaf
        b.tube('#3f7a3a', u, top + 0.25, 0, 0.03, u, top + 0.42, 0, 0.02, 5)
        ball(b, '#58a344', u + 0.13, top + 0.38, 0, 0.15, 0.04, 8, 4)
        b.kind = KIND.plain
      })
      stage.lamp(roadSite(stage, s, x * 0.8, y), '#ffb03c', 13, 1.5, 3)
    }
    yield 'hoops'
  }
}

/** The trestle: bents of timber with crossed braces, down to the ground. */
function* trestle(stage: Stage) {
  const { land, track } = stage
  const roads = track.samples.filter(
    (q) => (q.s < 362 || q.s > 800) && q.s < track.lapLength,
  )
  const blocked = (x: number, z: number, y: number) =>
    roads.some(
      (q) =>
        q.y < y - 2 &&
        Math.hypot(q.x - x, q.z - z) < Math.max(q.leftW, q.rightW) + 4.4,
    )
  let n = 0
  for (let s = 372; s < JUICER - 14; s += 8, n++) {
    if (s > GAP.s0 - 1 && s < GAP.s1 + 1) continue
    if (ARCHES.some((a) => s > a.s0 && s < a.s1)) continue
    const p = sampleAt(track, s)
    const foot = (lat: number) => {
      const x = p.x - p.nx * lat
      const z = p.z - p.nz * lat
      return blocked(x, z, p.y) ? null : land.height(x, z) - p.y - 0.7
    }
    const lats = [-p.leftW * 0.86, -2.6, 2.6, p.rightW * 0.86]
    across(stage, s, (b, far) => {
      const tones = ['#9a6638', '#8f5d33']
      b.kind = KIND.wood
      const tops = lats.map((lat) => floorAt(p, lat) - 0.9)
      const feet = lats.map((lat) => foot(lat * 1.24))
      const at = (i: number, y: number) => {
        const u = Math.max(0, Math.min(1, (tops[i] - y) / 26))
        return lats[i] * (1 + 0.24 * u)
      }
      lats.forEach((_, i) => {
        const low = feet[i]
        if (low === null || low > tops[i] - 1 || (far && (i === 1 || i === 2)))
          return
        b.tube(
          tones[i % 2],
          at(i, low),
          low,
          0,
          0.4,
          lats[i],
          tops[i],
          0,
          0.3,
          6,
          false,
        )
      })
      const [l, r] = [feet[0], feet[3]]
      if (l === null || r === null) return
      const low = Math.max(l, r)
      for (let y = -4.4; y > low; y -= 6) {
        b.box('#a9713f', 0, y, 0, at(3, y) - at(0, y) + 1, 0.42, 0.42)
        if (far) continue
        const down = Math.max(low, y - 6)
        for (const [i, k] of [
          [0, 3],
          [3, 0],
        ])
          b.tube(
            '#b07a45',
            at(i, y),
            y,
            0.2,
            0.17,
            at(k, down),
            down,
            0.2,
            0.17,
            4,
            false,
          )
      }
      b.kind = KIND.plain
    })
    if (n % 4 === 3) yield 'trestle'
  }
}

/** Steel arches where the race passes below itself. */
function arches(stage: Stage) {
  for (const { s0, s1 } of ARCHES) {
    const mid = (s0 + s1) / 2
    for (const side of [-1, 1]) {
      const pts = (up: (u: number) => number) =>
        Array.from({ length: 13 }, (_, i) => {
          const s = s0 + ((s1 - s0) * i) / 12
          const p = sampleAt(stage.track, s)
          const x = (side < 0 ? -p.leftW : p.rightW) + side * 0.5
          const y = p.y + up((i / 12) * 2 - 1)
          return [p.x - p.nx * x, y, p.z - p.nz * x] as const
        })
      const [near, far] = stage.plot.at(mid)
      const bow = pts((u) => -1.4 - 3.4 * u * u)
      const deck = pts(() => -1.1)
      for (const b of [near, far]) {
        b.kind = KIND.steel
        pipe(b, ORANGE, bow, 0.42, b === near ? 8 : 4)
        pipe(b, ORANGE, deck, 0.34, b === near ? 8 : 4)
        if (b === near)
          for (let i = 0; i < 13; i++)
            b.tube('#d86a14', ...bow[i], 0.16, ...deck[i], 0.16, 5)
        b.kind = KIND.plain
      }
    }
  }
}

/** A fish that is a slice of orange. It faces +z and swims toward `way` x. */
function sliceFish(b: Bag, far: boolean, way: number, seed: number) {
  const r = 0.72 + hash(seed) * 0.3
  // It shines by itself: against the bright water it would be a shadow.
  b.glow = 0.55
  slice(b, far, 0, 0, 0, r)
  const fin = (color: string, pts: readonly (readonly [number, number])[]) => {
    const v = pts.map(([x, y]) => b.vert(x * r * way, y * r, 0.02, ink(color)))
    for (let i = 1; i + 1 < v.length; i++)
      if (way > 0) b.tri(v[0], v[i], v[i + 1])
      else b.tri(v[0], v[i + 1], v[i])
  }
  // Counterclockwise for a fish that looks to the right.
  fin('#ff7a2a', [
    [-0.86, 0],
    [-1.75, 0.72],
    [-1.5, 0],
    [-1.75, -0.72],
  ])
  fin('#ffc04a', [
    [0.5, 0.92],
    [-0.1, 1.36],
    [-0.62, 1.3],
    [-0.5, 0.9],
  ])
  ball(b, WHITE, 0.45 * r * way, 0.26 * r, 0.1, 0.26 * r, undefined, 12, 8)
  ball(b, INK, 0.5 * r * way, 0.26 * r, 0.26, 0.14 * r, undefined, 9, 6)
  if (far) return
  // Bubbles, small ones first.
  b.glow = 0.5
  for (let i = 0; i < 4; i++)
    ball(
      b,
      '#c9fff4',
      (1.35 + i * 0.3) * r * way,
      (0.1 + i * 0.34) * r,
      0.08,
      0.07 + i * 0.03,
      undefined,
      9,
      6,
    )
  b.glow = 0
}

/** The tank that one of the three chutes runs through, lying on its side. */
function* tank(stage: Stage) {
  const { s0, s1 } = FORK
  const arch = (r: number, sink: number): Cut =>
    Array.from({ length: TANK.sides + 1 }, (_, i) => {
      const a = sideAt(i)
      return [Math.cos(a) * r, TANK.up + Math.sin(a) * r - sink] as const
    })
  const red = ['#c8462a', '#d0502f', '#bd3f25']
  // Outside, painted like the town's own water tank.
  sweep(
    stage,
    s0 + 1,
    s1,
    () => [...arch(4.75, 0)].reverse(),
    (s, k) => {
      const u = (s - s0) / (s1 - s0)
      if (u > 0.3 && u < 0.72 && k > 3 && k < 10) return CREAM
      return red[(k + Math.floor(s / 6)) % 3]
    },
    { step: 2, long: 8, kind: KIND.planks },
  )
  yield 'tank'
  // Inside, plates of painted steel, darker toward the top, with windows.
  const hole = (k: number) => PANES.some(([a, b]) => k >= a && k < b)
  sweep(
    stage,
    s0 + 1,
    s1,
    () => arch(TANK.r, 0),
    (s, k) => {
      if (windowAt(s) && hole(k)) return null
      const up = Math.sin((sideAt(k) + sideAt(k + 1)) / 2)
      const plate = hash(Math.floor((s - s0 - 1) / 4) * 3 + (k >> 2) * 7)
      return pickOf(
        up > 0.8
          ? ['#0f4d58', '#11525c']
          : up > 0.3
            ? ['#176a70', '#1a7075', '#15636b']
            : ['#1f8482', '#238a86', '#1c7d7e'],
        plate * 9,
      )
    },
    { step: 2, long: 4, glow: 0.2 },
  )
  // Seams of steel run along it above and below the windows.
  const rib = (k: number, from: number, to: number) =>
    sweep(
      stage,
      from,
      to,
      () =>
        [-0.05, -0.035, 0.035, 0.05].map((v, i) => {
          const r = i % 3 ? 4 : 4.14
          const a = sideAt(k) + v
          return [Math.cos(a) * r, TANK.up + Math.sin(a) * r] as const
        }),
      () => '#6fa3a6',
      { step: 2, long: 4, kind: KIND.steel, glow: 0.06 },
    )
  for (const k of [2, 5, 9, 12]) rib(k, s0 + 1, s1)
  /** Rivets go round it at a station, and along the seams between. */
  const rivet = (b: Bag, a: number, z: number, r = 4) =>
    ball(
      b,
      '#b9d4d2',
      Math.cos(a) * r,
      TANK.up + Math.sin(a) * r,
      z,
      0.07,
      undefined,
      7,
      4,
    )
  for (let s = s0 + 3; s < s1 - 1; s += 4)
    across(stage, s, (b, far) => {
      if (far) return
      b.kind = KIND.steel
      for (const k of [2, 5, 9, 12])
        for (let i = 0; i < 5; i++) rivet(b, sideAt(k), 1.6 - i * 0.8, 3.98)
    })
  // The bars at both ends of a window, and one in the middle of it.
  for (let s = WINDOW.s; s < s1 - 4; s += WINDOW.every)
    for (const [q, wide] of [
      [s, 0.13],
      [s + WINDOW.long / 2, 0.06],
      [s + WINDOW.long, 0.13],
    ])
      across(stage, q, (b, far) => {
        b.kind = KIND.steel
        b.glow = 0.06
        for (const [k0, k1] of PANES) {
          const pts = Array.from({ length: k1 - k0 + 1 }, (_, i) => {
            const a = sideAt(k0 + i)
            return [
              Math.cos(a) * 4.08,
              TANK.up + Math.sin(a) * 4.08,
              0,
            ] as const
          })
          pipe(b, '#6fa3a6', pts, wide, far ? 4 : 8)
          if (far || wide < 0.1) continue
          for (let i = 0; i < 9; i++)
            rivet(b, sideAt(k0 + ((i + 0.5) / 9) * (k1 - k0)), 0, 3.94)
        }
        b.glow = 0
      })
  // Rings of light run ahead of whoever is in there.
  for (let s = s0 + 5; s < s1 - 2; s += 8)
    across(stage, s, (b, far) => {
      b.kind = KIND.plain
      b.glow = 0.95
      const pts = arch(4.02, 0).map(([x, y]) => [x, y, 0] as const)
      pipe(b, s % 16 < 8 ? '#ffb03c' : '#7ff0d8', pts, 0.09, far ? 3 : 5)
      b.glow = 0
      if (far) return
      // Plates meet halfway between two rings, in a seam with rivets.
      b.kind = KIND.steel
      const seam = arch(4.1, 0).map(([x, y]) => [x, y, -4] as const)
      pipe(b, '#5f8f93', seam, 0.07, 4)
      for (let i = 1; i < 28; i++) {
        const a = sideAt(i / 2)
        for (const z of [-3.72, -4.28])
          ball(
            b,
            '#a9c4c4',
            Math.cos(a) * 4.08,
            TANK.up + Math.sin(a) * 4.08,
            z,
            0.075,
            undefined,
            6,
            4,
          )
      }
      b.kind = KIND.plain
    })
  for (let s = s0 + 1; s <= s1; s += 5.4)
    across(stage, s, (b, far) => {
      b.kind = KIND.steel
      pipe(
        b,
        '#3d4654',
        arch(4.86, 0).map(([x, y]) => [x, y, 0] as const),
        0.16,
        far ? 3 : 6,
      )
      b.kind = KIND.plain
    })
  yield 'hoops'
  // Those who live on its walls swim along with the race.
  for (let s = s0 + 9, i = 0; s < s1 - 6; s += 4, i++)
    across(stage, s, (b, far) => {
      const e = i % 2 ? 1 : -1
      const a = 0.32 + hash(i * 3.7) * 0.22
      const [c, h] = [Math.cos(a), Math.sin(a)]
      moved(
        b,
        () => sliceFish(b, far, -e, i),
        // From flat on a page to flat on the wall.
        (v) => {
          const r = 4.04 - v.z
          v.set(e * (c * r - h * v.y), 1.9 + h * r + c * v.y, e * v.x)
        },
      )
    })
  yield 'fish'
  // Both mouths: a thick ring, and at the front a nose that nobody gets hurt on.
  for (const s of [s0 + 0.6, s1])
    across(stage, s, (b, far) => {
      b.kind = KIND.gloss
      pipe(
        b,
        YOLK,
        arch(4.5, 0).map(([x, y]) => [x, y, 0] as const),
        0.42,
        far ? 5 : 12,
      )
      if (s > s0 + 2) return
      for (const e of [-1, 1]) {
        b.kind = KIND.rubber
        for (let i = 0; i < 4; i++)
          b.tube(
            i % 2 ? WHITE : RED,
            e * 4.3,
            -0.2 + i * 0.75,
            0.9,
            0.95,
            e * 4.3,
            0.5 + i * 0.75,
            0.9,
            0.95,
            far ? 8 : 16,
          )
        // A finger to each side, on posts.
        b.kind = KIND.plain
        b.box('#8a5a36', e * 4.3, 4.4, 0.6, 0.3, 4, 0.3)
      }
      b.kind = KIND.plain
    })
  const face = roadSite(stage, s0 + 0.6)
  const at = (
    text: string,
    lat: number,
    up: number,
    w: number,
    h: number,
    back: string,
    ink = WHITE,
  ) =>
    stage.letter(
      face,
      text,
      up,
      1,
      w,
      h,
      { back, edge: WHITE, ink, lit: true },
      lat,
    )
  at('GOLD ROAD', -8.6, 6.9, 6.6, 1.7, '#e08a00')
  at('SPLASH', 0, 8.4, 5.6, 1.7, '#1f8f9a')
  at('SHORT & KNOBBLY', 8.8, 6.9, 7, 1.7, '#c8321f')
  across(stage, s0 + 0.6, (b) => {
    for (const lat of [-8.6, 8.8])
      for (const e of [-2.7, 2.7])
        b.box('#8a5a36', lat + e, 3.4, 0.6, 0.24, 6.4, 0.24)
    for (const [lat, up, w] of [
      [-8.6, 6.9, 7.1],
      [0, 8.4, 6],
      [8.8, 6.9, 7.5],
    ])
      b.box('#8a5a36', lat, up, 0.8, w, 2.1, 0.24)
    b.box('#8a5a36', 0, 7, 0.7, 0.3, 1.6, 0.3)
  })
  // Its name, for those who take the outer chute.
  const out = roadSite(stage, (s0 + s1) / 2, -4.2, 0)
  const yaw = out.yaw + Math.PI / 2
  stage.letter({ ...out, yaw }, 'LINDSAY WATER WORKS', 5.1, 0.35, 15, 2.1, {
    back: '#fff3dc',
    edge: '#c8462a',
    ink: '#c8462a',
  })
  stage.letter({ ...out, yaw }, 'NOT A SWIMMING POOL', 3.5, 0.8, 8.6, 1, {
    back: '#1f6f73',
    edge: '#fff3dc',
    ink: '#fffaf0',
    slim: true,
  })
}

/** The end of the line, and the other side: boards split like straws. */
function gap(stage: Stage) {
  for (const [s, way] of [
    [GAP.s0, -1],
    [GAP.s1, 1],
  ]) {
    const p = sampleAt(stage.track, s)
    across(stage, s, (b, far) => {
      b.kind = KIND.wood
      for (let i = 0; i < (far ? 6 : 17); i++) {
        const u = -1 + (i / (far ? 5 : 16)) * 2
        const lat = u < 0 ? -u * -p.leftW : u * p.rightW
        const long = 0.7 + hash(i * 3.7 + s) * 2.4
        b.box(
          STAVES[i % 4],
          lat,
          floorAt(p, lat) - 0.35 - long * 0.1,
          (way * long) / 2,
          0.86,
          0.2,
          long + 0.6,
          { x: way * 0.16, y: (hash(i + s) - 0.5) * 0.2 },
        )
      }
      if (way < 0) {
        for (let i = 0; i < 12; i++) {
          b.kind = KIND.plain
          b.box(
            i % 2 ? INK : YOLK,
            -7.4 + i * 1.34,
            -1.1,
            -0.5,
            1.34,
            0.7,
            0.16,
          )
        }
      }
      b.kind = KIND.plain
    })
  }
  // Flags on both sides of the leap.
  for (const s of [GAP.s0 - 3, GAP.s1 + 4])
    for (const side of [-1, 1]) {
      const p = sampleAt(stage.track, s)
      const x = side < 0 ? -p.leftW - 0.6 : p.rightW + 0.6
      const y = floorAt(p, x)
      across(stage, s, (b) => {
        b.box(CREAM, x, y + 2.6, 0, 0.2, 6, 0.2)
        b.kind = KIND.fabric
        b.sway = 0.7
        b.box(
          s < GAP.s1 ? RED : GREEN,
          x + side * 1.3,
          y + 4.7,
          0,
          2.6,
          1.5,
          0.06,
        )
        b.sway = 0
        b.kind = KIND.plain
      })
    }
}

/** Names, jokes and those who watch, all along the way. */
function* beside(stage: Stage) {
  // Over the avenue: what drivers below read, and then those above.
  const over = roadSite(stage, 704)
  const south = { ...over, yaw: 0 }
  const p = sampleAt(stage.track, 704)
  stage.letter(
    south,
    'ORANGES HAVE THE RIGHT OF WAY',
    -1.4,
    p.leftW + 1.4,
    17,
    2,
    { back: '#c8321f', edge: '#ffe9a8', ink: '#fffaf0', lit: true },
  )
  const north = roadSite(stage, 532)
  stage.letter(
    { ...north, x: 0, yaw: 0, z: north.z + 14.4 },
    'THE ORANGE RUN',
    -2.6,
    0,
    15,
    2.4,
    { back: '#d8632a', edge: '#ffe9a8', ink: '#fffaf0', lit: true },
  )
  yield 'names'
  const note = (
    s: number,
    lat: number,
    text: string,
    w: number,
    h: number,
    back: string,
    ink = WHITE,
  ) => {
    const q = sampleAt(stage.track, s)
    const side = Math.sign(lat)
    const x = side * ((side < 0 ? q.leftW : q.rightW) + 0.9)
    const y = floorAt(q, x)
    stage.letter(
      roadSite(stage, s, x + (side * w) / 2 - side * 0.8, y),
      text,
      2.7,
      0.2,
      w,
      h,
      { back, edge: CREAM, ink, lit: true },
    )
    across(stage, s, (b) => {
      b.kind = KIND.wood
      b.box('#8a5a36', x + side * 0.2, y + 0.9, 0, 0.3, 4.6, 0.3)
      b.box(
        '#8a5a36',
        x + (side * w) / 2 - side * 0.8,
        y + 2.7,
        0,
        w + 0.4,
        h + 0.4,
        0.2,
      )
      b.kind = KIND.plain
    })
  }
  note(392, -1, 'IN THE KEY OF VITAMIN C', 8.4, 1.4, GREEN)
  note(436, 1, 'PEEL OUT!', 5.4, 1.6, RUST)
  note(478, -1, 'PLEASE DO NOT BRUISE', 7.4, 1.4, '#2f6a8f')
  note(646, -1, 'ZEST AHEAD', 5.6, 1.5, YOLK, INK)
  note(GAP.s0 - 26, 1, 'FLUME CLOSED. GOOD LUCK', 8.4, 1.5, YOLK, INK)
  note(GAP.s1 + 8, -1, 'TOLD YOU', 4.4, 1.3, GREEN)
  yield 'notes'
  // Keepers and children on little platforms at the lip.
  for (const [s, side, many] of [
    [408, -1, 3],
    [462, -1, 4],
    [524, 1, 5],
    [548, -1, 4],
    [650, 1, 5],
    [668, -1, 3],
    [714, -1, 5],
    [760, 1, 4],
  ]) {
    const q = sampleAt(stage.track, s)
    const x = side * ((side < 0 ? q.leftW : q.rightW) + 1.7)
    const y = floorAt(q, x - side * 1.7) - 0.6
    across(stage, s, (b, far) => {
      const long = many * 1.3 + 0.8
      b.kind = KIND.wood
      b.box(TIMBER[0], x, y, 0, 2.6, 0.22, long)
      b.box('#8a5a36', x, y - 0.6, 0, 0.4, 1, long * 0.8)
      for (const e of [-1, 1])
        b.box(
          '#8a5a36',
          x + side * 1.2,
          y + 0.6,
          (e * long) / 2,
          0.16,
          1.3,
          0.16,
        )
      b.box(WHITE, x + side * 1.2, y + 1.15, 0, 0.12, 0.14, long)
      b.kind = KIND.plain
    })
    for (let i = 0; i < many; i++)
      stage.stand(
        roadSite(stage, s + (i - (many - 1) / 2) * 1.3, x, y + 0.1),
        (b, far) =>
          folk(b, far, {
            seed: s + i * 3.3,
            pose: i % 2 ? 'cheer' : 'wave',
            hop: 0.4,
            hat: i % 3 ? undefined : ORANGE,
          }),
        1,
        (side * Math.PI) / 2,
      )
  }
  yield 'keepers'
  // Flags over the first bank and the half-pipe.
  for (const s of [372, 398, 424, 450, 476, 648, 672]) {
    const q = sampleAt(stage.track, s)
    const at = (side: number) => {
      const x = side * ((side < 0 ? q.leftW : q.rightW) + 0.5)
      return [
        q.x - q.nx * x,
        q.y + Math.max(floorAt(q, -q.leftW), floorAt(q, q.rightW)) + 3.6,
        q.z - q.nz * x,
      ] as [number, number, number]
    }
    const [near] = stage.plot.at(s)
    bunting(near, at(-1), at(1), {
      n: 18,
      size: 0.8,
      sag: 1.1,
      colors: [ORANGE, WHITE, MINT, YOLK],
    })
    across(stage, s, (b) => {
      for (const side of [-1, 1]) {
        const x = side * ((side < 0 ? q.leftW : q.rightW) + 0.5)
        const y = floorAt(q, x)
        const top = Math.max(floorAt(q, -q.leftW), floorAt(q, q.rightW)) + 3.7
        b.box('#8a5a36', x, (y + top) / 2 - 0.5, 0, 0.2, top - y + 1, 0.2)
      }
    })
  }
}

/** Where the brook begins and ends: also at the toys, which stay dry. */
const ENDS = [366, TUNE.s0, TUNE.s1, TABLE.s0, TABLE.s1, FORK.s0 - 4].concat(
  FORK.s1 + 4,
  GAP.s0,
  GAP.s1 + 2,
  JUICER - 12,
)

/** Water runs down the middle, and a few oranges with it. */
function trickle(stage: Stage) {
  for (const [a, z, wide] of [
    [366, GAP.s0, 1.5],
    [GAP.s1 + 2, JUICER - 12, 1.2],
  ]) {
    sweep(
      stage,
      a,
      z,
      (s, p, far) => {
        // A brook has no ruler: it wanders, and it is never as wide twice.
        const mid = Math.sin(s * 0.09) * 0.4 + Math.sin(s * 0.31) * 0.16
        const tip = Math.min(1, ...ENDS.map((e) => Math.abs(s - e) / 7))
        const w =
          wide * (0.5 + 0.2 * Math.sin(s * 0.23) + hash(s) * 0.14) * tip ** 0.6
        return [-1, -0.8, -0.3, -0.16, 0.34, 0.46, 0.86, 1].map((u) => {
          const lat =
            mid + u * w + (Math.abs(u) < 0.5 ? Math.sin(s * 0.6) * 0.12 : 0)
          return [lat, skinAt(p, lat, far) + 0.05] as const
        })
      },
      (s, k) =>
        (s > FORK.s0 - 4 && s < FORK.s1 + 4) || inTune(s) || onTable(s)
          ? null
          : k === 0 || k === 6
            ? // Foam, wherever a board sticks out.
              hash(s * 1.3 + k) > 0.55
              ? '#e2f7f4'
              : '#3b93a3'
            : k === 2 || k === 4
              ? hash(s * 0.7 + k) > 0.35
                ? '#8fd9de'
                : '#3d9bab'
              : pickOf(['#2f8ba0', '#358fa5', '#2b8399'], s + k),
      { step: 2, long: 8, kind: KIND.gloss },
    )
  }
  // More of it stands in the tank.
  sweep(
    stage,
    FORK.s0 + 3,
    FORK.s1 - 2,
    (_, p, far) => FLOOR.map((lat) => [lat, floorOf(p, lat, far)] as const),
    (_, k) => (k === 0 || k === 4 ? '#1d7f8a' : '#38a8b2'),
    { step: 2, long: 8, kind: KIND.tile, glow: 0.12 },
  )
}

export function* flume(stage: Stage) {
  yield* outside(stage)
  yield* trestle(stage)
  arches(stage)
  yield* tank(stage)
  gap(stage)
  trickle(stage)
  yield 'water'
  yield* toys(stage)
  yield* murals(stage)
  yield* beside(stage)
  // What fell off on the way lies below in heaps.
  for (const [s, lat] of [
    [420, -16],
    [500, 18],
    [690, 16],
  ]) {
    const at = stage.site(s, lat)
    stage.stand(at, (b, far) => {
      heap(b, 0, 0, 2.6, 2.2, 1.5, far ? 0.8 : 0.42, s)
      crate(b, far, 2, true, s)
    })
  }
}
