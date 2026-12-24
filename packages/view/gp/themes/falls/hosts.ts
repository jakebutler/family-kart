// Steve and Mary, at the rail of the trestle, with their cabin behind them. He
// builds a birdhouse. She has baked. In the rain she has an umbrella for two,
// and in the dark he brings a lantern.
import * as T from 'three'
import { type Clay, limb } from '../../../cast/clay'
import { MAT } from '../../../cast/mats'
import type { Frame } from '../../theme'
import { type Body, folk, type Look } from '../longbeach/folk'
import { creature, glide, wave } from './beast'

const STEVE: Look = {
  skin: '#f0c8a4',
  hair: '#d3cec6',
  cut: 'short',
  hat: 'cap',
  hatTone: '#2f7f4a',
  top: '#d0402e',
  sleeves: 'long',
  pants: '#3f5f8f',
  shoes: '#6b4026',
  mouth: 'smile',
  beard: true,
}
const MARY: Look = {
  skin: '#f3d2b0',
  hair: '#ece9e4',
  cut: 'curls',
  top: '#3f86c4',
  sleeves: 'short',
  pants: '#3f86c4',
  legs: 'shorts',
  shoes: '#c8443a',
  mouth: 'smile',
}
const CREAM = '#fff3dc'
const RED = '#e02f3c'

function glasses(c: Clay, tone: string, r: number) {
  const p = c.as(MAT.metal, 0.9)
  for (const s of [1, -1]) {
    p.hoop(tone, s * 0.064, 0.212, -0.178, r, 0.007, { x: Math.PI / 2 })
    p.rod(
      tone,
      [s * (0.064 + r), 0.216, -0.174],
      [s * 0.166, 0.214, -0.01],
      0.005,
      0.005,
      5,
    )
  }
  p.rod(tone, [-0.03, 0.216, -0.182], [0.03, 0.216, -0.182], 0.005, 0.005, 5)
}

/** Checks on his shirt, braces, and a pencil that he is looking for. */
function shirt(c: Clay) {
  const p = c.as(MAT.cloth, 0.12, 0, 0.2)
  for (const [y, w, d] of [
    [0.13, 0.145, 0.108],
    [0.22, 0.156, 0.114],
    [0.31, 0.173, 0.114],
  ])
    p.skin(
      '#8f2a20',
      [
        [0, y - 0.011, -0.003, w, d],
        [0, y + 0.011, -0.003, w + 0.003, d + 0.002],
      ],
      { square: 2.3, straight: true },
    )
  for (const s of [1, -1]) {
    p.skin(
      '#24304a',
      [
        [s * 0.075, 0.05, -0.112, 0.016, 0.006],
        [s * 0.078, 0.2, -0.112, 0.016, 0.006],
        [s * 0.09, 0.36, -0.103, 0.016, 0.006],
        [s * 0.09, 0.425, -0.05, 0.016, 0.006],
      ],
      { steps: 8, sides: 6 },
    )
    c.as(MAT.metal, 0.9).ball('#f0c04a', s * 0.075, 0.06, -0.12, 0.014)
  }
}

function hammer(c: Clay) {
  c.as(MAT.wood, 0.4).rod('#c98d52', [0, 0.05, 0], [0, -0.05, -0.34], 0.017)
  const head = c.at(0, -0.055, -0.36, { x: -0.15 })
  head.as(MAT.metal, 0.8).disc('#8f98a4', 0, -0.06, 0, 0.036, 0.09, 'y', 0.008)
  head.as(MAT.metal, 0.8).soft('#77818e', 0, 0.02, 0, 0.05, 0.09, 0.05, 0.014)
  for (const s of [1, -1])
    head.as(MAT.metal, 0.8).skin(
      '#77818e',
      [
        [s * 0.012, 0.05, 0, 0.018, 0.02],
        [s * 0.02, 0.1, 0.01, 0.013, 0.012],
        [s * 0.024, 0.14, 0.04, 0.004, 0.004],
      ],
      { steps: 5, sides: 6 },
    )
}

/** Nothing about it is square, and the birds love it. */
function birdhouse(c: Clay) {
  c.as(MAT.wood, 0.3).rod('#7d5233', [0, 0, 0], [0.03, 0.86, 0], 0.045, 0.04, 9)
  const h = c.at(0.03, 1, 0, { z: 0.13 })
  h.as(MAT.paint, 0.4).soft('#ffcf4a', 0, 0, 0, 0.27, 0.27, 0.25, 0.012)
  for (const s of [1, -1])
    h.as(MAT.wood, 0.3).soft(
      s > 0 ? '#c9402f' : '#d8523f',
      s * 0.09,
      0.2,
      0,
      0.27,
      0.025,
      0.34,
      0.008,
      { z: -s * 0.72 },
    )
  h.as(MAT.plain, 0.1).disc('#2a1b14', 0, 0.03, -0.126, 0.05, 0.012, 'z')
  h.as(MAT.wood, 0.3).rod('#8a5232', [0, -0.05, -0.12], [0, -0.05, -0.2], 0.01)
  // Two nails too many.
  for (const [x, y, a] of [
    [0.09, 0.09, 0.7],
    [-0.1, -0.08, -0.5],
  ])
    h.as(MAT.metal, 0.9).rod(
      '#c3cad3',
      [x, y, -0.12],
      [x + 0.03 * a, y + 0.03, -0.18],
      0.006,
    )
}

function dress(c: Clay) {
  c.as(MAT.cloth, 0.15, 0, 0.35).lathe(
    [CREAM, CREAM, '#38789f', '#3f86c4', '#3f86c4', '#3f86c4'],
    0,
    0,
    0,
    [
      [0.265, -0.4],
      [0.275, -0.39],
      [0.26, -0.3],
      [0.215, -0.13],
      [0.165, 0],
      [0.148, 0.07],
    ],
    undefined,
    30,
  )
  c.as(MAT.cloth, 0.12, 0, 0.2).skin(
    CREAM,
    [
      [0, 0.06, -0.128, 0.09, 0.012],
      [0, -0.08, -0.182, 0.125, 0.014],
      [0, -0.24, -0.232, 0.145, 0.014],
      [0, -0.33, -0.262, 0.12, 0.012],
    ],
    { steps: 9, sides: 12, square: 3 },
  )
  // A pocket with a heart.
  for (const s of [1, -1])
    c.as(MAT.cloth, 0.2).ball(RED, s * 0.016, -0.12, -0.212, 0.022, 0.022, 0.01)
  c.as(MAT.cloth, 0.2).ball(RED, 0, -0.142, -0.216, 0.02, 0.026, 0.01)
}

function pie(c: Clay) {
  c.as(MAT.metal, 0.6).lathe('#dfe6ee', 0, 0, 0, [
    [0, 0],
    [0.15, 0],
    [0.205, 0.055],
    [0.195, 0.055],
  ])
  c.as(MAT.plain, 0.7).lathe('#8a1f4a', 0, 0, 0, [
    [0.19, 0.045],
    [0.1, 0.062],
    [0, 0.066],
  ])
  const crust = c.as(MAT.plain, 0.3)
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2
    crust.ball(
      i % 2 ? '#e0a45a' : '#d2914a',
      Math.cos(a) * 0.195,
      0.06,
      Math.sin(a) * 0.195,
      0.032,
      0.022,
      0.032,
    )
  }
  for (let i = -2; i <= 2; i++) {
    const w = Math.sqrt(0.185 ** 2 - (i * 0.07) ** 2)
    for (const turn of [0, Math.PI / 2])
      c.at(0, turn ? 0.072 : 0.066, 0, { y: turn + 0.4 })
        .as(MAT.plain, 0.3)
        .soft('#e6b06a', i * 0.07, 0, 0, 0.034, 0.014, w * 2, 0.005)
  }
}

function umbrella(c: Clay) {
  c.as(MAT.wood, 0.5).rod('#6b4026', [0, -0.1, 0], [0, 1.02, 0], 0.012)
  const wedge = (Math.PI * 2) / 8
  // Panels of two colours, outside and inside.
  c.as(MAT.cloth, 0.3).skin(
    (_u, _a, x, _y, z) =>
      Math.floor((Math.atan2(z, x) + Math.PI) / wedge) % 2 ? RED : CREAM,
    [
      [0, 0.63, 0, 0.77, 0.77],
      [0, 0.622, 0, 0.79, 0.79],
      [0, 0.8, 0, 0.64, 0.64],
      [0, 0.93, 0, 0.38, 0.38],
      [0, 0.99, 0, 0.12, 0.12],
      [0, 1, 0, 0, 0],
    ],
    { straight: true, sides: 32 },
  )
  c.as(MAT.metal, 0.9).ball('#f0c04a', 0, 1.03, 0, 0.022)
}

function lantern(c: Clay) {
  const m = c.as(MAT.metal, 0.8)
  m.hoop('#3a4660', 0, -0.06, 0, 0.06, 0.007, { x: Math.PI / 2 })
  m.disc('#c9402f', 0, -0.13, 0, 0.075, 0.03, 'y', 0.01)
  m.disc('#c9402f', 0, -0.34, 0, 0.085, 0.04, 'y', 0.01)
  for (let i = 0; i < 4; i++) {
    const [x, z] = [Math.cos(i * 1.571) * 0.066, Math.sin(i * 1.571) * 0.066]
    m.rod('#3a4660', [x, -0.13, z], [x, -0.33, z], 0.006)
  }
  c.as(MAT.glow, 1).ball('#ffd98a', 0, -0.235, 0, 0.055, 0.075, 0.055)
}

type Parts = {
  steve: Body
  mary: Body
  hammer: T.Object3D
  lantern: T.Object3D
  shade: T.Object3D
  house: T.Object3D
}

/** They look along -z, which is over the rail to the road. */
export const hosts = (far: boolean) =>
  creature(far, () => {
    const root = new T.Group()
    const steve = folk(root, [0.75, 0, 0], STEVE, (part, c) => {
      if (part === 'chest') shirt(c)
      if (part !== 'head') return
      glasses(c, '#24304a', 0.044)
      c.as(MAT.wood, 0.4).rod(
        '#f0b83c',
        [0.17, 0.25, -0.1],
        [0.175, 0.28, 0.07],
        0.009,
      )
    })
    const mary = folk(root, [-0.55, 0, 0.05], MARY, (part, c) => {
      if (part === 'head') glasses(c, '#c9863a', 0.042)
    })
    mary.root.scale.setScalar(0.95)
    limb(mary.hips, 0, 0, 0, dress)
    limb(mary.chest, -0.15, 0.25, -0.5, pie)
    const parts: Parts = {
      steve,
      mary,
      hammer: limb(steve.arms[1][1], 0, -0.3, 0, hammer),
      lantern: limb(steve.arms[1][1], 0, -0.3, 0, lantern),
      shade: limb(mary.chest, 0.3, 0.3, -0.24, umbrella),
      house: limb(root, 1.02, 0, -0.62, birdhouse),
    }
    root.userData.parts = parts
    return root
  })

/** Three blows on the nail and one on the thumb, over and over. */
const JOB = 7

export function greet(o: T.Object3D, { t, lap }: Frame) {
  const { steve, mary, ...prop } = o.userData.parts as Parts
  const rain = lap === 2
  const dark = lap >= 3
  prop.hammer.visible = !dark
  prop.lantern.visible = dark
  prop.shade.visible = rain
  const u = t % JOB
  // ---- Steve
  const work = dark ? 0 : 1 - glide(3.2, 3.5, u) + glide(6.6, 7, u)
  const beat = u < 3.2 ? Math.max(0, wave((u / 1.05) * Math.PI * 2)) : 0
  const hit = u < 3.2 ? Math.exp(-(((u / 1.05 + 0.5) % 1) * 9)) : 0
  const cheer = 1 - work
  const [left, right] = steve.arms
  right[0].rotation.set(
    work * (0.75 + 1.1 * beat) + cheer * (dark ? 0.9 : 0.25),
    0,
    cheer * (dark ? 0.25 : 0.2),
  )
  right[1].rotation.set(0.7 * work + cheer * (dark ? 0.7 : 0.4), 0, 0)
  // The lantern hangs straight down, whatever he does with his arm.
  prop.lantern.rotation.set(
    -(right[0].rotation.x + right[1].rotation.x) + 0.12 * wave(t * 5),
    0,
    0.16 * wave(t * 6.3) - right[0].rotation.z,
  )
  left[0].rotation.set(
    0.9 * work,
    0,
    -(0.12 * work + cheer * (2.45 + 0.16 * wave(t * 9))),
  )
  left[1].rotation.set(0.5 * work, 0, -cheer * (0.35 + 0.5 * wave(t * 9 - 0.8)))
  steve.chest.rotation.set(-0.16 * work, 0.1 * wave(t * 1.4) - 0.2 * work, 0)
  steve.head.rotation.set(
    -0.28 * work + 0.05 * wave(t * 2.2),
    0.16 * wave(t * 1.1) - 0.15 * work,
    0.06 * wave(t * 1.9),
  )
  steve.root.position.y = cheer * Math.abs(wave(t * 4.5)) * (dark ? 0.16 : 0.07)
  prop.house.rotation.z = 0.12 * hit * wave(t * 40)
  // ---- Mary, who never spills a crumb.
  const [pan, free] = mary.arms
  pan[0].rotation.set(0.72, 0, 0.05)
  pan[1].rotation.set(0.95, 0, 0)
  if (rain) {
    free[0].rotation.set(0.75, 0, 0.45)
    free[1].rotation.set(1.35, 0, 0)
    prop.shade.rotation.set(0.05 * wave(t * 1.6), 0, 0.1 + 0.05 * wave(t * 2.3))
  } else {
    free[0].rotation.set(0.1, 0, 2.5 + 0.2 * wave(t * 7))
    free[1].rotation.set(0, 0, 0.35 + 0.5 * wave(t * 7 - 0.9))
  }
  mary.hips.rotation.y = 0.12 * wave(t * 1.8)
  mary.head.rotation.set(
    0.05 * wave(t * 1.6),
    // She looks at what he is doing, and then at you.
    -0.5 * work * glide(0.4, 0.9, Math.abs(wave(t * 0.45))),
    0.09 * wave(t * 1.8 + 1),
  )
  mary.root.position.y = dark ? 0.1 * Math.abs(wave(t * 4.5 + 1)) : 0
}
