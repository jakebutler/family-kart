import { type Bag, hash, KIND } from '../../mesh'
import { reach } from '../../land'
import { ball, hang, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import type { Act } from '../../theme'
import { BRASS, COPPER, CREAM, DUSK, GOLD, ORANGE, PAPER, RED } from './palette'
import { loft, type P3 } from './draw'

// Things to point at: the Peace Pagoda, carp in the wind, a horn for the fog.

/** Five round roofs on one round pillar, and nine rings on top. 30 m tall. */
export function peacePagoda(b: Bag, far: boolean) {
  const n = far ? 14 : 44
  const STONE = '#ece6d8'
  // Steps, and a pool that mirrors all of it.
  b.kind = KIND.concrete
  for (let i = 0; i < 3; i++)
    b.tube(
      '#c9c4b8',
      0,
      i * 0.4 - 0.3,
      0,
      9.6 - i * 0.9,
      0,
      i * 0.4 + 0.1,
      0,
      9.6 - i * 0.9,
      n,
    )
  let y = 0.9
  for (let i = 0; i < 5; i++) {
    const r = 8 - i * 1.05
    const h = 4 - i * 0.34
    const inner = r * 0.52
    b.kind = KIND.concrete
    b.tube(STONE, 0, y, 0, inner, 0, y + h, 0, inner * 0.94, n)
    // A ring of doors with light in them.
    const doors = far ? 0 : 12
    b.kind = KIND.plain
    for (let k = 0; k < doors; k++) {
      const a = (k / doors) * Math.PI * 2
      const [sin, cos] = [Math.sin(a), Math.cos(a)]
      b.glow = 0.7
      b.box(
        '#ffd27a',
        sin * inner,
        y + h * 0.4,
        cos * inner,
        inner * 0.24,
        h * 0.46,
        0.14,
        { y: a },
      )
      b.glow = 0
      b.box(
        RED,
        sin * inner,
        y + h * 0.66,
        cos * inner,
        inner * 0.36,
        0.14,
        0.3,
        { y: a },
      )
    }
    // The roof: a shallow bowl upside down, copper above, cream below.
    b.kind = KIND.gloss
    lathe(
      b,
      (j) => [CREAM, CREAM, GOLD, GOLD, COPPER[0], COPPER[1], COPPER[2]][j],
      0,
      y + h - 0.9,
      0,
      [
        [inner * 0.9, 0.36],
        [r * 0.78, 0.24],
        [r * 0.985, 0.42],
        [r, 0.56],
        [r * 0.985, 0.68],
        [r * 0.72, 0.86],
        [r * 0.44, 1.3],
        [inner * 0.8, 1.42],
      ],
      n,
    )
    // Little bells round the rim.
    if (!far) {
      b.kind = KIND.steel
      for (let k = 0; k < 12; k++) {
        const a = ((k + 0.5) / 12) * Math.PI * 2
        b.sway = 0.1
        b.cone(
          GOLD,
          Math.sin(a) * r * 0.95,
          y + h - 0.9,
          Math.cos(a) * r * 0.95,
          0.16,
          0.3,
          8,
        )
        b.sway = 0
      }
    }
    y += h + 0.3
  }
  b.kind = KIND.steel
  b.tube(BRASS, 0, y - 1, 0, 0.24, 0, y + 8, 0, 0.1, 10)
  for (let k = 0; k < 9; k++)
    b.tube(
      GOLD,
      0,
      y + 0.4 + k * 0.62,
      0,
      1.15 - k * 0.09,
      0,
      y + 0.62 + k * 0.62,
      0,
      1.1 - k * 0.09,
      far ? 8 : 26,
    )
  ball(b, GOLD, 0, y + 6.6, 0, 0.42, 0.42, 18, 12)
  ball(b, GOLD, 0, y + 7.6, 0, 0.3, 0.4, 14, 10)
  b.kind = KIND.plain
}

/** One carp of cloth. Its mouth is at the pole, its tail downwind along +z. */
export function streamer(
  b: Bag,
  far: boolean,
  [x, y, z]: P3,
  long: number,
  hue: string,
  yaw = 0,
) {
  const rows = far ? 5 : 15
  const n = far ? 6 : 14
  const r0 = long * 0.13
  const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)]
  const ring = (i: number): P3[] => {
    const u = i / rows
    const swell =
      0.72 + 0.5 * Math.sin(Math.min(1, u * 1.7) * Math.PI) - u * 0.42
    const [w, h] =
      u > 0.8
        ? [r0 * 0.16, r0 * (0.5 + (u - 0.8) * 5.4)]
        : [r0 * swell * 0.86, r0 * swell * 1.12]
    const v = u * long
    const dy = -u * u * long * 0.12 + Math.sin(u * 6 + x) * long * 0.02
    const dx = Math.sin(u * 5 + z) * long * 0.035 * u
    return Array.from({ length: n }, (_, k): P3 => {
      const a = (-k / n) * Math.PI * 2
      const px = Math.cos(a) * w + dx
      return [
        x + px * cos - v * sin,
        y + Math.sin(a) * h + dy,
        z + px * sin + v * cos,
      ]
    })
  }
  b.kind = KIND.fabric
  for (let i = 0; i < rows; i++) {
    b.sway = 0.04 + (i / rows) * 0.5
    const u = i / rows
    loft(
      b,
      (_r, k) => {
        const up = Math.sin((-k / n) * Math.PI * 2)
        if (u < 0.08) return RED
        if (u < 0.24) return PAPER
        if (up < -0.72) return PAPER
        if (u > 0.8) return i % 2 ? PAPER : hue
        // Scales: every second one is white at its edge.
        return (k + (i % 2)) % 2 ? hue : i % 3 ? hue : '#ffffff'
      },
      [ring(i), ring(i + 1)],
    )
  }
  b.sway = 0.08
  // Great round eyes.
  b.kind = KIND.plain
  for (const s of [-1, 1]) {
    const px = s * r0 * 0.78
    const v = long * 0.16
    const [ex, ez] = [x + px * cos - v * sin, z + px * sin + v * cos]
    ball(
      b,
      PAPER,
      ex,
      y + r0 * 0.36,
      ez,
      r0 * 0.36,
      r0 * 0.36,
      far ? 6 : 12,
      far ? 4 : 8,
    )
    ball(
      b,
      '#1c2030',
      ex + s * cos * r0 * 0.2,
      y + r0 * 0.36,
      ez + s * sin * r0 * 0.2,
      r0 * 0.22,
      r0 * 0.22,
      far ? 5 : 10,
      far ? 3 : 7,
    )
  }
  b.sway = 0
}

const FAMILY = ['#22305c', '#e2472d', '#2f86d0', '#ff8a2e', '#3aa85c']

/** A pole with a whole family of carp, the cat at the end. */
function mast(b: Bag, far: boolean, high: number, turn: number) {
  b.kind = KIND.wood
  b.tube('#e8dcc4', 0, 0, 0, 0.17, 0, high, 0, 0.09, far ? 5 : 10)
  b.kind = KIND.steel
  ball(b, GOLD, 0, high + 0.3, 0, 0.36, 0.36, far ? 6 : 16, far ? 4 : 10)
  // Wheels of arrows that turn in the wind, or would.
  for (let k = 0; k < (far ? 0 : 8); k++) {
    const a = (k / 8) * Math.PI * 2
    b.box(
      GOLD,
      Math.cos(a) * 0.62,
      high - 0.35 + Math.sin(a) * 0.62,
      0.1,
      0.5,
      0.13,
      0.04,
      { z: a },
    )
  }
  // Ribbons in five colours come first.
  b.kind = KIND.fabric
  for (let k = 0; k < 5; k++) {
    const y = high - 0.9 - k * 0.12
    for (let j = 0; j < (far ? 1 : 5); j++) {
      const long = far ? 5 : 1
      b.sway = 0.1 + j * 0.09
      const v = 0.5 + (j + 0.5) * long - (far ? 0.5 : 0)
      b.box(
        [RED, GOLD, PAPER, '#2f7fd0', '#3a9a5c'][k],
        -Math.sin(turn) * v,
        y - j * j * 0.05,
        Math.cos(turn) * v,
        0.05,
        0.1,
        long,
        { y: -turn },
      )
    }
  }
  b.sway = 0
  for (let k = 0; k < 4; k++)
    streamer(
      b,
      far,
      [0, high - 2.4 - k * 1.75, 0],
      5.6 - k * 0.8,
      FAMILY[k],
      turn,
    )
  b.kind = KIND.plain
}

/** The horn that warns ships, and wakes everybody else. It blows along +z. */
export function foghorn(b: Bag, far: boolean) {
  const n = far ? 9 : 30
  b.kind = KIND.concrete
  b.box('#b9bec8', 0, -4, -1, 6.4, 8, 6.4)
  b.box('#a9aeb9', 0, 0.3, -1, 7, 0.6, 7)
  b.kind = KIND.gloss
  b.box(RED, 0, 1.9, -2.2, 4.4, 2.8, 3.4)
  b.box(PAPER, 0, 3.45, -2.2, 4.8, 0.3, 3.8)
  b.kind = KIND.steel
  const from = b.pos.length
  lathe(
    b,
    (j) => (j > 5 ? '#7a4a1a' : j === 5 ? GOLD : BRASS),
    0,
    0,
    0,
    [
      [0.5, 0],
      [0.56, 1.4],
      [0.8, 2.8],
      [1.4, 4.2],
      [2.5, 5.2],
      [3.3, 5.6],
      [3.2, 5.7],
      [2.2, 5],
      [1.1, 3.8],
      [0, 2.4],
    ],
    n,
  )
  b.rework(from, (v) => v.set(v.x, 4.8 + v.z, -2 + v.y))
  for (const s of [-1, 1]) {
    b.tube(BRASS, s * 1.4, 3.5, -1.4, 0.12, s * 0.5, 4.6, 0.4, 0.12, 8)
    if (!far) ball(b, GOLD, s * 1.4, 3.7, -3.4, 0.4, 0.4, 14, 9)
  }
  b.kind = KIND.plain
  if (far) return
  b.glow = 1
  ball(b, '#ff4a3a', 0, 4.1, -3.6, 0.34, 0.4, 12, 8)
  b.glow = 0
}

/** A frame over the whole road, with a board for every lane. */
function gantry(
  stage: Stage,
  s: number,
  boards: readonly (readonly [lat: number, text: string, w: number])[],
  high = 7.4,
) {
  const at = stage.onRoad(s)
  const [l, r] = [reach(at.p, -1) + 0.7, reach(at.p, 1) + 0.7]
  stage.stand(at, (b, far) => {
    b.kind = KIND.steel
    for (const x of [-l, r])
      b.tube(ORANGE, x, -0.4, 0, 0.3, x, high + 1.3, 0, 0.24, far ? 5 : 12)
    const mid = (r - l) / 2
    for (const y of [high - 1, high + 1])
      b.box(ORANGE, mid, y, 0, l + r, 0.22, 0.26)
    const n = far ? 0 : 9
    for (let i = 0; i < n; i++) {
      const x0 = -l + ((l + r) * i) / n
      const x1 = -l + ((l + r) * (i + 1)) / n
      b.tube(
        ORANGE,
        x0,
        high + (i % 2 ? 1 : -1),
        -0.02,
        0.08,
        x1,
        high + (i % 2 ? -1 : 1),
        -0.02,
        0.08,
        6,
      )
    }
    b.kind = KIND.plain
    // Amber lamps that everybody ignores.
    b.glow = 1
    for (const x of [-l + 1, r - 1])
      ball(b, '#ffb02e', x, high + 1.45, 0, 0.3, 0.3, far ? 6 : 12, far ? 4 : 8)
    b.glow = 0
  })
  for (const [lat, text, w] of boards) {
    const o = stage.onRoad(s, lat)
    stage.signs.add(
      text,
      { back: DUSK, edge: '#ffb02e', ink: '#ffc85a', lit: true, slim: true },
      o.x + Math.sin(o.yaw) * -0.22,
      at.p.y + high,
      o.z + Math.cos(o.yaw) * 0.22,
      o.yaw,
      w,
      1.7,
    )
  }
  stage.lamp(at, '#ffb45a', 16, 1.2, high)
}

export const sights: Act = [
  // The pagoda that the real plaza is known for, west of the start.
  function (stage: Stage) {
    const y = stage.sample(58).y + 0.1
    const at = stage.site(57, -40, y)
    stage.land.cast(at.x, at.z, 8, 9, 0.4)
    stage.stand(at, peacePagoda)
    stage.lamp(at, '#ffd9a0', 26, 1.6, 9)
    stage.lamp({ ...at, y: y + 14 }, '#ffcf8a', 22, 1.3, 6)
    for (const [s, lat, high, turn] of [
      [24, -21, 12, 0.5],
      [82, 22, 13, 0.7],
      [28, 21, 12, 0.4],
    ]) {
      const o = stage.site(s, lat, stage.sample(s).y)
      stage.stand(o, (b, far) => mast(b, far, high, turn))
    }
  },
  // Carp swim over the mall, high enough for everybody who jumps.
  function (stage: Stage) {
    for (const [i, s] of [103, 121, 139, 166].entries()) {
      const p = stage.sample(s)
      const l = reach(p, -1) + 1.4
      const r = reach(p, 1) + 2.2
      stage.stand(stage.onRoad(s), (b, far) => {
        const n = 7
        const path = hang([-l, 14.6, 0], [r, 13.4, 0], 1, far ? 4 : 12)
        pipe(b, DUSK, path, 0.05, 3)
        for (let k = 1; k < n; k++) {
          const u = k / n
          const [x, y] = [
            -l + (l + r) * u,
            14.5 - 1.1 * u - Math.sin(u * Math.PI),
          ]
          streamer(
            b,
            far,
            [x, y - 0.5, 0],
            3.1 + hash(i * 7 + k) * 1.3,
            FAMILY[(k + i * 2) % 5],
            0.45 + hash(k * 3 + i) * 0.4,
          )
        }
      })
    }
  },
  // The fog bridge: boards nobody reads, and what makes the noise.
  function (stage: Stage) {
    gantry(stage, 1136, [
      [-3.6, 'FOG AHEAD', 6],
      [3.6, 'ALSO BEHIND', 6],
    ])
    gantry(stage, 1190, [[0, 'FOG BY KARL. ENJOY.', 10]])
    gantry(stage, 1256, [
      [-4.6, 'CARP POOL ONLY', 5.4],
      [2.6, 'TOLL: 1 FISH', 5.2],
    ])
    const horn = stage.site(
      1170,
      reach(stage.sample(1170), 1) + 5,
      stage.sample(1170).y + 0.6,
    )
    stage.stand({ ...horn, yaw: horn.yaw + Math.PI / 2 - 0.5 }, foghorn)
    stage.lamp(horn, '#ff7a4a', 12, 1.2, 5)
    stage.notice(
      1160,
      11.2,
      'HORN: SORRY ABOUT LAST NIGHT',
      6.4,
      1.4,
      'warn',
      3,
    )
  },
]
