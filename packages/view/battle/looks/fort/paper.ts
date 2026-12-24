import type { Painter, Signs } from '../../../gp/signs'
import { hash } from '../../../gp/mesh'

/** Labels, prints and drawings on the boxes. All of them are one texture. */

const HAND =
  '"Marker Felt", "Chalkboard SE", "Comic Sans MS", "Bradley Hand", cursive'
const PRINT =
  '"Barlow Condensed", "Helvetica Neue", "Arial Narrow", Arial, sans-serif'
const INK = '#3a2413'

type Ctx = CanvasRenderingContext2D

/** Largest size of `font` at which the text is no wider than `room`. */
function fit(
  ctx: Ctx,
  text: string,
  size: number,
  room: number,
  font: string,
  bold = '700',
) {
  ctx.font = `${bold} ${size}px ${font}`
  const w = ctx.measureText(text).width
  if (w > room) ctx.font = `${bold} ${(size * room) / w}px ${font}`
}

const wob = (k: number, by: number) => (hash(k) - 0.5) * 2 * by

/** A line by a small hand: it shakes, and it is drawn twice. */
function line(
  ctx: Ctx,
  pts: readonly (readonly [number, number])[],
  seed: number,
  shake = 2,
  close = false,
) {
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath()
    pts.forEach(([x, y], i) => {
      const a = x + wob(seed + i * 3 + pass * 31, shake)
      const b = y + wob(seed + i * 5 + pass * 17, shake)
      if (!i) ctx.moveTo(a, b)
      else {
        const [px, py] = pts[i - 1]
        ctx.quadraticCurveTo(
          (px + x) / 2 + wob(seed + i * 7 + pass, shake * 1.6),
          (py + y) / 2 + wob(seed + i * 11 + pass, shake * 1.6),
          a,
          b,
        )
      }
    })
    if (close) ctx.closePath()
    ctx.stroke()
  }
}

/** Fills a shape with crayon strokes that miss some of the paper. */
function crayon(
  ctx: Ctx,
  color: string,
  path: () => void,
  box: readonly [number, number, number, number],
  seed: number,
  gap = 6,
) {
  const [x0, y0, x1, y1] = box
  ctx.save()
  ctx.beginPath()
  path()
  ctx.clip()
  ctx.strokeStyle = color
  ctx.lineCap = 'round'
  ctx.lineWidth = gap * 0.95
  const h = y1 - y0
  let k = 0
  for (let x = x0 - h; x < x1; x += gap) {
    ctx.globalAlpha = 0.75 + 0.25 * hash(seed + k)
    ctx.beginPath()
    ctx.moveTo(x + wob(seed + k, 3), y1)
    ctx.lineTo(x + h * 0.8 + wob(seed + k + 9, 3), y0)
    ctx.stroke()
    k++
  }
  ctx.restore()
}

const oval = (ctx: Ctx, x: number, y: number, rx: number, ry = rx, a = 0) =>
  ctx.ellipse(x, y, rx, ry, a, 0, Math.PI * 2)

/** A parcel label with a bar code and a name in large letters. */
const label =
  (
    to: string,
    where: string,
    from: string,
    note: string,
    color: string,
  ): Painter =>
  (ctx, w, h) => {
    ctx.fillStyle = '#fbf8ef'
    ctx.beginPath()
    ctx.roundRect(4, 4, w - 8, h - 8, 14)
    ctx.fill()
    ctx.fillStyle = color
    ctx.fillRect(4, 26, 58, h - 52)
    ctx.save()
    ctx.translate(44, h / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.font = `800 30px ${PRINT}`
    ctx.fillText('SLEIGH MAIL', 0, 0)
    ctx.restore()
    ctx.textAlign = 'left'
    ctx.fillStyle = '#6a6660'
    ctx.font = `600 22px ${PRINT}`
    ctx.fillText(`FROM ${from}`, 80, 44)
    ctx.fillRect(80, 54, w - 104, 2)
    ctx.fillStyle = '#1b1b20'
    fit(ctx, to, 62, w - 110, PRINT, '900')
    ctx.fillText(to, 80, 112)
    fit(ctx, where, 40, w - 110, PRINT, '700')
    ctx.fillText(where, 80, 156)
    let x = 80
    for (let i = 0; x < w * 0.62; i++) {
      const t = 2 + Math.floor(hash(to.length + i * 1.7) * 4) * 2
      if (i % 2) ctx.fillRect(x, 174, t, 50)
      x += t
    }
    ctx.font = `600 22px ${PRINT}`
    fit(ctx, note, 24, w * 0.3, PRINT, '700')
    ctx.fillText(note, w * 0.65, 204)
  }

/** This way up, handle with care, keep dry. */
const care: Painter = (ctx, w, h) => {
  ctx.strokeStyle = ctx.fillStyle = INK
  ctx.globalAlpha = 0.86
  ctx.lineWidth = 9
  const y = h / 2
  // Two arrows over a bar.
  for (const x of [70, 140]) {
    ctx.beginPath()
    ctx.moveTo(x, y - 86)
    ctx.lineTo(x + 32, y - 40)
    ctx.lineTo(x + 13, y - 40)
    ctx.lineTo(x + 13, y + 48)
    ctx.lineTo(x - 13, y + 48)
    ctx.lineTo(x - 13, y - 40)
    ctx.lineTo(x - 32, y - 40)
    ctx.fill()
  }
  ctx.fillRect(34, y + 62, 142, 12)
  // A glass with a crack.
  ctx.beginPath()
  ctx.moveTo(232, y - 84)
  ctx.lineTo(308, y - 84)
  ctx.quadraticCurveTo(306, y - 4, 276, y + 4)
  ctx.lineTo(276, y + 54)
  ctx.lineTo(304, y + 74)
  ctx.lineTo(236, y + 74)
  ctx.lineTo(264, y + 54)
  ctx.lineTo(264, y + 4)
  ctx.quadraticCurveTo(234, y - 4, 232, y - 84)
  ctx.fill()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(280, y - 90)
  ctx.lineTo(268, y - 62)
  ctx.lineTo(284, y - 48)
  ctx.lineTo(272, y - 20)
  ctx.stroke()
  ctx.globalCompositeOperation = 'source-over'
  // An umbrella, and a cat that sits on whatever is flat.
  ctx.beginPath()
  ctx.arc(408, y - 10, 62, Math.PI, 0)
  for (let i = 0; i < 3; i++)
    ctx.arc(449.3 - i * 41.3, y - 10, 20.6, 0, Math.PI, true)
  ctx.fill()
  ctx.lineWidth = 9
  ctx.beginPath()
  ctx.moveTo(408, y - 10)
  ctx.lineTo(408, y + 56)
  ctx.arc(394, y + 56, 14, 0, Math.PI)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(408, y - 84)
  ctx.lineTo(408, y - 66)
  ctx.stroke()
  ctx.globalAlpha = 1
}

const fragile: Painter = (ctx, w, h) => {
  ctx.globalAlpha = 0.9
  ctx.strokeStyle = ctx.fillStyle = '#b3271c'
  ctx.lineWidth = 12
  ctx.strokeRect(14, 14, w - 28, h - 28)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  fit(ctx, 'FRAGILE', 132, w - 70, PRINT, '900')
  ctx.fillText('FRAGILE', w / 2, h * 0.4)
  fit(ctx, 'like a balloon', 56, w - 110, PRINT, '700')
  ctx.fillText('like a balloon', w / 2, h * 0.76)
  ctx.globalAlpha = 1
}

/** Words in thick marker, a little crooked. */
export const words =
  (text: string, color: string, seed = 1): Painter =>
  (ctx, w, h) => {
    ctx.translate(w / 2, h / 2)
    ctx.rotate(wob(seed, 0.03))
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    fit(ctx, text, h * 0.72, w - 40, HAND, '700')
    ctx.lineJoin = 'round'
    ctx.strokeStyle = color
    ctx.lineWidth = 5
    ctx.strokeText(text, 0, 4)
    ctx.fillStyle = color
    ctx.fillText(text, 0, 4)
  }

/** The cat as she sees herself: a queen. */
const queen: Painter = (ctx, w, h) => {
  ctx.lineJoin = ctx.lineCap = 'round'
  const [x, y] = [w / 2, h * 0.6]
  crayon(
    ctx,
    '#5a4030',
    () => oval(ctx, x, y + 40, 190, 132),
    [x - 190, y - 92, x + 190, y + 172],
    3,
    8,
  )
  crayon(
    ctx,
    '#5a4030',
    () => oval(ctx, x, y - 66, 112, 92),
    [x - 112, y - 160, x + 112, y + 30],
    9,
    8,
  )
  crayon(
    ctx,
    '#fffaf0',
    () => oval(ctx, x, y + 86, 104, 78),
    [x - 104, y + 8, x + 104, y + 164],
    14,
    7,
  )
  crayon(
    ctx,
    '#fffaf0',
    () => oval(ctx, x, y - 34, 52, 36),
    [x - 52, y - 70, x + 52, y + 4],
    15,
    7,
  )
  ctx.strokeStyle = '#1f1610'
  ctx.lineWidth = 7
  for (const s of [-1, 1]) {
    line(
      ctx,
      [
        [x + s * 104, y - 96],
        [x + s * 98, y - 176],
        [x + s * 44, y - 144],
      ],
      20 + s,
    )
    // Stripes, eyes that glow, whiskers and paws.
    for (let i = 0; i < 3; i++)
      line(
        ctx,
        [
          [x + s * (186 - i * 6), y + 10 + i * 34],
          [x + s * (128 - i * 4), y + 18 + i * 32],
        ],
        30 + i + s * 5,
      )
    ctx.fillStyle = '#ffd23a'
    ctx.beginPath()
    oval(ctx, x + s * 44, y - 78, 21, 24)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#1f1610'
    ctx.beginPath()
    oval(ctx, x + s * 42, y - 76, 6, 18)
    ctx.fill()
    ctx.lineWidth = 4
    for (let i = -1; i < 2; i++)
      line(
        ctx,
        [
          [x + s * 40, y - 32 + i * 9],
          [x + s * 134, y - 40 + i * 20],
        ],
        44 + i * 3 + s,
      )
    ctx.lineWidth = 7
    ctx.beginPath()
    oval(ctx, x + s * 70, y + 170, 42, 22)
    ctx.fillStyle = '#fffaf0'
    ctx.fill()
    ctx.stroke()
  }
  ctx.fillStyle = '#ef8f8f'
  ctx.beginPath()
  ctx.moveTo(x - 13, y - 52)
  ctx.lineTo(x + 13, y - 52)
  ctx.lineTo(x, y - 36)
  ctx.fill()
  line(
    ctx,
    [
      [x - 26, y - 20],
      [x, y - 36],
      [x + 26, y - 20],
    ],
    61,
  )
  // Her crown.
  const top = y - 158
  crayon(
    ctx,
    '#ffc21f',
    () => {
      ctx.moveTo(x - 62, top + 14)
      ctx.lineTo(x - 72, top - 56)
      ctx.lineTo(x - 34, top - 20)
      ctx.lineTo(x, top - 70)
      ctx.lineTo(x + 34, top - 20)
      ctx.lineTo(x + 72, top - 56)
      ctx.lineTo(x + 62, top + 14)
    },
    [x - 74, top - 72, x + 74, top + 16],
    70,
    6,
  )
  ctx.strokeStyle = '#b36a00'
  line(
    ctx,
    [
      [x - 62, top + 14],
      [x - 72, top - 56],
      [x - 34, top - 20],
      [x, top - 70],
      [x + 34, top - 20],
      [x + 72, top - 56],
      [x + 62, top + 14],
    ],
    72,
    2,
    true,
  )
  ctx.fillStyle = '#c42b1c'
  ctx.textAlign = 'center'
  fit(ctx, 'QUEEN JOJO', 60, w - 40, HAND)
  ctx.fillText('QUEEN JOJO', x, h - 14)
}

/** Everybody in front of the house, with a kart. */
const family: Painter = (ctx, w, h) => {
  ctx.lineJoin = ctx.lineCap = 'round'
  const ground = h * 0.8
  crayon(
    ctx,
    '#58a83c',
    () => ctx.rect(10, ground - 10, w - 20, 40),
    [10, ground - 10, w - 10, ground + 30],
    2,
    8,
  )
  // A sun that smiles.
  crayon(ctx, '#ffbf1f', () => oval(ctx, 70, 70, 42), [28, 28, 112, 112], 5, 7)
  ctx.strokeStyle = '#f09a00'
  ctx.lineWidth = 6
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    line(
      ctx,
      [
        [70 + Math.cos(a) * 52, 70 + Math.sin(a) * 52],
        [70 + Math.cos(a) * 74, 70 + Math.sin(a) * 74],
      ],
      80 + i,
    )
  }
  const folk = [
    ['Mama', '#c8352e', 150, 1],
    ['Papa', '#2c62b8', 235, 1.08],
    ['Emerson', '#e8821e', 312, 0.74],
    ['Eliza', '#8a4fc0', 380, 0.68],
    ['Everlyn', '#e2569b', 446, 0.6],
  ] as const
  for (const [name, color, x, k] of folk) {
    const top = ground - 190 * k
    ctx.strokeStyle = '#33261c'
    ctx.lineWidth = 6
    crayon(
      ctx,
      color,
      () => {
        ctx.moveTo(x - 10 * k, top + 48 * k)
        ctx.lineTo(x + 10 * k, top + 48 * k)
        ctx.lineTo(x + 34 * k, top + 136 * k)
        ctx.lineTo(x - 34 * k, top + 136 * k)
      },
      [x - 40, top + 40, x + 40, top + 140 * k],
      x,
      6,
    )
    ctx.beginPath()
    oval(ctx, x, top + 24 * k, 27 * k)
    ctx.fillStyle = '#ffe2c4'
    ctx.fill()
    ctx.stroke()
    for (const s of [-1, 1]) {
      line(
        ctx,
        [
          [x + s * 13 * k, top + 136 * k],
          [x + s * 14 * k, ground],
        ],
        x + s,
      )
      line(
        ctx,
        [
          [x + s * 14 * k, top + 66 * k],
          [x + s * 46 * k, top + (s > 0 ? 40 : 96) * k],
        ],
        x + s * 7,
      )
      ctx.fillStyle = '#33261c'
      ctx.beginPath()
      oval(ctx, x + s * 9 * k, top + 20 * k, 3.6 * k)
      ctx.fill()
    }
    ctx.lineWidth = 4
    line(
      ctx,
      [
        [x - 11 * k, top + 32 * k],
        [x, top + 39 * k],
        [x + 11 * k, top + 32 * k],
      ],
      x + 3,
      1,
    )
    ctx.textAlign = 'center'
    ctx.fillStyle = color
    ctx.font = `700 27px ${HAND}`
    ctx.fillText(name, x, ground + 62)
  }
  // And whom they had to draw larger than the rest.
  crayon(
    ctx,
    '#54402f',
    () => oval(ctx, 62, ground - 36, 50, 38),
    [10, ground - 80, 114, ground],
    90,
    6,
  )
  ctx.strokeStyle = '#241a12'
  line(
    ctx,
    [
      [26, ground - 60],
      [20, ground - 92],
      [44, ground - 72],
      [64, ground - 74],
      [88, ground - 94],
      [90, ground - 62],
    ],
    91,
  )
  ctx.fillStyle = '#54402f'
  ctx.fillText('Jojo', 62, ground + 62)
}

/** A red kart that breathes fire. */
const racer: Painter = (ctx, w, h) => {
  ctx.lineJoin = ctx.lineCap = 'round'
  const y = h * 0.62
  crayon(
    ctx,
    '#e0342a',
    () => {
      ctx.moveTo(110, y)
      ctx.lineTo(140, y - 58)
      ctx.lineTo(300, y - 66)
      ctx.lineTo(420, y - 24)
      ctx.lineTo(440, y + 16)
      ctx.lineTo(120, y + 22)
    },
    [100, y - 70, 446, y + 26],
    4,
    8,
  )
  crayon(
    ctx,
    '#ff9a1f',
    () => {
      ctx.moveTo(116, y - 30)
      for (let i = 0; i < 5; i++)
        ctx.lineTo(i % 2 ? 78 : 18 + i * 6, y - 46 + i * 15)
      ctx.lineTo(112, y + 20)
    },
    [10, y - 60, 120, y + 26],
    6,
    6,
  )
  ctx.strokeStyle = '#26211f'
  for (const [x, r] of [
    [172, 52],
    [390, 44],
  ]) {
    ctx.fillStyle = '#26211f'
    ctx.beginPath()
    oval(ctx, x, y + 26, r)
    ctx.fill()
    ctx.fillStyle = '#ffd23a'
    ctx.beginPath()
    oval(ctx, x, y + 26, r * 0.42)
    ctx.fill()
  }
  // The driver has very long ears.
  ctx.lineWidth = 7
  ctx.fillStyle = '#fff6e6'
  for (const s of [-1, 1]) {
    ctx.beginPath()
    oval(ctx, 246 + s * 18, y - 168, 13, 46, s * 0.16)
    ctx.fill()
    ctx.stroke()
  }
  ctx.beginPath()
  oval(ctx, 246, y - 100, 44, 38)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#26211f'
  for (const s of [-1, 1]) {
    ctx.beginPath()
    oval(ctx, 256 + s * 15, y - 106, 5, 8)
    ctx.fill()
  }
  ctx.fillStyle = '#e0342a'
  ctx.textAlign = 'center'
  fit(ctx, 'VROOOOM!!', 92, w - 60, HAND)
  ctx.fillText('VROOOOM!!', w / 2, h - 34)
  ctx.lineWidth = 5
  ctx.strokeStyle = '#2f79c8'
  for (let i = 0; i < 3; i++)
    line(
      ctx,
      [
        [60, 70 + i * 34],
        [180 + i * 30, 66 + i * 34],
      ],
      50 + i,
    )
}

/** A plan of the fort that is not much help. */
const plan: Painter = (ctx, w, h) => {
  ctx.fillStyle = '#f6ecd2'
  ctx.beginPath()
  ;[
    [14, 22],
    [w - 20, 12],
    [w - 12, h - 26],
    [24, h - 14],
  ].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.fill()
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.strokeStyle = '#7b5a35'
  ctx.lineWidth = 6
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 5; j++) {
      const [x, y] = [58 + i * 74, 104 + j * 68]
      if (hash(i * 5 + j * 11) > 0.48)
        line(
          ctx,
          [
            [x, y],
            [x + 74, y],
          ],
          i * 9 + j,
        )
      if (hash(i * 3 + j * 17 + 4) > 0.5)
        line(
          ctx,
          [
            [x, y],
            [x, y + 68],
          ],
          i * 7 + j * 3,
        )
    }
  ctx.strokeStyle = '#d2322a'
  ctx.lineWidth = 9
  ctx.setLineDash([20, 18])
  ctx.beginPath()
  ctx.moveTo(62, h - 70)
  ctx.bezierCurveTo(180, h - 200, 90, 190, 240, 230)
  ctx.bezierCurveTo(390, 270, 330, 420, 420, 330)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.lineWidth = 15
  line(
    ctx,
    [
      [400, 306],
      [444, 354],
    ],
    3,
  )
  line(
    ctx,
    [
      [444, 306],
      [400, 354],
    ],
    4,
  )
  ctx.fillStyle = '#4b3a2a'
  ctx.beginPath()
  oval(ctx, 262, 288, 46, 32)
  ctx.fill()
  ctx.beginPath()
  ;[
    [222, 280],
    [218, 236],
    [246, 260],
    [276, 260],
    [304, 236],
    [302, 280],
  ].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.font = `700 34px ${HAND}`
  ctx.fillStyle = '#d2322a'
  ctx.fillText('DANGER', 262, 348)
  ctx.fillStyle = '#4b3a2a'
  fit(ctx, 'MAP OF THE FORT', 50, w - 80, HAND)
  ctx.fillText('MAP OF THE FORT', w / 2, 74)
  fit(ctx, 'you are lost here', 34, 260, HAND)
  ctx.fillText('you are lost here', 160, h - 32)
}

/** Santa's sleigh over the Golden Gate, as it was on the way to San Francisco. */
const sleigh: Painter = (ctx, w, h) => {
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.fillStyle = '#1e3a78'
  ctx.beginPath()
  ctx.roundRect(8, 8, w - 16, h - 16, 18)
  ctx.fill()
  ctx.fillStyle = '#fff7d8'
  for (let i = 0; i < 26; i++) {
    ctx.beginPath()
    oval(
      ctx,
      26 + hash(i) * (w - 52),
      24 + hash(i * 3) * h * 0.55,
      2 + hash(i * 7) * 4,
    )
    ctx.fill()
  }
  crayon(
    ctx,
    '#ffe9a0',
    () => oval(ctx, 420, 92, 44),
    [376, 48, 464, 136],
    3,
    6,
  )
  ctx.strokeStyle = '#e8512f'
  ctx.lineWidth = 14
  for (const x of [130, 380])
    line(
      ctx,
      [
        [x, h - 60],
        [x, 250],
      ],
      x,
    )
  ctx.lineWidth = 7
  line(
    ctx,
    [
      [20, 380],
      [130, 256],
      [255, 400],
      [380, 256],
      [492, 380],
    ],
    8,
  )
  ctx.lineWidth = 14
  line(
    ctx,
    [
      [14, 420],
      [498, 420],
    ],
    9,
  )
  ctx.strokeStyle = '#7fb7e8'
  ctx.lineWidth = 8
  for (let i = 0; i < 3; i++)
    line(
      ctx,
      [
        [30, 454 + i * 16],
        [150, 446 + i * 16],
        [280, 458 + i * 16],
        [400, 446 + i * 16],
        [484, 456 + i * 16],
      ],
      20 + i,
    )
  crayon(
    ctx,
    '#d2322a',
    () => {
      ctx.moveTo(70, 150)
      ctx.lineTo(160, 150)
      ctx.quadraticCurveTo(168, 196, 130, 200)
      ctx.lineTo(80, 200)
    },
    [60, 146, 172, 204],
    5,
    6,
  )
  ctx.strokeStyle = '#ffd23a'
  ctx.lineWidth = 6
  line(
    ctx,
    [
      [64, 214],
      [170, 214],
      [188, 198],
    ],
    40,
  )
  ctx.strokeStyle = '#c99763'
  for (let i = 0; i < 3; i++) {
    const x = 214 + i * 52
    const y = 168 - i * 12
    line(
      ctx,
      [
        [x, y],
        [x + 32, y - 4],
      ],
      50 + i,
    )
    line(
      ctx,
      [
        [x + 2, y],
        [x - 4, y + 24],
      ],
      60 + i,
    )
    line(
      ctx,
      [
        [x + 30, y],
        [x + 36, y + 22],
      ],
      66 + i,
    )
    line(
      ctx,
      [
        [x + 32, y - 4],
        [x + 42, y - 24],
        [x + 34, y - 40],
      ],
      72 + i,
    )
  }
  ctx.fillStyle = '#ff3b30'
  ctx.beginPath()
  oval(ctx, 366, 122, 8)
  ctx.fill()
}

/** Names of pictures: how many slots high, how wide against that, and how. */
type Paper = {
  tall: 1 | 2 | 4
  wide: number
  high: number
  paint: Painter
  lit?: boolean
}

const LABELS = [
  [
    'EMERSON, ELIZA & EVERLYN',
    'The Box Fort, Murrieta',
    'Santa, North Pole',
    'DO NOT SHAKE',
    '#c8352e',
  ],
  [
    'JULIA',
    'Long Beach, California',
    'The Yarn Barn',
    '40 BALLS OF WOOL',
    '#2f79c8',
  ],
  [
    'JAKE & KRISTA',
    'San Francisco, California',
    'Bill, Lindsay',
    'ORANGES. AGAIN.',
    '#e8821e',
  ],
  [
    'BILL & CAROLYN',
    'Lindsay, California',
    'Jake',
    'THIS IS A SOCK',
    '#3f9a4a',
  ],
  [
    'STEVE & MARY',
    'El Segundo, California',
    'Otto, Snoqualmie',
    'SLIGHTLY CHEWED',
    '#8a4fc0',
  ],
  [
    'JED & THERESA',
    'Murrieta, California',
    'The Balloon Man',
    'CONTENTS: AIR',
    '#d2569b',
  ],
  [
    'OTTO (GOOD BOY)',
    'Snoqualmie, Washington',
    'Jojo',
    'EMPTY. HA HA.',
    '#2a8f8a',
  ],
  ['JOJO', 'Any Box, Anywhere', 'Everybody', 'BOX IS THE GIFT', '#a8641e'],
] as const

export const PAPERS: Record<string, Paper> = {
  care: { tall: 2, wide: 3.6, high: 1.8, paint: care },
  fragile: { tall: 2, wide: 3, high: 1.5, paint: fragile },
  queen: { tall: 4, wide: 2.5, high: 2.5, paint: queen },
  family: { tall: 4, wide: 2.6, high: 2.6, paint: family },
  racer: { tall: 4, wide: 2.5, high: 2.5, paint: racer },
  plan: { tall: 4, wide: 2.4, high: 2.4, paint: plan },
  sleigh: { tall: 4, wide: 2.3, high: 2.3, paint: sleigh },
}
LABELS.forEach(([to, where, from, note, color], i) => {
  PAPERS['label' + i] = {
    tall: 2,
    wide: 2.7,
    high: 1.35,
    paint: label(to, where, from, note, color),
  }
})
const SCRAWLS: [text: string, color: string][] = [
  ['NO GROWN-UPS', '#c42b1c'],
  ['SHHH! SHE SLEEPS', '#3a2a80'],
  ['JOJO’S FORT', '#1f1610'],
  ['EVERLYN WAS HERE', '#d2408a'],
  ['ELIZA WAS HERE FIRST', '#7a3fb4'],
  ['EMERSON’S LABORATORY', '#1d5fae'],
  ['WRONG WAY? MAYBE.', '#1f1610'],
  ['SECRET DOOR. TELL NOBODY.', '#1d7a4a'],
  ['SOCKS (JED)', '#1f1610'],
  ['GOOD PLATES. NOT ANY MORE.', '#1f1610'],
  ['CAT TREATS →', '#a8521e'],
  ['HONK IF LOST', '#c42b1c'],
]
SCRAWLS.forEach(([text, color], i) => {
  PAPERS['word' + i] = {
    tall: 1,
    wide: 5,
    high: 1.25,
    paint: words(text, color, i),
  }
})
PAPERS.moving = {
  tall: 1,
  wide: 6.4,
  high: 1.6,
  paint(ctx, w, h) {
    ctx.fillStyle = '#ffd21f'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#1c1a20'
    for (let x = -h; x < w + h; x += 44)
      for (const [y0, y1] of [
        [0, 20],
        [h - 20, h],
      ]) {
        ctx.beginPath()
        ctx.moveTo(x + (h - y0) * 0.6, y0)
        ctx.lineTo(x + (h - y0) * 0.6 + 22, y0)
        ctx.lineTo(x + (h - y1) * 0.6 + 22, y1)
        ctx.lineTo(x + (h - y1) * 0.6, y1)
        ctx.fill()
      }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    fit(ctx, '◀ MOVING BOX ▶', 84, w - 36, PRINT, '900')
    ctx.fillText('◀ MOVING BOX ▶', w / 2, h / 2 + 4)
  },
}

/**
 * Sticks a paper on something upright. `yaw` is the way one looks when reading
 * it; its middle stands at x, y, z.
 */
export function stick(
  signs: Signs,
  key: string,
  x: number,
  y: number,
  z: number,
  yaw: number,
  size = 1,
) {
  const p = PAPERS[key]
  const [w, h] = [p.wide * size, p.high * size]
  signs.picture('fort-' + key, p.tall, p.paint, x, y, z, yaw, w, h, {
    clear: true,
  })
}
export const LABEL_COUNT = LABELS.length
export const WORD_COUNT = SCRAWLS.length
