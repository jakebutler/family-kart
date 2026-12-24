import { partDetail } from '../../geometry'
import {
  type Clay,
  mix,
  type Rib,
  ribAt,
  rise,
  split,
  type Triple,
} from '../clay'
import { MAT } from '../mats'
import {
  bucket,
  dash,
  hullOf,
  hullSticker,
  licence,
  line,
  lip,
  lit,
  louvres,
  onHull,
  paint,
  pipe,
  rim,
  rubber,
  seam,
  shell,
  steel,
  tailLamp,
  tray,
  tyre,
} from '../parts'
import type { Ride } from './kind'

const GREEN = '#0fa468'
const DEEP = '#0a6a4a'
const LIME = '#c8f542'
const BRASS = '#eaa12c'

const blade = hullOf(
  [
    [0.4, -1.42, 0, 0],
    [0.405, -1.38, 0.03, 0.018],
    [0.42, -1.2, 0.12, 0.06],
    [0.48, -0.9, 0.32, 0.14],
    [0.54, -0.45, 0.48, 0.2],
    [0.56, 0.05, 0.52, 0.24],
    [0.56, 0.5, 0.46, 0.24],
    [0.54, 0.86, 0.34, 0.2],
    [0.52, 0.98, 0.26, 0.15],
    [0.515, 1.02, 0.18, 0.1],
  ],
  2.3,
)
/** A leaf of enamel, with a rib down its middle and veins that stand proud. */
function frond(c: Clay, way: readonly Rib[], teeth = 6) {
  const p = paint(c, 0.6)
  p.skin((u) => mix(DEEP, '#2cc885', rise(0, 1, u)), way, {
    steps: 14,
    sides: 18,
    cup: 0.2,
  })
  const at = (u: number, side: number): Triple => {
    const [x, y, z, w, d = 0] = ribAt(way, u)
    // The edges run ahead of the middle, as the leaf is cupped.
    return [x + side * w, y + d * Math.sqrt(1 - side * side) + 0.002, z]
  }
  const vein = p.as(MAT.paint, 0.8)
  vein.skin(
    LIME,
    Array.from({ length: 9 }, (_, i): Rib => {
      const u = 0.03 + (i / 8) * 0.94
      return [...at(u, 0), 0.016 * (1 - u * 0.7), 0.007]
    }),
    { steps: 12, sides: 6, across: [1, 0, 0] },
  )
  if (partDetail() > 2) return
  for (let i = 0; i < teeth; i++)
    for (const s of [-1, 1]) {
      const u = 0.1 + (i / teeth) * 0.72
      vein.skin(
        LIME,
        [0, 0.35, 0.7, 0.93].map((k): Rib => [
          ...at(u + k * 0.13, s * k),
          0.008 * (1 - k * 0.6),
          0.005,
        ]),
        { steps: 5, sides: 5, across: [0, 0, 1] },
      )
    }
}

/** Moss: a great leaf with brass pipes and lamps like drops of dew. */
export const leafy: Ride = {
  rail: [0.68, 0.54, -0.7, 0.86],
  wreath: [0, 0.74, 1.04, 0.13],
  wheels: { x: 0.71, front: 0.31, rear: 0.38, width: 0.38 },
  springs: { tone: LIME, top: 0.56 },
  tire(c, r, w) {
    tyre(c, r, w, r * 0.63, { tread: 'chevron' })
    rim(c, {
      r: r * 0.63,
      h: w / 2,
      tone: LIME,
      lip: BRASS,
      spokes: 7,
      fat: 0.24,
      cap: '#ff9d1e',
    })
  },
  jets: [0.24, 0.6, 1.2, '#81f62b'],
  body(c) {
    tray(c, 0.94, -0.85, 0.96)
    shell(
      paint(c, 0.7),
      (_u, _a, _x, y, z) =>
        y < 0.45
          ? split(DEEP, GREEN, (y - 0.42) * 34)
          : mix(GREEN, '#1fc986', rise(-0.2, -1.2, z)),
      blade,
      26,
      22,
    )
    seam(c, blade, -0.3, 0.1, Math.PI - 0.1)
    seam(c, blade, 0.64, 0.1, Math.PI - 0.1)
    // Veins from the middle of the bonnet to its edges, and one behind.
    const vein = paint(c, 0.8)
    const mid = (from: number, to: number) =>
      line(
        vein,
        (k) => onHull(blade, from + (to - from) * k, 1.5708),
        0.016,
        LIME,
        20,
      )
    mid(0.03, 0.44)
    mid(0.82, 0.985)
    if (partDetail() < 3)
      for (let i = 0; i < 6; i++)
        for (const s of [-1, 1])
          line(
            vein,
            (k) =>
              onHull(
                blade,
                0.42 - i * 0.055 - k * 0.075,
                1.5708 - s * k * 1.25,
              ),
            0.008,
            LIME,
            8,
          )
    // A brass edge runs right round it.
    c.both((q) =>
      line(
        steel(q, 0.8),
        (k) => onHull(blade, 0.02 + k * 0.97, -0.12, 0.006),
        0.014,
        BRASS,
        26,
      ),
    )
    lip(c, '#5a3420', LIME, [0.79, 0.08, 0.39, 0.37], 0.042)
    bucket(c, '#6b4226', LIME, [0.86, 0.06, 0.41, 0.38], 0.2)
    dash(c, 0.86, -0.56, '#5a3420')
    hullSticker(c, blade, 'no3', -0.62, Math.PI / 2, 0.28, 0.72)
    rubber(c).ball('#0b0d16', 0, 0.515, 1.015, 0.16, 0.085, 0.02)
    tailLamp(c, 0, 0.515, 1.03, 0.055, {}, [1.6, 0.8])
    louvres(c, 0, 0.792, 0.7, 0.24, 3, 0.055, { x: 0.12 })
    c.both((q) => {
      // Leaves over the rear wheels, and small ones over those in front.
      frond(q.at(0.5, 0.64, 0.12, { y: 0.3, z: -0.14 }), [
        [0, -0.02, 0, 0.03, 0.02],
        [0.04, 0.16, 0.2, 0.19, 0.026],
        [0.08, 0.27, 0.48, 0.27, 0.028],
        [0.08, 0.26, 0.78, 0.2, 0.024],
        [0.05, 0.24, 1.02, 0.08, 0.016],
        [0.02, 0.3, 1.14, 0, 0],
      ])
      frond(
        q.at(0.42, 0.5, -0.98, { y: 0.55, z: -0.1 }),
        [
          [0, -0.02, 0, 0.02, 0.014],
          [0.04, 0.13, 0.14, 0.13, 0.02],
          [0.06, 0.2, 0.36, 0.17, 0.02],
          [0.05, 0.16, 0.56, 0.07, 0.014],
          [0.03, 0.18, 0.66, 0, 0],
        ],
        5,
      )
      steel(q, 0.8).skin(
        BRASS,
        [
          [0.18, 0.55, -0.92, 0.018],
          [0.22, 0.7, -1.0, 0.016],
          [0.25, 0.74, -1.12, 0.022],
        ],
        { steps: 8 },
      )
      const dew = q.at(0.26, 0.72, -1.17)
      lit(dew, 0.3, 'dark').ball('#fbffd0', 0, 0, -0.01, 0.062, 0.062, 0.058)
      steel(dew, 0.85).dome(BRASS, 0, 0, 0.01, 0.082, 0.075, 0.07, 0.12, {
        x: Math.PI / 2,
      })
      // Pipes of brass that curl, like a horn's.
      pipe(
        q,
        [
          [0.3, 0.42, 0.3],
          [0.5, 0.4, 0.5],
          [0.48, 0.44, 0.78],
          [0.3, 0.52, 0.9],
          [0.24, 0.6, 1.06],
        ],
        0.052,
        BRASS,
        1.6,
      )
      for (const [y, z] of [
        [0.4, 0.5],
        [0.47, 0.84],
      ])
        steel(q, 0.8).hoop('#b8701a', 0.48, y, z, 0.06, 0.016, {
          x: Math.PI / 2,
        })
      tailLamp(q, 0.4, 0.57, 0.93, 0.04)
    })
    // A ladybird that came along for the ride.
    const bug = c.at(0.24, 0.735, -0.52, { y: 0.7, z: -0.3, x: 0.18 })
    const spots: Triple[] = [
      [0.45, 0, 0.1],
      [-0.45, 0, 0.1],
      [0.35, 0, 0.6],
      [-0.35, 0, 0.6],
    ]
    paint(bug, 0).ball(
      (x, _y, z) => {
        const near = spots.map(([a, , b]) => 0.17 - Math.hypot(x - a, z - b))
        const m = Math.max(0.07 - Math.abs(x), ...near)
        return split('#e8261b', '#14161f', m * 14)
      },
      0,
      0.02,
      0,
      0.06,
      0.045,
      0.07,
    )
    bug.as(MAT.skin, 0.8).ball('#14161f', 0, 0.015, -0.066, 0.034, 0.028, 0.026)
    rubber(c).soft('#1b1f2e', 0, 0.4, 0.99, 0.5, 0.06, 0.04, 0.015)
    licence(c, 3, 0, 0.33, 1.04, 0.36)
  },
}
