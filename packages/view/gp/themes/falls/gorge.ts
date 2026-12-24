// The river gorge: the lodge on the rim, a cable car, bears, climbers, jokes.
import type { Steps } from '../../steps'
import { balloon, fan } from '../../kit'
import { reach } from '../../land'
import { type Bag, clamp, hash, KIND } from '../../mesh'
import { hang, lathe, pipe } from '../../shapes'
import type { SignStyle } from '../../signs'
import type { Site, Stage } from '../../stage'
import { stringLights, umbrella } from '../../town'
import { FALLS } from './falls'
import { FALLS_ALL } from './cascade'
import { column, outAt, rockOut } from './crag'
import { campfire, canoe, picnic, tent } from './camp'
import {
  CREAM,
  door,
  folk,
  footing,
  GOLD,
  hip,
  panes,
  RED,
  shopSign,
  spot,
  STONE,
  sub,
  tub,
  WARM,
  WOOD_LONG,
} from './parts'
import { from } from './woodland'

type P3 = [number, number, number]

const LOG = '#b5733f'
const DARK = '#7a4a2c'
const ROOF = '#2f6a58'
const PLANK = '#c98d52'

export const LODGE = { x: 342, y: 38.2, z: 145, yaw: 2.84 }
/** Its terrace, in its own frame: where Otto takes his exercise. */
export const TERRACE = { x0: -15, x1: 15, y: 0.55, z: 13.4 }
/** The cable car goes from a tower by the lodge to one on the other rim. */
export const TRAM = {
  p: [322, 53, 128] as const,
  q: [300, 41, 88] as const,
  sag: 2.2,
}

function gableEnd(
  b: Bag,
  x: number,
  z: number,
  w: number,
  y: number,
  rise: number,
  far: boolean,
  seed: number,
) {
  const a = Math.atan2(rise, w / 2)
  const len = Math.hypot(rise, w / 2) + 1.2
  b.kind = KIND.wood
  b.box(LOG, x, y / 2, z - 2, w - 0.8, y, 4)
  for (const e of [-1, 1])
    b.box(ROOF, x + (e * w) / 4, y + rise / 2 + 0.2, z - 1.8, len, 0.34, 7.6, {
      z: -e * a,
    })
  // The triangle under the roof, in steps of planks.
  const n = far ? 2 : 5
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n
    b.box(
      i % 2 ? LOG : '#c08048',
      x,
      y + (rise * (i + 0.5)) / n,
      z - 0.5,
      (w - 0.6) * (1 - u) + 0.3,
      rise / n + 0.02,
      1,
    )
  }
  b.kind = KIND.plain
  panes(b, x, x, 1, y + rise * 0.3, z + 0.02, 1.8, 1.7, seed, far)
  if (far) return
  for (const e of [-1, 1])
    b.box(
      CREAM,
      x + (e * w) / 4,
      y + rise / 2 + 0.24,
      z + 2.05,
      len,
      0.42,
      0.16,
      {
        z: -e * a,
      },
    )
}

function lodge(b: Bag, far: boolean) {
  footing(b, 34, 14, 12, 0, -0.5)
  b.kind = KIND.rock
  b.box(STONE, 0, 1.3, 0, 33, 2.8, 13)
  b.kind = KIND.wood
  b.box(LOG, 0, 6.6, 0, 32, 8, 12)
  if (!far)
    for (let i = 0; i < 9; i++)
      b.box(DARK, 0, 3 + i * 0.9, 6.02, 32.1, 0.1, 0.1)
  b.kind = KIND.plain
  hip(b, ROOF, 10.7, 32, 12, 6.4, { over: 1.4, flare: 0.2 })
  // Three gables look down into the gorge.
  sub(b, 0, 0, 0, 0, () => gableEnd(b, 0, 8, 11, 10.6, 5.4, far, 3))
  sub(b, 0, 0, 0, 0, () => gableEnd(b, -11.4, 7.6, 7.4, 10.6, 3.8, far, 8))
  sub(b, 0, 0, 0, 0, () => gableEnd(b, 11.4, 7.6, 7.4, 10.6, 3.8, far, 13))
  // Rows of lit windows, floor by floor.
  for (const [x, z, w] of [
    [-11.4, 7.62, 4],
    [11.4, 7.62, 4],
    [0, 8.02, 7],
  ]) {
    const n = x ? 2 : 3
    panes(b, x - w / 2 + 0.4, x + w / 2 - 0.4, n, 8.4, z, 1.5, 1.8, x + 20, far)
    panes(b, x - w / 2 + 0.4, x + w / 2 - 0.4, n, 5.2, z, 1.5, 1.8, x + 31, far)
  }
  for (const x of [-6.4, 6.4]) {
    panes(b, x, x, 1, 8.4, 6.04, 1.6, 1.8, x + 40, far)
    panes(b, x, x, 1, 5.2, 6.04, 1.6, 1.8, x + 44, far)
  }
  // The great hall: glass from the floor up, with a fire behind it.
  b.kind = KIND.glass
  b.phase = 0.3
  b.box('#ffb65a', 0, 2.2, 8.06, 7.4, 3.2, 0.1)
  b.phase = 0
  b.kind = KIND.wood
  for (const x of far ? [0] : [-3.6, -1.2, 1.2, 3.6])
    b.box(DARK, x, 2.2, 8.14, 0.24, 3.4, 0.2)
  b.kind = KIND.plain
  door(b, RED, 9, 0.6, 7.64, far, 1.6, 2.6)
  door(b, RED, -9, 0.6, 7.64, far, 1.6, 2.6)
  // A round tower at the corner nearest the falls.
  const n = far ? 7 : 12
  b.kind = KIND.rock
  b.tube(STONE, 17.4, -9, 3.4, 4, 17.4, 5, 3.4, 3.8, n, false)
  b.kind = KIND.wood
  b.tube(LOG, 17.4, 5, 3.4, 3.9, 17.4, 14, 3.4, 3.9, n, false)
  lathe(
    b,
    ROOF,
    17.4,
    14,
    3.4,
    [
      [5, -0.4],
      [3, 2.6],
      [1.3, 5.6],
      [0, 8.6],
    ],
    n,
  )
  b.kind = KIND.plain
  for (let i = 0; i < 4; i++) {
    const a = 0.2 + i * 0.62
    sub(
      b,
      17.4 + Math.cos(a) * 3.7,
      0,
      3.4 + Math.sin(a) * 3.7,
      Math.PI / 2 - a,
      () => {
        panes(b, 0, 0, 1, 11.4, 0.1, 1.5, 2, i * 3 + 2, far)
        panes(b, 0, 0, 1, 7.2, 0.1, 1.5, 2, i * 5 + 1, far)
      },
    )
  }
  b.tube('#3a4660', 17.4, 22.4, 3.4, 0.08, 17.4, 26, 3.4, 0.05, 4, false)
  b.sway = 0.12
  b.box(RED, 18.6, 25, 3.4, 2.4, 1.4, 0.06)
  b.sway = 0
  // Chimneys of river stone.
  b.kind = KIND.rock
  for (const x of [-15, 5.4]) {
    b.box('#8d857b', x, 11, -2, 2.4, 13, 2.4)
    b.box('#a59d90', x, 17.6, -2, 2.9, 0.5, 2.9)
  }
  // The terrace hangs out over the edge on struts.
  b.kind = KIND.wood
  b.box(PLANK, 0, 0.36, 11.4, 34, 0.36, 7.4)
  b.box(DARK, 0, -0.1, 14.8, 34, 0.6, 0.5)
  for (const x of far ? [-15, 0, 15] : [-15.6, -9.4, -3.2, 3.2, 9.4, 15.6])
    b.box(DARK, x, -3.2, 11.6, 0.5, 0.5, 9.6, { x: 0.78 })
  b.box('#e0ad6c', 0, 1.75, 14.9, 34, 0.2, 0.3)
  if (far) return
  b.box('#e0ad6c', 0, 1.15, 14.9, 34, 0.12, 0.2)
  for (let i = 0; i < 18; i++)
    b.box(DARK, -17 + i * 2, 1.1, 14.9, 0.2, 1.3, 0.2)
  b.kind = KIND.plain
  for (const [x, c] of [
    [-12.6, RED],
    [-5, GOLD],
    [6.4, '#2f7fd0'],
    [13, RED],
  ] as const) {
    sub(b, x, 0.55, 10.4, 0, () => umbrella(b, false, c), 1.15)
    b.tube('#e9d5ae', x, 1.4, 10.4, 0.9, x, 1.5, 10.4, 0.9, 9)
    for (const e of [-1, 1])
      folk(b, x + e * 1.3, 0.5, 10.4, e * -1.4, false, {
        top: ['#8f5bb0', '#36a657', '#ff8a3d'][(Math.abs(x + e) % 3) | 0],
        size: 1.1,
      })
  }
  // A long bench for visitors. Otto thinks it is his stage.
  b.kind = KIND.wood
  b.box('#c98d52', 0, 1.56, TERRACE.z, 24, 0.18, 1.7)
  for (let i = 0; i < 7; i++)
    b.box(DARK, -11.4 + i * 3.8, 1, TERRACE.z, 0.3, 1, 1.3)
  b.kind = KIND.plain
  for (const x of [-15.8, 15.8])
    tub(b, DARK, x, 0.5, 13.9, 0.6, 0.8, true, Math.abs(x) | 0)
  const posts = [-16.8, -8.4, 0, 8.4, 16.8]
  posts.forEach((x, i) => {
    b.box(DARK, x, 2.8, 14.9, 0.24, 4.8, 0.24)
    if (i)
      stringLights(b, [posts[i - 1], 5.1, 14.9], [x, 5.1, 14.9], {
        sag: 0.9,
        n: 9,
        size: 0.22,
        colors: ['#ffd98a', '#ffe9c0'],
      })
  })
}

/** Where people pay a quarter to look at people who race for nothing. */
function overlook(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box(PLANK, 0, 0, 0, 15, 0.4, 6)
  for (const x of [-7, -2.4, 2.4, 7]) {
    b.box(DARK, x, -2.6, 1.8, 0.45, 5.4, 0.45)
    if (!far) b.box(DARK, x, -1.8, 1, 0.3, 5, 0.3, { x: 0.7 })
  }
  b.box('#d9a05f', 0, 1.25, 2.8, 15, 0.2, 0.24)
  for (const x of [-7.2, 7.2])
    for (const z of [-2.6, 2.6]) b.box(DARK, x, 2.3, z, 0.34, 4.6, 0.34)
  for (const e of [-1, 1])
    b.box(ROOF, 0, 5.2, e * 1.9, 17, 0.3, 4.4, { x: e * 0.42 })
  b.kind = KIND.plain
  for (let k = 0; k < 8; k++)
    fan(b, -5.8 + k * 1.6, 0.2, 1.2 + (k % 2) * 0.6, 700 + k * 3, far)
  if (far) return
  for (let i = 0; i < 9; i++)
    b.box('#d9a05f', -7 + i * 1.75, 0.7, 2.8, 0.12, 1.1, 0.12)
  // Two of the big binoculars.
  for (const x of [-6.6, 6.2]) {
    b.tube('#54606f', x, 0.2, 2.2, 0.12, x, 1.6, 2.2, 0.1, 5)
    b.box('#7f93a8', x, 1.9, 2.3, 0.9, 0.6, 0.8)
  }
}

/** A tower for the cable car. */
function pylon(b: Bag, far: boolean, high: number, deep: number) {
  b.kind = KIND.metal
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      b.tube(
        '#c9503c',
        x * 1.9,
        -deep,
        z * 1.9,
        0.26,
        x * 0.6,
        high,
        z * 0.6,
        0.2,
        far ? 3 : 5,
        false,
      )
  b.box('#c9503c', 0, high, 0, 4.6, 0.6, 2)
  if (!far)
    for (let i = 0; i < 4; i++) {
      const y = -1 + ((high + 1) * (i + 0.4)) / 4
      const w = 1.9 - (1.3 * (y + deep)) / (high + deep)
      for (const e of [-1, 1]) {
        b.box('#e8755c', 0, y, e * w, w * 2.6, 0.16, 0.14, { z: e * 0.6 })
        b.box('#e8755c', e * w, y, 0, 0.14, 0.16, w * 2.6, { x: e * 0.6 })
      }
    }
  b.kind = KIND.plain
}

/** A bear who fishes the old way, up to his knees in the shallows. */
function bear(b: Bag, far: boolean, fur: string) {
  b.lump(fur, 0, 1.5, 0.2, 1.1, 1, 1.5, 3, far ? 0 : 1)
  b.lump(fur, 0, 2.3, -1.3, 0.72, 0.68, 0.68, 6)
  b.box('#c9a070', 0, 2.12, -1.95, 0.5, 0.4, 0.5)
  for (const x of [-0.6, 0.6]) {
    for (const z of [-0.7, 1.1]) b.box(fur, x, 0.5, z, 0.54, 1.3, 0.56)
    b.lump(fur, x * 0.8, 2.9, -1.2, 0.22, 0.24, 0.16, 2)
    if (!far) b.box('#1d2333', x * 0.44, 2.44, -1.93, 0.13, 0.14, 0.06)
  }
  if (far) return
  b.box('#1d2333', 0, 2.24, -2.22, 0.2, 0.14, 0.06)
  // Lunch.
  b.tube('#e8655a', -0.9, 1.9, -2.2, 0.08, 0, 2, -2.3, 0.26, 6)
  b.tube('#5f8f6a', 0, 2, -2.3, 0.26, 0.8, 1.9, -2.2, 0.06, 6)
  b.box('#f28a5c', -1.05, 1.9, -2.2, 0.36, 0.46, 0.06)
}

/** Somebody on a rope, who has been nearly there since spring. */
function climber(b: Bag, far: boolean, top: string, up: number) {
  b.tube('#ffd98a', 0, 1, 0.1, 0.04, 0, up, -0.6, 0.04, 3, false)
  b.box(top, 0, 0.9, 0.2, 0.6, 0.8, 0.4, { x: 0.3 })
  b.box('#e2b48a', 0, 1.5, 0.36, 0.38, 0.38, 0.36)
  b.tube(RED, 0, 1.62, 0.34, 0.27, 0, 1.86, 0.32, 0.18, far ? 5 : 8)
  for (const e of [-1, 1]) {
    b.box('#33405c', e * 0.24, 0.1, 0, 0.22, 0.9, 0.24, { z: e * 0.4, x: -0.3 })
    b.box(top, e * 0.44, 1.4, 0, 0.18, 0.8, 0.2, { z: -e * 0.5 })
  }
}

/** Boulders at the lip, which part the water, and those at its foot. */
function breakers(stage: Stage) {
  const { track, land, plot } = stage
  const [great] = FALLS_ALL
  const list: [s: number, o: number, y: number, r: number, tall: number][] = []
  for (const [s, wide] of great.parts ?? []) {
    const c = column(track, land, s, -1)
    if (!c) continue
    const o = outAt(c, c.top - 0.5)
    list.push([s, o + 0.7, c.top + 0.5, wide * 0.62, wide * 0.66])
    list.push([s + 0.9, o + 2.4, c.top + 0.4, wide * 0.55, wide * 0.5])
    list.push([
      s - 0.6,
      outAt(c, c.top - 3) + 0.1,
      c.top - 2.6,
      wide * 0.5,
      2.2,
    ])
  }
  for (let i = 0; i < 13; i++) {
    const s = FALLS.s0 - 5 + i * 4.1 + hash(i * 3.1) * 2
    const r = 0.9 + hash(i * 5.3) * 1.5
    list.push([s, 1.4 + hash(i * 7.7) * 1.4, -0.3, r, r * 0.9])
  }
  list.forEach(([s, o, y, r, tall], i) => {
    const p = stage.sample(s)
    const c = column(track, land, s, -1)
    if (!c) return
    const q = c.at(o, y)
    plot.at(p.s).forEach((b, far) => {
      b.kind = KIND.rock
      b.wet = y < 1 ? 1 : 0
      b.lump(
        ['#5b5750', '#666159', '#514d47'][i % 3],
        q.x,
        q.y,
        q.z,
        r,
        tall,
        r * (0.8 + hash(i) * 0.3),
        i * 7 + 3,
        far ? 0 : 2,
        y > 1 ? '#5a6b45' : undefined,
      )
      b.wet = 0
      b.kind = KIND.plain
    })
  })
}

/**
 * The guests of the lodge walk down to the river: seven flights of wooden
 * stairs that zigzag over the bare rock.
 */
function stairs(stage: Stage) {
  const [s0, s1] = [742, 759]
  const flights = 7
  // Each flight hangs clear of the rock, which juts out here and there.
  const outs = Array.from({ length: flights + 1 }, (_, i) => {
    let least = Infinity
    for (let s = s0 - 1; s <= s1 + 1; s += 1.5)
      for (let y = 1.5 + i * 5; y <= 8.5 + i * 5; y += 1.4)
        least = Math.min(least, rockOut(stage.track, stage.land, s, -1, y))
    return least
  })
  const at = (s: number, y: number, off: number): P3 => {
    const p = stage.sample(s)
    const r = reach(p, -1)
    const u = clamp((y - 4.5) / 5, 0, flights - 0.001)
    const i = Math.floor(u)
    const out = outs[i] + (outs[i + 1] - outs[i]) * (u - i)
    const lat = -(r + out - off)
    return [p.x - p.nx * lat, y, p.z - p.nz * lat]
  }
  const mid = stage.sample((s0 + s1) / 2)
  stage.plot.at(mid.s).forEach((b, level) => {
    const far = level === 1
    for (let i = 0; i < flights; i++) {
      const [a, c] = i % 2 ? [s1, s0] : [s0, s1]
      const [y0, y1] = [2 + i * 5, 7 + i * 5]
      const n = far ? 1 : 12
      for (const off of [0.3, 2]) {
        const p = at(a, y0, off)
        const q = at(c, y1, off)
        b.kind = KIND.wood
        b.tube(DARK, ...p, 0.2, ...q, 0.2, 4, false)
        if (off < 1 || far) continue
        b.tube(
          '#e0ad6c',
          p[0],
          p[1] + 1.3,
          p[2],
          0.1,
          q[0],
          q[1] + 1.3,
          q[2],
          0.1,
          4,
          false,
        )
      }
      for (let k = 0; k <= n; k++) {
        const u = k / n
        const s = a + (c - a) * u
        const y = y0 + (y1 - y0) * u
        const [p, q] = [at(s, y, 0.2), at(s, y, 2.1)]
        b.tube('#d9a05f', ...p, 0.36, ...q, 0.36, 4, false)
        if (k % 3 === 0 && !far)
          b.tube(DARK, ...q, 0.1, q[0], q[1] + 1.35, q[2], 0.1, 4, false)
      }
      // A landing on struts, and now and then somebody out of breath.
      const [p, q, w] = [at(c, y1, -0.4), at(c, y1, 2.6), at(c, y1 - 3.4, 0)]
      b.tube(PLANK, ...p, 1.3, ...q, 1.3, 4)
      b.tube(DARK, ...q, 0.2, ...w, 0.2, 4, false)
      b.kind = KIND.plain
      if (i % 2 === 0) {
        b.glow = 1
        b.tube(WARM, q[0], y1 + 2, q[2], 0.2, q[0], y1 + 2.6, q[2], 0.32, 6)
        b.glow = 0
        b.tube('#3a2c26', q[0], y1, q[2], 0.1, q[0], y1 + 2, q[2], 0.1, 4)
        if (i % 4 === 0)
          stage.lamp({ x: q[0], y: y1, z: q[2] }, '#ffb45a', 15, 1.2, 2)
      }
    }
  })
  for (const [i, top, hat] of [
    [1, '#ffc531', ''],
    [2, '#c9402f', '#2f5f8a'],
    [4, '#7a55c4', '#ffc531'],
    [5, '#36a657', ''],
  ] as const) {
    const s = i % 2 ? s0 + 0.6 : s1 - 0.6
    const [x, , z] = at(s, 7 + i * 5, 1.2)
    const site = { ...stage.site(s, -20, 7.4 + i * 5), x, z }
    stage.stand(
      site,
      (b, far) => folk(b, 0, 0, 0, 0, far, { top, hat, size: 1.5 }),
      1,
      i * 0.7 - 1.4,
    )
  }
}

/** A meadow above the landing, where balloons wait for the wind. */
function meadow(stage: Stage) {
  const { land } = stage
  for (const [x, z, k, up, size] of [
    [214, 80, 0, 1.6, 0.95],
    [192, 64, 1, 9, 1.05],
  ]) {
    const at = spot(stage, x, z, k)
    land.cast(x, z, 7, 5, 0.3)
    stage.stand(
      { ...at, y: at.y + up },
      (b, far) => {
        balloon(b, far, k)
        if (far) return
        for (const e of [-1, 1])
          b.tube(
            '#e8c58a',
            e * 0.8,
            0.4,
            0,
            0.05,
            e * 3.4,
            -up - 0.4,
            1,
            0.05,
            3,
          )
      },
      size,
    )
  }
  for (const [x, z, yaw, c] of [
    [202, 76, 2.4, '#ff8a3d'],
    [196, 80, 2.9, '#2f7fd0'],
    [207, 70, 2.2, '#e5382f'],
  ] as const)
    stage.stand(spot(stage, x, z, yaw), (b, far) => tent(b, far, c, x), 1.35)
  const fire = spot(stage, 203, 83, 2.6)
  stage.stand(fire, campfire, 1.2)
  stage.lamp(fire, '#ff9a4a', 13, 1.3, 1.4)
  stage.stand(spot(stage, 209, 86, 0.6), picnic, 1.3)
  // People on the rim, who have come to see splashes.
  for (let i = 0; i < 16; i++) {
    const s = 880 + i * 3.4
    const p = stage.sample(s)
    const at = stage.site(s, reach(p, 1) + 13.4 + hash(i) * 2)
    stage.stand({ ...at, y: land.height(at.x, at.z) }, (b, far) =>
      fan(b, 0, 0, 0, 700 + i, far),
    )
  }
  const sign = stage.onRoad(934, reach(stage.sample(934), 1) + 5)
  const y = land.height(sign.x, sign.z)
  const hail = { ...sign, y, yaw: sign.yaw - 0.2 }
  letterBoard(stage, hail, 'HAPPY LANDINGS', 9.6, 2.1, shopSign('#b3152a'), 5)
}

/** A sign on two posts, away from the road. */
function letterBoard(
  stage: Stage,
  at: Site,
  text: string,
  w: number,
  h: number,
  style: SignStyle,
  up: number,
) {
  stage.letter(at, text, up, 0.24, w, h, style)
  stage.stand(at, (b, far) => {
    b.kind = KIND.wood
    for (const e of [-1, 1])
      b.box(DARK, e * w * 0.38, up / 2 - 0.6, 0, 0.44, up + 1.6 + h / 2, 0.36)
    if (!far) b.box(DARK, 0, up, 0.02, w + 0.3, h + 0.3, 0.1)
    b.kind = KIND.plain
  })
}

export function* gorge(stage: Stage): Steps<void> {
  const { land, plot } = stage
  const letter = stage.letter.bind(stage)
  const home = spot(stage, LODGE.x, LODGE.z, LODGE.yaw, LODGE.y)
  stage.stand(home, lodge)
  land.cast(home.x, home.z, 17, 10, 0.4)
  letter(home, 'FALLS LODGE', 11.2, 8.4, 10.5, 1.9, shopSign('#24503c'))
  for (const [x, z, power] of [
    [-12, 11, 1.3],
    [0, 12, 1.6],
    [12, 11, 1.3],
  ])
    stage.lamp(from(home, x, 0, z), '#ffc877', 18, power, 4)

  yield 'lodge'

  // ---- The cable car's towers and rope
  const { p, q, sag } = TRAM
  const near = spot(stage, p[0], p[2], 0.5)
  const far0 = spot(stage, q[0], q[2], 0.5)
  stage.stand(near, (b, far) => pylon(b, far, p[1] - near.y, 3))
  stage.stand(far0, (b, far) => pylon(b, far, q[1] - far0.y, 3))
  for (const e of [-1, 1])
    pipe(
      plot.at(near.s)[0],
      '#2b3145',
      hang(
        [p[0] + e * 1.8, p[1], p[2] - e],
        [q[0] + e * 1.8, q[1], q[2] - e],
        sag,
        12,
      ),
      0.07,
      3,
    )
  yield 'cable car'

  // ---- The other rim
  const view = stage.site(716, 24, 26.4)
  stage.stand(view, overlook)
  letter(view, 'VIEW 25¢. BLINKING FREE.', 6.4, 1, 9.6, 1.5, WOOD_LONG)
  stage.lamp(from(view, 0, 0, 1), '#ffcf8a', 14, 1.2, 3.4)
  stage.stand(
    spot(stage, 310, 76, 1),
    (b, far) => tent(b, far, '#ffc531', 5),
    1.2,
  )
  yield 'other rim'

  // ---- On the walls and by the water
  for (const [s, side, y, top, up] of [
    [716, -1, 14, '#ffc531', 22],
    [722, -1, 20, '#36a657', 16],
    [862, -1, 13, '#8f5bb0', 12],
  ] as const) {
    const p0 = stage.sample(s)
    const lat =
      side *
      (reach(p0, side) + rockOut(stage.track, land, s, side, y + 1) - 0.4)
    const at = stage.site(s, lat, y)
    stage.stand(at, (b, far) => climber(b, far, top, up), 1.5)
    yield 'gorge walls'
  }
  const wall = (s: number, side: number, y: number, lift: number) => {
    const p0 = stage.sample(s)
    const out = rockOut(stage.track, land, s, side, y) + lift
    return stage.site(s, side * (reach(p0, side) + out), y)
  }
  const board = (
    at: ReturnType<typeof wall>,
    text: string,
    w: number,
    h: number,
    turn: number,
  ) => {
    const yaw = at.yaw + turn
    letter({ ...at, yaw }, text, 0, 0.4, w, h, 'warn')
    stage.stand({ ...at, yaw }, (b) => {
      b.kind = KIND.wood
      for (const e of [-1, 1]) b.box(DARK, e * w * 0.36, -1, -0.6, 0.3, 4, 0.3)
      b.kind = KIND.plain
    })
  }
  board(wall(774, -1, 9.4, -0.4), 'NO RUNNING', 6.6, 1.65, 0.95)
  board(wall(832, -1, 9, 0), 'WATERFALL: ALWAYS ON', 8.6, 1.4, 0.95)
  for (const [s, side, fur, turn] of [
    [862, 1, '#7a4d30', 0.5],
    [868, 1, '#5a3a26', -0.4],
    [902, -1, '#8f5f3a', 0.3],
  ] as const) {
    const p0 = stage.sample(s)
    const at = stage.site(s, side * (reach(p0, side) + 0.4), -0.7)
    stage.stand(at, (b, far) => bear(b, far, fur), 1.35, Math.PI + turn)
    yield 'gorge walls'
  }
  stage.stand(
    { ...stage.site(884, 13.2, 0.05), yaw: stage.sample(884).yaw + 0.2 },
    (b, far) => canoe(b, far, GOLD),
    1.3,
  )
  yield 'gorge walls'
  meadow(stage)
  yield 'balloon meadow'
  stairs(stage)
  yield 'stairs'

  // Rocks break the falls into strands.
  breakers(stage)
  // Light behind the water, for the evening.
  for (const s of [788, 802, 816]) {
    const p0 = stage.sample(s)
    const at = stage.site(s, -reach(p0, -1) + 3, 0)
    stage.lamp(at, '#8fd8ff', 20, 1.1, 7)
  }
  wallLamps(stage)
  yield 'gorge walls'
}

/** Lanterns on the ledges, so that the walls are not black at night. */
function wallLamps(stage: Stage) {
  for (const [s, side, y] of [
    [704, -1, 6],
    [762, 1, 7],
    [846, -1, 6],
    [880, 1, 5],
    [910, -1, 5],
  ]) {
    const p = stage.sample(s)
    const out = rockOut(stage.track, stage.land, s, side, y) - 0.5
    const at = stage.site(s, side * (reach(p, side) + out), y)
    stage.stand(at, (b, far) => {
      b.box(DARK, 0, 0.6, -0.4, 0.3, 0.3, 1.8)
      b.tube('#3a2c26', 0, 0.3, 0.5, 0.5, 0, 0.7, 0.5, 0.12, far ? 4 : 6)
      b.glow = 1
      b.tube(WARM, 0, -0.5, 0.5, 0.24, 0, 0.3, 0.5, 0.4, far ? 4 : 6)
      b.glow = 0
    })
    stage.lamp(at, '#ffb45a', 16, 1.2, 0)
  }
}
