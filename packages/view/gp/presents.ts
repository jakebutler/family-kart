import * as T from 'three'
import { Clay } from '../cast/clay'
import { Flock } from './flock'
import { look } from './light'
import { canvasTex } from './mesh'
import { polished } from './polish'

/** Paper, its pattern and the ribbon. */
const WRAPS: [paper: string, dots: string, ribbon: string][] = [
  ['#e0263a', '#ff8d8d', '#ffd23c'],
  ['#1f9d57', '#a9f0c2', '#ff4a4a'],
  ['#2f6fe0', '#bcd9ff', '#ffffff'],
]
const SIDE = 0.58

/** Wrapping paper with a ribbon across it, and the question mark on a tag. */
function paper([main, dots, ribbon]: (typeof WRAPS)[number]) {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = main
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = dots
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        ctx.beginPath()
        ctx.arc(32 + x * 64, 32 + y * 64, y % 2 === x % 2 ? 12 : 6, 0, 7)
        ctx.fill()
      }
    ctx.fillStyle = ribbon
    ctx.fillRect(w / 2 - 26, 0, 52, h)
    ctx.fillRect(0, h / 2 - 26, w, 52)
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, 76, 0, 7)
    ctx.fill()
    ctx.fillStyle = main
    ctx.font = '900 128px "Arial Rounded MT Bold", Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('?', w / 2, h / 2 + 8)
  })
}

/** A box with a big bow. The bow takes its colour from the ribbon. */
function parcel() {
  const box = new T.BoxGeometry(SIDE * 2, SIDE * 2, SIDE * 2)
  const c = new Clay()
  c.both((p) => {
    p.at(0.04, SIDE + 0.06, 0, { z: 0.35 }).skin(
      '#ffffff',
      [
        [0, 0, 0, 0.07, 0.05],
        [0.24, 0.1, 0, 0.2, 0.07],
        [0.46, 0.06, 0, 0.15, 0.06],
        [0.52, 0, 0, 0.03, 0.03],
      ],
      { across: [0, 0, 1], steps: 5, sides: 7 },
    )
    p.at(0.04, SIDE + 0.05, 0, { y: 0.7 }).skin(
      '#ffffff',
      [
        [0, 0, 0, 0.06, 0.02],
        [0.4, 0.03, 0, 0.11, 0.02],
        [0.56, -0.03, 0, 0.1, 0.02],
      ],
      { across: [0, 0, 1], steps: 3, sides: 4 },
    )
  })
  c.ball('#ffffff', 0, SIDE + 0.1, 0, 0.13, 0.1, 0.13)
  const bow = c.geometry()
  const from = box.getAttribute('position').count
  const n = from + bow.getAttribute('position').count
  const geo = new T.BufferGeometry()
  for (const name of ['position', 'normal']) {
    const all = new Float32Array(n * 3)
    all.set(box.getAttribute(name).array)
    all.set(bow.getAttribute(name).array, from * 3)
    geo.setAttribute(name, new T.BufferAttribute(all, 3))
  }
  const uv = new Float32Array(n * 2)
  uv.set(box.getAttribute('uv').array)
  // A spot of plain ribbon.
  for (let i = from; i < n; i++) uv.set([0.5, 0.04], i * 2)
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
  geo.setIndex([
    ...box.index!.array,
    ...Array.from(bow.index!.array, (i) => i + from),
  ])
  return geo
}

/** Item boxes for the holidays: three kinds of present. */
export const presents = () => {
  const geo = parcel()
  return WRAPS.map(
    (w) =>
      new Flock(
        geo,
        16,
        1.3,
        polished(
          new T.MeshLambertMaterial({
            map: paper(w),
            emissive: look.fine ? '#0c0c10' : '#2a2a30',
          }),
          { rough: 0.4, coat: 0.7 },
        ),
      ),
  )
}

/** A gold bauble that takes the place of a coin. */
export function bauble() {
  const c = new Clay()
  c.lathe(
    [
      '#e8a11e',
      '#ffc83a',
      '#ff5a4a',
      '#fff3c8',
      '#ff5a4a',
      '#ffd65a',
      '#fff0b0',
    ],
    0,
    0,
    0,
    [
      [0, -0.36],
      [0.24, -0.28],
      [0.36, -0.09],
      [0.38, -0.04],
      [0.38, 0.04],
      [0.36, 0.09],
      [0.24, 0.28],
      [0, 0.34],
    ],
    undefined,
    11,
  )
  c.lathe(
    '#fff3c8',
    0,
    0.32,
    0,
    [
      [0.09, 0],
      [0.08, 0.1],
      [0, 0.11],
    ],
    undefined,
    6,
  )
  c.hoop('#fff3c8', 0, 0.48, 0, 0.055, 0.02, { x: Math.PI / 2 })
  return c.geometry()
}
