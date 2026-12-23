import { fan, stand as bleachers } from '../../kit'
import { reach } from '../../land'
import { type Bag, hash } from '../../mesh'
import { ball, hoop, lathe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { bunting, palm, stringLights } from '../../town'
import {
  bar,
  BUTTER,
  CHROME,
  CORAL,
  CREAM,
  CYAN,
  lookNeon,
  MAT,
  off,
  PINK,
  some,
  TURQ,
  WHITE,
} from './kit'
import { still } from './jojo'
import { cart, sideOf } from './park'
import { globes, neon, shop, stool } from './shops'
import { bulb } from './timber'

/** The wheel stands over the road: its hub, and the way to its rim. */
export const WHEEL = { s: 1188, up: 31, r: 23.5 }

function wheelStand(stage: Stage) {
  const p = stage.sample(WHEEL.s)
  stage.plot.at(p.s).forEach((b, far) => {
    b.place(p.x, p.y, p.z, p.yaw)
    b.kind = MAT.metal
    // Four legs to each side of the hub, clear of the road.
    for (const side of [-1, 1]) {
      const x = side * (reach(p, side) + 2.4)
      const top: [number, number, number] = [side * 3.4, WHEEL.up, 0]
      for (const z of [-11, 11]) {
        const foot: [number, number, number] = [x + side * 2, -0.6, z]
        b.tube(WHITE, ...foot, 0.75, ...top, 0.5, far ? 4 : 7, false)
        b.kind = MAT.gloss
        b.box(CORAL, foot[0], 0.7, z, 2.6, 2.4, 2.6)
        b.kind = MAT.metal
      }
      if (!far)
        for (const u of [0.28, 0.52, 0.74]) {
          const at = (z: number): [number, number, number] => [
            x + side * 2 + (top[0] - x - side * 2) * u,
            -0.6 + (WHEEL.up + 0.6) * u,
            z * (1 - u),
          ]
          bar(b, TURQ, at(-11), at(11), 0.22, 5)
        }
    }
    b.tube(CORAL, -4, WHEEL.up, 0, 1.5, 4, WHEEL.up, 0, 1.5, far ? 7 : 12)
    b.kind = MAT.plain
    // Bulbs run up the legs.
    if (!far)
      for (const side of [-1, 1])
        for (const z of [-11, 11])
          for (let k = 1; k < 9; k++) {
            const u = k / 9
            const x = side * (reach(p, side) + 4.4)
            b.glow = 1
            bulb(
              b,
              k % 2 ? '#48ecf5' : '#ff4fa0',
              x + (side * 3.4 - x) * u,
              -0.6 + (WHEEL.up + 0.6) * u,
              z * (1 - u) + 0.8,
              0.28,
            )
            b.glow = 0
          }
    b.home()
  })
  stage.lamp(p, '#ff7ac0', 24, 1.5, 9)
  stage.lamp({ x: p.x + 9, y: p.y, z: p.z - 16 }, CYAN, 16, 1.4, 7)
  stage.lamp({ x: p.x - 9, y: p.y, z: p.z + 16 }, CYAN, 16, 1.4, 7)
}

/** The wheel itself, hub at 0, axle along x. The cabins hang in joints. */
export function rim(b: Bag, far: boolean) {
  const { r } = WHEEL
  const n = 16
  b.kind = MAT.metal
  const at = (k: number, q: number, x: number): [number, number, number] => {
    const a = (k / n) * Math.PI * 2
    return [x, Math.sin(a) * q, Math.cos(a) * q]
  }
  for (const x of far ? [0] : [-1.7, 1.7]) {
    hoop(b, WHITE, x, 0, 0, r, 0.5, 0.34, far ? 16 : 32)
    if (!far) hoop(b, TURQ, x, 0, 0, r * 0.62, 0.34, 0.26, 24)
    for (let k = 0; k < n; k += far ? 2 : 1)
      bar(b, k % 2 ? WHITE : CREAM, at(k, 1.2, x * 0.7), at(k, r, x), 0.14, 3)
  }
  // Neon along the spokes makes a star.
  b.glow = 1
  for (let k = 0; k < n; k++) {
    if (far && k % 2) continue
    const c = [PINK, CYAN, BUTTER, '#b26bff'][k % 4]
    bar(b, c, at(k, 3, 0), at(k, r * 0.94, 0), far ? 0.2 : 0.13, 3)
  }
  b.glow = 0
}

export function cabin(b: Bag, far: boolean, i: number) {
  const c = [CORAL, TURQ, BUTTER, '#ff9ec2', '#8a6fd0'][i % 5]
  b.kind = MAT.gloss
  b.box(c, 0, -2.6, 0, 2.6, 1.2, 1.9)
  b.box(WHITE, 0, -0.6, 0, 2.8, 0.24, 2.2)
  if (far) return
  for (const x of [-1.2, 1.2])
    for (const z of [-0.8, 0.8]) b.box(CHROME, x, -1.4, z, 0.1, 1.6, 0.1)
  b.kind = MAT.plain
  b.box(
    some(['#f3d2b0', '#c48a62', '#8d5a3c'], i),
    0.5,
    -1.7,
    0,
    0.36,
    0.4,
    0.36,
  )
  b.box(
    some(['#f3d2b0', '#c48a62', '#8d5a3c'], i + 9),
    -0.5,
    -1.7,
    0,
    0.36,
    0.4,
    0.36,
  )
}

/** A pinball table's back box, as tall as a house. */
function backbox(stage: Stage) {
  // West of the bend, in line with the whole flight.
  const at = { x: -19, y: 3, z: 74 }
  const yaw = -Math.PI / 2 + 0.1
  const [w, h, up] = [26, 16, 12.5]
  const cos = Math.cos(yaw)
  const sin = Math.sin(yaw)
  for (const k of [0, 1])
    stage.signs.picture(
      `glass${k}`,
      4,
      (c, cw, ch) => {
        c.save()
        c.translate(k ? -cw : 0, 0)
        glass(c, cw * 2, ch)
        c.restore()
      },
      at.x + cos * (k - 0.5) * (w / 2),
      at.y + up,
      at.z + sin * (k - 0.5) * (w / 2),
      yaw,
      w / 2,
      h,
      { lit: true },
    )
  stage.plot.at(1140).forEach((b, far) => {
    b.place(at.x, at.y, at.z, yaw)
    b.kind = MAT.gloss
    b.box('#4e3796', 0, up, -1.6, w + 2.4, h + 2.4, 3)
    b.box(CHROME, 0, up + h / 2 + 1.2, -1.2, w + 3, 0.6, 4)
    b.box(CHROME, 0, up - h / 2 - 1.2, -1.2, w + 3, 0.6, 4)
    for (const x of [-9, 9]) b.box('#352b5c', x, 1.6, -1.6, 3, 5, 2.6)
    b.kind = MAT.plain
    // Lamps that frame the glass.
    const n = far ? 8 : 26
    b.glow = 1
    for (let i = 0; i < n; i++)
      for (const y of [up - h / 2 - 0.6, up + h / 2 + 0.6])
        bulb(
          b,
          [PINK, BUTTER, CYAN][i % 3],
          -w / 2 + (i * w) / (n - 1),
          y,
          0.2,
          0.34,
        )
    b.glow = 0
    // The star on top.
    plate(
      b,
      BUTTER,
      Array.from({ length: 10 }, (_, i): [number, number] => {
        const a = (i / 10) * Math.PI * 2 + Math.PI / 2
        const r = i % 2 ? 1.6 : 3.8
        return [Math.cos(a) * r, up + h / 2 + 4 + Math.sin(a) * r]
      }),
      -1.4,
      -0.8,
      CORAL,
    )
    b.home()
  })
  stage.lamp({ x: at.x + 7, y: 3, z: at.z }, '#b26bff', 24, 2, 9)
}

function glass(c: CanvasRenderingContext2D, w: number, h: number) {
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#2a1a6a')
  sky.addColorStop(0.55, '#c2338f')
  sky.addColorStop(1, '#ff9a5a')
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  const dot = (
    color: string,
    x: number,
    y: number,
    rx: number,
    ry = rx,
    turn = 0,
  ) => {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, rx, ry, turn, 0, 7)
    c.fill()
  }
  for (let i = 0; i < 60; i++)
    dot('#ffffff', hash(i) * w, hash(i * 3) * h * 0.5, 1.5 + hash(i * 7) * 3)
  // A sun of stripes behind the champion.
  dot('#ffd66b', w / 2, h * 0.6, 190)
  c.fillStyle = '#e0508a'
  for (let i = 0; i < 6; i++)
    c.fillRect(w / 2 - 200, h * (0.64 + i * 0.055), 400, 5 + i * 3)
  const [x, y] = [w / 2, h * 0.6]
  const F = '#b98a5e'
  for (const s of [-1, 1]) {
    dot(F, x + s * 46, y - 170, 26, 88, s * 0.28)
    dot('#f2a7a4', x + s * 46, y - 166, 14, 66, s * 0.28)
  }
  dot(F, x, y + 150, 176, 140)
  dot('#f6e6cd', x, y + 176, 112, 104)
  dot(F, x, y - 8, 116, 94)
  for (const s of [-1, 1]) dot(F, x + s * 62, y + 26, 66, 52)
  dot('#f6e6cd', x, y + 34, 50, 38)
  dot('#e8787a', x, y + 8, 18, 12)
  // Dark glasses, for once.
  c.fillStyle = '#1b1430'
  c.fillRect(x - 100, y - 44, 200, 12)
  for (const s of [-1, 1]) dot('#1b1430', x + s * 50, y - 22, 46, 32)
  for (const s of [-1, 1]) dot('#ff6fc0', x + s * 38, y - 32, 15, 8, -0.4)
  const say = (
    text: string,
    tx: number,
    ty: number,
    size: number,
    color: string,
    wide: number,
  ) => {
    c.textAlign = 'center'
    c.font = `900 ${size}px "Barlow Condensed", Impact, sans-serif`
    c.lineWidth = size * 0.16
    c.lineJoin = 'round'
    c.strokeStyle = '#2a1a6a'
    c.strokeText(text, tx, ty, wide)
    c.fillStyle = color
    c.fillText(text, tx, ty, wide)
  }
  say('PINBALL', w * 0.17, h * 0.3, 130, '#ffe27a', w * 0.3)
  say('ON THE', w * 0.83, h * 0.2, 70, '#7df3ff', w * 0.2)
  say('PIKE', w * 0.83, h * 0.42, 150, '#ffe27a', w * 0.28)
  say('BEST SCORE', w * 0.17, h * 0.68, 60, '#7df3ff', w * 0.26)
  say('JOJO', w * 0.17, h * 0.88, 120, '#ffffff', w * 0.26)
  say('BY SITTING', w * 0.83, h * 0.68, 60, '#7df3ff', w * 0.26)
  say('ON IT', w * 0.83, h * 0.88, 120, '#ffffff', w * 0.26)
}

/** Lamps let into the floor of the table, and rubber triangles beside it. */
function table(stage: Stage) {
  const { track, plot } = stage
  const flat = (
    s: number,
    lat: number,
    pts: [number, number][],
    color: string,
    level: 0 | 1 | 2 = 2,
  ) => {
    const p = track.samples[Math.round(s / 2) % track.samples.length]
    plot.at(p.s).forEach((b, far) => {
      if (level !== 2 && far !== level) return
      const [x, y, z] = off(p, lat, 0.04)
      b.place(x, y, z, p.yaw)
      b.glow = 0.75
      const from = b.pos.length
      plate(b, color, pts, 0, 0.03)
      b.rework(from, (v) => v.set(v.x, v.z, -v.y))
      b.glow = 0
      b.home()
    })
  }
  const arrow: [number, number][] = [
    [-0.8, 0],
    [0, 0.7],
    [0.8, 0],
    [0.8, 0.9],
    [0, 1.7],
    [-0.8, 0.9],
  ]
  const disc = Array.from({ length: 8 }, (_, i): [number, number] => {
    const a = (i / 8) * Math.PI * 2
    return [Math.cos(a) * 0.62, Math.sin(a) * 0.62]
  })
  for (let i = 0; i < 9; i++)
    flat(1130 + i * 6, 0, arrow, [PINK, BUTTER, CYAN][i % 3])
  for (let i = 0; i < 12; i++)
    for (const side of [-1, 1])
      flat(
        1128 + i * 5,
        side * (8.6 - Math.abs(((i * 1.3) % 4) - 2)),
        disc,
        [CYAN, '#b26bff', '#ff8a2e', '#8dff7a'][(i + (side > 0 ? 2 : 0)) % 4],
        0,
      )
  // Slingshots stand outside the rubber.
  for (const [s, side] of [
    [1132, -1],
    [1176, -1],
    [1130, 1],
    [1172, 1],
  ] as const) {
    const at = stage.site(s, side * (11 + 5))
    stage.stand({ ...at, y: at.p.y }, (b, far) => {
      const from = b.pos.length
      b.kind = MAT.gloss
      plate(
        b,
        '#ff3f6e',
        [
          [-4, 0],
          [4, 0],
          [0, 4.4],
        ],
        0,
        1.3,
        WHITE,
      )
      plate(
        b,
        BUTTER,
        [
          [-2.4, 0.7],
          [2.4, 0.7],
          [0, 3.3],
        ],
        1.3,
        1.5,
      )
      b.rework(from, (v) => v.set(v.x, v.z, 2 - v.y))
      b.kind = MAT.plain
      b.glow = 1
      for (const [x, z] of [
        [-4, 2],
        [4, 2],
        [0, -2.4],
      ]) {
        b.tube(CHROME, x, 0, z, 0.5, x, 1.7, z, 0.5, far ? 5 : 8)
        ball(b, '#ffcf6a', x, 1.9, z, 0.5, 0.36, far ? 5 : 8, 4)
      }
      b.glow = 0
    })
    stage.lamp(at, '#ff4f8a', 11, 1.4, 3)
  }
}

/** The arcade along the outside of the bend, and stalls along the inside. */
function arcade(stage: Stage) {
  const fronts: [
    number,
    string,
    string,
    string,
    string,
    'step' | 'curve' | 'fin',
  ][] = [
    [1151, 'PIKE ARCADE', '#7a5fc0', '#ffd66b', PINK, 'curve'],
    [1169, 'SALTY TAFFY', '#2fa7a0', '#fff4dc', CYAN, 'step'],
    [1186, 'HALL OF SNACKS', '#ff8f7a', '#22304f', '#ffb03a', 'fin'],
    [1202, 'SHOE REPAIR AND PIZZA', '#ffd98a', '#c8583f', '#8dff7a', 'step'],
  ]
  for (const [i, [s, name, wall, trim, tube, top]] of fronts.entries()) {
    const at0 = stage.site(s, -19.5)
    const at = { ...at0, y: at0.p.y + 0.1 }
    stage.stand(at, (b, far) =>
      shop(b, far, {
        w: 13,
        h: 8,
        wall,
        trim,
        tile: some([TURQ, CORAL, BUTTER], i),
        top,
        awning: [some([CORAL, TURQ, BUTTER], i), WHITE],
        neon: tube,
        door: 0,
        goods: [PINK, CYAN, BUTTER, '#b26bff'],
      }),
    )
    stage.letter(
      at,
      name,
      4.7,
      0.3,
      11,
      1.4,
      lookNeon('#241f4a', tube, '#ffe9b0'),
    )
    stage.lamp(at, tube, 14, 1.8, 5)
  }
  // Prizes, in rows. They all look alike.
  const wall0 = stage.site(1146, 21)
  const wall = { ...wall0, y: wall0.p.y + 0.1 }
  stage.stand(wall, (b, far) => {
    b.kind = MAT.wood
    b.box('#8f5a9e', 0, 3, -1.4, 15, 6.4, 0.6)
    for (const y of [0.8, 2.6, 4.4]) b.box(CREAM, 0, y, -0.6, 15, 0.16, 1.4)
    b.kind = MAT.plain
    const n = far ? 3 : 8
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < n; i++) {
        const from = b.pos.length
        still(b, true)
        const q = 0.3
        const x = -6.6 + ((i + 0.5) * 13.2) / n
        b.rework(from, (v) =>
          v.set(x + v.x * q, 0.88 + k * 1.8 + v.y * q, -0.6 + v.z * q),
        )
      }
    for (let i = 0; i < 8; i++)
      b.box(i % 2 ? CORAL : WHITE, -6.6 + i * 1.88, 6.5, 0.2, 1.88, 0.16, 3, {
        x: 0.25,
      })
  })
  stage.letter(
    wall,
    'WIN A JOJO. OR SIX.',
    7.4,
    0.6,
    12,
    1.7,
    lookNeon('#7a2030', '#ffd66b', '#ffffff'),
  )
  stage.lamp(wall, '#ffcf80', 13, 1.5, 5)
  for (const [i, s] of [1122, 1162, 1172].entries()) {
    const q = stage.site(s, 17)
    stage.stand(
      { ...q, y: q.p.y + 0.1 },
      (b, far) => {
        cart(
          b,
          far,
          some([CORAL, TURQ, '#ff9ec2'], i),
          some(['#ffd1e4', '#fff3c9'], i),
        )
        for (const x of [2, -2]) fan(b, x, 0, 0.6, i * 7 + x, far)
        if (!far) stool(b, 2.8, 1.2, BUTTER)
      },
      1.2,
    )
  }
}

/** Seats and lights round the start. */
function paddock(stage: Stage) {
  for (const s of [1198, 12 - 24]) {
    const q = stage.site(s, 19.5)
    stage.stand(
      { ...q, y: q.p.y + 0.1 },
      (b, far) => {
        bleachers(b, far)
        for (let i = 0; i < 30; i++)
          fan(
            b,
            -5.8 + (i % 10) * 1.28,
            0.6 + Math.floor(i / 10) * 0.5,
            -0.1 - Math.floor(i / 10) * 0.95,
            i * 3 + s,
            far,
          )
      },
      1.1,
    )
  }
  for (const [s, side] of [
    [1130, 1],
    [1158, -1],
    [1178, 1],
    [1194, -1],
  ] as const) {
    const p = stage.sample(s)
    const q = stage.site(s, side * (reach(p, side) + 1.4))
    const at = { ...q, y: q.p.y + 0.1 }
    stage.stand(at, (b, far) => globes(b, far, '#7a3fa8'))
    stage.lamp(at, '#ffc877', 13, 1, 4.8)
  }
  for (const [i, s] of [1126, 1160, 1208].entries()) {
    const p = stage.sample(s)
    const l = off(p, -16.5, 8.5)
    const r = off(p, 16.5, 8.5)
    const [near, far] = stage.plot.at(s)
    stringLights(near, l, r, {
      sag: 1.2,
      n: 24,
      colors: [PINK, BUTTER, CYAN],
      size: 0.28,
    })
    stringLights(far, l, r, { sag: 1.2, n: 6, colors: [BUTTER], size: 0.4 })
    if (i === 2)
      bunting(near, off(p, -16, 6.8), off(p, 16, 6.8), { n: 20, size: 0.7 })
    stage.plot.both(s, (b) => {
      for (const e of [l, r]) {
        b.kind = MAT.gloss
        b.tube(
          WHITE,
          e[0],
          e[1] - 9,
          e[2],
          0.2,
          e[0],
          e[1] + 0.4,
          e[2],
          0.12,
          5,
        )
        b.kind = MAT.plain
      }
    })
  }
  for (const [i, [s, lat]] of (
    [
      [1118, -19],
      [1142, -27],
      [1180, 18],
      [1206, 17.5],
      [1190, -31],
    ] as const
  ).entries()) {
    const at = stage.site(s, lat)
    stage.stand(at, (b, far) => palm(b, far, 11 + i, i + 21, 1.1))
  }
}

export function pike(stage: Stage) {
  wheelStand(stage)
  backbox(stage)
  table(stage)
  arcade(stage)
  paddock(stage)
  stage.signs.add(
    'NO TILTING THE STREET',
    'warn',
    ...sideOf(stage, 1124, 13.6, 3.4),
    9,
    1.6,
  )
}

export { lathe }
