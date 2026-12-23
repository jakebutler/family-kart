import { LIP } from '../../../../gp/courses/longbeach'
import type { GpSample } from '../../../../gp/types'
import { reach } from '../../land'
import { type Bag, blendInk, clamp, ease, hash, hash2 } from '../../mesh'
import type { Stage } from '../../stage'
import { FLOW, type Sheet } from '../../water'
import { ball, pipe } from '../../shapes'
import { MAT } from './kit'

/** Where the wave starts to rise. */
export const W0 = 890
const W1 = LIP + 0.5

type P2 = readonly [lat: number, up: number]

/**
 * The hollow of the wave from the driver's left foot, up the face, over the
 * top and down to the lip: metres right of the road and above it.
 */
const FACE: readonly P2[] = [
  [-9.6, -0.3],
  [-12.2, 0.9],
  [-14.2, 3.4],
  [-15, 6.6],
  [-14.2, 9.8],
  [-11.6, 12.6],
  [-7.6, 14.5],
  [-2.8, 15.3],
  [2.2, 14.9],
  [6.6, 13.2],
  [9.9, 10.5],
  [11.7, 7.4],
]
/** The same line while the wave is only a swell. */
const SWELL: readonly P2[] = [
  [-9.6, -0.3],
  [-11.4, 0.5],
  [-13.4, 1.5],
  [-15.4, 2.6],
  [-17.4, 3.6],
  [-19.4, 4.3],
  [-21.4, 4.6],
  [-23, 4.6],
  [-24.4, 4.4],
  [-25.6, 4.1],
  [-26.6, 3.8],
  [-27.4, 3.5],
]
/** Its back: from the lip over the crest and down to the open sea. */
const BACK: readonly P2[] = [
  [12.6, 7.6],
  [11, 12],
  [7.4, 15.6],
  [2.4, 17.7],
  [-4, 18.4],
  [-10.6, 17.2],
  [-17, 13.6],
  [-24, 8],
]

/** How far the wave has grown, 0 to 1. */
export const grown = (s: number) => ease(W0 + 4, W0 + 46, s)

const mix = (a: P2, b: P2, u: number): P2 => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
]

/** A point of the hollow. `k` runs from 0 at its foot to 11 at the lip. */
export function face(s: number, k: number, inset = 0): P2 {
  const g = grown(s)
  // The lip comes over last, so that the wave seems to close above you.
  const u = clamp(g * 1.35 - (k / 11) * 0.35, 0, 1)
  const [lat, up] = mix(SWELL[k], FACE[k], u)
  if (!inset) return [lat, up]
  const [cx, cy] = [-1.5, 6.5]
  const d = Math.hypot(lat - cx, up - cy) || 1
  return [lat - ((lat - cx) / d) * inset, up - ((up - cy) / d) * inset]
}

function back(s: number, k: number): P2 {
  const g = grown(s)
  const [tipLat, tipUp] = face(s, 11)
  const flat: P2 = [tipLat - 1 - k * 1.6, tipUp + 0.5 - k * 0.14]
  return mix(flat, BACK[k], clamp(g * 1.2 - 0.1, 0, 1))
}

const DEEP = '#0c7f99'
const MID = '#1cb3bf'
const PALE = '#59dcd6'
const LIGHT = '#b6fbe9'

/** Deep at its foot, and light where the sun shines through the lip. */
const hue = (k: number) =>
  k < 4
    ? ([DEEP, MID, k / 4] as const)
    : k < 8
      ? ([MID, PALE, (k - 4) / 4] as const)
      : ([PALE, LIGHT, (k - 8) / 3] as const)

const stations = (step: number) => {
  const out: number[] = []
  for (let s = W0; s < W1; s += step) out.push(s)
  out.push(W1)
  return out
}

type Put = (p: GpSample, q: P2) => [number, number, number]
export const lay: Put = (p, [lat, up]) => {
  // Level across, whatever the road does.
  const h = Math.hypot(p.nx, p.nz) || 1
  return [p.x - (p.nx / h) * lat, p.y + up, p.z - (p.nz / h) * lat]
}

export function wave(stage: Stage) {
  const at = (s: number) => between(stage, s)
  const skin = (b: Bag, step: number) => {
    const list = stations(step)
    b.kind = MAT.gloss
    for (let j = 0; j + 1 < list.length; j++) {
      const [s0, s1] = [list[j], list[j + 1]]
      const [p, q] = [at(s0), at(s1)]
      const cell = (
        a0: P2,
        a1: P2,
        b0: P2,
        b1: P2,
        tone: readonly [string, string, number],
        glow: number,
        seed: number,
      ) => {
        const c = blendInk(tone[0], tone[1], tone[2])
        const shade = 0.9 + 0.2 * hash2(j * 1.7, seed)
        b.glow = glow
        const v = [lay(p, a0), lay(p, a1), lay(q, b0), lay(q, b1)].map((o) =>
          b.vert(o[0], o[1], o[2], c, shade),
        )
        b.quad(v[0], v[1], v[2], v[3])
        b.glow = 0
      }
      const g = grown(s0)
      for (let k = 0; k < 11; k++) {
        const light = clamp((k - 4) / 7, 0, 1) * g
        // Seen from inside the hollow.
        cell(
          face(s0, k + 1),
          face(s0, k),
          face(s1, k + 1),
          face(s1, k),
          hue(k),
          (0.16 + light * 0.42) * (0.3 + 0.7 * g),
          k,
        )
      }
      // The lip is white, and thick.
      cell(
        back(s0, 0),
        face(s0, 11),
        back(s1, 0),
        face(s1, 11),
        ['#ffffff', '#ffffff', 0],
        0.25,
        20,
      )
      for (let k = 0; k < 7; k++)
        cell(
          back(s0, k + 1),
          back(s0, k),
          back(s1, k + 1),
          back(s1, k),
          k < 1 ? ['#e9fffb', PALE, 0.3] : [PALE, DEEP, k / 7],
          0,
          30 + k,
        )
      // Down the outside to the open sea.
      const far = (s: number, r: GpSample): P2[] => {
        const [lat, up] = back(s, 7)
        const low = -r.y - 0.6
        return [
          [lat, up],
          [lat - 9 - 5 * g, up + (low - up) * 0.55],
          [lat - 22 - 14 * g, low],
        ]
      }
      const [f0, f1] = [far(s0, p), far(s1, q)]
      for (let k = 0; k < 2; k++)
        cell(
          f0[k + 1],
          f0[k],
          f1[k + 1],
          f1[k],
          [DEEP, '#0a6b86', k],
          0,
          40 + k,
        )
      // The shoulder under the road falls away to the right.
      const side = (r: GpSample): P2[] => {
        const edge = reach(r, 1)
        const low = -r.y - 0.6
        return [
          [edge - 0.2, -0.12],
          [edge + 1.4, low * 0.16 - 0.3],
          [edge + 2.6 - low * 0.3, low * 0.6],
          [edge + 4 - low * 0.95, low],
        ]
      }
      const [r0, r1] = [side(p), side(q)]
      for (let k = 0; k < 3; k++)
        cell(
          r0[k],
          r0[k + 1],
          r1[k],
          r1[k + 1],
          k === 0 ? ['#ffffff', '#ffffff', 0] : [MID, DEEP, (k - 1) * 0.7],
          0,
          50 + k,
        )
    }
    mouth(b, at(W1))
  }
  // Each stretch of road keeps its own piece, so that only near ones are drawn.
  for (const level of [0, 1]) {
    const whole = stage.plot.at(W0 + 50)[level]
    skin(whole, level ? 8 : 3)
    whole.kind = MAT.plain
  }
  foam(stage)
}

/**
 * The end of the wave: white water between the hollow and the outside, then a
 * wall that falls to the sea below the last of the road.
 */
function mouth(b: Bag, p: GpSample) {
  const low = -p.y - 0.6
  const outer: P2[] = [
    [-60, low],
    [-38, 3.6],
    [-24, 8],
    [-17, 13.6],
    [-10.6, 17.2],
    [-4, 18.4],
    [2.4, 17.7],
    [7.4, 15.6],
    [11, 12],
    [12.6, 7.6],
  ]
  const along = (list: readonly P2[], u: number) => {
    const at = u * (list.length - 1)
    const i = Math.min(list.length - 2, Math.floor(at))
    return mix(list[i], list[i + 1], at - i)
  }
  const h = Math.hypot(p.nx, p.nz) || 1
  const put = (q: P2, ahead: number): [number, number, number] => {
    const o = lay(p, q)
    return [
      o[0] + (Math.sin(p.yaw) * ahead) / h,
      o[1],
      o[2] - (Math.cos(p.yaw) * ahead) / h,
    ]
  }
  const patch = (
    rows: [number, number, number][][],
    tone: (j: number, i: number) => readonly [string, string, number],
    glow = 0,
  ) => {
    for (let j = 0; j + 1 < rows.length; j++)
      for (let i = 0; i + 1 < rows[j].length; i++) {
        const c = blendInk(...tone(j, i))
        b.glow = glow
        const v = [
          rows[j][i],
          rows[j][i + 1],
          rows[j + 1][i],
          rows[j + 1][i + 1],
        ].map((o) =>
          b.vert(o[0], o[1], o[2], c, 0.9 + hash2(i * 3.1, j) * 0.18),
        )
        b.quad(v[0], v[1], v[2], v[3])
        b.glow = 0
      }
  }
  const N = 18
  patch(
    [0, 0.4, 1].map((w) =>
      Array.from({ length: N + 1 }, (_, i) => {
        const u = i / N
        return put(
          mix(along(FACE, u), along(outer, u), w),
          Math.sin(w * 3) * 1.6,
        )
      }),
    ),
    (j, i) => [j ? MID : '#e9fffb', PALE, hash2(i, j) * 0.7],
    0.08,
  )
  const top: P2[] = [
    [-60, low],
    [-34, low * 0.5],
    [-9.6, -0.3],
    [-3.2, -0.12],
    [3.2, -0.12],
    [9.6, -0.3],
    [13, low * 0.2 - 0.6],
    [17, low * 0.6],
    [22, low],
  ]
  patch(
    [
      [0, 1],
      [1.2, 0.7],
      [4, 0.34],
      [9, 0.06],
      [13, 0],
    ].map(([d, u]) =>
      top.map(([lat, up], i) =>
        put(
          [lat * (1 + d * 0.006), low + (up - low) * u],
          d + hash(i) * 1.4 * (d ? 1 : 0),
        ),
      ),
    ),
    (j, i) =>
      j === 0
        ? ['#f2fffc', PALE, hash2(i, j) * 0.3]
        : j === 3
          ? ['#f2fffc', PALE, hash2(i, j) * 0.6]
          : [PALE, DEEP, j * 0.34 + hash2(i, j) * 0.12],
  )
}

/** Foam boils along the lip, round the mouth and at the foot. */
function foam(stage: Stage) {
  const at = (s: number) => between(stage, s)
  const puff = (s: number, q: P2, r: number, seed: number, near = false) => {
    const p = at(s)
    const o = lay(p, q)
    stage.plot.at(s).forEach((b, level) => {
      if (near && level) return
      b.kind = MAT.plain
      b.sway = 0.5
      b.phase = hash(seed)
      b.glow = 0.5
      ball(
        b,
        hash(seed * 3) > 0.35 ? '#ffffff' : '#dcfbf7',
        o[0],
        o[1],
        o[2],
        r,
        r * 0.62,
        level ? 5 : 7,
        level ? 3 : 4,
      )
      b.sway = b.glow = 0
      b.kind = MAT.plain
    })
  }
  // Fingers of foam that reach down from the lip, as in the old woodcut.
  const claw = (s: number, size: number, seed: number) => {
    const p = at(s)
    const [lat, up] = face(s, 11)
    const run = (hash(seed) - 0.5) * 1.6
    const path = [
      [0.2, 0.3, 0],
      [0.95, -0.35, 0.3],
      [1.15, -1.3, 0.7],
      [0.6, -2.1, 1],
    ].map(([l, u, a]): [number, number, number] => {
      const o = lay(p, [lat + l * size, up + u * size])
      return [
        o[0] + Math.sin(p.yaw) * run * a,
        o[1],
        o[2] - Math.cos(p.yaw) * run * a,
      ]
    })
    stage.plot.at(s).forEach((b, level) => {
      b.glow = 0.5
      pipe(
        b,
        hash(seed * 5) > 0.3 ? '#ffffff' : '#c9f7f2',
        level ? [path[0], path[2], path[3]] : path,
        (u) => (0.5 - u * 0.42) * size,
        level ? 3 : 5,
      )
      b.glow = 0
    })
  }
  for (let s = W0 + 26, i = 0; s < W1; s += 1.25, i++)
    claw(s, grown(s) * (0.7 + hash(i * 3.7) * 0.75), i)
  // Lumps of many sizes, in heaps: never a string of pearls.
  for (let s = W0 + 18, i = 0; s < W1; s += 0.9 + hash(i * 1.7) * 1.4, i++) {
    const g = grown(s)
    const [lat, up] = face(s, 11)
    const r = 0.4 + g * hash(i * 2.9) ** 2 * 1.9
    puff(s, [lat + 0.4, up + r * 0.3], r, i, r < 0.9)
    if (hash(i * 4.3) > 0.45) {
      const [l2, u2] = back(s, hash(i) * 1.6 > 1 ? 1 : 0)
      puff(s, [l2 - hash(i * 6) * 1.4, u2], 0.4 + g * hash(i * 8), i + 60, true)
    }
  }
  // The mouth.
  for (let k = 0; k <= 34; k++) {
    const u = Math.min(11, ((k + (hash(k * 3) - 0.5) * 1.4) / 34) * 11)
    const i = clamp(Math.floor(u), 0, 10)
    const [lat, up] = mix(face(W1, i), face(W1, i + 1), Math.max(0, u - i))
    puff(W1 - 0.2, [lat, up], 0.3 + hash(k * 7) ** 2 * 1.5, 200 + k, k % 3 > 0)
  }
  streaks(stage)
}

/** Threads of foam that run down the back of the wave to the sea. */
function streaks(stage: Stage) {
  for (let i = 0; i < 46; i++) {
    const s = W0 + 12 + hash(i * 2.3) * (W1 - W0 - 14)
    const p = between(stage, s)
    const g = grown(s)
    const k0 = 0.6 + hash(i * 5.1) * 3.4
    const drift = (hash(i * 7.7) - 0.3) * 5
    const path = [0, 1, 2, 3, 4].map((j): [number, number, number] => {
      const k = Math.min(6.99, k0 + j * 0.75)
      const f = Math.floor(k)
      const [lat, up] = mix(back(s, f), back(s, f + 1), k - f)
      const o = lay(p, [lat, up + 0.1])
      const u = j / 4
      return [
        o[0] + Math.sin(p.yaw) * drift * u,
        o[1],
        o[2] - Math.cos(p.yaw) * drift * u,
      ]
    })
    stage.plot.at(s).forEach((b, level) => {
      if (level && i % 3) return
      pipe(
        b,
        i % 4 ? '#e4fbf8' : '#ffffff',
        path,
        (u) => 0.08 + Math.sin(Math.PI * u) * (0.16 + 0.3 * hash(i)) * g,
        3,
      )
    })
  }
}

/** The road between two samples. */
export function between({ track }: Stage, s: number): GpSample {
  const n = track.samples.length
  const i = Math.floor(s / 2) % n
  const a = track.samples[i]
  const b = track.samples[(i + 1) % n]
  const u = s / 2 - Math.floor(s / 2)
  const out = { ...a }
  for (const k of ['x', 'y', 'z', 'nx', 'ny', 'nz', 'leftW', 'rightW'] as const)
    out[k] = a[k] + (b[k] - a[k]) * u
  return out
}

/** Water that races round the hollow, over the road and off the lip. */
export function overlay(sheet: Sheet, stage: Stage) {
  const list = stations(4)
  const rows = list.map((s) => {
    const p = between(stage, s)
    const g = grown(s)
    let run = 0
    let last: P2 | null = null
    return Array.from({ length: 12 }, (_, k) => {
      const q = face(s, k, 0.35)
      if (last) run += Math.hypot(q[0] - last[0], q[1] - last[1])
      last = q
      const [x, y, z] = lay(p, q)
      return sheet.vert(
        x,
        y,
        z,
        run * 1.1 - s * 0.7,
        s * 0.55,
        FLOW.current,
        (0.35 + 0.65 * Math.min(1, k / 3)) * g,
      )
    })
  })
  sheet.grid(rows)
  sheet.cut()
  // Over the road it runs back past the wheels.
  sheet.grid(
    list.map((s) => {
      const p = between(stage, s)
      return [-0.98, -0.5, 0, 0.5, 0.98].map((u) => {
        const lat = u * (u < 0 ? reach(p, -1) : reach(p, 1))
        const [x, y, z] = [
          p.x - p.nx * lat,
          p.y - p.ny * lat + 0.06,
          p.z - p.nz * lat,
        ]
        return sheet.vert(x, y, z, -s, u * 11, FLOW.current, 0.9)
      })
    }),
  )
  sheet.cut()
  // A torn curtain hangs from the lip.
  const curtain = list.filter((s) => s > W0 + 40)
  sheet.grid(
    curtain.map((s) => {
      const p = between(stage, s)
      const [lat, up] = face(s, 11)
      return [0, 1, 2, 3].map((k) => {
        const u = k / 3
        const [x, y, z] = lay(p, [
          lat + 1.2 * Math.sqrt(u),
          up - 0.4 - (up + 1.5) * u * u,
        ])
        return sheet.vert(x, y, z, u * 26, s * 0.34, FLOW.veil, 1 - u * 0.5)
      })
    }),
  )
  sheet.cut()
}
