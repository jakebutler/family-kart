// What lies below the home run: a car park with a sign, and the streets of a
// town where everybody is out on the lawn to see who flies over.
import type { Model } from '../../clones'
import { pick } from '../../course'
import { PLANTS } from '../../foliage'
import { hash, ink, KIND } from '../../mesh'
import { person } from '../../people'
import { ball } from '../../shapes'
import type { Stage } from '../../stage'
import { car } from '../../town'
import { prop } from './draw'
import { CREAM, GOLD, RED, ROYAL, TERRACOTTA } from './palette'
import { type Paint, villa } from './row'

const { sin, cos, PI, abs } = Math

const one = (list: readonly (Model | readonly Model[])[], k: number): Model => {
  const m = list[Math.floor(hash(k * 3.7) * list.length) % list.length]
  return 'draw' in m ? m : m[Math.floor(hash(k) * m.length) % m.length]
}

/** Metres along the flight from here, and to its right. */
const FROM = 604
type Spot = { x: number; y: number; z: number }

export const under = (stage: Stage) => {
  const p = stage.onRoad(FROM)
  const [c, s] = [cos(p.yaw), sin(p.yaw)]
  return {
    yaw: p.yaw,
    at(d: number, lat: number): Spot {
      const x = p.x + s * d + c * lat
      const z = p.z - c * d + s * lat
      return { x, z, y: stage.land.height(x, z) }
    },
    /** The other way round: how far along, and how far to the right. */
    of(x: number, z: number): [number, number] {
      const [a, b] = [x - p.x, z - p.z]
      return [a * s - b * c, a * c + b * s]
    },
  }
}

/** Streets: along or across the flight, from where to where. */
const STREETS: { d?: number; lat?: number; from: number; to: number }[] = [
  { d: 126, from: -52, to: 128 },
  { lat: 60, from: 44, to: 126 },
  { lat: 108, from: 50, to: 126 },
]
/** Houses: where, and which way their doors look, in quarter turns. */
const HOUSES: [d: number, lat: number, turn: number][] = [
  [142, 36, 0],
  [142, 62, 0],
  [142, 88, 0],
  [142, 114, 0],
  [142, -36, 0],
  [110, -44, 2],
  [110, 84, 2],
  [84, 76, 1],
  [58, 76, 1],
  [84, 93, -1],
  [58, 93, -1],
  [96, 124, 1],
  [70, 124, 1],
]
const WALLS = ['#f4dcae', '#cfdcb4', '#f2b48c', '#f6ead2', '#e79a78', '#d9c6e0']

/** Whether something was built here already, so that no tree grows in it. */
export const built = (stage: Stage) => {
  const w = under(stage)
  return (x: number, z: number) => {
    const [d, lat] = w.of(x, z)
    if (d > 44 && d < 112 && abs(lat) < 44) return true
    for (const h of HOUSES)
      if (abs(d - h[0]) < 14 && abs(lat - h[1]) < 14) return true
    return STREETS.some((s) =>
      s.d === undefined
        ? abs(lat - s.lat!) < 9 && d > s.from - 6 && d < s.to + 6
        : abs(d - s.d) < 9 && lat > s.from - 6 && lat < s.to + 6,
    )
  }
}

/** A sheet that follows the ground between two corners, seen from the flight. */
function lay(
  stage: Stage,
  [d0, d1]: [number, number],
  [l0, l1]: [number, number],
  color: string,
  kind: number,
  lift = 0.16,
  step = 4,
) {
  const w = under(stage)
  const nd = Math.max(1, Math.ceil((d1 - d0) / step))
  const nl = Math.max(1, Math.ceil((l1 - l0) / step))
  const c = ink(color)
  // One bag for all of it: from the air one sees it whole.
  stage.plot.both(FROM + (d0 + d1) / 2, (b) => {
    b.home()
    b.kind = kind
    let old: number[] | null = null
    for (let i = 0; i <= nd; i++) {
      const row = Array.from({ length: nl + 1 }, (_, k) => {
        const q = w.at(d0 + ((d1 - d0) * i) / nd, l0 + ((l1 - l0) * k) / nl)
        return b.vert(q.x, q.y + lift, q.z, c, 0.96 + 0.08 * hash(i * 7 + k))
      })
      if (old)
        for (let k = 0; k < nl; k++)
          b.quad(old[k], old[k + 1], row[k], row[k + 1])
      old = row
    }
    b.kind = KIND.plain
  })
}

function tarmac(stage: Stage) {
  const w = under(stage)
  lay(stage, [49, 108], [-39, 39], '#767a84', KIND.road, 0.12)
  // Bays, in rows that face each other.
  for (let row = 0; row < 5; row++)
    for (let i = 0; i <= 11; i++) {
      const [d, lat] = [56 + row * 11, -36.2 + i * 6.4]
      lay(stage, [d - 3.6, d + 3.6], [lat - 0.1, lat + 0.1], '#f4f1e6', 4, 0.2)
    }
  for (const row of [0, 1, 2, 3])
    for (let k = 0; k < 2; k++) {
      const [d, lat] = [61.5 + row * 11, k ? 20 : -20]
      const q = w.at(d, lat)
      prop(stage, FROM + d, q.x, q.y + 0.22, q.z, w.yaw, (b) => {
        for (const s of [-1, 1])
          b.box('#ffd24a', 1.1 * (k ? 1 : -1), 0, s * 0.55, 2.2, 0.03, 0.4, {
            y: s * 0.7 * (k ? 1 : -1),
          })
      })
    }
  // Beds at the ends with trees, and lamps that wear a wreath.
  for (const lat of [-41.5, 41.5])
    for (let d = 51; d < 108; d += 5.2) {
      const q = w.at(d, lat)
      stage.plot.both(FROM + d, (b) => {
        b.stamp(PLANTS.hedge, {
          x: q.x,
          y: q.y - 0.1,
          z: q.z,
          turn: -w.yaw + PI / 2,
          size: [1.3, 1.1, 1.1],
        })
        const kind = one([PLANTS.olive, PLANTS.orange, PLANTS.palm], d)
        if (Math.round(d / 5.2) % 2 === 0)
          b.stamp(kind, {
            x: q.x,
            y: q.y - 0.2,
            z: q.z,
            turn: d,
            size: 0.8 + 0.3 * hash(d),
          })
      })
    }
  for (const [d, lat] of [
    [61.5, -13],
    [61.5, 13],
    [83.5, -26],
    [83.5, 0],
    [83.5, 26],
    [105.5, -13],
    [105.5, 13],
  ]) {
    const q = w.at(d, lat)
    stage.lamps.add(q.x, q.y + 8.4, q.z, '#ffe0a8', 19, 1.8)
    prop(stage, FROM + d, q.x, q.y, q.z, w.yaw, (b, far) => {
      const n = far ? 5 : 12
      b.kind = KIND.concrete
      b.tube('#d8d4c8', 0, 0, 0, 0.5, 0, 0.7, 0, 0.42, n)
      b.kind = KIND.gloss
      b.tube('#2f4a44', 0, 0.7, 0, 0.13, 0, 8.4, 0, 0.09, n)
      for (const s of [-1, 1]) {
        b.tube('#2f4a44', 0, 8, 0, 0.07, s * 1.9, 8.5, 0, 0.06, n)
        b.kind = KIND.bulb
        b.glow = 0.8
        b.box('#fff2cc', s * 2.2, 8.5, 0, 1.3, 0.34, 0.7)
        b.glow = 0
        b.kind = KIND.gloss
      }
      if (far) return
      // A wreath with a bow.
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * PI * 2
        ball(b, '#2f7d4a', cos(a) * 0.62, 6 + sin(a) * 0.62, 0.16, 0.2)
      }
      ball(b, RED, 0, 5.4, 0.3, 0.24)
    })
  }
}

function streets(stage: Stage) {
  const w = under(stage)
  for (const st of STREETS) {
    const across = st.d !== undefined
    const mid = st.d ?? st.lat!
    const span: [number, number] = [st.from, st.to]
    const wide = (h: number): [number, number] => [mid - h, mid + h]
    const go = (
      a: [number, number],
      b: [number, number],
      c: string,
      k: number,
      up: number,
    ) => (across ? lay(stage, a, b, c, k, up) : lay(stage, b, a, c, k, up))
    go(wide(6.4), span, '#d9d4c6', KIND.concrete, 0.1)
    go(wide(4.4), span, '#6d727d', KIND.road, 0.2)
    for (let u = st.from + 3; u < st.to - 3; u += 7)
      go(wide(0.1), [u, u + 3], '#ffe08a', KIND.plain, 0.26)
  }
  HOUSES.forEach(([d, lat, turn], i) => {
    const q = w.at(d, lat)
    const yaw = w.yaw + (turn * PI) / 2
    const flip = i % 2 > 0
    const paint: Paint = {
      wall: WALLS[i % 6],
      door: i % 3 ? TERRACOTTA : ROYAL,
      lit: i % 6,
      flip,
    }
    prop(stage, FROM + d, q.x, q.y - 0.15, q.z, yaw, (b, far) =>
      villa(b, far, paint),
    )
    // The garden: a path, a drive, a pool behind, hedges to the neighbours.
    const [c, s] = [cos(yaw), sin(yaw)]
    const local = (x: number, z: number): Spot => {
      const [wx, wz] = [q.x + x * c - z * s, q.z + x * s + z * c]
      return { x: wx, z: wz, y: stage.land.height(wx, wz) }
    }
    stage.plot.both(FROM + d, (b) => {
      const slab = (
        x0: number,
        x1: number,
        z0: number,
        z1: number,
        color: string,
        kind: number,
        level?: number,
      ) => {
        b.kind = kind
        const n = 4
        let old: number[] | null = null
        for (let k = 0; k <= n; k++) {
          const row = [x0, x1].map((x) => {
            const v = local(x, z0 + ((z1 - z0) * k) / n)
            return b.vert(v.x, level ?? v.y + 0.18, v.z, ink(color))
          })
          if (old) b.quad(row[0], row[1], old[0], old[1])
          old = row
        }
        b.kind = KIND.plain
      }
      const f = flip ? -1 : 1
      slab(f * 8 - 2.4, f * 8 + 2.4, 5.6, 11, '#d8d3c6', KIND.concrete)
      slab(-f * 3 - 0.8, -f * 3 + 0.8, 5.6, 11, '#d9a988', KIND.tile)
      if (i % 3 !== 1) {
        const y = local(0, -11).y + 0.3
        slab(-6.4, 4.4, -14.6, -8, '#efe4cc', KIND.tile, y)
        slab(-5.6, 3.6, -13.8, -8.8, '#35c3dc', KIND.gloss, y + 0.05)
      }
      for (const x of [-12.4, 12.4])
        for (const z of [-9, -4, 1, 6]) {
          const v = local(x, z)
          b.stamp(PLANTS.hedge, {
            x: v.x,
            y: v.y - 0.1,
            z: v.z,
            turn: -yaw + PI / 2,
            size: [1.2, 0.9, 0.9],
          })
        }
      const list = [
        PLANTS.palm,
        PLANTS.orange,
        PLANTS.maple,
        PLANTS.cypress,
        PLANTS.oak,
        PLANTS.olive,
      ]
      for (let k = 0; k < 3; k++) {
        const kind = one(list, i * 1.7 + k * 2.3)
        const v = local(
          [-9.5, 11, -10.4][k] + hash(i + k) * 1.4,
          [9, 9.4, -11][k],
        )
        b.stamp(kind, {
          x: v.x,
          y: v.y - 0.2,
          z: v.z,
          turn: i + k,
          size: 0.75 + 0.35 * hash(i * 3 + k),
        })
      }
      // Whoever lives here stands outside and points.
      for (let k = 0; k < 3; k++) {
        const v = local(-1 + k * 2.2 + hash(i * 5 + k), 8.6 + hash(i + k * 3))
        b.cheer = 0.3
        person(b, i * 13 + k * 5 + 2, {
          x: v.x,
          y: v.y,
          z: v.z,
          turn: -yaw + (hash(i + k * 7) - 0.5),
          size: k === 2 ? 0.95 : 1.35,
          warm: true,
        })
        b.cheer = 0
      }
    })
    const v = local((flip ? -1 : 1) * 8, 8.4)
    if (i % 4 !== 3)
      prop(
        stage,
        FROM + d,
        v.x,
        v.y + 0.18,
        v.z,
        yaw + PI,
        (b, far) =>
          car(
            b,
            far,
            pick(['#e8534a', '#3f9ad0', '#ffc531', '#31b58f', '#f4efe6'], i),
            (['sedan', 'van', 'pickup', 'beetle', 'fifties'] as const)[i % 5],
          ),
        1.3,
      )
  })
  // Lamps and lights over the streets.
  for (const st of STREETS)
    for (let u = st.from + 8; u < st.to - 4; u += 22) {
      const [d, lat] = st.d !== undefined ? [st.d - 5.6, u] : [u, st.lat! - 5.6]
      const q = w.at(d, lat)
      stage.lamps.add(q.x, q.y + 6.3, q.z, '#ffd08a', 17, 1.5)
      prop(
        stage,
        FROM + d,
        q.x,
        q.y,
        q.z,
        w.yaw + (st.d !== undefined ? 0 : -PI / 2),
        (b, far) => {
          const n = far ? 4 : 10
          b.kind = KIND.gloss
          b.tube('#2c3a4a', 0, 0, 0, 0.12, 0, 6, 0, 0.08, n)
          b.kind = KIND.bulb
          b.glow = 0.8
          ball(b, '#fff0c4', 0, 6.3, 0, 0.5, undefined, n, n >> 1)
          b.glow = 0
          b.kind = KIND.gloss
          if (far) return
          for (let k = 0; k < 9; k++) {
            const t = k / 8
            b.kind = KIND.bulb
            b.glow = 0.9
            ball(
              b,
              pick([RED, GOLD, '#31d67b', '#4aa3ff'], k),
              0,
              6 - 1.6 * 4 * t * (1 - t) * 0.5,
              -0.4 - t * 10.4,
              0.17,
              undefined,
              7,
              5,
            )
            b.glow = 0
          }
        },
      )
    }
}

export function* valley(stage: Stage): Generator<string, void> {
  tarmac(stage)
  yield 'car park'
  streets(stage)
  yield 'streets below'
}
