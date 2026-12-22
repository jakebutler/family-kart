import { afterEach, describe, expect, it } from 'vitest'
import { gpSample } from '../packages/gp/hash'
import { fallsCourse } from '../packages/gp/courses/falls'
import { gpTrack, setGpTrack } from '../packages/gp/session'
import {
  at,
  compileTrack,
  copyHit,
  corridor,
  project,
  type GpAtPose,
  type GpCorridor,
} from '../packages/gp/track'
import { GP_ZONE, type GpHit, type GpSample } from '../packages/gp/types'

const track = compileTrack(fallsCourse)

afterEach(() => {
  setGpTrack(null)
})

function wrapDelta(a: number, b: number, lap: number) {
  const d = Math.abs(a - b)
  return Math.min(d, lap - d)
}

function blankSample(): GpSample {
  return {
    i: 0,
    s: 0,
    x: 0,
    y: 0,
    z: 0,
    tx: 0,
    ty: 0,
    tz: -1,
    nx: -1,
    ny: 0,
    nz: 0,
    yaw: 0,
    pitch: 0,
    bank: 0,
    leftW: 8,
    rightW: 8,
    leftShoulder: 1,
    rightShoulder: 1,
    surface: 'road',
    wallL: 'rail',
    wallR: 'rail',
    zones: 0,
    level: 0,
    line: 0,
  }
}

function blankHit(): GpHit {
  return {
    i: 0,
    s: 0,
    lateral: 0,
    y: 0,
    dist: 0,
    level: 0,
    sample: blankSample(),
  }
}

function blankAt(): GpAtPose {
  return {
    x: 0,
    y: 0,
    z: 0,
    tx: 0,
    ty: 0,
    tz: -1,
    yaw: 0,
    pitch: 0,
    bank: 0,
    leftW: 8,
    rightW: 8,
    i: 0,
    level: 0,
  }
}

function blankCorridor(): GpCorridor {
  return {
    left: 0,
    right: 0,
    leftShoulder: 0,
    rightShoulder: 0,
    wallL: 'rail',
    wallR: 'rail',
  }
}

describe('GP track', () => {
  it('compiles Falls with consistent sample count and lap length', () => {
    expect(track.key).toBe('falls')
    expect(track.lapLength).toBeCloseTo(1200, 2)
    expect(Math.abs(track.samples.length * 2 - track.lapLength)).toBeLessThan(
      0.05,
    )
    expect(track.samples.length).toBe(600)
    expect(track.hash).toBe('59592715')
    expect(compileTrack(fallsCourse).hash).toBe(track.hash)
  })

  it('closes the seam in position and tangent', () => {
    const a = track.samples[0]
    const b = track.samples[track.samples.length - 1]
    const seam = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
    expect(seam).toBeGreaterThan(1.9)
    expect(seam).toBeLessThan(2.1)
    expect(a.tx * b.tx + a.ty * b.ty + a.tz * b.tz).toBeGreaterThan(0.98)
    expect(a.s).toBe(0)
    expect(Math.abs(a.x)).toBeLessThan(0.05)
    expect(Math.abs(a.z)).toBeLessThan(0.05)
  })

  it('matches windowed projection to a full scan on 200 poses', () => {
    for (let k = 0; k < 200; k++) {
      const s = gpSample(11, k, 1) * track.lapLength
      const lat = (gpSample(11, k, 2) - 0.5) * 12
      const pose = at(track, s, lat)
      const y = pose.y + (gpSample(11, k, 3) - 0.5) * 1.4
      const i = Math.floor(s / 2) % track.samples.length
      const level = track.samples[i].level
      const winHit = copyHit(project(track, pose.x, y, pose.z, i, level))
      const fullHit = copyHit(project(track, pose.x, y, pose.z, -1, level))
      expect(wrapDelta(winHit.s, fullHit.s, track.lapLength)).toBeLessThan(0.05)
      expect(Math.abs(winHit.lateral - fullHit.lateral)).toBeLessThan(0.05)
      expect(winHit.level).toBe(fullHit.level)
    }
  })

  it('round-trips at(s, lateral) through project within 0.05 m', () => {
    for (let i = 0; i < track.samples.length; i += 3) {
      for (const lat of [-3.5, 0, 2.5]) {
        const s = track.samples[i].s
        const pose = at(track, s, lat)
        const hit = project(
          track,
          pose.x,
          pose.y,
          pose.z,
          i,
          track.samples[i].level,
        )
        const back = at(track, hit.s, hit.lateral)
        expect(
          Math.hypot(back.x - pose.x, back.y - pose.y, back.z - pose.z),
        ).toBeLessThan(0.05)
      }
    }
  })

  it('matches the authored corridor widths at named stations', () => {
    const stations: [number, number, number][] = [
      [10, 10, 10],
      [66, 10, 14.6],
      [200, 8.5, 8.5],
      [270, 10.5, 10.5],
      [330, 8.5, 8.5],
      [470, 6.2, 6.2],
      [600, 9, 9],
      [740, 17, 17],
      [860, 13.7, 13.8],
      [980, 8, 13.6],
      [1040, 8, 8],
      [1120, 10, 10],
    ]
    for (const [s, left, right] of stations) {
      const c = corridor(track, s)
      const pose = at(track, s)
      expect(Math.abs(pose.leftW - left)).toBeLessThan(0.5)
      expect(Math.abs(pose.rightW - right)).toBeLessThan(0.5)
      expect(c.right - c.left).toBeGreaterThan(left + right)
    }
  })

  it('keeps same-level roads clear of self-intersection', () => {
    const n = track.samples.length
    for (let i = 0; i < n; i++) {
      const a = track.samples[i]
      for (let j = i + 1; j < n; j++) {
        const arc = Math.min(j - i, n - (j - i)) * 2
        if (arc < 48) continue
        const b = track.samples[j]
        if (a.level !== b.level) continue
        const d = Math.hypot(a.x - b.x, a.z - b.z)
        const clear =
          (a.leftW +
            a.leftShoulder +
            a.rightW +
            a.rightShoulder +
            (b.leftW + b.leftShoulder + b.rightW + b.rightShoulder)) /
            2 +
          4
        expect(d).toBeGreaterThanOrEqual(clear)
      }
    }
  })

  it('keeps centreline radius and grade inside the authoring limits', () => {
    const n = track.samples.length
    for (let i = 0; i < n; i++) {
      const p = track.samples[(i - 1 + n) % n]
      const a = track.samples[i]
      const b = track.samples[(i + 1) % n]
      const ax = a.x - p.x
      const az = a.z - p.z
      const bx = b.x - a.x
      const bz = b.z - a.z
      const ang = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz))
      const radius =
        ang < 1e-6
          ? Infinity
          : (Math.hypot(ax, az) + Math.hypot(bx, bz)) / (2 * ang)
      expect(radius).toBeGreaterThanOrEqual(9)
      if (a.leftW + a.rightW >= 16) expect(radius).toBeGreaterThanOrEqual(12)
      const ds = Math.hypot(b.x - a.x, b.z - a.z) || 1
      const grade = Math.abs(b.y - a.y) / ds
      const skip =
        (a.zones & (GP_ZONE.ramp | GP_ZONE.glide)) !== 0 ||
        (b.zones & (GP_ZONE.ramp | GP_ZONE.glide)) !== 0
      if (!skip) expect(grade).toBeLessThanOrEqual(0.18)
    }
  })

  it('places a respawn within 60 m behind every station', () => {
    for (let s = 0; s < track.lapLength; s += 2) {
      let best = Infinity
      for (const r of track.respawns) {
        const behind = (s - r.s + track.lapLength) % track.lapLength
        if (behind < best) best = behind
      }
      expect(best).toBeLessThanOrEqual(60)
    }
  })

  it('authors checkpoints in driving order', () => {
    const marks = track.checkpoints.map((c) => c.s)
    expect(marks).toContain(0)
    const splits = track.checkpoints.filter((c) => c.kind === 'split')
    expect(splits.map((c) => c.s)).toEqual([300, 620, 930])
    expect(track.checkpoints.some((c) => c.kind === 'lap')).toBe(true)
  })

  it('keeps every feature station inside the lap', () => {
    const inside = (s: number) => s >= 0 && s < track.lapLength
    for (const r of track.ramps) expect(inside(r.s)).toBe(true)
    for (const g of track.glide) expect(inside(g.s)).toBe(true)
    for (const u of track.updrafts) expect(inside(u.s)).toBe(true)
    for (const r of track.rings) expect(inside(r.s)).toBe(true)
    for (const p of track.pads) expect(inside(p.s)).toBe(true)
    for (const w of track.water) {
      expect(inside(w.s0)).toBe(true)
      expect(w.s1).toBeGreaterThan(w.s0)
      expect(w.s1).toBeLessThanOrEqual(track.lapLength)
    }
    for (const f of track.falls) {
      expect(inside(f.s0)).toBe(true)
      expect(f.s1).toBeGreaterThan(f.s0)
    }
    for (const b of track.boxes) expect(inside(b.s)).toBe(true)
    for (const c of track.coins) expect(inside(c.s)).toBe(true)
    for (const c of track.checkpoints) expect(inside(c.s)).toBe(true)
    for (const r of track.respawns) expect(inside(r.s)).toBe(true)
    for (const h of track.hazards) expect(inside(h.s)).toBe(true)
    for (const s of track.introShots) expect(inside(s.s)).toBe(true)
  })

  it('separates overlapping samples by level when height differs', () => {
    const n = track.samples.length
    for (let i = 0; i < n; i++) {
      const a = track.samples[i]
      for (let j = i + 1; j < n; j++) {
        const b = track.samples[j]
        // The cliff is one steep road, not two that cross.
        if (Math.min(j - i, n - (j - i)) < 24) continue
        if (Math.hypot(a.x - b.x, a.z - b.z) < 8 && Math.abs(a.y - b.y) > 3)
          expect(a.level).not.toBe(b.level)
      }
    }
    const lip = at(track, track.glide[0].s)
    const bed = at(track, 860)
    expect(lip.y - track.water[0].yMax).toBeGreaterThan(25)
    expect(bed.y).toBeLessThan(track.water[0].yMax - 6)
    expect(track.samples[430].level).toBe(-1)
  })

  it('projects 10k hinted poses in under 40 ms', () => {
    const poses = []
    for (let i = 0; i < 10000; i++) {
      const s = (i * 0.37) % track.lapLength
      const p = at(track, s, 0.4)
      poses.push({
        x: p.x,
        y: p.y,
        z: p.z,
        i: Math.floor(s / 2),
        level: track.samples[Math.floor(s / 2)].level,
      })
    }
    for (let i = 0; i < 200; i++)
      project(
        track,
        poses[i].x,
        poses[i].y,
        poses[i].z,
        poses[i].i,
        poses[i].level,
      )
    // Parallel test files share the CPU. The fastest of several passes
    // measures the code instead of scheduler noise.
    let best = Infinity
    for (let pass = 0; pass < 5; pass++) {
      const t0 = performance.now()
      for (let i = 0; i < 10000; i++) {
        const p = poses[i]
        project(track, p.x, p.y, p.z, p.i, p.level)
      }
      best = Math.min(best, performance.now() - t0)
    }
    expect(best).toBeLessThan(40)
  })

  it('keeps a caller-owned project out-hit across a later project call', () => {
    const poseA = at(track, 40, 0.5)
    const poseB = at(track, 200, -1.2)
    const held = blankHit()
    const other = blankHit()
    project(track, poseA.x, poseA.y, poseA.z, poseA.i, poseA.level, held)
    const s0 = held.s
    const lat0 = held.lateral
    const i0 = held.i
    project(track, poseB.x, poseB.y, poseB.z, poseB.i, poseB.level, other)
    expect(held.s).toBe(s0)
    expect(held.lateral).toBe(lat0)
    expect(held.i).toBe(i0)
    expect(other.s).not.toBe(s0)
  })

  it('writes at and corridor into caller out-params without replacing them', () => {
    const pose = blankAt()
    const corr = blankCorridor()
    expect(at(track, 80, 1.5, pose)).toBe(pose)
    expect(corridor(track, 80, corr)).toBe(corr)
    const x0 = pose.x
    const left0 = corr.left
    const later = blankAt()
    const laterC = blankCorridor()
    at(track, 400, -2, later)
    corridor(track, 400, laterC)
    expect(pose.x).toBe(x0)
    expect(corr.left).toBe(left0)
    expect(later.x).not.toBe(x0)
    const alloc = at(track, 80, 1.5)
    expect(alloc.x).toBeCloseTo(pose.x, 10)
    expect(alloc).not.toBe(pose)
  })

  it('stores and clears the process-local GP track', () => {
    expect(gpTrack()).toBeNull()
    setGpTrack(track)
    expect(gpTrack()).toBe(track)
    setGpTrack(null)
    expect(gpTrack()).toBeNull()
  })
})
