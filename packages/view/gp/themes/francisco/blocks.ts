import type { GpBlock } from '../../../../gp/types'
import { LAMP } from '../../kit'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, lathe, plate } from '../../shapes'
import { sampleAt } from '../../course'
import type { Stage } from '../../stage'
import { lantern, type Rib, strip } from './draw'
import { hydrangea } from './flora'
import { CREAM, DEEP, GOLD, INK, LANTERN, PAPER, RED } from './palette'

/** A brick wall round a bed of hydrangeas. */
function bed(stage: Stage, b: GpBlock) {
  // Three beds in a row make one: only the last is as wide as it looks.
  for (let s = b.s0; s < b.s1; s += 2) {
    const p = sampleAt(stage.track, s)
    const q = sampleAt(stage.track, Math.min(b.s1, s + 2))
    const rib: Rib[] = [
      [b.lat0, -0.1, '#c98a74', KIND.brick],
      [b.lat0, 0.62, CREAM],
      [b.lat0 + 0.32, 0.66, '#4f8a4a', KIND.leaf],
      [b.lat1 - 0.32, 0.66, CREAM],
      [b.lat1, 0.62, '#c98a74', KIND.brick],
      [b.lat1, -0.1, CREAM],
    ]
    for (const bag of stage.plot.at(s)) strip(bag, p, q, rib)
  }
  // Both ends of the wall.
  for (const [s, front] of [
    [b.s0, true],
    [b.s1, false],
  ] as const) {
    const at = stage.onRoad(s, (b.lat0 + b.lat1) / 2)
    stage.stand(at, (bag) => {
      bag.kind = KIND.brick
      bag.box('#c98a74', 0, 0.25, front ? 0 : 0, b.lat1 - b.lat0, 0.78, 0.24)
      bag.kind = KIND.plain
    })
  }
  const wide = b.lat1 - b.lat0
  const rows = Math.max(1, Math.round(wide / 2.1))
  for (let s = b.s0 + 1.2; s < b.s1 - 0.6; s += 2.1)
    for (let k = 0; k < rows; k++) {
      const lat = b.lat0 + ((k + 0.5) * wide) / rows
      const seed = s * 1.7 + k * 5.1
      if (overlapped(stage, b, s, lat)) continue
      const at = stage.onRoad(s, lat)
      stage.stand({ ...at, y: at.y + 0.5 }, (bag, far) => {
        if (far && k % 2) return
        hydrangea(bag, far, 1.02 + hash(seed) * 0.35, seed, true)
      })
    }
}

/** Has an earlier, narrower bed planted this spot already? */
function overlapped(stage: Stage, me: GpBlock, s: number, lat: number) {
  for (const o of stage.track.blocks) {
    if (o === me) return false
    if (
      o.look === 'bed' &&
      s > o.s0 &&
      s < o.s1 &&
      lat > o.lat0 &&
      lat < o.lat1
    )
      return true
  }
  return false
}

/** A low white wall with stone caps between the lane and the stairs. */
function stairwall(stage: Stage, b: GpBlock) {
  for (let s = b.s0; s < b.s1; s += 2) {
    const p = sampleAt(stage.track, s)
    const q = sampleAt(stage.track, s + 2)
    const rib: Rib[] = [
      [b.lat0, -0.1, CREAM, KIND.stucco],
      [b.lat0, 1, '#a9b0ba'],
      [b.lat0 - 0.06, 1.16, '#c3c9d1'],
      [b.lat1 + 0.06, 1.16, '#a9b0ba'],
      [b.lat1, 1, CREAM, KIND.stucco],
      [b.lat1, -0.1, CREAM],
    ]
    for (const bag of stage.plot.at(s)) strip(bag, p, q, rib)
  }
  for (const s of [b.s0, b.s1])
    stage.stand(stage.onRoad(s, (b.lat0 + b.lat1) / 2), (bag, far) => {
      bag.box(CREAM, 0, 0.7, 0, 1.5, 1.8, 0.9)
      bag.box('#a9b0ba', 0, 1.66, 0, 1.8, 0.2, 1.2)
      bag.glow = 0.5
      ball(bag, '#ffb84a', 0, 2.15, 0, 0.42, 0.42, far ? 5 : 8, 5)
      bag.glow = 0
      stage.lamp(stage.onRoad(s, 2.4), '#ffb84a', 9, 0.8, 2.2)
    })
  // Real steps on the right: treads that stand out of the slope.
  for (let s = b.s0 + 2; s < b.s1 - 2; s += 2) {
    const p = sampleAt(stage.track, s)
    const q = sampleAt(stage.track, s + 2)
    const rise = (p.y - q.y) / 2
    if (rise < 0.03) continue
    const [near] = stage.plot.at(s)
    strip(
      near,
      p,
      q,
      [
        [3.05, 0, CREAM],
        [7.7, 0, CREAM],
      ].map(
        ([l, h]) =>
          [
            l as number,
            (h as number) + 0.02,
            (s / 2) % 2 ? '#e9dfcc' : '#d3c7b2',
            KIND.rock,
          ] as Rib,
      ),
      [
        [3.05, rise * 2 - 0.02, CREAM],
        [7.7, rise * 2 - 0.02, CREAM],
      ] as unknown as Rib[],
    )
    // The riser at the end of the tread.
    const at = stage.onRoad(s + 2, 5.38)
    stage.close(at, (bag) =>
      bag.box('#a4988a', 0, rise - 0.02, 0.03, 4.65, rise * 2, 0.06),
    )
  }
}

/** The kerb down the middle of the bridge, with a post at either end. */
function median(stage: Stage, b: GpBlock) {
  const mid = (b.lat0 + b.lat1) / 2
  for (let s = b.s0; s < b.s1; s += 2) {
    const p = sampleAt(stage.track, s)
    const q = sampleAt(stage.track, s + 2)
    const rib: Rib[] = [
      [b.lat0, -0.1, '#d8d2c4', KIND.concrete],
      [b.lat0 + 0.08, 0.62, '#efe9da', KIND.concrete],
      [b.lat1 - 0.08, 0.62, '#efe9da', KIND.concrete],
      [b.lat1, -0.1, '#d8d2c4', KIND.concrete],
    ]
    for (const bag of stage.plot.at(s)) strip(bag, p, q, rib)
  }
  for (let s = b.s0 + 0.4; s <= b.s1; s += 5.9) {
    const at = stage.onRoad(s, mid)
    stage.stand(at, (bag, far) => {
      bag.kind = KIND.rubber
      bag.tube('#ff7a2e', 0, 0.5, 0, 0.2, 0, 1.7, 0, 0.15, far ? 5 : 12)
      bag.kind = KIND.gloss
      bag.glow = 0.7
      for (const y of [0.95, 1.35])
        bag.tube('#ffffff', 0, y, 0, 0.2, 0, y + 0.16, 0, 0.19, far ? 5 : 12)
      bag.glow = 0
      bag.kind = KIND.plain
    })
  }
}

const DRAW: Record<string, (stage: Stage, b: GpBlock) => void> = {
  bed,
  stairwall,
  median,
}

export function block(stage: Stage, b: GpBlock): boolean {
  const draw = DRAW[b.look ?? '']
  draw?.(stage, b)
  return !!draw
}
export type { Bag }
