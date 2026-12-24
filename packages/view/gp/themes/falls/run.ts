// Life in the river: the salmon run, up to the falls and out of the water, and
// the catfish who keeps the post office.
import * as T from 'three'
import { blend, brows, egg, jaw, orbs, pill, twin } from '../../../cast/anatomy'
import { chain, limb, mix, mold, type Rib, rise } from '../../../cast/clay'
import { MAT } from '../../../cast/mats'
import type { Actor } from '../../cast'
import { reach } from '../../land'
import { type Bag, ease, hash, ink, KIND } from '../../mesh'
import { joint } from '../../rig'
import type { Stage } from '../../stage'
import type { Steps } from '../../steps'
import type { Frame } from '../../theme'
import { creature, enliven, frame, raise, stir, wave } from './beast'
import { FALLS } from './falls'
import { fish, fishers } from './fishers'
import { PERCHES } from './gorge'
import { MAIL } from './riverbed'

// ---- The run ----------------------------------------------------------------

const FISH = 30
/** Where they come from, and where they leap. */
const FROM = 946
const TO = FALLS.s1 + 1
const PACE = 5.2

/** One side of a fish, ring by ring: metres back, height, half width, colours. */
const RINGS = [
  [-0.62, 0, 0.02, 0.02],
  [-0.52, 0.01, 0.075, 0.08],
  [-0.36, 0.02, 0.13, 0.16],
  [-0.12, 0.05, 0.165, 0.25],
  [0.16, 0.04, 0.155, 0.24],
  [0.42, 0.01, 0.1, 0.16],
] as const
const TAIL = [
  [0, 0, 0.1, 0.16],
  [0.2, 0, 0.06, 0.1],
  [0.36, 0, 0.032, 0.07],
] as const

function hull(
  b: Bag,
  rings: typeof RINGS | typeof TAIL,
  far: boolean,
  k: number,
) {
  const n = far ? 6 : 12
  const red = ink(k % 3 ? '#e03c2c' : '#c92f3c')
  const back = ink('#8f1a24')
  const pale = ink('#ffa27c')
  const head = ink('#4d7f52')
  const c = new T.Color()
  let old: number[] | null = null
  for (const [z, y, w, h] of rings) {
    const row: number[] = []
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2
      const up = Math.cos(a)
      c.copy(red).lerp(up > 0 ? back : pale, Math.abs(up) ** 1.6 * 0.8)
      if (rings === RINGS) c.lerp(head, 1 - ease(-0.42, -0.24, z))
      row.push(b.vert(Math.sin(a) * w, y + up * h, z, c))
    }
    if (old)
      for (let i = 0; i < n; i++) b.quad(old[i], old[i + 1], row[i], row[i + 1])
    old = row
  }
}

/** A fan of skin between rays, seen from both sides. */
function fin(b: Bag, pts: readonly (readonly [number, number, number])[]) {
  const v = pts.map(([x, y, z], i) =>
    b.vert(x, y, z, ink(i ? '#ff7a4a' : '#a8242a')),
  )
  for (let i = 1; i + 1 < v.length; i++) {
    b.tri(v[0], v[i], v[i + 1])
    b.tri(v[0], v[i + 1], v[i])
  }
}

export function salmon(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let k = 0; k < FISH; k++) {
    const fish = joint(root, 0, 0, 0, (b) => {
      b.kind = KIND.gloss
      hull(b, RINGS, far, k)
      fin(b, [
        [0, 0.24, -0.1],
        [0, 0.42, 0],
        [0, 0.36, 0.14],
        [0, 0.22, 0.2],
      ])
      for (const s of [-1, 1]) {
        fin(b, [
          [s * 0.12, -0.08, -0.26],
          [s * 0.34, -0.16, -0.1],
          [s * 0.26, -0.18, 0.02],
          [s * 0.13, -0.12, -0.14],
        ])
        if (far) continue
        b.lump('#ffd23a', s * 0.095, 0.07, -0.42, 0.028, 0.04, 0.04, 1, 1)
        b.lump('#14161f', s * 0.117, 0.07, -0.425, 0.012, 0.024, 0.024, 1, 1)
      }
    })
    joint(fish, 0, 0.01, 0.42, (b) => {
      b.kind = KIND.gloss
      hull(b, TAIL, far, k)
      for (const s of [-1, 1])
        fin(b, [
          [0, 0, 0.3],
          [0, s * 0.3, 0.68],
          [0, s * 0.16, 0.62],
          [0, 0, 0.52],
        ])
    })
  }
  return root
}

// ---- The postmaster ---------------------------------------------------------

type Clerk = {
  f: ReturnType<typeof frame>
  tail: T.Group[]
  arms: T.Group[]
  hairs: T.Group[][]
}

const SKIN = '#7d8a72'
const BELLY = '#efe2b8'
const BLUE = '#27458a'

/** Old Whiskers: a catfish with a cap, a satchel and a letter for you. */
export const catfish = (far: boolean) =>
  creature(far, () => {
    const root = new T.Group()
    const f = frame(limb(root, 0, 0, 0), [0, 0, 0], [0, -0.35])
    const hue = (x: number, y: number, z: number) => {
      const spot = wave(x * 17 + z * 9) * wave(z * 13 + y * 15) > 0.62
      return mix(
        mix(SKIN, '#46543f', rise(0.1, 0.5, y) * 0.8 + (spot ? 0.25 : 0)),
        BELLY,
        rise(-0.05, -0.34, y),
      )
    }
    const tail = chain(
      f.torso,
      [0, 0, -0.2],
      [
        [0, 0, 0],
        [0, 0, 0.55],
        [0, 0, 1.05],
        [0, 0, 1.5],
        [0, 0, 1.95],
      ],
      (c) => {
        c.as(MAT.skin, 0.8).skin(
          (_u, _a, x, y, z) => hue(x, y, z),
          [
            [0, 0, -0.1, 0.36, 0.36],
            [0, 0.02, 0.2, 0.42, 0.42],
            [0, 0.02, 0.6, 0.33, 0.34],
            [0, 0, 1.05, 0.2, 0.24],
            [0, 0, 1.5, 0.1, 0.16],
            [0, 0, 1.72, 0.05, 0.13],
            [0, 0, 1.8, 0, 0.05],
          ],
          { steps: 18, sides: 20 },
        )
        const web = (ribs: Rib[]) =>
          c
            .as(MAT.skin, 0.6)
            .skin(
              (u, a) =>
                mix('#59664f', '#a8a878', 0.2 + 0.4 * u + 0.12 * wave(a * 24)),
              ribs,
              { steps: 7, sides: 10, across: [0, 0, 1] },
            )
        web([
          [0, 0.34, 0.2, 0.17, 0.035],
          [0, 0.6, 0.34, 0.12, 0.02],
          [0, 0.7, 0.44, 0],
        ])
        for (const s of [1, -1])
          web([
            [0, s * 0.02, 1.7, 0.13, 0.04],
            [0, s * 0.24, 1.94, 0.15, 0.022],
            [0, s * 0.44, 2.14, 0.08, 0.012],
            [0, s * 0.5, 2.2, 0],
          ])
      },
    ) as T.Group[]
    mold(f.head, (c) => {
      // Flat and wide, with cheeks that hang.
      c.as(MAT.skin, 0.85).sculpt(
        (x, y, z) => hue(x, y + 0.04, z),
        blend(
          0.14,
          egg(0, 0.04, 0.06, 0.4, 0.34, 0.36),
          egg(0, 0.02, -0.26, 0.38, 0.22, 0.24),
          twin(egg(0.24, -0.06, -0.24, 0.17, 0.15, 0.18)),
          twin(egg(0.2, 0.26, -0.12, 0.13, 0.13, 0.13)),
        ),
        [0, 0.02, -0.08],
        0.8,
        { fine: 1.3 },
      )
      c.as(MAT.skin, 0.5).ball('#6a2430', 0, -0.13, -0.34, 0.26, 0.05, 0.16)
      // The cap of the postal service, with a horn in brass.
      c.as(MAT.cloth, 0.1).lathe(BLUE, 0, 0.36, 0.08, [
        [0.27, 0],
        [0.28, 0.08],
        [0.34, 0.2],
        [0.33, 0.25],
        [0.2, 0.29],
        [0, 0.3],
      ])
      c.as(MAT.cloth, 0.1).ball('#1b2c5e', 0, 0.38, -0.2, 0.25, 0.03, 0.16)
      c.as(MAT.metal, 0.9).ball('#ffd15a', 0, 0.47, -0.21, 0.075, 0.075, 0.03)
      // Half moons of glass, for the small print.
      for (const s of [1, -1])
        c.as(MAT.metal, 0.9).hoop(
          '#d9b04a',
          s * 0.16,
          0.15,
          -0.5,
          0.115,
          0.016,
          { x: Math.PI / 2 - 0.25 },
        )
      c.as(MAT.metal, 0.9).rod(
        '#d9b04a',
        [-0.05, 0.17, -0.5],
        [0.05, 0.17, -0.5],
        0.012,
        0.012,
      )
    })
    jaw(
      f,
      [0, -0.1, 0],
      (c) =>
        c
          .as(MAT.skin, 0.85)
          .sculpt(
            (_x, y) => mix(BELLY, SKIN, rise(0, 0.08, y) * 0.5),
            blend(
              0.08,
              egg(0, -0.1, -0.24, 0.33, 0.1, 0.24),
              pill([-0.2, -0.06, -0.38], [0.2, -0.06, -0.38], 0.06, 0.06),
            ),
            [0, -0.1, -0.24],
            0.6,
          ),
      0.5,
    )
    orbs(f, {
      at: [0.19, 0.31, -0.2],
      r: 0.11,
      size: [1, 1, 1],
      iris: '#d98a2e',
      white: '#fff8e6',
      big: 0.75,
      out: 0.95,
      lid: '#5a6850',
      rim: '#1c2418',
      rest: 0.12,
      skin: (c) => c.as(MAT.skin, 0.8),
    })
    brows(f, [0.19, 0.46, -0.28], 0.17, 0.04, '#d8d4c0')
    // Whiskers that feel their way.
    const hairs = [
      [1, 0.02, 1],
      [-1, 0.02, 1],
      [1, -0.16, 0.7],
      [-1, -0.16, 0.7],
    ].map(
      ([s, y, k]) =>
        chain(
          f.head,
          [s * 0.32, y, -0.38],
          [
            [0, 0, 0],
            [s * 0.24 * k, -0.02, -0.06],
            [s * 0.48 * k, -0.1, 0.02],
            [s * 0.7 * k, -0.24, 0.14],
          ],
          (c) =>
            c.as(MAT.skin, 0.7).skin(
              (u) => mix('#5a6850', '#2f3a2c', u),
              [
                [0, 0, 0, 0.04],
                [s * 0.24 * k, -0.02, -0.06, 0.03],
                [s * 0.48 * k, -0.1, 0.02, 0.02],
                [s * 0.7 * k, -0.24, 0.14, 0.006],
              ],
              { steps: 12, sides: 7 },
            ),
        ) as T.Group[],
    )
    const arms = [1, -1].map((s) =>
      limb(f.torso, 0.36 * s, -0.1, -0.02, (c) => {
        c.as(MAT.skin, 0.7).skin(
          (u, a) =>
            mix('#59664f', '#a8a878', 0.2 + 0.5 * u + 0.12 * wave(a * 20)),
          [
            [0, 0, 0, 0.09, 0.05],
            [0.24 * s, -0.04, -0.06, 0.13, 0.035],
            [0.46 * s, -0.06, -0.1, 0.15, 0.022],
            [0.6 * s, -0.06, -0.1, 0.02, 0.012],
          ],
          { steps: 8, sides: 10, across: [0, 0, 1] },
        )
        if (s < 0) return
        // The letter that has waited since 1911.
        c.as(MAT.cloth, 0.2).soft(
          '#fff4dc',
          0.66,
          0.1,
          -0.13,
          0.46,
          0.3,
          0.02,
          0.008,
        )
        c.as(MAT.cloth, 0.3).soft(
          '#e8cfa0',
          0.66,
          0.13,
          -0.145,
          0.44,
          0.015,
          0.01,
        )
        c.as(MAT.paint, 0.8).ball(
          '#d8322a',
          0.66,
          0.1,
          -0.15,
          0.05,
          0.05,
          0.015,
        )
      }),
    )
    // A satchel over his shoulder.
    mold(f.torso, (c) => {
      c.as(MAT.cloth, 0.2).skin(
        '#7a4a2c',
        [
          [0.3, 0.32, 0.02, 0.05, 0.02],
          [0, 0.44, 0.06, 0.05, 0.02],
          [-0.34, 0.26, 0.1, 0.05, 0.02],
          [-0.46, -0.1, 0.12, 0.05, 0.02],
          [-0.44, -0.34, 0.12, 0.05, 0.02],
        ],
        { steps: 14, sides: 6, across: [0, 0, 1] },
      )
      c.as(MAT.cloth, 0.25).soft('#8f5a36', -0.5, -0.46, 0.12, 0.14, 0.34, 0.46)
      c.as(MAT.metal, 0.9).ball(
        '#ffd15a',
        -0.585,
        -0.46,
        0.12,
        0.02,
        0.05,
        0.05,
      )
    })
    root.userData.parts = { f, tail, arms, hairs } satisfies Clerk
    enliven(root, f)
    return root
  })

/** He looks out for customers, and waves the letter at everyone who passes. */
export function serve(o: T.Object3D, t: number) {
  const { f, tail, arms, hairs } = o.userData.parts as Clerk
  // Every so often he remembers whose it is.
  const u = (t % 6) / 6
  const call = ease(0.08, 0.2, u) * (1 - ease(0.62, 0.78, u))
  f.root.position.y = 0.09 * wave(t * 1.3)
  f.root.rotation.set(
    0.06 * wave(t * 1.1) - 0.14 * call,
    0.2 * wave(t * 0.5),
    0.05 * wave(t * 1.7),
  )
  f.head.rotation.set(
    -0.12 * call,
    0.3 * wave(t * 0.5 + 0.5),
    0.14 * wave(t * 0.9) + 0.12 * call,
  )
  tail.forEach((j, i) => {
    j.rotation.y = (0.05 + 0.1 * i) * wave(t * 2.6 - i * 0.8)
  })
  arms[0].rotation.set(0, 0.2 * call, 0.2 + call * (0.9 + 0.42 * wave(t * 9)))
  arms[1].rotation.set(0, 0, -0.2 + 0.25 * wave(t * 2.2))
  hairs.forEach((hair, i) =>
    hair.forEach((j, k) => {
      const s = i % 2 ? -1 : 1
      j.rotation.z = s * 0.16 * wave(t * 1.7 + i - k * 0.9)
      j.rotation.y = 0.2 * wave(t * 1.2 + i * 2 - k * 0.7)
    }),
  )
  stir(o, t, {
    gape: call * (0.4 + 0.4 * wave(t * 11)),
    joy: 0.4 + 0.5 * call,
    squint: 0.1,
  })
}

export type River = { actors: Actor[]; play(f: Frame): void }

export function* river(stage: Stage, phone: boolean): Steps<River> {
  const mid = stage.onRoad(876)
  const run = yield* raise(salmon, phone, 70)
  run.at.set(mid.x, mid.y + 4, mid.z)
  run.reach = 130
  yield 'salmon run'
  const clerk = yield* raise(catfish, phone, 3)
  yield 'postmaster'
  const bears = yield* raise(fishers, phone, 14)
  yield 'bears'
  PERCHES.forEach(({ s, side, turn }, i) => {
    const p = stage.sample(s)
    const at = stage.onRoad(s, side * (reach(p, side) - (i === 2 ? 0.9 : 0.5)))
    const o = bears.rig.root.children[i]
    o.position.set(at.x, i === 2 ? 0 : -0.3, at.z)
    o.rotation.y = Math.PI - at.yaw + turn
    if (!i) bears.at.copy(o.position)
  })
  bears.reach = 110
  const desk = stage.onRoad(MAIL.s - 0.4, MAIL.lat - 2.5)
  clerk.at.set(desk.x, desk.y + 2.3, desk.z)
  const host = clerk.rig.root
  host.position.copy(clerk.at)
  // Out of his door, and towards those who come down the river.
  host.rotation.y = Math.PI - desk.yaw - 0.55
  host.scale.setScalar(1.5)
  const { track } = stage
  const long = FROM - TO
  const seat = new T.Vector3()
  /** Where fish `k` is after `d` metres. Beyond `long` it leaps. */
  const swimAt = (k: number, d: number, t: number, out: T.Vector3) => {
    const s = FROM - Math.min(d, long)
    const i = Math.floor(s / 2)
    const p = track.samples[i]
    const q = track.samples[i + 1]
    const u = s / 2 - i
    const side = k % 3 ? -1 : 1
    const wide = Math.min(reach(p, side), 15)
    const lane = wide - 3.2 - 3.4 * hash(k * 3.1)
    // They all end up on the left, below the falls.
    const cross = ease(long * 0.72, long * 0.98, d)
    const lat =
      (side * lane + 0.7 * Math.sin(d * 0.21 + k)) * (1 - cross) -
      cross * (reach(p, -1) - 3.5 - 3 * hash(k))
    const deep = p.y + 1.1 + 2.6 * hash(k * 5.7)
    out.set(
      p.x + (q.x - p.x) * u - p.nx * lat,
      deep + 0.35 * Math.sin(t * 0.9 + k * 2) + cross * (-0.9 - deep),
      p.z + (q.z - p.z) * u - p.nz * lat,
    )
    if (d <= long) return out
    // Up, over, and almost.
    const v = (d - long) / 9
    out.x += p.nx * 5.4 * v
    out.z += p.nz * 5.4 * v
    out.y += (3.4 + 2.6 * hash(k * 9)) * 4 * v * (1 - v)
    return out
  }
  const from = new T.Vector3()
  return {
    actors: [run, clerk, bears],
    play({ t }) {
      run.live = clerk.live = bears.live = true
      bears.rig.root.children.forEach((o, i) => fish(o, i, t))
      serve(host, t)
      run.rig.root.children.forEach((o, k) => {
        const whole = long + 9
        const d = (t * PACE * (0.86 + 0.28 * hash(k * 2.7)) + k * 5.3) % whole
        swimAt(k, d, t, from)
        swimAt(k, Math.min(whole, d + 0.5), t + 0.08, seat)
        seat.sub(from)
        o.position.copy(from)
        const flat = Math.hypot(seat.x, seat.z) || 1e-3
        const beat = t * 9 + k * 1.9
        o.rotation.set(
          Math.max(-1.2, Math.min(1.2, Math.atan2(seat.y, flat))),
          Math.atan2(-seat.x, -seat.z) + 0.12 * wave(beat),
          0.1 * wave(t * 1.4 + k),
          'YXZ',
        )
        o.scale.setScalar((1.15 + 0.5 * hash(k * 4.4)) * ease(0, 6, d))
        o.children[0].rotation.y = 0.5 * wave(beat - 1.1)
      })
    },
  }
}
