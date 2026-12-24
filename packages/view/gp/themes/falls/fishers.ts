// Three bears who fish: one by hand, one by the book, and one who only splashes.
import * as T from 'three'
import { blend, brows, egg, jaw, orbs, paw, twin } from '../../../cast/anatomy'
import { pelt, snout, throat } from '../../../cast/breed'
import {
  chain,
  type Clay,
  limb,
  mix,
  mold,
  rise,
  split,
} from '../../../cast/clay'
import { ear } from '../../../cast/figure'
import { MAT } from '../../../cast/mats'
import { ease } from '../../mesh'
import { creature, enliven, frame, stir, wave } from './beast'

type Coat = { fur: string; dark: string; muzzle: string }
const COATS: Coat[] = [
  { fur: '#7a4d30', dark: '#4a2d1c', muzzle: '#d0a470' },
  { fur: '#54382a', dark: '#33211a', muzzle: '#b98d62' },
  { fur: '#9c6a42', dark: '#6b442a', muzzle: '#e2bd8a' },
]
type Bear = {
  f: ReturnType<typeof frame>
  arms: { s: number; bones: T.Group[] }[]
  prey: T.Object3D | null
}

/** Something red that wanted to go home. */
function lunch(c: Clay) {
  c.as(MAT.scale, 0.8).skin(
    (u, _a, _x, y) =>
      mix(
        u < 0.24 ? '#4d7f52' : '#e03c2c',
        '#ffb08a',
        rise(0.05, -0.12, y) * 0.8,
      ),
    [
      [-0.5, 0, 0, 0.02],
      [-0.38, 0, 0, 0.1, 0.07],
      [-0.1, 0.03, 0, 0.17, 0.1],
      [0.2, 0, 0, 0.12, 0.07],
      [0.42, -0.02, 0, 0.045, 0.03],
      [0.5, -0.02, 0, 0.03, 0.015],
    ],
    { steps: 14, sides: 12 },
  )
  for (const s of [1, -1])
    c.as(MAT.scale, 0.5).skin(
      '#c9302c',
      [
        [0.46, -0.02, 0, 0.04, 0.014],
        [0.62, s * 0.13, 0, 0.06, 0.01],
        [0.72, s * 0.2, 0, 0],
      ],
      { steps: 5, sides: 7 },
    )
  for (const s of [1, -1])
    c.as(MAT.paint, 0.9).ball(
      '#fff3c4',
      -0.36,
      0.035,
      s * 0.055,
      0.03,
      0.03,
      0.02,
    )
}

function bear(root: T.Object3D, nth: number) {
  const { fur, dark, muzzle } = COATS[nth]
  const spot = limb(root, 0, 0, 0)
  const body = limb(spot, 0, 0, 0)
  body.scale.setScalar([1.5, 1.7, 1.02][nth])
  const f = frame(body, [0, 0, 0], [0.98, -0.12])
  // He sits in the river, so there is nothing to see below his belly.
  mold(f.torso, (c) => {
    pelt(c, 0.07).sculpt(
      (_x, y, z) =>
        mix(
          mix(fur, dark, rise(0.1, 0.5, z) * 0.7 + rise(0.35, 0, y) * 0.35),
          muzzle,
          rise(-0.32, -0.5, z) * rise(0.95, 0.4, y) * 0.75,
        ),
      blend(
        0.2,
        egg(0, 0.12, 0, 0.56, 0.46, 0.52),
        egg(0, 0.62, 0.02, 0.44, 0.42, 0.4),
        twin(egg(0.34, 0.8, 0.02, 0.17, 0.17, 0.19)),
      ),
      [0, 0.35, 0],
      1.1,
      { fine: 1.3 },
    )
    if (nth === 1) {
      // A vest with more pockets than fish.
      c.as(MAT.cloth, 0.2, 0, 0.4).sculpt(
        (x, _y, z) => (z < -0.3 && Math.abs(x) < 0.09 ? '#5f6e42' : '#8a8f5a'),
        blend(
          0.2,
          egg(0, 0.5, 0.03, 0.53, 0.3, 0.485),
          egg(0, 0.7, 0.03, 0.47, 0.2, 0.42),
        ),
        [0, 0.5, 0],
        0.9,
      )
      for (const s of [1, -1])
        for (const y of [0.36, 0.62])
          c.as(MAT.cloth, 0.3).soft(
            '#6f7a48',
            s * 0.27,
            y,
            -0.4,
            0.2,
            0.17,
            0.06,
            0.03,
            {
              y: -s * 0.5,
            },
          )
    }
    if (nth === 2)
      // Armbands, because his mother insists.
      for (const s of [1, -1])
        c.as(MAT.paint, 0.9).hoop('#ff8a2e', s * 0.47, 0.62, 0, 0.17, 0.08, {
          z: Math.PI / 2 - s * 0.35,
        })
  })
  mold(f.head, (c) => {
    pelt(c, 0.055).sculpt(
      (x, y, z) =>
        split(
          mix(fur, dark, rise(0.1, 0.45, z)),
          muzzle,
          z < -0.18 ? (1 - Math.hypot(x / 0.21, (y - 0.11) / 0.17)) * 7 : -1,
        ),
      blend(
        0.12,
        egg(0, 0.26, 0, 0.4, 0.35, 0.36),
        twin(egg(0.23, 0.13, -0.1, 0.19, 0.18, 0.19)),
        egg(0, 0.13, -0.33, 0.18, 0.135, 0.22),
      ),
      [0, 0.24, 0],
      0.9,
      { fine: 1.4 },
    )
    snout(c, '#1d1518', 0, 0.21, -0.53, 0.07, 0.9)
    throat(c, 0.05, -0.32, 0.12, 0.13)
    if (nth === 1) {
      // The lucky hat, with flies in it.
      const p = c.at(0, 0.53, 0.04, { x: -0.12 })
      p.as(MAT.cloth, 0.2, 0, 0.3).lathe(
        '#b7a56a',
        0,
        0,
        0,
        [
          [0.56, -0.12],
          [0.5, -0.05],
          [0.36, 0.02],
          [0.33, 0.2],
          [0.22, 0.29],
          [0, 0.31],
        ],
        undefined,
        28,
      )
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9
        p.as(MAT.feather, 0.4).ball(
          ['#e8402f', '#ffd23a', '#3aa0e0', '#46b05a'][i % 4],
          Math.sin(a) * 0.36,
          0.08 + 0.04 * (i % 2),
          -Math.cos(a) * 0.36,
          0.035,
          0.06,
          0.035,
        )
      }
    }
    if (nth === 2) {
      // Goggles up on his brow, and a snorkel.
      for (const s of [1, -1]) {
        c.as(MAT.rubber, 0.5).hoop(
          '#2f7fd0',
          s * 0.16,
          0.5,
          -0.22,
          0.12,
          0.035,
          { x: 0.75 },
        )
        c.as(MAT.glass, 1).ball(
          '#bfeaff',
          s * 0.16,
          0.5,
          -0.22,
          0.1,
          0.05,
          0.09,
        )
      }
      c.as(MAT.paint, 0.9).skin(
        '#ff5a3a',
        [
          [0.34, 0.16, -0.24, 0.035],
          [0.43, 0.26, -0.1, 0.035],
          [0.44, 0.56, -0.02, 0.035],
          [0.42, 0.86, 0, 0.035],
        ],
        { steps: 14, sides: 10 },
      )
    }
  })
  jaw(
    f,
    [0, 0.04, -0.12],
    (c) => {
      pelt(c, 0.03).sculpt(
        muzzle,
        blend(0.05, egg(0, -0.03, -0.19, 0.13, 0.075, 0.19)),
        [0, -0.03, -0.18],
        0.4,
      )
      c.as(MAT.skin, 0.7).ball('#e8788a', 0, 0.02, -0.2, 0.08, 0.025, 0.13)
    },
    0.55,
  )
  orbs(f, {
    at: [0.16, 0.32, -0.285],
    r: 0.075,
    size: [1, 1.1, 0.8],
    iris: '#7a4a1e',
    big: 0.84,
    out: 0.34,
    lid: fur,
    rim: '#1a0f0a',
    rest: nth === 1 ? 0.35 : 0.02,
  })
  brows(f, [0.16, 0.43, -0.31], 0.085, 0.028, dark)
  for (const s of [1, -1])
    ear(f, s, {
      at: [0.3, 0.45, 0.08],
      tall: 0.18,
      wide: 0.13,
      lean: [0.5, 0, 0],
      back: fur,
      inner: '#c98a72',
      hair: muzzle,
      round: 0.7,
      thick: 0.05,
      fur: 0.04,
    })
  let prey: T.Object3D | null = null
  const arms = [1, -1].map((s) => {
    const bones = chain(
      f.torso,
      [0.42 * s, 0.8, 0],
      [
        [0, 0, 0],
        [0.13 * s, -0.34, 0],
        [0.1 * s, -0.68, -0.08],
      ],
      (c) => {
        pelt(c, 0.06).skin(
          (u) => mix(fur, dark, 0.15 + 0.7 * u),
          [
            [-0.08 * s, 0.05, 0, 0.14],
            [0.02 * s, 0, 0, 0.19],
            [0.13 * s, -0.32, 0, 0.165],
            [0.11 * s, -0.55, -0.04, 0.145],
            [0.1 * s, -0.7, -0.08, 0.11],
            [0.1 * s, -0.75, -0.09, 0],
          ],
          { steps: 16, sides: 14 },
        )
        paw(c.at(0.1 * s, -0.78, -0.09, { x: -1.4 }), dark, 0.16, {
          claw: '#efe3c8',
          fur: 0.03,
        })
        if (nth !== 1 || s < 0) return
        // His rod, bent by something that is not there yet.
        c.as(MAT.wood, 0.5).skin(
          (u) =>
            u < 0.16 ? '#2f2a28' : u % 0.2 < 0.03 ? '#d8322a' : '#c98d52',
          [
            [0.1, -0.5, 0.05, 0.035],
            [0.1, -0.86, -0.3, 0.03],
            [0.1, -1.5, -1, 0.02],
            [0.1, -2, -1.9, 0.012],
            [0.1, -2.1, -2.5, 0.006],
          ],
          { steps: 20, sides: 8 },
        )
        c.as(MAT.metal, 0.9).disc(
          '#dfe6ee',
          0.17,
          -0.72,
          -0.12,
          0.09,
          0.07,
          'x',
          0.015,
          16,
        )
      },
    ) as T.Group[]
    if (nth === 0 && s > 0)
      prey = limb(bones[bones.length - 1], 0.1, -0.22, -0.16, lunch)
    return { s, bones }
  })
  spot.userData.parts = { f, arms, prey } satisfies Bear
  enliven(spot, f)
}

export const fishers = (far: boolean) =>
  creature(far, () => {
    const root = new T.Group()
    for (let i = 0; i < 3; i++) bear(root, i)
    return root
  })

/** Seconds from one catch to the next, and when his paw hits the water. */
export const CATCH = { lap: 6.4, hit: 1.5 }

export function fish(o: T.Object3D, nth: number, t: number) {
  const { f, arms, prey } = o.userData.parts as Bear
  const [right, left] = arms
  f.root.position.y = 0.03 * wave(t * 1.4 + nth)
  if (nth === 0) {
    // He watches, draws back, strikes, and shows everyone what he has.
    const u = t % CATCH.lap
    const aim = ease(0.3, 1.2, u) * (1 - ease(1.32, CATCH.hit, u))
    const hit = ease(1.3, CATCH.hit, u) * (1 - ease(1.8, 2.3, u))
    const show = ease(1.9, 2.5, u) * (1 - ease(5, 5.6, u))
    const eat = ease(3.4, 3.8, u) * (1 - ease(5, 5.5, u))
    f.torso.rotation.set(
      -0.42 * hit + 0.14 * aim + 0.1 * show,
      0.3 * aim - 0.35 * hit,
      0.06 * wave(t),
    )
    f.head.rotation.set(
      -0.3 * (aim + hit) + 0.12 * show,
      -0.2 * aim + 0.5 * eat,
      0.1 * wave(t * 1.3) + 0.16 * show,
    )
    right.bones[0].rotation.set(
      0.7 + 1.9 * aim - 0.1 * hit + show * (1.1 - 0.2 * eat),
      0,
      0.3 * aim + show * (0.5 - eat * 0.7),
    )
    right.bones[1].rotation.set(
      0.4 + 0.5 * aim + show * (0.5 + eat * 0.7),
      0,
      0,
    )
    left.bones[0].rotation.set(
      0.5 + 0.3 * wave(t * 1.2) * 0.3,
      0,
      -0.3 - 0.5 * show,
    )
    left.bones[1].rotation.set(0.6, 0, 0)
    if (prey) {
      prey.visible = u > CATCH.hit && u < 5.05
      prey.rotation.set(0, 0.3, show * 0.7 * wave(t * 15) * (1 - eat) + 0.2)
      prey.scale.setScalar(1 - 0.35 * eat)
    }
    stir(o, t, {
      joy: show,
      gape: 0.35 * show + eat * (0.4 + 0.45 * wave(t * 13)),
      squint: 0.6 * aim + 0.5 * eat,
    })
  } else if (nth === 1) {
    // Something pulls. It always gets away.
    const u = (t * 0.16) % 1
    const bite = ease(0.52, 0.58, u) * (1 - ease(0.86, 0.9, u))
    const doze = (1 - ease(0.46, 0.52, u)) * ease(0.02, 0.2, u)
    const pull = bite * (0.7 + 0.3 * wave(t * 12))
    f.torso.rotation.set(
      0.32 * pull - 0.05,
      0.1 * wave(t * 0.7),
      0.05 * bite * wave(t * 9),
    )
    f.head.rotation.set(
      -0.34 * doze + 0.12 * bite,
      0.1 * wave(t * 0.8),
      0.24 * doze,
    )
    right.bones[0].rotation.set(1.15 + 0.5 * pull, 0, -0.25)
    right.bones[1].rotation.set(0.35 + 0.35 * pull, 0, -0.25)
    left.bones[0].rotation.set(1.2 + 0.45 * pull, 0, 0.55)
    left.bones[1].rotation.set(0.7 + 0.3 * pull, 0, 0.3)
    stir(o, t, {
      joy: 0.3 + 0.7 * bite,
      gape: 0.6 * bite + 0.12 * doze * (1 + wave(t * 2)),
      squint: 0.9 * doze,
    })
  } else {
    // Both paws up, and down with all his weight.
    const u = (t * 0.8) % 1
    const up = ease(0, 0.42, u) * (1 - ease(0.5, 0.62, u))
    f.root.position.y += 0.16 * up
    f.torso.rotation.set(0.12 * up - 0.16 * (1 - up), 0, 0.08 * wave(t * 2.5))
    f.head.rotation.set(0.16 * up, 0.3 * wave(t * 0.9), 0.1 * wave(t * 2.5))
    for (const { s, bones } of arms) {
      bones[0].rotation.set(0.6 + 2.1 * up, 0, s * (0.5 + 0.2 * up))
      bones[1].rotation.set(0.35 + 0.3 * up, 0, 0)
    }
    stir(o, t, { joy: 1, gape: 0.5 + 0.4 * up, squint: 0.35 * (1 - up) })
  }
}
