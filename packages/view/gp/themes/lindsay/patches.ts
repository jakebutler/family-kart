// Mud, ice and wet ground on the field. Each one follows the way of the
// field, and lies there only on its own laps.
import type { GpHazardDef } from '../../../../gp/types'
import { type Actor, actor } from '../../cast'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { joint } from '../../rig'
import type { Stage } from '../../stage'
import type { Frame } from '../../theme'
import { roadSite } from './sweep'

type Kind = {
  /** Colours from the rim to the middle. */
  rings: readonly [color: string, share: number, up: number, kind: number][]
  /** How ragged its edge is. */
  rough: number
}

const KINDS: Record<string, Kind> = {
  mud: {
    rings: [
      ['#8f6236', 1, 0.05, KIND.dirt],
      ['#6f4526', 0.93, 0.13, KIND.dirt],
      ['#5a3519', 0.8, 0.07, KIND.gloss],
      ['#6b4322', 0.4, 0.07, KIND.gloss],
    ],
    rough: 0.13,
  },
  ice: {
    rings: [
      ['#f4fbff', 1, 0.05, KIND.snow],
      ['#ffffff', 0.92, 0.14, KIND.snow],
      ['#9fdcf6', 0.82, 0.08, KIND.gloss],
      ['#c9efff', 0.45, 0.08, KIND.gloss],
    ],
    rough: 0.1,
  },
  spray: {
    rings: [
      ['#8a7a48', 1, 0.05, KIND.dirt],
      ['#6f7f3f', 0.9, 0.06, KIND.dirt],
      ['#5fa9b8', 0.62, 0.07, KIND.gloss],
      ['#74bfca', 0.3, 0.07, KIND.gloss],
    ],
    rough: 0.16,
  },
}

/** One blot of ground, `far` or not, round the middle of its zone. */
function blot(b: Bag, far: boolean, stage: Stage, h: GpHazardDef, own: Kind) {
  const s1 = h.s1 ?? h.s + 10
  const [mid, half] = [(h.s + s1) / 2, Math.abs(s1 - h.s) / 2]
  const wide = (h.wide ?? 8) / 2
  const home = roadSite(stage, mid)
  const n = far ? 14 : 44
  const at = (a: number, q: number, up: number) => {
    const wave =
      1 +
      own.rough *
        (Math.sin(a * 3 + h.id) * 0.5 +
          Math.sin(a * 7 + h.id * 2.3) * 0.3 +
          Math.sin(a * 13 + h.id * 5.1) * 0.2)
    // A round box fills its zone better than an egg.
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const k = (q * wave) / Math.pow(c ** 4 + s ** 4, 0.25)
    const p = roadSite(
      stage,
      mid + s * half * k,
      (h.lat ?? 0) + c * wide * k,
      up,
    )
    return [p.x - home.x, p.y - home.y, p.z - home.z] as const
  }
  own.rings.forEach(([color, share, up, kind], i) => {
    b.kind = kind
    const next = own.rings[i + 1]
    for (let k = 0; k < n; k++) {
      const [a0, a1] = [(k / n) * Math.PI * 2, ((k + 1) / n) * Math.PI * 2]
      const c = ink(color)
      const tone = 0.93 + hash(k * 3 + i) * 0.14
      const put = (a: number, q: number, y: number) =>
        b.vert(...at(a, q, y), c, tone)
      if (next)
        b.quad(
          put(a0, share, up),
          put(a1, share, up),
          put(a0, next[1], next[2]),
          put(a1, next[1], next[2]),
        )
      else b.tri(put(a0, share, up), put(a1, share, up), put(0, 0, up))
    }
  })
  b.kind = KIND.plain
  if (far) return
  if (h.look === 'ice')
    // Scratches of skates and light.
    for (let i = 0; i < 16; i++) {
      const a = hash(h.id + i) * 6.3
      const q = 0.2 + hash(h.id * 3 + i) * 0.5
      const [x0, y0, z0] = at(a, q, 0.11)
      const [x1, y1, z1] = at(a + 0.25, q + 0.12, 0.11)
      b.tube('#ffffff', x0, y0, z0, 0.03, x1, y1, z1, 0.03, 3, false)
    }
  if (h.look === 'mud') {
    // Ruts of those who went through before.
    for (const side of [-0.32, 0.3])
      for (let i = -8; i < 8; i++) {
        // Water stands in them, between two low banks.
        const spot = (u: number, o: number, up: number, c: string) => {
          const p = roadSite(
            stage,
            mid + (u / 8) * half * 0.84,
            (h.lat ?? 0) + side * wide + Math.sin(u * 0.7) * 0.3 + o,
            up,
          )
          return b.vert(p.x - home.x, p.y - home.y, p.z - home.z, ink(c))
        }
        for (const [l, r, ul, ur, c, kind] of [
          [-0.42, -0.2, 0.08, 0.17, '#7d5230', KIND.dirt],
          [-0.2, 0.2, 0.1, 0.1, '#4a3a34', KIND.gloss],
          [0.2, 0.42, 0.17, 0.08, '#7d5230', KIND.dirt],
        ] as const) {
          b.kind = kind
          b.quad(
            spot(i, l, ul, c),
            spot(i, r, ur, c),
            spot(i + 1, l, ul, c),
            spot(i + 1, r, ur, c),
          )
        }
        b.kind = KIND.plain
      }
    for (let i = 0; i < 9; i++) {
      const [x, y, z] = at(hash(h.id * 7 + i) * 6.3, 0.95, 0.05)
      b.lump('#7d5230', x, y, z, 0.3 + hash(i) * 0.3, 0.2, 0.4, i)
    }
  }
}

/** A sprinkler that turns in the middle, under its own rainbow. */
function sprinkler(b: Bag, far: boolean) {
  b.kind = KIND.steel
  b.tube('#c3ced4', 0, 0, 0, 0.1, 0, 1.5, 0, 0.08, 7)
  b.kind = KIND.gloss
  b.box('#e5382f', 0, 1.55, 0, 0.3, 0.2, 1)
  b.box('#e5382f', 0, 0.1, 0, 1.4, 0.16, 1.4)
  b.kind = KIND.plain
  const n = far ? 9 : 22
  b.glow = 0.55
  ;['#ff5a4a', '#ff9a2e', '#ffd23f', '#5fd87a', '#4aa8ff', '#a77bf0'].forEach(
    (c, k) => {
      const r = 6.4 - k * 0.26
      for (let i = 0; i < n; i++) {
        const [a, e] = [(i / n) * Math.PI, ((i + 1) / n) * Math.PI]
        b.tube(
          c,
          Math.cos(a) * r,
          Math.sin(a) * r,
          0,
          0.12,
          Math.cos(e) * r,
          Math.sin(e) * r,
          0,
          0.12,
          far ? 3 : 5,
          false,
        )
      }
    },
  )
  b.glow = 0
}

export type Mine = { a: Actor; play(f: Frame): boolean }

export function patches(stage: Stage, phone: boolean): Mine[] {
  return stage.track.hazards.flatMap((h) => {
    const own = KINDS[h.look ?? '']
    if (!own || h.kind !== 'zone') return []
    const mid = roadSite(stage, (h.s + (h.s1 ?? h.s)) / 2)
    const half = Math.abs((h.s1 ?? h.s) - h.s) / 2
    const a = actor(
      (far) => {
        const root = joint(null, 0, 0, 0)
        joint(root, 0, 0, 0, (b) => blot(b, far, stage, h, own))
        if (h.look === 'spray') {
          const { p } = mid
          const lat = h.lat ?? 0
          const g = joint(root, -p.nx * lat, 0, -p.nz * lat, (b) =>
            sprinkler(b, far),
          )
          g.rotation.y = -p.yaw
        }
        return root
      },
      phone,
      half + (h.wide ?? 8),
    )
    a.reach = 180
    a.rig.root.position.set(mid.x, mid.y, mid.z)
    a.at.set(mid.x, mid.y, mid.z)
    const [l0, l1] = [h.lap0 ?? 1, h.lap1 ?? 99]
    return [{ a, play: (f: Frame) => f.lap >= l0 && f.lap <= l1 }]
  })
}
