import * as T from 'three'
import {
  blend,
  dig,
  egg,
  paw as catPaw,
  pill,
  twin,
} from '../../../cast/anatomy'
import {
  type Clay,
  type Field,
  type Hue,
  limb,
  mix,
  mold,
  type Paint,
  type Rib,
  rise,
  split,
  type Tint,
  type Triple,
} from '../../../cast/clay'
import { feather } from '../../../cast/gull'
import { MAT } from '../../../cast/mats'
import { mochi } from '../../../cast/mochi'
import { cotton, land } from '../../../cast/wear'
import { withDetail } from '../../../geometry'
import { hash, noise2 } from '../../mesh'
import { GOLD, RED } from './palette'

/**
 * The town's hazards in clay: cats, rice, fish and one dragon. They look along
 * -z. Joints keep the names that `cast.ts` moves.
 */

const BLACK = '#2a2028'
const SNOW = '#fffaf2'
const PINK = '#ff97a8'
const wave = Math.sin

type Make = (far: boolean) => T.Group

/**
 * Models stand about more than once. Each is built a single time, and later
 * ones share its shapes.
 */
function once(
  build: () => T.Group,
  { weave = 1, furry = false, near = 1 as 0 | 1 | 2 } = {},
): Make {
  const known = new Map<boolean, T.Group>()
  return (far) => {
    let first = known.get(far)
    if (!first) {
      first = withDetail(far ? 3 : near, build)
      known.set(far, first)
    }
    const copy = first.clone(true)
    copy.userData = {
      doll: {
        weave,
        ...(furry && {
          furry: 1,
          pelt: () => withDetail(2, build),
        }),
      },
    }
    return copy
  }
}

/** Where a face is painted: on a shape, seen from the front. */
const onto =
  (f: Field, far = 6) =>
  (x: number, y: number, lift = 0) =>
    land(f, [x, y, -far], [x, y, 0], lift)

/** A cord that lies round a shape at the height `y`. */
function cord(
  c: Clay,
  tone: Hue,
  f: Field,
  y: (a: number) => number,
  thick: number,
  { flat = 1, lift = 0, n = 40, z = 0 } = {},
) {
  c.skin(
    tone,
    Array.from({ length: n + 1 }, (_, i): Rib => {
      const a = (i / n) * Math.PI * 2
      const h = y(a)
      const p = land(
        f,
        [Math.sin(a) * 9, h, z - Math.cos(a) * 9],
        [0, h, z],
        lift,
      )
      return [...p, thick, thick * flat]
    }),
    { steps: n * 2, sides: 8, across: [0, 1, 0] },
  )
}

type Face = {
  /** Metres from the middle to an eye, and the height of the eyes. */
  wide: number
  high: number
  r: number
  mood?: 'happy' | 'open' | 'strain'
  blush?: Hue | null
  mouth?: 'smile' | 'oh' | 'grim'
  ink?: Hue
}

/** Two eyes, two cheeks and a mouth: all that a rice cake needs. */
function face(c: Clay, f: Field, o: Face) {
  const { wide, high, r, mood = 'open', mouth = 'smile', ink = BLACK } = o
  const at = onto(f)
  const line = (
    pts: readonly (readonly [number, number])[],
    thick: number,
    pen = c.as(MAT.skin, 0.6),
  ) =>
    pen.skin(
      ink,
      pts.map(([x, y], i): Rib => {
        const p = at(x, y, thick * 0.3)
        const end = i === 0 || i === pts.length - 1
        return [...p, thick * (end ? 0.55 : 1)]
      }),
      { steps: 12, sides: 8, across: [0, 1, 0] },
    )
  for (const s of [-1, 1]) {
    if (mood === 'open') {
      const p = at(s * wide, high, 0)
      c.as(MAT.skin, 0.95).ball(ink, ...p, r, r * 1.22, r * 0.42)
      const q = at(s * wide - r * 0.3, high + r * 0.44, r * 0.4)
      c.as(MAT.plain, 0.9).ball('#ffffff', ...q, r * 0.32, r * 0.34, r * 0.16)
      const k = at(s * wide + r * 0.28, high - r * 0.4, r * 0.4)
      c.as(MAT.plain, 0.9).ball('#ffffff', ...k, r * 0.15, r * 0.15, r * 0.1)
    } else if (mood === 'happy')
      line(
        [-1, -0.6, 0, 0.6, 1].map(
          (u) => [s * wide + u * r, high + r * 0.7 * (1 - u * u)] as const,
        ),
        r * 0.2,
      )
    else {
      // Shut tight: > <
      line(
        [
          [s * (wide + r), high + r * 0.6],
          [s * (wide - r * 0.7), high],
          [s * (wide + r), high - r * 0.6],
        ],
        r * 0.2,
      )
      line(
        [
          [s * (wide + r * 1.2), high + r * 1.9],
          [s * (wide - r * 0.7), high + r * 1.1],
        ],
        r * 0.24,
      )
    }
    if (o.blush !== null) {
      const p = at(s * (wide + r * 1.7), high - r * 1.5, -r * 0.05)
      c.as(MAT.plain, 0.2).ball(
        o.blush ?? PINK,
        ...p,
        r * 0.95,
        r * 0.56,
        r * 0.18,
      )
    }
  }
  const y = high - r * 1.5
  const m = r * 0.85
  if (mouth === 'smile')
    for (const s of [-1, 1])
      line(
        [0, 0.35, 0.7, 1].map(
          (u) => [s * u * m, y - m * 0.75 * Math.sin(u * Math.PI)] as const,
        ),
        r * 0.15,
      )
  else if (mouth === 'grim')
    line(
      [-1, -0.33, 0.33, 1].map(
        (u) => [u * m * 1.3, y - m * 0.35 + (u * u - 1) * -m * 0.3] as const,
      ),
      r * 0.2,
    )
  else
    c.as(MAT.skin, 0.5).ball('#a8434a', ...at(0, y, 0), m * 0.6, m * 0.7, 0.08)
}

/** A box with round edges, whose sides hang down. */
const slab =
  (
    [x0, y0, z0]: Triple,
    [w, h, d]: Triple,
    r: number,
    droop = 0,
    curl = 0,
  ): Field =>
  (x, y, z) => {
    const px = Math.abs(x - x0)
    const pz = Math.abs(z - z0)
    const py = Math.abs(y - y0 + droop * px * px + curl * pz * pz)
    const [a, b, c] = [px - w + r, py - h + r, pz - d + r]
    const out = Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0))
    return (out + Math.min(Math.max(a, b, c), 0) - r) * 0.86
  }

// ------------------------------------------------------------------- the paw

/** The paw of a lucky cat, 4 m wide, with a sleeve of fur that stretches. */
export const paw = once(
  () => {
    const root = limb(null, 0, 0, 0)
    limb(root, 0, 0, 0, (c) => {
      const toes = [-1, -0.36, 0.36, 1].map((u) => {
        const z = -1.5 + Math.abs(u) ** 1.6 * 0.42
        return egg(u * 1.32, 0.78, z, 0.56, 0.68, 0.78, { y: -u * 0.24 })
      })
      const form = blend(
        0.1,
        blend(
          0.42,
          egg(0, 1.42, 0.35, 1.72, 1.3, 1.62),
          pill([0, 1.6, 0.1], [0, 2.5, 0.05], 1.42, 1.24),
        ),
        ...toes,
      )
      const calico: Paint = (x, y, z) =>
        split(
          mix('#fff8ee', '#e9d5c4', rise(0.9, 0.1, y)),
          '#f29a34',
          (1.15 -
            Math.hypot(x - 1.05, (y - 2.2) * 0.8, z - 0.1) +
            0.14 * wave(x * 5 + z * 4 + y * 3)) *
            3,
        )
      c.as(MAT.fur, 0.3, 0.09).sculpt(calico, form, [0, 1.35, -0.1], 2.9, {
        fine: 1.6,
        front: 1.2,
      })
      // Lines between the toes, and the pads under them.
      const q = c.as(MAT.skin, 0.4)
      for (const u of [-0.68, 0, 0.68])
        q.skin(
          '#c99a86',
          [1.36, 1.1, 0.8, 0.45].map((y, i): Rib => {
            const p = land(form, [u * 1.32, y, -6], [u * 1.32, y, 0], -0.01)
            return [...p, [0.02, 0.06, 0.07, 0.03][i], 0.05]
          }),
          { across: [1, 0, 0], steps: 10 },
        )
      q.ball(PINK, 0, 0.2, 0.45, 0.82, 0.26, 0.66)
      for (const u of [-1, -0.36, 0.36, 1])
        q.ball(
          PINK,
          u * 1.32,
          0.2,
          -1.5 + Math.abs(u) ** 1.6 * 0.42,
          0.34,
          0.2,
          0.42,
        )
    }).name = 'pad'
    // One metre long: whoever moves it stretches it.
    limb(root, 0, 1.8, 0, (c) =>
      c.as(MAT.fur, 0.3, 0.09).skin(
        '#fff8ee',
        [
          [0, 0, -0.03, 1.2],
          [0, 0, 0.12, 1.22],
          [0, 0, 0.5, 1.12],
          [0, 0, 1.02, 1.16],
        ],
        { across: [1, 0, 0], steps: 10 },
      ),
    ).name = 'arm'
    limb(root, 0, 1.8, 0, (c) => {
      // A red band with a gold cord and one great bell.
      cotton(c).lathe(RED, 0, -0.42, 0, [
        [1.3, 0],
        [1.56, 0.08],
        [1.6, 0.42],
        [1.56, 0.76],
        [1.3, 0.84],
      ])
      const m = c.as(MAT.metal, 0.85)
      for (const y of [-0.3, 0.3]) m.hoop(GOLD, 0, y, 0, 1.59, 0.07)
      m.ball(GOLD, 0, -0.1, -1.86, 0.36)
      m.hoop(GOLD, 0, -0.1, -1.86, 0.37, 0.05)
      c.as(MAT.skin, 0.4).ball(BLACK, 0, -0.3, -2.12, 0.1, 0.13, 0.1)
    }).name = 'cuff'
    return root
  },
  { weave: 3.2, furry: true },
)

// ------------------------------------------------------------ the sumo cats

function wrestler(
  root: T.Group,
  i: number,
  coat: Hue,
  patch: Hue,
  belt: Hue,
  mark: Hue,
) {
  const one = limb(root, 0, 0, i ? 1.7 : -1.7)
  one.name = `cat${i}`
  const fur = (c: Clay, long = 0.08) => c.as(MAT.fur, 0.3, long)
  // They look along +z, at each other.
  const turn = (c: Clay) => c.at(0, 0, 0, { y: Math.PI })
  const torso = blend(
    0.55,
    egg(0, 1.5, -0.12, 1.72, 1.42, 1.62),
    egg(0, 2.55, 0.1, 1.34, 0.9, 1.1),
    twin(egg(0.55, 2.36, -0.72, 0.62, 0.46, 0.5)),
  )
  const head = blend(
    0.3,
    egg(0, 3.72, -0.1, 1.14, 0.92, 1),
    twin(egg(0.6, 3.36, -0.42, 0.62, 0.46, 0.6)),
    egg(0, 3.36, -0.92, 0.46, 0.32, 0.36),
  )
  const body = limb(one, 0, 0, 0, (raw) => {
    const c = turn(raw)
    const spots: Paint = (x, y, z) =>
      split(
        mix(coat, '#ffffff', z < -0.6 ? rise(0.4, 1.2, 1.9 - Math.abs(x)) : 0),
        patch,
        (0.95 -
          Math.hypot(x - 0.9, y - 2.6, z - 0.7) +
          0.12 * wave(x * 5 + y * 4)) *
          3,
      )
    fur(c).sculpt(spots, torso, [0, 1.75, 0], 2.4, { fine: 1.1 })
    const cap: Paint = (x, y, z) =>
      split(
        coat,
        patch,
        (0.72 - Math.hypot(x - 0.62, (y - 4.2) * 0.9, z - 0.2)) * 4,
      )
    fur(c, 0.06).sculpt(cap, head, [0, 3.55, -0.1], 1.6, { fine: 1.2 })
    // Ears, one of them bent in many a match.
    c.both((p, s) => {
      const lean = s * (i ? 1 : -1) > 0 ? 0.42 : 0
      fur(p, 0.05).skin(
        s > 0 ? patch : coat,
        [
          [0.6, 4.18, 0.02, 0.42, 0.24],
          [0.78, 4.62, 0.02, 0.27, 0.16],
          [0.86 + lean, 4.95 - lean * 0.5, 0.04, 0.03, 0.03],
        ],
        { across: [1, -0.4, 0], steps: 8 },
      )
      p.as(MAT.skin, 0.3).skin(
        PINK,
        [
          [0.62, 4.24, -0.2, 0.24, 0.05],
          [0.77, 4.58, -0.13, 0.14, 0.05],
          [0.84 + lean * 0.8, 4.8 - lean * 0.4, -0.08, 0.02, 0.02],
        ],
        { across: [1, -0.4, 0], steps: 6 },
      )
    })
    face(c, head, {
      wide: 0.46,
      high: 3.78,
      r: 0.2,
      mood: 'strain',
      mouth: 'grim',
    })
    c.as(MAT.skin, 0.8).ball('#e8697e', 0, 3.52, -1.27, 0.13, 0.09, 0.08)
    // A navel, and the wrapped belt with its apron.
    c.as(MAT.skin, 0.2).ball(
      mix(coat, '#b98a7a', 0.6),
      ...land(torso, [0, 1.72, -4], [0, 1.72, 0]),
      0.11,
      0.16,
      0.05,
    )
    const q = cotton(c)
    q.lathe(belt, 0, 0.5, -0.1, [
      [1.3, 0],
      [1.66, 0.14],
      [1.79, 0.5],
      [1.77, 0.76],
      [1.6, 0.86],
    ])
    q.hoop(mark, 0, 1.28, -0.1, 1.76, 0.05)
    q.soft(belt, 0, 0.76, -1.72, 1.15, 0.98, 0.16, 0.07, { x: 0.1 })
    c.as(MAT.metal, 0.7).disc(mark, 0, 0.82, -1.83, 0.26, 0.06)
    for (let k = 0; k < 9; k++)
      cotton(c).rod(
        k % 2 ? mark : belt,
        [(k - 4) * 0.13, 0.36, -1.76],
        [(k - 4) * 0.145, -0.02 + 0.03 * wave(k * 2), -1.86],
        0.05,
        0.035,
      )
    // The knot behind, and a topknot with a white string.
    q.soft(belt, 0, 1.2, 1.55, 0.7, 0.5, 0.4, 0.12)
    const hair = c.as(MAT.leather, 0.75)
    hair.skin(
      BLACK,
      [
        [0, 4.5, 0.3, 0.3, 0.16],
        [0, 4.78, 0.26, 0.2, 0.14],
        [0, 4.92, 0, 0.24, 0.12],
        [0, 4.84, -0.34, 0.3, 0.1],
        [0, 4.76, -0.52, 0.1, 0.04],
      ],
      { across: [1, 0, 0], steps: 14 },
    )
    cotton(c).hoop('#ffffff', 0, 4.72, 0.27, 0.2, 0.05)
    c.dome(BLACK, 0, 3.88, 0.06, 0.98, 0.8, 0.86, 0.62)
  })
  body.name = 'body'
  for (const s of [-1, 1]) {
    limb(one, s * 0.95, 0, 0, (raw) => {
      const c = turn(raw)
      fur(c).sculpt(
        coat,
        blend(
          0.3,
          egg(0, 0.72, 0.1, 0.72, 0.72, 0.78),
          egg(0, 0.28, -0.42, 0.52, 0.3, 0.7),
        ),
        [0, 0.5, -0.05],
        1.2,
      )
      for (const u of [-0.28, 0, 0.28])
        c.as(MAT.skin, 0.3).ball(PINK, u, 0.24, -1.08, 0.1, 0.1, 0.07)
    }).name = `foot${s < 0 ? 0 : 1}`
    limb(one, s * 1.35, 2.45, 0.4, (raw) => {
      const c = turn(raw)
      fur(c).skin(
        coat,
        [
          [0, 0.14, 0.18, 0.3],
          [0, 0.1, -0.05, 0.5],
          [0, -0.06, -0.62, 0.46],
          [0, 0, -1.15, 0.36],
        ],
        { across: [1, 0, 0], steps: 12 },
      )
      catPaw(c.at(0, 0, -1.45, { x: -1.2 }), coat, 0.46, {
        pad: PINK,
        fur: 0.05,
      })
    }).name = `hand${s < 0 ? 0 : 1}`
  }
}

export const wrestlers = once(
  () => {
    const root = limb(null, 0, 0, 0)
    wrestler(root, 0, SNOW, '#6e6a7c', '#5f3a94', GOLD)
    wrestler(root, 1, '#ffb56a', '#ee8433', RED, SNOW)
    return root
  },
  { weave: 2.6, furry: true },
)

// ------------------------------------------------------------- rice and fish

/** The great white rice cake, dusted with flour, that got away. */
export const riceCake = once(() => {
  const root = limb(null, 0, 0, 0)
  limb(root, 0, 0, 0, (c) => {
    const body: Field = (x, y, z) => {
      const soft = egg(0, 0, 0, 2.16, 1.92, 2.16)(x, y, z)
      // Thumbs have left dents in it.
      return soft + 0.045 * wave(x * 2.1 + 1) * wave(y * 2.6) * wave(z * 2.3)
    }
    const flour: Paint = (x, y, z) =>
      mix(
        '#fff6ea',
        '#ffffff',
        rise(0.35, 0.7, noise2(x * 1.7 + 9, y * 1.7 + z * 1.3)),
      )
    c.as(MAT.plain, 0.34).sculpt(flour, body, [0, 0, 0], 2.4, { fine: 1.2 })
    // The same face on both sides, so that somebody always sees it coming.
    for (const turn of [0, Math.PI])
      face(c.at(0, 0, 0, { y: turn }), body, {
        wide: 0.72,
        high: 0.32,
        r: 0.3,
        mouth: turn ? 'oh' : 'smile',
      })
  }).name = 'ball'
  limb(root, 0, 0, 0, (c) => {
    const skin: Paint = (x, y, z) =>
      mix(
        '#ff9422',
        '#ffb347',
        rise(0.3, 0.8, noise2(x * 9 + 3, y * 9 + z * 8)),
      )
    c.as(MAT.skin, 0.55, 0, 1).sculpt(
      skin,
      dig(
        0.12,
        egg(0, 0.62, 0, 0.88, 0.7, 0.88),
        egg(0, 1.38, 0, 0.26, 0.14, 0.26),
      ),
      [0, 0.6, 0],
      1,
    )
    c.as(MAT.wood, 0.3).rod('#5c7a34', [0, 1.2, 0], [0.05, 1.52, 0], 0.07, 0.05)
    c.as(MAT.leather, 0.6).skin(
      (_u, a) => split('#4f9a3e', '#8fc862', Math.cos(a) * 0.3 - 0.29),
      [
        [0.02, 1.36, 0, 0.05, 0.02],
        [0.42, 1.62, 0.04, 0.26, 0.03],
        [0.86, 1.6, 0.06, 0.24, 0.03],
        [1.3, 1.36, 0.02, 0.02, 0.01],
      ],
      { across: [0, 0, 1], cup: 0.25, steps: 14 },
    )
  }).name = 'orange'
  return root
})

/** Papier-mâché that gets up again, one eye painted: somebody has a wish. */
export const daruma = once(() => {
  const root = limb(null, 0, 0, 0)
  limb(root, 0, 0, 0, (c) => {
    const body = dig(
      0.14,
      blend(
        0.3,
        egg(0, -0.12, 0, 1.2, 1.06, 1.16),
        egg(0, 0.4, 0, 0.98, 0.8, 0.96),
      ),
      egg(0, 0.3, -1.32, 0.7, 0.54, 0.46),
    )
    const coat: Paint = (x, y, z) => {
      const front = z < -0.2 ? 1 - Math.hypot(x / 0.68, (y - 0.3) / 0.52) : -1
      if (front > -0.06) return split('#d5311f', '#ffdfc2', front * 9)
      return '#d5311f'
    }
    c.as(MAT.paint, 0.95, 0, 0.1).sculpt(coat, body, [0, 0.08, 0], 1.5, {
      fine: 1.5,
      front: 1.4,
    })
    const at = onto(body, 3)
    // Gold round its hood, and waves of gold on its robe.
    const trim = c.as(MAT.metal, 0.8)
    trim.skin(
      GOLD,
      Array.from({ length: 41 }, (_, i): Rib => {
        const a = (i / 40) * Math.PI * 2
        const p = at(Math.sin(a) * 0.72, 0.3 + Math.cos(a) * 0.56, 0.01)
        return [...p, 0.04, 0.03]
      }),
      { steps: 80, sides: 8, across: [0, 0, 1] },
    )
    cord(trim, GOLD, body, (a) => -0.72 + 0.1 * wave(a * 7 + 1.6), 0.035)
    cord(trim, GOLD, body, () => -0.92, 0.03)
    for (const s of [-1, 1]) {
      const p = at(s * 0.28, 0.38, -0.02)
      c.as(MAT.plain, 0.8).ball('#ffffff', ...p, 0.2, 0.21, 0.09)
      c.as(MAT.skin, 0.4).hoop(BLACK, p[0], p[1], p[2] - 0.03, 0.2, 0.022, {
        x: Math.PI / 2,
      })
      if (s > 0)
        c.as(MAT.skin, 0.9).ball(
          BLACK,
          p[0] - 0.02,
          p[1],
          p[2] - 0.07,
          0.11,
          0.12,
          0.04,
        )
      // Brows like cranes, and whiskers like turtles.
      const hair = c.as(MAT.fur, 0.2, 0.02)
      hair.skin(
        BLACK,
        [
          [s * 0.05, 0.63, 0],
          [s * 0.24, 0.76, 0],
          [s * 0.48, 0.74, 0],
          [s * 0.64, 0.56, 0],
        ].map(([x, y], i): Rib => {
          const q = at(x, y, 0.02)
          return [...q, [0.05, 0.1, 0.09, 0.02][i], 0.05]
        }),
        { across: [0, 1, 0], steps: 12 },
      )
      for (let k = 0; k < 3; k++)
        hair.skin(
          BLACK,
          [
            [s * (0.2 + k * 0.1), 0.1 - k * 0.02],
            [s * (0.3 + k * 0.12), -0.02 - k * 0.03],
            [s * (0.34 + k * 0.14), -0.14],
          ].map(([x, y], i): Rib => {
            const q = at(x, y, 0.02)
            return [...q, [0.035, 0.04, 0.008][i], 0.03]
          }),
          { across: [0, 1, 0], steps: 7 },
        )
    }
    c.as(MAT.skin, 0.5).ball('#f3b796', ...at(0, 0.24, 0.02), 0.1, 0.08, 0.08)
    c.as(MAT.skin, 0.5).skin(
      '#a3281c',
      [-0.16, 0, 0.16].map((x, i): Rib => {
        const q = at(x, 0.06 - (i === 1 ? 0.02 : 0), 0.01)
        return [...q, i === 1 ? 0.045 : 0.015]
      }),
      { across: [0, 1, 0], steps: 7 },
    )
    // Luck, in gold, on its belly.
    const g = c.as(MAT.metal, 0.8)
    for (const [x0, y0, x1, y1] of [
      [-0.2, -0.3, 0.2, -0.3],
      [0, -0.2, 0, -0.62],
      [-0.24, -0.46, 0.24, -0.46],
      [-0.16, -0.62, 0.16, -0.62],
    ])
      g.rod(GOLD, at(x0, y0, 0.01), at(x1, y1, 0.01), 0.032)
  }).name = 'ball'
  return root
})

const RICE: Paint = (x, y, z) =>
  mix(
    '#f1ebdd',
    '#ffffff',
    rise(0.25, 0.65, noise2(x * 11 + z * 4, y * 11 + z * 9)),
  )

/** Sushi on a wooden tray with wheels: this is a very fast kitchen. */
const piece = (which: number) => () => {
  const root = limb(null, 0, 0, 0, (c) => {
    c.as(MAT.wood, 0.5).soft('#a5633a', 0, 0.24, 0, 2.5, 0.16, 3.7, 0.06)
    for (const z of [-1.3, 1.3])
      c.as(MAT.wood, 0.4).soft('#7a4428', 0, 0.12, z, 2.2, 0.2, 0.26, 0.05)
    for (const x of [-1.05, 1.05])
      for (const z of [-1.3, 1.3])
        c.as(MAT.rubber, 0.4).disc(BLACK, x, 0.16, z, 0.17, 0.14, 'x')
    // A leaf of plastic grass at one end, as it should be.
    for (let k = 0; k < 7; k++)
      c.as(MAT.latex, 0.5).skin(
        k % 2 ? '#58b04a' : '#7cc95a',
        [
          [-0.9 + k * 0.3, 0.3, 1.66, 0.17, 0.02],
          [-0.9 + k * 0.3, 0.75, 1.72, 0.13, 0.02],
          [-0.9 + k * 0.3, 1.3 + (k % 2) * 0.2, 1.68, 0.01, 0.01],
        ],
        { across: [1, 0, 0], steps: 4 },
      )
  })
  // Grains stand out of the rice.
  const rice: Field = (x, y, z) =>
    slab([0, 0.76, 0], [0.78, 0.46, 1.5], 0.42)(x, y, z) +
    0.03 * wave(x * 13 + 2 * z) * wave(y * 14 + x) * wave(z * 11)
  const grains = (c: Clay) => {
    c.as(MAT.plain, 0.45).sculpt(RICE, rice, [0, 0.76, 0], 1.9, { fine: 1.25 })
    for (let k = 0; k < 34; k++) {
      const a = hash(k * 3) * Math.PI * 2
      const from: Triple = [
        Math.cos(a) * 3,
        0.5 + hash(k) * 0.4,
        Math.sin(a) * 4,
      ]
      const p = land(rice, from, [0, from[1], from[2] * 0.3], 0)
      c.as(MAT.plain, 0.6).ball('#ffffff', ...p, 0.05, 0.05, 0.11, { y: k })
    }
  }
  /** A face on each side: it goes across the road, and we see its flank. */
  const faces = (c: Clay, o: Partial<Face> = {}) => {
    for (const s of [-1, 1]) {
      const side: Field = (x, y, z) => rice(-s * z, y, s * x)
      face(c.at(0, 0, 0, { y: (-s * Math.PI) / 2 }), side, {
        wide: 0.36,
        high: 0.76,
        r: 0.14,
        ...o,
      })
    }
  }
  // Salmon, with its white lines.
  if (which === 0)
    limb(root, 0, 0.06, 0, (c) => {
      grains(c)
      const fish = slab([0, 1.36, 0], [0.98, 0.2, 1.84], 0.17, 0.2, 0.035)
      c.as(MAT.skin, 0.85).sculpt(
        (x, _y, z) => {
          const u = (z + 0.45 * Math.abs(x) + 0.05 * wave(x * 7)) / 0.46
          return split(
            mix('#ff7d42', '#ff9a63', rise(-1.8, 1.8, z)),
            '#ffd9bd',
            (0.13 - Math.abs(u - Math.round(u))) * 6,
          )
        },
        fish,
        [0, 1.3, 0],
        2.2,
        { fine: 1.4, pole: [0, 1, 0] },
      )
      faces(c)
    }).name = 'kind0'
  // Sweet egg, tied on with seaweed.
  if (which === 1)
    limb(root, 0, 0.06, 0, (c) => {
      grains(c)
      c.as(MAT.skin, 0.6).sculpt(
        (_x, y, z) =>
          split(
            '#ffd447',
            '#e8a02c',
            (0.03 - Math.abs(y - 1.46 - 0.04 * wave(z * 3))) * 14,
          ),
        slab([0, 1.46, 0], [0.9, 0.3, 1.74], 0.12, 0.05),
        [0, 1.46, 0],
        2.1,
        { fine: 1.3, pole: [0, 1, 0] },
      )
      c.as(MAT.leather, 0.5).sculpt(
        '#1d3a30',
        slab([0, 1.06, 0.7], [0.96, 0.78, 0.26], 0.1),
        [0, 1.06, 0.7],
        1.3,
      )
      faces(c, { mood: 'happy' })
    }).name = 'kind1'
  // A prawn that lies down for a nap.
  if (which === 2)
    limb(root, 0, 0.06, 0, (c) => {
      grains(c)
      c.as(MAT.skin, 0.8).sculpt(
        (x, _y, z) => {
          const u = (z + 0.25 * Math.abs(x)) / 0.6
          return split(
            '#ffe6d6',
            '#ff6b4a',
            (0.27 - Math.abs(u - Math.round(u))) * 5,
          )
        },
        blend(
          0.2,
          slab([0, 1.36, -0.15], [0.86, 0.24, 1.6], 0.22, 0.22, 0.04),
          pill([0, 1.52, -1.2], [0, 1.48, 1.2], 0.3, 0.2),
        ),
        [0, 1.36, 0],
        2.2,
        { fine: 1.4, pole: [0, 1, 0] },
      )
      for (const u of [-0.7, -0.24, 0.24, 0.7])
        c.as(MAT.skin, 0.8).skin(
          '#ff4f36',
          [
            [u * 0.2, 1.42, 1.35, 0.1, 0.06],
            [u * 0.9, 1.6, 1.95, 0.24, 0.05],
            [u * 1.2, 1.74, 2.3, 0.08, 0.02],
          ],
          { across: [1, 0, -u], steps: 8 },
        )
      faces(c, { mouth: 'oh' })
    }).name = 'kind2'
  return root
}
/** Salmon, egg and prawn. */
export const sushis: readonly Make[] = [0, 1, 2].map((k) => once(piece(k)))

/** A slice of fish cake with a pink swirl. It rolls like a coin. */
export const fishCake = once(() => {
  const root = limb(null, 0, 0, 0)
  limb(root, 0, 0, 0, (c) => {
    const rim: Triple[][] = []
    const n = 96
    for (const [x, k] of [
      [-0.5, 0.8],
      [-0.5, 0.94],
      [-0.43, 1],
      [0.43, 1],
      [0.5, 0.94],
      [0.5, 0.8],
    ])
      rim.push(
        Array.from({ length: n + 1 }, (_, i) => {
          const a = (i / n) * Math.PI * 2
          const r = 1.5 * k + (k > 0.9 ? 0.09 * Math.cos(a * 16) : 0)
          return [x, Math.cos(a) * r, Math.sin(a) * r] as Triple
        }),
      )
    c.as(MAT.skin, 0.55).loft('#fffaf4', rim)
    c.as(MAT.skin, 0.55).disc('#fffaf4', 0, 0, 0, 1.24, 1, 'x')
    for (const s of [-1, 1])
      c.as(MAT.skin, 0.6).skin(
        '#ff5a90',
        Array.from({ length: 34 }, (_, i): Rib => {
          const u = i / 33
          const a = u * 11.4
          const r = 0.06 + u * 1.12
          return [
            s * 0.49,
            Math.cos(a) * r,
            Math.sin(a) * r * s,
            0.05,
            0.12 - 0.05 * u,
          ]
        }),
        { across: [1, 0, 0], steps: 90, sides: 8 },
      )
  }).name = 'disc'
  return root
})

// ------------------------------------------------------------------ the koi

/** `lit` ones are made of light, and leap over the market after dark. */
const carp = (lit: boolean, a: Hue, b: Hue, dark: Hue): (() => T.Group) => {
  const mat = (c: Clay) =>
    lit ? c.as(MAT.glow, 0.05) : c.as(MAT.scale, 0.85, 0, 0.4)
  const fin = (c: Clay) => (lit ? c.as(MAT.glow, 0.02) : c.as(MAT.skin, 0.6))
  /** Paper over a lamp: brightest in the middle, with scales drawn on it. */
  const glow = (t: Hue, x: number, y: number, z: number): Hue => {
    if (!lit) return t
    const row = Math.floor(z / 0.34)
    const a = Math.atan2(y, Math.abs(x)) * 2.6 + (row % 2) * 0.5
    const u = z / 0.34 - row
    const v = a - Math.floor(a) - 0.5
    const edge = rise(0.36, 0.5, Math.hypot(u - 0.3, v * 0.95))
    const dim = 0.34 * rise(0.2, 1.4, y) + 0.24 * rise(-0.5, -1.4, y)
    return mix(t, '#a8260e', Math.min(0.8, dim + edge * (z > -2.6 ? 0.34 : 0)))
  }
  const coat = (x: number, y: number, z: number): Tint => {
    const bend = 0.16 * wave(x * 3 + z * 2)
    const red = Math.max(
      1 - Math.hypot(x / 1.1, (z + 3.1) / 0.75) + bend,
      1 - Math.hypot((x - 0.5) / 1.1, (z + 0.9) / 0.95) + bend,
      1 - Math.hypot((x + 0.4) / 1, (z - 1.2) / 0.8) + bend,
    )
    const ink = 1 - Math.hypot((x + 0.9) / 0.5, (z + 1.6) / 0.6) + bend
    return ink > red
      ? split(
          glow(a, x, y, z),
          glow(dark, x, y, z),
          Math.min(ink, (y + 0.3) * 1.4) * 3,
        )
      : split(
          glow(a, x, y, z),
          glow(b, x, y, z),
          Math.min(red, (y + 0.45) * 1.4) * 3,
        )
  }
  return () => {
    const root = limb(null, 0, 0, 0)
    limb(root, 0, 0, 0, (c) => {
      mat(c).sculpt(
        coat,
        blend(
          0.5,
          egg(0, 0, -1.3, 1.42, 1.5, 2.3),
          egg(0, -0.05, -2.9, 1.02, 0.94, 1.15),
          pill([0, 0, -0.4], [0, 0, 1.5], 1.22, 0.86),
        ),
        [0, 0, -1.3],
        3.2,
        { fine: lit ? 2 : 1.4 },
      )
      fin(c).skin(
        b,
        [
          [0, 1.22, -1.9, 0.05, 0.05],
          [0, 1.72, -1.5, 0.5, 0.05],
          [0, 1.72, -0.5, 0.6, 0.05],
          [0, 1.34, 0.6, 0.3, 0.04],
        ],
        { across: [0, 1, 0], steps: 16 },
      )
      c.both((p) => {
        p.as(MAT.plain, 0.9).ball(
          '#ffffff',
          0.84,
          0.28,
          -3.28,
          0.26,
          0.27,
          0.24,
        )
        p.as(MAT.glass, 0.95).ball(BLACK, 0.99, 0.32, -3.4, 0.16, 0.18, 0.14)
        p.as(MAT.skin, 0.6).skin(
          b,
          [
            [0.34, -0.32, -3.85, 0.07],
            [0.62, -0.6, -4.1, 0.05],
            [0.92, -0.66, -4.02, 0.015],
          ],
          { steps: 8 },
        )
      })
      c.as(MAT.skin, 0.8).hoop('#ff9fb0', 0, -0.18, -3.98, 0.28, 0.1, {
        x: Math.PI / 2 - 0.2,
      })
      c.as(MAT.skin, 0.4).ball('#7a2b38', 0, -0.18, -3.94, 0.25, 0.25, 0.08)
    })
    for (const s of [-1, 1])
      limb(root, s * 1.2, -0.5, -1.9, (c) =>
        fin(c).skin(
          (u) => mix(a, b, u),
          [
            [0, 0, 0, 0.26, 0.09],
            [s * 0.7, -0.12, 0.45, 0.62, 0.05],
            [s * 1.35, -0.2, 1.15, 0.5, 0.03],
            [s * 1.6, -0.2, 1.6, 0.04, 0.02],
          ],
          { across: [0.5 * s, 0, -1], steps: 14 },
        ),
      ).name = s < 0 ? 'finL' : 'finR'
    const mid = limb(root, 0, 0, 1.4, (c) =>
      mat(c).skin(
        (u, _a, _x, y) => split(a, b, (0.3 - Math.abs(u - 0.5) + y * 0.3) * 4),
        [
          [0, 0, -0.5, 0.86, 0.98],
          [0, 0, 0.3, 0.72, 0.86],
          [0, 0, 1.3, 0.42, 0.58],
          [0, 0, 2.2, 0.2, 0.42],
        ],
        { across: [1, 0, 0], steps: 14 },
      ),
    )
    mid.name = 'mid'
    limb(mid, 0, 0, 1.9, (c) => {
      for (const s of [-1, 1])
        fin(c).skin(
          (u) => mix(b, a, u * 0.8),
          [
            [0, 0, 0.1, 0.22, 0.09],
            [0, s * 0.55, 0.85, 0.52, 0.05],
            [0, s * 1.25, 1.75, 0.46, 0.04],
            [0, s * 1.75, 2.3, 0.05, 0.02],
          ],
          { across: [0, 1, -s * 0.5], steps: 14 },
        )
    }).name = 'tail'
    return root
  }
}
export const glowKoi: readonly Make[] = [
  once(carp(true, '#fff0c8', '#ff6a2a', '#e23a5a')),
  once(carp(true, '#ffd76a', '#ff8a1e', '#ffb03a')),
  once(carp(true, '#ffe6f2', '#ff5aa8', '#8a5cff')),
]

// --------------------------------------------------------------- the dragon

export const LINKS = 14
/** Metres from one hoop of the dragon to the next. */
export const LINK = 1.62

const JADE = '#2fa58c'
/**
 * Bamboo hoops under scaled cloth, and a head that somebody carved for a year.
 * Each link has its body and a ring of light that is lit on the last night.
 */
export const dragon = once(
  () => {
    const root = limb(null, 0, 0, 0)
    for (let i = 0; i < LINKS; i++) {
      const link = limb(root, 0, 0, 0)
      link.name = `link${i}`
      const u = i / (LINKS - 1)
      const r = 1.05 - Math.max(0, u - 0.4) * 1.05
      limb(link, 0, 0, 0, (c) => (i ? hoops(c, i, r) : skull(c))).name = 'day'
      limb(link, 0, 0, 0, (c) => {
        const g = c.as(MAT.glow, 1)
        if (i) g.hoop('#ffb02e', 0, 0.3, 0, r * 1.05, 0.07, { x: Math.PI / 2 })
        else
          for (const s of [-1, 1]) g.ball('#fff0a0', s * 0.72, 1.16, -1.3, 0.3)
      }).name = 'lit'
    }
    return root
  },
  { weave: 2 },
)

function hoops(c: Clay, i: number, r: number) {
  const next = r - (i / LINKS > 0.4 ? 0.08 : 0)
  const long = LINK * 0.62
  const back: Hue = ['#d8321f', '#e8541f', '#f07a22'][i % 3]
  // Silk, on which somebody has painted every single scale.
  const silk = (u: number, a: number, y: number): Tint => {
    const row = Math.floor(u * 6)
    const v = (a / (Math.PI * 2)) * 16 + (row % 2) * 0.5
    const edge = Math.hypot(u * 6 - row - 0.25, (v - Math.floor(v) - 0.5) * 1.1)
    const belly = 0.3 - r * 0.45 - y
    return split(
      mix(back, '#ffb13a', rise(0.4, 0.52, edge) * 0.85),
      mix('#ffe2a0', '#f0a83a', rise(0.7, 0.95, u * 3 - Math.floor(u * 3))),
      belly * 5,
    )
  }
  c.as(MAT.paint, 0.45, 0, 0.2).skin(
    (u, a, _x, y) => silk(u, a, y),
    [
      [0, 0.3, -long, r * 0.93],
      [0, 0.3, -long * 0.5, r * 1.03],
      [0, 0.3, 0, r * 1.04],
      [0, 0.3, long * 0.5, next * 1.01],
      [0, 0.3, long, next * 0.92],
    ],
    { across: [1, 0, 0], steps: 24, sides: 48 },
  )
  // A fringe of gold where two pieces of cloth meet.
  const gold = c.as(MAT.metal, 0.75)
  gold.hoop(GOLD, 0, 0.3, -long * 0.96, r * 0.99, 0.06, { x: Math.PI / 2 })
  // Flames along its back.
  for (const z of [-0.45, 0.3])
    c.as(MAT.fur, 0.3, 0.02).skin(
      (v) => mix(JADE, '#ffe07a', v),
      [
        [0, 0.26 + r, z, 0.3, 0.1],
        [0, 0.7 + r, z + 0.22, 0.24, 0.07],
        [0, 1.08 + r, z + 0.66, 0.01, 0.01],
      ],
      { across: [0, 0.3, 1], steps: 7 },
    )
  if (i % 4 === 2)
    c.both((p) => {
      p.as(MAT.paint, 0.5).skin(
        back,
        [
          [r * 0.75, 0, 0, 0.3],
          [r + 0.35, -0.42, 0.12, 0.24],
          [r + 0.42, -0.9, -0.2, 0.15],
        ],
        { steps: 9 },
      )
      for (const k of [-1, 0, 1])
        p.as(MAT.skin, 0.9).skin(
          GOLD,
          [
            [r + 0.42 + k * 0.1, -0.92, -0.26, 0.11],
            [r + 0.44 + k * 0.2, -1.02, -0.56, 0.07],
            [r + 0.44 + k * 0.24, -1.14, -0.72, 0.01],
          ],
          { steps: 6 },
        )
    })
  if (i === LINKS - 1)
    for (let k = 0; k < 7; k++) {
      const a = (k / 6 - 0.5) * 2.2
      c.as(MAT.fur, 0.3, 0.03).skin(
        (v) => mix(k % 2 ? JADE : '#ff7a2e', '#ffe07a', v),
        [
          [0, 0.3, 0.7, 0.18, 0.12],
          [0, 0.3 + Math.sin(a) * 0.7, 1.5, 0.26, 0.09],
          [0, 0.3 + Math.sin(a) * 1.7, 2.6, 0.01, 0.01],
        ],
        { across: [0, 1, 0], steps: 9 },
      )
    }
}

function skull(c: Clay) {
  const lacquer = c.as(MAT.paint, 0.95, 0, 0.2)
  const head = blend(
    0.28,
    egg(0, 0.62, -0.3, 1.08, 0.92, 1.05),
    pill([0, 0.6, -0.9], [0, 0.42, -2.35], 0.74, 0.56),
    egg(0, 0.72, -2.5, 0.62, 0.42, 0.42),
    twin(egg(0.62, 1.18, -1.02, 0.44, 0.34, 0.5)),
  )
  lacquer.sculpt(
    (x, y, z) => {
      const lip = 0.07 - Math.abs(y - 0.16 - 0.05 * wave(z * 5))
      const stripe =
        z > -2.1 ? 0.06 - Math.abs(Math.abs(x) - 0.34 - 0.08 * wave(z * 4)) : -1
      return split('#d8321f', GOLD, Math.max(lip, y > 0.8 ? stripe : -1) * 16)
    },
    head,
    [0, 0.6, -1],
    2.6,
    { fine: 1.5 },
  )
  // Its jaw hangs open. The tongue is real felt.
  lacquer.sculpt(
    '#b3261a',
    blend(
      0.15,
      pill([0, -0.42, -0.6], [0, -0.62, -2], 0.5, 0.4),
      egg(0, -0.56, -2.1, 0.5, 0.26, 0.36),
    ),
    [0, -0.52, -1.3],
    1.8,
  )
  c.as(MAT.fur, 0.2, 0.02).skin(
    PINK,
    [
      [0, -0.12, -0.8, 0.34, 0.1],
      [0, -0.1, -1.8, 0.38, 0.09],
      [0, -0.24, -2.6, 0.28, 0.07],
      [0, -0.5, -2.85, 0.04, 0.03],
    ],
    { across: [1, 0, 0], steps: 12 },
  )
  c.both((p) => {
    for (let k = 0; k < 6; k++) {
      const z = -2.62 + k * 0.32
      const x = k ? 0.52 + k * 0.015 : 0.26
      const long = k === 1 ? 0.42 : 0.22
      p.as(MAT.skin, 0.9).skin(
        '#fff8e6',
        [
          [x, 0.16, z, 0.11],
          [x, 0.16 - long * 0.6, z - 0.02, 0.08],
          [x - 0.03, 0.16 - long, z - 0.05, 0.01],
        ],
        { steps: 6 },
      )
      if (k < 5)
        p.as(MAT.skin, 0.9).skin(
          '#fff8e6',
          [
            [x * 0.8, -0.42, z + 0.2, 0.08],
            [x * 0.8, -0.2, z + 0.2, 0.01],
          ],
          { steps: 4 },
        )
    }
    // Eyes as large as rice bowls, under brows of flame.
    p.as(MAT.plain, 0.95).ball('#fffdf4', 0.68, 1.22, -1.24, 0.38, 0.4, 0.34)
    p.as(MAT.metal, 0.8).hoop(GOLD, 0.7, 1.22, -1.3, 0.38, 0.05, {
      x: 1.4,
      y: -0.35,
    })
    p.as(MAT.glass, 0.95).ball('#1b2a5c', 0.74, 1.24, -1.52, 0.2, 0.22, 0.1)
    p.as(MAT.plain, 1).ball('#ffffff', 0.68, 1.32, -1.62, 0.06)
    for (let k = 0; k < 4; k++)
      p.as(MAT.fur, 0.3, 0.02).skin(
        (v) => mix(JADE, '#c9f0a0', v),
        [
          [0.5 + k * 0.16, 1.56, -1.3 + k * 0.1, 0.13, 0.07],
          [0.62 + k * 0.22, 1.86, -1 + k * 0.12, 0.13, 0.06],
          [0.7 + k * 0.34, 2.14 - k * 0.08, -0.6 + k * 0.12, 0.01, 0.01],
        ],
        { across: [1, 0, 0.4], steps: 7 },
      )
    p.as(MAT.paint, 0.95).ball(GOLD, 0.34, 0.98, -2.72, 0.24, 0.2, 0.24)
    p.as(MAT.skin, 0.4).ball(BLACK, 0.36, 0.98, -2.92, 0.1, 0.08, 0.06)
    // Antlers of a stag, ears of a cow, whiskers of a carp.
    const horn = p.as(MAT.metal, 0.65)
    horn.skin(
      GOLD,
      [
        [0.42, 1.42, -0.4, 0.2],
        [0.66, 2.1, 0, 0.15],
        [0.94, 2.7, 0.5, 0.1],
        [1.02, 3.2, 0.75, 0.02],
      ],
      { steps: 14 },
    )
    horn.skin(
      GOLD,
      [
        [0.72, 2.2, 0.08, 0.11],
        [1.12, 2.5, -0.1, 0.08],
        [1.34, 2.86, -0.2, 0.01],
      ],
      { steps: 9 },
    )
    p.as(MAT.fur, 0.3, 0.03).skin(
      '#e8541f',
      [
        [0.9, 1.02, -0.2, 0.14, 0.1],
        [1.4, 1.16, 0, 0.26, 0.08],
        [1.86, 1.02, 0.2, 0.02, 0.02],
      ],
      { across: [0, 1, 0.3], steps: 9 },
    )
    p.as(MAT.skin, 0.8).skin(
      GOLD,
      [
        [0.5, 0.56, -2.6, 0.09],
        [1.3, 0.9, -2.9, 0.075],
        [1.9, 0.5, -2.2, 0.06],
        [2.3, 0.7, -1.3, 0.04],
        [2.7, 0.5, -0.8, 0.012],
      ],
      { steps: 24, sides: 8 },
    )
  })
  // The mane: two rings of locks.
  for (const [n, out, z, long] of [
    [15, 0.86, 0.2, 1.1],
    [12, 0.72, 0.55, 1.3],
  ])
    for (let k = 0; k < n; k++) {
      const a = -0.7 + (k / (n - 1)) * (Math.PI + 1.4)
      const [x, y] = [Math.cos(a), Math.sin(a)]
      c.as(MAT.fur, 0.3, 0.03).skin(
        (v) => mix(k % 2 ? JADE : '#ff9a2e', k % 2 ? '#c9f0a0' : '#ffe07a', v),
        [
          [x * out, 0.55 + y * out, z, 0.2, 0.11],
          [
            x * (out + long * 0.5),
            0.55 + y * (out + long * 0.45),
            z + 0.35,
            0.21,
            0.08,
          ],
          [
            x * (out + long * 0.8),
            0.5 + y * (out + long * 0.7),
            z + 1.1,
            0.01,
            0.01,
          ],
        ],
        { across: [-y, x, 0], steps: 9 },
      )
    }
}

// ----------------------------------------------------------- the lucky cats

/** How many times larger than a driver's a lucky cat of girth 1 is. */
const TALL = 2.15
/** Where the waving arm of a lucky cat of girth 1 grows, seen from the front. */
export const SHOULDER = { x: 0.8, y: 1.35, z: 0.1 } as const

/**
 * Mochi's cousins: they sit, hold a gold coin and wave. `girth` is as in
 * `mochiCat`, and with `arm` false something else does the waving.
 */
export function luckyCat(girth: number, arm: boolean, robe: Hue = RED): Make {
  const build = () => {
    const root = new T.Group()
    const seat = limb(root, 0, 0, 0)
    // They look along +z, like everything that stands beside the road.
    seat.rotation.y = Math.PI
    seat.scale.setScalar(girth * TALL)
    const f = mochi(seat, { arms: {} })
    {
      const form = f.form!
      mold(f.torso, (c) => {
        cord(cotton(c), robe, form, () => 0.375, 0.05, {
          z: -0.04,
          flat: 0.8,
        })
        const front = (x: number, y: number, lift = 0) =>
          land(form, [x, y, -2], [x, y, 0], lift)
        const [, , z] = front(0, 0.31, 0.05)
        c.as(MAT.metal, 0.9).ball(GOLD, 0, 0.31, z, 0.075)
        c.as(MAT.metal, 0.9).hoop(GOLD, 0, 0.31, z, 0.077, 0.012)
        c.as(MAT.skin, 0.4).ball(BLACK, 0, 0.27, z - 0.06, 0.02, 0.028, 0.02)
        // A coin worth ten million of something.
        const [x1, y1, z1] = front(0.05, 0.05, 0.05)
        const coin = c.at(x1, y1, z1, { x: 0.1, y: -0.1, z: -0.12 })
        coin.as(MAT.metal, 0.85).ball(GOLD, 0, 0, 0, 0.17, 0.25, 0.035)
        coin
          .as(MAT.metal, 0.7)
          .hoop('#ffdf7a', 0, 0, -0.02, 0.15, 0.016, { x: Math.PI / 2 })
        for (const k of [-0.09, 0, 0.09])
          coin
            .as(MAT.metal, 0.6)
            .soft('#b9741a', 0, k, -0.036, 0.15, 0.026, 0.014, 0.005)
        coin
          .as(MAT.metal, 0.6)
          .soft('#b9741a', 0, 0, -0.036, 0.026, 0.27, 0.014, 0.005)
      })
    }
    f.root.position.set(0, 0.5, 0)
    // Below the belt drivers have a kart. These have a behind, and feet.
    mold(f.root, (c) => {
      c.as(MAT.fur, 0.3, 0.03).sculpt(
        SNOW,
        blend(
          0.16,
          egg(0, -0.14, 0.02, 0.5, 0.38, 0.47),
          twin(egg(0.34, -0.26, -0.14, 0.24, 0.24, 0.34)),
        ),
        [0, -0.16, 0],
        0.8,
        { fine: 1.2 },
      )
      c.both((p) =>
        catPaw(p.at(0.27, -0.4, -0.46, { y: 0.1 }), SNOW, 0.13, {
          pad: PINK,
          fur: 0.02,
        }),
      )
    })
    if (!arm)
      for (const o of f.torso.children)
        if (o.position.x < -0.2 && Math.abs(o.position.y - 0.33) < 0.02)
          o.visible = false
    root.userData.life = {
      f: { ...f, moves: f.moves.slice(1) },
      b: {
        t: 0,
        pace: 0,
        turn: 0,
        lag: 0,
        boost: 0,
        joy: 0,
        woe: 0,
        air: 0,
        look: 0,
        steps: 0,
        fresh: true,
      },
      last: -1,
    }
    return root
  }
  return (far) => {
    const root = withDetail(far ? 3 : 1, build)
    root.userData.doll = {
      weave: girth * 1.2,
      furry: 1,
      pelt: () => withDetail(2, build),
    }
    return root
  }
}

/** Where the birds of a gang fly, the leader first. */
const GANG: readonly Triple[] = [
  [0, 0, -1.6],
  [-1.7, 0.5, 0],
  [1.7, 0.3, 0.2],
  [-0.8, -0.3, 1.8],
  [1.3, 0.8, 2.2],
]

type Plumage = {
  back: Hue
  belly: Hue
  /** From the neck up. */
  head: Hue
  quill: Hue
  tip: Hue
  beak: Hue
  /** Span of one wing, and length of its longest feathers. */
  span: number
  long: number
  /** Beak: length and height. */
  bill: readonly [number, number]
  /** How round they are. */
  fat: number
  cross?: boolean
}

function birdOf(o: Plumage) {
  const one = new T.Group()
  const neck = 0.24 + o.fat * 0.08
  const form = blend(
    0.16,
    egg(0, 0, 0.12, 0.31 * o.fat, 0.29 * o.fat, 0.78),
    pill([0, 0.08, -0.45], [0, neck, -0.78], 0.24, 0.2),
    egg(0, neck + 0.1, -0.86, 0.27, 0.26, 0.29),
  )
  mold(one, (c) => {
    c.as(MAT.fur, 0.3, 0.75).sculpt(
      (_x, y, z) =>
        mix(
          mix(o.belly, o.back, rise(-0.06, 0.12, y)),
          o.head,
          rise(-0.42, -0.62, z),
        ),
      form,
      [0, 0.08, -0.05],
      1.15,
      { fine: 0.7 },
    )
    // A fan for a tail.
    for (let i = 0; i < 7; i++) {
      const u = i / 3 - 1
      feather(
        c.at(u * 0.09, 0.05 + 0.012 * (i % 2), 0.72, { y: u * 0.42 }),
        (k) => split(o.quill, o.tip, (k - 0.78) * 12),
        0.62 - 0.08 * u * u,
        0.1,
        0.03,
        0.7,
      )
    }
    const [long, high] = o.bill
    c.as(MAT.skin, 0.6).skin(
      (u) => mix(o.beak, '#ffd98a', rise(0.3, 0, u) * 0.4),
      [
        [0, neck + 0.08, -1.04, high * 1.15, high],
        [0, neck + 0.07, -1.1 - long * 0.5, high * 0.8, high * 0.8],
        [0, neck + 0.02, -1.1 - long * 0.92, high * 0.4, high * 0.5],
        [0, neck - 0.03, -1.1 - long, 0, 0],
      ],
      { steps: 10, sides: 12 },
    )
    c.both((p) => {
      const at = onto(form)(0.145, neck + 0.17, 0.005)
      p.as(MAT.skin, 0.9).ball(
        o.cross ? '#ffb32e' : SNOW,
        ...at,
        0.085,
        0.09,
        0.05,
      )
      p.as(MAT.skin, 1).ball(
        BLACK,
        at[0] - 0.012,
        at[1],
        at[2] - 0.034,
        0.048,
        0.052,
        0.03,
      )
      p.as(MAT.glow, 0.4).ball(
        SNOW,
        at[0] + 0.008,
        at[1] + 0.022,
        at[2] - 0.06,
        0.014,
      )
      if (o.cross)
        p.as(MAT.fur, 0.2, 0.8)
          .at(at[0], at[1] + 0.09, at[2] - 0.03, { z: 0.5 })
          .ball(o.quill, 0, 0, 0, 0.14, 0.036, 0.06)
      // Feet, tucked up.
      p.as(MAT.skin, 0.5).ball(
        o.beak,
        0.12,
        -0.27 * o.fat,
        0.36,
        0.05,
        0.035,
        0.16,
      )
    })
  })
  for (const s of [-1, 1]) {
    const wing = limb(one, s * 0.2 * o.fat, 0.16, -0.06)
    wing.name = s < 0 ? 'wingL' : 'wingR'
    mold(wing, (pen) => {
      const c = s > 0 ? pen : pen.at(0, 0, 0, {}, [-1, 1, 1])
      const at = (u: number): Triple => [
        o.span * u,
        0.16 * wave(u * 2.7) - 0.1 * u * u,
        -0.12 * wave(u * 3.1) + 0.24 * u * u,
      ]
      c.as(MAT.fur, 0.3, 0.8).skin(
        (u) => mix(o.back, o.quill, u),
        [0, 0.25, 0.5, 0.75, 0.96].map((u): Rib => [
          ...at(u),
          0.13 - 0.09 * u,
          0.075 - 0.05 * u,
        ]),
        { steps: 14, across: [0, 0, 1] },
      )
      // Long quills, then two rows that cover their roots.
      for (const [row, n, long, wide, up] of [
        [0, 13, 1, 0.105, -0.02],
        [1, 11, 0.56, 0.1, 0.016],
        [2, 9, 0.32, 0.09, 0.046],
      ])
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n
          const [x, y, z] = at(u)
          feather(
            c.at(x, y + up, z, {
              x: 0.06 - row * 0.04,
              y: 0.04 + u * u * 1.15,
              z: -0.05,
            }),
            (k) =>
              row === 0
                ? u > 0.7
                  ? split(o.tip, SNOW, (k - 0.93) * 20)
                  : split(o.quill, SNOW, (k - 0.84) * 12)
                : row === 1
                  ? split(o.back, o.quill, (k - 0.7) * 8)
                  : mix(o.back, o.belly, 0.25 * k),
            o.long * long * (row ? 1 : 0.8 + 0.4 * u),
            wide * (o.span / 1.7),
            -0.04,
          )
        }
    })
  }
  return one
}

/** Birds pass quickly and far away: they need no more than this. */
const FLYING = { near: 2 } as const

/** Five of a kind. `extra` dresses some of them. */
const gang = (
  bird: Plumage,
  size: Triple,
  extra?: (one: T.Group, i: number) => void,
) =>
  once(() => {
    const root = new T.Group()
    const first = birdOf(bird)
    GANG.forEach(([x, y, z], i) => {
      const one = i ? first.clone(true) : first
      one.position.set(x * size[0], y * size[1], z * size[2])
      root.add(one)
    })
    // Only now, or all of them would wear it.
    root.children.forEach((one, i) => extra?.(one as T.Group, i))
    return root
  }, FLYING)

/** Grumpy pigeons. The one in front stole a sushi. */
export const pigeons = gang(
  {
    back: '#93a0ba',
    belly: '#c2cbdc',
    head: '#3f8f83',
    quill: '#5b6786',
    tip: '#39425e',
    beak: '#ff9d2e',
    span: 1.25,
    long: 0.72,
    bill: [0.17, 0.05],
    fat: 1.28,
    cross: true,
  },
  [1, 1, 1],
  (one, i) => {
    if (i === 0)
      mold(limb(one, 0, 0.32, -1.36), (c) => {
        c.as(MAT.cloth, 0.2, 0.2).soft(SNOW, 0, 0, 0, 0.62, 0.22, 0.34, 0.1)
        c.as(MAT.skin, 0.7).soft('#ff7d45', 0, 0.15, 0, 0.72, 0.13, 0.38, 0.06)
        for (const u of [-0.2, 0, 0.2])
          c.as(MAT.skin, 0.6)
            .at(u, 0.19, 0, { y: 0.5 })
            .soft('#ffd0b0', 0, 0, 0, 0.05, 0.06, 0.4, 0.02)
      })
    if (i === 2)
      mold(limb(one, 0, 0.5, -0.86), (c) =>
        c.as(MAT.cloth, 0.3).hoop(RED, 0, 0, 0, 0.262, 0.05, { x: 0.12 }),
      )
  },
)

/** Gulls that think that the bridge is theirs. */
export const gulls = gang(
  {
    back: '#b7c3d6',
    belly: SNOW,
    head: SNOW,
    quill: '#8f9fb8',
    tip: '#20263a',
    beak: '#ffa51f',
    span: 1.95,
    long: 0.74,
    bill: [0.34, 0.062],
    fat: 1,
  },
  [1.7, 1.6, 1.5],
)
