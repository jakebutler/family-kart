// The elk who cross the climb: two bulls, a cow, and a calf who is late.
import * as T from 'three'
import type { GpHazardPose } from '../../../../gp/types'
import { blend, brows, egg, jaw, orbs, pill, twin } from '../../../cast/anatomy'
import { mane, pelt, snout, throat } from '../../../cast/breed'
import {
  chain,
  type Clay,
  type Hue,
  limb,
  mix,
  mold,
  rise,
  split,
  type Tint,
  type Triple,
} from '../../../cast/clay'
import { ear } from '../../../cast/figure'
import { MAT } from '../../../cast/mats'
import type { Frame } from '../../theme'
import { creature, enliven, frame, glide, stir, Trail, wave } from './beast'

const TAN = '#b98c5a'
const SAND = '#d3ab74'
const UMBER = '#5a3a25'
const CREAM = '#f3e2bd'
const BONE = '#c9ab7c'
const TIP = '#f6ead0'
const HOOF = '#2a2226'
const STAND = 1.36

function coat(x: number, y: number, z: number): Tint {
  const patch = 1 - Math.hypot(x / 0.36, (y - 0.12) / 0.4)
  const back = mix(TAN, SAND, rise(0.1, 0.5, y + 0.05 * wave(z * 11)))
  const side = mix(back, UMBER, rise(-0.05, -0.42, y) * 0.8)
  return split(
    mix(side, UMBER, rise(-0.45, -0.95, z) * 0.55),
    CREAM,
    z > 0.6 ? patch * 7 + (z - 0.86) * 8 : -1,
  )
}

/** One beam that sweeps out, back and up, with tines along its front. */
function antler(c: Clay, s: number, big: number) {
  const p = c.as(MAT.skin, 0.35, 0, 0.4)
  const paint = (u: number): Hue => mix(BONE, TIP, u * u)
  const line: Triple[] = [
    [0, 0, 0],
    [0.16, 0.16, 0.08],
    [0.4, 0.42, 0.26],
    [0.58, 0.86, 0.3],
    [0.54, 1.3, 0.12],
    [0.44, 1.58, -0.06],
  ]
  const k = big
  p.hoop('#a08258', 0, 0.01, 0, 0.055, 0.028)
  p.skin(
    paint,
    line.map(([x, y, z], i): [number, number, number, number] => [
      x * k * s,
      y * k,
      z * k,
      i < 5 ? 0.052 - i * 0.006 : 0.004,
    ]),
    { steps: 14, sides: 7 },
  )
  const tine = (from: Triple, by: Triple, long: number) =>
    p.skin(
      paint,
      [0, 0.35, 0.75, 1].map((u): [number, number, number, number] => [
        (from[0] + by[0] * u * long) * k * s,
        (from[1] + by[1] * u * long + u * u * 0.1) * k,
        (from[2] + by[2] * u * long) * k,
        u < 1 ? 0.036 * (1 - u * 0.62) : 0.003,
      ]),
      { steps: 5, sides: 6 },
    )
  tine([0.05, 0.05, 0.01], [0.1, 0.34, -1], 0.4)
  tine([0.14, 0.15, 0.07], [0.2, 0.42, -1], 0.42)
  tine([0.42, 0.46, 0.27], [0.35, 0.6, -0.9], 0.42)
  tine([0.58, 0.84, 0.3], [0.5, 0.85, -0.5], 0.4)
  tine([0.55, 1.2, 0.17], [0.55, 0.8, 0.1], 0.34)
}

/** He walked through somebody's front garden last night. */
function garland(c: Clay) {
  const at = (u: number): Triple => [
    (u - 0.5) * 1.3,
    0.55 +
      0.35 * Math.abs(u - 0.5) +
      0.08 * wave(u * 25) -
      0.2 * Math.sin(u * Math.PI),
    0.12 + 0.1 * wave(u * 19 + 1),
  ]
  c.as(MAT.rubber, 0.3).skin(
    '#1f5a34',
    Array.from({ length: 25 }, (_, i): [number, number, number, number] => [
      ...at(i / 24),
      0.011,
    ]),
    { steps: 30, sides: 5 },
  )
  for (let i = 0; i < 12; i++) {
    const [x, y, z] = at((i + 0.5) / 12)
    c.as(MAT.glow, 0.5).ball(
      ['#ff4a3d', '#ffd24a', '#4ad0ff', '#7dff6a'][i % 4],
      x,
      y - 0.045,
      z,
      0.03,
      0.045,
      0.03,
    )
  }
}

type Leg = { hind: boolean; s: number; bones: T.Group[] }
type Parts = {
  f: ReturnType<typeof frame>
  neck: T.Group[]
  legs: Leg[]
  tail: T.Group
  nod: Trail
  hurt: number
}

type Sort = { size: number; horns: number; lights?: boolean; young?: boolean }
const HERD: Sort[] = [
  { size: 1.3, horns: 1.06, lights: true },
  { size: 1.14, horns: 0 },
  { size: 1.22, horns: 0.86 },
  { size: 0.84, horns: 0, young: true },
]

function one(root: T.Object3D, { size, horns, lights, young }: Sort) {
  const spot = limb(root, 0, 0, 0)
  const f = frame(spot, [0, STAND, 0], [1.02, -1.3])
  spot.scale.setScalar(size)
  mold(f.torso, (c) => {
    pelt(c, 0.05).sculpt(
      (x, y, z) => {
        const spots = young && y > 0 && wave(x * 23) * wave(z * 21 + 1) > 0.62
        const c = coat(x, y, z)
        return spots ? CREAM : c
      },
      blend(
        0.26,
        egg(0, 0.02, 0.5, 0.37, 0.43, 0.44),
        egg(0, -0.04, -0.02, 0.38, 0.43, 0.7),
        egg(0, 0, -0.6, 0.35, 0.5, 0.42),
        egg(0, 0.32, -0.52, 0.16, 0.2, 0.34),
      ),
      [0, 0, -0.05],
      1.5,
      { fine: 0.94, pole: [0, 1, 0], front: 1 },
    )
    if (young) return
    // A shaggy chest.
    mane(
      c,
      UMBER,
      [
        {
          n: 9,
          long: 0.34,
          wide: 0.1,
          at: (u) => [
            (u - 0.5) * 0.44,
            -0.26 - 0.1 * Math.sin(u * Math.PI),
            -0.86 + Math.abs(u - 0.5) * 0.4,
          ],
          way: (u) => [(u - 0.5) * 0.6, -1, -0.25],
        },
      ],
      0.05,
    )
  })
  const tail = limb(f.torso, 0, 0.3, 0.88, (c) =>
    pelt(c, 0.05).skin(
      CREAM,
      [
        [0, 0.02, -0.04, 0.05],
        [0, -0.05, 0.05, 0.065],
        [0, -0.2, 0.07, 0.045],
        [0, -0.25, 0.07, 0],
      ],
      { steps: 6, sides: 9 },
    ),
  )
  const neck = chain(
    f.torso,
    [0, 0.2, -0.78],
    [
      [0, 0, 0],
      [0, 0.44, -0.26],
      [0, 0.84, -0.44],
    ],
    (c) => {
      const tone = (y: number) =>
        mix(TAN, UMBER, young ? 0.25 : 0.85 - 0.4 * rise(0.5, 0.9, y))
      pelt(c, 0.075).skin(
        (_u, _a, _x, y) => tone(y),
        [
          [0, -0.3, 0.08, 0.25, 0.36],
          [0, -0.02, 0.02, 0.25, 0.37],
          [0, 0.42, -0.24, 0.185, 0.27],
          [0, 0.82, -0.42, 0.145, 0.19],
          [0, 0.93, -0.47, 0.06],
        ],
        { steps: 14, sides: 16 },
      )
      if (young) return
      mane(
        c,
        (_x, y) => mix(UMBER, '#3f2718', rise(0.4, -0.2, y)),
        [0, 1].map((k) => ({
          n: 7,
          long: 0.36,
          wide: 0.1,
          at: (u: number): Triple => [
            (k ? 1 : -1) * 0.07,
            0.62 - u * 0.72,
            -0.55 + u * 0.12 + 0.02 * k,
          ],
          way: (): Triple => [(k ? 1 : -1) * 0.25, -1, -0.3],
        })),
        0.06,
      )
    },
  ) as T.Group[]
  neck[1].add(f.head)
  f.head.position.set(0, 0.44, -0.24)
  mold(f.head, (c) => {
    pelt(c, 0.03).sculpt(
      (x, y, z) => {
        const a = Math.abs(x)
        const ring = 1 - Math.hypot((y - 0.06) / 0.075, (z + 0.16) / 0.088)
        const base = mix(young ? TAN : '#8a6440', TAN, rise(0.02, -0.3, z))
        return split(
          base,
          CREAM,
          Math.max(
            a > 0.1 ? ring * 2 : -1,
            (-0.5 - z) * 12 + (-0.08 - y) * 9 - 0.4,
          ),
          undefined,
          1 - 0.7 * rise(-0.35, -0.55, z),
        )
      },
      blend(
        0.11,
        egg(0, 0.03, 0, 0.17, 0.18, 0.21),
        pill([0, -0.02, -0.12], [0, -0.13, -0.5], 0.135, 0.095),
        twin(egg(0.05, -0.13, -0.55, 0.07, 0.075, 0.085)),
        twin(egg(0.11, 0.1, -0.12, 0.05, 0.045, 0.07)),
      ),
      [0, -0.04, -0.2],
      0.9,
      { fine: 1.17 },
    )
    snout(c, '#241a1c', 0, -0.075, -0.625, 0.072, 0.9)
    throat(c, -0.185, -0.42, 0.055, 0.1)
  })
  jaw(
    f,
    [0, -0.15, -0.14],
    (c) =>
      pelt(c, 0.02).sculpt(
        (_x, _y, z) => mix(CREAM, TAN, rise(-0.25, 0, z)),
        blend(
          0.06,
          egg(0, -0.06, -0.33, 0.055, 0.04, 0.12),
          pill([0, -0.05, -0.28], [0, -0.03, 0], 0.05, 0.08),
        ),
        [0, -0.05, -0.16],
        0.5,
      ),
    0.4,
  )
  orbs(f, {
    at: [0.135, 0.07, -0.15],
    r: young ? 0.068 : 0.058,
    size: [0.8, 1, 1],
    iris: '#4a2a14',
    white: '#f0e6d8',
    big: 0.95,
    out: 1.02,
    lid: '#7a5535',
    rim: '#1e120c',
    rest: 0.06,
    lash: !horns,
  })
  brows(f, [0.13, 0.155, -0.2], 0.05, 0.016, UMBER, { out: 0.8 })
  for (const s of [1, -1])
    ear(f, s, {
      at: [0.13, 0.13, 0.08],
      tall: young ? 0.34 : 0.3,
      wide: 0.085,
      lean: [1.05, -0.2, 0.1],
      back: '#8a6440',
      inner: '#e8c9a0',
      hair: CREAM,
      round: 0.35,
      thick: 0.03,
      loose: 0.4,
      fur: 0.02,
    })
  if (horns) {
    for (const s of [1, -1])
      mold(f.head, (c) =>
        antler(c.at(0.075 * s, 0.18, 0.02, { x: 0.22 }), s, horns),
      )
    if (lights) mold(f.head, (c) => garland(c.at(0, 0.18, 0.02, { x: 0.22 })))
  }
  // Legs: front left, front right, hind left, hind right.
  const legs = [
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ].map(([s, back]): Leg => {
    const hind = !!back
    const line: Triple[] = hind
      ? [
          [0, 0, 0],
          [0, -0.38, -0.12],
          [0, -0.72, 0.16],
          [0, -1.16, 0.06],
        ]
      : [
          [0, 0, 0],
          [0, -0.52, 0.02],
          [0, -1.0, 0],
          [0, -1.18, -0.03],
        ]
    const bones = chain(
      f.torso,
      [0.2 * s, hind ? -0.08 : -0.06, hind ? 0.5 : -0.58],
      line,
      (c) => {
        pelt(c, 0.035).skin(
          (_u, _a, _x, y) =>
            mix(TAN, UMBER, rise(-0.1, -0.6, y) * (young ? 0.4 : 0.9)),
          hind
            ? [
                [0, 0.18, 0.02, 0.14, 0.24],
                [0.02 * s, 0, 0, 0.17, 0.29],
                [0, -0.36, -0.1, 0.1, 0.14],
                [0, -0.7, 0.15, 0.056, 0.075],
                [0, -0.92, 0.11, 0.045, 0.05],
                [0, -1.12, 0.07, 0.056, 0.06],
                [0, -1.16, 0.06, 0.02],
              ]
            : [
                [0, 0.16, -0.02, 0.11, 0.2],
                [0.02 * s, 0, 0, 0.13, 0.2],
                [0, -0.34, 0.02, 0.08, 0.1],
                [0, -0.54, 0.02, 0.062, 0.07],
                [0, -0.82, 0.01, 0.043, 0.047],
                [0, -1.06, -0.01, 0.056, 0.06],
                [0, -1.12, -0.02, 0.02],
              ],
          { steps: 14, sides: 12 },
        )
        // Two toes to each hoof.
        const z = hind ? 0.02 : -0.06
        for (const e of [-1, 1])
          c.as(MAT.skin, 0.65).soft(
            HOOF,
            e * 0.034,
            -1.22,
            z,
            0.062,
            0.13,
            0.15,
            0.024,
            { y: -e * 0.12 },
            [0.8, 0.72],
          )
      },
    ) as T.Group[]
    return { hind, s, bones }
  })
  spot.userData.parts = {
    f,
    neck,
    legs,
    tail,
    nod: new Trail(),
    hurt: 0,
  } satisfies Parts
  enliven(spot, f)
  return spot
}

export const herd = (far: boolean) =>
  creature(far, () => {
    const root = new T.Group()
    for (const sort of HERD) one(root, sort)
    return root
  })

/** Trots, paws the ground, tosses its head. `far` is metres on the way. */
export function trot(
  o: T.Object3D,
  p: GpHazardPose,
  f: Frame,
  nth: number,
  far: number,
) {
  const parts = o.userData.parts as Parts
  const { f: fig, neck, legs, tail } = parts
  const { t, dt } = f
  const { size } = HERD[nth]
  const go = parts.nod.to(+p.active, dt, 7)
  const wait = p.cue ? 1 : 0
  parts.hurt = Math.max(f.struck?.(p.id) ?? 0, parts.hurt - dt / 1.1)
  const { hurt } = parts
  // A round of steps for every so many metres, shorter for the calf.
  const a = (far / (2.5 * size)) * Math.PI * 2 + nth
  const paw =
    wait * Math.max(0, wave(t * 1.3 + nth * 1.9)) * (nth === 1 ? 0 : 1)
  legs.forEach(({ hind, s, bones }, i) => {
    const phase = a + (hind ? 0 : 2.7) + (s > 0 ? 0.75 : 0)
    const swing = wave(phase)
    // The foot folds up on its way forward, and is straight on the ground.
    const fold = Math.max(0, Math.cos(phase)) * go
    const scrape = !hind && i === nth % 2 ? paw : 0
    const dig = wave(t * 11) * scrape
    if (hind) {
      bones[0].rotation.x = swing * 0.62 * go + 0.1 * go
      bones[1].rotation.x = -fold * 0.75 - swing * 0.18 * go
      bones[2].rotation.x = fold * 0.95 + 0.12 * go
    } else {
      bones[0].rotation.x = swing * 0.72 * go + scrape * 0.55 + dig * 0.28
      bones[1].rotation.x = -fold * 1.35 - scrape * 0.95 + dig * 0.2
      bones[2].rotation.x = -fold * 0.8 - scrape * 0.5
    }
    bones[0].rotation.z = s * 0.02
  })
  const bob = wave(a * 1 + 0.6)
  fig.root.position.y = STAND + go * (0.05 + Math.abs(bob) * 0.12)
  fig.torso.rotation.set(
    bob * 0.09 * go - hurt * 0.2,
    0,
    0.02 * wave(t * 1.2 + nth) * (1 - go),
  )
  // The head stays where it is while the body rocks below it.
  const toss = wait * Math.max(0, wave(t * 1.3 + nth * 1.9 + 2.4)) ** 2
  neck[0].rotation.x =
    0.16 * go - bob * 0.12 * go - paw * 0.4 + toss * 0.25 + hurt * 0.5
  neck[1].rotation.x = 0.1 * go - bob * 0.08 * go - paw * 0.25 + toss * 0.3
  fig.head.rotation.set(
    -0.12 - 0.12 * go + paw * 0.3 + toss * 0.2,
    // They look at whoever comes up the road.
    (wait * 0.75 + (1 - go) * 0.2 * wave(t * 0.7 + nth)) * 1,
    toss * 0.25 * wave(t * 9),
  )
  tail.rotation.set(
    -0.3 - go * 0.9,
    0,
    0.35 * wave(t * 6 + nth) * (1 - go) + 0.12 * wave(t * 17),
  )
  stir(o, t, {
    gape: toss * 0.7 + hurt + go * 0.12 * glide(-0.2, 0.6, wave(t * 5)),
    woe: hurt,
    look: wait * 0.6,
    joy: 0,
  })
}
