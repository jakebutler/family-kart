// The terminal: its front on Main Street, the baggage hall below the airfield,
// Gate 7 and the ramp that climbs round the control tower.
import { SEGUNDO } from '../../../../gp/courses/segundo'
import { reach } from '../../land'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, lathe, pipe, plate } from '../../shapes'
import type { Site, Stage } from '../../stage'
import {
  across,
  anywhere,
  between,
  C,
  type Corner,
  loft,
  pave,
  stripe,
} from './draw'
import { APRON, FIELD, SLAB } from './ground'
import { passenger } from './jumbo'

const [H0, H1] = SEGUNDO.hall
/** Height of the hall's ceiling. */
const CEILING = 18.3
/** Where the hall opens on the apron, and the front on Main Street. */
const EAST = 77
const FRONT = -107

const GREY = ['#5b6675', '#667180']

/** A suitcase, trunk, crate or something worse. Stands on y = 0. */
export function luggage(b: Bag, far: boolean, kind: number, size = 1) {
  const tones = [
    '#e5382f',
    '#1fa7a0',
    '#ff8b3d',
    '#2f7fd0',
    '#ef7fb2',
    '#ffc42e',
    '#7a55c4',
    '#6fbf52',
  ]
  const c = tones[kind % tones.length]
  const s = size
  const look = kind % 6
  if (look === 0 || look === 3) {
    // A shell case with ribs, on wheels.
    b.box(c, 0, 0.95 * s, 0, 1.3 * s, 1.7 * s, 0.7 * s)
    if (far) return
    for (const x of [-0.4, 0.4])
      b.box('#fff3dc', x * s, 0.95 * s, 0, 0.12 * s, 1.74 * s, 0.8 * s)
    b.box('#20262f', 0, 0.95 * s, 0, 1.36 * s, 0.1 * s, 0.76 * s)
    // Where it has been, on the back.
    for (const [x, y, t] of [
      [0.02, 1.4, 0.3],
      [-0.16, 0.5, -0.2],
    ])
      b.box(
        tones[(kind + 3) % 8],
        x * s,
        y * s,
        -0.38 * s,
        0.42 * s,
        0.42 * s,
        0.06 * s,
        { z: t },
      )
    b.box('#20262f', 0, 1.98 * s, 0, 0.7 * s, 0.1 * s, 0.1 * s)
    for (const x of [-0.3, 0.3])
      b.box('#20262f', x * s, 1.88 * s, 0, 0.08 * s, 0.26 * s, 0.08 * s)
    b.box('#fff3dc', 0.3 * s, 1.2 * s, 0.38 * s, 0.4 * s, 0.4 * s, 0.06 * s)
  } else if (look === 1) {
    // A leather case with straps and stickers from everywhere.
    b.box('#a8623a', 0, 0.62 * s, 0, 1.9 * s, 1.2 * s, 0.66 * s)
    if (far) return
    for (const x of [-0.6, 0.6])
      b.box('#6e3b24', x * s, 0.62 * s, 0, 0.18 * s, 1.24 * s, 0.72 * s)
    b.box('#6e3b24', 0, 1.32 * s, 0, 0.6 * s, 0.14 * s, 0.14 * s)
    b.box(c, -0.1 * s, 0.7 * s, 0.35 * s, 0.4 * s, 0.4 * s, 0.05 * s, {
      z: 0.3,
    })
    b.box('#ffd24a', 0.26 * s, 0.4 * s, 0.35 * s, 0.34 * s, 0.24 * s, 0.05 * s)
  } else if (look === 2) {
    // A surfboard in no bag at all.
    b.tube(c, 0, 0.1 * s, 0, 0.12 * s, 0, 1.5 * s, 0, 0.44 * s, far ? 5 : 8)
    b.tube(
      '#fff3dc',
      0,
      1.5 * s,
      0,
      0.44 * s,
      0,
      3 * s,
      0,
      0.06 * s,
      far ? 5 : 8,
    )
  } else if (look === 4) {
    // A crate that says which way is up. It is the other way up.
    b.kind = KIND.wood
    b.box('#c99554', 0, 0.75 * s, 0, 1.5 * s, 1.5 * s, 1.2 * s)
    b.box('#8f5a33', 0, 0.75 * s, 0.6 * s, 1.5 * s, 0.2 * s, 0.1 * s)
    b.kind = KIND.plain
  } else {
    // A guitar in its case.
    b.lump('#2b3145', 0, 0.6 * s, 0, 0.7 * s, 0.6 * s, 0.26 * s, 3, far ? 0 : 1)
    b.box('#2b3145', 0, 1.6 * s, 0, 0.3 * s, 1.4 * s, 0.26 * s)
    if (!far)
      b.box(c, 0, 0.7 * s, 0.24 * s, 0.4 * s, 0.4 * s, 0.1 * s, { z: 0.6 })
  }
}

// ---- The hall -----------------------------------------------------------

function ceiling(stage: Stage) {
  const wide = (s: number) => reach(between(stage, s), 1) + 0.1
  loft(
    stage,
    H0 + 1,
    H1 + 0.5,
    2,
    (s) => {
      const w = wide(s)
      return [w, 5.4, 4.2, 1, -1, -4.2, -5.4, -w].map(
        (lat) => [lat, CEILING] as Corner,
      )
    },
    (i, k) => {
      const lamp = (i === 1 || i === 5) && k % 4 < 3
      return {
        color: lamp ? '#ffeab8' : k % 4 === 3 ? '#bfe3df' : '#fff3da',
        glow: lamp ? 1 : 0.42,
        kind: lamp ? KIND.plain : KIND.room,
      }
    },
    { base: 0 },
  )
  // Beams, one for every bay.
  for (let s = H0 + 7; s < H1; s += 8) {
    const w = wide(s)
    stage.stand(across(stage, s, 0), (b, far) => {
      const y = CEILING - between(stage, s).y
      b.box(C.teal, 0, y - 0.3, 0, w * 2, 0.7, 0.5)
      if (far) return
      for (const x of [-1, 1]) {
        b.box('#0f7f7a', x * (w - 0.35), y / 2, 0, 0.6, y, 0.7)
        b.box(C.orange, x * (w - 1.4), y - 1.2, 0, 2.6, 0.36, 0.4, {
          z: x * 0.72,
        })
      }
    })
  }
  // A lining that the lamps in the ceiling reach, in panels of warm plaster.
  for (const side of [-1, 1])
    loft(
      stage,
      H0 + 1,
      H1,
      2,
      (s) => {
        const lat = side * (wide(s) - 0.4)
        const top = CEILING - between(stage, s).y
        const list = [
          [lat, 1.25],
          [lat, top * 0.4],
          [lat, top * 0.7],
          [lat, top],
        ] as Corner[]
        return side < 0 ? list.reverse() : list
      },
      (_i, k) => ({
        color: k % 4 === 3 ? '#ffe2b0' : '#fff1d6',
        glow: 0.4,
        kind: KIND.room,
      }),
    )
  // Stripes of 1974 sweep along both walls.
  const bands = [C.orange, C.yellow, C.teal, '#b8431f']
  bands.forEach((color, n) => {
    const y = (s: number, o: number) =>
      3.4 + Math.sin(s * 0.045) * 1.5 + (o + n) * 1.05
    for (const side of [-1, 1])
      loft(
        stage,
        H0 + 3,
        H1 - 3,
        4,
        (s) => {
          const lat = side * (wide(s) - 0.46)
          const list = [
            [lat, y(s, 0)],
            [lat, y(s, 0.8)],
          ] as Corner[]
          return side < 0 ? list.reverse() : list
        },
        () => ({ color, glow: 0.4, kind: KIND.room }),
      )
  })
}

/** A belt that runs overhead with cases on it, and the tubes they fall down. */
function machinery(stage: Stage) {
  loft(
    stage,
    H0 + 14,
    H1 - 12,
    4,
    (s) => {
      const up = 15.2 - between(stage, s).y
      return [
        [-3.4, up],
        [-3.4, up + 0.5],
        [-3.1, up + 0.5],
        [-3.1, up + 0.2],
        [-0.9, up + 0.2],
        [-0.9, up + 0.5],
        [-0.6, up + 0.5],
        [-0.6, up],
        [-3.4, up],
      ] as Corner[]
    },
    (i, k) => ({
      color:
        i === 3
          ? '#39404b'
          : i === 7
            ? '#8e99a4'
            : k % 2
              ? C.yellow
              : '#ffb01f',
      glow: 0.1,
    }),
  )
  for (let s = H0 + 18, i = 0; s < H1 - 14; s += 7.4, i++) {
    const p = between(stage, s)
    stage.stand(across(stage, s, -2, 15.4 - p.y), (b, far) =>
      luggage(b, far, i + 1, 0.8),
    )
    if (i % 2)
      stage.stand(across(stage, s, -2, 0), (b) => {
        for (const x of [-1.5, 1.5])
          b.box('#6b7683', x, (15.2 + CEILING) / 2 - p.y, 0, 0.12, 3.2, 0.12)
      })
  }
  // Chutes come out of the outer wall above the carousel.
  for (const [s, color] of [
    [170, C.orange],
    [186, C.yellow],
    [202, C.teal],
    [218, '#ef7fb2'],
  ] as const) {
    const p = between(stage, s)
    const lat = -(reach(p, -1) - 0.2)
    stage.stand(across(stage, s, lat), (b, far) => {
      // The bend is banked, so there is little room above its outer edge.
      const y = 17 - p.y
      pipe(
        b,
        color,
        [
          [-0.6, y, 0],
          [1.1, y - 0.2, 0],
          [2, y - 0.9, 0],
          [2.3, y - 1.8, 0],
        ],
        1.15,
        far ? 7 : 12,
      )
      b.tube('#20262f', 2.3, y - 1.82, 0, 0.95, 2.3, y - 1.84, 0, 0.95, 10)
      lathe(
        b,
        '#fff3dc',
        2.3,
        y - 2,
        0,
        [
          [1.2, 0],
          [1.3, 0.3],
        ],
        far ? 7 : 12,
      )
      if (!far)
        for (const i of [0, 1])
          luggageAt(b, 2.3, y - 3 - i * 0.1, 0, i * 2 + Math.round(s))
    })
  }
}

function luggageAt(b: Bag, x: number, y: number, z: number, kind: number) {
  const from = b.pos.length
  luggage(b, false, kind, 0.7)
  b.rework(from, (v) => {
    const { x: px, y: py } = v
    v.set(x + px * 0.8 - py * 0.6, y + py * 0.8 + px * 0.6, z + v.z)
    if (kind % 2) v.y -= 1.2
  })
}

/** People on the balcony who have come to meet somebody. */
function balcony(stage: Stage) {
  const y0 = 12.4
  for (const side of [-1, 1]) {
    const flip = (list: Corner[]) =>
      side < 0 ? list : [...list].reverse().map(([a, b]) => [-a, b] as const)
    loft(
      stage,
      122,
      156,
      4,
      (s) => {
        const w = reach(between(stage, s), side) + 0.05
        const up = y0 - between(stage, s).y
        return flip([
          [-w, up],
          [-w + 3, up],
          [-w + 3, up - 0.7],
          [-w, up - 1.5],
        ])
      },
      (i, k) => ({
        color: (side < 0 ? i === 1 : i === 1)
          ? C.orange
          : k % 2
            ? '#d9cdb6'
            : '#e2d7c1',
      }),
    )
    for (let s = 124; s < 156; s += 4) {
      const p = between(stage, s)
      const w = reach(p, side)
      const at = across(stage, s, side * (w - 1.3), y0 - p.y)
      stage.stand({ ...at, yaw: at.yaw + (side * Math.PI) / 2 }, (b, far) => {
        b.box('#a7dfe2', 0, 0.5, 1.6, 3.9, 0.9, 0.06)
        b.box(C.cream, 0, 1, 1.6, 4, 0.14, 0.2)
        for (const x of [-1.2, 0, 1.2])
          if (hash(s * 3 + x + side) > 0.2)
            passenger(b, far, x, 0, 0.4, s * 2 + x + side * 7)
        if (!far && hash(s + side * 3) > 0.5) {
          // Balloons.
          const c = ['#e5382f', '#ffc42e', '#2f7fd0'][Math.floor(s) % 3]
          b.sway = 0.2
          for (const [dx, dy] of [
            [0, 3.1],
            [0.5, 3.6],
            [-0.4, 3.7],
          ])
            ball(b, c, dx, dy, 0.2, 0.42, 0.5, 8, 5)
          b.tube('#ffffff', 0, 1.8, 0.2, 0.03, 0, 3, 0.2, 0.03, 3)
          b.sway = 0
        }
      })
    }
  }
}

/** Half the carousel's width at `s`: it has round ends. */
export const carouselHalf = (s: number) => {
  const d = Math.min(s - 164, 222 - s) / 4
  return d >= 1 ? 4 : 4 * Math.sqrt(Math.max(0.01, 1 - (1 - d) * (1 - d)))
}

/** The carousel's body: a steel skirt, a rubber belt and a hill of cases. */
export function carousel(stage: Stage) {
  loft(
    stage,
    168,
    218,
    2,
    [
      [-4, -0.2],
      [-4, 0.95],
      [-3.76, 1.1],
      [-1.68, 1.5],
      [-1.44, 2.6],
      [1.44, 2.6],
      [1.68, 1.5],
      [3.76, 1.1],
      [4, 0.95],
      [4, -0.2],
    ],
    (i, k) => {
      const row = Math.min(i, 8 - i)
      if (row === 0) return { color: k % 2 ? C.yellow : '#262b34' }
      if (row === 1) return { color: '#dfe6ea', glow: 0.1 }
      if (row === 2) return { color: k % 2 ? '#4a5462' : '#3f4855', glow: 0.1 }
      if (row === 3) return { color: C.teal, glow: 0.22 }
      return { color: '#157f7a', glow: 0.1 }
    },
  )
  for (const s of [168, 218])
    stage.stand(across(stage, s, 0), (b, far) => {
      const n = far ? 10 : 20
      b.glow = 0.1
      lathe(
        b,
        (j, k) =>
          [
            k % 2 ? C.yellow : '#262b34',
            '#dfe6ea',
            k % 2 ? '#4a5462' : '#3f4855',
            C.teal,
            C.orange,
            C.yellow,
          ][j],
        0,
        0,
        0,
        [
          [4, -0.4],
          [4, 0.95],
          [3.76, 1.1],
          [1.68, 1.5],
          [1.44, 2.58],
          [1, 2.62],
          [0.02, 2.64],
        ],
        n,
      )
    })
  // Boards on the hill say where everything is.
  for (const s of [177, 195, 213]) {
    stage.stand(across(stage, s, 0, 2.6), (b) => {
      b.box('#20262f', 0, 0.9, 0, 0.5, 1.9, 0.5)
      b.box('#20262f', 0, 2.8, 0, 6.8, 2, 0.5)
    })
  }
}

/** Rubber strips across an opening. */
function strips(
  stage: Stage,
  s: number,
  half: number,
  top: number,
  low: number,
  colors: readonly string[],
) {
  stage.stand(across(stage, s, 0), (b, far) => {
    const n = far ? 8 : 20
    for (let i = 0; i < n; i++) {
      b.phase = hash(i)
      const x = -half + ((i + 0.5) * half * 2) / n
      const y = b.pos.length
      b.box(
        colors[i % colors.length],
        x,
        (top + low) / 2 - between(stage, s).y,
        0,
        (half * 2) / n + 0.02,
        top - low,
        0.08,
      )
      // They hang from the top and swing at the foot.
      void y
    }
  })
}

/** The arch of the scanner. What it sees appears on the screen above. */
function scanner(stage: Stage) {
  const s = 236
  stage.stand(across(stage, s, 0), (b, far) => {
    for (const x of [-1, 1]) {
      b.box('#e9eef0', x * 10.7, 3, 0, 1.4, 6, 5)
      b.box(C.teal, x * 10.7, 5.2, 0, 1.5, 0.5, 5.1)
      b.glow = 1
      b.box('#6dff9c', x * 9.96, 3, 1.4, 0.1, 5, 0.3)
      b.box('#6dff9c', x * 9.96, 3, -1.4, 0.1, 5, 0.3)
      b.glow = 0
      if (far) continue
      for (let i = 0; i < 4; i++) {
        b.glow = 1
        b.lump(
          ['#ff4636', '#ffc42e', '#4dff7a', '#4ad0ff'][i],
          x * 10.7,
          1 + i * 0.9,
          2.56,
          0.18,
          0.18,
          0.12,
          i,
        )
        b.glow = 0
      }
    }
    b.box('#e9eef0', 0, 6.5, 0, 22.8, 1, 5)
    b.box(C.teal, 0, 6.05, 0, 22.9, 0.16, 5.1)
  })
}

/** A picture of a driver and a kart, all bones. */
function xray(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#04231a'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = 'rgba(80,255,170,0.16)'
  ctx.lineWidth = 2
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }
  for (let y = 0; y < h; y += 32) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  const bone = '#a9ffd2'
  ctx.strokeStyle = bone
  ctx.fillStyle = bone
  ctx.lineCap = 'round'
  const line = (width: number, ...p: number[]) => {
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(p[0], p[1])
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1])
    ctx.stroke()
  }
  const cx = w * 0.4
  // The kart: frame, wheels and a very small engine.
  line(9, cx - 130, h * 0.78, cx + 130, h * 0.78, cx + 172, h * 0.66)
  line(7, cx - 130, h * 0.78, cx - 146, h * 0.56, cx - 90, h * 0.56)
  for (const x of [cx - 104, cx + 104]) {
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.arc(x, h * 0.82, 30, 0, Math.PI * 2)
    ctx.stroke()
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      line(3, x, h * 0.82, x + Math.cos(a) * 28, h * 0.82 + Math.sin(a) * 28)
    }
  }
  // Skull with ears.
  ctx.beginPath()
  ctx.ellipse(cx - 6, h * 0.24, 42, 36, 0, 0, Math.PI * 2)
  ctx.fill()
  for (const s of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(cx - 6 + s * 16, h * 0.14)
    ctx.lineTo(cx - 6 + s * 44, h * 0.02)
    ctx.lineTo(cx - 6 + s * 40, h * 0.2)
    ctx.fill()
  }
  ctx.fillStyle = '#04231a'
  for (const s of [-1, 1]) {
    ctx.beginPath()
    ctx.arc(cx + 2 + s * 15, h * 0.23, 9, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 5; i++) ctx.fillRect(cx - 18 + i * 9, h * 0.32, 4, 11)
  // Spine, ribs, arms and legs.
  line(8, cx - 8, h * 0.38, cx - 20, h * 0.68)
  for (let i = 0; i < 4; i++)
    line(
      6,
      cx - 42,
      h * (0.43 + i * 0.06),
      cx - 12,
      h * (0.41 + i * 0.06),
      cx + 18,
      h * (0.44 + i * 0.06),
    )
  line(7, cx - 4, h * 0.42, cx + 44, h * 0.52, cx + 82, h * 0.44)
  line(7, cx - 18, h * 0.69, cx + 50, h * 0.62, cx + 100, h * 0.72)
  // In the boot: one banana, one sandwich, one rubber duck.
  ctx.font = '900 34px "Barlow Condensed", Impact, sans-serif'
  ctx.fillStyle = '#ffd24a'
  ctx.textAlign = 'left'
  ctx.fillText('1 DRIVER', w * 0.72, h * 0.3)
  ctx.fillText('1 BANANA', w * 0.72, h * 0.5)
  ctx.fillStyle = '#ff6a4a'
  ctx.fillText('0 TICKETS', w * 0.72, h * 0.7)
}

function hallSigns(stage: Stage) {
  const lit = (back: string, edge: string, ink: string, slim = true) => ({
    back,
    edge,
    ink,
    lit: true,
    slim,
  })
  const hung = (
    s: number,
    lat: number,
    y: number,
    text: string,
    w: number,
    h: number,
    style = lit('#ffc42e', '#262b34', '#262b34'),
  ) => {
    const p = between(stage, s)
    const at = across(stage, s, lat, y - p.y)
    stage.signs.add(text, style, at.x, at.y, at.z, at.yaw, w, h)
    stage.stand(at, (b) => {
      for (const x of [-0.35, 0.35])
        b.box(
          '#20262f',
          x * w,
          (CEILING - y) / 2,
          0,
          0.12,
          Math.max(0.1, CEILING - y),
          0.12,
        )
    })
  }
  hung(132, 4.6, 14.2, 'BAGGAGE CLAIM', 8, 2)
  hung(146, -5.6, 13.6, 'LOST LUGGAGE', 6.6, 1.6)
  hung(
    146,
    -5.6,
    11.9,
    'SO ARE WE',
    6.6,
    1.6,
    lit('#262b34', '#ffc42e', '#ffc42e'),
  )
  hung(166, 8.6, 15, 'THIS WAY IS QUICKER?', 7, 1.6)
  const board = lit('#141a24', '#141a24', '#ffb52e')
  for (const [s, text] of [
    [177, 'FLIGHT 12: UNDER A SOFA'],
    [195, 'STEVE & MARY: NOW BOARDING'],
    [213, 'FLIGHT 7: YOU ARE ON IT'],
  ] as const) {
    const at = across(stage, s - 0.35, 0, 5.4)
    stage.signs.add(text, board, at.x, at.y, at.z, at.yaw, 6.6, 1.65)
  }
  const top = across(stage, 238.6, 0, 8.6)
  stage.signs.picture('xray', 4, xray, top.x, top.y, top.z, top.yaw, 5.4, 5.4, {
    lit: true,
  })
  hung(226, 7.4, 14.6, 'SMILE FOR THE X-RAY', 6.4, 1.5)
  // The way out.
  hung(
    254,
    0,
    15.6,
    'GATE 7',
    9,
    2.4,
    lit('#d9551f', '#ffd98a', '#ffffff', false),
  )
}

// ---- Outside --------------------------------------------------------------

/** A stretch of the terminal's front, `w` metres long. +z looks out. */
function front(b: Bag, far: boolean, w: number, h: number, seed: number) {
  b.box('#e9e4d6', 0, h / 2, -7, w, h, 14)
  b.box('#fbf8ef', 0, h + 0.25, -6.6, w, 0.5, 15.6)
  // Glass between slender white fins.
  b.glow = 0.28
  b.box('#8fd0dc', 0, h * 0.52, 0.02, w - 0.6, h * 0.66, 0.1)
  b.glow = 0
  const n = Math.round(w / 3)
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + (w * i) / n
    b.box('#ffffff', x, h * 0.52, 0.3, 0.3, h * 0.98, 0.8)
    if (far || i === n) continue
    b.box('#5fa7b5', x + w / n / 2, h * 0.52, 0.08, w / n, 0.12, 0.1)
    // Travellers behind the glass.
    if (hash(seed + i) > 0.45)
      passenger(b, true, x + 1.4, 0.4, 0.05, seed * 3 + i)
  }
  b.box(C.teal, 0, 0.4, 0.2, w, 0.8, 0.5)
  // A folded canopy above the pavement.
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / n
    plate(
      b,
      i % 2 ? '#ff8b3d' : '#fff8ea',
      [
        [x - w / n / 2, h * 0.86],
        [x, h * 0.98],
        [x + w / n / 2, h * 0.86],
        [x, h * 0.93],
      ],
      3.6,
      0,
    )
  }
}

/** The way in: two fins, an arch and a very big arrow. */
function portal(stage: Stage) {
  const p = between(stage, 105)
  const at = across(stage, 105, 0)
  stage.stand(at, (b, far) => {
    const low = 12.4 - p.y - 0.6
    const top = 24 - p.y
    for (const s of [-1, 1]) {
      // Wings that lean out over the pavement.
      plate(
        b,
        '#fffaf0',
        [
          [s * 10.3, low],
          [s * 12.6, low],
          [s * 15.4, top + 2.4],
          [s * 11.6, top - 2],
          [s * 10.3, top - 5],
        ],
        1.8,
        -3.4,
        C.orange,
      )
      b.box('#d9cfbb', s * 10.6, (low + 7) / 2, -8, 1, 13.4, 12)
    }
    // An arch of three stripes.
    const arch = (r: number, thick: number, color: string, z: number) => {
      const n = far ? 10 : 20
      const point = (i: number, o: number) => {
        const a = Math.PI * (i / n)
        return [
          Math.cos(a) * (10.4 + o * 1.2),
          19 - p.y + Math.sin(a) * (3.4 + o),
        ] as const
      }
      for (let i = 0; i < n; i++)
        plate(
          b,
          color,
          [
            point(i, r),
            point(i, r + thick),
            point(i + 1, r + thick),
            point(i + 1, r),
          ],
          z,
          z - 2.6,
        )
    }
    arch(0, 0.8, '#ffc42e', 2.2)
    arch(0.8, 0.8, '#ff8b3d', 1.8)
    arch(1.6, 0.8, C.teal, 1.4)
    if (!far)
      for (let i = 0; i <= 24; i++) {
        const a = Math.PI * (i / 24)
        b.glow = 1
        b.lump(
          '#fff3b8',
          Math.cos(a) * 10.9,
          19 - p.y + Math.sin(a) * 3.8,
          2.4,
          0.2,
          0.2,
          0.2,
          i,
        )
        b.glow = 0
      }
    // The wall above the hatch, inside.
    b.box('#e9e4d6', 0, 20.9 - p.y, -4, 22, 5, 3)
  })
  const q = across(stage, 105, 0, 21.5 - p.y)
  const out = 2.5
  const sin = Math.sin(q.yaw)
  const cos = Math.cos(q.yaw)
  stage.signs.add(
    'JETSTREAM JUNCTION',
    { back: '#0f5e63', edge: '#ffd98a', ink: '#fff6e0', lit: true },
    q.x - sin * out,
    q.y + 3.9,
    q.z + cos * out,
    q.yaw,
    15,
    2.6,
  )
  stage.signs.add(
    'LUGGAGE IN HERE',
    { back: '#ffc42e', edge: '#262b34', ink: '#262b34', lit: true },
    q.x - sin * out,
    q.y - 1.9,
    q.z + cos * out,
    q.yaw,
    9.6,
    1.7,
  )
}

function shell(stage: Stage) {
  // The airfield on top of it all.
  pave(
    stage,
    [-58, -240, EAST + 1, FRONT - 1],
    FIELD,
    9,
    (_x, _z, i, j) => SLAB[(i * 5 + j * 3) % 3],
  )
  // Yellow lines lead every nosewheel to the runway.
  for (const z of [-174, -210]) {
    stripe(stage, C.yellow, -58, z, 60, z, FIELD + 0.05, 0.5)
    stripe(stage, C.yellow, 24, z - 17, 24, z + 17, FIELD + 0.05, 0.4)
  }
  const y = 12.2
  const h = FIELD - y + 0.3
  // On Main Street, either side of the way in.
  for (const [x, w] of [
    [-27.5, 18],
    [-46, 18],
    [13.5, 18],
    [32, 18],
    [50.5, 18],
    [68, 18],
  ])
    stage.stand(anywhere(stage, x, y, FRONT + 1), (b, far) =>
      front(b, far, w, h, x),
    )
  // The end of the building, and its side toward the runway's foot.
  stage.stand(anywhere(stage, -55.4, y - 3, FRONT - 6), (b) =>
    b.box('#d9d2c0', 0, h / 2 + 1.5, 0, 1.4, h + 3, 15),
  )
  // The side with the gates looks east over the low apron.
  const low = APRON - 0.6
  const tall = FIELD - low + 0.3
  for (const [z, w] of [
    [-116, 18],
    [-134, 18],
    [-152, 18],
    [-170, 18],
    [-217, 22],
    [-238, 20],
  ])
    stage.stand(
      { ...anywhere(stage, EAST + 1.4, low, z), yaw: Math.PI / 2 },
      (b, far) => {
        b.box('#dcd6c6', 0, tall / 2, -1, w, tall, 2)
        b.box('#fbf8ef', 0, tall + 0.3, -0.6, w, 0.6, 3.4)
        b.glow = 0.3
        b.box('#8fd0dc', 0, tall * 0.62, 0.02, w - 1, 4.4, 0.12)
        b.glow = 0
        b.box(C.orange, 0, tall * 0.36, 0.1, w, 0.6, 0.3)
        b.box(C.teal, 0, 0.6, 0.1, w, 1.4, 0.4)
        if (far) return
        for (let i = 0; i <= 6; i++)
          b.box(
            '#ffffff',
            (i / 6 - 0.5) * (w - 1),
            tall * 0.62,
            0.2,
            0.22,
            4.6,
            0.4,
          )
        for (let i = 0; i < 6; i++)
          if (hash(z + i) > 0.35)
            passenger(
              b,
              true,
              (i / 6 - 0.42) * (w - 1),
              tall * 0.62 - 2,
              0,
              z + i,
            )
        // Roller doors where the carts go in.
        b.box('#8d99a5', w * 0.22, 2.6, 0.14, 5, 4, 0.3)
        for (let i = 0; i < 5; i++)
          b.box('#77838f', w * 0.22, 1.1 + i * 0.8, 0.3, 5, 0.1, 0.1)
      },
    )
  // Around the hatch that lets the karts out.
  stage.stand(
    { ...anywhere(stage, EAST + 1.4, low, -196), yaw: Math.PI / 2 },
    (b) => {
      for (const x of [-1, 1])
        for (let i = 0; i < 6; i++)
          b.box(
            i % 2 ? C.yellow : '#262b34',
            x * 11,
            1 + i * 2,
            0.1,
            1.6,
            2,
            1.6,
          )
      b.box('#262b34', 0, tall - 0.4, 0, 23.6, 2.4, 2.4)
    },
  )
  const at = { x: EAST + 2.8, y: low + tall - 0.2, z: -196 }
  stage.signs.add(
    'SORRY, WRONG WAY',
    { slim: true, back: '#ffc42e', edge: '#262b34', ink: '#262b34' },
    at.x,
    at.y,
    at.z,
    -Math.PI / 2,
    11,
    2,
    false,
  )
}

/** Paving, painted lines and what stands about below Gate 7. */
function apron(stage: Stage) {
  pave(
    stage,
    [EAST, -290, 200, -104],
    APRON - 0.12,
    9,
    (_x, _z, i, j) => ['#b4b9ba', '#aeb3b5', '#babfbf'][(i * 5 + j * 3) % 3],
  )
  stripe(stage, C.yellow, 96, -212, 96, -262, APRON, 0.5)
  stripe(stage, C.red, 84, -218, 112, -218, APRON, 0.6)
  stripe(stage, C.yellow, 134, -168, 186, -168, APRON, 0.5)
  stripe(stage, C.red, 138, -146, 138, -192, APRON, 0.6)
}

/** The boarding ramp stands on forked legs, with a light on every hoop. */
function boarding(stage: Stage) {
  const { tail } = SEGUNDO
  const deep = 1.1
  loft(
    stage,
    300,
    tail + 1,
    4,
    (s) => {
      const w = reach(between(stage, s), 1) + 0.5
      return [
        [w, 0.02],
        [w, -deep],
        [w * 0.55, -deep - 0.8],
        [-w * 0.55, -deep - 0.8],
        [-w, -deep],
        [-w, 0.02],
      ] as Corner[]
    },
    (i) => ({
      color: i === 0 || i === 4 ? C.orange : i === 2 ? '#c9cfd2' : '#dde2e3',
    }),
  )
  for (let s = 316; s < tail - 4; s += 11) {
    const p = between(stage, s)
    const h = p.y - APRON
    stage.stand(across(stage, s, 0), (b, far) => {
      for (const x of [-1, 1])
        b.tube(
          '#e9eef0',
          x * 1.6,
          -h - 0.4,
          0,
          0.8,
          x * 6.2,
          -deep - 0.5,
          0,
          0.55,
          far ? 5 : 8,
        )
      b.box(C.yellow, 0, -h + 0.2, 0, 5.4, 0.7, 2.4)
    })
  }
  for (let s = 306, i = 0; s < 352; s += 12, i++) {
    const w = reach(between(stage, s), 1) + 0.9
    stage.stand(across(stage, s, 0), (b, far) => {
      const n = far ? 8 : 14
      const pts = Array.from({ length: n + 1 }, (_, k) => {
        const a = Math.PI * (k / n)
        return [Math.cos(a) * w, Math.sin(a) ** 0.8 * 8.2, 0] as const
      })
      pipe(b, i % 2 ? C.orange : '#fffaf0', pts, 0.34, far ? 4 : 7)
      if (far) return
      b.glow = 1
      for (let k = 1; k < n; k++)
        b.lump(
          '#fff0b0',
          pts[k][0] * 0.96,
          pts[k][1] * 0.95,
          0.2,
          0.2,
          0.2,
          0.2,
          k,
        )
      b.glow = 0
    })
  }
  stage.over(
    303,
    'STEVE & MARY: NOW BOARDING',
    { slim: true, back: '#141a24', edge: '#ff8b3d', ink: '#ffb52e', lit: true },
    8.4,
    15.4,
    2.5,
    C.teal,
  )
  const at = across(stage, 366, 0, 8.6)
  stage.signs.add(
    'GROUP 9 OF 4',
    { back: '#141a24', edge: '#ff8b3d', ink: '#ffb52e', lit: true },
    at.x,
    at.y,
    at.z,
    at.yaw,
    9,
    1.9,
  )
}

/** Where the tower stands: beside the runway, left of the jumbo's nose from town. */
export const TOWER = { x: -102, z: -190, top: 62 }

/** A control tower like a tall glass of soda, with the gull's office on top. */
export function tower(b: Bag, far: boolean) {
  const n = far ? 8 : 16
  const h = TOWER.top - FIELD
  lathe(
    b,
    (j) => (j % 2 ? '#f7f3e8' : j === 0 ? C.teal : '#ff8b3d'),
    0,
    -0.4,
    0,
    [
      [6.4, 0],
      [5.4, 2.4],
      [4.6, 8],
      [4.4, 9],
      [3.8, 20],
      [3.7, 21],
      [3.5, 32],
      [3.6, 33],
      [4.4, 37],
    ],
    n,
  )
  // Ribs that open like petals under the cab.
  for (let i = 0; i < (far ? 4 : 8); i++) {
    const a = (i / (far ? 4 : 8)) * Math.PI * 2
    pipe(
      b,
      '#ffffff',
      [
        [Math.cos(a) * 6.8, 0, Math.sin(a) * 6.8],
        [Math.cos(a) * 4.3, 16, Math.sin(a) * 4.3],
        [Math.cos(a) * 4.1, 30, Math.sin(a) * 4.1],
        [Math.cos(a) * 8.4, h - 9.6, Math.sin(a) * 8.4],
      ],
      0.4,
      4,
    )
  }
  lathe(
    b,
    (j) => ['#ff8b3d', '#f7f3e8', '#e9e4d6', C.teal][j % 4],
    0,
    h - 10,
    0,
    [
      [5, 0],
      [9.2, 1.4],
      [9.6, 2.4],
      [8.2, 3],
      [7.6, 3.4],
    ],
    n,
  )
  b.glow = 0.55
  lathe(
    b,
    '#a8e6ee',
    0,
    h - 6.6,
    0,
    [
      [7.2, 0],
      [8.8, 3.4],
    ],
    n,
  )
  b.glow = 0
  if (!far)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.13
      b.tube(
        '#ffffff',
        Math.cos(a) * 7.3,
        h - 6.6,
        Math.sin(a) * 7.3,
        0.13,
        Math.cos(a) * 8.9,
        h - 3.2,
        Math.sin(a) * 8.9,
        0.13,
        4,
      )
    }
  lathe(
    b,
    (j) => (j === 0 ? '#ff8b3d' : '#fffaf0'),
    0,
    h - 3.2,
    0,
    [
      [9.4, 0],
      [9.8, 0.6],
      [5, 1.7],
      [0.6, 2.2],
    ],
    n,
  )
  // A ball of radar and a mast.
  ball(b, '#ffffff', 0, h + 1.6, 0, 2.2, 2.2, far ? 7 : 12, far ? 5 : 7)
  b.tube('#e5382f', 4, h - 2, 0, 0.16, 4, h + 7, 0, 0.08, 4)
  b.glow = 1
  b.lump('#ff3b2f', 4, h + 7.2, 0, 0.5, 0.5, 0.5, 1)
  b.glow = 0
}

export function* terminal(stage: Stage) {
  shell(stage)
  yield 'shell'
  portal(stage)
  yield 'portal'
  ceiling(stage)
  yield 'ceiling'
  machinery(stage)
  yield 'machinery'
  balcony(stage)
  yield 'balcony'
  strips(stage, H0 + 1, 9.6, 21, 17.2, [C.yellow, '#262b34'])
  yield 'strips'
  strips(stage, H1 + 0.6, 10, FIELD, 15.4, [C.yellow, '#262b34'])
  yield 'strips'
  scanner(stage)
  yield 'scanner'
  hallSigns(stage)
  yield 'hallSigns'
  // Tubes along the ceiling, and a lamp over every chute.
  for (let s = H0 + 6; s < H1; s += 9) {
    const p = between(stage, s)
    for (const lat of p.leftW > 12 ? [-10, 9] : [-4.8, 4.8])
      stage.lamp(across(stage, s, lat), '#fff0cc', 10, 0.8, 6.5)
  }
  stage.lamp(across(stage, 236, -6), '#5dff9a', 7, 1.6, 3)
  stage.lamp(across(stage, 236, 6), '#5dff9a', 7, 1.6, 3)
  apron(stage)
  yield 'apron'
  boarding(stage)
  yield 'boarding'
  for (const x of [-9, 9])
    stage.lamp(across(stage, 100, x), '#ffb347', 14, 1.6, 7)
  stage.lamp(across(stage, 96, 0), '#ffd98a', 16, 1.2, 9)
  for (let x = -46; x < 72; x += 18)
    if (Math.abs(x + 8) > 14)
      stage.lamps.add(x, 17, FRONT + 7, '#ffd9a0', 14, 1)
  for (let s = 306; s < 380; s += 12)
    stage.lamp(across(stage, s, 0), '#ffe2ae', 13, 1, 7)
  stage.lamp(across(stage, 268, 8), '#ffb347', 14, 1.2, 6)
  const at: Site = anywhere(stage, TOWER.x, FIELD, TOWER.z)
  stage.stand(at, tower)
  stage.land.cast(TOWER.x, TOWER.z, 9, 8, 0.4)
}

/** Heaps of luggage where nobody is looking for it. */
export function heaps(stage: Stage) {
  const pile = (at: Site, n: number, seed: number) =>
    stage.stand(at, (b, far) => {
      for (let i = 0; i < n; i++) {
        const from = b.pos.length
        luggage(b, far, seed + i, 0.9)
        const [dx, dz] = [
          (hash(seed + i * 3) - 0.5) * n * 0.7,
          (hash(seed + i * 7) - 0.5) * 2.6,
        ]
        const a = hash(seed + i * 11) * 6
        const up = i > n * 0.6 ? 1.3 : 0
        b.rework(from, (v) => {
          const { x, z } = v
          v.set(
            x * Math.cos(a) - z * Math.sin(a) + dx,
            v.y + up,
            x * Math.sin(a) + z * Math.cos(a) + dz,
          )
        })
      }
    })
  pile(anywhere(stage, 104, APRON - 0.1, -214), 7, 3)
  pile(anywhere(stage, 88, APRON - 0.1, -180), 6, 21)
  pile(anywhere(stage, 128, APRON - 0.1, -196), 6, 41)
}
