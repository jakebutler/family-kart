import type { RaceRoute } from '../routes'

// A single panoramic texture at optical infinity. Keep every contour and
// cloud silhouette continuous across the back seam of the sky cylinder.
export function californiaSky(c: CanvasRenderingContext2D, route: RaceRoute) {
  const city = route.landmarks.some((l) => l.name === 'Peace Pagoda')
  const sierra = route.landmarks.some((l) => l.name === 'Orange Groves')
  const width = c.canvas.width,
    turn = Math.PI * 2
  const blue = c.createLinearGradient(0, 90, 0, 405)
  const palette = city
    ? ['#555ecd', '#9d96e9', '#f9b7ce', '#ffe5a6']
    : sierra
      ? ['#4778dc', '#76b9ea', '#ffd28b', '#fff1bd']
      : ['#1488f3', '#49b7fb', '#95e3ff', '#ffe6b3']
  for (const [i, t] of [0, 0.36, 0.72, 1].entries())
    blue.addColorStop(t, palette[i])
  c.fillStyle = blue
  c.fillRect(0, 0, width, 512)
  const path = (color: string, ...pts: number[]) => {
    c.beginPath()
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  function circle(x: number, y: number, r: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, turn)
    c.fill()
  }
  const sx = city ? 3423 : sierra ? 1856 : 2658,
    sy = city ? 262 : sierra ? 241 : 198
  const glow = c.createRadialGradient(sx, sy, 28, sx, sy, 381)
  glow.addColorStop(0, '#fff297')
  glow.addColorStop(0.42, '#ffd36661')
  glow.addColorStop(1, '#ffe38f00')
  c.fillStyle = glow
  c.fillRect(sx - 400, 0, 800, 512)
  circle(sx, sy, sierra ? 49 : 38, '#fffade')
  for (let i = 0; i < 27; i++) {
    const y = 203 + ((i * 53) % 125),
      w = 78 + ((i * 127) % 166)
    const x = (i * 343) % width
    for (const a of [x, x - width, x + width]) {
      if (a + w < 0 || a - w > width) continue
      c.fillStyle = city ? '#fff2d681' : sierra ? '#fff0ce88' : '#fff9e4c4'
      c.beginPath()
      c.moveTo(a - w * 0.61, y)
      c.bezierCurveTo(
        a - w * 0.55,
        y - 10,
        a - w * 0.37,
        y - 4,
        a - w * 0.31,
        y - 12,
      )
      c.bezierCurveTo(
        a - w * 0.24,
        y - 29,
        a - w * 0.17,
        y - 15,
        a - w * 0.14,
        y - 20,
      )
      c.bezierCurveTo(
        a - w * 0.035,
        y - 49,
        a + w * 0.08,
        y - 34,
        a + w * 0.12,
        y - 14,
      )
      c.bezierCurveTo(
        a + w * 0.24,
        y - 24,
        a + w * 0.28,
        y - 6,
        a + w * 0.35,
        y - 8,
      )
      c.lineTo(a + w * 0.56, y)
      c.closePath()
      c.fill()
    }
  }
  function range(
    layer: number,
    y: number,
    relief: number,
    base: string,
    face: string,
  ) {
    const count = sierra ? 158 : 132
    const point = (i: number) => {
      const a = (i * turn) / count
      return (
        y +
        relief *
          (0.47 * Math.sin(a * 5 + layer * 13) +
            0.22 * Math.cos(a * 12 + layer * 7) +
            0.14 * Math.sin(a * 21) +
            0.14 * Math.cos(a * 34 + layer * 4) +
            (sierra ? 0.11 : 0.03) * Math.sin(a * 47 + layer * 3))
      )
    }
    c.beginPath()
    c.moveTo(0, 512)
    for (let i = 0; i <= count; i++) c.lineTo((i * width) / count, point(i))
    c.lineTo(width, 512)
    c.fillStyle = base
    c.fill()
    c.save()
    c.clip()
    // Each sunlit slope has a tapered fall line. Repeat the last slope at
    // x=0 so the panorama stays continuous even along the seam.
    const step = width / count
    for (let i = -1; i < count + 2; i++) {
      const x = i * step,
        h = point(i),
        next = point(i + 1)
      if (next < h) continue
      path(
        face,
        x,
        h,
        x + step,
        next,
        x + step * 0.46,
        next + 14,
        x + step * 0.52,
        next + 19,
        x - step * 1.43,
        h + 70,
        x - step * 0.35,
        h + 29,
      )
    }
    c.restore()
  }
  if (city) {
    range(0, 322, 39, '#cc92c0', '#dca2c0')
    for (let i = 0; i < 126; i++) {
      const x = (i * width) / 126,
        y = 318 + Math.sin(i * 0.43) * 26 + 19 * Math.cos(i * 3.25)
      const h = 418 - y
      c.fillStyle = i % 2 ? '#a184bb' : '#9f88bf'
      c.fillRect(x, y, 34, h)
      c.fillStyle = '#e8b0cc'
      c.fillRect(x, y, 8, h)
    }
    bridge(c)
    for (const x of [48, 602, 965, 1696, 2110, 2532, 3740]) {
      for (let i = 0; i < 8; i++) {
        const left = x + i * 27,
          y = 265 + Math.cos(x + i * 7.18) * 34
        c.fillStyle = '#766fb1'
        c.fillRect(left, y, 27, 402 - y)
        c.fillStyle = '#9384bd'
        c.fillRect(left + 17, y, 10, 402 - y)
        c.fillStyle = '#ffd4a0'
        for (let j = 0; j < 12; j++)
          if ((i + j) % 3) c.fillRect(left + 6, y + j * 7 + 8, 7, 2)
      }
    }
    path('#665fa1', 1089, 380, 1125, 158, 1130, 158, 1169, 380)
    path('#db9eb8', 1089, 380, 1125, 158, 1128, 158, 1127, 380)
    c.fillStyle = '#655c9b'
    c.fillRect(1126, 133, 3, 37)
    for (const x of [1097, 1143]) c.fillRect(x, 275, 17, 85)
    c.fillStyle = '#7969a7'
    c.beginPath()
    c.roundRect(910, 194, 61, 195, [34, 34, 0, 0])
    c.fill()
    c.fillStyle = '#ecbef8ac'
    for (let j = 0; j < 17; j++) c.fillRect(917, 237 + j * 7, 46, 2)
    range(4, 377, 35, '#877daa', '#ab8ab3')
  } else if (sierra) {
    range(1, 284, 76, '#a88caa', '#dfb097')
    range(3, 311, 58, '#907795', '#c38d7f')
    range(5, 341, 44, '#706b79', '#a98a72')
    range(6, 369, 33, '#678375', '#a7a36a')
  } else {
    range(1, 306, 40, '#90b6d2', '#bdcbd6')
    range(3, 330, 43, '#859cad', '#cdad86')
    range(5, 357, 42, '#99965b', '#ccaf66')
    for (let i = 0; i < 442; i++) {
      const a = (i * width) / 442,
        y = 371 + Math.sin(i * 0.071) * 9 + Math.sin(i * 0.235) * 4
      circle(a, y, 4 + Math.cos(i * 5.02) * 1.93, '#588466')
    }
    range(6, 383, 19, '#578c72', '#899353')
    // Inland valley balloon flights. Painted in the same distant layer as
    // the hills, with tapered fabric panels and suspended woven baskets.
    for (const [x, y, r, tint] of [
      [1312, 239, 24, '#e3505e'],
      [1224, 267, 14, '#1864a2'],
      [3550, 231, 18, '#e95068'],
      [456, 260, 15, '#2ca299'],
    ] as const) {
      c.save()
      c.translate(x, y)
      c.scale(r / 20, r / 20)
      c.fillStyle = '#794e49'
      c.fillRect(-4, 32, 8, 6)
      for (const side of [-1, 1]) c.fillRect(side * 3, 25, 1, 8)
      for (const [j, color] of [tint, '#ffde69', tint].entries()) {
        const w = [22, 14, 6][j]
        c.fillStyle = color
        c.beginPath()
        c.moveTo(0, -21)
        c.bezierCurveTo(w, -21, w * 1.25, 6, w * 0.24, 27)
        c.lineTo(-w * 0.24, 27)
        c.bezierCurveTo(-w * 1.25, 6, -w, -21, 0, -21)
        c.fill()
      }
      c.restore()
    }
  }
  const haze = c.createLinearGradient(0, city ? 280 : 306, 0, 413)
  haze.addColorStop(0, '#c9f3ff00')
  haze.addColorStop(1, '#c9f3ff')
  c.fillStyle = haze
  c.fillRect(0, 263, width, 250)
}

function bridge(c: CanvasRenderingContext2D) {
  const red = '#b94b58',
    light = '#eb6e62'
  c.fillStyle = red
  c.fillRect(2710, 316, 913, 12)
  for (const x of [2710, 3623]) {
    c.fillStyle = '#86699f'
    c.fillRect(x - 15, 300, 30, 106)
    c.fillStyle = '#bd889f'
    c.fillRect(x - 10, 300, 7, 106)
  }
  for (const x of [2982, 3322]) {
    for (const side of [-1, 1]) {
      c.fillStyle = red
      c.fillRect(x + side * 16 - 5, 186, 10, 201)
      c.fillStyle = light
      c.fillRect(x + side * 16 + 1, 186, 4, 201)
    }
    c.fillRect(x - 16, 185, 32, 5)
    for (let y = 201; y < 317; y += 27) {
      c.fillStyle = red
      c.fillRect(x - 16, y, 32, 6)
      c.fillRect(x - 16, y + 6, 4, 5)
      c.fillRect(x + 12, y + 6, 4, 5)
    }
  }
  c.lineWidth = 4
  c.strokeStyle = light
  for (const [x, a, b, y] of [
    [2710, 316, 299, 186],
    [2982, 186, 377, 186],
    [3322, 186, 299, 316],
  ]) {
    const w = x === 2710 ? 272 : x === 2982 ? 340 : 301
    c.beginPath()
    c.moveTo(x, a)
    c.quadraticCurveTo(x + w / 2, b, x + w, y)
    c.stroke()
    c.fillStyle = red
    for (let j = 1; j < 21; j++) {
      const t = j / 21
      const top = (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * y
      c.fillRect(x + w * t, top, 1.6, 316 - top)
    }
  }
}
