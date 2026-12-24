// The night of the frost: drifts against fences and trunks, and the tracks of
// those who were here before.
import type { GpBoostPad, GpSample } from '../../../../gp/types'
import { sampleAt } from '../../course'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball } from '../../shapes'
import type { Site, Stage } from '../../stage'
import { coarser } from './fruit'
import { plan, type Rut, RUTS } from './orchard'
import { TREES } from './place'

/** Stretches that are drawn one by one: from, to. */
export const SNOWY = [
  [0, 74],
  [74, 162],
  [836, 902],
  [902, 966],
  [966, 1034],
  [1034, 1100],
  [1100, 1166],
  [1284, 1362],
] as const

const SNOW = ['#f6f9ff', '#edf3ff', '#fbfdff', '#e6eefc'] as const
/** What wheels leave: grey, wet, with earth in it. */
const SLUSH = ['#b4bac9', '#c3c9d6', '#a9adbb', '#aca5a4', '#ced4e0'] as const
/** Marks a strip whose middle is slush and whose edges are snow. */
const TRACKS: readonly string[] = SNOW.slice()

const wave = (s: number, k: number) =>
  0.5 + 0.3 * Math.sin(s * 0.31 + k * 2.1) + 0.2 * Math.sin(s * 0.83 + k * 5.3)

/** The wheels of the grove, one by one: in the alleys and over the yard. */
let known: { track: Stage['track']; list: Rut[] } | undefined
function wheels(stage: Stage): Rut[] {
  if (known?.track !== stage.track)
    known = {
      track: stage.track,
      list: [
        ...plan(stage).lanes.flatMap(({ from, to, l, r, seed, mid, room }) =>
          r((from + to) / 2) - l((from + to) / 2) < 3
            ? []
            : [-1, 1].map((e) => ({
                from,
                to,
                seed: seed + e,
                at: (s: number) => mid(s) + e * 0.78 * room(s),
              })),
        ),
        ...RUTS,
      ],
    }
  return known.list
}

/** All the snow of one stretch, in metres from `at`. */
export const drifts =
  (stage: Stage, a: number, z: number, at: Site) => (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    joint(root, 0, 0, 0, (b: Bag) => {
      b.kind = KIND.snow
      const put = (p: GpSample, lat: number, up: number, color: string) =>
        b.vert(
          p.x - p.nx * lat - at.x,
          p.y - p.ny * lat + up - at.y,
          p.z - p.nz * lat - at.z,
          ink(color),
        )
      /** Strips along the road. `row` gives them from left to right. */
      const along = (
        from: number,
        to: number,
        step: number,
        row: (s: number, p: GpSample) => readonly (readonly [number, number])[],
        tones: readonly string[],
        seed: number,
      ) => {
        for (let s = from; s < to - 0.01; s += step) {
          const t = Math.min(to, s + step)
          const [p, q] = [sampleAt(stage.track, s), sampleAt(stage.track, t)]
          const [l, m] = [row(s, p), row(t, q)]
          for (let k = 0; k + 1 < l.length; k++) {
            const some = tones === TRACKS ? (k === 2 ? SLUSH : SNOW) : tones
            const c = some[Math.floor(hash(s + k * 3 + seed) * some.length)]
            b.quad(
              put(p, ...l[k], c),
              put(p, ...l[k + 1], c),
              put(q, ...m[k], c),
              put(q, ...m[k + 1], c),
            )
          }
        }
      }
      const field = a > 830 && a < 1150
      const step = far ? 4 : 2
      const tracks = field ? wheels(stage) : []
      // Against the fences: high here, almost nothing there.
      for (const e of [-1, 1])
        along(
          a,
          z,
          step,
          (s, p) => {
            const w =
              e < 0 ? p.leftW + p.leftShoulder : p.rightW + p.rightShoulder
            const h = (field ? 0.75 : 0.42) * wave(s, e) ** 1.6
            const wide =
              (field ? 2.4 : 1.3) * (0.5 + 0.7 * wave(s * 1.3, e + 4))
            const cut = [
              [w - wide, 0.015],
              [w - wide * 0.72, 0.05 + h * 0.22],
              [w - wide * 0.4, 0.05 + h * 0.62],
              [w - wide * 0.14, 0.05 + h * 0.96],
              [w + 0.12, 0.05 + h],
            ].map(([lat, up]) => [e * lat, up] as const)
            return e < 0 ? cut.reverse() : cut
          },
          SNOW,
          e,
        )
      if (a === 74)
        // On the way to the hall only wheels have cleared the road.
        for (const [k, [l, r]] of [
          [-9.6, -5.2],
          [-4.8, -3.7],
          [-3.3, 1.5],
          [1.95, 3],
          [3.4, 9.6],
        ].entries())
          along(
            96,
            z,
            far ? 4 : 1,
            (s) => {
              const m = (l + r) / 2 + 0.5 * Math.sin(s * 0.09)
              const h =
                ((r - l) / 2) *
                Math.max(
                  0,
                  Math.min(
                    1,
                    0.93 + 0.16 * Math.sin(s * 0.27 + k * 2.7),
                    (s - 96) / 9,
                    (z - s) / 9,
                  ),
                )
              const rag = (n: number) =>
                0.07 * Math.sin(s * 1.7 + n * 3 + k) +
                0.16 * (hash(Math.round(s) + n * 13 + k * 7) - 0.5)
              return [
                [m - h + rag(1), 0.02],
                [m - h * 0.7 + rag(2), 0.055],
                [m + h * 0.7 + rag(3), 0.055],
                [m + h + rag(4), 0.02],
              ]
            },
            SNOW,
            k,
          )
      if (field) {
        // Blown up round every trunk, more of it on the side of the wind.
        TREES.forEach(({ s, lat }, i) => {
          if (s < a || s >= z) return
          const p = sampleAt(stage.track, s)
          for (const [dx, dz, r, h] of [
            [0.1, 0.2, 1.15, 0.36],
            [0.75, 0.7, 0.8, 0.24],
            [-0.5, 0.75, 0.62, 0.17],
          ]) {
            const k = 0.85 + hash(i * 3.1 + r) * 0.35
            // Half of each lies below the ground, and it is low: few faces do.
            coarser(
              b,
              () =>
                ball(
                  b,
                  SNOW[i % 4],
                  p.x - p.nx * lat - at.x + dx,
                  p.y - p.ny * lat - at.y + 0.03,
                  p.z - p.nz * lat - at.z + dz,
                  r * k,
                  h * k,
                  far ? 7 : 18,
                  far ? 3 : 6,
                ),
              0,
            )
          }
        })
        // On bare ground the wind spread sheets of it, none like the other.
        for (let s = a + 3, i = 0; s < z - 3; s += 2.6, i++) {
          const p = sampleAt(stage.track, s)
          const open = s < 850 || s > 1086 || (s > 943 && s < 992)
          if (!open) continue
          const r = 1.6 + hash(i * 3.1 + a) * 2.6
          const lat = (hash(i * 7.3 + a) - 0.5) * (p.leftW + p.rightW - 2 * r)
          along(
            Math.max(a, s - r),
            Math.min(z, s + r),
            far ? 2 : 0.5,
            (q) => {
              const u = (q - s) / r
              const w = r * 0.8 * Math.sqrt(Math.max(0, 1 - u * u))
              const bay = (k: number) =>
                0.82 +
                0.2 * Math.sin(q * 1.9 + i * k) +
                0.12 * Math.sin(q * 4.7 + i * k * 2.3)
              const [l, m] = [bay(1.7), bay(4.3)]
              const top = 0.03 + 0.03 * Math.min(1, w)
              return [
                [lat - l * w, 0.012],
                [lat - l * w * 0.7, top],
                [lat + m * w * 0.7, top],
                [lat + m * w, 0.012],
              ]
            },
            SNOW,
            i,
          )
        }
        // Wheels pressed the snow into slush and threw it up on both sides.
        for (const { from, to, at: way, seed } of tracks) {
          const [s0, s1] = [Math.max(a, from + 2), Math.min(z, to - 2)]
          if (s1 - s0 < 3) continue
          const rag = (s: number, k: number) =>
            0.07 * Math.sin(s * 1.9 + k * 2.6 + seed) +
            0.12 * (hash(Math.round(s * 2) + k * 17 + seed) - 0.5)
          along(
            s0,
            s1,
            far ? 4 : 1,
            (s) => {
              const m = way(s)
              // Here and there wind has filled them again.
              const open = Math.max(
                0,
                Math.min(
                  1,
                  0.75 + 1.1 * Math.sin(s * 0.23 + seed * 1.7),
                  (s - s0) / 3,
                  (s1 - s) / 3,
                ),
              )
              const w = 0.2 * open
              // Low and soft, with a long slope to the outside.
              return [
                [m - (w + 0.62) * open + rag(s, 1) * 2 * open, 0.028],
                [m - w - 0.16 * open + rag(s, 2) * open, 0.03 + 0.012 * open],
                [m - w * 0.8 + rag(s, 3) * 0.4 * open, 0.042],
                [m + w * 0.8 + rag(s, 4) * 0.4 * open, 0.042],
                [m + w + 0.16 * open + rag(s, 5) * open, 0.03 + 0.012 * open],
                [m + (w + 0.62) * open + rag(s, 6) * 2 * open, 0.028],
              ]
            },
            TRACKS,
            seed,
          )
        }
      }
      b.kind = KIND.plain
    })
    return root
  }

/** Two sleepers for each arrow, with bolts, and worn earth round it. */
export const frames =
  (stage: Stage, pads: readonly GpBoostPad[], at: Site) => (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    joint(root, 0, 0, 0, (b: Bag) => {
      pads.forEach((d, i) => {
        const p = sampleAt(stage.track, d.s)
        b.place(
          p.x - p.nx * d.lateral - at.x,
          p.y - p.ny * d.lateral - at.y,
          p.z - p.nz * d.lateral - at.z,
          p.yaw,
        )
        // It is ragged, and longer where they arrive and leave.
        const n = far ? 12 : 30
        const [w, l] = [d.halfW + 0.75, d.halfL + 1.7]
        b.kind = KIND.dirt
        const mid = b.vert(0, 0.055, 0, ink('#8a5c36'))
        const rim = Array.from({ length: n }, (_, k) => {
          const a = (k / n) * Math.PI * 2
          const r = 0.86 + 0.24 * hash(k * 2.7 + i * 11)
          return b.vert(
            Math.cos(a) * w * r,
            0.042,
            Math.sin(a) * l * r,
            ink('#9c6b41'),
          )
        })
        rim.forEach((v, k) => b.tri(mid, rim[(k + 1) % n], v))
        for (const e of [-1, 1]) {
          const x = e * (d.halfW + 0.24)
          b.kind = KIND.wood
          b.box('#5b4030', x, 0.07, 0, 0.26, 0.2, d.halfL * 2 + 0.5)
          if (far) continue
          b.kind = KIND.steel
          for (const z of [-1, 0, 1])
            ball(b, '#aeb6ba', x, 0.17, z * d.halfL * 0.9, 0.06, 0.04, 7, 4)
        }
      })
      b.home()
      b.kind = KIND.plain
    })
    return root
  }
