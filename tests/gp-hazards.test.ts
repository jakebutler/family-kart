import { describe, expect, it } from 'vitest'
import { fallsCourse } from '../packages/gp/courses/falls'
import {
  HAZARD_GRACE_TICKS,
  hazardCueTicks,
  hazardEffect,
  hazardHit,
  hazardPose,
  hazardPoseLap,
} from '../packages/gp/hazards'
import { at, compileTrack, corridor, project } from '../packages/gp/track'
import type { GpHazardPose } from '../packages/gp/types'

const track = compileTrack(fallsCourse)

function snap(poses: readonly GpHazardPose[]) {
  return poses.map((p) => ({
    id: p.id,
    kind: p.kind,
    x: p.x,
    y: p.y,
    z: p.z,
    yaw: p.yaw,
    active: p.active,
    cue: p.cue,
    phase: p.phase,
    radius: p.radius,
    halfLength: p.halfLength,
  }))
}

function poseAt(poses: readonly GpHazardPose[], kind: GpHazardPose['kind']) {
  return poses.find((p) => p.kind === kind)
}

describe('GP hazards', () => {
  it('is deterministic for the same tick', () => {
    for (const tick of [0, 60, 2400]) {
      const a = snap(hazardPose(track, tick, true))
      const b = snap(hazardPose(track, tick, true))
      expect(b).toEqual(a)
    }
    for (const tick of [0, 60, 2400]) {
      expect(snap(hazardPoseLap(track, tick, true, 1))).toEqual(
        snap(hazardPose(track, tick, true)),
      )
    }
  })

  it('matches itself at ticks 0, 60 and 2400', () => {
    for (const tick of [0, 60, 2400]) {
      expect(snap(hazardPose(track, tick, true))).toEqual(
        snap(hazardPose(track, tick, true)),
      )
    }
  })

  it('keeps every hazard inactive when hazards are off', () => {
    for (const tick of [0, 60, 480, 2400, 3600]) {
      const poses = hazardPoseLap(track, tick, false, 3)
      expect(poses.length).toBe(track.hazards.length)
      for (const pose of poses) {
        expect(pose.active).toBe(false)
        expect(pose.cue).toBe(false)
      }
    }
  })

  it('telegraphs for at least the plan cue before becoming active', () => {
    const n = track.hazards.length
    const need = track.hazards.map((def) => hazardCueTicks(def))
    for (const lap of [1, 2, 3]) {
      const prevActive = new Array<boolean>(n).fill(false)
      const cueRun = new Array<number>(n).fill(0)
      for (let tick = 0; tick <= 4800; tick++) {
        const poses = hazardPoseLap(track, tick, true, lap)
        for (let i = 0; i < n; i++) {
          if (need[i] <= 0) continue
          const pose = poses[i]
          if (pose.cue) cueRun[i]++
          else if (!pose.active) cueRun[i] = 0
          if (pose.active && !prevActive[i])
            expect(cueRun[i]).toBeGreaterThanOrEqual(need[i])
          prevActive[i] = pose.active
        }
      }
    }
  })

  it('parks rest poses inside the corridor or just outside it', () => {
    const poses = snap(hazardPose(track, 0, true))
    for (const pose of poses) {
      const def = track.hazards.find((h) => h.id === pose.id)!
      if (pose.kind === 'drone' || pose.kind === 'eagle') continue
      const hit = project(track, pose.x, pose.y, pose.z, -1, 0)
      const c = corridor(track, def.s)
      const margin =
        pose.kind === 'train' ? pose.halfLength + 6 : pose.radius + 3.2
      expect(hit.lateral).toBeGreaterThanOrEqual(c.left - margin)
      expect(hit.lateral).toBeLessThanOrEqual(c.right + margin)
    }
  })

  it('blocks the full road width while the train is active', () => {
    const def = track.hazards.find((h) => h.kind === 'train')!
    let active: GpHazardPose | undefined
    for (let tick = 480; tick < 2400; tick++) {
      const pose = hazardPose(track, tick, true).find((p) => p.id === def.id)!
      if (pose.active) {
        active = { ...pose }
        break
      }
    }
    expect(active).toBeTruthy()
    const sample = at(track, def.s, 0)
    const c = corridor(track, def.s)
    for (let lat = -sample.leftW; lat <= sample.rightW + 1e-6; lat += 1) {
      const p = at(track, def.s, lat)
      expect(hazardHit(active!, p.x, p.z, 0.2)).toBe(true)
    }
    expect(c.right + -c.left).toBeGreaterThan(20)
    expect(active!.halfLength).toBeGreaterThan(sample.leftW)
  })

  it('moves the train across the closed crossing without a jump at the warning', () => {
    const def = track.hazards.find((h) => h.kind === 'train')!
    const road = at(track, def.s, 0)
    for (const lap of [1, 2, 3]) {
      let previous = -Infinity
      for (let tick = def.periodTicks - 360; tick < def.periodTicks; tick++) {
        const pose = poseAt(hazardPoseLap(track, tick, true, lap), 'train')!
        const lat =
          (pose.x - road.x) * Math.cos(road.yaw) +
          (pose.z - road.z) * Math.sin(road.yaw) +
          pose.trainOffset!
        if (pose.active) {
          expect(pose.gateClosure).toBe(1)
          expect(lat - previous).toBeGreaterThan(0)
          expect(lat - previous).toBeLessThan(0.4)
          if (tick === def.periodTicks - 1)
            expect(lat - pose.halfLength).toBeGreaterThan(road.rightW)
        } else {
          expect(lat + pose.halfLength).toBeLessThan(-road.leftW)
        }
        previous = lat
      }
    }
  })

  it('repeats on each hazard period', () => {
    for (const def of track.hazards) {
      const period = Math.max(1, def.periodTicks)
      const t = 960
      const a = snap(hazardPose(track, t, true)).find((p) => p.id === def.id)!
      const b = snap(hazardPose(track, t + period, true)).find(
        (p) => p.id === def.id,
      )!
      expect(b.active).toBe(a.active)
      expect(b.cue).toBe(a.cue)
      expect(b.phase).toBeCloseTo(a.phase, 10)
      expect(b.x).toBeCloseTo(a.x, 10)
      expect(b.y).toBeCloseTo(a.y, 10)
      expect(b.z).toBeCloseTo(a.z, 10)
      expect(b.yaw).toBeCloseTo(a.yaw, 10)
    }
  })

  it('reuses the same pose array across 10k calls', () => {
    const first = hazardPose(track, 0, true)
    for (let i = 0; i < 10000; i++) hazardPose(track, i, true)
    const again = hazardPose(track, 0, true)
    expect(again).toBe(first)
    expect(again.length).toBe(track.hazards.length)
  })

  it('makes the lap 3 train longer and keeps Bigfoot off the road on lap 1', () => {
    const train1 = snap(hazardPoseLap(track, 0, true, 1)).find(
      (p) => p.kind === 'train',
    )!
    const train3 = snap(hazardPoseLap(track, 0, true, 3)).find(
      (p) => p.kind === 'train',
    )!
    expect(train3.halfLength).toBeGreaterThan(train1.halfLength)

    let bigfootOnRoad = false
    for (let tick = 0; tick < 1920; tick++) {
      const pose = hazardPoseLap(track, tick, true, 1).find(
        (p) => p.kind === 'bigfoot',
      )!
      if (pose.active) bigfootOnRoad = true
    }
    expect(bigfootOnRoad).toBe(false)

    let lap3Active = false
    for (let tick = 480; tick < 1920; tick++) {
      const pose = hazardPoseLap(track, tick, true, 3).find(
        (p) => p.kind === 'bigfoot',
      )!
      if (pose.active) lap3Active = true
    }
    expect(lap3Active).toBe(true)
  })

  it('covers every authored hazard kind', () => {
    const kinds = new Set(track.hazards.map((h) => h.kind))
    const poses = hazardPose(track, 60, true)
    expect(poses.map((p) => p.kind).sort()).toEqual(
      track.hazards.map((h) => h.kind).sort(),
    )
    for (const kind of kinds) expect(poseAt(poses, kind)).toBeTruthy()
  })

  it('keeps every hazard inactive for the first 8 s after GO', () => {
    expect(HAZARD_GRACE_TICKS).toBe(480)
    for (let tick = 0; tick < HAZARD_GRACE_TICKS; tick++) {
      const poses = hazardPoseLap(track, tick, true, 3)
      for (const pose of poses) expect(pose.active).toBe(false)
    }
  })

  it('uses a 2400-tick train period and a 0.35 s salmon stumble', () => {
    const train = track.hazards.find((h) => h.kind === 'train')!
    expect(train.periodTicks).toBe(2400)
    expect(hazardEffect('salmon').stumble).toBe(0.35)
    expect(hazardEffect('train').spin).toBe(true)
    expect(hazardEffect('curtain', 268).slow).toBe(0)
    expect(hazardEffect('curtain', 792).slow).toBe(0.1)
  })

  it('scales Picnic tells and keeps Picnic train length and eagles off', () => {
    const train = track.hazards.find((h) => h.kind === 'train')!
    expect(hazardCueTicks(train)).toBe(240)
    expect(hazardCueTicks(train, 'picnic')).toBe(360)

    let rallyCue = 0
    let picnicCue = 0
    for (let tick = 0; tick < 2400; tick++) {
      if (
        hazardPoseLap(track, tick, true, 1).find((p) => p.id === train.id)!.cue
      )
        rallyCue++
      if (
        hazardPoseLap(track, tick, true, 1, 'picnic').find(
          (p) => p.id === train.id,
        )!.cue
      )
        picnicCue++
    }
    expect(rallyCue).toBe(240)
    expect(picnicCue).toBe(360)

    const picnicTrain = snap(hazardPoseLap(track, 0, true, 3, 'picnic')).find(
      (p) => p.kind === 'train',
    )!
    const lap1Train = snap(hazardPoseLap(track, 0, true, 1)).find(
      (p) => p.kind === 'train',
    )!
    expect(picnicTrain.halfLength).toBe(lap1Train.halfLength)

    let eaglePicnic = false
    let eagleRally = false
    for (let tick = 480; tick < 2400; tick++) {
      if (
        hazardPoseLap(track, tick, true, 1, 'picnic').find(
          (p) => p.kind === 'eagle',
        )!.active
      )
        eaglePicnic = true
      if (
        hazardPoseLap(track, tick, true, 1).find((p) => p.kind === 'eagle')!
          .active
      )
        eagleRally = true
    }
    expect(eaglePicnic).toBe(false)
    expect(eagleRally).toBe(true)
  })

  it('gates mist curtains by lap and Picnic class', () => {
    let lap1 = false
    let lap2 = false
    let picnicLap2 = false
    let picnicLap3 = false
    for (let tick = 480; tick < 2000; tick++) {
      if (hazardPoseLap(track, tick, true, 1).find((p) => p.id === 4)!.active)
        lap1 = true
      if (hazardPoseLap(track, tick, true, 2).find((p) => p.id === 4)!.active)
        lap2 = true
      if (
        hazardPoseLap(track, tick, true, 2, 'picnic').find((p) => p.id === 4)!
          .active
      )
        picnicLap2 = true
      if (
        hazardPoseLap(track, tick, true, 3, 'picnic').find((p) => p.id === 4)!
          .active
      )
        picnicLap3 = true
    }
    expect(lap1).toBe(false)
    expect(lap2).toBe(true)
    expect(picnicLap2).toBe(false)
    expect(picnicLap3).toBe(true)
  })

  it('does not report a hit while a pose is inactive', () => {
    const pose = hazardPose(track, 0, true).find((p) => p.kind === 'train')!
    expect(pose.active).toBe(false)
    expect(hazardHit(pose, pose.x, pose.z, 0.4)).toBe(false)
  })
})
