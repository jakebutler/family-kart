import type { GpBlock } from '../../../../gp/types'
import { beam } from '../../course'
import { type Bag, ease } from '../../mesh'
import { ball, hoop, lathe } from '../../shapes'
import type { Stage } from '../../stage'
import { CREAM, CYAN, MAT, off, PINK, TURQ, WHITE } from './kit'
import { between } from './street'

/** What stands in the road and splits it. None of it hides the way ahead. */
export function block(stage: Stage, b: GpBlock): boolean {
  if (b.look === 'chain') chain(stage, b)
  else if (b.look === 'funnel') funnel(stage, b)
  else if (b.look === 'lane') lane(stage, b)
  // The racks of Julia's shop belong to her house.
  else if (b.look !== 'shop') return false
  return true
}

/** The chain that pulls trains up the lift, in a trough of timber. */
function chain(stage: Stage, { s0, s1 }: GpBlock) {
  for (let s = s0; s < s1; s += 2) {
    const [p, q] = [between(stage, s), between(stage, Math.min(s1, s + 2))]
    stage.plot.at(s).forEach((b, far) => {
      const cheek = (
        lat: number,
        y0: number,
        y1: number,
        w: number,
        c: string,
      ) => beam(b, p, q, lat, lat, y0, y1, w, c)
      b.kind = MAT.wood
      cheek(-0.4, 0, 0.72, 0.18, '#f7efe0')
      cheek(0.4, 0, 0.72, 0.18, '#f7efe0')
      cheek(0, 0, 0.36, 0.7, '#8c5a36')
      b.kind = MAT.gloss
      cheek(-0.4, 0.72, 0.84, 0.26, '#ff7a63')
      cheek(0.4, 0.72, 0.84, 0.26, '#ff7a63')
      if (far) {
        b.kind = MAT.steel
        cheek(0, 0.36, 0.54, 0.24, '#8d99a5')
        b.kind = MAT.plain
        return
      }
      // Links, flat and upright by turns.
      b.kind = MAT.chrome
      for (let k = 0; k < 6; k++) {
        const r = between(stage, s + (k + 0.5) / 3)
        const [x, y, z] = off(r, 0)
        b.place(x, y + 0.52, z, r.yaw)
        const from = b.pos.length
        hoop(b, '#cfd8e2', 0, 0, 0, 0.13, 0.034, 0.034, 10)
        // Its slope, by the metre.
        const slope = (q.y - p.y) / 2
        b.rework(from, (v) => {
          // The ring lies across x; make it long, and lay every other one flat.
          const [a, h, l] = [v.x, v.y, v.z * 1.75]
          v.set(k % 2 ? h : a, (k % 2 ? a : h) - l * slope, l)
        })
        b.home()
      }
      b.kind = MAT.plain
      if (Math.round((s - s0) / 2) % 3 === 0) {
        const [x, y, z] = off(p, 0)
        b.place(x, y, z, p.yaw)
        b.glow = 1
        for (const k of [-0.4, 0.4])
          ball(b, k < 0 ? '#ffd23c' : '#ff4fa0', k, 0.94, 0, 0.1, 0.1, 10, 7)
        b.glow = 0
        b.home()
      }
    })
  }
  // A buffer with stripes at its foot, for those who cannot decide.
  const p = between(stage, s0)
  const [x, y, z] = off(p, 0)
  stage.plot.both(s0, (b) => {
    b.place(x, y, z, p.yaw)
    b.kind = MAT.rubber
    b.tube('#20253a', 0, 0, 0.1, 0.62, 0, 1, 0.1, 0.56, 24)
    b.kind = MAT.gloss
    for (const [k, c] of ['#ffd23c', '#e2304f', '#ffd23c'].entries())
      b.tube(
        c,
        0,
        0.2 + k * 0.26,
        0.1,
        0.65,
        0,
        0.36 + k * 0.26,
        0.1,
        0.64,
        24,
        false,
      )
    b.kind = MAT.plain
    b.glow = 1
    ball(b, '#ff5a3a', 0, 1.12, 0.1, 0.2, 0.2, 14, 9)
    b.glow = 0
    b.home()
  })
}

const ORANGE = '#ff5238'

/**
 * A funnel of the Queen: her red stacks lean back. It stands on legs, so that
 * the lens, which rides behind a kart, looks through below.
 */
function funnel(stage: Stage, o: GpBlock) {
  const s = (o.s0 + o.s1) / 2
  const p = between(stage, s)
  const lat = (o.lat0 + o.lat1) / 2
  const [x, y, z] = off(p, lat)
  const [w, d] = [(o.lat1 - o.lat0) / 2, (o.s1 - o.s0) / 2]
  stage.plot.at(s).forEach((b, level) => {
    const far = level === 1
    const n = far ? 14 : 48
    b.place(x, y, z, p.yaw)
    /** Turned like a pot, but longer than wide, and leaning toward the stern. */
    const oval = (from: number, lean = 0) =>
      b.rework(from, (v) =>
        v.set(v.x * w, v.y, v.z * d + Math.max(0, v.y - 5) * lean),
      )
    b.kind = MAT.gloss
    let from = b.pos.length
    // A low house that karts drive round, with a bench along it.
    lathe(
      b,
      (j) => ['#e2304f', WHITE, WHITE, '#cda06e'][j % 4],
      0,
      0,
      0,
      [
        [0.98, 0],
        [0.98, 0.3],
        [0.96, 0.32],
        [0.94, 1.05],
        [1, 1.1],
        [1, 1.24],
        [0, 1.24],
      ],
      n,
    )
    oval(from)
    if (!far) portholes(b, w, d)
    b.kind = MAT.gloss
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) / 10) * Math.PI * 2
      const [u, v] = [Math.cos(a) * w * 0.82, Math.sin(a) * d * 0.82]
      b.tube(WHITE, u, 1.2, v, 0.13, u, 5.2, v, 0.13, far ? 5 : 12, false)
    }
    // The stack.
    from = b.pos.length
    lathe(
      b,
      WHITE,
      0,
      0,
      0,
      [
        [0, 5],
        [0.92, 5],
        [1.02, 5.14],
        [1.02, 5.4],
        [0.9, 5.5],
      ],
      n,
    )
    lathe(
      b,
      (j) =>
        [ORANGE, '#20202c', ORANGE, '#20202c', ORANGE, '#16161f', '#16161f'][
          j
        ] ?? '#16161f',
      0,
      0,
      0,
      [
        [0.86, 5.4],
        [0.86, 8.4],
        [0.86, 8.65],
        [0.86, 11.2],
        [0.86, 11.45],
        [0.86, 13.4],
        [0.88, 13.42],
        [0.88, 15.6],
        [0.78, 15.7],
        [0.76, 14.8],
      ],
      n,
    )
    oval(from, 0.16)
    b.kind = MAT.chrome
    // Steam pipes up its front, and stays of wire.
    if (!far)
      for (const k of [-0.32, 0.32])
        b.tube(
          '#e6edf5',
          k,
          5.4,
          d * 0.9,
          0.09,
          k * 0.9,
          14.6,
          d * 0.92 + 1.5,
          0.09,
          10,
        )
    b.kind = MAT.plain
    b.glow = 1
    const bulbs = far ? 8 : 30
    for (let i = 0; i < bulbs; i++) {
      const a = (i / bulbs) * Math.PI * 2
      ball(
        b,
        ['#ffe7a6', CYAN, PINK][i % 3],
        Math.cos(a) * w * 1.04,
        5.27,
        Math.sin(a) * d * 1.04,
        0.1,
        0.1,
        far ? 5 : 8,
        far ? 3 : 5,
      )
    }
    b.glow = 0
    b.home()
  })
  stage.lamp({ x, y, z }, '#ffcf8a', 14, 1.1, 5)
}

function portholes(b: Bag, w: number, d: number) {
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2
    const [u, v] = [Math.cos(a) * w * 0.95, Math.sin(a) * d * 0.95]
    const l = Math.hypot(Math.cos(a) / w, Math.sin(a) / d)
    const [nx, nz] = [Math.cos(a) / w / l, Math.sin(a) / d / l]
    b.kind = MAT.chrome
    b.tube(
      '#f0c25a',
      u,
      0.68,
      v,
      0.2,
      u + nx * 0.05,
      0.68,
      v + nz * 0.05,
      0.18,
      16,
    )
    b.kind = MAT.plain
    b.glow = 0.7
    b.tube(
      '#ffe2a0',
      u,
      0.68,
      v,
      0.13,
      u + nx * 0.06,
      0.68,
      v + nz * 0.06,
      0.13,
      14,
    )
    b.glow = 0
  }
}

/** A guide between two lanes: a rail of plastic with light in it. */
function lane(stage: Stage, { s0, s1, lat0, lat1 }: GpBlock) {
  const lat = (lat0 + lat1) / 2
  const step = 1
  // Round in front and behind.
  const wide = (s: number) =>
    0.36 * Math.sqrt(ease(0, 1.6, s - s0 + 0.15) * ease(0, 1.6, s1 - s + 0.15))
  for (let s = s0; s < s1; s += step) {
    const [p, q] = [between(stage, s), between(stage, s + step)]
    stage.plot.at(s).forEach((b) => {
      const w = wide(s + step / 2) * 2
      b.kind = MAT.gloss
      beam(b, p, q, lat, lat, 0, 0.5, w, '#2a2278')
      beam(b, p, q, lat, lat, 0.5, 0.86, w * 0.94, CREAM)
      b.kind = MAT.plain
      b.glow = 1
      beam(b, p, q, lat, lat, 0.86, 0.96, w * 0.5, PINK)
      b.glow = 0
    })
  }
  for (const s of [s0 + 0.2, s1 - 0.2]) {
    const p = between(stage, s)
    const [x, y, z] = off(p, lat)
    stage.plot.both(Math.min(s, s1 - 1), (b) => {
      b.place(x, y, z, p.yaw)
      b.kind = MAT.chrome
      b.tube('#eef4fa', 0, 0, 0, 0.36, 0, 1.3, 0, 0.3, 20)
      b.kind = MAT.rubber
      b.tube('#ff4fa0', 0, 0.34, 0, 0.48, 0, 0.74, 0, 0.48, 24)
      b.kind = MAT.plain
      b.glow = 1
      ball(b, TURQ, 0, 1.42, 0, 0.26, 0.26, 16, 10)
      b.glow = 0
      b.home()
    })
  }
}
