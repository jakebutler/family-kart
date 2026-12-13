import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { pose } from '../sim'
import { group, part, disc, plate, sides } from './garage'
import { box } from './geometry'
import { station, panel, beside, type DistrictPlan } from './district'

const navy = '#292245',
  deep = '#402447',
  rose = '#f53271',
  glow = '#ffeca9',
  cyan = '#43fce7',
  ivory = '#fff2d2'
const shops = [
  ['SUNSET', 'surf supplies', '#479997', '#dbfcd9', '#f98162'],
  ['LOOP', 'records', '#765da8', '#fff0a5', '#ff4780'],
  ['POPPY', 'flowers', '#e59b80', '#653964', '#fd4778'],
  ['FOURTH', 'coffee', '#b23844', '#fff8cb', '#ffad42'],
  ['JELLY', 'ice cream', '#8bbec2', '#fff2d5', '#ed7699'],
  ['REWIND', 'vintage', '#85549f', '#75ffe3', '#ff8c52'],
] as const

function shop(g: T.Group, n: number) {
  const [, , wall, lamp, accent] = shops[n]
  const h = 5.25 + (n % 3) * 0.7
  box(g, '#aa565d', 0.32, 0.014, 0.71, 12.56, 0.036, 9.73)
  box(g, wall, 0, h / 2, 0, 12, h, 7.6)
  box(g, accent, 0, 0.33, 0, 12.1, 0.67, 7.74)
  box(g, navy, 0, h - 0.11, 0, 12.6, 0.25, 8)
  box(g, lamp, 0, h + 0.086, 0, 12.65, 0.15, 8.1)
  box(g, '#644668', -3.18, h + 0.54, 0.33, 3.52, 0.87, 2.1)
  for (const sign of sides) {
    // Tiered glazing, warm merchandise and reflections behind the awning.
    const x = 3.34 * sign
    box(g, deep, x, 1.98, 3.81, 4.69, 2.91, 0.15)
    box(g, '#524884', x, 2.38, 3.91, 4.29, 1.68, 0.12)
    box(g, '#9981c1', x, 2.98, 3.98, 4.27, 0.45, 0.04)
    box(g, '#fad569', x, 2.66, 4, 4.25, 0.088, 0.07)
    for (let i = -2; i <= 2; i++)
      box(
        g,
        [accent, '#ffa76e', '#ed5276', lamp][(i + n + 2) % 4],
        x + i * 0.73,
        1.27,
        3.96,
        0.64,
        0.7 + 0.48 * (i % 2),
        0.14,
      )
    box(g, ivory, x, 1.98, 4.055, 0.12, 2.91, 0.11)
    box(g, lamp, x, 0.66, 4.08, 4.69, 0.28, 0.52)
    box(g, deep, 6.04 * sign, 2.42, 0, 0.1, 3.5, 6.66)
    box(g, accent, 6.12 * sign, 2.87, 0, 0.12, 0.14, 6.48)
  }
  box(g, navy, 0, 1.49, 3.84, 1.49, 2.97, 0.19)
  box(g, '#7068a0', 0, 1.84, 3.96, 1.2, 1.84, 0.05)
  box(g, lamp, -0.43, 1.27, 4, 0.1, 0.56, 0.14)
  for (let j = -7; j <= 7; j++) {
    const x = j * 0.77
    box(g, j % 2 ? accent : ivory, x, 3.39, 4.55, 0.77, 0.18, 1.89).rotation.x =
      0.27
    box(g, j % 2 ? accent : ivory, x, 3.01, 5.42, 0.77, 0.35, 0.13)
  }
  box(g, deep, 0, 4.45, 3.99, 6.13, 1.58, 0.21)
  box(g, accent, 0, 5.19, 4.14, 6.25, 0.12, 0.16)
  box(g, lamp, 0, 3.7, 4.14, 6.17, 0.1, 0.16)
}
function signs() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 1024
  const c = canvas.getContext('2d')!
  shops.forEach(([name, desc, , lamp, accent], i) => {
    c.fillStyle = deep
    c.fillRect(0, i * 160, 512, 160)
    c.save()
    c.translate(256, i * 160 + 4)
    c.fillStyle = lamp
    c.textAlign = 'center'
    c.font = 'italic 900 86px sans-serif'
    c.shadowBlur = 13
    c.shadowColor = accent
    c.fillText(name, 0, 87, 474)
    c.fillStyle = ivory
    c.font = '700 35px sans-serif'
    c.fillText(desc.toUpperCase().split('').join(' '), 0, 136)
    c.restore()
  })
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const ink = new T.MeshBasicMaterial({ map })
  const signs = shops.map((_, i) => {
    const geo = new T.PlaneGeometry(5.92, 1.33)
    const uv = geo.getAttribute('uv')
    for (let j = 0; j < 4; j++)
      uv.setY(j, 1 - (i * 160 + 6 + (1 - uv.getY(j)) * 148) / 1024)
    return geo
  })
  // Atlas the marquees in the same visibility blocks as their shops.
  const facades = new Map<T.Group, T.BufferGeometry[]>()
  return {
    add(block: T.Group, pose: T.Group, n: number) {
      pose.updateMatrix()
      const surface = signs[n]
        .clone()
        .translate(0, 4.45, 4.12)
        .applyMatrix4(pose.matrix)
      if (!facades.has(block)) facades.set(block, [])
      facades.get(block)!.push(surface)
    },
    finish() {
      for (const [block, faces] of facades)
        block.add(new T.Mesh(mergeGeometries(faces), ink))
    },
  }
}
function marque(
  g: T.Group,
  t: string,
  left: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  panel(g, left, y, z, w, h, (c) => {
    c.fillStyle = glow
    c.fillRect(0, 0, 512, 128)
    c.fillStyle = deep
    c.font = '900 74px sans-serif'
    c.textAlign = 'center'
    c.fillText(t, 256, 93, 490)
  })
}
function theatre(g: T.Group) {
  box(g, '#e79e68', 0, 4, 0, 16, 8, 9.6)
  box(g, ivory, 0, 7.91, 0, 16.21, 0.56, 9.92)
  for (const i of sides) {
    for (let j = 0; j < 4; j++) {
      const h = 8.46 - (j % 2) * 0.63
      box(g, '#ffd48d', i * (1.67 + j * 1.81), h / 2, 4.84, 0.49, h, 0.53)
      box(g, rose, i * (1.67 + j * 1.81), h / 2, 5.17, 0.12, h, 0.19)
    }
    box(g, deep, 4.82 * i, 2.11, 5.11, 2.54, 3.54, 0.32)
    box(g, '#245383', 4.82 * i, 2.11, 5.31, 2.19, 3.24, 0.13)
    box(g, rose, 4.82 * i, 1.55, 5.39, 2.21, 0.12, 0.15)
    box(g, ivory, 4.82 * i, 2.11, 5.48, 0.12, 3.39, 0.11)
  }
  box(g, rose, 0, 2.11, 5.71, 3.19, 4.22, 2.26)
  box(g, navy, 0, 2.47, 6.97, 2.81, 1.73, 0.12)
  box(g, cyan, 0, 2.67, 7.06, 2.7, 0.18, 0.12)
  box(g, glow, 0, 1.54, 6.97, 3.09, 0.23, 0.44)
  for (const i of sides) {
    for (let j = 0; j < 4; j++) {
      box(
        g,
        navy,
        i * (1.04 + j * 0.21),
        6.28,
        5.83,
        0.31,
        4.16 - j * 0.53,
        0.28,
      )
    }
  }
  const marquee = group(g, 0, 4.65, 6.86)
  box(marquee, navy, 0, 0, 0, 14.88, 2.23, 4.35)
  marque(marquee, 'FAMILY  KART', 0, 0, 2.2, 12.79, 1.25)
  for (const i of sides) {
    const wall = group(marquee, 7.48 * i, 0, 0)
    wall.rotation.y = (i * Math.PI) / 2
    marque(wall, 'ART', 0, 0, 0, 4.13, 1.21)
    for (let j = 0; j < 3; j++) {
      box(
        marquee,
        [rose, glow, cyan][j],
        0,
        i * (0.68 + 0.26 * j),
        0,
        15.06,
        0.16,
        4.72,
      )
    }
  }
  // Projecting theatre blade. Readable before the shop facade comes into view.
  const blade = group(g, 0, 10.2, 7.24)
  box(blade, navy, 0, 0, 0, 0.89, 8.98, 3.12)
  for (const sign of sides) {
    const face = group(blade, 0.5 * sign, 0, 0)
    face.rotation.y = (sign * Math.PI) / 2
    for (const j of sides) {
      box(face, rose, 1.46 * j, 0, 0, 0.21, 8.93, 0.16)
      box(face, glow, 1.21 * j, 0, 0, 0.14, 8.93, 0.13)
      box(face, rose, 0, 4.42 * j, 0, 3.06, 0.16, 0.14)
    }
    for (const [j, ch] of ['A', 'R', 'T'].entries()) {
      panel(face, 0, 2.46 - j * 2.46, 0.11, 2.24, 2.46, (c) => {
        c.fillStyle = navy
        c.fillRect(0, 0, 512, 128)
        c.save()
        c.scale(4.05, 1)
        c.font = '900 109px sans-serif'
        c.textAlign = 'center'
        c.shadowBlur = 13
        c.shadowColor = rose
        c.fillStyle = '#fff1b4'
        c.fillText(ch, 63, 103)
        c.restore()
      })
    }
  }
  for (let j = 0; j < 3; j++)
    box(
      blade,
      [cyan, rose, glow][j],
      0,
      4.58 + j * 0.31,
      0,
      1.26,
      0.28,
      3.52 - j * 0.66,
    )
}
function vinyl(g: T.Group) {
  disc(g, navy, 0, 0, 0, 1.62, 0.38, 24)
  disc(g, rose, 0, 0, 0.23, 1.56, 0.09, 24)
  disc(g, navy, 0, 0, 0.29, 1.45, 0.09, 24)
  for (const r of [0.79, 1.12, 1.28])
    part(g, '#756a9b', new T.RingGeometry(r, r + 0.035, 24), 0, 0, 0.346)
  disc(g, glow, 0, 0, 0.41, 0.58, 0.18)
  disc(g, navy, 0, 0, 0.52, 0.19, 0.06)
}
function mug(g: T.Group) {
  part(g, ivory, new T.TorusGeometry(0.54, 0.16, 5, 13), 0.7, -0.37, 0.08)
  disc(g, ivory, 0, -0.39, 0, 0.94, 0.21, 20)
  box(g, ivory, 0, -0.19, 0.12, 1.88, 0.74, 0.21)
  box(g, rose, 0, -0.44, 0.27, 1.74, 0.29, 0.12)
  box(g, cyan, 0, -1.28, 0.14, 2.81, 0.17, 0.18)
  for (const i of [-1, 0, 1])
    for (const j of sides)
      box(g, glow, i * 0.42, 0.74 + j * 0.22, 0, 0.14, 0.53, 0.15).rotation.z =
        j * 0.32
}
function diner(g: T.Group) {
  plate(
    g,
    rose,
    0,
    0,
    0,
    [
      0, 1.65, 0.49, 0.54, 1.61, 0.5, 0.67, -0.26, 1.04, -1.51, 0, -0.79, -1.04,
      -1.51, -0.67, -0.26, -1.61, 0.5, -0.49, 0.54,
    ],
    0.34,
  )
  disc(g, glow, 0, 0.04, 0.21, 0.61, 0.13)
}
function surf(g: T.Group) {
  for (const i of sides) {
    const deck = group(g, i * 0.4, 0, 0)
    deck.rotation.z = -i * 0.46
    plate(
      deck,
      i === 1 ? cyan : rose,
      0,
      0,
      0,
      [
        0, 1.81, 0.31, 1.36, 0.41, 0.45, 0.29, -1.32, 0, -1.46, -0.29, -1.32,
        -0.41, 0.45, -0.31, 1.36,
      ],
      0.18,
    )
    box(deck, glow, 0, 0, 0.12, 0.11, 2.53, 0.11)
  }
}
function blade(g: T.Group, n: number) {
  box(g, navy, 0, 3.64, 0, 0.16, 7.28, 0.17)
  box(g, navy, 0, 7.2, 0, 2.97, 0.23, 0.17)
  const icon = group(g, 0, 6.18, 0.17)
  ;[surf, vinyl, diner, mug, diner, vinyl][n](icon)
}
function lamp(g: T.Group) {
  box(g, deep, 0, 2.66, 0, 0.13, 5.32, 0.14)
  box(g, navy, 0, 0.38, 0, 0.44, 0.76, 0.44)
  box(g, rose, 0, 0.78, 0, 0.37, 0.17, 0.37)
  box(g, deep, 0, 4.65, 0, 1.63, 0.13, 0.12)
  for (const i of sides) {
    box(g, deep, 0.75 * i, 4.94, 0, 0.14, 0.67, 0.12)
    part(g, glow, new T.IcosahedronGeometry(0.41), i * 0.75, 5.38, 0)
  }
}
export function retro(plan: DistrictPlan) {
  const { route: r, instance, section, lots, plant } = plan
  const entrance = station(r, '4th Street', 0.06)
  const end = Math.min(r.length - 6, station(r, 'Neon Mile', 0.42) + 39)
  const start = Math.max(0, entrance - 15)
  const reel = station(r, 'Art Theatre', 0.3)
  beside(plan, reel, 1, 18.5, 10, theatre)
  welcome(plan, station(r, 'Retro Row', 0.22) + 6)
  const decal = signs()
  const places = [
    ['Vinyl Alley', 1],
    ['Vintage Market', 5],
    ['Coffee House', 3],
    ['Retro Row', 0],
  ] as const
  for (let k = 0, s = start + 4; s < end; s += 13.15, k++) {
    for (const side of sides) {
      const t = s + side * 1.36
      const p = pose(t, side * 15.33)
      if (lots.space(p, 6.47) < 6.47) continue
      const a = -p.yaw - (side * Math.PI) / 2
      const name = places.find(([name]) =>
        r.landmarks.some((l) => l.name === name && Math.abs(l.s - s) < 13),
      )
      const n =
        name?.[1] ??
        Math.abs(k * 7 + side * 2 + Math.floor(k / 4)) % shops.length
      instance(t, 'shop' + n, (g) => shop(g, n), p, a)
      const face = new T.Group()
      face.position.set(p.x, 0, p.z)
      face.rotation.y = a
      decal.add(section(t), face, n)
      const point = pose(t, side * 9.8)
      if (
        ((k + side + 3) % 3 === 0 || name) &&
        lots.space(pose(t, side * 8.62), 0.91) > 0.9
      ) {
        instance(
          t,
          'blade' + n,
          (g) => blade(g, n),
          point,
          -p.yaw - side * 0.31,
        )
        lots.reserve(point, 1.48)
      }
      lots.reserve(p, 6.47)
    }
  }
  decal.finish()
  for (let k = 0, s = start; s < end; s += 23.86, k++) {
    // A second row of parapets and roof lights behind the shopping street.
    for (const side of sides) {
      const p = pose(s, side * 36)
      if (lots.space(p, 10) < 10) continue
      const h = 8.7 + Math.sin(k * 3.72 + side) * 3.6
      const g = group(section(s), p.x, 0, p.z)
      g.rotation.y = -p.yaw - (side * Math.PI) / 2
      box(g, k % 2 ? '#744879' : '#9d5578', 0, h / 2, 0, 17.66, h, 6.75)
      box(g, deep, 0, h, 0, 17.83, 0.42, 7)
      for (let i = -4; i <= 4; i++)
        box(g, i % 2 ? glow : deep, i * 1.85, h - 2, 3.41, 1.32, 1.33, 0.17)
      lots.reserve(p, 10)
    }
  }
  for (let k = 0, s = 5; s < r.length; s += 8.1, k++) {
    for (const side of sides) {
      const p = pose(s, side * 8.41)
      if (
        lots.space(p, 0.76) < 0.76 ||
        r.landmarks.some((l) => Math.abs(l.s - s) < 6)
      )
        continue
      const h = 7.8 + 2.79 * Math.sin(k * 1.33)
      if (k % 3 === 1) instance(s, 'lamp', lamp, p, -p.yaw)
      else if (k % 3 === 2 || s < end) plant(s, p, k + 1, h, true)
      lots.reserve(p, 0.76)
    }
  }
  return (s: number) => s > start && s < end
}
function welcome(plan: DistrictPlan, s: number) {
  const p = pose(s)
  const g = group(plan.section(s), p.x, 0, p.z)
  g.rotation.y = -p.yaw
  for (const sign of sides) {
    box(g, navy, sign * 6.46, 3.31, 0, 0.33, 6.62, 0.39)
    box(g, cyan, sign * 6.46, 3.24, 0.22, 0.12, 6.32, 0.08)
    for (let j = 0; j < 3; j++) {
      const bar = box(
        g,
        [rose, glow, cyan][j],
        sign * 5.28,
        6.96 - j * 0.43,
        0,
        4.66 - j * 0.51,
        0.23,
        0.44,
      )
      bar.rotation.z = sign * 0.22
    }
    plan.lots.reserve(pose(s, 6.46 * sign), 1.31)
  }
  box(g, navy, 0, 6.69, 0, 10.86, 2.69, 0.54)
  box(g, rose, 0, 6.69, 0, 10.67, 2.54, 0.6)
  panel(g, 0, 6.69, 0.32, 10.32, 2.29, (c) => {
    c.fillStyle = navy
    c.fillRect(0, 0, 512, 128)
    c.textAlign = 'center'
    c.font = '900 27px sans-serif'
    c.fillStyle = cyan
    c.fillText('4 T H   S T R E E T', 256, 33)
    c.font = 'italic 900 78px sans-serif'
    c.shadowBlur = 12
    c.shadowColor = rose
    c.fillStyle = glow
    c.fillText('RETRO ROW', 256, 108, 472)
  })
}
