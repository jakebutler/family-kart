import * as T from 'three'
import {
  arms,
  blend,
  egg,
  feelers,
  jaw,
  orbs,
  pill,
  rimOn,
  Swing,
  tuft,
  twin,
} from '../cast/anatomy'
import {
  chain,
  type Clay,
  type Dye,
  flesh,
  type Hold,
  limb,
  mix,
  mold,
  rise,
  split,
  type Tint,
  type Triple,
} from '../cast/clay'
import { ear, type Beat, type Figure } from '../cast/figure'
import {
  type Hide,
  JOJO,
  jojoBody,
  jojoHead,
  jojoPaw,
  jojoTail,
  tabbyArm,
  tabbyBody,
  tabbyHead,
} from '../cast/jojo'
import { MAT } from '../cast/mats'
import { shades } from '../cast/wear'
import { withDetail } from '../geometry'
import { type Bag } from './mesh'

/**
 * Jojo as large as a house. Every model stands on the ground at nought, faces
 * -z and is as big as the driver, about 1.7 m tall when she sits. Scale it to
 * taste: 6 makes a cat of ten metres.
 *
 * They are made of clay, so `actor` and `castRoles` draw them in one call:
 *
 *   roles.jojo = { make: jojoLoaf, radius: 12, play: (o, p, f) => stir(o, f.t) }
 *
 * `stir` makes her breathe, blink, twitch her ears and flick her tail. Each
 * model names the joints that something else may want to move.
 */

const wave = Math.sin

type Mood = Partial<Omit<Beat, 't' | 'steps' | 'fresh'>>
type Life = { f: Figure; b: Beat; last: number }

/** A body to hang things on, without a kart. */
function body(root: T.Group, hips: Triple, neck: [number, number]): Figure {
  const seat = limb(root, ...hips)
  const torso = limb(seat, 0, 0, 0)
  const head = limb(torso, 0, neck[0], neck[1])
  head.name = 'head'
  torso.name = 'body'
  return {
    root: seat,
    torso,
    head,
    arms: [limb(null, 0, 0, 0), limb(null, 0, 0, 0)],
    skull: { y: 0.26, z: 0, w: 0.46, h: 0.37, d: 0.41 },
    chest: { w: 0.8, d: 0.66, neck, collar: 0.42 },
    crown: 0.4,
    moves: [],
    late: [],
  }
}

function life(root: T.Group, f: Figure) {
  const b: Beat = {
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
  }
  root.userData.life = { f, b, last: -1 } satisfies Life
  stir(root, 0)
  return root
}

/**
 * Moves what is alive about her at `t` seconds. `mood` is as for a driver: joy,
 * woe, turn and look steer her face, `gape` opens her mouth, `squint` narrows
 * her eyes and `bump` makes her belly bounce.
 */
export function stir(o: T.Object3D, t: number, mood: Mood = {}) {
  const l = o.userData.life as Life | undefined
  if (!l) return
  const steps = Math.round((t - l.last) * 60)
  if (l.last >= 0 && steps === 0) return
  Object.assign(
    l.b,
    { joy: 0, woe: 0, turn: 0, lag: 0, look: 0, pace: 0, air: 0, boost: 0 },
    mood,
  )
  l.b.gape = mood.gape ?? 0
  l.b.bump = mood.bump ?? 0
  l.b.squint = mood.squint ?? 0
  l.b.t = t
  l.b.fresh = l.last < 0 || steps < 0 || steps > 60
  l.b.steps = l.b.fresh ? 0 : steps
  l.last = t
  for (const m of l.f.moves) m(l.b)
  for (const m of l.f.late) m(l.b)
}

function model(far: boolean, make: () => T.Group, plain: 2 | 3 = 3) {
  const root = withDetail(far ? plain : 0, make)
  // The grain of fur is finer on somebody so large.
  root.userData.doll = {
    weave: 1.8,
    furry: 1,
    pelt: () => withDetail(plain === 2 ? 2 : 1, make),
  }
  return root
}

// -------------------------------------------------------------- fast asleep

/** Stripes across a back that lies along z. */
function tabbyLoaf(x: number, y: number, z: number): Tint {
  const a = Math.abs(x)
  const white = Math.max(
    (0.13 - y) / 0.05,
    Math.min((-0.42 - z) / 0.1, (0.3 - a) / 0.1),
  )
  const lie = z + 0.32 * a - 0.12 * y
  const ribs =
    wave(lie * 21 + 0.8 * wave(a * 7) + 0.5 * wave(y * 9)) * 0.9 -
    0.14 -
    rise(0.3, 0.12, y) * 0.4
  const spine = (1.4 - a / 0.055) * rise(0.45, 0.6, y) - 0.4
  return split(
    mix(JOJO.brown, JOJO.tan, rise(0.5, 0.1, y) * 0.5),
    JOJO.milk,
    white,
    Math.max(ribs, spine) - rise(-0.7, 0.1, white) * 2,
  )
}

/**
 * Asleep, with her chin on her paws and her tail around her. About 1.3 wide,
 * 1.05 tall and 2 long. Joints: `head`, `belly`, `tail0`...
 */
export const jojoLoaf = (far: boolean) =>
  model(far, () => {
    const root = new T.Group()
    const f = body(root, [0, 0, 0.1], [0.24, -0.62])
    const belly = limb(f.torso, 0, 0.35, 0.2)
    belly.name = 'belly'
    flesh(
      [f.torso, belly],
      (x, y, z) => {
        const w =
          rise(0.15, 0.5, y + Math.abs(x) * 0.3) * rise(-0.45, 0, z) * 0.9
        return [
          [0, 1 - w],
          [1, w],
        ]
      },
      (c) =>
        c
          .as(MAT.fur, 0.3, 0.034)
          .sculpt(
            tabbyLoaf,
            blend(
              0.12,
              egg(0, 0.36, 0.16, 0.58, 0.38, 0.66),
              twin(egg(0.36, 0.24, 0.42, 0.3, 0.27, 0.38)),
              egg(0, 0.27, -0.36, 0.44, 0.27, 0.34),
            ),
            [0, 0.3, 0.08],
            1.2,
            { fine: 1.3, pole: [0, 1, 0], front: 1 },
          ),
    )
    mold(f.torso, (c) =>
      c.both((p) => {
        jojoPaw(p.at(0.2, 0.1, -0.92, { y: 0.12 }), 0.135)
        // A hind foot sticks out from under her.
        jojoPaw(p.at(0.62, 0.09, 0.2, { y: -0.25 }), 0.13)
      }),
    )
    jojoHead(f, { sleepy: 1, gape: 0.55 })
    f.head.rotation.x = 0.06
    const line: Triple[] = [
      [0, 0, 0],
      [0.3, -0.05, 0.12],
      [0.58, -0.08, -0.06],
      [0.78, -0.09, -0.36],
      [0.84, -0.09, -0.72],
      [0.74, -0.09, -1.04],
      [0.56, -0.08, -1.26],
    ]
    const tail = jojoTail(f.root, [0, 0.2, 0.78], line, 0.1)
    tail.forEach((o, i) => (o.name = `tail${i}`))
    const jelly = new Swing(0.07, 0.07)
    f.moves.push((b) => {
      const { t, bump = 0 } = b
      // Long breaths. Her head rides on them.
      const breath = wave(t * 1.5)
      const flat = jelly.step(bump, b)
      belly.scale.set(
        1 + 0.022 * breath + flat * 0.16,
        1 + 0.05 * breath - flat * 0.3,
        1 + 0.015 * breath + flat * 0.12,
      )
      belly.position.y = 0.35 + 0.012 * breath - flat * 0.09
      f.head.position.set(0, 0.24 + 0.01 * wave(t * 1.5 - 0.6), -0.62)
      f.head.rotation.set(0.06, 0, 0)
      f.head.rotation.z = 0.05 + 0.015 * wave(t * 0.75)
      const flick = Math.max(0, wave(t * 0.7) - 0.6) * 2.4
      tail.forEach((o, i) => {
        const u = i / (tail.length - 1)
        o.rotation.y = flick * u * u * 0.7 * wave(t * 6 - u * 2)
        o.rotation.x = -flick * u * 0.14
      })
    })
    return life(root, f)
  })

export type Nap = {
  /**
   * Asleep she breathes, and her tail tip and an ear twitch. Stirring, an ear
   * turns and one eye opens. Awake she lifts her head, watches `look` and
   * swishes her tail.
   */
  mood: 'sleep' | 'stir' | 'awake'
  t: number
  dt: number
  /** A place in the world for her to watch. */
  look?: { x: number; y: number; z: number }
  /** 0 to 1: somebody lands on her. */
  squash?: number
}

const seen = new T.Vector3()
/** Poses `jojoLoaf` as something that lives. Changes of mood take a moment. */
export function nap(o: T.Object3D, n: Nap) {
  const l = o.userData.life as Life | undefined
  if (!l) return
  const m = (o.userData.nap ??= { up: 0, eye: 0, yaw: 0, tip: 0 }) as {
    up: number
    eye: number
    yaw: number
    tip: number
  }
  const ease = 1 - Math.exp(-n.dt * 5)
  const awake = +(n.mood === 'awake')
  m.up += (awake - m.up) * ease
  m.eye += (+(n.mood !== 'sleep') - m.eye) * (1 - Math.exp(-n.dt * 9))
  if (n.look && n.mood !== 'sleep') {
    o.updateWorldMatrix(true, false)
    o.worldToLocal(seen.set(n.look.x, n.look.y, n.look.z))
    const flat = Math.hypot(seen.x, seen.z + 0.6)
    const yaw = Math.atan2(seen.x, -(seen.z + 0.6))
    m.yaw += (Math.max(-1.25, Math.min(1.25, yaw)) - m.yaw) * ease
    const tip = Math.atan2(seen.y - 0.6, flat)
    m.tip += (Math.max(-0.3, Math.min(0.5, tip)) - m.tip) * ease
  } else {
    m.yaw -= m.yaw * ease
    m.tip -= m.tip * ease
  }
  const squash = n.squash ?? 0
  stir(o, n.t, { bump: squash, look: 0, woe: squash * 0.25 })
  const { f } = l
  // The head turns only when it is up. The eyes go all the way before that.
  f.head.position.y += m.up * 0.34 - squash * 0.05
  f.head.position.z = -0.62 + m.up * 0.08
  f.head.rotation.y = -m.yaw * m.up * 0.85
  f.head.rotation.x = 0.06 + m.tip * m.up * 0.7
  f.head.rotation.z *= 1 - m.up
  const blink = (n.t + 1) % 4.3 < 0.14 ? 0 : 1
  f.eyes?.forEach((e) => {
    const one = e.s > 0 ? m.eye : m.up
    const open = one * blink * (0.42 + 0.34 * m.up)
    e.up.rotation.x = -0.3 + 1.32 * open
    e.low.rotation.x = -0.34 - 0.68 * Math.min(1, open * 2.4)
    e.ball.rotation.y = -m.yaw * (0.55 - 0.3 * m.up)
    e.ball.rotation.x = m.tip * 0.4
  })
  o.traverse((c) => {
    const i = c.name.startsWith('tail') ? +c.name.slice(4) : -1
    if (i < 0) return
    c.rotation.y += m.up * 0.1 * i * wave(n.t * 4.2 - i * 0.5) * 0.6
  })
}

// ------------------------------------------------------------- wide awake

/** Two hind legs with their paws forward. */
const hind = (c: Clay, hide: Hide) =>
  c.both((p) => {
    jojoPaw(p.at(0.5, -0.17, -0.62, { y: -0.2 }), 0.15)
    hide(p, 0.03).sculpt(
      tabbyBody,
      blend(
        0.1,
        egg(0.52, -0.02, -0.1, 0.27, 0.26, 0.46),
        egg(0.5, -0.15, -0.44, 0.15, 0.13, 0.24),
      ),
      [0.52, -0.05, -0.18],
      0.6,
    )
  })

/** A tail that stands up behind her and sways. */
function swaying(f: Figure, at: Triple, line: Triple[], r = 0.1, hide?: Hide) {
  const tail = jojoTail(f.root, at, line, r, 0.05, hide)
  tail.forEach((o, i) => (o.name = `tail${i}`))
  const swing = new Swing(0.03, 0.08)
  f.moves.push((b) => {
    const late = swing.step(b.turn, b) - b.turn
    tail.forEach((o, i) => {
      const u = i / (tail.length - 1)
      o.rotation.z = 0.1 * wave(b.t * 1.6 - u * 2.2) * (0.5 + u) - late * 0.2
      o.rotation.x = 0.06 * wave(b.t * 1.1 - u * 2)
    })
  })
  return tail
}

/**
 * She sits up like a loaf that has risen: 1.6 wide, 1.75 tall. Her front paws
 * hang on joints that can wave: `stir` with `joy` lifts both, or turn `armR`
 * and `armL` yourself.
 */
export const jojoSit = (far: boolean) =>
  model(far, () => {
    const root = new T.Group()
    const f = body(root, [0, 0.3, 0.1], [0.7, -0.1])
    jojoBody(f)
    mold(f.torso, (c) => hind(c, (p, fur) => p.as(MAT.fur, 0.3, fur)))
    jojoHead(f, { sleepy: 0.34 })
    for (const [s, name] of [
      [1, 'armR'],
      [-1, 'armL'],
    ] as const) {
      const [arm] = chain(
        f.torso,
        [0.4 * s, 0.46, -0.24],
        [
          [0, 0, 0],
          [0.04 * s, -0.28, -0.14],
          [-0.1 * s, -0.5, -0.3],
        ],
        (c) =>
          c.as(MAT.fur, 0.3, 0.03).skin(
            tabbyArm,
            [
              [-0.06 * s, 0.06, 0.03, 0.1],
              [0, 0, 0, 0.17],
              [0.04 * s, -0.28, -0.14, 0.14],
              [-0.1 * s, -0.5, -0.3, 0.1],
            ],
            { steps: 12 },
          ),
      )
      arm.name = name
      const end = arm.children.find((o) => o.userData.bone)!
      limb(end, -0.14 * s, -0.24, -0.2, (c) =>
        jojoPaw(s > 0 ? c : c.at(0, 0, 0, {}, [-1, 1, 1]), 0.135),
      )
      f.moves.push(({ t, joy }) => {
        arm.rotation.x = joy * (2.1 + 0.3 * wave(t * 8 + s))
        arm.rotation.z = s * joy * 0.35
      })
    }
    swaying(
      f,
      [0.1, 0.0, 0.6],
      [
        [0, 0, 0],
        [0.12, -0.08, 0.3],
        [0.32, 0.08, 0.54],
        [0.44, 0.38, 0.6],
        [0.4, 0.7, 0.54],
        [0.28, 0.96, 0.52],
        [0.3, 1.18, 0.6],
      ],
    )
    return life(root, f)
  })

/**
 * On a surfboard, on her hind legs, arms out for balance and heart shades on.
 * The board is 2.9 long and its underside lies at nought. Lean the whole model
 * for a turn, and pass `turn` to `stir` so that her arms and belly follow.
 */
export const jojoSurf = (far: boolean) =>
  model(far, () => {
    const root = new T.Group()
    const board = limb(root, 0, 0.07, 0, (c) => {
      const p = c.as(MAT.paint, 0.95, 0, 0.2)
      p.skin(
        (u, _a, x) =>
          split(
            '#fff3d6',
            Math.abs(x) < 0.07 ? '#ff5f8f' : '#22b8c4',
            1 -
              Math.min(
                Math.abs(Math.abs(x) - 0.24) / 0.05,
                Math.abs(x) / 0.05,
                Math.abs(u - 0.2) / 0.02,
              ),
          ),
        [
          [0, 0.34, -1.5, 0, 0],
          [0, 0.2, -1.36, 0.16, 0.03],
          [0, 0.07, -1.0, 0.33, 0.045],
          [0, 0, -0.3, 0.44, 0.055],
          [0, 0, 0.5, 0.42, 0.055],
          [0, 0.02, 1.15, 0.27, 0.045],
          [0, 0.05, 1.4, 0.1, 0.03],
          [0, 0.06, 1.44, 0, 0],
        ],
        { steps: 26, square: 2.3 },
      )
      for (const x of [-0.2, 0, 0.2])
        c.as(MAT.glass, 1).skin(
          '#ff5f8f',
          [
            [x, 0, 1.0, 0.012, 0.13],
            [x, -0.12, 1.12, 0.01, 0.09],
            [x, -0.24, 1.24, 0.004, 0.02],
          ],
          { steps: 6 },
        )
    })
    board.name = 'board'
    const f = body(root, [0, 0.72, 0.08], [0.7, -0.1])
    jojoBody(f)
    mold(f.torso, (c) =>
      c.both((p) => {
        p.as(MAT.fur, 0.3, 0.03).sculpt(
          (x, y, z) => (y < -0.38 ? JOJO.milk : tabbyBody(x, y, z)),
          blend(
            0.12,
            egg(0.42, -0.12, 0.02, 0.3, 0.3, 0.36),
            pill([0.44, -0.2, 0], [0.42, -0.5, 0], 0.18, 0.13),
          ),
          [0.42, -0.24, 0],
          0.6,
        )
        jojoPaw(p.at(0.42, -0.53, -0.1), 0.155)
      }),
    )
    jojoHead(f, { sleepy: 0.3, gape: 0.6 })
    shades(f, 0.205, 0.0, -0.475, '#ff4f8b', '#4a1230', 0.165)
    const list = arms(f, {
      shoulder: [0.44, 0.5, -0.12],
      long: [0.26, 0.28],
      thick: [0.16, 0.13, 0.1],
      paint: tabbyArm,
      skin: (c) => c.as(MAT.fur, 0.3, 0.03),
      hand: (c) => jojoPaw(c, 0.135),
      cheer: [0.98, 0.52, -0.2],
      pole: [0.2, -0.8, 0.4],
    })
    list.forEach((o, i) => (o.upper.name = i ? 'armL' : 'armR'))
    const ride = f.late.slice()
    f.late.length = 0
    f.late.push((b) => {
      // Arms always out, higher on the outside of a turn.
      for (const m of ride) m({ ...b, joy: Math.max(b.joy, 0.9), woe: 0 })
      list.forEach((o, i) => {
        const s = i ? -1 : 1
        o.upper.rotateZ(b.turn * 0.35 + s * 0.08 * wave(b.t * 3 + i))
      })
      f.root.rotation.z = -b.turn * 0.12 + 0.03 * wave(b.t * 2.2)
    })
    swaying(
      f,
      [0, 0.05, 0.62],
      [
        [0, 0, 0],
        [0, 0.02, 0.26],
        [0, 0.16, 0.5],
        [0.04, 0.42, 0.62],
        [0.02, 0.7, 0.56],
        [-0.06, 0.94, 0.6],
      ],
    )
    return life(root, f)
  })

/**
 * Her face alone, 1 wide, its middle at nought. For somewhere she looks in from
 * outside. `stir` moves it.
 */
export const jojoFace = (far: boolean) =>
  model(far, () => {
    const root = new T.Group()
    const f = body(root, [0, 0, 0], [-0.25, 0])
    jojoHead(f, { sleepy: 0.2, gape: 0.6 })
    f.moves.push(({ turn, look }) => {
      f.head.rotation.y = -look
      f.head.rotation.z = -turn * 0.2
    })
    return life(root, f)
  })

// --------------------------------------------------------------- on the prowl

/** Stripes from her spine down her sides, white below. */
function tabbyStroll(x: number, y: number, z: number): Tint {
  const a = Math.abs(x)
  const white = Math.max(
    (-0.17 - y) / 0.06,
    Math.min((-0.62 - z) / 0.08, (0.1 - y) / 0.1),
  )
  const lie = z + 0.16 * wave(y * 5) + 0.05 * wave(a * 11)
  const ribs = wave(lie * 24) * 0.9 - 0.1 - rise(0.05, -0.16, y) * 0.5
  const spine = (1.3 - a / 0.06) * rise(0.1, 0.25, y) - 0.4
  return split(
    mix(JOJO.brown, JOJO.tan, rise(0.25, -0.15, y) * 0.55),
    JOJO.milk,
    white,
    Math.max(ribs, spine) - rise(-0.7, 0.1, white) * 2,
  )
}

const LEGS = [
  ['foreR', 1, -0.46, 0],
  ['foreL', -1, -0.46, Math.PI],
  ['hindR', 1, 0.52, Math.PI * 1.5],
  ['hindL', -1, 0.52, Math.PI * 0.5],
] as const

/**
 * She walks, all belly: 1 wide, 1.45 tall and 2.3 long without her tail. Pose
 * her with `prowl`.
 */
export const jojoWalk = (far: boolean, plain?: 2 | 3) =>
  model(
    far,
    () => {
      const root = new T.Group()
      const f = body(root, [0, 0.74, 0], [0.24, -0.74])
      const belly = limb(f.torso, 0, -0.1, 0.12)
      belly.name = 'belly'
      flesh(
        [f.torso, belly],
        (_x, y, z) => {
          const w =
            rise(0.05, -0.2, y) * rise(0.7, 0.2, Math.abs(z - 0.1)) * 0.9
          return [
            [0, 1 - w],
            [1, w],
          ]
        },
        (c) =>
          c
            .as(MAT.fur, 0.3, 0.034)
            .sculpt(
              tabbyStroll,
              blend(
                0.14,
                egg(0, -0.04, 0.12, 0.46, 0.4, 0.6),
                egg(0, 0.02, -0.42, 0.34, 0.34, 0.36),
                egg(0, 0.08, -0.62, 0.24, 0.26, 0.24),
                twin(egg(0.17, 0, 0.5, 0.25, 0.32, 0.32)),
              ),
              [0, 0, 0.04],
              1.3,
              { fine: 1.3, pole: [0, 1, 0], front: 1 },
            ),
      )
      jojoHead(f, { sleepy: 0.12, gape: 0.5 })
      for (const [name, s, z] of LEGS) {
        const hind = z > 0
        const r = hind ? 0.2 : 0.165
        const [top] = chain(
          f.torso,
          [0.23 * s, -0.12, z],
          [
            [0, 0, 0],
            [0.01 * s, -0.27, hind ? -0.07 : 0.03],
            [0, -0.52, hind ? 0.05 : 0],
          ],
          (c) =>
            c.as(MAT.fur, 0.3, 0.03).skin(
              tabbyArm,
              [
                [-0.05 * s, 0.14, 0, r * 0.7],
                [0, 0, 0, r],
                [0.01 * s, -0.27, hind ? -0.07 : 0.03, r * 0.74],
                [0, -0.46, hind ? 0.05 : 0, 0.1],
                [0, -0.56, hind ? 0.03 : -0.01, 0.08],
              ],
              { steps: 14 },
            ),
        )
        top.name = name
        const shin = top.children.find((o) => o.userData.bone)!
        shin.name = `${name}-shin`
        limb(shin, 0, -0.27, 0, (c) => jojoPaw(c, 0.125)).name = `${name}-paw`
      }
      swaying(
        f,
        [0, 0.14, 0.78],
        [
          [0, 0, 0],
          [0, 0.02, 0.26],
          [0.02, 0.16, 0.5],
          [0.04, 0.4, 0.64],
          [0.05, 0.68, 0.66],
          [0.04, 0.93, 0.58],
          [0.02, 1.1, 0.44],
        ],
        0.1,
      )
      return life(root, f)
    },
    plain,
  )

export type Prowl = {
  t: number
  /** Metres walked, in her own size, and how hard she steps, 0 to 1. */
  way: number
  pace: number
  /** -1 looks over her left shoulder, 1 over her right. */
  look?: number
  /** 0 to 1: a paw goes up to that side and pats. */
  pat?: number
}
/** Poses `jojoWalk`. One round of her legs is 1.25 long. */
export function prowl(o: T.Object3D, p: Prowl) {
  const { t, way, pace, look = 0, pat = 0 } = p
  stir(o, t, { squint: 0, look: look * 0.4, joy: 0.12 * Math.abs(look) })
  const l = o.userData.life as Life
  const turn = (way / 1.25) * Math.PI * 2
  for (const [name, s, z, late] of LEGS) {
    const a = turn + late
    const hind = z > 0
    const top = o.getObjectByName(name)!
    const shin = o.getObjectByName(`${name}-shin`)!
    const paw = o.getObjectByName(`${name}-paw`)!
    const lift = Math.max(0, Math.cos(a)) * pace
    top.rotation.x = Math.sin(a) * 0.5 * pace + lift * 0.1
    shin.rotation.x = -lift * (hind ? 0.75 : 0.95)
    paw.rotation.x = lift * 0.5 - Math.sin(a) * 0.3 * pace
    top.rotation.z = 0
    if (!hind && look * s > 0 && pat > 0) {
      // It reaches out sideways, as high as her chin, and pats.
      top.rotation.x += 0.7 * pat
      top.rotation.z = s * (1.45 + 0.16 * wave(t * 5)) * pat
      shin.rotation.x -= 0.3 * pat
      paw.rotation.x = 0.8 * pat
    }
  }
  const { torso, head } = l.f
  torso.position.y = 0.025 * Math.cos(turn * 2) * pace
  torso.rotation.z = 0.05 * wave(turn) * pace - 0.08 * pat * look
  torso.rotation.y = -0.16 * look
  const belly = o.getObjectByName('belly')!
  belly.position.x = 0.05 * wave(turn - 0.9) * pace
  belly.rotation.z = 0.09 * wave(turn - 0.9) * pace
  head.rotation.set(
    0.06 * Math.cos(turn * 2 - 0.5) * pace + 0.1 * Math.abs(look),
    -look * 1.25,
    0.12 * wave(t * 0.7) * Math.abs(look),
  )
  head.position.set(0.12 * look, 0.24, -0.74 - 0.08 * Math.abs(look))
}

// ----------------------------------------------------------- the parade balloon

/**
 * A parade balloon of her, 3 long, flying on her belly with her paws ahead. It
 * is shiny, with seams, and light glows through it. Its lowest point is at
 * nought. Ropes may be tied at `JOJO_ROPES`.
 */
export const JOJO_ROPES: readonly Triple[] = [
  [0.3, 0.27, -0.45],
  [-0.3, 0.27, -0.45],
  [0.4, 0.22, 0.6],
  [-0.4, 0.22, 0.6],
]
export const jojoBalloon = (far: boolean) =>
  model(far, () => {
    const latex: Hide = (c) => c.as(MAT.latex, 0.85)
    const root = new T.Group()
    const f = body(root, [0, 0.62, 0.1], [0.12, -0.74])
    const paint = (x: number, y: number, z: number): Tint => {
      const t = tabbyLoaf(x, y + 0.42, z) as Dye
      return { ...t, a: '#a9713f', m: Math.max(t.m, (-0.12 - y) / 0.06) }
    }
    mold(f.torso, (c) => {
      const p = latex(c, 0)
      p.sculpt(
        paint,
        blend(
          0.12,
          egg(0, 0, 0.05, 0.62, 0.52, 0.82),
          egg(0, 0.02, -0.56, 0.46, 0.42, 0.4),
          twin(egg(0.36, -0.08, 0.5, 0.3, 0.32, 0.4)),
        ),
        [0, 0, 0],
        1.3,
        { fine: 1.2, pole: [0, 1, 0], front: 1 },
      )
      c.both((q) => {
        const leg = latex(q, 0)
        for (const [z, to, r] of [
          [-0.66, -1.36, 0.17],
          [0.66, 1.3, 0.2],
        ]) {
          leg.skin(
            (u) => split('#a9713f', JOJO.milk, (u - 0.62) * 8, wave(u * 24)),
            [
              [0.34, -0.12, z * 0.7, r * 0.9],
              [0.4, -0.2, z, r * 1.1],
              [0.44, -0.24, (z + to) / 2, r],
              [0.46, -0.2, to, r * 1.05],
              [0.46, -0.18, to + Math.sign(to) * r * 0.8, r * 0.6],
              [0.46, -0.17, to + Math.sign(to) * r, 0],
            ],
            { steps: 18 },
          )
          for (const k of [-1, 0, 1])
            q.as(MAT.latex, 0.8).ball(
              JOJO.milk,
              0.46 + k * r * 0.6,
              -0.2,
              to + Math.sign(to) * r * 0.75,
              r * 0.36,
              r * 0.4,
              r * 0.36,
            )
        }
      })
      // Tabs that the handlers tie their ropes to.
      for (const [x, y, z] of JOJO_ROPES)
        c.as(MAT.cloth, 0.2, 0, 1).hoop(
          '#fff3d6',
          x,
          y - 0.62,
          z - 0.1,
          0.05,
          0.016,
          {
            x: Math.PI / 2,
          },
        )
    })
    jojoHead(f, { sleepy: 0.18, hide: latex })
    f.head.scale.setScalar(1.12)
    swaying(
      f,
      [0, 0.16, 0.72],
      [
        [0, 0, 0],
        [0, 0.14, 0.22],
        [0, 0.38, 0.34],
        [0.03, 0.66, 0.36],
        [0.08, 0.92, 0.46],
      ],
      0.13,
      latex,
    )
    f.moves.push(({ t }) => {
      f.head.rotation.z = 0.05 * wave(t * 0.8)
      f.head.rotation.y = 0.12 * wave(t * 0.5)
    })
    return life(root, f)
  })

// ------------------------------------------------- a mouth to drive through

/**
 * Half the size of the way through her head: at the lips, in the throat and
 * where it comes out behind. It runs along z at height 0, from `front` to
 * `back`. Her head is about 1.3 wide and 1.5 tall around it.
 */
export const JOJO_MOUTH = {
  lips: { w: 0.44, h: 0.36 },
  throat: { w: 0.36, h: 0.31 },
  back: { w: 0.4, h: 0.34 },
  front: -0.52,
  behind: 0.5,
}

/**
 * Her head with its mouth wide open, for a road to run through: see
 * `JOJO_MOUTH`. The middle of the way through is at nought, so lower the road
 * onto her tongue, which lies at -0.3. Joints: `jaw`, which `gape` moves (0 is
 * wide open here and 1 bites), `tongue` and both ears.
 */
export const jojoMouth = (far: boolean) =>
  model(far, () => {
    const root = new T.Group()
    const f = body(root, [0, 0, 0], [0, 0])
    f.head.position.set(0, 0, 0)
    const hinge = limb(f.head, 0, 0.02, 0.24)
    hinge.name = 'jaw'
    const { lips, throat, back } = JOJO_MOUTH
    const shape = blend(
      0.14,
      egg(0, 0.32, 0.06, 0.57, 0.46, 0.5),
      twin(egg(0.36, 0.02, -0.06, 0.33, 0.42, 0.44)),
      egg(0, -0.34, -0.08, 0.44, 0.2, 0.46),
      twin(egg(0.15, 0.4, -0.42, 0.19, 0.13, 0.17)),
    )
    const coat = (x: number, y: number, z: number): Tint => {
      const t = tabbyHead(x / 1.2, (y - 0.24) / 1.2 + 0.02, z / 1.2) as Dye
      const front = rise(0.05, -0.16, z)
      const m = Math.max(
        t.m,
        (1 - Math.hypot(x / 0.6, (y + 0.05) / 0.5)) * 5 - (1 - front) * 4,
        (-0.32 - y) / 0.08,
      )
      return { ...t, m, mark: (t.mark ?? -1) - rise(-0.8, 0.2, m) * 2 }
    }
    const hold: Hold = (_x, y, z) => {
      const w = rise(0.12, -0.16, y) * rise(0.3, 0, z)
      return [
        [0, 1 - w],
        [1, w],
      ]
    }
    flesh([f.head, hinge], hold, (c) => {
      let first: Triple[] = []
      let last: Triple[] = []
      c.as(MAT.fur, 0.3, 0.026).sculpt(coat, shape, [0, 0, 0], 1.1, {
        fine: 1.5,
        open: [
          rimOn(shape, lips.w, lips.h),
          rimOn(shape, back.w, back.h, true),
        ],
        rims: (a, b) => {
          first = a
          last = b
        },
      })
      if (!first.length) return
      // Back from the lips: gums, cheeks, then the dark of her throat.
      const ring = (z: number, w: number, h: number) =>
        first.map(([x, y]): Triple => {
          const a = Math.atan2(y / lips.h, x / lips.w)
          return [Math.cos(a) * w, Math.sin(a) * h, z]
        })
      const inside = (x: number, y: number, z: number) => {
        const deep = rise(-0.42, 0.1, z) * rise(0.5, 0.2, z)
        const ridge = y > 0.1 ? 0.12 * wave(z * 60 + Math.abs(x) * 5) : 0
        return mix('#e58a92', '#7a2436', deep + ridge)
      }
      c.as(MAT.skin, 0.6, 0, 0.5).loft(inside, [
        first,
        first.map(([x, y, z]): Triple => [x * 0.965, y * 0.965, z + 0.02]),
        ring(-0.34, lips.w * 0.94, lips.h * 0.94),
        ring(-0.22, throat.w * 1.08, throat.h * 1.05),
        ring(-0.08, throat.w, throat.h),
        ring(0.1, throat.w, throat.h),
        ring(0.28, throat.w * 1.04, throat.h * 1.03),
        ...(last.length === first.length ? [last] : []),
      ])
      // Dark lips.
      c.as(MAT.skin, 0.7).skin(
        '#5b2c2a',
        first.map(([x, y, z]) => [x * 0.995, y * 0.995, z - 0.004, 0.021]),
        { steps: 90, across: [0, 0, 1] },
      )
      c.as(MAT.rubber, 0.3).skin(
        '#3a2019',
        last.map(([x, y, z]) => [x, y, z, 0.016]),
        { steps: 60, across: [0, 0, 1] },
      )
      // Teeth, all rather blunt.
      const enamel = c.as(MAT.skin, 0.95)
      c.as(MAT.skin, 0.95).both((q) => {
        q.skin(
          ['#fff6e2', '#ffffff'],
          [
            [0.23, 0.33, -0.44, 0.045],
            [0.235, 0.22, -0.46, 0.042],
            [0.23, 0.11, -0.45, 0.02],
            [0.228, 0.08, -0.445, 0.004],
          ],
          { steps: 10 },
        )
        q.skin(
          ['#fff6e2', '#ffffff'],
          [
            [0.2, -0.36, -0.42, 0.04],
            [0.2, -0.27, -0.44, 0.035],
            [0.195, -0.19, -0.44, 0.014],
            [0.195, -0.175, -0.44, 0.003],
          ],
          { steps: 9 },
        )
      })
      for (let i = -2; i <= 2; i++) {
        enamel.soft('#fffdf4', i * 0.066, 0.31, -0.47, 0.056, 0.07, 0.04, 0.018)
        enamel.soft(
          '#fffdf4',
          i * 0.06,
          -0.31,
          -0.45,
          0.05,
          0.055,
          0.036,
          0.016,
        )
      }
    })
    const tongue = limb(hinge, 0, -0.33, -0.22, (c) =>
      c.as(MAT.skin, 0.6, 0, 1).skin(
        (_u, a) =>
          mix('#ef7f8d', '#d85f73', rise(0.96, 1, Math.abs(Math.sin(a)))),
        [
          [0, 0.0, 0.38, 0.24, 0.05],
          [0, 0.02, 0.1, 0.28, 0.055],
          [0, 0.03, -0.12, 0.27, 0.05],
          [0, 0.05, -0.28, 0.23, 0.045],
          [0, 0.04, -0.4, 0.15, 0.04],
          [0, 0.02, -0.45, 0.07, 0.03],
          [0, 0.01, -0.46, 0, 0],
        ],
        { steps: 24, cup: 0.25, sides: 22 },
      ),
    )
    tongue.name = 'tongue'
    mold(f.head, (c) => {
      c.as(MAT.skin, 0.65, 0, 0.7).sculpt(
        JOJO.pink,
        blend(
          0.05,
          twin(egg(0.045, 0.52, -0.585, 0.055, 0.034, 0.045)),
          egg(0, 0.485, -0.58, 0.034, 0.04, 0.04),
        ),
        [0, 0.505, -0.575],
        0.14,
      )
      c.both((q) =>
        tuft(q, [JOJO.tan, JOJO.milk], [0.6, 0.0, 0.0], [1, -0.4, 0.3], {
          n: 6,
          long: 0.28,
          wide: 0.085,
          fan: 1.2,
          turn: [0.2, 0.2, 1],
          fur: 0.02,
        }),
      )
    })
    orbs(f, {
      at: [0.26, 0.57, -0.29],
      r: 0.155,
      size: [1.05, 0.95, 0.86],
      iris: JOJO.iris,
      white: '#f4efe0',
      big: 0.76,
      slit: 0.4,
      out: 0.42,
      tilt: 0.16,
      lid: '#8f6e50',
      rim: '#20140f',
      rest: 0.12,
    })
    feelers(f, [0.27, 0.4, -0.5], 0.62)
    for (const s of [1, -1])
      ear(f, s, {
        at: [0.36, 0.68, 0.06],
        tall: 0.37,
        wide: 0.2,
        lean: [0.5, 0, 0.3],
        back: (_x, u) => mix(JOJO.brown, JOJO.coal, rise(0.5, 0.95, u)),
        inner: JOJO.ear,
        hair: '#f3e3cc',
        thick: 0.055,
        loose: 0.35,
        round: 0.16,
        fur: 0.018,
      })
    f.moves.push(({ t, gape = 0 }) => {
      // She breathes, and her jaw closes on whatever is in it.
      hinge.rotation.x = gape * 0.62 + 0.015 * wave(t * 1.4)
      tongue.rotation.x = -gape * 0.3 + 0.02 * wave(t * 1.4 - 0.8)
    })
    return life(root, f)
  })

// ---------------------------------------------------------- a paw that swats

/**
 * One front leg, 2.1 long, that comes out of the ground (or a box) at nought.
 * `swat(o, u)` brings it down toward -z: 0 waits upright and 1 lies flat, with
 * the paw 1.9 in front and as high as its own thickness. Joints `arm0`...`arm2`
 * and `paw`.
 */
export const jojoArm = (far: boolean) =>
  model(far, () => {
    const root = new T.Group()
    const f = body(root, [0, 0, 0], [0, 0])
    const line: Triple[] = [
      [0, 0, 0],
      [0, 0.6, 0],
      [0, 1.15, -0.04],
      [0, 1.62, -0.12],
    ]
    const arm = chain(
      f.root,
      [0, 0, 0],
      line,
      (c) =>
        c.as(MAT.fur, 0.3, 0.034).skin(
          (u) =>
            split(
              mix(JOJO.brown, JOJO.tan, 0.3),
              JOJO.milk,
              (u - 0.7) * 6,
              wave(u * 34) - 0.1 - rise(0.55, 0.7, u) * 2,
            ),
          [
            [0, -0.35, 0.02, 0.3],
            [0, 0, 0, 0.29],
            [0, 0.6, 0, 0.23],
            [0, 1.15, -0.04, 0.185],
            [0, 1.62, -0.12, 0.17],
          ],
          { steps: 30 },
        ),
      0.5,
    )
    arm.forEach((o, i) => (o.name = `arm${i}`))
    const hand = limb(arm.at(-1)!, 0, 0.5, -0.1, (c) =>
      jojoPaw(c.at(0, 0.06, -0.04, { x: 0.5 }), 0.27, 0.03),
    )
    hand.name = 'paw'
    root.userData.swat = { arm, hand }
    return life(root, f)
  })

export function swat(o: T.Object3D, u: number, side = 0) {
  const s = o.userData.swat as
    { arm: T.Object3D[]; hand: T.Object3D } | undefined
  if (!s) return
  // It leans back first, then slaps down all at once.
  const back = Math.sin(Math.min(1, u * 2.2) * Math.PI) * 0.22
  const down = rise(0.25, 0.85, u)
  s.arm[0].rotation.set(back - down * 0.75, 0, side)
  s.arm[1].rotation.x = back * 1.4 - down * 0.52
  s.arm[2].rotation.x = -0.5 + back * 2 + down * 0.24
  s.hand.rotation.x = -0.5 + down * 0.95
}

/**
 * The same leg lying down, for a hole in a wall: it comes out of nought along
 * -z and rests on the floor at nought. It is 2.6 long and 0.62 wide, and `grab`
 * slides it out. A sleeve of fur behind nought keeps the hole filled.
 */
export const jojoReach = (far: boolean) =>
  model(far, () => {
    const root = new T.Group()
    const f = body(root, [0, 0, 0], [0, 0])
    const line: Triple[] = [
      [0, 0, 0],
      [0, 0, -0.75],
      [0, -0.02, -1.45],
      [0, -0.04, -2.05],
    ]
    const arm = chain(
      f.root,
      [0, 0.27, 0],
      line,
      (c) =>
        c.as(MAT.fur, 0.3, 0.034).skin(
          (u) =>
            split(
              mix(JOJO.brown, JOJO.tan, 0.3),
              JOJO.milk,
              (u - 0.8) * 8,
              wave(u * 52) - 0.1 - rise(0.68, 0.8, u) * 2,
            ),
          [
            [0, 0.02, 2.4, 0.3],
            [0, 0.02, 1, 0.3],
            [0, 0, 0, 0.29],
            [0, 0, -0.75, 0.24],
            [0, -0.02, -1.45, 0.2],
            [0, -0.04, -2.05, 0.19],
          ],
          { steps: 40 },
        ),
      0.5,
    )
    arm.forEach((o, i) => (o.name = `arm${i}`))
    const hand = limb(arm.at(-1)!, 0, -0.02, -0.72, (c) =>
      jojoPaw(c, 0.31, 0.03),
    )
    hand.name = 'paw'
    root.userData.grab = { arm, hand }
    life(root, f)
    grab(root, 0, 0)
    return root
  })

/**
 * Slides `jojoReach` out: at 0 it is all behind the wall and at 1 it lies there
 * at full length. `warn` from 0 to 1 makes it feel about before it strikes.
 */
export function grab(o: T.Object3D, u: number, t: number, warn = 0) {
  const s = o.userData.grab as
    { arm: T.Object3D[]; hand: T.Object3D } | undefined
  if (!s) return
  const [a, b, c] = s.arm
  a.position.z = 2.75 * (1 - u)
  // It rises on the way and slaps down at the end.
  const arch = Math.sin(Math.min(1, u) * Math.PI)
  const feel = warn * (1 - 0.6 * arch)
  a.rotation.set(
    arch * 0.16 + feel * 0.03 * wave(t * 9),
    feel * 0.05 * wave(t * 7),
    0,
  )
  b.rotation.set(arch * 0.1, feel * 0.12 * wave(t * 7 - 0.7), 0)
  c.rotation.set(-arch * 0.3, feel * 0.2 * wave(t * 7 - 1.4), 0)
  s.hand.rotation.set(
    arch * 0.5 + feel * 0.25 * Math.max(0, wave(t * 14)),
    feel * 0.3 * wave(t * 7 - 2),
    0,
  )
}

// -------------------------------------------------------- standing still

/**
 * Pours one of these models, as it stands, into the scenery. Its fur is then
 * plain paint, so this suits what is far away or very many.
 */
export function pourJojo(bag: Bag, o: T.Object3D, place = new T.Matrix4()) {
  o.updateMatrixWorld(true)
  const m = new T.Matrix4()
  const v = new T.Vector3()
  const c = new T.Color()
  o.traverse((node) => {
    if (!(node instanceof T.Mesh)) return
    const g = node.geometry as T.BufferGeometry
    const surf = g.getAttribute('surf')
    if (!surf) return
    m.multiplyMatrices(place, node.matrixWorld)
    const at = g.getAttribute('position')
    const a = g.getAttribute('color')
    const b = g.getAttribute('alt')
    const base = bag.pos.length / 3
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i).applyMatrix4(m)
      const u = rise(0.45, 0.55, a.getW(i))
      c.setRGB(
        a.getX(i) + (b.getX(i) - a.getX(i)) * u,
        a.getY(i) + (b.getY(i) - a.getY(i)) * u,
        a.getZ(i) + (b.getZ(i) - a.getZ(i)) * u,
      )
      const kind = surf.getX(i)
      if (kind === MAT.fur || kind === MAT.latex)
        c.multiplyScalar(1 - 0.84 * rise(0.45, 0.55, surf.getW(i)))
      if (kind === MAT.eye) c.set('#1a1210')
      bag.vert(v.x, v.y, v.z, c)
    }
    const idx = g.index!
    const flip = m.determinant() < 0
    for (let i = 0; i < idx.count; i += 3) {
      const [p, q, r] = [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)]
      bag.idx.push(base + p, base + (flip ? r : q), base + (flip ? q : r))
    }
  })
}
