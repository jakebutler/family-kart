// Baggage Claim: an X-ray machine to drive through, and a round hall with two
// belts that climb about a tower of very large suitcases.
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { at } from '../../../../gp/track'
import { type Bag, ease, hash, ink as tint, KIND } from '../../mesh'
import { person } from '../../people'
import { ball, hoop, lathe, pipe } from '../../shapes'
import type { Site, Stage } from '../../stage'
import { across, between, C, type Corner, loft } from './draw'
import { FIELD } from './ground'
import { luggage } from './luggage'
import { FLEET, parked } from './planes'
import { guard, halfway, IN, OUT, screens } from './scanner'
import { otto, sticker } from './things'

const TAU = Math.PI * 2
const FLOOR = 12.5
/** Radius of the hall, and how high its roof begins. */
/** How much wider the road is than the 26 m that all this was drawn for. */
const MORE = S.reel - 26
const R = 46 + MORE
const EAVES = 31

const BOARD = {
  slim: true,
  back: '#141a24',
  edge: '#141a24',
  ink: '#ffb52e',
  bare: true,
  lit: true,
}
const SIGN = { back: '#ffc42e', edge: '#262b34', ink: '#262b34', lit: true }

/** Middle of the carousel. */
export function hub(stage: Stage) {
  const p = between(stage, (S.xray + S.carousel) / 2)
  const r = S.reel
  return { x: p.x - p.nx * r, z: p.z - p.nz * r }
}

/** A place in the hall: an angle from the east, clockwise, and a radius. */
function spot(stage: Stage, a: number, r: number, y = FLOOR): Site {
  const c = hub(stage)
  const [x, z] = [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r]
  const s = (S.xray + S.carousel) / 2
  // Its front, +z, looks to the middle.
  return { x, y, z, yaw: a + Math.PI / 2, s, p: between(stage, s) }
}

/** The way in and the way out are on one side. */
const OPEN: [number, number] = [1.86, 2.86]
const shut = (a: number) => {
  const q = ((a % TAU) + TAU) % TAU
  return q < OPEN[0] || q > OPEN[1]
}

// ---- The X-ray machine --------------------------------------------------------

/** Bones of whatever was in the bag: drawn on the screens beside the tunnel. */
function scan(n: number) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#06303f')
    g.addColorStop(1, '#041a2c')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    const ink = ['#9df3ff', '#b6ffd8', '#ffd9a0'][n % 3]
    ctx.strokeStyle = ink
    ctx.fillStyle = ink
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.shadowColor = ink
    ctx.shadowBlur = 14
    const line = (width: number, ...p: number[]) => {
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(p[0] * w, p[1] * h)
      for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i] * w, p[i + 1] * h)
      ctx.stroke()
    }
    const bone = (x0: number, y0: number, x1: number, y1: number, t = 9) => {
      line(t, x0, y0, x1, y1)
      for (const [x, y] of [
        [x0, y0],
        [x1, y1],
      ]) {
        ctx.beginPath()
        ctx.arc(x * w, y * h, t * 0.9, 0, TAU)
        ctx.fill()
      }
    }
    const ring = (x: number, y: number, r: number, t: number) => {
      ctx.lineWidth = t
      ctx.beginPath()
      ctx.arc(x * w, y * h, r * w, 0, TAU)
      ctx.stroke()
    }
    // The case round it all.
    ctx.globalAlpha = 0.4
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.roundRect(w * 0.1, h * 0.16, w * 0.8, h * 0.7, 40)
    ctx.stroke()
    ctx.globalAlpha = 1
    if (n === 0) {
      // A rubber duck, a banana and a whole trombone.
      ring(0.3, 0.6, 0.09, 8)
      ring(0.36, 0.4, 0.05, 8)
      line(8, 0.41, 0.42, 0.46, 0.44)
      line(10, 0.52, 0.32, 0.6, 0.46, 0.72, 0.5, 0.82, 0.42)
      line(7, 0.5, 0.72, 0.82, 0.72, 0.82, 0.62, 0.56, 0.62)
    } else if (n === 1) {
      // A fish, half a sandwich and a cat who should not be there.
      line(8, 0.18, 0.4, 0.44, 0.4)
      for (let i = 0; i < 6; i++)
        line(5, 0.2 + i * 0.035, 0.3, 0.2 + i * 0.035, 0.5)
      ring(0.47, 0.4, 0.03, 7)
      ring(0.66, 0.42, 0.075, 8)
      line(7, 0.6, 0.32, 0.61, 0.18, 0.66, 0.27, 0.71, 0.18, 0.72, 0.32)
      bone(0.62, 0.56, 0.58, 0.8)
      bone(0.72, 0.56, 0.76, 0.8)
      line(7, 0.66, 0.54, 0.66, 0.78)
      for (let i = 0; i < 4; i++)
        line(5, 0.61, 0.58 + i * 0.05, 0.72, 0.58 + i * 0.05)
    } else {
      // Grandpa's teeth, a clock and somebody's homework.
      ring(0.28, 0.48, 0.1, 9)
      line(7, 0.28, 0.48, 0.28, 0.34)
      line(7, 0.28, 0.48, 0.35, 0.52)
      for (const y of [0.42, 0.56]) {
        line(8, 0.48, y, 0.55, y + (y < 0.5 ? 0.05 : -0.02), 0.62, y)
        for (let i = 0; i < 5; i++)
          line(
            9,
            0.49 + i * 0.03,
            y + 0.02,
            0.49 + i * 0.03,
            y + (y < 0.5 ? 0.08 : -0.06),
          )
      }
      line(6, 0.7, 0.3, 0.84, 0.3, 0.84, 0.72, 0.7, 0.72, 0.7, 0.3)
      for (let i = 0; i < 4; i++)
        line(4, 0.73, 0.4 + i * 0.08, 0.81, 0.4 + i * 0.08)
    }
    ctx.shadowBlur = 0
    ctx.font = '900 44px "Barlow Condensed", Impact, sans-serif'
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.fillText(
      ['ALL FINE', 'IS THAT A CAT?', 'NICE TEETH'][n],
      w / 2,
      h * 0.97,
    )
  }
}

function* xray(stage: Stage) {
  const s0 = IN
  const s1 = OUT
  const half = (s: number) => halfway(stage, s)
  const top = 5.1
  const inside = (s: number): Corner[] => {
    const w = half(s)
    const n = 5
    const turn = (sx: number) =>
      Array.from({ length: n + 1 }, (_, i): Corner => {
        const a = (i / n) * (Math.PI / 2)
        return [
          sx * (w - 1.2 + Math.cos(a) * 1.2),
          top - 1.2 + Math.sin(a) * 1.2,
        ]
      })
    return [[w, 0], ...turn(1), ...turn(-1).reverse(), [-w, 0]]
  }
  // Dark walls, with rings of blue light that pass one after another.
  loft(
    stage,
    s0,
    s1,
    1,
    inside,
    (i, k) => {
      const lit = k % 6 === 1
      if (lit) return { color: '#35c8ff', glow: 1 }
      return {
        color: i === 0 || i === 12 ? '#0d1626' : '#0a111e',
        kind: KIND.rubber,
      }
    },
    { far: false },
  )
  loft(stage, s0, s1, 4, inside, () => ({ color: '#0d2438', glow: 0.1 }), {
    near: false,
  })
  // The housing: white, rounded, and much too proud of itself.
  const shell = (s: number): Corner[] => {
    const w = half(s) + 0.9
    const n = 6
    const turn = (sx: number) =>
      Array.from({ length: n + 1 }, (_, i): Corner => {
        const a = (i / n) * (Math.PI / 2)
        return [
          sx * (w - 1.8 + Math.cos(a) * 1.8),
          top - 1.1 + Math.sin(a) * 1.8,
        ]
      })
    return [[-w, -0.4], ...turn(-1), ...turn(1).reverse(), [w, -0.4]]
  }
  loft(stage, s0, s1, 2, shell, (i, k) => ({
    color: k % 6 === 0 ? C.teal : i === 0 || i === 14 ? '#dfe6ea' : '#f4f6f7',
    kind: KIND.gloss,
  }))
  // Every second ring lights the road below it.
  for (let s = s0 + 1.5; s < s1; s += 6)
    stage.lamp(between(stage, s), '#22c8ff', 9, 2.6, 3.6)
  yield 'tunnel'
  yield* screens(stage)
  guard(stage)
  yield 'guard'
  for (const [s, front] of [
    [s0, true],
    [s1, false],
  ] as const) {
    const w = half(s)
    const p = between(stage, s)
    stage.stand({ x: p.x, y: p.y, z: p.z, yaw: p.yaw, s, p }, (b, far) => {
      b.kind = KIND.gloss
      const z = front ? 0 : 0
      const lip = [...inside(s)].map(
        ([x, y]) => [x * 1.04, y * 1.04, z] as const,
      )
      pipe(b, C.yellow, lip, 0.42, far ? 6 : 12)
      // Lead curtains, short enough for a helmet to pass under.
      b.kind = KIND.rubber
      const n = far ? 8 : 26
      b.sway = 0.35
      for (let i = 0; i < n; i++) {
        const x = -w + 0.6 + ((w * 2 - 1.2) * i) / (n - 1)
        b.phase = hash(i * 3.3)
        b.box(
          i % 2 ? '#2b313b' : '#39424f',
          x,
          top - 0.6,
          0,
          (w * 2) / n - 0.05,
          1.5,
          0.08,
        )
      }
      b.sway = 0
      b.kind = KIND.plain
      if (!front) return
      welcome(b, far, w, lip)
      // Lamps that go red when they see something they like.
      for (const sx of [-1, 1])
        for (let i = 0; i < 3; i++) {
          b.glow = 1
          ball(
            b,
            ['#ff4636', '#ffc42e', '#4dff7a'][i],
            sx * (w + 1.5),
            3.6 - i * 0.8,
            0.4,
            0.26,
            0.26,
            12,
            8,
          )
          b.glow = 0
        }
    })
  }
  const p = between(stage, s0)
  const at = (up: number) =>
    [p.x - p.tx * OUTSIDE, p.y + up, p.z - p.tz * OUTSIDE, p.yaw] as const
  stage.signs.add(
    'X-RAY: SMILE WITH ALL YOUR BONES',
    { ...SIGN, back: '#0d2438', edge: '#35c8ff', ink: '#bff0ff' },
    ...at(6.95),
    14.6,
    2.4,
  )
  for (const back of [3, 7.5])
    for (const lat of [-5.5, 5.5])
      stage.lamp(across(stage, s0 - back, lat, 4.6), '#ffe2b0', 11, 1.5, 0)
  yield 'ends'
  // Screens stand beside the belt at the far end, and a guard who has seen it all.
  for (let i = 0; i < 3; i++) {
    const s = S.hall - 13 + i * 5
    const q = between(stage, s)
    const lat = 13.2
    const x = q.x - q.nx * lat
    const z = q.z - q.nz * lat
    const yaw = q.yaw - 0.35
    // Half as fine up and down as across, to save room.
    const squat = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      ctx.save()
      ctx.scale(1, 0.5)
      scan(i)(ctx, w, h * 2)
      ctx.restore()
    }
    stage.signs.picture(`scan${i}`, 2, squat, x, q.y + 4, z, yaw, 4.2, 4.2, {
      lit: true,
    })
    stage.stand({ x, y: q.y, z, yaw, s, p: q }, (b, far) => {
      b.kind = KIND.gloss
      b.box('#20262f', 0, 4, -0.24, 4.6, 4.6, 0.4)
      b.box('#f4f6f7', 0, 0.9, -0.3, 3, 1.8, 1.4)
      b.box(C.teal, 0, 1.84, -0.3, 3.2, 0.14, 1.6)
      b.kind = KIND.plain
      if (far) return
      if (i === 1) {
        person(b, 40, {
          x: 2.6,
          z: 1,
          turn: -0.8,
          who: 'dad',
          shirt: '#24406b',
          hair: '#24406b',
        })
        otto(b, far, 1.4, 0, 1.6, 0.8)
      }
    })
  }
}

/** Metres that the floor of the gate reaches out over the mouth. */
const OUTSIDE = 11.4

/**
 * The mouth of the machine, `w` metres to each side: bulbs all round it, a
 * ceiling of lamps above the last metres of road, and belts on both sides where
 * bags queue up to be looked through.
 */
function welcome(
  b: Bag,
  far: boolean,
  w: number,
  lip: readonly (readonly [number, number, number])[],
) {
  // Bulbs, at even distances along the arch.
  b.kind = KIND.plain
  const lamps = far ? 13 : 37
  const legs = lip.slice(1).map((q, i) => {
    const [x, y] = lip[i]
    return Math.hypot(q[0] - x, q[1] - y)
  })
  const all = legs.reduce((a, c) => a + c, 0)
  for (let i = 0; i < lamps; i++) {
    let way = (all * (i + 0.5)) / lamps
    let k = 0
    while (k < legs.length - 1 && way > legs[k]) way -= legs[k++]
    const u = way / legs[k]
    const [x, y] = [0, 1].map(
      (o) => lip[k][o] + (lip[k + 1][o] - lip[k][o]) * u,
    )
    b.glow = 1
    ball(b, i % 2 ? '#fff3c8' : '#5fe3ff', x, y, 0.46, 0.17, 0.17, 10, 7)
    b.glow = 0
  }
  // The ceiling: a grid of lit panels, with an arrow of light that leads in.
  const ceil = 5.86
  for (let row = 0; row < 5; row++) {
    const z = 1.2 + row * 2
    b.kind = KIND.metal
    b.box(row % 2 ? C.teal : C.orange, 0, ceil, z + 0.95, w * 2 + 5, 0.16, 0.3)
    b.kind = KIND.plain
    for (let i = -3; i <= 3; i++) {
      b.glow = i ? 0.75 : 1
      b.box(
        i ? '#fff0d2' : '#5fe3ff',
        i * ((w * 2 + 3) / 7),
        ceil + 0.02,
        z,
        i ? 2.2 : 1.1,
        0.1,
        1.1,
      )
      b.glow = 0
    }
  }
  for (const s of [-1, 1]) {
    const x = s * (w + 3.7)
    // A hatch of its own for luggage, in a wall with stripes.
    b.kind = KIND.gloss
    b.box('#f4f6f7', x, 2.9, -0.5, 4, 5.8, 1)
    for (let i = 0; i < 4; i++)
      b.box(i % 2 ? C.orange : C.teal, x, 4.3 + i * 0.4, 0.03, 4.02, 0.34, 0.06)
    b.box('#20262f', x, 2.2, 0.03, 3, 2.5, 0.06)
    b.kind = KIND.rubber
    for (let i = 0; i < 7; i++)
      b.box(
        i % 2 ? '#2b313b' : '#39424f',
        x - 1.28 + i * 0.427,
        2.35,
        0.12,
        0.39,
        2.2,
        0.05,
      )
    // The belt, and who waits on it.
    b.box('#20262f', x, 0.9, 5, 2.7, 0.2, 10)
    b.kind = KIND.steel
    for (const e of [-1, 1])
      b.box('#c9d3de', x + e * 1.45, 0.86, 5, 0.2, 0.42, 10)
    b.kind = KIND.gloss
    b.box(s < 0 ? C.teal : C.orange, x, 0.4, 5, 2.4, 0.8, 9.6)
    if (far) {
      b.box('#e5382f', x, 1.8, 3, 1.6, 1.5, 1)
      b.box('#2f7fd0', x, 1.8, 6.6, 1.6, 1.5, 1)
      continue
    }
    for (let i = 0; i < 4; i++) {
      const from = b.pos.length
      luggage(b, far, i + (s > 0 ? 4 : 0), 1.25)
      const turn = (hash(i * 3.1 + s) - 0.5) * 1.1
      const [c, n] = [Math.cos(turn), Math.sin(turn)]
      const z = 1.6 + i * 2.3
      b.rework(from, (v) =>
        v.set(v.x * c + v.z * n + x, v.y + 1, v.z * c - v.x * n + z),
      )
    }
    b.kind = KIND.plain
  }
}

// ---- The hall --------------------------------------------------------------

/** One suitcase as tall as a house, with a sticker of the town it is from. */
function giant(b: Bag, far: boolean, k: number) {
  const tone = ['#2f7fd0', '#e5382f', '#1fa7a0', '#ff8b3d', '#7a55c4'][k]
  const pale = ['#4a95e0', '#f0554c', '#33bdb5', '#ffa35c', '#9270d6'][k]
  const w = 7.4
  const h = 9.6
  const d = 3.4
  b.kind = KIND.gloss
  b.bevel = 0.5
  b.box(tone, 0, h / 2 + 0.7, 0, w, h, d)
  b.bevel = undefined
  if (!far)
    for (let i = 0; i < 7; i++) {
      const x = -w / 2 + 0.9 + (i * (w - 1.8)) / 6
      b.box(pale, x, h / 2 + 0.7, 0, 0.36, h - 1.4, d + 0.2)
    }
  b.kind = KIND.steel
  b.box('#dfe5ec', 0, h / 2 + 0.7, -0.4, w + 0.14, h + 0.14, 0.24)
  for (const x of [-1.2, 1.2])
    b.tube('#aab4c1', x, h + 0.6, 0, 0.14, x, h + 2.8, 0, 0.14, far ? 6 : 12)
  b.kind = KIND.rubber
  b.tube('#20262f', -1.6, h + 2.8, 0, 0.3, 1.6, h + 2.8, 0, 0.3, far ? 6 : 14)
  for (const x of [-2.8, 2.8])
    b.tube(
      '#20262f',
      x - 0.3,
      0.5,
      d / 2 - 0.5,
      0.55,
      x + 0.3,
      0.5,
      d / 2 - 0.5,
      0.55,
      far ? 8 : 20,
    )
  b.kind = KIND.plain
  sticker(b, k, 0, 6.8, d / 2 + 0.12, 4.6, [0.08, -0.1, 0.06, -0.05, 0.1][k])
  if (far) return
  // Smaller ones, from trips that nobody remembers.
  sticker(b, k + 2, -2.4, 2.2, d / 2 + 0.12, 1.5, 0.3)
  sticker(b, k + 3, 2.5, 2, d / 2 + 0.12, 1.4, -0.25)
}

const TOWNS = [
  'SNOQUALMIE',
  'LINDSAY',
  'SAN FRANCISCO',
  'LONG BEACH',
  'MURRIETA',
]

function* middle(stage: Stage) {
  const c = spot(stage, 0, 0)
  stage.stand({ ...c, yaw: 0 }, (b, far) => {
    const n = far ? 24 : 72
    b.kind = KIND.gloss
    // A round island with a bench, and a drum that everything stands on.
    lathe(
      b,
      (r) => (r === 1 ? C.orange : r < 4 ? '#f4efe2' : C.teal),
      0,
      -0.4,
      0,
      [
        [13.4 + MORE, 0],
        [13.4 + MORE, 1.2],
        [13.2 + MORE, 1.5],
        [12.4 + MORE, 1.5],
        [12.2 + MORE, 3.4],
        [11.6 + MORE, 3.8],
        [0, 3.8],
      ],
      n,
    )
    b.kind = KIND.plain
    for (let i = 0; i < (far ? 12 : 36); i++) {
      const a = (i / (far ? 12 : 36)) * TAU
      b.glow = 1
      ball(
        b,
        i % 2 ? '#ffd98a' : '#ff9a4a',
        Math.cos(a) * (12.3 + MORE),
        2.2,
        Math.sin(a) * (12.3 + MORE),
        0.2,
        0.2,
        8,
        5,
      )
      b.glow = 0
    }
    // On the very top somebody has left a clock and a flag: base camp.
    b.kind = KIND.steel
    b.tube('#aab4c1', 0, 18, 0, 0.12, 0, 24.4, 0, 0.1, 8)
    b.kind = KIND.fabric
    b.sway = 0.5
    b.box(C.orange, 1.3, 23.6, 0, 2.5, 1.5, 0.06)
    b.sway = 0
    b.kind = KIND.plain
  })
  yield 'island'
  // What is on the drum behind the five: more of it, up to the roof.
  const pile = (b: Bag, far: boolean, part: number) => {
    const count = far ? 20 : 74
    for (let i = part; i < count; i += 4) {
      const u = i / count
      const a = i * 2.399
      const r = (7.4 + MORE) * (1 - u) ** 0.8
      const from = b.pos.length
      luggage(b, far, i * 7 + 1, 2.6 - u * 0.8)
      const turn = hash(i * 3.3) * TAU
      const lean = (hash(i * 5.1) - 0.5) * 0.7
      const [x, y, z] = [Math.cos(a) * r, 3.3 + u * 15.5, Math.sin(a) * r]
      b.rework(from, (v) => {
        const vy = v.y * Math.cos(lean) - v.x * Math.sin(lean)
        const vx = v.x * Math.cos(lean) + v.y * Math.sin(lean)
        const cs = Math.cos(turn)
        const sn = Math.sin(turn)
        v.set(x + vx * cs + v.z * sn, y + vy, z - vx * sn + v.z * cs)
      })
    }
    b.kind = KIND.plain
  }
  for (let part = 0; part < 4; part++) {
    stage.stand({ ...c, yaw: 0 }, (b, far) => pile(b, far, part))
    yield 'heap'
  }
  for (let k = 0; k < 5; k++) {
    // Their fronts look outward, to whoever drives round them.
    const a = Math.PI * 1.02 + (k / 5) * TAU
    const at = spot(stage, a, 10.4 + MORE, FLOOR + 3.3)
    stage.stand(at, (b, far) => giant(b, far, k), 1, Math.PI)
    const front = spot(stage, a, 12.36 + MORE, FLOOR + 3.3 + 1.1)
    stage.signs.add(
      TOWNS[k],
      {
        slim: true,
        back: '#fff8ea',
        edge: C.orange,
        ink: '#262b34',
        lit: true,
      },
      front.x,
      front.y - 1.6,
      front.z,
      front.yaw + Math.PI,
      7,
      1.25,
    )
    if (k % 2) yield 'giant'
  }
}

/** The back of the carousel: steel, a bumper of rubber, and bags that wait. */
function* divider(stage: Stage) {
  const block = (stage.track.blocks ?? []).find((o) => o.look === 'divider')
  if (!block) return
  const { s0, s1 } = block
  const shape = (s: number): Corner[] => {
    const u = ease(s0, s0 + 4, s) * (1 - ease(s1 - 4, s1, s))
    const w = 0.3 + u
    const h = 0.35 + u * 0.75
    return [
      [-w - 0.1, -0.2],
      [-w, h * 0.45],
      [-w + 0.08, h * 0.8],
      [-w * 0.72, h],
      [w * 0.72, h],
      [w - 0.08, h * 0.8],
      [w, h * 0.45],
      [w + 0.1, -0.2],
    ]
  }
  const tones = [
    C.orange,
    '#20262f',
    '#c4ccd6',
    '#8b96a5',
    '#c4ccd6',
    '#20262f',
    C.orange,
  ]
  loft(stage, s0, s1, 1.4, shape, (i, k) => ({
    color: i === 0 || i === 6 ? (k % 2 ? '#fff3dc' : C.orange) : tones[i],
    kind: i === 1 || i === 5 ? KIND.rubber : i === 3 ? KIND.steel : KIND.gloss,
    glow: i === 0 || i === 6 ? 0.12 : 0,
  }))
  yield 'divider'
  let n = 0
  for (let s = s0 + 5; s < s1 - 4; s += 4.4) {
    n++
    const p = between(stage, s)
    stage.stand(
      { x: p.x, y: p.y + 1.08, z: p.z, yaw: p.yaw, s, p },
      (b, far) => luggage(b, far, n * 5 + 2, 0.9 + hash(n) * 0.3),
      1,
      (hash(n * 3) - 0.5) * 1.6,
    )
  }
  // Who takes which belt is told by two lamps on the nose of it.
  const p = between(stage, s0 - 0.6)
  stage.stand({ x: p.x, y: p.y, z: p.z, yaw: p.yaw, s: s0, p }, (b, far) => {
    b.kind = KIND.rubber
    b.tube('#20262f', 0, 0, 0, 0.7, 0, 1.3, 0, 0.55, far ? 10 : 28)
    b.kind = KIND.gloss
    b.tube(C.yellow, 0, 1.3, 0, 0.5, 0, 1.5, 0, 0.5, far ? 10 : 28)
    b.glow = 1
    for (const s of [-1, 1]) {
      b.box(s < 0 ? '#ffc42e' : '#ff7a2f', s * 0.75, 2.4, 0, 1, 0.26, 0.2, {
        z: s * 0.7,
      })
      b.box(s < 0 ? '#ffc42e' : '#ff7a2f', s * 0.75, 2.05, 0, 1, 0.26, 0.2, {
        z: s * -0.7,
      })
    }
    b.glow = 0
    b.kind = KIND.steel
    b.tube('#aab4c1', 0, 1.5, 0, 0.1, 0, 2.7, 0, 0.1, 10)
    b.kind = KIND.plain
  })
  yield 'bags that wait'
}

/** What stands round the edge: columns, people, shops and very long words. */
function* sides(stage: Stage) {
  const n = 18
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.1
    if (!shut(a)) continue
    stage.stand(spot(stage, a, R), (b, far) => {
      // Trees of white steel hold up the roof, as nobody has built since 1962.
      b.kind = KIND.gloss
      const m = far ? 8 : 20
      b.tube('#f7f4ec', 0, 0, 0, 1, 0, 9, 0, 0.55, m)
      b.tube(C.orange, 0, 0, 0, 1.5, 0, 0.6, 0, 1.2, m)
      for (const s of [-1, 1])
        pipe(
          b,
          '#f7f4ec',
          [
            [0, 8.6, 0],
            [s * 0.8, 12, 0.4],
            [s * 3.2, 15.8, 1.6],
            [s * 6, 18.4, 3],
          ],
          (u) => 0.55 - 0.2 * u,
          far ? 6 : 14,
        )
      b.kind = KIND.plain
    })
  }
  yield 'columns'
  // A rail all round, with those who are still waiting for a green one.
  for (let i = 0; i < 72; i++) {
    const a = ((i + 0.5) / 72) * TAU
    if (!shut(a) || !shut(a + 0.09) || !shut(a - 0.09)) continue
    const wide = (TAU / 72) * 40
    stage.stand(spot(stage, a, 40 + MORE), (b, far) => {
      b.kind = KIND.gloss
      b.box(i % 6 < 3 ? C.teal : C.orange, 0, 0.5, 0, wide, 1, 0.24)
      b.box('#f7f4ec', 0, 1.06, 0, wide, 0.12, 0.4)
      b.kind = KIND.plain
      if (i % 5 === 4) return
      if (i % 3 === 0) {
        const from = b.pos.length
        luggage(b, far, i, 0.62)
        b.rework(from, (v) => v.set(v.x + 1.2, v.y, v.z - 1.2))
      }
      person(b, i * 3 + 5, {
        x: (hash(i) - 0.5) * 1.6,
        z: -0.9,
        turn: (hash(i * 3) - 0.5) * 0.8,
      })
    })
    if (i % 24 === 23) yield 'people'
  }
  // Behind them, a low ring of shops with awnings.
  const shops = [
    'LOST PROPERTY',
    'FOUND PROPERTY',
    'PRETZELS (LARGE)',
    'NECK PILLOWS',
    'LAYOVER LOUNGE',
    "STEVE'S HANGAR",
    "MARY'S RULES",
    'INFORMATION?',
    'QUIET ROOM!',
  ]
  shops.forEach((text, i) => {
    const a = 3.14 + 0.06 + (i / shops.length) * (TAU - 1.3)
    if (!shut(a)) return
    const at = spot(stage, a, 49 + MORE)
    stage.stand(at, (b, far) => {
      const tone = [C.teal, C.orange, '#7a55c4', C.blue, C.rust][i % 5]
      b.kind = KIND.plaster
      b.box('#f3ead6', 0, 2.6, -1.4, 10, 5.2, 3)
      b.kind = KIND.gloss
      b.glow = 0.5
      b.box('#ffe6b0', 0, 1.9, 0.12, 8.6, 2.6, 0.1)
      b.glow = 0
      b.kind = KIND.fabric
      for (let k = 0; k < (far ? 3 : 9); k++) {
        const w = 9.8 / (far ? 3 : 9)
        b.box(
          k % 2 ? '#fff8ea' : tone,
          -4.9 + w * (k + 0.5),
          3.6,
          0.8,
          w,
          0.1,
          1.8,
          { x: 0.42 },
        )
      }
      b.kind = KIND.wood
      b.box('#a5673a', 0, 0.55, 0.5, 8.8, 1.1, 0.7)
      b.kind = KIND.plain
      if (far) return
      for (let k = 0; k < 5; k++) {
        const from = b.pos.length
        luggage(b, far, i * 3 + k, 0.4)
        b.rework(from, (v) => v.set(v.x - 3.4 + k * 1.7, v.y + 1.1, v.z + 0.4))
      }
      person(b, i * 11 + 2, { x: 0.8, z: -0.1, y: 0.4 })
    })
    stage.letter(at, text, 4.6, 0.3, 8.6, 1.2, {
      slim: true,
      back: '#262b34',
      edge: '#ffc42e',
      ink: '#ffffff',
      lit: true,
    })
  })
  yield 'shops'
}

/**
 * Balconies along the outer belt, as high as the belt itself, full of people
 * who have come to fetch somebody and are not sure whom.
 */
function* balconies(stage: Stage) {
  const wide = 8.4
  let i = 0
  for (let s = S.xray + 24; s < S.carousel - 12; s += 9.6, i++) {
    const p = between(stage, s)
    const lat = -(p.leftW + 3.1)
    const y = at(stage.track, s, -p.leftW).y + 0.1
    const site = { ...across(stage, s, lat), y }
    const tone = [C.teal, C.orange, '#7a55c4', C.blue][i % 4]
    const n = i
    stage.stand(
      site,
      (b, far) => {
        const drop = y - FLOOR
        b.kind = KIND.gloss
        for (const x of [-wide / 2 + 0.5, wide / 2 - 0.5])
          b.tube(
            '#f7f4ec',
            x,
            -drop,
            -0.6,
            0.34,
            x,
            -0.3,
            0,
            0.24,
            far ? 5 : 12,
          )
        b.box('#f7f4ec', 0, -0.2, 0, wide, 0.4, 3.6)
        b.box(tone, 0, -0.2, 1.84, wide + 0.06, 0.5, 0.12)
        b.kind = KIND.carpet
        b.box('#8d3040', 0, 0.03, 0, wide - 0.2, 0.06, 3.4)
        // A step for the short ones at the back.
        b.box('#6b2638', 0, 0.26, -1.1, wide - 0.2, 0.5, 1.2)
        b.kind = KIND.steel
        b.tube(
          '#dfe5ec',
          -wide / 2,
          0.98,
          1.7,
          0.06,
          wide / 2,
          0.98,
          1.7,
          0.06,
          8,
        )
        for (let k = 0; k <= 6; k++) {
          const x = (k / 6 - 0.5) * wide
          b.tube('#dfe5ec', x, 0, 1.7, 0.04, x, 0.98, 1.7, 0.04, 6)
        }
        // Bunting along the rail.
        b.kind = KIND.fabric
        if (!far)
          for (let k = 0; k < 12; k++) {
            const x = (k / 11 - 0.5) * (wide - 0.6)
            b.phase = k * 0.4
            b.sway = 0.2
            b.tri(
              b.vert(x - 0.24, 0.92, 1.78, tint(FLAGS[(k + n) % 5])),
              b.vert(x, 0.42, 1.78, tint(FLAGS[(k + n) % 5])),
              b.vert(x + 0.24, 0.92, 1.78, tint(FLAGS[(k + n) % 5])),
            )
            b.sway = 0
          }
        b.kind = KIND.plain
        const from = b.pos.length
        luggage(b, far, n * 5 + 1, 0.55)
        b.rework(from, (v) => v.set(v.x + 3.3, v.y + 0.06, v.z + 0.7))
        for (let k = 0; k < 6; k++)
          person(b, n * 31 + k * 7, {
            x: -3.4 + k * 1.1 + (hash(n + k * 3) - 0.5) * 0.4,
            z: 0.6 + (hash(n * 2 + k) - 0.5) * 0.5,
            y: 0.06,
            turn: (hash(k + n * 5) - 0.5) * 0.7,
          })
        for (let k = 0; k < 6; k++)
          person(b, n * 17 + k * 5 + 3, {
            x: -3.5 + k * 1.35,
            z: -1.05,
            y: 0.51,
            turn: (hash(k * 3 + n) - 0.5) * 0.6,
          })
        if (far) return
        // Balloons for whoever it is.
        b.kind = KIND.gloss
        for (let k = 0; k < 4; k++) {
          const x = -3.6 + k * 0.42 + n * 0.1
          const h = 3.1 + hash(k + n * 3) * 0.9
          b.sway = 0.5
          b.phase = k * 0.7 + n
          b.tube(
            '#ffffff',
            -3 + n * 0.1,
            1.3,
            0.7,
            0.012,
            x,
            h - 0.4,
            0.7,
            0.012,
            3,
          )
          ball(
            b,
            FLAGS[(k + n) % 5],
            x,
            h,
            0.7 + (k % 2) * 0.4,
            0.36,
            0.44,
            16,
            12,
          )
          b.sway = 0
        }
        b.kind = KIND.plain
      },
      1,
      -Math.PI / 2,
    )
    if (i % 4 === 3) yield 'balconies'
  }
}
const FLAGS = ['#ff7a2f', '#ffc42e', '#1fa7a0', '#ff6fa0', '#2f7fd0']

/** Which plane stands at each gate, and at which angle from the hall. */
const GATES = [
  [-2.2, 1],
  [-1.5, 2],
  [-0.8, 6],
  [-0.1, 4],
  [0.6, 3],
] as const

/** The bridge from the hall to the door of a plane, on wheels. */
function bridge(b: Bag, far: boolean, tone: string, text: number) {
  b.kind = KIND.gloss
  // A house at the hall's end, three sleeves, and a hood at the plane's.
  b.box('#f7f4ec', 0, 3.4, -3, 4.6, 6.8, 5)
  b.box(tone, 0, 7, -3, 5, 0.5, 5.4)
  for (let i = 0; i < 3; i++) {
    const w = 3.5 - i * 0.3
    const z = -8.2 - i * 5.6
    b.box('#e9edf0', 0, 5, z, w, 3.1 - i * 0.2, 5.8)
    b.box(tone, 0, 3.4 + i * 0.1, z, w + 0.1, 0.36, 5.8)
    b.glow = 0.7
    b.box('#ffe2a8', 0, 5.3, z, w + 0.06, 0.8, 4.6)
    b.glow = 0
    if (far) continue
    b.box('#aab4c1', 0, 5, z - 2.9, w + 0.24, 3.4 - i * 0.2, 0.2)
    // Bars of its windows.
    for (let k = 0; k < 5; k++)
      b.box('#e9edf0', 0, 5.3, z - 2 + k, w + 0.12, 0.9, 0.16)
  }
  b.kind = KIND.rubber
  for (let i = 0; i < (far ? 1 : 4); i++)
    b.box(
      '#39414d',
      0,
      5 - i * 0.02,
      -25.2 - i * 0.4,
      3.3 - i * 0.12,
      3.4,
      0.26,
    )
  b.kind = KIND.metal
  for (const x of [-1.1, 1.1]) {
    b.tube('#8b96a5', x, 0.9, -21, 0.2, x, 4, -21, 0.2, far ? 5 : 12)
    b.tube(
      '#20242c',
      x - 0.4,
      0.6,
      -21,
      0.6,
      x + 0.4,
      0.6,
      -21,
      0.6,
      far ? 8 : 20,
    )
  }
  b.box(C.yellow, 0, 1, -21, 2.8, 0.5, 0.7)
  b.kind = KIND.plain
  // Whoever is late runs along it.
  if (!far) person(b, text * 7 + 3, { x: 3.4, z: -5, who: 'runner' })
}

/** Carts of bags, cones, and the one who waves planes in. */
function handlers(b: Bag, far: boolean, seed: number) {
  for (let i = 0; i < 3; i++) {
    const z = i * 3.6
    b.kind = KIND.gloss
    b.box(
      [C.orange, C.teal, C.yellow][(i + seed) % 3],
      0,
      0.75,
      z,
      1.9,
      0.24,
      3,
    )
    b.kind = KIND.rubber
    for (const x of [-0.8, 0.8])
      for (const w of [-1, 1])
        b.tube(
          '#20242c',
          x - 0.1,
          0.36,
          z + w,
          0.36,
          x + 0.1,
          0.36,
          z + w,
          0.36,
          far ? 6 : 14,
        )
    b.kind = KIND.metal
    if (!far) b.tube('#7f8997', 0, 0.6, z + 1.5, 0.06, 0, 0.6, z + 2.1, 0.06, 6)
    for (let k = 0; k < (far ? 2 : 5); k++) {
      const from = b.pos.length
      luggage(b, far, seed * 7 + i * 5 + k, 0.62)
      b.rework(from, (v) =>
        v.set(
          v.x + ((k % 2) - 0.5) * 0.9,
          v.y + 0.87 + (k > 3 ? 0.9 : 0),
          v.z + z - 1 + (k >> 1) * 0.95,
        ),
      )
    }
  }
  b.kind = KIND.plain
  person(b, seed * 5 + 1, { x: 2.2, z: 2, shirt: '#ffc42e', turn: 0.4 })
  if (far) return
  for (let i = 0; i < 4; i++) {
    b.cone(C.orange, 3.4 + i * 1.9, 0, 5.4, 0.36, 0.9, 12)
    b.tube(
      '#ffffff',
      3.4 + i * 1.9,
      0.36,
      5.4,
      0.25,
      3.4 + i * 1.9,
      0.56,
      5.4,
      0.18,
      12,
    )
  }
}

/** Behind the shops a wall of windows, and planes at their gates beyond it. */
function* gates(stage: Stage) {
  const r = 57 + MORE
  const n = 44
  const wide = (TAU / n) * r
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU
    if (!shut(a) || !shut(a + 0.1) || !shut(a - 0.1)) continue
    stage.stand(spot(stage, a, r), (b, far) => {
      b.kind = KIND.gloss
      b.tube(
        '#f7f4ec',
        -wide / 2,
        0,
        0,
        0.34,
        -wide / 2,
        13,
        0,
        0.26,
        far ? 5 : 12,
      )
      b.box(C.orange, 0, 0.5, 0, wide, 1, 0.5)
      b.box('#f7f4ec', 0, 13.2, 0, wide + 0.2, 0.8, 1.1)
      b.box(i % 2 ? C.teal : C.orange, 0, 14, 0, wide + 0.2, 0.7, 1.5)
      if (far) return
      b.kind = KIND.metal
      for (const y of [4.4, 8.6]) b.box('#d5dbe2', 0, y, 0, wide, 0.16, 0.2)
      b.box('#d5dbe2', 0, 7, 0, 0.14, 12, 0.18)
      b.kind = KIND.plain
    })
  }
  yield 'windows'
  for (const [i, [a, plane]] of GATES.entries()) {
    const tone = [C.teal, C.red, C.yellow, C.orange, '#7a55c4'][i]
    const out = spot(stage, a, r + 1.4)
    stage.stand(
      spot(stage, a + 0.03, r + 28, FIELD - 0.7),
      (b, far) => parked(b, far, FLEET[plane % FLEET.length]),
      0.92,
      Math.PI,
    )
    // The bridge comes to the door on the left, behind the nose.
    stage.stand(
      spot(stage, a - 0.075, r + 1.4, FIELD - 0.7),
      (b, far) => bridge(b, far, tone, i),
      1,
      0.14,
    )
    stage.stand(
      spot(stage, a + 0.19, r + 13, FIELD - 0.7),
      (b, far) => handlers(b, far, i),
      1,
      1.2 + i,
    )
    stage.letter(
      { ...out, y: FLOOR + 10.4, yaw: out.yaw },
      `GATE ${i + 1}`,
      0,
      -0.9,
      4.4,
      1.5,
      {
        slim: true,
        back: C.yellow,
        edge: '#262b34',
        ink: '#262b34',
        lit: true,
      },
    )
    yield 'gate'
  }
}

/** A roof like a flower: white petals with the sky between them. */
function* roof(stage: Stage) {
  const c = spot(stage, 0, 0, 0)
  const curve: Corner[] = [
    [R + 5, EAVES - 0.6],
    [R - 2, EAVES + 1.6],
    [36 + MORE, EAVES + 5],
    [24 + MORE, EAVES + 8.4],
    [13, EAVES + 10.4],
    [6, EAVES + 11],
  ]
  const petals = 16
  for (let i = 0; i < petals; i++) {
    const a0 = (i / petals) * TAU
    const wide = (TAU / petals) * 0.66
    stage.stand({ ...c, yaw: 0 }, (b, far) => {
      const n = far ? 2 : 5
      const at = (r: number, y: number, k: number, lift: number) => {
        const u = k / n
        // Petals bulge a little and are round at their ends.
        const a = a0 + (u - 0.5) * wide * (r > R ? 0.7 : 1)
        const hump = Math.sin(u * Math.PI) * 0.9
        return [Math.cos(a) * r, y + hump + lift, Math.sin(a) * r] as const
      }
      for (let j = 0; j + 1 < curve.length; j++)
        for (let k = 0; k < n; k++) {
          const [r0, y0] = curve[j]
          const [r1, y1] = curve[j + 1]
          for (const [lift, up] of [
            [0.35, 1],
            [0, 0],
          ]) {
            const col = up
              ? '#f7f4ec'
              : j === 0
                ? C.orange
                : k === n >> 1 && !far
                  ? '#fff3d0'
                  : '#ffe9cc'
            b.kind = up ? KIND.gloss : KIND.room
            b.glow = up ? 0 : k === n >> 1 && !far ? 0.7 : 0.16
            const v = [
              at(r0, y0, k, lift),
              at(r0, y0, k + 1, lift),
              at(r1, y1, k, lift),
              at(r1, y1, k + 1, lift),
            ].map((q) => b.vert(q[0], q[1], q[2], tint(col)))
            if (up) b.quad(v[1], v[0], v[3], v[2])
            else b.quad(v[0], v[1], v[2], v[3])
          }
        }
      b.glow = 0
      b.kind = KIND.plain
    })
    if (i % 6 === 5) yield 'petals'
  }
  stage.stand({ ...c, yaw: 0 }, (b, far) => {
    b.kind = KIND.gloss
    const n = far ? 24 : 72
    for (const [r, y] of [
      [R, EAVES + 0.9],
      [30 + MORE, EAVES + 6.6],
      [6.4, EAVES + 10.8],
    ])
      hoop(b, C.teal, 0, y, 0, r, 0.4, 0.5, n)
    // Three chutes come down from the sorting office.
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5
      const path = Array.from({ length: 12 }, (_, k) => {
        const u = k / 11
        const w = a + u * 2.6
        const r = 3 + u * 5.4
        return [Math.cos(w) * r, EAVES + 10 - u * 17, Math.sin(w) * r] as const
      })
      pipe(b, [C.orange, C.yellow, C.teal][i], path, 1.25, far ? 8 : 20)
    }
    b.kind = KIND.plain
  })
  yield 'roof'
}

const LINES = [
  ['DEPARTURES', ''],
  ['SNOQUALMIE', 'ON TIME (WET)'],
  ['LINDSAY', 'DELAYED: PIE'],
  ['SAN FRANCISCO', 'SOMEWHERE IN FOG'],
  ['LONG BEACH', 'CAT ON RUNWAY'],
  ['MURRIETA', 'TOO MANY COUSINS'],
  ['ORBIT', 'GATE 7: RUN'],
]

function* boards(stage: Stage) {
  // Right in front of whoever comes out of the machine.
  const at = spot(stage, -2.15, 43.4 + MORE, FLOOR + 11)
  stage.stand(at, (b) => {
    b.kind = KIND.gloss
    b.box('#141a24', 0, 0, -0.3, 19, 11.6, 0.6)
    b.box(C.orange, 0, 6, -0.3, 19.6, 0.5, 1)
    b.box(C.orange, 0, -6, -0.3, 19.6, 0.5, 1)
    b.kind = KIND.steel
    for (const x of [-7, 7])
      b.tube('#aab4c1', x, -6, -0.4, 0.3, x, -11, -0.4, 0.36, 10)
    b.kind = KIND.plain
  })
  LINES.forEach(([to, how], i) => {
    const y = at.y + 4.5 - i * 1.5
    const put = (text: string, x: number, w: number, ink: string) =>
      stage.signs.add(
        text,
        { ...BOARD, ink },
        at.x + Math.cos(at.yaw) * x - Math.sin(at.yaw) * 0.1,
        y,
        at.z + Math.sin(at.yaw) * x + Math.cos(at.yaw) * 0.1,
        at.yaw,
        w,
        1.4,
        false,
      )
    if (!how) return put(to, 0, 12, '#ffffff')
    put(to, -4.9, 8.4, '#ffb52e')
    put(how, 4.5, 9, i === 6 ? '#ff6a4a' : '#8fe0a8')
  })
  yield 'departures'
  for (const [a, text] of [
    [-0.9, 'LOST LUGGAGE: SO ARE WE'],
    [0.5, 'UNATTENDED CHILDREN WILL BE GIVEN A TROMBONE'],
    [1.5, 'THIS WAY TO GATE 7. OR THAT WAY.'],
  ] as const) {
    const q = spot(stage, a, 43 + MORE, FLOOR + 12.6)
    stage.signs.add(text, SIGN, q.x, q.y, q.z, q.yaw, 14, 2.4)
    stage.stand(q, (b) => {
      b.kind = KIND.steel
      for (const x of [-6, 6])
        b.tube('#5b6675', x, -1, -0.3, 0.14, x, -12, -0.3, 0.16, 8)
      b.kind = KIND.plain
    })
  }
}

/** Tiles of the hall's floor, below the road that climbs round it. */
function floor(stage: Stage) {
  const c = spot(stage, 0, 0, FLOOR - 0.12)
  stage.stand({ ...c, yaw: 0 }, (b, far) => {
    b.kind = KIND.tile
    const rings = [0, 13, 20, 27, 34, 40, 46, 52].map((q) =>
      q > 20 ? q + MORE : q,
    )
    const n = far ? 24 : 72
    for (let j = 0; j + 1 < rings.length; j++)
      for (let k = 0; k < n; k++) {
        const v = (r: number, i: number) => {
          const a = (i / n) * TAU
          return b.vert(
            Math.cos(a) * r,
            0,
            Math.sin(a) * r,
            tint((j + Math.floor((k * 24) / n)) % 2 ? '#efe3cd' : '#e2cfae'),
          )
        }
        b.quad(
          v(rings[j + 1], k + 1),
          v(rings[j + 1], k),
          v(rings[j], k + 1),
          v(rings[j], k),
        )
      }
    b.kind = KIND.plain
  })
}

export function* terminal(stage: Stage) {
  floor(stage)
  yield* xray(stage)
  yield* middle(stage)
  yield* divider(stage)
  yield* sides(stage)
  yield* balconies(stage)
  yield* gates(stage)
  yield* roof(stage)
  yield* boards(stage)
  const { x, z } = hub(stage)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    stage.lamps.add(
      x + Math.cos(a) * (30 + MORE),
      FLOOR + 16,
      z + Math.sin(a) * (30 + MORE),
      '#ffe2b0',
      24,
      1.1,
    )
  }
}
