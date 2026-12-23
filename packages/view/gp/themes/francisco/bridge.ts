import { JAPANTOWN } from '../../../../gp/courses/francisco'
import { LAMP } from '../../kit'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, hang, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { ORANGE } from './palette'
import { shore } from './road'

/** Half the distance between the towers. */
const HALF = 37
/** Turned from square, so that flyers see the front of both towers. */
const TURN = (38 * Math.PI) / 180
export const BRIDGE_HALF = HALF
export const BRIDGE = { deck: 9.6, top: 63, west: 104, east: -88 }
const SHADE = '#c4452a'
const DARK = '#a83a26'

/** The bridge's own frame: x runs along the deck, out to sea. */
export function bridgeSite(stage: Stage) {
  const p = stage.sample(JAPANTOWN.bridge)
  return { x: p.x, z: p.z, yaw: p.yaw - TURN, s: p.s, p }
}

function mast(b: Bag, far: boolean, x: number) {
  const { deck, top } = BRIDGE
  // A concrete pier in the water.
  b.kind = KIND.rock
  b.box('#a9b0ba', x, -5, 0, 9, 15, 22)
  b.box('#c3c9d1', x, 2.9, 0, 8, 1.2, 20)
  b.kind = KIND.plain
  // Legs in steps, slimmer towards the top.
  const steps = [
    [3.4, deck + 14, 4.8, 4.2],
    [deck + 14, deck + 28, 4.2, 3.7],
    [deck + 28, deck + 41, 3.7, 3.2],
    [deck + 41, top, 3.2, 2.7],
  ]
  for (const z of [-7, 7]) {
    for (const [y0, y1, w, d] of steps) {
      b.box(ORANGE, x, (y0 + y1) / 2, z, w, y1 - y0, d)
      if (far) continue
      // Flutes down each face catch the light.
      for (const s of [-1, 1]) {
        b.box(
          SHADE,
          x + (s * w) / 2,
          (y0 + y1) / 2,
          z,
          0.24,
          y1 - y0 - 1,
          d * 0.42,
        )
        b.box(
          SHADE,
          x,
          (y0 + y1) / 2,
          z + (s * d) / 2,
          w * 0.42,
          y1 - y0 - 1,
          0.24,
        )
      }
      b.box(DARK, x, y1 - 0.2, z, w + 0.3, 0.5, d + 0.3)
    }
    b.box(ORANGE, x, top + 0.7, z, 3.4, 1.4, 3.4)
    b.glow = 0.8
    b.box('#ff5a4a', x, top + 1.9, z, 0.8, 1, 0.8)
    b.glow = 0
  }
  // Struts between the legs, each lower than the last.
  for (const [y, h] of [
    [deck + 14, 5],
    [deck + 28, 4.2],
    [deck + 41, 3.4],
    [top - 2, 3],
    [deck - 2.6, 3.2],
  ]) {
    b.box(ORANGE, x, y, 0, 3, h, 11)
    if (far) continue
    for (const z of [-3.6, -1.2, 1.2, 3.6])
      for (const s of [-1, 1])
        b.box(SHADE, x + s * 1.5, y, z, 0.24, h - 0.8, 1.1)
    // Corners cut on the slant.
    for (const s of [-1, 1])
      b.box(ORANGE, x, y - h / 2 - 0.5, s * 4.6, 2.6, 1.5, 1.5, {
        x: Math.PI / 4,
      })
  }
}

export function bridge(stage: Stage) {
  const at = bridgeSite(stage)
  const { deck, top, west, east } = BRIDGE
  const site = { ...at, y: 0 }
  stage.stand(site, (b, far) => {
    mast(b, far, -HALF)
    mast(b, far, HALF)
    const step = far ? 32 : 8
    for (let x = east; x < west; x += step) {
      const w = Math.min(step, west - x)
      const m = x + w / 2
      b.box('#6d7383', m, deck, 0, w, 0.5, 11.4)
      for (const z of [-6, 6]) {
        b.box(ORANGE, m, deck + 0.1, z, w, 1, 0.7)
        b.box(SHADE, m, deck - 2.7, z, w, 0.5, 0.5)
        if (far) continue
        // The truss below the road.
        b.box(SHADE, m - w / 4, deck - 1.3, z, 4.9, 0.32, 0.36, { z: 0.62 })
        b.box(SHADE, m + w / 4, deck - 1.3, z, 4.9, 0.32, 0.36, { z: -0.62 })
        b.box(ORANGE, x, deck + 1.1, z, 0.2, 1.4, 0.2)
        b.box(ORANGE, m, deck + 1.5, z, w, 0.16, 0.16)
      }
      if (!far) {
        b.box('#ffe9b0', m, deck + 0.28, 0, 3.4, 0.06, 0.3)
        b.box(SHADE, x, deck - 2.7, 0, 0.5, 0.4, 12)
      }
    }
    // The two great cables and their ropes.
    for (const z of [-7, 7]) {
      const main = hang([-HALF, top, z], [HALF, top, z], top - 17, far ? 8 : 16)
      const n = far ? 3 : 6
      const left = hang([east, deck, z], [-HALF, top, z], 5, n)
      const right = hang([HALF, top, z], [west, deck, z], 5, n)
      const path = [...left, ...main.slice(1), ...right.slice(1)]
      pipe(b, ORANGE, path, far ? 0.55 : 0.5, far ? 3 : 6)
      const cable = (x: number) => {
        const k = path.findIndex((p) => p[0] >= x)
        const [p, q] = [path[Math.max(0, k - 1)], path[Math.max(1, k)]]
        return p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0] || 1)
      }
      for (let x = east + 8; x < west - 6; x += far ? 12 : 4) {
        if (Math.abs(Math.abs(x) - HALF) < 3) continue
        const y = cable(x)
        if (y - deck < 1.5) continue
        b.box('#d9694a', x, (y + deck) / 2, z, 0.16, y - deck, 0.16)
      }
    }
    // Lamps along the deck.
    for (let x = east + 6; x < west; x += far ? 32 : 16)
      for (const z of [-5.4, 5.4]) {
        if (!far) b.box(DARK, x, deck + 2.4, z, 0.2, 4.4, 0.2)
        b.glow = 0.7
        b.box(LAMP, x, deck + 4.7, z * 0.94, 0.6, 0.5, 0.6)
        b.glow = 0
      }
  })
}

/** Heaps of fog on the bay. The flight keeps a clear way through them. */
export function fogBanks(stage: Stage) {
  const { track } = stage
  const [x0, x1, z0, z1] = [-330, -100, -300, 60]
  let seed = 3
  for (let x = x0; x < x1; x += 21)
    for (let z = z0; z < z1; z += 21) {
      seed += 1.7
      const px = x + (hash(seed) - 0.5) * 16
      const pz = z + (hash(seed * 1.9) - 0.5) * 16
      const wet = shore(px, pz)
      if (wet < 14) continue
      const near = stage.land.nearest(px, pz)
      const s = near.p.s
      // Metres from the middle of the flight, seen from above.
      let off = 99
      for (let k = JAPANTOWN.lip; k < 1140; k += 4) {
        const p = track.samples[k / 2]
        off = Math.min(off, Math.hypot(p.x - px, p.z - pz))
      }
      if (off < 26) continue
      heap(stage, px, pz, 8 + hash(seed * 3.1) * 7, seed, Math.min(s, 1100))
    }
}

/** Fog in round puffs, bright all through, so that it never looks like ice. */
function heap(
  stage: Stage,
  x: number,
  z: number,
  big: number,
  seed: number,
  s: number,
) {
  stage.plot.at(s).forEach((b, level) => {
    b.kind = KIND.snow
    b.glow = 0.2
    const n = level ? 2 : 6
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + seed
      const out = i ? big * (0.45 + hash(seed + i) * 0.5) : 0
      const r = big * (i ? 0.42 + hash(seed + i * 3) * 0.22 : 0.72)
      ball(
        b,
        (j) => (j < 3 ? '#dfe9f1' : j < 4 ? '#eef4f8' : '#ffffff'),
        x + Math.cos(a) * out,
        r * 0.14,
        z + Math.sin(a) * out,
        r,
        r * 0.62,
        level ? 6 : 11,
        level ? 4 : 6,
      )
    }
    b.glow = 0
    b.kind = KIND.plain
  })
}
