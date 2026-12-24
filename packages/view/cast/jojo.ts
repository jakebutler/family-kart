import * as T from 'three'
import {
  arms,
  blend,
  brows,
  dig,
  egg,
  feelers,
  jaw,
  orbs,
  paw,
  strokeAt,
  Swing,
  tuft,
  twin,
} from './anatomy'
import {
  chain,
  type Clay,
  flesh,
  type Hue,
  limb,
  mix,
  mold,
  type Rib,
  rise,
  split,
  type Tint,
  type Triple,
} from './clay'
import { arc, ear, type Figure, figure } from './figure'
import { MAT } from './mats'
import type { Wear } from './wear'

/**
 * Jojo: a very large cat. She is dark brown with black stripes, and her belly,
 * her muzzle and her four paws are white. She would rather be napping.
 */
export const JOJO = {
  brown: '#5d402b',
  tan: '#80603f',
  coal: '#2a1c15',
  milk: '#fffaf0',
  pink: '#f294a0',
  ear: '#e9a59c',
  iris: '#b9c93c',
}
const wave = Math.sin

export type Hide = (c: Clay, fur: number) => Clay
const furry: Hide = (c, fur) => c.as(MAT.fur, 0.3, fur)

/** Her coat on the body, by place: x to the right, y up and z to her back. */
export function tabbyBody(x: number, y: number, z: number): Tint {
  const a = Math.abs(x)
  const white = Math.min(
    (0.42 + 0.06 * wave(y * 9) - a) / 0.16,
    (-0.1 - z + 0.12 * rise(0.35, 0, y)) / 0.14,
  )
  // Stripes hang from the spine like the ribs of an umbrella.
  const lie = y - 0.24 * a + 0.1 * Math.max(0, -z)
  const bend = 0.7 * wave(a * 6.3 + 1) + 0.45 * wave(z * 7 + y * 3)
  const ribs = wave(lie * 24 + bend) * 0.9 - 0.12 - rise(0.62, 0.86, a) * 0.2
  const spine = rise(0.1, 0.3, z) * (1.5 - a / 0.055) - 0.5
  const mark = Math.max(ribs, spine) - rise(-0.7, 0.1, white) * 2
  const base = mix(JOJO.brown, JOJO.tan, rise(0.25, 0.85, a) * 0.55)
  return split(base, JOJO.milk, white, mark)
}

/** Her coat on the head, whose middle is at `y` = 0.25. */
export function tabbyHead(x: number, y: number, z: number): Tint {
  const a = Math.abs(x)
  const h = y - 0.25
  const front = rise(0.02, -0.16, z)
  const white =
    Math.max(
      1 - Math.hypot(a / 0.235, (h + 0.17) / 0.15),
      (-0.2 - h) / 0.09,
      // A blaze between her eyes.
      1 - Math.hypot(a / 0.05, (h + 0.02) / 0.16),
    ) *
      2 -
    (1 - front) * 3
  // The M on her forehead, then lines that run back over the crown.
  const em =
    1 - strokeAt(a, h, [0, 0.15, 0.1, 0.275, 0.17, 0.265, 0.2, 0.17]) / 0.024
  const crown =
    rise(-0.2, -0.1, z) *
      (1.6 -
        Math.min(
          a,
          Math.abs(a - 0.125 - 0.07 * rise(-0.2, 0.3, z)),
          Math.abs(a - 0.27 - 0.05 * rise(-0.2, 0.3, z)),
        ) /
          0.021) -
    0.6
  const nape = rise(0.12, 0.26, z) * (wave(h * 25 + a * 5) + 0.45) - 0.6
  // Two lines from the corner of the eye round the cheek.
  const cheek =
    a > 0.2
      ? 1 -
        Math.min(
          strokeAt(z, h, [-0.26, -0.02, 0.02, -0.03, 0.3, 0.05]),
          strokeAt(z, h, [-0.22, -0.13, 0.05, -0.15, 0.3, -0.1]),
        ) /
          0.024
      : -1
  const mark = Math.max(
    z < 0.02 ? em : -1,
    h > 0.12 ? crown : -1,
    nape,
    cheek,
    -1,
  )
  const eye = Math.hypot((a - 0.19) / 0.15, (h - 0.03) / 0.14)
  const pale = rise(1.35, 0.9, eye) * front
  const base = mix(JOJO.brown, JOJO.tan, 0.35 * rise(0.15, -0.1, h) + pale)
  return split(
    base,
    JOJO.milk,
    white,
    mark - rise(-0.8, 0.2, white) * 2,
    1 - 0.75 * rise(1.25, 0.95, eye) * front,
  )
}

/** Her head on `f.head`, with eyes, ears, jaw and whiskers that move. */
export function jojoHead(
  f: Figure,
  opts: {
    sleepy?: number
    gape?: number
    fur?: number
    /** What her coat is made of, if not fur. */
    hide?: Hide
  } = {},
) {
  const { sleepy = 0.42, gape = 0.5, fur = 0.028, hide = furry } = opts
  mold(f.head, (c) => {
    const p = hide(c, fur)
    const skull = blend(
      0.13,
      egg(0, 0.26, 0.03, 0.46, 0.37, 0.4),
      twin(egg(0.23, 0.12, -0.14, 0.24, 0.19, 0.24)),
      egg(0, 0.18, -0.26, 0.2, 0.1, 0.15),
    )
    const sockets = dig(
      0.09,
      skull,
      twin(egg(0.2, 0.28, -0.45, 0.125, 0.12, 0.12)),
    )
    p.sculpt(tabbyHead, sockets, [0, 0.2, 0], 0.62, { fine: 1.5 })
    // The pads that her whiskers grow from, puffed like two buns.
    hide(c, fur * 0.45).sculpt(
      JOJO.milk,
      blend(
        0.03,
        twin(egg(0.08, 0.115, -0.385, 0.1, 0.078, 0.09)),
        egg(0, 0.17, -0.38, 0.06, 0.05, 0.07),
      ),
      [0, 0.12, -0.37],
      0.24,
      { fine: 1.4 },
    )
    c.as(MAT.skin, 0.62, 0, 0.7).sculpt(
      JOJO.pink,
      blend(
        0.03,
        twin(egg(0.026, 0.196, -0.462, 0.032, 0.02, 0.026)),
        egg(0, 0.176, -0.462, 0.02, 0.024, 0.025),
      ),
      [0, 0.188, -0.46],
      0.08,
    )
    // The dark of her mouth, a tongue and two small fangs.
    const m = c.as(MAT.skin, 0.5)
    m.ball('#4a1420', 0, 0.045, -0.31, 0.12, 0.075, 0.125)
    m.both((q) => {
      arc(q, '#3a231c', 0.05, 0.078, -0.466, 0.05, 0.03, 0.007, 0.02)
      q.as(MAT.skin, 0.8).rod(
        '#ffffff',
        [0.062, 0.06, -0.43],
        [0.06, 0.022, -0.434],
        0.013,
        0.002,
      )
      // Freckles where the whiskers sit.
      for (const [x, y] of [
        [0.09, 0.13],
        [0.12, 0.112],
        [0.1, 0.095],
      ])
        q.ball('#c7a98c', x, y, -0.474 + (x - 0.08) * 0.35, 0.007, 0.007, 0.006)
      tuft(q, [JOJO.tan, JOJO.milk], [0.36, 0.14, -0.05], [1, -0.35, 0.35], {
        n: 5,
        long: 0.2,
        wide: 0.06,
        fan: 1.1,
        turn: [0.2, 0.2, 1],
        fur: 0.02,
      })
    })
  })
  jaw(
    f,
    [0, 0.09, -0.16],
    (c) => {
      hide(c, fur * 0.5).sculpt(
        JOJO.milk,
        blend(
          0.05,
          egg(0, -0.055, -0.17, 0.105, 0.055, 0.115),
          egg(0, -0.07, -0.04, 0.16, 0.07, 0.12),
        ),
        [0, -0.06, -0.12],
        0.24,
      )
      c.as(MAT.skin, 0.75, 0, 0.8).ball(
        '#ee7d8c',
        0,
        -0.01,
        -0.17,
        0.066,
        0.02,
        0.1,
      )
    },
    gape,
  )
  orbs(f, {
    at: [0.188, 0.268, -0.3],
    r: 0.13,
    size: [1, 1, 0.86],
    iris: JOJO.iris,
    white: '#f4efe0',
    big: 0.78,
    slit: 0.62,
    out: 0.4,
    tilt: 0.1,
    lid: '#8f6e50',
    rim: '#20140f',
    rest: sleepy,
    skin: (c) => c.as(MAT.fur, 0.3),
  })
  feelers(f, [0.13, 0.115, -0.42], 0.46)
  feelers(f, [0.17, 0.42, -0.3], 0.2, '#fffaf0', 2)
  for (const s of [1, -1])
    ear(f, s, {
      at: [0.27, 0.5, 0.02],
      tall: 0.31,
      wide: 0.165,
      lean: [0.42, -0.06, 0.32],
      back: (_x, u) => mix(JOJO.brown, JOJO.coal, rise(0.5, 0.95, u)),
      inner: JOJO.ear,
      hair: '#f3e3cc',
      thick: 0.045,
      loose: 0.35,
      round: 0.16,
      mat: (c) => hide(c, 0.018),
    })
}

/** Rings of black round a brown tail with a dark tip. */
export const tabbyTail = (u: number): Tint =>
  split(
    mix(JOJO.brown, JOJO.tan, 0.3),
    JOJO.brown,
    -1,
    u > 0.8 ? 1 : wave(u * 48) + 0.05 - rise(0.2, 0, u),
  )

/** Joints of a tail along `line`, as thick as `r` in the middle. */
export function jojoTail(
  parent: T.Object3D,
  at: Triple,
  line: readonly Triple[],
  r = 0.1,
  fur = 0.05,
  hide: Hide = furry,
) {
  // It ends in a round tip, not in a point.
  const [a, b] = [line[line.length - 2], line[line.length - 1]]
  const way = b.map((v, i) => v - a[i])
  const long = Math.hypot(...way)
  const past = (k: number, w: number): Rib => [
    b[0] + (way[0] / long) * r * k,
    b[1] + (way[1] / long) * r * k,
    b[2] + (way[2] / long) * r * k,
    r * w,
  ]
  return chain(parent, at, line, (c) => {
    hide(c, fur).skin(
      tabbyTail,
      [
        ...line.map((p, i): Rib => {
          const u = i / (line.length - 1)
          return [p[0], p[1], p[2], r * (0.82 + 0.3 * wave(u * Math.PI))]
        }),
        past(0.45, 0.68),
        past(0.72, 0.36),
        past(0.8, 0),
      ],
      { steps: 30 },
    )
  })
}

/** A white paw, seen from above, with pink pads below. */
export const jojoPaw = (c: Clay, r: number, fur = 0.022) =>
  paw(c, JOJO.milk, r, { pad: JOJO.pink, fur })

/** Tabby arms that end in white. */
export const tabbyArm = (u: number): Tint =>
  split(
    mix(JOJO.brown, JOJO.tan, 0.35),
    JOJO.milk,
    (u - 0.72) * 6,
    wave(u * 26 + 1) - 0.1 - rise(0.5, 0.75, u) * 2,
  )

/** Her body on `f.torso`, upright, with a belly that arrives late. */
export function jojoBody(f: Figure, hide: Hide = furry) {
  const tum = limb(f.torso, 0, 0.3, -0.1)
  const flanks = [1, -1].map((s) => limb(f.torso, s * 0.5, 0.2, 0.1))
  flesh(
    [f.torso, tum, ...flanks],
    (x, y, z) => {
      const a = Math.abs(x)
      const belly = rise(0.62, 0.3, y) * rise(0.2, -0.35, z) * 0.9
      const side = rise(0.38, 0.72, a) * rise(0.62, 0.35, y) * (1 - belly) * 0.9
      return [
        [0, 1 - belly - side],
        [1, belly],
        [x > 0 ? 2 : 3, side],
      ]
    },
    (c) => {
      hide(c, 0.036).sculpt(
        tabbyBody,
        blend(
          0.075,
          blend(
            0.13,
            egg(0, 0.24, 0.1, 0.79, 0.4, 0.6),
            twin(egg(0.46, 0.02, 0.14, 0.4, 0.28, 0.48)),
            egg(0, 0.17, -0.22, 0.52, 0.33, 0.38),
          ),
          // Each roll lies on the one below.
          egg(0, 0.5, 0.05, 0.62, 0.24, 0.5),
          egg(0, 0.7, -0.06, 0.45, 0.2, 0.38),
        ),
        [0, 0.3, 0.05],
        1.1,
        { fine: 1.15, pole: [0, 1, 0], front: 1 },
      )
    },
  )
  const jelly = [new Swing(0.045, 0.07), new Swing(0.06, 0.06)]
  f.moves.push((b) => {
    // She arrives everywhere a moment after the kart does.
    const side = jelly[0].step(b.turn * 0.9, b) - b.turn * 0.9
    const down = jelly[1].step(-(b.bump ?? 0) * 1.4 - b.air * 0.5, b)
    const hum =
      0.01 * wave(b.t * 5) +
      0.014 * b.pace * wave(b.t * 27) +
      b.joy * 0.04 * wave(b.t * 18)
    tum.position.set(side * 0.13, 0.3 + down * 0.1 + hum, -0.1)
    tum.rotation.z = side * 0.3
    tum.scale.set(1 + hum * 1.2 - down * 0.1, 1 - hum, 1 + hum - down * 0.08)
    flanks.forEach((g, i) => {
      const s = i ? -1 : 1
      g.position.set(
        s * 0.5 + side * 0.12,
        0.2 + down * 0.14 + hum * 1.5 + s * side * -0.05,
        0.1,
      )
    })
  })
}

/** Jojo in the seat of her cruiser, and well over the sides of it. */
export const jojo = (seat: T.Object3D, wear: Wear): Figure => {
  const f = figure(seat, {
    ...wear.arms,
    hand: JOJO.milk,
    bare: true,
    hips: [0, 0.62, 0.04],
    neck: [0.7, -0.1],
    skull: { y: 0.26, w: 0.46, h: 0.37, d: 0.41 },
    chest: [0.8, 0.66],
    collar: 0.42,
  })
  jojoBody(f)
  mold(f.torso, (c) => {
    // Hind paws, soles to the road ahead.
    c.both((p) => {
      jojoPaw(p.at(0.46, -0.06, -0.62, { x: 1.15, y: -0.25 }), 0.15)
    })
  })
  jojoHead(f)
  arms(f, {
    shoulder: [0.4, 0.5, -0.22],
    long: [0.22, 0.24],
    thick: [0.15, 0.125, 0.1],
    paint: tabbyArm,
    skin: (c) => c.as(MAT.fur, 0.3, 0.03),
    hand: (c) => jojoPaw(c, 0.125),
    cheer: [0.62, 1.02, -0.2],
    hurt: [0.3, 0.98, -0.5],
  })
  const line: Triple[] = [
    [0, 0, 0],
    [0.05, 0.24, 0.16],
    [0.1, 0.25, 0.4],
    [0.15, 0.02, 0.6],
    [0.18, -0.24, 0.7],
    [0.24, -0.36, 0.88],
    [0.32, -0.22, 1.04],
    [0.34, -0.06, 1.08],
  ]
  const tail = jojoTail(f.root, [0.1, 0.12, 0.56], line, 0.095)
  const whip = [new Swing(0.03, 0.09), new Swing(0.02, 0.07)]
  f.moves.push((b) => {
    const near = whip[0].step(b.turn, b) - b.turn
    const far = whip[1].step(b.turn, b) - b.turn
    // Now and then the tip flicks, as it does when a cat is not amused.
    const cross = Math.max(0, wave(b.t * 0.9) - 0.35) + b.woe * 1.2 + b.joy
    tail.forEach((o, i) => {
      const u = i / (tail.length - 1)
      o.rotation.y =
        (near * (1 - u) + far * u) * 0.3 +
        0.05 * wave(b.t * 1.7 - u * 2) +
        cross * u * u * 0.42 * wave(b.t * 7 - u * 2.4)
      o.rotation.x =
        -b.air * 0.12 * u + b.pace * 0.02 * wave(b.t * 13 - u * 3) - b.joy * 0.1
    })
  })
  return f
}

export type { Hue }
