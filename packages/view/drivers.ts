import * as T from 'three'
import { colors } from '../contracts'
import { batch, box } from './geometry'
import {
  dark,
  white,
  ice,
  gold,
  hues,
  sides,
  oval,
  soft,
  part,
  plate,
  disc,
  group,
} from './garage'

function badge(g: T.Group, seat: number) {
  disc(g, white, 0, 0.015, 0.48, 0.277, 0.047, 20)
  disc(g, dark, 0, 0.015, 0.51, 0.241, 0.035, 20)
  if (seat === 2) box(g, '#ffffff', 0, 0.019, 0.536, 0.223, 0.223, 0.02)
  if (seat === 1)
    plate(
      g,
      '#ffffff',
      0,
      0.019,
      0.536,
      [-0.136, -0.11, 0, 0.145, 0.136, -0.11],
      0.019,
    )
  if (seat === 3) {
    const points: number[] = []
    for (let i = 0; i < 10; i++) {
      const t = (i * Math.PI) / 5,
        r = i % 2 ? 0.086 : 0.173
      points.push(Math.sin(t) * r, Math.cos(t) * r)
    }
    plate(g, '#ffffff', 0, 0.015, 0.537, points, 0.026)
  }
  if (!seat) disc(g, '#ffffff', 0, 0.015, 0.53, 0.13, 0.016, 16)
}
function eyes(g: T.Group, x: number, y: number, z: number) {
  for (const s of sides) {
    oval(g, dark, s * x, y, z, 0.063, 0.098, 0.041)
    oval(g, '#ffffff', s * x + 0.012, y + 0.04, z - 0.034, 0.02)
  }
}
function fox(g: T.Group, detail: T.Group) {
  const racing = group(g, 0, 0, 0)
  for (const side of sides) {
    const a = new T.SphereGeometry(
      1,
      3,
      14,
      Math.PI * 0.5 + side * 0.26 - 0.087,
      0.174,
      0.014,
      1.18,
    )
    part(racing, white, a, 0, 0, 0).scale.set(0.55, 0.478, 0.54)
  }
  oval(g, gold, 0, -0.401, 0.01, 0.404, 0.124, 0.408)
  plate(
    detail,
    gold,
    -0.245,
    -0.41,
    0.328,
    [
      -0.045, 0.04, -0.401, -0.095, -0.676, -0.032, -0.523, -0.187, -0.617,
      -0.269, -0.299, -0.259, 0.056, -0.071,
    ],
    0.1,
  ).rotation.x = -0.42
  plate(
    detail,
    white,
    -0.245,
    -0.41,
    0.328,
    [-0.404, -0.099, -0.477, -0.089, -0.405, -0.262, -0.325, -0.262],
    0.113,
  ).rotation.x = -0.42
  const rust = '#ed6b25'
  for (const s of sides) {
    const ear = group(g, s * 0.31, 0.255, 0)
    ear.rotation.z = -s * 0.37
    plate(
      ear,
      '#48253a',
      0,
      0.01,
      0,
      [-0.216, 0, -0.05, 0.423, 0.036, 0.451, 0.205, 0],
      0.186,
    )
    plate(
      ear,
      rust,
      0,
      0,
      -0.01,
      [-0.187, 0, -0.043, 0.31, 0.064, 0.327, 0.193, 0],
      0.219,
    )
    plate(
      ear,
      '#ffcab0',
      0,
      0,
      -0.113,
      [-0.125, 0.036, -0.018, 0.255, 0.109, 0.036],
      0.014,
    )
    oval(g, rust, s * 0.181, 0.005, -0.406, 0.262, 0.289, 0.171)
    oval(g, white, s * 0.176, -0.116, -0.484, 0.24, 0.13, 0.111).rotation.z =
      s * 0.28
    oval(g, white, s * 0.083, -0.123, -0.548, 0.125, 0.091, 0.084)
    oval(g, white, s * 0.21, 0.16, -0.551, 0.083, 0.032, 0.018).rotation.z =
      s * 0.31
  }
  oval(g, rust, 0, 0.072, -0.457, 0.154, 0.186, 0.11)
  oval(g, dark, 0, -0.208, -0.576, 0.068, 0.046, 0.021)
  oval(g, '#ff8589', 0, -0.221, -0.589, 0.046, 0.023, 0.011)
  eyes(g, 0.178, 0.031, -0.573)
  oval(g, dark, 0, -0.079, -0.629, 0.086, 0.059, 0.051)
  oval(g, white, 0.017, -0.057, -0.669, 0.018, 0.012, 0.013)
}
export function driver(g: T.Group, seat: number) {
  const c = colors[seat]
  const h = group(g, 0, 1.495, 0.006)
  oval(h, c, 0, 0, 0, 0.536, 0.469, 0.528)
  oval(h, dark, 0, 0, -0.224, 0.506, 0.348, 0.188)
  for (const s of sides) {
    disc(h, dark, s * 0.511, -0.018, -0.032, 0.172, 0.107, 12, true)
    disc(
      h,
      seat === 1 ? '#38deff' : gold,
      s * 0.57,
      -0.018,
      -0.032,
      0.119,
      0.044,
      12,
      true,
    )
    disc(h, white, s * 0.595, -0.018, -0.032, 0.064, 0.019, 12, true)
  }
  badge(group(h, 0, 0, seat === 2 ? 0.076 : 0.022), seat)
  const detail = new T.Group()
  const build = [fox, rabbit, bear, dragon][seat]
  build(h, detail)
  batch(h)
  batch(detail)
  h.add(detail)
  return (t: number, pace: number, turn: number, boost: boolean) => {
    const phase = t * 3.6 + seat * 1.3
    const bob = 0.012 * Math.sin(phase) + 0.017 * pace * Math.sin(phase * 3)
    h.position.y = 1.494 + bob
    h.rotation.y = -turn * 0.239 + 0.051 * Math.sin(t * 2.14 + seat)
    h.rotation.z = -turn * 0.091 + 0.019 * Math.cos(phase * 0.64)
    h.rotation.x = (boost ? -0.091 : 0) + bob * 1.53
    const flutter = Math.sin(phase * 2.56) * (0.04 + pace * 0.062)
    if (seat === 0) detail.rotation.z = flutter - 0.12 * pace
    if (seat === 1) detail.rotation.x = flutter + 0.182 * pace
    if (seat === 2) detail.rotation.z = flutter * 0.48
    if (seat === 3) detail.rotation.x = flutter * 1.76
  }
}
function rabbit(g: T.Group, detail: T.Group) {
  const blue = colors[1]
  for (const s of sides) {
    const ear = group(detail, s * 0.249, 0.236, 0.068)
    ear.rotation.z = s === 1 ? -0.23 : 0.44
    ear.rotation.x = s === 1 ? 0.19 : 0.59
    oval(ear, blue, 0, 0.335, 0, 0.149, s === 1 ? 0.447 : 0.394, 0.111)
    oval(ear, white, 0, 0.363, -0.045, 0.128, 0.346, 0.093)
    oval(ear, '#ff9a9b', 0, 0.391, -0.086, 0.084, 0.264, 0.065)
    oval(ear, '#70ecff', 0, 0.36, 0.07, 0.092, 0.29, 0.061)
  }
  oval(g, white, 0, -0.038, -0.417, 0.438, 0.311, 0.184)
  for (const s of sides) {
    oval(g, '#ffd5d1', s * 0.294, -0.094, -0.532, 0.084, 0.04, 0.032)
    oval(g, white, s * 0.062, -0.144, -0.586, 0.087, 0.065, 0.042)
    oval(g, dark, s * 0.15, 0.124, -0.566, 0.059, 0.019, 0.016).rotation.z =
      -s * 0.23
  }
  eyes(g, 0.155, 0.015, -0.583)
  oval(g, '#e94e7d', 0, -0.093, -0.625, 0.056, 0.044, 0.03)
  box(g, '#ffffff', 0, -0.215, -0.6, 0.085, 0.08, 0.025)
  for (const s of sides) {
    const lens = group(g, 0.168 * s, 0.309, -0.36)
    lens.rotation.x = 0.51
    lens.rotation.y = -0.18 * s
    disc(lens, dark, 0, 0, 0, 0.157, 0.118)
    disc(lens, ice, 0, 0, -0.07, 0.131, 0.044)
    disc(lens, '#08afff', 0, 0, -0.103, 0.11, 0.033)
    oval(lens, '#dfffff', 0.021, 0.031, -0.126, 0.046, 0.03, 0.011).rotation.z =
      0.62
  }
  box(g, dark, 0, 0.305, -0.367, 0.49, 0.04, 0.105)
}
function bear(g: T.Group, detail: T.Group) {
  const brown = '#984523'
  oval(g, brown, 0, -0.006, -0.401, 0.47, 0.359, 0.197)
  for (const s of sides) {
    disc(detail, '#572b2a', s * 0.422, 0.276, 0.022, 0.209, 0.171, 14)
    disc(detail, '#eb8a4c', s * 0.422, 0.276, -0.073, 0.136, 0.056, 14)
    oval(
      g,
      '#632b23',
      s * 0.22,
      0.132,
      -0.553,
      0.093,
      0.036,
      0.023,
    ).rotation.z = s * 0.16
  }
  eyes(g, 0.207, 0.015, -0.592)
  oval(g, '#ffd377', 0, -0.139, -0.568, 0.238, 0.147, 0.107)
  oval(g, dark, 0, -0.094, -0.673, 0.111, 0.065, 0.046)
  oval(g, white, 0.026, -0.075, -0.713, 0.034, 0.017, 0.009)
  box(g, dark, 0, -0.178, -0.67, 0.021, 0.072, 0.014)
  for (const s of sides) {
    oval(g, dark, s * 0.048, -0.219, -0.662, 0.059, 0.016, 0.015).rotation.z =
      s * 0.16
  }
  // Ridged hard hat and projecting sun brim.
  oval(g, '#ff9f00', 0, 0.173, 0, 0.564, 0.36, 0.567)
  soft(g, colors[2], 0, 0.238, -0.396, 0.827, 0.076, 0.538, 0.037).rotation.x =
    -0.104
  soft(g, '#ffe564', 0, 0.467, 0.008, 0.148, 0.167, 0.633, 0.048)
  for (const s of sides)
    soft(g, '#ffe564', s * 0.194, 0.441, 0.028, 0.083, 0.099, 0.516, 0.036)
}
function dragon(g: T.Group, detail: T.Group) {
  const lime = '#c1f651'
  for (const s of sides) {
    const wing = group(detail, 0.416 * s, 0.17, 0.045)
    wing.rotation.z = s * -0.79
    plate(
      wing,
      hues[3],
      0,
      0,
      0.035,
      [
        -0.13, 0, -0.145, 0.317, -0.015, 0.227, 0.038, 0.374, 0.104, 0.205,
        0.223, 0.249, 0.196, 0.014, 0.055, -0.088,
      ],
      0.103,
    )
    plate(
      wing,
      lime,
      0,
      0.04,
      0.035,
      [
        -0.11, 0, -0.08, 0.163, 0.007, 0.114, 0.048, 0.223, 0.097, 0.111, 0.158,
        0.126, 0.137, 0.007,
      ],
      0.118,
    )
    const horn = part(
      g,
      '#ffcb3f',
      new T.ConeGeometry(0.135, 0.474, 8),
      s * 0.273,
      0.445,
      0.1,
    )
    horn.rotation.z = s * -0.267
    horn.rotation.x = 0.36
  }
  for (let j = 0; j < 3; j++) {
    const fin = part(
      g,
      lime,
      new T.ConeGeometry(0.125, 0.25, 4),
      0,
      0.457 - 0.051 * Math.abs(j - 1),
      -0.207 + j * 0.221,
    )
    fin.rotation.x = 0.31
  }
  oval(g, '#2fda95', 0, -0.011, -0.42, 0.428, 0.293, 0.188)
  eyes(g, 0.214, 0.032, -0.572)
  oval(g, '#a1e644', 0, -0.126, -0.562, 0.34, 0.148, 0.146)
  oval(g, '#fff7b1', 0, -0.209, -0.536, 0.301, 0.097, 0.125)
  for (const s of sides) {
    oval(
      g,
      '#036853',
      s * 0.127,
      -0.087,
      -0.698,
      0.041,
      0.024,
      0.015,
    ).rotation.z = -s * 0.49
    oval(g, hues[3], s * 0.197, 0.166, -0.551, 0.101, 0.032, 0.028).rotation.z =
      s * 0.24
    const tooth = part(
      g,
      white,
      new T.ConeGeometry(0.033, 0.095, 6),
      s * 0.214,
      -0.233,
      -0.648,
    )
    tooth.rotation.x = Math.PI
  }
}
