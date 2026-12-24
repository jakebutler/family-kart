import type * as T from 'three'
import { withDetail } from '../../../geometry'
import { blend, egg } from '../../../cast/anatomy'
import { limb } from '../../../cast/clay'
import { MAT } from '../../../cast/mats'
import { actor, part } from '../../cast'
import { reach } from '../../land'
import { type Bag, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import type { Act, Frame } from '../../theme'
import { freighter, herd } from './bay'
import { leg, struts } from './bridge'
import { INK, PAPER, RED } from './palette'

/** Karl, who is the fog, and whoever looms in him. */

/** How hard he blows: the effects write down what the foghorn does. */
export const GUST = { power: 0 }

/** Straight ahead of whoever comes off the cables, where the road turns away. */
function perch(stage: Stage) {
  const from = stage.sample(1146)
  const [fx, fz] = [Math.sin(from.yaw), -Math.cos(from.yaw)]
  const on = (far: number) => ({
    x: from.x + fx * far + from.nx * 3,
    y: stage.sample(1190).y - 2.5,
    z: from.z + fz * far + from.nz * 3,
  })
  return { home: on(66), before: on(44), facing: Math.atan2(fx, fz) }
}

/** Karl himself, about 4 m wide before he is scaled. He faces -z. */
export function karl(far: boolean) {
  const make = () => {
    const root = limb(null, 0, 0, 0)
    limb(root, 0, 0, 0, (c) => {
      const p = c.at(0, 0, 0)
      const puffs: [number, number, number, number][] = [
        [0, 1, 0, 0.98],
        [-1.12, 0.78, 0.05, 0.72],
        [1.15, 0.74, 0.05, 0.76],
        [-0.62, 1.62, 0.1, 0.62],
        [0.42, 1.78, 0.12, 0.68],
        [1.1, 1.34, 0.18, 0.5],
        [-1.3, 1.24, 0.2, 0.44],
        [-1.82, 0.48, 0.1, 0.44],
        [1.86, 0.44, 0.1, 0.46],
        [0, 2.18, 0.15, 0.34],
        [-0.5, 0.42, -0.14, 0.6],
        [0.55, 0.4, -0.12, 0.62],
      ]
      // Sunlight passes right through him.
      p.as(MAT.latex, 0).sculpt(
        '#fff8ee',
        blend(
          0.16,
          ...puffs.map(([x, y, z, r]) => egg(x, y, z, r, r, r * 0.92)),
        ),
        [0, 1.1, -0.2],
        3.4,
        { fine: 1 },
      )
      p.both((q) => {
        q.as(MAT.skin, 0.4).ball('#ffb3bd', 0.74, 0.95, -0.72, 0.19, 0.12, 0.1)
      })
    })
    // Eyes that blink, and brows that say it was not his idea.
    const eyes = limb(root, 0, 1.3, -0.84, (c) => {
      const p = c.at(0, 0, 0)
      p.both((q) => {
        q.as(MAT.skin, 0.95).ball('#241d33', 0.33, 0, 0, 0.13, 0.2, 0.09)
        q.as(MAT.plain, 0.9).ball('#ffffff', 0.29, 0.08, -0.08, 0.045)
        q.as(MAT.plain, 0.9).ball('#ffffff', 0.38, -0.06, -0.08, 0.022)
      })
    })
    eyes.name = 'eyes'
    limb(root, 0, 1.64, -0.82, (c) => {
      c.at(0, 0, 0).both((q) =>
        q
          .as(MAT.fur, 0.3)
          .rod('#c3cfe6', [0.2, 0.02, 0], [0.48, 0.1, 0.02], 0.05, 0.03),
      )
    }).name = 'brows'
    const smile = limb(root, 0, 0.94, -0.96, (c) => {
      const p = c.at(0, 0, 0)
      const at = (i: number): [number, number, number] => {
        const a = -1.15 + (i / 10) * 2.3
        return [
          Math.sin(a) * 0.32,
          0.18 - Math.cos(a) * 0.24,
          Math.abs(a) * 0.05,
        ]
      }
      for (let i = 0; i < 10; i++)
        p.as(MAT.skin, 0.6).rod('#4a3a5a', at(i), at(i + 1), 0.035, 0.035)
    })
    smile.name = 'smile'
    const blow = limb(root, 0, 0.94, -1, (c) => {
      const p = c.at(0, 0, 0)
      p.as(MAT.fur, 0.4).ball('#eaf0fb', 0, 0, 0.02, 0.24, 0.24, 0.12)
      p.as(MAT.skin, 0.5).ball('#3a2c4a', 0, 0, -0.06, 0.13, 0.13, 0.08)
    })
    blow.name = 'blow'
    return root as T.Group
  }
  const root = withDetail(far ? 3 : 1, make)
  root.userData.doll = { weave: 0.5 }
  return root
}

/** A bell buoy. It should float in the bay, but the fog is thick enough. */
export function buoy(far: boolean) {
  const n = far ? 10 : 30
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b: Bag) => {
    b.kind = KIND.steel
    lathe(
      b,
      RED,
      0,
      0,
      0,
      [
        [0.4, -1.5],
        [2, -0.7],
        [2.5, 0],
        [2.5, 0.55],
        [2.3, 0.7],
        [0, 0.72],
      ],
      n,
    )
    b.kind = KIND.gloss
    lathe(
      b,
      PAPER,
      0,
      0,
      0,
      [
        [2.52, 0.12],
        [2.56, 0.16],
        [2.56, 0.4],
        [2.52, 0.44],
      ],
      n,
    )
    b.kind = KIND.steel
    // A cage with a bell in it, and a lamp on top.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.78
      const [x, z] = [Math.cos(a), Math.sin(a)]
      b.tube(RED, x * 1.05, 0.6, z * 1.05, 0.08, x * 0.4, 3.9, z * 0.4, 0.06, 9)
    }
    for (const [y, r] of [
      [1.9, 0.82],
      [3.1, 0.58],
    ])
      pipe(
        b,
        RED,
        Array.from({ length: 21 }, (_, i) => {
          const a = (i / 20) * Math.PI * 2
          return [Math.cos(a) * r, y, Math.sin(a) * r] as const
        }),
        0.045,
        far ? 4 : 8,
      )
    b.kind = KIND.chrome
    lathe(
      b,
      '#e0b04a',
      0,
      1.7,
      0,
      [
        [0.46, 0],
        [0.4, 0.1],
        [0.28, 0.5],
        [0.2, 0.72],
        [0, 0.8],
      ],
      n,
    )
    b.kind = KIND.gloss
    b.tube(INK, 0, 3.85, 0, 0.44, 0, 4.05, 0, 0.44, n)
    b.glow = 1
    ball(b, '#7dff9a', 0, 4.35, 0, 0.3, 0.36, n, 10)
    b.glow = 0
    b.kind = KIND.plain
  })
  return root
}

/** Towers of the other bridge, which one only ever sees from the waist up. */
export const looming: Act = [
  // At night the lamps of the bridge shine into Karl's face.
  function (stage: Stage) {
    const { before } = perch(stage)
    stage.lamp(before, '#ffc98a', 46, 2.4, 12)
  },
  function* (stage: Stage) {
    for (const [s, lat, turn] of [
      [1204, 104, 0.5],
      [1262, 172, 0.5],
    ]) {
      const at = stage.site(s, lat, -4)
      const spot = { ...at, yaw: at.yaw + turn }
      stage.stand(spot, (b) => {
        for (const x of [-12.8, 12.8]) leg(b, true, x)
      })
      stage.stand(spot, (b) => struts(b, true, 54))
      yield 'the other bridge'
    }
  },
]

/** What moves in the fog. */
export function fogLife(stage: Stage, phone: boolean) {
  const out: { a: ReturnType<typeof actor>; play(f: Frame): boolean | void }[] =
    []
  const place = (s: number, out: number) => {
    const p = stage.sample(s)
    return stage.site(s, reach(p, 1) + out, p.y)
  }

  const him = actor(karl, phone, 120)
  const { home, facing } = perch(stage)
  him.at.set(home.x, home.y + 9, home.z)
  let cheeks = 0
  out.push({
    a: him,
    play(f) {
      const { root } = him.rig
      const k = 8.4
      // He takes a breath, blows, and is very pleased with himself.
      cheeks += (GUST.power - cheeks) * Math.min(1, f.dt * 5)
      GUST.power *= Math.max(0, 1 - f.dt * 2)
      root.position.set(home.x, home.y + Math.sin(f.t * 0.7) * 0.7, home.z)
      root.rotation.y = facing + 0.14 + Math.sin(f.t * 0.23) * 0.16
      root.scale.set(
        k * (1 + 0.02 * Math.sin(f.t * 1.1) + 0.07 * cheeks),
        k * (1 + 0.025 * Math.sin(f.t * 1.1 + 2)),
        k * (1 + 0.12 * cheeks),
      )
      const shut = (f.t * 0.31) % 1
      part(root, 'eyes').scale.y = shut < 0.035 ? 0.12 : 1 - 0.35 * cheeks
      part(root, 'brows').position.y = 1.64 + 0.07 * cheeks
      part(root, 'smile').scale.setScalar(Math.max(0.001, 1 - cheeks * 1.6))
      part(root, 'blow').scale.setScalar(Math.max(0.001, cheeks * 1.5))
    },
  })

  // Sea lions have found a buoy.
  const float = actor(buoy, phone, 40)
  const berths = [
    { x: -1.35, y: 0.7, z: -0.9, yaw: -0.5, k: 1.05 },
    { x: 1.25, y: 0.7, z: -1, yaw: 0.6, k: 0.9 },
    { x: 0.2, y: 0.7, z: 1.6, yaw: 2.6, k: 1.15 },
  ]
  const guests = actor(herd(berths), phone, 40)
  const spot = place(1243, 5.4)
  for (const a of [float, guests]) {
    a.at.set(spot.x, spot.y, spot.z)
    out.push({
      a,
      play(f) {
        const { root } = a.rig
        root.position.set(
          spot.x,
          spot.y + 0.2 + Math.sin(f.t * 0.9) * 0.25,
          spot.z,
        )
        root.rotation.set(
          Math.sin(f.t * 0.8) * 0.06,
          Math.PI - spot.yaw - 0.35,
          Math.cos(f.t * 0.67) * 0.07,
        )
        if (a === guests)
          berths.forEach((_, i) => {
            const o = part(root, `lion${i}`)
            o.rotation.x = Math.max(0, Math.sin(f.t * 3.1 + i * 2.4)) * -0.14
          })
      },
    })
  }

  // A ship that is even later than the EVER LATE feels her way along.
  const ship = actor(freighter, phone, 90)
  const lane = place(1196, 52)
  ship.at.set(lane.x, 0, lane.z)
  out.push({
    a: ship,
    play(f) {
      const { root } = ship.rig
      const way = Math.sin(f.t * 0.05) * 16
      root.position.set(
        lane.x + Math.sin(lane.yaw) * way,
        4 + Math.sin(f.t * 0.6) * 0.25,
        lane.z - Math.cos(lane.yaw) * way,
      )
      root.rotation.set(0, -lane.yaw + 0.12, Math.sin(f.t * 0.5) * 0.008)
      ship.at.copy(root.position)
    },
  })
  return out
}
