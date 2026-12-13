import * as T from 'three'
import { pose } from '../sim'
import { nearest, type RaceRoute, type Point } from '../routes'
import { box } from './geometry'
import { part, group, sides } from './garage'

const ivory = '#fff7df',
  ash = '#9fa6ba',
  ink = '#393451',
  cedar = '#90372d',
  red = '#f72a35'
const canopy = new T.DodecahedronGeometry(1)
function blossom(g: T.Group, x: number, z: number, seed: number) {
  const tree = group(g, x, 0, z)
  tree.rotation.y = seed * 4.2
  const h = 3.1 + Math.sin(seed) * 0.51
  box(tree, '#542a42', 0, h / 2, 0, 0.39, h, 0.4)
  for (const s of sides) {
    box(tree, '#542a42', s * 0.61, h - 0.29, 0, 0.24, 2.18, 0.25).rotation.z =
      -s * 0.71
  }
  for (let i = 0; i < 6; i++) {
    const a = i * 1.256
    const r = i === 5 ? 0 : 1.35
    const puff = part(
      tree,
      ['#ff8ca7', '#ffaeb5', '#ef659d', '#ff9ebc', '#ffbcd0', '#ffd3d8'][i],
      canopy,
      r * Math.cos(a),
      h + (i === 5 ? 1.56 : 0.53 + 0.34 * Math.cos(i * 4.72)),
      r * Math.sin(a),
    )
    puff.scale.set(1.64, 1.31, 1.64)
  }
  const ground = part(
    tree,
    '#689e82',
    new T.CircleGeometry(2.05, 9),
    0.6,
    0.022,
    0.33,
  )
  ground.rotation.x = -Math.PI / 2
}

function lantern(g: T.Group, x: number, y: number, z: number) {
  box(g, ink, x, y, z, 0.36, 1.1, 0.37)
  part(g, red, canopy, x, y, z).scale.set(0.44, 0.58, 0.44)
  box(g, '#ffd963', x, y, z, 0.22, 0.28, 0.78)
}

// The Peace Pagoda's five upturned circular concrete canopies and finial
// distinguish it from a square, tiled-roof pagoda at chase-camera distance.
function plaza(g: T.Group) {
  const ring = (
    y: number,
    top: number,
    bottom: number,
    h: number,
    c: string,
  ) => {
    part(g, c, new T.CylinderGeometry(top, bottom, h, 24), 0, y, 0)
  }
  box(g, '#d9c3aa', 0, 0.046, 0, 24, 0.106, 18.8)
  for (let i = -4; i <= 4; i++)
    box(g, '#ffe5c3', i * 2.65, 0.111, 0, 0.175, 0.015, 18.5)
  for (let i = -3; i <= 3; i++)
    box(g, '#ffe5c3', 0, 0.122, i * 2.65, 23.9, 0.014, 0.156)
  for (let i = 0; i < 4; i++)
    ring(
      0.27 + i * 0.21,
      7.6 - i * 0.57,
      7.6 - i * 0.57,
      0.214,
      i % 2 ? ivory : '#c4bec2',
    )
  ring(2.12, 2.26, 2.45, 2.54, '#ebe5d0')
  ring(3.29, 2.72, 2.72, 0.55, ash)
  ring(11, 1.31, 1.52, 16.5, ivory)
  for (let i = 0; i < 5; i++) {
    const y = 4.82 + 3.1 * i,
      r = 6.65 - 0.57 * i
    ring(y + 0.17, r, r - 1.15, 0.47, '#c7c7ca')
    ring(y + 0.54, r + 0.067, r, 0.282, ivory)
    ring(y + 0.707, r - 0.06, r - 0.08, 0.097, '#8c8b9d')
    ring(y + 0.65, r * 0.44, r * 0.93, 0.324, '#aeb6cc')
    ring(y + 0.94, r * 0.348, r * 0.458, 0.448, ivory)
    for (let j = 0; j < 9; j++) {
      const t = (j * Math.PI * 2) / 9
      const x = Math.sin(t),
        z = Math.cos(t)
      box(
        g,
        '#ebe3ce',
        x * 1.52,
        y - 0.82,
        z * 1.52,
        0.39,
        1.94,
        0.39,
      ).rotation.y = t
      box(
        g,
        ivory,
        x * r * 0.562,
        y - 0.326,
        z * r * 0.562,
        0.19,
        0.31,
        r * 0.559,
      ).rotation.y = t
    }
  }
  ring(20.4, 0.145, 0.41, 4.44, '#655b59')
  for (let j = 0; j < 8; j++)
    ring(
      18.92 + j * 0.457,
      0.742 - j * 0.062,
      0.771 - j * 0.062,
      0.143,
      '#d69a42',
    )
  part(g, '#faaf38', canopy, 0, 22.7, 0).scale.setScalar(0.39)
  for (const s of sides) {
    blossom(g, s * 9.24, -6.6, s)
    blossom(g, s * 9.43, 4.85, s + 1)
    box(g, ash, s * 9.25, 0.511, 0, 1.72, 0.922, 4.68)
    box(g, '#e06339', s * 9.25, 0.992, 0, 1.78, 0.183, 4.71)
  }
}

function shop(g: T.Group, variant: number) {
  const wall = ['#fbdeba', '#f4ab86', '#eee1d4'][variant % 3]
  const awning = ['#227ba3', '#e34037', '#1c8866'][variant % 3]
  box(g, '#b8a59c', 0, 0.022, 0, 14, 0.12, 11.66)
  box(g, wall, 0, 3.52, -0.67, 13.48, 7.04, 7.8)
  box(g, ink, 0, 7.26, -0.65, 14.16, 0.44, 8.41)
  for (const side of sides) {
    for (const z of [-2.76, -0.42, 1.92]) {
      box(g, cedar, side * 6.77, 5.66, z, 0.131, 2, 1.7)
      box(g, ivory, side * 6.862, 5.66, z, 0.076, 1.84, 1.44)
      box(g, cedar, side * 6.918, 5.66, z, 0.041, 0.095, 1.8)
    }
    box(g, ink, side * 6.784, 3.81, -0.65, 0.388, 0.223, 8.3)
  }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 2.41
    box(g, '#193a57', x, 1.78, 3.271, 2.29, 3.41, 0.133)
    box(g, '#477995', x, 2.86, 3.35, 2.18, 0.84, 0.089)
    box(g, cedar, x, 5.66, 3.285, 2.25, 1.81, 0.164)
    box(g, ivory, x, 5.69, 3.387, 2.03, 1.58, 0.088)
    for (const dx of [-0.36, 0.36])
      box(g, cedar, x + dx, 5.65, 3.47, 0.087, 1.71, 0.102)
    box(g, cedar, x, 5.59, 3.48, 2.24, 0.098, 0.084)
  }
  for (const s of sides) {
    box(g, cedar, s * 6.11, 2.07, 4.13, 0.42, 4.19, 0.51)
    lantern(g, s * 4.72, 2.89, 4.56)
    for (let i = 0; i < 2; i++)
      box(g, awning, s * (0.547 + i * 1.042), 2.88, 4.56, 0.969, 1.35, 0.059)
    box(g, ivory, s * 0.583, 3.016, 4.616, 0.275, 0.27, 0.07).rotation.z = 0.785
  }
  box(g, ink, 0, 3.92, 3.97, 14.47, 0.331, 2.4).rotation.x = 0.197
  box(g, cedar, 0, 3.67, 5.12, 14.56, 0.2, 0.29)
  box(g, ink, 0, 7.56, -0.732, 14.49, 0.213, 8.96)
}

function gate(g: T.Group) {
  box(g, '#c9bbac', 0, 0.071, 0, 16, 0.145, 13)
  for (const s of sides) {
    box(g, cedar, s * 3.4, 3.72, 0, 0.737, 7.48, 0.737)
    box(g, ink, s * 3.4, 0.748, 0, 0.851, 1.52, 0.854)
    box(g, red, s * 3.4, 6.84, 0, 1.034, 0.594, 0.96)
    lantern(g, s * 5.16, 6.33, 0)
    blossom(g, s * 5.44, -3.71, s)
  }
  box(g, cedar, 0, 5.33, 0, 9.46, 0.393, 0.517)
  box(g, red, 0, 7.01, 0, 11.66, 0.586, 0.865)
  box(g, ink, 0, 7.43, 0, 12.348, 0.38, 1.16)
  box(g, '#cf903a', 0, 6.22, 0.36, 1.53, 1.93, 0.215)
  box(g, ink, 0, 6.22, 0.551, 1.33, 1.76, 0.199)
  box(g, ivory, 0, 6.22, 0.676, 0.655, 0.664, 0.101).rotation.z = 0.785
}

function victorian(g: T.Group, i: number) {
  const facade = ['#fd9c99', '#89cde9', '#a9dc91', '#b39dec', '#ffd772'][i % 5]
  const n = i % 3 === 1 ? 3 : 2
  box(g, facade, 0, n * 1.52 + 0.36, -0.39, 7.84, n * 3.04 + 0.72, 6.77)
  box(g, ink, 0, n * 3.04 + 0.92, -0.39, 8.23, 0.46, 7.17)
  box(g, ivory, 0, n * 3.04 + 0.54, -0.39, 8.19, 0.37, 7.01)
  box(g, ink, 2.42, 1.4, 3, 1.53, 2.8, 0.21)
  for (let j = 0; j < n; j++) {
    const y = 2.01 + j * 3
    box(g, ivory, -1.29, y, 3.22, 3.94, 2.98, 1.59)
    box(g, facade, -1.29, y - 1.13, 3.951, 3.74, 0.58, 0.17)
    for (let k = 0; k < 3; k++) {
      box(g, '#234664', -2.52 + k * 1.23, y + 0.2, 4.02, 1.018, 1.76, 0.155)
      box(g, '#88cbde', -2.52 + k * 1.23, y + 0.698, 4.119, 0.931, 0.586, 0.068)
    }
    if (j) box(g, '#28567a', 2.42, y, 3, 1.47, 1.87, 0.133)
  }
}

type Lots = {
  space(p: Point, r: number): number
  reserve(p: Point, r: number): void
}
export function japantown(
  route: RaceRoute,
  section: (s: number) => T.Group,
  lots: Lots,
) {
  const landmark = (name: string) =>
    route.landmarks.find((l) => l.name === name)
  const pagoda = landmark('Peace Pagoda')
  if (!pagoda) return
  const sideOf = (l: typeof pagoda) => {
    const p = pose(l.s)
    return (
      Math.sign(
        (l.x - p.x) * Math.cos(p.yaw) + (l.z - p.z) * Math.sin(p.yaw),
      ) || 1
    )
  }
  const build = (
    s: number,
    side: number,
    offset: number,
    r: number,
    draw: (g: T.Group) => void,
  ) => {
    const p = pose(s, offset * side)
    if (lots.space(p, r) < r) return
    const g = group(section(s), p.x, 0, p.z)
    g.rotation.y = -p.yaw - (side * Math.PI) / 2
    draw(g)
    lots.reserve(p, r)
  }
  const side = sideOf(pagoda)
  build(pagoda.s, side, 29.7, 15.5, plaza)
  const mall = landmark('Buchanan Mall'),
    center = landmark('Japan Center')
  if (mall) build(mall.s, sideOf(mall), 27.5, 10.66, gate)
  for (const l of [mall, center]) {
    if (!l) continue
    for (const [i, d] of [0, -21, 21, -41, 41].entries()) {
      if (l === mall && i === 0) continue
      build(l.s + d, sideOf(l), 24.8, 9.68, (g) => shop(g, i))
    }
  }
  // Extend the sidewalks into a tiled pedestrian court between the
  // storefronts. Skip slabs that approach another leg on edited routes.
  for (const l of [pagoda, mall, center]) {
    if (!l) continue
    const dir = sideOf(l)
    for (let j = -31; j <= 31; j += 2) {
      const p = pose(l.s + j, dir * 19.65)
      if (nearest(route.path, p).distance < 18.2) continue
      const t = group(section(l.s), p.x, 0, p.z)
      t.rotation.y = -p.yaw
      box(
        t,
        j % 4 === -1 || j % 4 === 3 ? '#eabf99' : '#f4cfa7',
        0,
        0.031,
        0,
        22.9,
        0.055,
        1.995,
      )
      box(t, ivory, dir * -8.9, 0.066, 0, 0.21, 0.005, 1.995)
    }
    for (const s of [-1, 1]) {
      const p = pose(l.s + s * 10.62, dir * 17.2)
      if (lots.space(p, 2.2) < 2.2) continue
      const bed = group(section(l.s), p.x, 0, p.z)
      bed.rotation.y = -p.yaw
      box(bed, ash, 0, 0.239, 0, 1.81, 0.478, 3.91)
      for (let j = -1; j <= 1; j++) {
        part(bed, '#308856', canopy, 0, 0.719, j * 1.25).scale.set(
          0.855,
          0.667,
          0.854,
        )
        part(bed, '#ff6492', canopy, -dir * 0.288, 1.22, j * 1.25).scale.set(
          0.376,
          0.34,
          0.468,
        )
      }
      lots.reserve(p, 2.2)
    }
  }
  // Banner strands flank the festival district. Their short poles and
  // crossed rosettes use the same opaque mesh batch as the storefronts.
  function banner(g: T.Group) {
    box(g, ink, 0, 2.57, 0, 0.121, 5.14, 0.121)
    box(g, ink, 0.52, 5.032, 0, 1.4, 0.108, 0.109)
    box(g, red, 0.612, 3.723, 0, 0.963, 2.51, 0.071)
    for (let j = 0; j < 3; j++) {
      box(g, ivory, 0.612, 4.242, 0, 0.653, 0.161, 0.083).rotation.z =
        (j * Math.PI) / 3
    }
    for (const y of [2.65, 2.86])
      box(g, ivory, 0.612, y, 0, 0.951, 0.071, 0.085)
  }
  for (const dir of sides) {
    for (let j = -125; j <= 135; j += 24) {
      const s = pagoda.s + j
      if (Math.abs(j) < 20) continue
      build(s, dir, 8.54, 1.31, (g) => {
        g.rotation.y += dir * 0.93
        banner(g)
      })
    }
  }
  // Leave a broad clear approach to the tower on the driver's side.
  for (let j = -36; j <= 24; j += 6)
    lots.reserve(pose(pagoda.s + j, side * 12), 5.9)
  for (const l of [mall, center]) {
    if (!l) continue
    for (let j = -21; j <= 8; j += 6)
      lots.reserve(pose(l.s + j, sideOf(l) * 11), 5.2)
  }
  for (let j = -125; j <= 127; j += 9) {
    for (const dir of sides)
      build(pagoda.s + j, dir, 10.93, 3.16, (g) => blossom(g, 0, 0, j))
  }
  for (let j = -79; j <= 85; j += 14)
    for (const dir of sides)
      build(pagoda.s + j, dir, 44.6, 3.25, (g) => blossom(g, 0, 0, j))
  for (const [i, name] of [
    'Bush St',
    'Sutter St',
    'Octavia St',
    'Webster St',
  ].entries()) {
    const l = landmark(name)
    if (l)
      for (const dir of sides)
        for (let j = 0; j < 8; j++)
          build(l.s + (j - 3.5) * 12.44, dir, 17.82, 6.06, (g) =>
            victorian(g, i + j),
          )
  }
}
