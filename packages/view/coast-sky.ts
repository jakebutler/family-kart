import type { District } from './district'

// The cylinder places west at 3/4 of its circumference. Align the sunset
// with the fourth-street run, keeping a clear strip for upcoming gifts.
export function coastSky(c: CanvasRenderingContext2D, area: District) {
  const w = c.canvas.width,
    horizon = 409
  const retro = area === 'retro',
    forest = area === 'forest'
  const colors = retro
    ? ['#342574', '#8244bb', '#e865a1', '#ff945e', '#ffd485']
    : forest
      ? ['#1a6887', '#2b97bd', '#70c9db', '#ffd796', '#eeffdb']
      : ['#0466dc', '#208df1', '#54c4ff', '#a5e8f7', '#fff4d7']
  const grad = c.createLinearGradient(0, 64, 0, horizon)
  for (const [i, v] of colors.entries()) grad.addColorStop(i / 4, v)
  c.fillStyle = grad
  c.fillRect(0, 0, w, 512)
  const poly = (color: string, ...points: number[]) => {
    c.fillStyle = color
    c.beginPath()
    for (let i = 0; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1])
    c.closePath()
    c.fill()
  }
  const circle = (color: string, x: number, y: number, r: number) => {
    c.beginPath()
    c.fillStyle = color
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fill()
  }
  const sx = retro ? 3074 : forest ? 953 : 2068,
    sy = retro ? 267 : forest ? 193 : 154
  const glow = c.createRadialGradient(sx, sy, 50, sx, sy, 460)
  glow.addColorStop(0, retro ? '#ffac3b' : '#ffeda9')
  glow.addColorStop(0.41, retro ? '#ff865a80' : '#ffe2a66e')
  glow.addColorStop(1, '#ffca7200')
  c.fillStyle = glow
  c.fillRect(sx - 470, 0, 940, 430)
  if (retro) {
    c.save()
    c.beginPath()
    c.arc(sx, sy, 90, 0, 2 * Math.PI)
    c.clip()
    const sunset = c.createLinearGradient(0, 175, 0, 362)
    sunset.addColorStop(0, '#fffdc8')
    sunset.addColorStop(0.7, '#ffde49')
    sunset.addColorStop(1, '#ff8a53')
    c.fillStyle = sunset
    c.fillRect(sx - 90, sy - 90, 180, 79)
    for (let i = 0; i < 7; i++)
      c.fillRect(sx - 90, sy - 9 + i * 15, 180, 13 - i * 1.5)
    c.restore()
    for (let i = 0; i < 270; i++)
      circle(
        '#fffbdcaa',
        (i * 179) % w,
        90 + ((i * 47) % 123),
        i % 7 ? 0.78 : 1.34,
      )
  } else circle('#fffde2', sx, sy, 40)
  for (let i = 0; i < 37; i++) {
    const x = (i * 171) % w,
      y = 157 + Math.sin(i * 72.135) * 42 + (i % 5) * 26
    const extent = 73 + Math.cos(i * 38.72) * 47
    if (Math.abs(x - sx) < extent + 78) continue
    for (const offset of [-w, 0, w]) {
      const a = x + offset
      if (a + extent < 0 || a - extent > w) continue
      c.save()
      c.translate(a, y)
      c.scale(extent / 93, extent / 172)
      poly(
        retro ? '#ffd19f80' : '#ffffffa8',
        -93,
        6,
        -58,
        -7,
        -40,
        -4,
        -14,
        -29,
        1,
        -32,
        27,
        -12,
        44,
        -16,
        72,
        2,
        93,
        4,
        26,
        9,
      )
      poly(
        retro ? '#fc8592' : '#ffefcf97',
        -86,
        9,
        12,
        6,
        88,
        7,
        46,
        12,
        -41,
        11,
      )
      c.restore()
    }
  }
  if (forest) {
    for (let i = -2; i <= 22; i++) {
      const j = (i + 20) % 20,
        x = (i * w) / 20,
        height = 130 + Math.sin(j * 29.24) * 57
      c.save()
      c.translate(x, 347 - height)
      c.scale(1.5, height / 100)
      poly(
        '#5b8594',
        -129,
        105,
        -51,
        35,
        -31,
        21,
        -23,
        24,
        0,
        0,
        12,
        10,
        24,
        11,
        54,
        39,
        129,
        105,
      )
      poly(
        '#7398a1',
        -129,
        105,
        -51,
        35,
        -31,
        21,
        -23,
        24,
        0,
        0,
        -7,
        41,
        3,
        66,
        -28,
        106,
      )
      poly(
        '#ffead0',
        -63,
        47,
        -31,
        21,
        -22,
        24,
        0,
        0,
        -7,
        41,
        -15,
        33,
        -37,
        54,
        -28,
        35,
        -51,
        52,
        -43,
        38,
      )
      poly(
        '#d7f7fa',
        0,
        0,
        12,
        10,
        24,
        11,
        54,
        39,
        38,
        32,
        45,
        45,
        15,
        23,
        25,
        40,
        3,
        18,
        -7,
        41,
      )
      poly('#466a7d', 37, 63, 20, 41, 84, 92, 86, 100)
      c.restore()
    }
    for (let layer = 0; layer < 3; layer++)
      for (let i = -2; i <= 514; i++) {
        const phase = (i * Math.PI) / 256
        const y =
          285 +
          layer * 47 +
          Math.sin(phase * 15 + layer * 5) * 19 +
          Math.sin(phase * 7 + layer * 3) * 21
        const x = (i * w) / 512
        const tone = ['#619590', '#3f807f', '#2b7273'][layer]
        const height = 5 + Math.abs(Math.sin(i * 85.91)) * 16
        poly(
          tone,
          x - 12,
          y + 28,
          x,
          y - height,
          x + 12,
          y + 28,
          x + 12,
          420,
          x - 12,
          420,
        )
      }
  } else {
    for (let i = -2; i <= 34; i++) {
      const j = (i + 32) % 32,
        x = (i * w) / 32,
        h = (retro ? 347 : 315) + Math.sin(j * 18.52) * 27
      poly(
        retro ? '#b76b8a' : '#8ab9d0',
        x - 153,
        411,
        x - 46,
        h + 32,
        x,
        h,
        x + 67,
        h + 17,
        x + 156,
        411,
      )
      poly(
        retro ? '#ff8c84' : '#c6dbe2',
        x - 93,
        h + 70,
        x - 46,
        h + 32,
        x,
        h,
        x - 19,
        h + 42,
      )
    }
    for (let i = 0; i < 160; i++) {
      const x = (i * w) / 160
      const y = 347 - 21 * Math.sin(i * 3.52) - 32 * Math.sin(i * 0.51)
      c.fillStyle = retro ? '#875991' : '#75a9c6'
      c.fillRect(x, y, 27, 415 - y)
      c.fillStyle = retro ? '#e4809b' : '#accdda'
      c.fillRect(x, y, 7, 415 - y)
    }
    for (const x of [145, 932, 1710, 2601, 3622]) {
      for (let j = -4; j <= 4; j++) {
        const left = x + 39 * j,
          h = 247 + Math.cos((x + j) * 31.37) * 29 + Math.abs(j) * 18
        c.fillStyle = retro ? '#5f5088' : '#5180a7'
        c.fillRect(left, h, 38, 410 - h)
        c.fillRect(left + 6, h - 9, 21, 11)
        c.fillStyle = retro ? '#a36897' : '#80acc5'
        c.fillRect(left + 4, h, 9, 410 - h)
        if (!j) c.fillRect(left + 14, h - 38, 3, 33)
        c.fillStyle = retro ? '#ffe399' : '#cfecfb'
        for (let i = 0; i < 15; i++)
          for (let k = 0; k < 4; k++)
            if ((i + k + j) % 3 === 0)
              c.fillRect(left + 4 + k * 8, h + i * 8 + 7, 4, 2)
      }
    }
    if (retro) {
      // Port cranes silhouetted inland beyond the palms.
      for (const x of [534, 748, 2080, 2391, 3401]) {
        for (const j of [-1, 1]) {
          poly(
            '#754475',
            x + 31 * j - 9,
            401,
            x + 19 * j,
            259,
            x + 26 * j,
            259,
            x + 31 * j + 12,
            401,
          )
        }
        poly('#754475', x - 82, 298, x + 103, 298, x + 103, 307, x - 82, 307)
        poly('#754475', x + 62, 302, x - 58, 189, x - 63, 195, x + 48, 302)
        poly('#754475', x - 87, 299, x - 62, 189, x - 58, 195, x - 83, 299)
      }
    } else {
      for (const x of [402, 1553, 2503, 3221]) {
        poly('#fffdf28e', x, 0, x + 323, 219, x + 320, 219, x - 23, 0)
        poly('#fffdf28e', x + 21, 0, x + 334, 219, x + 332, 219, x + 8, 0)
      }
    }
  }
  const mist = c.createLinearGradient(0, forest ? 260 : 301, 0, horizon)
  mist.addColorStop(0, '#ffffff00')
  mist.addColorStop(1, retro ? '#ffaeaf' : forest ? '#c6e9dd' : '#c9f3ff')
  c.fillStyle = mist
  c.fillRect(0, 229, w, 300)
}
