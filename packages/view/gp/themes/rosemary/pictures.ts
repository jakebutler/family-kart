// Pictures for walls and boards, painted on a canvas twice as wide as high.
type Ctx = CanvasRenderingContext2D

const FONT = '"Barlow Condensed", Impact, "Arial Narrow", sans-serif'

export const words = (
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  room = Infinity,
) => {
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `900 ${size}px ${FONT}`
  const wide = ctx.measureText(text).width
  if (wide > room) ctx.font = `900 ${(size * room) / wide}px ${FONT}`
  ctx.fillText(text, x, y)
}

const dot = (ctx: Ctx, x: number, y: number, r: number, color: string) => {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 7)
  ctx.fill()
}

/** The five of them, painted by somebody who loves them. */
export function portrait(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = '#9bdcf5'
  ctx.fillRect(0, 0, w, h)
  dot(ctx, w * 0.93, h * 0.12, h * 0.1, '#ffd24a')
  ctx.fillStyle = '#7cc25a'
  ctx.fillRect(0, h * 0.6, w, h * 0.4)
  const one = (
    x: number,
    size: number,
    shirt: string,
    hair: string,
    long: boolean,
    name: string,
  ) => {
    const y = h * 0.82
    ctx.fillStyle = shirt
    ctx.beginPath()
    ctx.ellipse(x, y - size * 0.5, size * 0.46, size * 0.72, 0, 0, 7)
    ctx.fill()
    dot(ctx, x, y - size * 1.66, size * 0.52, hair)
    if (long)
      ctx.fillRect(x - size * 0.52, y - size * 1.66, size * 1.04, size * 0.8)
    dot(ctx, x, y - size * 1.5, size * 0.41, '#f6d2b2')
    for (const s of [-1, 1])
      dot(ctx, x + s * size * 0.16, y - size * 1.55, size * 0.065, '#1d2333')
    ctx.strokeStyle = '#a5392f'
    ctx.lineWidth = size * 0.07
    ctx.beginPath()
    ctx.arc(x, y - size * 1.47, size * 0.2, 0.3, 2.84)
    ctx.stroke()
    ctx.fillStyle = '#fffaf0'
    ctx.fillRect(x - w * 0.088, h * 0.86, w * 0.176, h * 0.12)
    words(ctx, name, x, h * 0.925, h * 0.12, '#1d2b57', w * 0.17)
  }
  one(w * 0.11, h * 0.36, '#c9402f', '#6a4328', false, 'JED')
  one(w * 0.305, h * 0.34, '#2fa08c', '#7a4a2a', true, 'THERESA')
  one(w * 0.5, h * 0.29, '#ffc531', '#8a5a34', false, 'EMERSON')
  one(w * 0.695, h * 0.27, '#ff7fb0', '#b87a3c', true, 'ELIZA')
  one(w * 0.885, h * 0.25, '#8d6be0', '#d9a94f', true, 'EVERLYN')
}

/** What the children stuck on the fridge. */
export const drawing = (kind: number) => (ctx: Ctx, w: number, h: number) => {
  ctx.fillStyle = '#fffdf5'
  ctx.fillRect(0, 0, w, h)
  if (kind === 0) {
    // A kart under a rainbow.
    ctx.lineWidth = h * 0.08
    ;['#e5382f', '#ffc531', '#2fae5e', '#1f8bd6'].forEach((c, i) => {
      ctx.strokeStyle = c
      ctx.beginPath()
      ctx.arc(w * 0.5, h * 0.95, h * (0.82 - i * 0.09), Math.PI, 0)
      ctx.stroke()
    })
    ctx.fillStyle = '#e5382f'
    ctx.fillRect(w * 0.38, h * 0.7, w * 0.24, h * 0.14)
    dot(ctx, w * 0.42, h * 0.86, h * 0.08, '#1d2333')
    dot(ctx, w * 0.58, h * 0.86, h * 0.08, '#1d2333')
    dot(ctx, w * 0.5, h * 0.6, h * 0.1, '#f3cfae')
    return
  }
  dot(ctx, w * 0.82, h * 0.24, h * 0.13, '#ffc531')
  ctx.fillStyle = '#5aa543'
  ctx.fillRect(0, h * 0.78, w, h * 0.22)
  ctx.fillStyle = '#c4552f'
  ctx.beginPath()
  ctx.moveTo(w * 0.2, h * 0.45)
  ctx.lineTo(w * 0.42, h * 0.12)
  ctx.lineTo(w * 0.64, h * 0.45)
  ctx.fill()
  ctx.fillStyle = '#ffe0a8'
  ctx.fillRect(w * 0.24, h * 0.45, w * 0.36, h * 0.35)
  ctx.fillStyle = '#2f8f83'
  ctx.fillRect(w * 0.38, h * 0.56, w * 0.09, h * 0.24)
}

export function telly(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = '#1b3f8f'
  ctx.fillRect(0, 0, w, h)
  words(ctx, 'BREAKING NEWS', w / 2, h * 0.17, h * 0.2, '#ffc531', w * 0.9)
  words(
    ctx,
    'KARTS IN LIVING ROOM',
    w / 2,
    h * 0.45,
    h * 0.24,
    '#ffffff',
    w * 0.94,
  )
  ctx.fillStyle = '#e5382f'
  ctx.fillRect(0, h * 0.68, w, h * 0.32)
  words(
    ctx,
    'THERESA SAID NO (ASK JED)',
    w / 2,
    h * 0.85,
    h * 0.22,
    '#ffffff',
    w * 0.94,
  )
}

/** The scoreboard, twice as wide as it is high. The right half is for karts. */
export function board(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = '#101c46'
  ctx.fillRect(0, 0, w, h)
  // Its canvas is square: everything is drawn narrow.
  ctx.save()
  ctx.scale(0.5, 1)
  const W = w * 2
  words(ctx, 'ROSEMARY ROW PARK', W / 2, h * 0.1, h * 0.17, '#ffc531', W * 0.9)
  words(ctx, 'HOME', W * 0.13, h * 0.29, h * 0.12, '#ffffff')
  words(ctx, 'GUESTS', W * 0.37, h * 0.29, h * 0.12, '#ffffff')
  for (const [x, n] of [
    [0.13, '9'],
    [0.37, '8'],
  ] as const) {
    ctx.fillStyle = '#060b22'
    ctx.fillRect(W * (x - 0.1), h * 0.37, W * 0.2, h * 0.42)
    words(ctx, n, W * x, h * 0.6, h * 0.46, '#ffd24a')
  }
  words(
    ctx,
    'HOME IS ALWAYS AHEAD BY ONE',
    W * 0.25,
    h * 0.89,
    h * 0.1,
    '#8fd6ff',
    W * 0.46,
  )
  ctx.fillStyle = '#060b22'
  ctx.fillRect(W * 0.52, h * 0.2, W * 0.46, h * 0.76)
  words(ctx, 'KART RACE', W * 0.75, h * 0.29, h * 0.13, '#ffc531')
  ;['1', '2', '3', '4'].forEach((n, i) =>
    words(ctx, n, W * 0.565, h * (0.44 + i * 0.145), h * 0.14, '#ffffff'),
  )
  ctx.restore()
}
