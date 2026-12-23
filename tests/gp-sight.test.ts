import { describe, expect, it } from 'vitest'
import { fallsCourse } from '../packages/gp/courses/falls'
import { compileTrack } from '../packages/gp/track'
import '../packages/view/gp/all'
import { plotCourse } from '../packages/view/gp/plot'
import { reach } from '../packages/view/gp/land'
import { capsOf } from '../packages/view/gp/quality'
import {
  readSight,
  SIGHT_STEP,
  sightBin,
  sightBins,
  writeSight,
} from '../packages/view/gp/sight'
import { readShown, writeShown } from '../packages/view/gp/shown'
import { SIGHTS } from '../packages/view/gp/sights'
import { Signs } from '../packages/view/gp/signs'
import { buildWater } from '../packages/view/gp/water'
import { Scenery } from '../packages/view/gp/world'

const track = compileTrack(fallsCourse)

describe('what can be seen from the road', () => {
  it('survives being written down', () => {
    const part = (end: number, x = 0) => ({
      end,
      ball: { center: { x, y: 0, z: 0 } },
    })
    const parts = [part(30), part(60), part(99)]
    const seen = [
      Array.from({ length: 240 }, (_, b) => b > 3 && b < 200),
      Array.from({ length: 240 }, () => false),
      Array.from({ length: 240 }, (_, b) => b % 7 === 0 || b === 239),
    ]
    const lists = readSight(writeSight(seen, parts), parts)!
    for (let b = 0; b < 240; b++)
      expect([...(lists[b] ?? [])]).toEqual(
        [0, 1, 2].filter((part) => seen[part][b]),
      )
    const sight = writeSight(seen, parts)
    expect(readSight(sight, [part(30)])).toBeNull()
    expect(readSight(sight, [part(30), part(60), part(99, 1)])).toBeNull()
    expect(readSight({ ...sight, step: 99 }, parts)).toBeNull()
  })

  it('has a list made for the course as it is now', async () => {
    const { stage, theme, plot } = plotCourse(
      track,
      capsOf(false, 'high'),
      new Signs(),
    )
    const sight = await SIGHTS.falls()
    // If this fails, run: node tools/gp-sight.mjs course
    expect(new Scenery(plot, 70, false, sight).sighted).toBe(true)
    expect(buildWater(stage, theme, sight?.water).pieces.sighted).toBe(true)
  })

  it('knows where the lens is, near the road, above it and off it', () => {
    const p = track.samples[42]
    const at = (lateral: number, y: number) =>
      sightBin(
        track,
        42,
        p.x - p.nx * lateral,
        p.y - p.ny * lateral + y,
        p.z - p.nz * lateral,
      )
    const along = Math.floor(42 / SIGHT_STEP)
    expect(at(0, 2.5)).toBe(along)
    expect(at(0, 7)).toBe(along + sightBins(track) / 2)
    expect(at(0, 30)).toBe(-1)
    expect(at(reach(p, 1) + 2, 2.5)).toBe(-1)
  })
})

describe('what can be seen of a kart', () => {
  it('survives being written down', () => {
    const points = Float32Array.from({ length: 90 }, (_, i) => Math.sin(i))
    const flags = Uint8Array.from({ length: 100 }, (_, i) => +(i % 5 < 3))
    const shown = writeShown(flags, points)
    expect(readShown(shown, points, 100)).toEqual(flags)
    points[40] += 0.01
    expect(readShown(shown, points, 100)).toBeNull()
    expect(readShown(shown, points, 300)).toBeNull()
    expect(readShown(undefined, points, 100)).toBeNull()
  })
})
