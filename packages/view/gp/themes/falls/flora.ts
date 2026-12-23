import { spanOf } from '../../../../gp/track'
import type { GpSample } from '../../../../gp/types'
import { reach } from '../../land'
import { hash, KIND } from '../../mesh'
import { cedar, fern, fir, flower, maple, weed } from '../../plants'
import { Grove, type Stage } from '../../stage'
import { CLEARINGS } from './props'

export function plant(stage: Stage) {
  const { track, land, plot, caps } = stage
  const n = track.samples.length
  const grove = new Grove(stage, CLEARINGS)
  const timber = spanOf(track, 'timber')
  const climb = spanOf(track, 'climb')
  const gorge = spanOf(track, 'gorge')
  const trestle = spanOf(track, 'trestle')

  const tree = (x: number, z: number, seed: number, close: boolean) => {
    const y = land.height(x, z)
    if (y < -5) return
    const hit = land.nearest(x, z)
    const s = hit.p.s
    const wood = s >= timber.s0 && s < trestle.s1
    const autumn = hash(seed * 1.9) < (wood ? 0.12 : 0.2)
    const tall = (autumn ? 6.5 : 9) + hash(seed * 3.3) * (autumn ? 3 : 7)
    const wide = tall * (0.25 + hash(seed * 5.1) * 0.07)
    const tone = Math.floor(hash(seed * 7.7) * 3)
    land.cast(x, z, wide * 1.15, tall * 0.42, 0.42)
    grove.take(x, z)
    plot.at(s).forEach((b, level) => {
      const far = level === 1
      // Every other distant tree is enough to fill a hillside.
      if (far && !close && hash(seed * 9.1) < 0.35) return
      b.phase = hash(seed * 2.1)
      b.place(x, y, z, hash(seed) * 6, 1)
      if (autumn) maple(b, tall, tone, far, seed)
      else fir(b, tall, wide, tone, far)
      b.home()
      b.kind = KIND.plain
    })
  }

  // A line of trees close behind the fences.
  const drop = (p: GpSample, side: number) => land.bank(p, side) - p.y
  let seed = grove.line({
    density(p) {
      if (p.s >= 650 && p.s < gorge.s0) return 0
      const dense =
        (p.s >= timber.s0 && p.s < timber.s1) ||
        (p.s >= climb.s0 && p.s < climb.s1)
      return dense ? 0.86 : 0.5
    },
    out(p, side, seed) {
      const d = drop(p, side)
      return d > 1.4
        ? 5 + hash(seed * 3) * 5
        : 6 + hash(seed * 3) * 9 + (d < -3 ? 8 : 0)
    },
    tree: (x, z, seed) => tree(x, z, seed, true),
  })
  // Meadows inside the loop, thick woods outside it.
  seed = grove.wood({
    count: Math.round(caps.woods * caps.trees),
    meadow: 0.62,
    seed,
    tree: (x, z, seed) => tree(x, z, seed, false),
  })

  // The great cedars that split the road, and a few more in the timber.
  for (const b of track.blocks) {
    if (b.look !== 'cedar') continue
    for (let k = 0; k < 4; k++) {
      const s = b.s0 + 9 + (k * (b.s1 - b.s0 - 18)) / 3
      const p = track.samples[Math.round(s / 2)]
      const lat = (b.lat0 + b.lat1) / 2
      const x = p.x - p.nx * lat
      const z = p.z - p.nz * lat
      land.cast(x, z, 4.2, 5, 0.3)
      plot.at(s).forEach((bag, level) => {
        bag.phase = k / 4
        bag.place(x, p.y + 0.6, z, k)
        cedar(bag, 30 + (k % 2) * 7, 1.15 + (k % 2) * 0.22, level === 1, k)
        bag.home()
        bag.kind = KIND.plain
      })
    }
  }
  for (const [s, lat] of [
    [182, -17],
    [222, 17],
    [236, -18],
    [308, 17],
    [326, 18],
    [348, -17],
    [536, -17],
  ]) {
    const p = track.samples[s / 2]
    const x = p.x - p.nx * lat
    const z = p.z - p.nz * lat
    if (land.nearest(x, z).d < 3) continue
    land.cast(x, z, 5, 8, 0.4)
    plot.at(s).forEach((bag, level) => {
      bag.place(x, land.height(x, z), z, s)
      cedar(bag, 27 + hash(s) * 9, 1.2, level === 1, s)
      bag.home()
      bag.kind = KIND.plain
    })
  }

  // Undergrowth is only worth drawing up close.
  for (let i = 0; i < n; i += 2)
    for (const side of [-1, 1]) {
      const p = track.samples[i]
      seed += 1.93
      if (hash(seed) > 0.62 * caps.plants) continue
      const [near] = plot.at(p.s)
      if (p.level < 0) {
        if (p.s < 712 || p.s > 948) continue
        const lat = side * (reach(p, side) - 0.6 - hash(seed * 3) * 4)
        near.phase = hash(seed * 5)
        near.place(p.x - p.nx * lat, p.y - p.ny * lat, p.z - p.nz * lat, 0)
        if (hash(seed * 7) < 0.7) weed(near, 1.6 + hash(seed * 9) * 2.6, seed)
        else {
          near.wet = 1
          near.kind = KIND.rock
          near.lump('#8f8a72', 0, 0.2, 0, 1.1, 0.7, 0.9, seed, 0, '#7f9a68')
          near.wet = 0
        }
        near.home()
        near.kind = KIND.plain
        continue
      }
      if (p.s >= 640 && p.s < 700) continue
      if (p.s >= trestle.s0 && p.s < trestle.s1) continue
      const drop = land.bank(p, side) - p.y
      if (drop > 1.4) {
        // Ferns and moss at the foot of a rock face.
        const lat = side * (reach(p, side) - 0.25)
        near.phase = hash(seed * 5)
        near.place(p.x - p.nx * lat, p.y - p.ny * lat, p.z - p.nz * lat)
        fern(near, 0.5 + hash(seed * 3) * 0.4, seed)
        near.home()
        near.kind = KIND.plain
        continue
      }
      const lat = side * (reach(p, side) + 1.4 + hash(seed * 3) * 3.4)
      const x = p.x - p.nx * lat
      const z = p.z - p.nz * lat
      if (land.nearest(x, z).d < 0.9) continue
      near.phase = hash(seed * 5)
      near.place(x, p.y - p.ny * lat - 0.2, z)
      const kind = hash(seed * 7)
      if (drop < -1.4 || kind < 0.4) fern(near, 0.55 + kind * 0.6, seed)
      else if (kind < 0.85) flower(near, seed)
      else {
        near.kind = KIND.rock
        near.lump('#8a7d80', 0, 0.1, 0, 0.9, 0.6, 0.8, seed, 0, '#5aa843')
      }
      near.home()
      near.kind = KIND.plain
    }
}
