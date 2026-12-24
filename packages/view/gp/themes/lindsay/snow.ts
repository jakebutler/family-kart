// The night of the frost: drifts against fences and trunks, and the tracks of
// those who were here before.
import type { GpSample } from '../../../../gp/types'
import { sampleAt } from '../../course'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball } from '../../shapes'
import type { Site, Stage } from '../../stage'
import { AISLE, POND, TREES } from './place'

/** Stretches that are drawn one by one: from, to. */
export const SNOWY = [
  [0, 74],
  [74, 144],
  [836, 902],
  [902, 966],
  [966, 1034],
  [1034, 1100],
  [1100, 1166],
  [1284, 1362],
] as const

const SNOW = ['#f6f9ff', '#edf3ff', '#fbfdff', '#e6eefc'] as const
/** Snow that was pressed flat lies in the shade of its own edge. */
const PRESSED = ['#b9c8e8', '#adbde2', '#c4d1ec'] as const

const wave = (s: number, k: number) =>
  0.5 + 0.3 * Math.sin(s * 0.31 + k * 2.1) + 0.2 * Math.sin(s * 0.83 + k * 5.3)

/** Middle of an alley, through both orchards and the yard between them. */
function alley(k: number, s: number) {
  const straight = k * AISLE
  const slant = (k + 0.5) * 9.4 + ((s - 996) / 14 - 3) * 3.4
  const u = Math.max(0, Math.min(1, (s - 944) / 46))
  return straight + (slant - straight) * u * u * (3 - 2 * u)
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
            const c = tones[Math.floor(hash(s + k * 3 + seed) * tones.length)]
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
            ball(
              b,
              SNOW[i % 4],
              p.x - p.nx * lat - at.x + dx,
              p.y - p.ny * lat - at.y + 0.03,
              p.z - p.nz * lat - at.z + dz,
              r * k,
              h * k,
              far ? 7 : 16,
              far ? 3 : 7,
            )
          }
        })
        // Two tractors and a family of karts have been this way.
        for (const [k, wheel, seed] of [
          [-2, 0.85, 1],
          [0, 0.55, 2],
          [1, 0.55, 3],
          [2, 0.85, 4],
        ])
          for (const e of [-1, 1])
            along(
              a,
              Math.min(z, 1100),
              far ? 6 : 2,
              (s) => {
                const mid =
                  alley(k, s) + Math.sin(s * 0.11 + seed) * 0.9 + e * wheel
                const w = wheel > 0.6 ? 0.2 : 0.13
                return s > POND.s0 - 8 && s < POND.s1 + 8 && mid < POND.lat1 + 2
                  ? [
                      [mid, 0],
                      [mid, 0],
                    ]
                  : [
                      [mid - w, 0.05],
                      [mid + w, 0.05],
                    ]
              },
              PRESSED,
              seed,
            )
      }
      b.kind = KIND.plain
    })
    return root
  }
