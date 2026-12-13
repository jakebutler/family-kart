import * as T from 'three'
import { box, batch } from './geometry'
import { colors } from '../contracts'
import { ARENA, OBSTACLES, SPAWNS, PADS } from '../sim/arena'

const navy = '#173256',
  white = '#fff9da',
  gold = '#ffb61f'
const trim = ['#ed3f63', '#0b88da', '#ff9b1a', '#03ae98']
const { halfX: w, halfZ: d, corner } = ARENA

export function paint(
  width: number,
  height: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const surface = document.createElement('canvas')
  surface.width = width
  surface.height = height
  draw(surface.getContext('2d')!)
  const map = new T.CanvasTexture(surface)
  map.colorSpace = T.SRGBColorSpace
  return map
}

function turf() {
  // Paint in metres so every chalk mark follows the same layout as physics.
  const scale = 24
  const map = paint(2 * w * scale, 2 * d * scale, (c) => {
    c.scale(scale, scale)
    c.translate(w, d)
    c.beginPath()
    c.roundRect(-w, -d, 2 * w, 2 * d, corner)
    c.clip()
    for (let x = -w; x < w; x += 6)
      for (let z = -d; z < d; z += 6) {
        const i = (x + w) / 6,
          j = (z + d) / 6
        c.fillStyle = ['#31ad73', '#36b978', '#3bbe74', '#45ca7b'][
          (i % 2) + 2 * (j % 2)
        ]
        c.fillRect(x, z, 6, 6)
      }
    c.fillStyle = '#ffffff18'
    let seed = 42
    function random() {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let i = 0; i < 33000; i++)
      c.fillRect(
        w * (2 * random() - 1),
        d * (2 * random() - 1),
        0.05,
        0.08 + random() * 0.09,
      )
    const circle = (
      x: number,
      y: number,
      r: number,
      color: string,
      fill = true,
    ) => {
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      if (fill) {
        c.fillStyle = color
        c.fill()
      } else {
        c.strokeStyle = color
        c.stroke()
      }
    }
    const border = (inset: number) => {
      c.beginPath()
      c.roundRect(
        -w + inset,
        -d + inset,
        2 * (w - inset),
        2 * (d - inset),
        corner - inset,
      )
      c.stroke()
    }
    c.strokeStyle = '#1b815f'
    c.lineWidth = 1.16
    border(0.58)
    c.strokeStyle = '#e4ffe1'
    c.lineWidth = 0.17
    border(1.22)
    c.fillStyle = '#e8ffffb8'
    c.fillRect(-0.08, -d + 1.22, 0.16, 2 * d - 2.44)
    for (const side of [-1, 1]) {
      c.strokeStyle = '#e8ffffba'
      c.strokeRect((w - 1.22) * side, -10, -side * 7.6, 20)
      circle((w - 6) * side, 0, 0.23, '#edfff6')
    }
    circle(0, 0, 6.45, '#159a70')
    circle(0, 0, 6.48, '#ecffdd', false)
    circle(0, 0, 5.78, '#62deb0', false)
    const star = (r: number, y: number, color: string) => {
      c.beginPath()
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
          s = (i % 2 ? 0.53 : 1) * r
        c.lineTo(Math.sin(a) * s, y - Math.cos(a) * s)
      }
      c.closePath()
      c.fillStyle = color
      c.fill()
    }
    star(5.14, 0.4, '#137a66')
    star(5.1, 0.14, white)
    star(4.37, 0.16, '#ffce33')
    star(3.36, 0.18, '#ffdf50')
    SPAWNS.forEach(({ x, z, yaw }, i) => {
      c.save()
      c.translate(x, z)
      c.rotate(yaw)
      circle(0, 0, 2.24, '#143d6090')
      c.lineWidth = 0.21
      circle(0, 0, 2.18, white, false)
      c.lineWidth = 0.34
      circle(0, 0, 1.82, colors[i], false)
      for (const offset of [-2.89, -3.65]) {
        c.beginPath()
        c.moveTo(-0.9, offset + 0.25)
        c.lineTo(0, offset - 0.24)
        c.lineTo(0.9, offset + 0.25)
        c.strokeStyle = white
        c.stroke()
      }
      c.restore()
    })
    for (const { x, z, r } of OBSTACLES) {
      circle(x, z, r + 0.64, '#23614c80')
      c.lineWidth = 0.12
      circle(x, z, r + 0.57, '#efffcc', false)
    }
    for (const { x, z } of PADS) {
      circle(x, z, ARENA.padRadius + 0.18, navy)
      circle(x, z, ARENA.padRadius, '#17618d')
      circle(x, z, ARENA.padRadius - 0.25, '#0f436a')
      circle(x, z, 0.81, '#a2ddfd', false)
    }
  })
  map.anisotropy = 4
  const field = new T.Mesh(
    new T.PlaneGeometry(w * 2, d * 2),
    new T.MeshBasicMaterial({ map, alphaTest: 0.5 }),
  )
  field.rotation.x = -Math.PI / 2
  return field
}

const shrub = new T.DodecahedronGeometry(1)
const drum = new T.CylinderGeometry(1, 1, 1, 24)
const paintCache = new Map<string, T.MeshLambertMaterial>()
export function solid(
  g: T.Group,
  shape: T.BufferGeometry,
  color: string,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy = sx,
  sz = sx,
) {
  if (!paintCache.has(color))
    paintCache.set(color, new T.MeshLambertMaterial({ color }))
  const m = new T.Mesh(shape, paintCache.get(color))
  m.scale.set(sx, sy, sz)
  m.position.set(x, y, z)
  g.add(m)
  return m
}

function bumper(x: number, z: number, r: number) {
  const g = new T.Group()
  g.position.set(x, 0, z)
  solid(g, drum, navy, 0, 0.27, 0, r, 0.54)
  solid(g, drum, '#e83d58', 0, 0.79, 0, r - 0.17, 0.99)
  solid(g, drum, '#ffb625', 0, 1.19, 0, r, 0.39)
  solid(g, drum, '#fff1b9', 0, 1.39, 0, r - 0.18, 0.08)
  solid(g, drum, '#f95a48', 0, 1.44, 0, r - 0.39, 0.15)
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    const item = box(
      g,
      white,
      (r - 0.17) * Math.sin(a),
      0.77,
      (r - 0.17) * Math.cos(a),
      0.52,
      0.49,
      0.1,
    )
    item.rotation.y = a
    item.rotation.z = 0.37
  }
  for (const dx of [-1, 1]) {
    box(g, white, 0, 1.53, 0, 3.21, 0.05, 0.65).rotation.y = 0.78 * dx
  }
  batch(g)
  return g
}

function boundary(g: T.Group) {
  const x = w - corner,
    z = d - corner,
    r = corner + 0.33
  const path = new T.Path()
  path.moveTo(-x, -z - r)
  for (let j = 0; j < 4; j++) {
    const a = ((j - 1) * Math.PI) / 2
    path.absarc(
      j > 1 ? -x : x,
      j > 0 && j < 3 ? z : -z,
      r,
      a,
      a + Math.PI / 2,
      false,
    )
  }
  path.closePath()
  const points = path.getSpacedPoints(128)
  for (let i = 0; i < 128; i++) {
    const a = points[i],
      b = points[i + 1],
      len = a.distanceTo(b) + 0.03
    const m = new T.Group()
    m.position.set((a.x + b.x) / 2, 0, (a.y + b.y) / 2)
    m.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x)
    g.add(m)
    box(m, navy, 0, 0.44, 0, len, 0.88, 0.7)
    box(m, i % 4 < 2 ? '#12b1cb' : white, 0, 0.75, 0, len, 0.42, 0.76)
    box(m, '#294575', 0, 1.02, 0, len, 0.14, 0.73)
    if (i % 2 === 0) box(m, navy, -len / 2, 0.63, 0, 0.18, 1.26, 0.8)
  }
}

function stand(group: T.Group, z: number, texture: T.Texture) {
  const g = new T.Group()
  group.add(g)
  g.position.set(0, 0, z)
  g.rotation.y = z < 0 ? 0 : Math.PI
  for (let row = 0; row < 5; row++) {
    box(g, '#344b76', 0, 1 + row * 0.41, -row * 1.05, 29, 2 + 0.82 * row, 1.13)
    box(g, '#93a6be', 0, 2.03 + row * 0.82, -row * 1.05, 29, 0.13, 1.12)
    for (let j = 0; j < 34; j++) {
      const x = (j - 16.5) * 0.83 + 0.12 * Math.cos(j * row),
        y = 2.39 + row * 0.82 + 0.14 * Math.sin(j * 7 + row * 13)
      if ((row * 3 + j) % 11 === 0) continue
      const shirt = trim[(7 * row + 13 * j + (j % 5)) % 4]
      box(g, shirt, x, y, -row * 1.05, 0.58, 0.63, 0.56)
      box(
        g,
        ['#ffd399', '#b27552', '#f5a66f'][(row + j) % 3],
        x,
        y + 0.54,
        -row * 1.05,
        0.46,
        0.47,
        0.47,
      )
      if (j % 3 === 1)
        box(g, j % 2 ? navy : white, x, y + 0.79, -row * 1.05, 0.55, 0.15, 0.61)
    }
  }
  box(g, '#124168', 0, 1.02, 0.6, 29, 1.98, 0.2)
  for (const s of [-1, 1]) {
    box(g, navy, s * 13.33, 5.5, -3.78, 0.6, 11, 0.6)
    box(g, '#fcbb29', s * 13.33, 10.44, -2.81, 0.53, 0.53, 6.3)
  }
  box(g, '#153359', 0, 9.14, -1.86, 30, 0.49, 6.47)
  box(g, '#139cc3', 0, 9.49, -1.86, 30.54, 0.27, 6.88)
  box(g, '#ffd21b', 0, 9.36, 1.62, 30.54, 0.46, 0.14)
  box(g, navy, 0, 9.99, 1.85, 17.28, 2.79, 0.26)
  const board = new T.Mesh(
    new T.PlaneGeometry(16.9, 2.62),
    new T.MeshBasicMaterial({ map: texture }),
  )
  board.position.set(0, 10, 2)
  g.add(board)
}

function scenery(group: T.Group) {
  const sign = paint(1024, 160, (c) => {
    c.fillStyle = '#132958'
    c.fillRect(0, 0, 1024, 160)
    for (const a of [0, 944])
      for (let x = 0; x < 2; x++)
        for (let y = 0; y < 4; y++) {
          c.fillStyle = (x + y) % 2 ? white : '#254679'
          c.fillRect(a + x * 40, y * 40, 40, 40)
        }
    c.fillStyle = '#fffdde'
    c.font = 'italic 900 96px sans-serif'
    c.textAlign = 'center'
    c.fillText('LOS ALAMOS', 512, 115, 784)
  })
  for (const s of [-1, 1]) stand(group, s * (d + 12.5), sign)
  for (const side of [-1, 1]) {
    const g = new T.Group()
    group.add(g)
    g.position.set(side * (w + 11.5), 0, 0)
    g.rotation.y = (-side * Math.PI) / 2
    for (const a of [-1, 1]) {
      box(g, navy, 5.5 * a, 2.4, 0, 0.37, 4.8, 0.35)
      box(g, white, a * 5.5, 2.38, 0.21, 0.29, 4.76, 0.29)
    }
    box(g, white, 0, 4.73, 0.21, 11.3, 0.33, 0.34)
    for (let i = -9; i <= 9; i++)
      box(g, '#98a7ab', i * 0.55, 2.37, 0, 0.055, 4.74, 0.06)
    for (let i = 1; i <= 8; i++)
      box(g, '#adbfcc', 0, i * 0.55, 0, 11.05, 0.066, 0.05)
    for (const x of [-18, 18]) {
      box(g, navy, x, 7, 0, 0.42, 14, 0.42)
      box(g, '#2a5873', x, 13, 0, 5.84, 2.69, 0.39)
      for (let a = 0; a < 2; a++)
        for (let b = 0; b < 5; b++)
          box(
            g,
            '#fffcc8',
            x + (b - 2) * 1.1,
            12.42 + 1.12 * a,
            0.27,
            0.92,
            0.91,
            0.24,
          )
    }
  }
  const trunk = new T.CylinderGeometry(0.28, 0.44, 1, 7, 1, true)
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30,
      x = (w + 22 + Math.cos(15 * i) * 5) * Math.cos(a),
      z = (d + 23 + Math.sin(i * 23) * 5) * Math.sin(a)
    const h = 6 + Math.cos(i * 6) ** 2 * 5
    solid(group, trunk, '#9f6650', x, h * 0.46, z, 1, h * 0.92, 1)
    const purple = i % 7 === 0
    solid(
      group,
      shrub,
      purple ? '#be83eb' : '#44b560',
      x,
      h,
      z,
      3.47,
      3.8,
      3.41,
    )
    solid(
      group,
      shrub,
      purple ? '#cba2fd' : '#87cf4b',
      x - 2.11,
      h - 1,
      z + 0.92,
      2.41,
    )
  }
  // Keep posts farther back than the camera at every point on the wall.
  for (const side of [-1, 1]) {
    for (const x of [-28, -18, 18, 28]) {
      const z = side * (d + 12)
      box(group, navy, x, 4.34, z, 0.17, 8.68, 0.17)
      box(group, gold, x, 8.68, z, 0.36, 0.4, 0.36)
      for (let i = 0; i < 4; i++)
        box(group, trim[i], x, 7.91 - i * 1.14, z, 1.71, 1.14, 0.21)
    }
  }
}

export function park(scene: T.Scene) {
  const g = new T.Group()
  const track = paint(1408, 1024, (c) => {
    c.scale(16, 16)
    c.translate(44, 32)
    c.fillStyle = '#80c66d'
    c.fillRect(-44, -32, 88, 64)
    const edge = (span: number, color: string, width: number) => {
      c.strokeStyle = color
      c.lineWidth = width
      c.beginPath()
      c.roundRect(
        -w - span,
        -d - span,
        2 * (w + span),
        2 * (d + span),
        corner + span,
      )
      c.stroke()
    }
    edge(2.7, '#bf5948', 5.85)
    edge(5.73, '#f9ebbf', 0.21)
    edge(6.71, '#6caf67', 0.28)
    for (let i = 0; i < 4; i++) edge(1.53 + i * 1.03, '#ecaf8d', 0.09)
  })
  const lanes = new T.Mesh(
    new T.PlaneGeometry(88, 64),
    new T.MeshBasicMaterial({ map: track }),
  )
  lanes.rotation.x = -Math.PI / 2
  lanes.position.y = -0.018
  scene.add(lanes)
  box(g, '#79cb71', 0, -0.18, 0, 380, 0.32, 380)
  boundary(g)
  scenery(g)
  batch(g)
  scene.add(g, turf())
  return OBSTACLES.map(({ x, z, r }) => {
    const m = bumper(x, z, r)
    scene.add(m)
    return { m, x, z, r }
  })
}

// Blue foothills behind the stadium. The wrapping contour shares endpoints.
export function parkSky() {
  const map = paint(3072, 512, (c) => {
    const gradient = c.createLinearGradient(0, 190, 0, 438)
    gradient.addColorStop(0, '#2d8bf4')
    gradient.addColorStop(0.5, '#68cdff')
    gradient.addColorStop(1, '#fff2bd')
    c.fillStyle = gradient
    c.fillRect(0, 0, 3072, 512)
    for (let i = 0; i < 18; i++) {
      const x = i * 162 + 71,
        y = 274 + Math.cos(i * 1.2) * 33
      c.fillStyle = '#ffffff90'
      c.beginPath()
      c.roundRect(x - 33, y - 5, 99, 25, 13)
      c.fill()
      c.beginPath()
      c.arc(x + 9, y - 3, 23, 0, Math.PI * 2)
      c.fill()
      c.beginPath()
      c.arc(x + 31, y - 2, 16, 0, Math.PI * 2)
      c.fill()
    }
    for (let layer = 0; layer < 3; layer++) {
      c.fillStyle = ['#90caea', '#78b4d2', '#6cabc2'][layer]
      c.beginPath()
      c.moveTo(0, 510)
      for (let i = 0; i <= 108; i++) {
        const a = (i * Math.PI) / 54
        c.lineTo(
          (i * 3072) / 108,
          335 +
            29 * layer +
            21 * Math.sin(a * 7 + layer * 4) +
            17 * Math.sin(a * 18 + layer * 3) +
            5 * Math.cos(a * 41),
        )
      }
      c.lineTo(3072, 512)
      c.fill()
    }
  })
  map.wrapS = T.RepeatWrapping
  return new T.Mesh(
    new T.CylinderGeometry(146, 146, 110, 80, 1, true),
    new T.MeshBasicMaterial({ side: T.BackSide, fog: false, map }),
  )
}
