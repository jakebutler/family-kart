import { JAPANTOWN } from '../../../../gp/courses/francisco'
import { reach } from '../../land'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, hang, hoop, lathe, pipe, plate } from '../../shapes'
import type { Painter } from '../../signs'
import type { Stage } from '../../stage'
import { car, crowd, tires } from '../../town'
import { lantern } from './draw'
import { drum, person, STALLS, yatai } from './festival'
import { cherry } from './flora'
import { kawara, noren } from './houses'
import { JAPANESE, KANJI, NEON } from './letters'
import { CREAM, DEEP, DUSK, GOLD, INK, LANTERN, PAPER, RED } from './palette'

const {
  bowl: [BOWL0, BOWL1],
  lap: LAP,
} = JAPANTOWN
/** The big stage outside the last bend. */
export const STAGE = { s: 1290, lat: 25 }

/** A crane folded from one sheet of paper. It faces +z. */
export function origami(
  b: Bag,
  _far: boolean,
  size: number,
  color = PAPER,
  under = '#ff9fbe',
) {
  const tri = (c: string, ...p: (readonly [number, number, number])[]) => {
    for (const flip of [false, true]) {
      const v = p.map(([x, y, z]) =>
        b.vert(x * size, y * size, z * size, ink(flip ? under : c)),
      )
      if (flip) b.tri(v[0], v[2], v[1])
      else b.tri(v[0], v[1], v[2])
    }
  }
  for (const s of [-1, 1]) {
    // Body, wing, neck, head and tail, one fold each.
    tri(color, [0, 0.9, 0.1], [s * 0.34, 0.5, 0], [0, 0.35, 0.62])
    tri(color, [0, 0.9, 0.1], [0, 0.35, -0.62], [s * 0.34, 0.5, 0])
    tri('#f0e6da', [s * 0.34, 0.5, 0], [0, 0.35, -0.62], [0, 0.35, 0.62])
    tri(
      color,
      [s * 0.1, 0.72, 0.34],
      [s * 1.7, 1.55, 0.05],
      [s * 0.1, 0.72, -0.4],
    )
    tri(color, [s * 0.1, 0.42, 0.5], [0, 1.6, 1.16], [0, 0.5, 0.9])
    tri(color, [0, 1.6, 1.16], [s * 0.08, 1.42, 1.02], [0, 1.2, 1.62])
    tri(color, [s * 0.1, 0.42, -0.5], [0, 0.55, -0.85], [0, 1.5, -1.5])
  }
}

/** A ramen shop with a steaming bowl over its door and two hearts for sale. */
function ramenShop(b: Bag, far: boolean) {
  b.kind = KIND.stucco
  b.box('#f0d9b0', 0, 3.6, 0, 15, 8, 8)
  b.kind = KIND.plain
  b.box('#5b3226', 0, 1.8, 4.05, 14.4, 3.6, 0.16)
  b.kind = KIND.glass
  b.phase = 0.3
  b.box('#ffca70', -3, 1.9, 4.14, 7, 2.6, 0.14)
  b.phase = 0
  b.kind = KIND.plain
  if (!far) {
    noren(b, 3.6, 3.4, 4.5, 4.4, RED, 5, 1.5)
    for (const x of [-7, 1, 6.8]) b.box(RED, x, 2, 4.3, 0.4, 4, 0.4)
    b.box(DUSK, -3, 0.6, 4.4, 7.4, 1, 0.8)
  }
  kawara(b, far, '#8f3a34', 7.6, 15, 8, 2.6, 1.3, CREAM)
  // The bowl on the roof, with hearts of steam.
  lathe(
    b,
    (j) => (j === 1 ? RED : j === 2 ? GOLD : INK),
    0,
    10,
    1,
    [
      [1.2, 0],
      [1.5, 0.5],
      [2.9, 2.2],
      [3, 2.6],
      [2.6, 2.6],
      [2.4, 2.2],
    ],
    far ? 7 : 14,
  )
  lathe(
    b,
    '#ffd56a',
    0,
    12.1,
    1,
    [
      [2.5, 0],
      [0, 0.5],
    ],
    far ? 7 : 14,
  )
  for (const [x, y, s] of far
    ? [[0, 15.4, 1.2]]
    : [
        [-0.9, 14.6, 0.8],
        [0.8, 16, 1.1],
      ]) {
    b.glow = 0.55
    b.sway = 0.1
    const heart: [number, number][] = []
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      heart.push([
        x + (s * 16 * Math.sin(a) ** 3) / 15,
        y +
          (s *
            (13 * Math.cos(a) -
              5 * Math.cos(2 * a) -
              2 * Math.cos(3 * a) -
              Math.cos(4 * a))) /
            15,
      ])
    }
    plate(b, '#ff4f7a', heart, 0.8, 1.2)
    b.sway = 0
    b.glow = 0
  }
}

/** Jake's place: a car up on the lift, and more wheels than cars. */
function garage(b: Bag, far: boolean) {
  b.kind = KIND.brick
  b.box('#c07a5a', 0, 3.6, -1, 20, 8, 11)
  b.kind = KIND.plain
  b.box(DUSK, -3.4, 2.7, 4.56, 11, 5.2, 0.16)
  b.box('#e8b04a', 0, 7.8, -1, 20.8, 0.6, 11.8)
  b.box(PAPER, 6.6, 1.6, 4.6, 2.6, 3.2, 0.2)
  b.kind = KIND.gloss
  b.box(RED, 6.6, 1.5, 4.74, 2, 2.8, 0.1)
  b.kind = KIND.plain
  // Black and yellow round the big door.
  for (let i = 0; i < (far ? 1 : 11); i++)
    b.box(
      i % 2 ? DUSK : '#ffc531',
      far ? -3.4 : -8.4 + i,
      5.55,
      4.7,
      far ? 11 : 1,
      0.5,
      0.2,
    )
  if (far) return
  b.kind = KIND.metal
  for (const x of [-6, -0.8])
    b.tube('#c4ccd4', x, 0, 6.4, 0.24, x, 2.6, 6.4, 0.24, 7)
  b.kind = KIND.plain
  for (const [x, y, r] of [
    [2.8, 0.6, 0.6],
    [8.8, 0.7, 0.7],
    [9.4, 2, 0.6],
  ])
    hoop(b, '#2b3145', x, y, 5.6, r, 0.24, 0.4, 12)
  b.glow = 0.8
  b.box('#fff0c8', -3.4, 5, 4.8, 9, 0.16, 0.16)
  b.glow = 0
}

/** Rows of lanterns on a frame over the road, each with a name. */
function lanternWall(stage: Stage, s: number) {
  const at = stage.onRoad(s)
  const [l, r] = [reach(at.p, -1) + 0.9, reach(at.p, 1) + 0.9]
  stage.stand(at, (b, far) => {
    for (const x of [-l, r]) {
      b.tube('#5b3226', x, -0.6, 0, 0.42, x, 12.6, 0, 0.34, far ? 4 : 7)
      if (!far) b.box(GOLD, x, 1.2, 0, 1, 0.24, 1)
    }
    const wide = l + r
    const mid = (r - l) / 2
    for (const y of [12.2, 10, 7.8])
      b.box('#5b3226', mid, y, 0, wide + 1.2, 0.24, 0.3)
    kawara(b, far, INK, 12.6, wide + 0.4, 1.8, 1.1, 0.6, CREAM)
    const n = far ? 6 : 11
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < n; i++)
        lantern(
          b,
          far,
          -l + 1.2 + (i * (wide - 2.4)) / (n - 1),
          12 - row * 2.2,
          0,
          far ? 0.8 : 0.72,
          LANTERN[(i + row) % 2],
          1.25,
        )
  })
  stage.lamp(at, '#ff9a4a', 16, 1.6, 7)
  stage.signs.add(
    'ようこそ 祭 ようこそ',
    KANJI.red,
    at.x,
    at.p.y + 6.9,
    at.z,
    at.p.yaw,
    11,
    1.5,
  )
}

const wave: Painter = (ctx, w, h) => {
  // The back wall of the stage: sun, waves and a pagoda.
  ctx.fillStyle = '#f6c65a'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#e2472d'
  ctx.beginPath()
  ctx.ellipse(w / 2, h * 0.56, w * 0.13, h * 0.42, 0, 0, 7)
  ctx.fill()
  for (let row = 0; row < 3; row++)
    for (let i = -1; i < 9; i++) {
      const x = ((i + (row % 2) / 2) * w) / 8
      const y = h * (0.78 + row * 0.12)
      for (const [k, c] of [
        [1, '#26386a'],
        [0.7, '#fff3dc'],
        [0.45, '#3f6fb0'],
      ] as const) {
        ctx.fillStyle = c
        ctx.beginPath()
        ctx.ellipse(
          x + w / 16,
          y + h * 0.1,
          (w / 15) * k,
          h * 0.2 * k,
          0,
          Math.PI,
          0,
        )
        ctx.fill()
      }
    }
  ctx.fillStyle = '#26386a'
  ctx.font = `900 ${h * 0.5}px ${JAPANESE}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const x of [0.2, 0.8]) ctx.fillText('祭', w * x, h * 0.4)
}

function bigStage(stage: Stage) {
  const p = stage.sample(STAGE.s)
  const at = stage.site(STAGE.s, STAGE.lat, p.y)
  stage.stand(at, (b, far) => {
    b.kind = KIND.wood
    b.box('#b97c44', 0, 0.7, 0, 20, 2, 9)
    b.kind = KIND.plain
    const n = far ? 1 : 20
    for (let i = 0; i < n; i++)
      b.box(
        i % 2 ? PAPER : RED,
        far ? 0 : -9.5 + i,
        0.8,
        4.54,
        far ? 20 : 1,
        1.8,
        0.08,
      )
    b.box(GOLD, 0, 1.76, 4.56, 20.2, 0.18, 0.16)
    b.box(DEEP, 0, 5.8, -4, 20, 8.6, 0.4)
    for (const x of [-9.8, 9.8])
      for (const z of [-3.9, 4.1])
        b.tube(RED, x, 0, z, 0.42, x, 10.6, z, 0.38, far ? 4 : 8, false)
    kawara(b, far, '#3f7f76', 10.4, 20.4, 9, 3.6, 1.7, CREAM)
    drum(b, far, 0, 4.6, -1.4, 2.3)
    for (const x of [-5.6, 5.6]) drum(b, far, x, 3.7, -0.4, 1.4)
    for (let i = 0; i < 7; i++)
      lantern(b, far, -8.4 + i * 2.8, 10, 4.6, 0.85, LANTERN[i % 2], 1.4)
  })
  stage.signs.picture(
    'festival wave',
    2,
    wave,
    at.x + Math.sin(at.yaw) * 3.75,
    p.y + 6.1,
    at.z - Math.cos(at.yaw) * 3.75,
    at.yaw,
    18.6,
    6.6,
    { lit: true },
  )
  stage.lamp(at, '#ffb04a', 24, 2, 7)
}

export function plantMarket(stage: Stage) {
  for (const [s, lat, tall] of [
    [1268, -22, 8],
    [1310, -17, 8],
    [1324, -27, 9],
    [1336, -17, 8.4],
    [1308, 17, 8],
    [1336, 25, 9],
  ]) {
    const at = stage.site(s, lat, stage.sample(s).y)
    stage.land.cast(at.x, at.z, 3.2, 4, 0.3)
    stage.stand(at, (b, far) => cherry(b, far, tall, s * 0.3))
  }
}

export function market(stage: Stage) {
  // Stalls on both sides, with cloth of every colour.
  let n = 0
  const line = (s0: number, s1: number, side: number, step: number) => {
    for (let s = s0; s < s1; s += step, n++) {
      const p = stage.sample(s)
      const at = stage.site(s, side * (reach(p, side) + 3), p.y + 0.1)
      const k = n
      stage.stand(at, (b, far) => yatai(b, far, k), 1.12)
      const { text, cloth } = STALLS[n % STALLS.length]
      stage.letter(at, text, 3.55, 2.46, 4.2, 0.9, {
        back: cloth,
        edge: cloth,
        ink: PAPER,
        font: JAPANESE,
        bare: true,
        lit: true,
      })
      if (n % 2 === 0) stage.lamp(at, '#ffb04a', 11, 1.3, 3)
      if (hash(n * 3) < 0.6)
        stage.close(
          at,
          (b) => {
            person(b, -1 + hash(n) * 2, 0, 2.6 + hash(n * 5) * 0.5, n * 3 + 1)
          },
          1,
          0,
        )
    }
  }
  line(1229, 1238, -1, 6)
  line(1229, 1238, 1, 6)
  line(1262, 1276, -1, 6)
  line(1262, 1276, 1, 6)
  line(1306, 1336, -1, 6)
  line(1304, 1311, 1, 6)
  // Dinner for two, behind the bowl.
  const q = stage.sample(1250)
  const shop = stage.site(1250, -(reach(q, -1) + 7), q.y)
  stage.stand(shop, ramenShop)
  stage.letter(shop, 'RAMEN-TIC DINNERS FOR TWO', 5.5, 4.4, 13, 1.9, NEON.red)
  stage.lamp(shop, '#ff7a5a', 17, 1.6, 6)
  // Jake's garage, home straight.
  const g = stage.sample(1322)
  const fix = stage.site(1322, reach(g, 1) + 11, g.y)
  stage.stand(fix, garage)
  stage.letter(fix, "JAKE'S GARAGE", 9.2, 4.9, 13, 2.2, NEON.gold)
  stage.letter(fix, 'WE FIX WHAT JAKE BROKE', 6.6, 4.9, 12, 1.4, 'warn')
  const sin = Math.sin(fix.yaw)
  const cos = Math.cos(fix.yaw)
  const up = {
    ...fix,
    x: fix.x - sin * 6.6 - cos * 3.4,
    y: fix.y + 2.6,
    z: fix.z + cos * 6.6 - sin * 3.4,
  }
  stage.close(up, (b) => car(b, false, '#5fb8d0', 'fifties'), 1.1, Math.PI / 2)
  stage.close(
    { ...fix, x: fix.x - sin * 6 + cos * 8.6, z: fix.z + cos * 6 + sin * 8.6 },
    (b) => tires(b, false, RED, 5),
    1.1,
  )
  stage.lamp(
    { ...fix, x: fix.x - sin * 6, z: fix.z + cos * 6 },
    '#ffd28a',
    14,
    1.4,
    5,
  )
  bigStage(stage)
  lanternWall(stage, 1268)
  // Two chopsticks longer than a bus stand in the bowl.
  const mid = stage.onRoad((BOWL0 + BOWL1) / 2)
  stage.stand(mid, (b, far) => {
    b.kind = KIND.gloss
    for (const x of [-0.6, 0.9]) {
      b.tube(RED, x - 1.6, 2, -1, 0.22, x + 1.8, 12.4, 2, 0.34, far ? 4 : 7)
      b.tube(
        GOLD,
        x + 1.15,
        10.4,
        1.42,
        0.36,
        x + 1.5,
        11.4,
        1.7,
        0.36,
        far ? 4 : 7,
      )
    }
    b.kind = KIND.plain
  })
  // A paper crane as large as a car watches the exit of the water.
  const c = stage.sample(1238)
  const crane = stage.site(1240, reach(c, 1) + 8, c.y + 2.4)
  stage.stand(crane, (b, far) => {
    b.box(INK, 0, -1.3, 0, 3.4, 2.8, 3.4)
    b.box(GOLD, 0, 0.1, 0, 3.6, 0.2, 3.6)
    origami(b, far, 2.6)
  })
  stage.lamp(crane, '#ffd9e6', 12, 1.2, 4)
  // Strings of lanterns down the home straight.
  for (const s of [1306, 1316, 1326, 1336, 14, 28, 42, 56, 70]) {
    const o = stage.onRoad(s)
    const [l, r] = [reach(o.p, -1) + 1.6, reach(o.p, 1) + 1.6]
    if (s % LAP < 100 && s % 28) continue
    stage.stand(o, (b, far) => {
      for (const x of [-l, r])
        b.tube('#5b3226', x, 0, 0, 0.2, x, 9.4, 0, 0.14, far ? 3 : 6)
      const path = hang([-l, 9.2, 0], [r, 9.2, 0], 1.6, far ? 4 : 10)
      if (!far) pipe(b, DUSK, path, 0.05, 3)
      path.forEach(([x, y], k) => {
        if (k === 0 || k === path.length - 1 || (!far && k % 2 === 0)) return
        lantern(b, far, x, y, 0, 0.72, LANTERN[(k + s) % 4])
      })
    })
    stage.lamp(o, '#ff9a55', 13, 1, 7)
  }
  crowd(stage, 1278, 15, 7)
  crowd(stage, 1300, 16, 6)
  void ball
}
