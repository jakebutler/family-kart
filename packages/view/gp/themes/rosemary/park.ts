// The sports park: a soccer field, a baseball diamond, and everybody that the
// family knows in the stands.
import { ROSEMARY } from '../../../../gp/courses/rosemary'
import { sampleAt } from '../../course'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, lathe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { arc, face, INFIELD, patch, PITCH, prop, ribbon } from './draw'
import { CHALK, CREAM, GOLD, INK, NAVY, PARTY, RED, ROYAL } from './palette'
import { supporter } from './people'
import { board } from './pictures'
import { ADVERTS, tag } from './tags'

const R = ROSEMARY

// ---- Stands -----------------------------------------------------------

const SEAT = 1.9
const STEP = { deep: 1.9, high: 1.15 }

/** Rows of benches that rise away from +z, and the people on them. */
function bleacher(
  b: Bag,
  far: boolean,
  wide: number,
  rows: number,
  seed: number,
  roofed = true,
  full = 0.86,
) {
  const n = Math.floor(wide / SEAT)
  b.kind = KIND.metal
  for (let r = 0; r < rows; r++) {
    const y = r * STEP.high
    const z = -r * STEP.deep
    b.box('#aeb9c4', 0, y - 0.6, z - 0.3, wide, 1.5, STEP.deep)
    b.box(r % 2 ? GOLD : ROYAL, 0, y + 0.75, z - 0.55, wide, 0.18, 0.8)
  }
  b.kind = KIND.plain
  const top = rows * STEP.high
  const back = -rows * STEP.deep
  b.box(ROYAL, 0, top - 1, back - 0.2, wide + 0.6, top + 5, 0.4)
  // Its back is seen too: stripes in the colours of the team.
  for (let i = 0; i < 3; i++)
    b.box(
      [GOLD, CREAM, GOLD][i],
      0,
      top * 0.35 + i * 1.5,
      back - 0.44,
      wide + 0.6,
      0.7,
      0.1,
    )
  if (!far)
    for (let i = 0; i < 4; i++)
      b.box(
        CREAM,
        (i - 1.5) * (wide / 4),
        top + 0.6,
        back - 0.46,
        wide / 7,
        1.6,
        0.12,
      )
  b.box(GOLD, 0, 0.6, 1, wide + 0.6, 1.5, 0.24)
  b.box(ROYAL, 0, 0.6, 1.14, wide, 0.4, 0.1)
  for (const s of [-1, 1])
    b.box(
      ROYAL,
      (s * (wide + 0.4)) / 2,
      top / 2 - 0.6,
      back / 2,
      0.3,
      top + 0.8,
      -back + 1.8,
    )
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < n; i++) {
      const k = seed + r * 37 + i * 3.7
      if (hash(k) > full || (far && (i + r) % 2)) continue
      b.cheer = 0.25 + hash(k * 3) * 0.5
      supporter(
        b,
        far,
        (i - (n - 1) / 2) * SEAT + (hash(k * 5) - 0.5) * 0.4,
        r * STEP.high + 0.35,
        -r * STEP.deep,
        k,
        far ? 1.7 : 1.45,
      )
      b.cheer = 0
    }
  b.phase = 0
  if (!roofed) return
  // A striped awning on six posts.
  const high = top + 5.4
  const strips = far ? 2 : Math.round(wide / 3)
  for (let i = 0; i < strips; i++)
    b.box(
      i % 2 ? CREAM : GOLD,
      -wide / 2 + (wide * (i + 0.5)) / strips,
      high - 0.4,
      back / 2 + 0.4,
      wide / strips,
      0.24,
      -back + 3.4,
      { x: 0.09 },
    )
  for (const x of [-wide / 2, 0, wide / 2])
    for (const z of [1.2, back])
      b.tube(
        CHALK,
        x,
        0,
        z,
        0.2,
        x,
        high - (z > 0 ? 0.2 : 1),
        z,
        0.16,
        far ? 4 : 6,
      )
}

/** A bleacher beside the road that looks at it. */
function seats(
  stage: Stage,
  s: number,
  lat: number,
  wide: number,
  rows: number,
  { roofed = true, full = 0.86, y = undefined as number | undefined } = {},
) {
  const at = stage.site(s, lat, y)
  stage.stand(at, (b, far) => bleacher(b, far, wide, rows, s, roofed, full))
}

/** A tower of floodlights. It lights a patch of the park at night. */
function floodlight(
  stage: Stage,
  s: number,
  x: number,
  z: number,
  aim: readonly [number, number],
  high = 25,
) {
  const y = stage.land.height(x, z)
  const yaw = Math.atan2(-(aim[0] - x), aim[1] - z)
  prop(stage, s, x, y, z, yaw, (b, far) => {
    b.kind = KIND.metal
    b.tube('#d5dce2', 0, -1, 0, 0.6, 0, high, 0, 0.36, far ? 5 : 8)
    b.box('#98a4b0', 0, high, 0.3, 9.4, 5, 0.5, { x: 0.2 })
    b.kind = KIND.plain
    b.glow = 1
    const [cols, rows] = far ? [2, 1] : [5, 3]
    for (let i = 0; i < cols; i++)
      for (let k = 0; k < rows; k++) {
        const u = ((i + 0.5) / cols - 0.5) * 9
        const v = ((k + 0.5) / rows - 0.5) * 4.6
        b.box('#ffdf9a', u, high + v, 0.72 - v * 0.2, 8 / cols, 4 / rows, 0.3, {
          x: 0.2,
        })
      }
    b.glow = 0
  })
}

// ---- Soccer -----------------------------------------------------------

/** Along the pitch: the world's x of a station, and its middle line. */
const pitchX = (s: number) => 161.1 + (s - 266)
const PITCH_Z = -139.5

function lines(stage: Stage) {
  const line = (s0: number, s1: number, a: number, b: number) =>
    patch(stage, s0, s1, a, b, CHALK, { step: 8 })
  const w = 0.34
  line(306 - w, 306 + w, -13.8, 13.8)
  const box = (from: number, to: number, half: number, front: number) => {
    line(from, to, -half - w, -half + w)
    line(from, to, half - w, half + w)
    line(front - w, front + w, -half - w, half + w)
  }
  box(253, 275, 11, 275)
  box(253, 261, 6, 261)
  box(334, 362, 11, 334)
  box(348, 362, 6.4, 348)
  line(361.6, 362.4, -13.8, 13.8)
  line(252.6, 253.4, -13.8, 13.8)
  const y = PITCH + 0.03
  const draw = (s: number, path: ReturnType<typeof arc>) => {
    const [near, far] = stage.plot.at(s)
    for (const b of [near, far]) ribbon(b, CHALK, path, 0.55)
  }
  const x = pitchX(306)
  // Drawn counter-clockwise, so that it faces up.
  draw(306, arc(x, y, PITCH_Z, 8.4, 0, -360, 28))
  draw(330, arc(pitchX(341), y, PITCH_Z, 9.4, 230, 130, 10))
  draw(278, arc(pitchX(268), y, PITCH_Z, 9.4, 50, -50, 10))
  for (const s of [306, 341, 268])
    patch(stage, s - 0.6, s + 0.6, -0.6, 0.6, CHALK, { step: 2 })
}

/** A goal that you drive through. The net has given up. */
function goal(stage: Stage) {
  const p = stage.onRoad(R.goal)
  prop(stage, R.goal, p.x, p.y, p.z, p.yaw, (b, far) => {
    // Local: x to the right, +z back toward the drivers.
    const [w, h, d] = [13.6, 9, 9]
    b.kind = KIND.gloss
    const n = far ? 5 : 9
    for (const s of [-1, 1]) {
      b.tube('#ffffff', s * w, -0.3, 0, 0.42, s * w, h, 0, 0.42, n)
      b.tube('#ffffff', s * w, h, 0, 0.24, s * w, 0, -d, 0.2, n)
      b.tube('#ffffff', s * w, 0.1, 0, 0.2, s * w, 0.1, -d, 0.2, n)
    }
    b.tube('#ffffff', -w - 0.3, h, 0, 0.42, w + 0.3, h, 0, 0.42, n)
    b.kind = KIND.plain
    if (far) return
    // Sides, a sloping roof, and two rags where the back was.
    const net = (a: [number, number, number], c: [number, number, number]) =>
      b.tube('#eef4f8', ...a, 0.05, ...c, 0.05, 3, false)
    b.sway = 0.04
    for (const s of [-1, 1]) {
      for (let k = 1; k < 7; k++) {
        const z = (-d * k) / 7
        net([s * w, 0, z], [s * w, h * (1 - k / 7), z])
        net([s * w, (h * k) / 7, 0], [s * w, (h * k) / 7, -d * (1 - k / 7)])
      }
      for (let i = 0; i < 5; i++) {
        const x = s * (w - i * 1.3)
        const low = i < 3 ? 1.4 + i * 1.6 : 5.2
        const z = (y: number) => -d * (1 - y / h)
        net([x, h, 0], [x, low, z(low)])
        if (i < 4)
          for (let k = 0; k < 5; k++) {
            const y = h - 0.9 - k * 1.5
            if (y > low) net([x, y, z(y)], [x - s * 1.3, y, z(y)])
          }
      }
    }
    b.sway = 0
  })
  prop(stage, R.goal, p.x, p.y, p.z, p.yaw, (b) => {
    for (const x of [-6, 6]) b.box(NAVY, x, 9.8, 0, 0.4, 1.6, 0.4)
    b.box(NAVY, 0, 12, -0.2, 17.4, 4.2, 0.5)
    b.glow = 1
    for (const x of [-9.6, 9.6]) ball(b, RED, x, 11, 0, 0.8, 1, 9, 5)
    b.glow = 0
    for (const x of [-9.6, 9.6]) b.box(NAVY, x, 9.8, 0, 1.4, 0.8, 1.4)
  })
  stage.signs.add(
    'GOOOOAL!',
    { back: '#1d2b57', edge: '#ffc531', ink: '#ffc531', lit: true },
    p.x,
    p.y + 12,
    p.z,
    p.yaw,
    16.6,
    3.7,
    false,
  )
}

/** A flag that flaps, on a pole. */
function flag(b: Bag, far: boolean, high: number, c: string, d: string) {
  b.tube(CHALK, 0, -0.5, 0, 0.14, 0, high, 0, 0.09, far ? 3 : 6)
  ball(b, GOLD, 0, high + 0.1, 0, 0.22, undefined, 5, 3)
  const n = far ? 1 : 4
  for (let i = 0; i < n; i++) {
    const at = (u: number, v: number) => {
      b.sway = 0.02 + u * 0.12
      return b.vert(
        0.1 + u * 3.6,
        high - 0.2 - v * 2.1,
        0,
        ink(v < 0.5 ? c : d),
      )
    }
    const [u0, u1] = [i / n, (i + 1) / n]
    for (const [v0, v1] of [
      [0, 0.49],
      [0.51, 1],
    ]) {
      const v = [at(u0, v0), at(u1, v0), at(u0, v1), at(u1, v1)]
      b.idx.push(v[0], v[2], v[3], v[0], v[3], v[1])
      b.idx.push(v[0], v[3], v[2], v[0], v[1], v[3])
    }
  }
  b.sway = 0
}

function* soccer(stage: Stage): Generator<string, void> {
  lines(stage)
  goal(stage)
  yield 'goal'
  seats(stage, 272, -21, 30, 7)
  yield 'seats'
  seats(stage, 306, -21, 30, 7)
  yield 'seats'
  seats(stage, 278, 21, 26, 4, { roofed: false, full: 0.7 })
  yield 'seats'
  seats(stage, 310, 21, 26, 4, { roofed: false, full: 0.7 })
  yield 'seats'
  for (const s of [254, 290, 326])
    for (const lat of [-17, 17])
      stage.stand(
        stage.site(s, lat),
        (b, far) => flag(b, far, 9, s % 4 ? GOLD : ROYAL, s % 4 ? ROYAL : GOLD),
        1.2,
      )
  // A ball for those who did not see the sign.
  stage.stand(stage.site(249, -21), (b, far) => {
    b.box(ROYAL, 0, 0.8, 0, 4.4, 2.6, 4.4)
    b.box(GOLD, 0, 2.2, 0, 5, 0.4, 5)
    soccerBall(b, far, 0, 6.4, 0, 4.2)
  })
  stage.notice(252, 17.4, 'NO DRIBBLING IN THE BALL PIT', 7, 1.7, 'wood', 3.4)
  stage.notice(326, 18.4, 'GOALIE HAS NOT HAD LUNCH', 7, 1.7, 'warn', 3.6)
  for (let s = 256; s < 372; s += 22) {
    const p = stage.onRoad(s)
    stage.lamps.add(p.x, p.y + 13, p.z, '#ffe6bd', 30, 1.5)
  }
}

/** Black pentagons on white, seen as spots from a kart. */
export function soccerBall(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  b.kind = KIND.gloss
  ball(b, '#ffffff', x, y, z, r, undefined, far ? 8 : 16, far ? 5 : 10)
  const phi = (1 + Math.sqrt(5)) / 2
  const k = r / Math.hypot(1, phi)
  for (const [p, q] of [
    [1, phi],
    [-1, phi],
    [1, -phi],
    [-1, -phi],
  ])
    for (const [i, j, m] of [
      [0, p, q],
      [p, q, 0],
      [q, 0, p],
    ]) {
      const from = b.pos.length
      const rim = Array.from({ length: 5 }, (_, n) => {
        const a = (n / 5) * Math.PI * 2
        return [Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34] as const
      })
      const c = ink(INK)
      // Laid out flat, then turned to face outward.
      const [ux, uy, uz] = [(i * k) / r, (j * k) / r, (m * k) / r]
      const side = Math.abs(uy) > 0.9 ? [1, 0, 0] : [0, 1, 0]
      const tx = side[1] * uz - side[2] * uy
      const ty = side[2] * ux - side[0] * uz
      const tz = side[0] * uy - side[1] * ux
      const len = Math.hypot(tx, ty, tz)
      const [ax, ay, az] = [tx / len, ty / len, tz / len]
      const [bx, by, bz] = [
        uy * az - uz * ay,
        uz * ax - ux * az,
        ux * ay - uy * ax,
      ]
      const lift = r * 1.0
      const hub = b.vert(x + ux * lift, y + uy * lift, z + uz * lift, c)
      const v = rim.map(([u, w]) => {
        const g = r * 0.955
        return b.vert(
          x + ux * g + ax * u + bx * w,
          y + uy * g + ay * u + by * w,
          z + uz * g + az * u + bz * w,
          c,
        )
      })
      v.forEach((o, n) => b.tri(hub, o, v[(n + 1) % 5]))
      void from
    }
  b.kind = KIND.plain
}

// ---- Dugout -----------------------------------------------------------

/** The passage under the first-base stand. */
function dugout(stage: Stage) {
  const [s0, s1] = R.tunnel
  const roof = 6.6
  for (let s = s0; s < s1; s += 2) {
    const p = sampleAt(stage.track, s)
    const q = sampleAt(stage.track, Math.min(s1, s + 2))
    for (const [level, b] of stage.plot.at(s).entries()) {
      const at = (o: typeof p, lat: number, h: number) =>
        [o.x - o.nx * lat, o.y + h, o.z - o.nz * lat] as const
      const w = 9.2
      const strip = Math.round(s / 2) % 2
      // The ceiling, from below.
      face(
        b,
        strip ? '#e9edf2' : '#d6dde6',
        at(p, w, roof),
        at(p, -w, roof),
        at(q, w, roof),
        at(q, -w, roof),
        0.9,
      )
      // The deck on top of it, where people stand.
      face(
        b,
        '#c3ccd6',
        at(p, -w - 1, roof + 0.7),
        at(p, w + 1, roof + 0.7),
        at(q, -w - 1, roof + 0.7),
        at(q, w + 1, roof + 0.7),
      )
      if (level === 0 && Math.round(s / 2) % 3 === 0) {
        const m = at(p, 0, roof - 0.2)
        b.glow = 0.9
        b.box('#ffd98a', m[0], m[1], m[2], 4.6, 0.24, 0.7, { y: -p.yaw })
        b.glow = 0
      }
    }
  }
  for (const [s, turn] of [
    [s0, 0],
    [s1, Math.PI],
  ]) {
    const p = stage.onRoad(s)
    prop(stage, s ? s : 0, p.x, p.y, p.z, p.yaw + turn, (b) => {
      const w = 9.9
      b.kind = KIND.stucco
      plate(
        b,
        ROYAL,
        [
          [-19, -1],
          [-w, -1],
          [-w, roof - 1.4],
          [-w + 1.6, roof],
          [w - 1.6, roof],
          [w, roof - 1.4],
          [w, -1],
          [19, -1],
          [19, roof + 2.6],
          [-19, roof + 2.6],
        ],
        -0.4,
        0.4,
      )
      b.kind = KIND.plain
      b.box(GOLD, 0, roof + 2.7, 0, 38.6, 0.5, 1.2)
      for (const x of [-w, w]) b.box(GOLD, x, 2.4, 0.2, 0.5, 6, 1)
    })
  }
  const front = stage.onRoad(s0)
  const sin = Math.sin(front.yaw)
  const cos = Math.cos(front.yaw)
  stage.signs.add(
    'HOME TEAM DUGOUT. DUCK!',
    { back: '#ffc531', edge: '#1d2b57', ink: '#1d2b57' },
    front.x - sin * 0.5,
    front.y + roof + 1.3,
    front.z + cos * 0.5,
    front.yaw,
    13,
    2,
    false,
  )
  // Benches, bats, helmets and a bucket of gum along the walls.
  for (let s = s0 + 2, i = 0; s < s1 - 1; s += 3.4, i++)
    for (const side of [-1, 1]) {
      const at = stage.onRoad(s, side * 8.9)
      stage.close(
        { ...at, yaw: at.p.yaw + (side < 0 ? -Math.PI / 2 : Math.PI / 2) },
        (b) => {
          b.box(i % 2 ? ROYAL : GOLD, 0, 3, -0.1, 2.9, 3.4, 0.4)
          b.box(NAVY, 0, 3, 0.12, 2.5, 3, 0.06)
          if (i % 2) {
            ball(b, ROYAL, 0, 3.4, 0.4, 0.62, 0.5, 9, 6)
            b.box(ROYAL, 0, 3.3, 1, 0.9, 0.1, 0.5)
            ball(b, '#ffffff', 0, 1.9, 0.3, 0.34, undefined, 8, 5)
          } else
            for (const x of [-0.6, 0.2, 0.9])
              b.tube('#e0b070', x, 1.6, 0.3, 0.1, x + 0.1, 4.3, 0.2, 0.24, 7)
        },
      )
    }
  // Heads and hands over the parapet.
  for (let s = s0 + 1, i = 0; s < s1; s += 1.7, i++)
    for (const [lat, up] of [
      [-6, 0],
      [-3.6, 0.9],
      [-1.2, 1.8],
    ]) {
      const at = stage.onRoad(s, lat)
      const [near, far] = stage.plot.at(s)
      for (const b of [near, far]) {
        b.place(at.x, at.y + roof + 0.7 + up, at.z, at.p.yaw - Math.PI / 2)
        b.cheer = 0.3 + hash(i * 3 + lat) * 0.4
        if (b === near || i % 2)
          supporter(b, b === far, 0, 0, 0, i * 7 + lat, 1.5)
        b.cheer = 0
        b.phase = 0
        b.home()
      }
    }
  for (const s of [s0 + 5, s1 - 5]) {
    const p = stage.onRoad(s)
    stage.lamps.add(p.x, p.y + 5.6, p.z, '#ffd9a0', 11, 1.6)
  }
}

// ---- Baseball ---------------------------------------------------------

function pillow(b: Bag, far: boolean) {
  b.kind = KIND.plain
  lathe(
    b,
    '#ffffff',
    0,
    0,
    0,
    [
      [2.7, 0],
      [3.2, 0.5],
      [3.2, 1.2],
      [2.6, 1.7],
      [0, 1.95],
    ],
    4,
    Math.PI / 4,
  )
  if (far) return
  b.box(ROYAL, 0, 0.8, 0, 4.7, 0.3, 4.7)
}

/** Three barrels over the road that lob balls at whoever comes. */
function machine(stage: Stage) {
  const p = stage.onRoad(R.machine)
  prop(stage, R.machine, p.x, p.y, p.z, p.yaw, (b, far) => {
    const n = far ? 6 : 12
    for (const s of [-1, 1]) {
      b.kind = KIND.metal
      for (const z of [-2.6, 2.6])
        b.tube(
          ROYAL,
          s * 12.6,
          -0.5,
          z * 1.5,
          0.5,
          s * 10.6,
          8,
          z,
          0.4,
          far ? 4 : 7,
        )
      b.box(GOLD, s * 11.8, 3.6, 0, 0.5, 0.6, 6.6)
      b.kind = KIND.gloss
      // The wheels that throw.
      b.tube(
        '#2b3550',
        s * 9.6 - 0.8,
        10.4,
        1.6,
        2.5,
        s * 9.6 + 0.8,
        10.4,
        1.6,
        2.5,
        n + 4,
      )
      b.tube(RED, s * 9.6 - 1, 10.4, 1.6, 1.3, s * 9.6 + 1, 10.4, 1.6, 1.3, n)
    }
    b.kind = KIND.gloss
    b.box(ROYAL, 0, 9.4, -0.4, 24, 3.4, 5.6)
    b.box(GOLD, 0, 11.2, -0.4, 24.6, 0.4, 6.2)
    // Its mouth points at the drivers.
    for (const x of [-5, 0, 5]) {
      b.tube(GOLD, x, 9.2, 1.6, 1.7, x, 7.2, 5.2, 1.75, n, false)
      b.tube(NAVY, x, 9.2, 1.6, 1.4, x, 7.5, 4.7, 1.5, n)
      if (!far) b.tube(RED, x, 7.55, 4.6, 1.95, x, 7.2, 5.2, 1.95, n, false)
    }
    b.kind = KIND.plain
    // A hopper full of balls.
    lathe(
      b,
      CREAM,
      0,
      11.4,
      -0.6,
      [
        [1.6, 0],
        [4.4, 3],
        [4.6, 3.4],
      ],
      n,
    )
    for (let i = 0; i < (far ? 5 : 17); i++) {
      const a = i * 2.4
      const r = Math.sqrt(i / 17) * 3.7
      baseball(
        b,
        far,
        Math.cos(a) * r,
        14.9 + (1 - r / 4) * 1.2,
        Math.sin(a) * r - 0.6,
        1,
      )
    }
    b.glow = 0.9
    for (const x of [-7.6, -2.5, 2.5, 7.6])
      ball(b, x < 0 ? '#ff4a2e' : '#4ad06a', x, 9.6, 2.5, 0.5, undefined, 8, 5)
    b.glow = 0
  })
  stage.signs.add(
    'PITCHING MACHINE. SETTING: GRANDPA',
    { back: '#1d2b57', edge: '#ffc531', ink: '#ffffff' },
    p.x - Math.sin(p.yaw) * 3.2,
    p.y + 12.9,
    p.z + Math.cos(p.yaw) * 3.2,
    p.yaw,
    15,
    2.4,
    false,
  )
}

export function baseball(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  ball(b, '#fffaf0', x, y, z, r, undefined, far ? 6 : 11, far ? 4 : 7)
  if (far) return
  // Two seams of red stitches.
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const a = (i / 6 - 0.5) * 2.3
      const u = Math.cos(a) * 0.76
      const v = Math.sin(a)
      const w =
        Math.sqrt(Math.max(0, 1 - u * u * 0.6 - v * v * 0.8)) * 0.62 + 0.3
      const len = Math.hypot(u * 0.72, v, w)
      const k = (r * 1.01) / len
      b.box(
        RED,
        x + s * u * 0.72 * k,
        y + v * k,
        z + w * k,
        r * 0.26,
        r * 0.09,
        r * 0.09,
        { z: s * a },
      )
      b.box(
        RED,
        x + s * u * 0.72 * k,
        y + v * k,
        z - w * k,
        r * 0.26,
        r * 0.09,
        r * 0.09,
        { z: s * a },
      )
    }
}

/** Where the live part of the scoreboard hangs. The cast fills it in. */
export const BOARD = { x: 300, y: INFIELD + 6, z: -291, wide: 34, high: 17 }

function scoreboard(stage: Stage) {
  const { x, y, z, wide, high } = BOARD
  prop(stage, 500, x, y, z, 0, (b, far) => {
    b.kind = KIND.metal
    for (const k of [-0.38, 0, 0.38])
      b.tube(
        '#7f8c9a',
        k * wide,
        -9,
        -1,
        0.7,
        k * wide,
        2,
        -1,
        0.7,
        far ? 4 : 8,
      )
    b.kind = KIND.plain
    b.foot = 1
    b.box(NAVY, 0, high / 2, -0.8, wide, high, 1.4)
    b.box(GOLD, 0, high + 0.3, -0.6, wide + 1.2, 0.8, 2)
    b.box(GOLD, 0, -0.2, -0.6, wide + 1.2, 0.8, 2)
    b.foot = 0.8
    // A clock on top. It is always nearly dinner time.
    const n = far ? 8 : 20
    b.tube(GOLD, 0, high + 3.4, -1.2, 3, 0, high + 3.4, 0, 3, n)
    b.tube(CHALK, 0, high + 3.4, 0, 2.6, 0, high + 3.4, 0.1, 2.6, n)
    b.box(INK, 0, high + 4.2, 0.2, 0.28, 1.7, 0.1)
    b.box(INK, -0.6, high + 3.1, 0.2, 0.28, 1.5, 0.1, { z: 1.1 })
    b.glow = 1
    const lamps = far ? 9 : 25
    for (let i = 0; i < lamps; i++)
      ball(
        b,
        i % 2 ? '#ffb84a' : '#ff5a3a',
        -wide / 2 + (wide * i) / (lamps - 1),
        high + 0.8,
        0.4,
        far ? 0.5 : 0.3,
        undefined,
        6,
        4,
      )
    b.glow = 0
  })
  stage.signs.picture(
    'scoreboard',
    4,
    board,
    x,
    y + high / 2,
    z + 0.05,
    0,
    wide - 0.6,
    high - 0.6,
    { lit: true },
  )
}

/** The wall behind the outfield, let to firms that do not exist. */
function outfield(stage: Stage) {
  const spots: [s: number, lat: number][] = [
    [503, 13.4],
    [511, 14.2],
    [519, 14.6],
    [527, 14.6],
    [535, 14.2],
    [543, 13.6],
    [612, 13.4],
    [622, 13.8],
  ]
  spots.forEach(([s, lat], i) => {
    const at = stage.site(s, lat, INFIELD - 0.4)
    stage.stand(at, (b) => {
      b.kind = KIND.wood
      b.box('#2f7a4f', 0, 2.6, -0.4, 9.6, 6, 0.5)
      b.box(GOLD, 0, 5.7, -0.4, 9.8, 0.3, 0.8)
      for (const x of [-4.4, 4.4]) b.box('#7d5233', x, 2.4, -0.9, 0.4, 6, 0.6)
      b.kind = KIND.plain
    })
    tag(stage, at, ADVERTS[i % ADVERTS.length], 3.5, -0.1, 8.8, 3.4)
  })
}

function* diamond(stage: Stage): Generator<string, void> {
  for (const [s, lat, name] of [
    [R.first, -13.4, 'FIRST BASE'],
    [R.second, -13.8, 'SECOND BASE'],
    [R.third, -13.4, 'THIRD BASE'],
  ] as const) {
    const at = stage.site(s, lat)
    stage.stand(at, pillow, 1.25)
    tag(stage, { ...at, yaw: at.p.yaw }, name, 5.2, 0, 7, 2.2)
    stage.stand({ ...at, yaw: at.p.yaw }, (b) => {
      for (const x of [-2.6, 2.6]) b.box(CHALK, x, 3, -0.3, 0.3, 4, 0.3)
      b.box(ROYAL, 0, 5.2, -0.2, 7.6, 2.4, 0.2)
    })
  }
  // The mound, and grass cut in circles round it.
  const [mx, mz] = [272, -214]
  prop(stage, 470, mx, INFIELD - 0.35, mz, 0, (b, far) => {
    b.kind = KIND.sand
    lathe(
      b,
      '#c8703f',
      0,
      0,
      0,
      [
        [7, 0],
        [4, 0.9],
        [0, 1.2],
      ],
      far ? 8 : 18,
    )
    b.kind = KIND.plain
    b.box('#ffffff', 0, 1.3, 0, 2.6, 0.2, 0.7)
  })
  machine(stage)
  scoreboard(stage)
  yield 'scoreboard'
  seats(stage, 452, 17.6, 30, 7)
  yield 'seats'
  seats(stage, 484, 17.6, 24, 7)
  yield 'seats'
  seats(stage, 560, 17.4, 30, 6)
  yield 'seats'
  seats(stage, 594, 17.4, 26, 6)
  yield 'seats'
  outfield(stage)
  yield 'outfield'
  // Foul poles and flags along the wall.
  for (const [s, lat] of [
    [432, 14],
    [610, 15],
  ])
    stage.stand(stage.site(s, lat), (b, far) =>
      b.tube(GOLD, 0, -1, 0, 0.34, 0, 24, 0, 0.3, far ? 4 : 8),
    )
  for (const s of [492, 536, 544, 552])
    stage.stand(
      stage.site(s, 17),
      (b, far) => flag(b, far, 11, PARTY[((s / 6) % 5) | 0], CHALK),
      1.2,
    )
  stage.notice(604, 14.6, 'HIT A HOME RUN. WIN A NAP.', 8.4, 2, 'banner', 7.4)
  stage.notice(
    500,
    -14,
    'CUT THE CORNER? THE UMPIRE IS A SQUIRREL',
    8,
    1.8,
    'wood',
    4,
  )
  // Two ways home.
  const p = stage.onRoad(590)
  prop(stage, 590, p.x, p.y, p.z, p.yaw, (b, far) => {
    for (const x of [-14.4, 11.6])
      b.tube(CHALK, x, -0.6, 0, 0.4, x, 12, 0, 0.34, far ? 4 : 8)
    b.box(NAVY, -1.4, 11.4, 0, 26.6, 0.6, 0.6)
    b.box(NAVY, -1.4, 7.7, -0.2, 26.4, 0.4, 0.5)
    for (const [x, c, d] of [
      [-7.6, GOLD, -1],
      [5.2, '#e8703a', 1],
    ] as const) {
      b.glow = 0.5
      plate(
        b,
        c,
        [
          [x - 1.4, 7.4],
          [x + 1.4, 7.4],
          [x + d * 0.4, 5.6],
        ],
        -0.2,
        0.2,
      )
      b.glow = 0
    }
  })
  const at = (
    text: string,
    lat: number,
    w: number,
    back: string,
    ink: string,
  ) => {
    const q = stage.onRoad(590, lat)
    stage.signs.add(
      text,
      { back, edge: '#ffffff', ink, lit: true },
      q.x,
      q.y + 9.6,
      q.z,
      q.yaw,
      w,
      3,
    )
  }
  at('HOME RUN!', -7.6, 12, '#ffc531', '#1d2b57')
  at('OR SLIDE', 5.2, 10.6, '#c8552a', '#ffffff')
  for (let s = 430; s < 600; s += 24) {
    const q = stage.onRoad(s)
    stage.lamps.add(q.x, q.y + 13, q.z, '#ffe6bd', 30, 1.45)
  }
  stage.lamps.add(mx, INFIELD + 13, mz, '#ffe6bd', 34, 1.2)
}

/** An arrow over the whole road, open at the back. */
function chevron(
  stage: Stage,
  s: number,
  lat: number,
  half: number,
  color: string,
  deck = 0,
) {
  const at = (o: number, l: number) => {
    const p = sampleAt(stage.track, s + o)
    const m = lat + l
    return [
      p.x - p.nx * m,
      (deck || p.y - p.ny * m) + 0.05,
      p.z - p.nz * m,
    ] as const
  }
  for (const b of stage.plot.at(s))
    for (const m of [-1, 1]) {
      const [a, c] = m < 0 ? [half, 0] : [0, half]
      // From the tip in the middle, back to each side.
      const f = (l: number) => (half - l) * 0.62
      face(
        b,
        color,
        at(f(a), m * a),
        at(f(c), m * c),
        at(f(a) + 2.2, m * a),
        at(f(c) + 2.2, m * c),
      )
    }
}

/** Home plate, and the machine that sends karts to the next county. */
function batter(stage: Stage) {
  for (const s of [608, 618, 628, 638]) chevron(stage, s, 4.4, 3.4, CHALK)
  for (const s of [602, 611, 620])
    chevron(stage, s, -7.6, 4, GOLD, INFIELD + 0.1)
  const p = stage.onRoad(R.bat, -7.6)
  const y = INFIELD + 0.14
  // The deck hangs on steel, so that the slide below stays open.
  for (let s = 612; s < 642; s += 6) {
    const a = stage.onRoad(s, -13.3)
    const c = stage.onRoad(s + 6, -13.3)
    const e = stage.onRoad(s, -1.9)
    const f = stage.onRoad(s + 6, -1.9)
    for (const b of stage.plot.at(s)) {
      b.kind = KIND.metal
      for (const [u, v] of [
        [a, c],
        [e, f],
      ])
        b.tube(
          ROYAL,
          u.x,
          INFIELD - 0.8,
          u.z,
          0.34,
          v.x,
          INFIELD - 0.8,
          v.z,
          0.34,
          5,
          false,
        )
      b.tube(
        ROYAL,
        a.x,
        INFIELD - 0.8,
        a.z,
        0.26,
        e.x,
        INFIELD - 0.8,
        e.z,
        0.26,
        5,
        false,
      )
      b.tube(
        ROYAL,
        a.x,
        INFIELD - 0.8,
        a.z,
        0.2,
        f.x,
        INFIELD - 0.8,
        f.z,
        0.2,
        4,
        false,
      )
      b.tube(
        GOLD,
        a.x,
        a.y - 0.3,
        a.z,
        0.4,
        a.x,
        INFIELD - 0.8,
        a.z,
        0.4,
        6,
        false,
      )
      b.kind = KIND.plain
    }
  }
  prop(stage, R.bat, p.x, y, p.z, p.yaw, (b) => {
    const c = ink(CHALK)
    const v = [
      [-2.6, 1.6],
      [2.6, 1.6],
      [2.6, -1],
      [0, -3.2],
      [-2.6, -1],
    ].map(([x, z]) => b.vert(x, 0.03, z, c))
    b.tri(v[0], v[1], v[2])
    b.tri(v[0], v[2], v[3])
    b.tri(v[0], v[3], v[4])
  })
  for (const [a, c] of [
    [-13, -11.6],
    [-3.6, -2.2],
  ])
    for (const b of stage.plot.at(626)) {
      const at = (s: number, l: number) => {
        const o = stage.onRoad(s, l)
        return [o.x, y, o.z] as const
      }
      face(b, CHALK, at(622, a), at(622, c), at(642, a), at(642, c))
    }
  // The post that the bat turns on.
  const h = stage.onRoad(R.bat, -17)
  prop(stage, R.bat, h.x, INFIELD - 1, h.z, h.yaw, (b, far) => {
    const n = far ? 6 : 14
    b.kind = KIND.gloss
    lathe(
      b,
      (j) => (j % 2 ? GOLD : ROYAL),
      0,
      0,
      0,
      [
        [3, 0],
        [2.7, 1.4],
        [2, 1.7],
        [1.8, 3.2],
        [1.3, 3.4],
        [1.3, 9],
        [0, 9.3],
      ],
      n,
    )
    b.kind = KIND.plain
    b.box(NAVY, 0, 13.6, 0, 9.4, 3.8, 0.5)
    b.tube(NAVY, 0, 9, 0, 0.4, 0, 12.4, 0, 0.4, 6)
    b.glow = 1
    for (let i = 0; i < (far ? 5 : 11); i++)
      for (const u of [11.6, 15.6])
        ball(
          b,
          i % 2 ? '#ffb84a' : '#ff5a3a',
          -4.7 + (9.4 * i) / (far ? 4 : 10),
          u,
          0.3,
          0.24,
          undefined,
          5,
          3,
        )
    b.glow = 0
  })
  stage.signs.add(
    'THE BIG BAT',
    { back: '#22336e', edge: '#ffc531', ink: '#ffc531', lit: true, bare: true },
    h.x - Math.sin(h.yaw) * 0.3,
    INFIELD + 12.6,
    h.z + Math.cos(h.yaw) * 0.3,
    h.yaw,
    8.8,
    3,
    false,
  )
}

/** Where home runs come down. */
function runway(stage: Stage) {
  for (let i = 0; i < 7; i++)
    patch(stage, 800, 808, -9.6 + i * 2.9, -8 + i * 2.9, CHALK)
  for (const s of [814, 821]) patch(stage, s, s + 4, -0.6, 0.6, CHALK)
  for (let s = 774; s < 826; s += 10)
    for (const side of [-1, 1]) {
      const at = stage.onRoad(s, side * (side < 0 ? 12.6 : 13.6))
      stage.close(at, (b) => {
        b.box(INK, 0, 0.3, 0, 0.8, 0.8, 0.8)
        b.glow = 1
        ball(
          b,
          s % 20 < 10 ? '#4fd0ff' : '#ffb03a',
          0,
          0.9,
          0,
          0.34,
          undefined,
          7,
          4,
        )
        b.glow = 0
      })
    }
  const at = stage.site(790, 19)
  stage.stand(
    at,
    (b, far) => {
      // A windsock.
      b.tube(CHALK, 0, -1, 0, 0.2, 0, 9, 0, 0.14, far ? 4 : 7)
      b.sway = 0.08
      for (let i = 0; i < 5; i++)
        b.tube(
          i % 2 ? CHALK : '#ff7a2e',
          i * 1.1,
          8.7 - i * i * 0.05,
          0,
          0.8 - i * 0.1,
          i * 1.1 + 1.1,
          8.65 - (i + 1) ** 2 * 0.05,
          0,
          0.7 - i * 0.1,
          far ? 5 : 9,
          false,
        )
      b.sway = 0
    },
    1.2,
  )
  stage.notice(
    794,
    -15.6,
    'HOME RUN ARRIVALS',
    8,
    2,
    { back: '#22336e', edge: '#ffffff', ink: '#ffc531', lit: true },
    4,
  )
}

export function* park(stage: Stage): Generator<string, void> {
  batter(stage)
  yield 'batter'
  runway(stage)
  yield 'runway'
  yield* soccer(stage)
  yield 'soccer'
  dugout(stage)
  yield 'dugout'
  yield* diamond(stage)
  yield 'diamond'
  const pitch = [200, PITCH_Z] as const
  const field = [272, -214] as const
  floodlight(stage, 260, 146, -168, pitch)
  floodlight(stage, 324, 219, -166, pitch)
  floodlight(stage, 262, 148, -110, pitch, 22)
  floodlight(stage, 322, 214, -108, pitch, 22)
  floodlight(stage, 440, 330, -178, field)
  floodlight(stage, 500, 330, -262, field)
  floodlight(stage, 556, 216, -262, field)
  floodlight(stage, 404, 304, -128, field)
}

/** Cones to dribble round. They have seen worse. */
export function fixtures(stage: Stage) {
  for (const h of stage.track.hazards) {
    if (h.look !== 'cone') continue
    const at = stage.onRoad(h.s, h.lat ?? 0)
    stage.stand(
      at,
      (b, far) => {
        const n = far ? 6 : 14
        b.kind = KIND.gloss
        b.box('#ff7a1e', 0, 0.14, 0, 2.5, 0.28, 2.5)
        lathe(
          b,
          (j) => (j === 1 || j === 3 ? '#ffffff' : '#ff7a1e'),
          0,
          0.28,
          0,
          [
            [1, 0],
            [0.82, 0.62],
            [0.64, 1.24],
            [0.48, 1.8],
            [0.34, 2.3],
            [0.16, 2.9],
            [0, 2.92],
          ],
          n,
        )
        b.kind = KIND.plain
        if (far) return
        for (const s of [-1, 1]) {
          ball(b, '#ffffff', s * 0.27, 1.85, 0.42, 0.21, 0.26, 8, 5)
          ball(b, INK, s * 0.25, 1.83, 0.6, 0.1, 0.14, 6, 4)
        }
        b.box(INK, 0, 1.42, 0.6, 0.42, 0.09, 0.12)
      },
      1.05,
    )
  }
}
