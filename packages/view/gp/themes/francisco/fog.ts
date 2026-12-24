import type { Object3D } from 'three'
import { type Bag, hash, KIND, noise2 } from '../../mesh'
import { part } from '../../cast'
import { reach } from '../../land'
import { joint } from '../../rig'
import { ball } from '../../shapes'
import type { Stage } from '../../stage'
import { ISLAND, onBridge, shore } from './coast'

// Karl the fog, whom San Francisco knows by his first name: banks as thick as
// cotton that lie in the bay and climb over the rail of the bridge.

type Puff = { x: number; y: number; z: number; r: number; seed: number }
/** Banks that drift together. */
export const SHOALS = 4

/** One bank: heaps of cotton, the largest in the middle. */
function heap(b: Bag, far: boolean, p: Puff) {
  const n = far ? 4 : 7
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + p.seed
    const out = i ? 0.35 + 0.5 * Math.sqrt(i / n) : 0
    const r = p.r * (i ? 0.72 - 0.4 * (i / n) + hash(p.seed + i) * 0.16 : 0.8)
    ball(
      b,
      i % 3 === 2 ? '#e6ebf6' : '#fbfaf8',
      p.x + Math.cos(a) * out * p.r * 1.35,
      p.y + r * 0.08 - out * p.r * 0.1,
      p.z + Math.sin(a) * out * p.r,
      r,
      r * 0.66,
      far ? 10 : 24,
      far ? 5 : 11,
    )
  }
}

/** Where the banks lie: not on the island, nor in the way of ships. */
export function banks(stage: Stage): Puff[] {
  const out: Puff[] = []
  let k = 0
  const add = (s: number, lat: number, y: number, r: number) => {
    k++
    const at = onBridge(stage, s, lat, y)
    if (shore(at.x, at.z) < r * 0.8) return
    if (Math.hypot(at.x - ISLAND.x, at.z - ISLAND.z) < ISLAND.r + r) return
    out.push({ x: at.x, y, z: at.z, r, seed: k * 1.7 })
  }
  for (let s = 852; s < 1130; s += 23)
    for (const side of [-1, 1])
      for (const [i, lat] of [30, 58, 92, 134, 182].entries()) {
        const q = side * (lat + (hash(s + lat) - 0.5) * 18)
        const o = s + (hash(s * 1.3 + lat) - 0.5) * 14
        // Ships want to pass, and there must be water to look down on.
        if (Math.abs(o - 958) < 20 + i * 2) continue
        if (noise2(o / 31 + i, q / 31 + 7) < 0.47) continue
        add(o, q, 3 + i * 1.5, 8 + i * 2.6 + hash(o) * 4)
      }
  return out
}

/** Where the road runs through the fog, some of it looks over the rail. */
export function wisps(stage: Stage): Puff[] {
  const out: Puff[] = []
  for (let s = 1128, i = 0; s < 1262; s += 9, i++) {
    const p = stage.sample(s)
    const side = i % 2 ? 1 : -1
    // The horn wants to be seen.
    if (side > 0 && Math.abs(s - 1170) < 16) continue
    const r = 5.5 + hash(i * 3) * 3
    const lat = side * (reach(p, side) + 2.6 + r)
    const at = { x: p.x - p.nx * lat, z: p.z - p.nz * lat }
    if (Math.hypot(at.x - ISLAND.x, at.z - ISLAND.z) < ISLAND.r) continue
    if (shore(at.x, at.z) < 2) continue
    out.push({ ...at, y: p.y - 1.6 + hash(i) * 1.4, r, seed: i * 2.3 })
  }
  return out
}

export const cotton = (puffs: readonly Puff[]) =>
  function cotton(far: boolean) {
    const root = joint(null, 0, 0, 0)
    for (let i = 0; i < SHOALS; i++)
      joint(root, 0, 0, 0, (b) => {
        b.kind = KIND.plain
        // Soft things need few triangles, and there are heaps of them.
        if (b.fine) b.fine = far ? 0.012 : 0.04
        b.glow = 0.1
        puffs.forEach((p, k) => {
          if (k % SHOALS === i) heap(b, far, p)
        })
        b.glow = 0
      }).name = `shoal${i}`
    return root
  }

/** They breathe, and go nowhere in particular. */
export function drift(root: Object3D, t: number, wide: number) {
  for (let i = 0; i < SHOALS; i++)
    part(root, `shoal${i}`).position.set(
      Math.sin(t * 0.06 + i * 1.9) * wide,
      Math.sin(t * 0.21 + i * 2.6) * 0.7,
      Math.cos(t * 0.05 + i * 1.3) * wide,
    )
}
