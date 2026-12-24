// The Juicer: the biggest kitchen machine in Tulare County. The flume ends in
// its bowl, and karts come out of the spout. Next to it stands the glass.
import type * as T from 'three'
import { part } from '../../cast'
import { hash, ink, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, hoop, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { slice } from './models'
import {
  CREAM,
  GREEN,
  INK,
  JUICER,
  MINT,
  ORANGE,
  RED,
  WHITE,
  YOLK,
} from './place'
import { across, roadSite, sweep } from './sweep'

/** Its middle, and the height of the bowl's floor above the road there. */
export const PRESS = { s: JUICER - 1, up: 9.6, r: 11.5 }
/** The glass: beside the road, right of the spout. */
export const GLASS = { s: 806, lat: 21, r: 5.6, tall: 17 }

export const JUICE = '#ff9a1a'
const TAU = Math.PI * 2

function press(stage: Stage) {
  const { s, up, r } = PRESS
  across(stage, s, (b, far) => {
    const n = far ? 14 : 40
    // Two fat legs in enamel, with the road between them.
    b.kind = KIND.gloss
    for (const e of [-1, 1]) {
      b.box(MINT, e * 10.6, 3, 0, 7, 11.4, 15)
      b.box(CREAM, e * 10.6, 8.5, 0, 7.5, 0.6, 15.6)
      b.box(GREEN, e * 10.6, -1.4, 0, 7.4, 2.2, 15.4)
      for (const z of [-7.5, 7.5])
        b.tube(
          MINT,
          e * 14.1,
          -2.4,
          z,
          1.1,
          e * 14.1,
          8.6,
          z,
          1.1,
          far ? 6 : 14,
        )
    }
    b.box(MINT, 0, 8.1, 0, 15, 1.6, 15)
    // The bowl, ribbed like the real thing.
    lathe(
      b,
      (ring, k) =>
        ring < 1 && k % 4 < 2 ? '#ffa840' : k % 2 ? CREAM : '#ffe9bd',
      0,
      up - 0.9,
      0,
      [
        [7.4, 0],
        [r, 1.5],
        [r + 1.4, 4],
        [r + 1.7, 4.2],
        [r + 1.2, 4.3],
        [r - 0.4, 2],
        [6, 1.1],
      ],
      n,
    )
    b.kind = KIND.chrome
    lathe(
      b,
      '#eef4f5',
      0,
      up + 3.1,
      0,
      [
        [r + 1.5, 0],
        [r + 1.9, 0.2],
        [r + 1.9, 0.5],
        [r + 1.3, 0.6],
      ],
      n,
    )
    // Juice stands in it.
    b.kind = KIND.gloss
    b.glow = 0.28
    lathe(
      b,
      JUICE,
      0,
      up + 0.9,
      0,
      [
        [r + 0.3, 0],
        [0, 0.05],
      ],
      n,
    )
    b.glow = 0
    if (far) return
    // Knobs, a dial and a cord, as on the one at home.
    b.kind = KIND.gloss
    for (const e of [-1, 1]) {
      b.tube(INK, e * 10.6, 5.8, 7.4, 1.7, e * 10.6, 5.8, 7.8, 1.6, 24)
      b.tube(RED, e * 10.6, 5.8, 7.7, 1.25, e * 10.6, 5.8, 8.3, 1.05, 24)
      b.box(WHITE, e * 10.6, 6.3, 8.34, 0.24, 1, 0.1)
      b.kind = KIND.plain
      for (let i = 0; i < 9; i++) {
        const a = -0.8 + (i / 8) * 4.75
        b.glow = i < 6 ? 0.9 : 0.4
        ball(
          b,
          i < 6 ? '#ffd24a' : '#ff5a3a',
          e * 10.6 + Math.cos(a) * 2.3,
          5.8 + Math.sin(a) * 2.3,
          7.6,
          0.16,
          undefined,
          6,
          4,
        )
      }
      b.glow = 0
      b.kind = KIND.gloss
      // Its mouth is padded.
      for (let i = 0; i < 7; i++)
        b.tube(
          i % 2 ? WHITE : RED,
          e * 6.7,
          -0.3 + i * 1.05,
          7.6,
          0.62,
          e * 6.7,
          0.72 + i * 1.05,
          7.6,
          0.62,
          14,
        )
    }
    b.kind = KIND.rubber
    pipe(
      b,
      '#2f343c',
      [
        [14, 0.4, -4],
        [18, -0.6, -6],
        [22, -1, -2],
        [27, -1.4, -5],
      ],
      0.42,
      8,
    )
    b.box(INK, 28, -1, -5.4, 2.6, 2, 2)
    b.kind = KIND.chrome
    for (const z of [-0.5, 0.5])
      b.box('#e8eef0', 30, -0.8, -5.4 + z, 1.6, 0.2, 0.3)
    b.kind = KIND.plain
  })
  const back = roadSite(stage, s)
  stage.letter(back, 'THE JUICER', 8.15, 7.62, 13, 1.7, {
    back: '#c8321f',
    edge: '#ffe9a8',
    ink: '#fff8e8',
    lit: true,
  })
  for (const [lat, text] of [
    [-10.6, 'PULSE'],
    [10.6, 'HUG'],
  ] as const)
    stage.letter(
      back,
      text,
      3.1,
      7.62,
      3.6,
      0.9,
      {
        back: '#fff3dc',
        edge: '#2f7f5e',
        ink: '#2f7f5e',
      },
      lat,
    )
  stage.lamp(back, '#ffb03c', 24, 2, 13)
  // What everybody sees who looks back, and the drivers of the street too.
  const out = roadSite(stage, s)
  stage.letter(
    { ...out, yaw: out.yaw + Math.PI },
    'FRESH KARTS DAILY',
    8.15,
    7.62,
    12,
    1.7,
    {
      back: '#d8632a',
      edge: '#ffe9a8',
      ink: '#fff8e8',
      lit: true,
      slim: true,
    },
  )
}

/** Between the legs: padded walls, and the lit underside of the bowl. */
function tunnel(stage: Stage) {
  const { s } = PRESS
  for (const e of [-1, 1])
    sweep(
      stage,
      s - 7.4,
      s + 7.4,
      () => {
        const up: [number, number][] = [
          [e * 7, -1],
          [e * 7, 1.6],
          [e * 6.9, 4.2],
          [e * 6.6, 7.2],
        ]
        return e > 0 ? up : up.reverse()
      },
      (q, k) => {
        const row = e > 0 ? k : 2 - k
        return (Math.floor(q / 2) + row) % 2 ? '#ffb648' : '#fff1cf'
      },
      { step: 2, long: 4, kind: KIND.rubber, glow: 0.2 },
    )
  across(stage, s, (b, far) => {
    // A slice of orange as wide as the road, that glows from within.
    const n = far ? 20 : 60
    b.kind = KIND.gloss
    b.glow = 0.5
    const top = ink('#ffd9a0')
    b.quad(
      b.vert(-7.4, 7.28, -7.6, top, 0.8),
      b.vert(7.4, 7.28, -7.6, top, 0.8),
      b.vert(-7.4, 7.28, 7.6, top, 0.8),
      b.vert(7.4, 7.28, 7.6, top, 0.8),
    )
    const hub = b.vert(0, 7.1, 0, ink('#fff1cf'))
    for (let i = 0; i < n; i++) {
      const [a0, a1] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]
      const pith = i % (n / 10) === 0
      const at = (a: number, r: number, c: string) =>
        b.vert(Math.cos(a) * r, 7.1, Math.sin(a) * r, ink(c))
      const c = pith ? '#fff1cf' : i % 3 ? '#ffa62e' : '#ffb648'
      b.tri(hub, at(a0, 6, c), at(a1, 6, c))
      b.quad(
        at(a0, 6, '#fff1cf'),
        at(a0, 6.5, '#fff1cf'),
        at(a1, 6, '#fff1cf'),
        at(a1, 6.5, '#fff1cf'),
      )
    }
    b.glow = 0
    b.kind = KIND.plain
  })
  stage.lamp(roadSite(stage, s), '#ffb648', 12, 2, 5.5)
}

/** Curtains of juice at the spout, and the puddle below. */
function spill(stage: Stage) {
  across(stage, JUICER + 6.5, (b, far) => {
    for (const e of [-1, 1]) {
      // It runs over a steel lip and falls as one thick, folded sheet.
      b.kind = KIND.chrome
      b.box('#eef4f5', e * 10.5, 9.2, 0.2, 9.2, 0.5, 2.6)
      b.box('#eef4f5', e * 10.5, 9.5, 1.3, 9.2, 1, 0.3)
      b.kind = KIND.gloss
      b.glow = 0.3
      const [cols, rows] = far ? [8, 3] : [44, 12]
      const grid = Array.from({ length: rows + 1 }, (_, j) => {
        const v = j / rows
        return Array.from({ length: cols + 1 }, (_, i) => {
          const u = i / cols
          const fold =
            Math.sin(u * 31 + e) * 0.3 + Math.sin(u * 73 + e * 2) * 0.12
          // Fingers of it reach the ground first.
          const drop = Math.min(1, v * (1 + 0.1 * Math.sin(u * 47)))
          const out = Math.sin(Math.min(1, v * 2.4) * (Math.PI / 2))
          const y = 9.6 - 10 * drop ** 1.25
          const bright = 0.5 + 0.5 * Math.sin(u * 31 + e + 0.9)
          return b.vert(
            e * (6.1 + u * 8.6 + v * 0.7 * u),
            y,
            0.6 - out * 2.6 - fold * (0.35 + v * 0.65) - v * 0.5,
            ink(v > 0.93 ? '#ffe9b8' : bright > 0.62 ? '#ffbe52' : JUICE),
            0.8 + bright * 0.36,
          )
        })
      })
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const q = [
            grid[j][i],
            grid[j][i + 1],
            grid[j + 1][i],
            grid[j + 1][i + 1],
          ]
          if (e > 0) b.quad(q[0], q[1], q[2], q[3])
          else b.quad(q[1], q[0], q[3], q[2])
        }
      if (far) continue
      // Foam where it lands.
      b.glow = 0.2
      for (let i = 0; i < 26; i++)
        ball(
          b,
          i % 3 ? '#fff0c8' : '#ffd98a',
          e * (6.2 + (i / 25) * 9.2),
          0.1 + hash(i * 3 + e) * 0.2,
          -2.6 - hash(i * 7 + e) * 1.5,
          0.3 + hash(i + e) * 0.42,
          undefined,
          8,
          5,
        )
    }
    b.kind = KIND.gloss
    b.glow = 0.3
    // A pool with a ragged rim on either side.
    for (const e of [-1, 1]) {
      const c = ink('#ffa62e')
      const hub = b.vert(e * 11, 0.06, -4, c)
      const n = 18
      const rim = Array.from({ length: n }, (_, k) => {
        const a = (k / n) * Math.PI * 2
        const q = 1 + 0.24 * Math.sin(a * 3 + e) + 0.12 * Math.sin(a * 5)
        return b.vert(
          e * 11 + Math.cos(a) * 5 * q,
          0.05,
          -4 + Math.sin(a) * 6 * q,
          c,
        )
      })
      for (let k = 0; k < n; k++) b.tri(hub, rim[(k + 1) % n], rim[k])
    }
    b.glow = 0
    b.kind = KIND.plain
  })
}

/** A glass as tall as a church, with everything that belongs to it. */
function glass(stage: Stage) {
  const { s, lat, r, tall } = GLASS
  const at = stage.site(s, lat)
  stage.stand(at, (b, far) => {
    const n = far ? 12 : 36
    b.kind = KIND.wood
    b.tube('#c98d52', 0, -1, 0, r + 1.6, 0, 0.5, 0, r + 1.6, n)
    // The glass itself: shine on its sides, a thick foot and a bright rim.
    b.kind = KIND.glass
    for (let i = 0; i < (far ? 5 : 13); i++) {
      const a = (i / (far ? 5 : 13)) * Math.PI * 2
      b.glow = 0.3
      b.tube(
        '#f2ffff',
        Math.cos(a) * r * 0.86,
        0.6,
        Math.sin(a) * r * 0.86,
        0.1,
        Math.cos(a) * (r + 0.06),
        tall,
        Math.sin(a) * (r + 0.06),
        0.1,
        4,
        false,
      )
    }
    b.glow = 0.45
    for (const [y, q, w] of [
      [tall, r + 0.08, 0.24],
      [0.7, r * 0.84, 0.4],
    ]) {
      const ring = Array.from({ length: n + 1 }, (_, k) => {
        const a = (k / n) * Math.PI * 2
        return [Math.cos(a) * q, y, Math.sin(a) * q] as const
      })
      pipe(b, '#e9fdff', ring, w, far ? 4 : 8)
    }
    b.glow = 0
    // The straw, bent toward the road.
    b.kind = KIND.gloss
    const straw = (u: number) =>
      u < 0.72
        ? ([-1.4 - u * 3, 4 + u * 25, -1] as const)
        : ([-3.6 - (u - 0.72) * 22, 22 + (u - 0.72) * 5, -1] as const)
    for (let i = 0; i < 18; i++)
      b.tube(
        i % 2 ? WHITE : RED,
        ...straw(i / 18),
        0.62,
        ...straw((i + 1.02) / 18),
        0.62,
        far ? 6 : 16,
        i === 17,
      )
    // A slice on the rim, a cherry, and an umbrella.
    slice(b, far, r * 0.7, tall + 1.6, r * 0.72, 3.6)
    b.kind = KIND.wood
    b.tube('#e2b676', 1.4, tall * 0.6, -2, 0.13, 4.2, tall + 7, -3.4, 0.13, 6)
    b.kind = KIND.fabric
    lathe(
      b,
      (_, k) => (k % 2 ? RED : YOLK),
      4.2,
      tall + 4.4,
      -3.4,
      [
        [4.6, 0],
        [2.4, 1.7],
        [0, 2.5],
      ],
      far ? 8 : 16,
    )
    b.kind = KIND.plain
  })
  stage.lamp(at, '#ffa53c', 22, 1.8, 8)
  stage.letter(
    { ...at, yaw: roadSite(stage, s).yaw + 0.35 },
    'SQUEEZED WITH LOVE',
    5.4,
    r + 0.5,
    9.4,
    1.8,
    { back: '#fff3dc', edge: '#d8632a', ink: '#d8632a', lit: true },
  )
}

/** Metres from the foot of the glass to the juice when it is full. */
const FULL = GLASS.tall * 0.86

/** What the glass holds: every kart that is squeezed adds to it. */
export function brew(far: boolean) {
  const { r, tall } = GLASS
  const root = joint(null, 0, 0, 0)
  const n = far ? 12 : 36
  joint(root, 0, 0.6, 0, (b) => {
    b.kind = KIND.gloss
    b.glow = 0.22
    lathe(
      b,
      (_, k) => (k % 7 === 0 ? '#ffb540' : JUICE),
      0,
      0,
      0,
      [
        [r * 0.8, 0],
        [r * 0.86, FULL * 0.33],
        [r * 0.91, FULL * 0.66],
        [r * 0.96, FULL],
      ],
      n,
    )
    b.glow = 0
    b.kind = KIND.plain
  }).name = 'juice'
  joint(root, 0, FULL, 0, (b) => {
    b.kind = KIND.gloss
    b.glow = 0.3
    lathe(
      b,
      (ring) => (ring ? '#ffc04a' : '#ffdc8a'),
      0,
      0,
      0,
      [
        [r * 0.965, 0],
        [r * 0.84, 0.12],
        [0, 0.05],
      ],
      n,
    )
    b.glow = 0
    b.kind = KIND.plain
  }).name = 'top'
  for (const [i, [x, z]] of [
    [-2, 1.6],
    [1.6, 2.2],
    [2.6, -1.4],
  ].entries())
    joint(root, x, FULL, z, (b) => {
      b.kind = KIND.glass
      b.box('#e4fbff', 0, 0, 0, 1.9, 1.9, 1.9)
      b.kind = KIND.plain
    }).name = `ice${i}`
  // When it is full it runs over: tongues down the side, longer and longer.
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + hash(i) * 0.3
    const long = 3 + hash(i * 3.1) * 7
    joint(
      root,
      Math.cos(a) * (r + 0.2),
      tall + 0.1,
      Math.sin(a) * (r + 0.2),
      (b) => {
        b.kind = KIND.gloss
        b.glow = 0.2
        const wide = 0.5 + hash(i * 7.7) * 0.4
        b.tube(
          JUICE,
          0,
          0,
          0,
          wide,
          0,
          -long,
          0,
          wide * 0.7,
          far ? 5 : 10,
          false,
        )
        ball(b, '#ffb23a', 0, -long, 0, wide * 1.05, undefined, far ? 6 : 12, 7)
        ball(b, '#ffc04a', 0, 0, 0, wide * 1.2, wide * 0.7, far ? 6 : 12, 7)
        b.glow = 0
        b.kind = KIND.plain
      },
    ).name = `tongue${i}`
  }
  return root
}

/** Moves it to where it stands after so many glasses' worth, 0 to 1. */
export function pour(o: T.Object3D, level: number, over: number, t: number) {
  const juice = part(o, 'juice')
  const fit = (0.8 + 0.16 * level) / 0.96
  juice.scale.set(fit, level, fit)
  const y = 0.6 + FULL * level
  const top = part(o, 'top')
  top.position.y = y
  top.scale.set(fit, 1, fit)
  for (let i = 0; i < 3; i++) {
    const ice = part(o, `ice${i}`)
    ice.position.y = y + 0.4 + Math.sin(t * 1.3 + i * 2) * 0.14
    ice.rotation.set(
      0.3 + i * 0.3 + Math.sin(t + i) * 0.08,
      i + t * 0.1,
      i * 0.2,
    )
  }
  for (let i = 0; i < 11; i++) {
    const drip = part(o, `tongue${i}`)
    drip.visible = over > 0.02
    drip.scale.y = Math.max(0.02, Math.min(1, over * (1.2 - hash(i * 5) * 0.4)))
  }
}

export function squeezer(stage: Stage) {
  press(stage)
  tunnel(stage)
  spill(stage)
  glass(stage)
  // Hoops that lead the eye in.
  for (const s of [764, 772])
    across(stage, s, (b, far) => {
      b.kind = KIND.gloss
      const from = b.pos.length
      hoop(b, s < 770 ? ORANGE : YOLK, 0, 0, 0, 9.4, 0.5, 0.9, far ? 12 : 36)
      b.rework(from, (v) => v.set(v.z, v.y + 3.4, v.x))
      b.kind = KIND.plain
    })
}
