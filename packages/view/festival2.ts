import * as T from 'three'
import { HZ, LENGTH, pose, type Race } from '../sim'
import { hazardFrame } from '../sim/skill'
import type { RaceRoute } from '../routes'
import { box, batch } from './geometry'
import { hazardModel } from './course'
import { districtOf } from './district'
import { airTraffic } from './airport'
import { dustTrails } from './evergreen'
import { colors } from '../contracts'

type Hazard = RaceRoute['hazards'][number]
const gold = '#ffc625',
  cream = '#fffadf',
  navy = '#162542'
function warning(h: Hazard) {
  const g = new T.Group()
  const side = h.offset < 0 ? -1 : 1
  // Road arrows indicate the direction in which the ball will cross.
  if (h.kind === 'ball' || h.kind === 'traffic') {
    for (let i = 0; i < (h.kind === 'traffic' ? 9 : 7); i++)
      for (const sign of [-1, 1]) {
        box(
          g,
          gold,
          side * (4.5 - i * 1.09),
          0.078,
          sign * 0.36,
          0.22,
          0.038,
          0.97,
        ).rotation.y = side * sign * 0.64
      }
  } else {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      box(
        g,
        gold,
        Math.sin(a) * 1.56,
        0.073,
        Math.cos(a) * 1.56,
        0.54,
        0.037,
        0.144,
      ).rotation.y = a
    }
  }
  batch(g)
  return g
}

function caution(side: number) {
  const g = new T.Group()
  box(g, navy, 0, 0, 0, 1.5, 1.5, 0.16).rotation.z = Math.PI / 4
  box(g, gold, 0, 0, 0.08, 1.32, 1.32, 0.08).rotation.z = Math.PI / 4
  box(g, navy, 0, 0.18, 0.16, 0.23, 0.76, 0.07)
  box(g, navy, 0, -0.4, 0.16, 0.23, 0.22, 0.07)
  batch(g)
  g.rotation.y = -side * 0.34
  return g
}

function movingHazard(parent: T.Group, h: Hazard, index: number) {
  const { base, ob } = hazardModel(h)
  const group = new T.Group(),
    mark = warning(h),
    sign = caution(h.offset < 0 ? -1 : 1)
  const crossing = h.kind === 'ball' || h.kind === 'traffic'
  const p = pose(h.s)
  group.add(base, ob, mark, sign)
  parent.add(group)
  group.rotation.y = -p.yaw
  group.position.set(p.x, 0, p.z)
  const side = h.offset < 0 ? -1 : 1
  sign.position.set(side * 5.96, 2.12, -0.34)
  return (race: Race) => {
    // Classic saved routes use the original fixed obstacles. Skill mode
    // takes the same instantaneous position and flags as handling().
    group.visible = race.hazards ?? !race.difficulty
    if (!group.visible) return
    const fixed = !race.difficulty && race.hazards === undefined
    const frame = hazardFrame(h, race.tick)
    const used = h.kind === 'ball' && race.spent?.[index] === frame.cycle
    const offset = fixed ? h.offset : frame.offset
    const enabled = fixed || (frame.active && !used)
    const cue = !fixed && frame.cue && !used
    const t = race.tick / HZ
    sign.visible = cue
    sign.position.y = 2.34 + 0.13 * Math.sin(t * 5.8)
    mark.visible = cue
    mark.position.x = crossing ? 0 : offset
    mark.scale.setScalar(crossing ? 1 : 1 + 0.089 * Math.sin(9 * t))
    base.visible = enabled
    ob.visible = enabled || (crossing && cue)
    ob.position.x = base.position.x = offset
    if (h.kind === 'traffic') {
      ob.rotation.y = side === 1 ? Math.PI : 0
      ob.position.y =
        Math.max(0, Math.min(1, (Math.abs(offset) - 5.4) / 0.8)) * 0.135
      if (!enabled || Math.abs(offset) > 4.2) base.visible = false
    } else if (crossing) {
      ob.rotation.z = fixed ? 0 : (5.65 * side - offset) / 0.78
      ob.position.y =
        0.78 + (fixed ? 0 : Math.abs(Math.sin(frame.phase * 0.134)) * 0.42)
    } else if (h.kind === 'sprinkler') {
      ob.rotation.y = 0.68 * Math.sin(t * 6.4)
      ob.scale.y = 1 + 0.25 * Math.sin(t * 14)
    } else if (h.kind === 'puddle') {
      ob.rotation.y = 0.13 * Math.sin(t * 2)
    }
  }
}

// Each crowd member is a single batched pose plus an articulated arm. Reuse
// those two meshes along the whole route and restrict instances to the pack.
function fan(i: number, winter: boolean) {
  const body = new T.Group(),
    arm = new T.Group(),
    shirt = colors[i]
  const skin = ['#ffb977', '#ad6652', '#f5cda0', '#d98654'][i]
  for (const side of [-1, 1]) {
    box(body, navy, 0.152 * side, 0.29, 0, 0.22, 0.58, 0.24)
    box(body, cream, 0.152 * side, 0.073, 0.074, 0.26, 0.17, 0.34)
  }
  box(body, shirt, 0, 0.72, 0, 0.69, 0.68, 0.45)
  box(body, cream, 0, 0.59, 0, 0.705, 0.1, 0.47)
  box(body, shirt, -0.39, 0.86, 0, 0.22, 0.42, 0.32).rotation.z = -0.52
  box(body, skin, -0.54, 0.66, 0.04, 0.21, 0.23, 0.2)
  box(body, skin, 0, 1.34, 0.035, 0.735, 0.652, 0.63)
  box(body, navy, 0, 1.42, -0.17, 0.76, 0.59, 0.37)
  for (const side of [-1, 1]) {
    box(body, navy, side * 0.16, 1.38, 0.355, 0.072, 0.126, 0.033)
    box(body, '#e57661', side * 0.265, 1.264, 0.357, 0.109, 0.058, 0.03)
  }
  box(body, navy, 0, 1.21, 0.352, 0.148, 0.063, 0.05)
  box(body, cream, 0, 1.25, 0.385, 0.133, 0.043, 0.036)
  box(body, shirt, 0, 1.69, 0, 0.794, 0.253, 0.735)
  if (winter) {
    box(body, cream, 0, 1.61, 0, 0.82, 0.12, 0.76)
    box(body, cream, 0, 1.94, 0, 0.25, 0.25, 0.25).rotation.y = 0.55
    box(body, gold, 0, 1.043, 0.019, 0.74, 0.14, 0.58)
  } else {
    box(body, shirt, 0, 1.61, 0.36, 0.81, 0.092, 0.38)
    box(body, cream, 0, 1.703, 0.377, 0.162, 0.159, 0.089).rotation.z = 0.74
  }
  box(arm, shirt, 0, 0.177, 0, 0.201, 0.36, 0.209)
  box(arm, skin, 0, 0.449, 0, 0.23, 0.24, 0.23)
  if (i % 2 === 0) {
    box(arm, navy, 0, 0.935, 0, 0.041, 1, 0.041)
    box(arm, shirt, 0.32, 1.23, 0, 0.632, 0.43, 0.049)
    box(arm, cream, 0.29, 1.23, 0, 0.189, 0.189, 0.067).rotation.z = 0.79
  } else {
    box(arm, gold, 0, 0.58, 0, 0.35, 0.22, 0.34)
    box(arm, cream, 0, 0.687, 0, 0.21, 0.13, 0.22)
  }
  return { body, arm }
}

function instances(model: T.Group, count: number) {
  batch(model)
  const source = model.children[0] as T.Mesh
  const m = new T.InstancedMesh(source.geometry, source.material, count)
  m.frustumCulled = false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return m
}

function supporters(parent: T.Group, course: RaceRoute | null) {
  const length = course?.length ?? LENGTH
  const woods = districtOf(course) === 'forest'
  const clusters = [
    4,
    17,
    length - 17,
    length - 4,
    ...(course?.gates ?? [80, 160, 240]),
  ]
  if (course) {
    for (let i = 42; i < length - 28; i += 54)
      if (clusters.every((s) => Math.abs(s - i) > 12)) clusters.push(i)
  }
  const fans = clusters.flatMap((centre, n) => {
    const group = []
    for (const side of [-1, 1]) {
      if (n > 3 && side !== (n % 2 ? 1 : -1)) continue
      for (let j = 0; j < 4; j++) {
        const s = centre + (j - 1.5) * 1.82
        const road = pose(s)
        if (road.curve && side * road.curvature < 0) continue
        const p = pose(s, side * (course ? 7.37 : 7.93))
        if (
          course &&
          course.landmarks.some(
            (l) =>
              Math.abs(l.s - s) < 4 || Math.hypot(p.x - l.x, p.z - l.z) < 3.4,
          )
        )
          continue
        if (course && course.hazards.some((h) => Math.abs(h.s - s) < 1.8))
          continue
        group.push({
          x: p.x,
          z: p.z,
          s,
          yaw: -p.yaw - side * 1.13,
          kind: (n + j + (side > 0 ? 1 : 0)) % 4,
          phase: s * 0.74 + side,
        })
      }
    }
    return group
  })
  const crowd = colors.map((_, i) => {
    const model = fan(i, !course || woods)
    const body = instances(model.body, fans.length),
      arm = instances(model.arm, fans.length)
    parent.add(body, arm)
    return { body, arm }
  })
  const shade = new T.InstancedMesh(
    new T.CircleGeometry(1, 10).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: navy,
      opacity: 0.32,
      transparent: true,
      depthWrite: false,
    }),
    fans.length,
  )
  shade.frustumCulled = false
  shade.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(shade)
  const person = new T.Object3D(),
    hand = new T.Object3D()
  hand.position.set(0.36, 0.933, 0)
  const matrix = new T.Matrix4()
  return (r: Race) => {
    const t = r.tick / HZ
    for (const { body, arm } of crowd) {
      body.count = arm.count = 0
    }
    shade.count = 0
    for (const f of fans) {
      let distance = Infinity
      for (const k of r.karts) {
        const ds = ((f.s - k.s + length + 12) % length) - 12
        distance = Math.min(distance, Math.abs(ds))
      }
      if (distance > 74) continue
      const { arm, body } = crowd[f.kind]
      const jump = Math.max(0, Math.sin(6.8 * t + f.phase))
      const size =
        (0.96 + 0.146 * Math.sin(f.phase)) * Math.min(1, (74 - distance) / 8)
      matrix.makeScale(0.48 * size, 1, 0.38 * size)
      matrix.setPosition(
        f.x + 0.06,
        course ? (woods ? 0.012 : 0.146) : -0.006,
        f.z + 0.09,
      )
      shade.setMatrixAt(shade.count++, matrix)
      person.position.set(
        f.x,
        (course && !woods ? 0.13 : 0) + jump * jump * 0.23,
        f.z,
      )
      person.scale.setScalar(size)
      person.rotation.y = f.yaw
      person.updateMatrix()
      hand.rotation.z = -0.88 + 0.66 * Math.sin(7 * t + f.phase)
      hand.updateMatrix()
      body.setMatrixAt(body.count++, person.matrix)
      arm.setMatrixAt(
        arm.count++,
        matrix.multiplyMatrices(person.matrix, hand.matrix),
      )
    }
    shade.instanceMatrix.needsUpdate = true
    for (const { arm, body } of crowd) {
      body.instanceMatrix.needsUpdate = arm.instanceMatrix.needsUpdate = true
    }
  }
}

export class Festival {
  private root = new T.Group()
  private updateCrowd: (r: Race) => void
  private hazards: ((r: Race) => void)[]
  constructor(scene: T.Scene, course: RaceRoute | null) {
    this.updateCrowd = supporters(this.root, course)
    this.hazards = (course?.hazards ?? []).map((h, i) =>
      movingHazard(this.root, h, i),
    )
    const area = districtOf(course)
    if (course && area === 'airport')
      this.hazards.push(airTraffic(this.root, course))
    if (area === 'forest') this.hazards.push(dustTrails(this.root))
    scene.add(this.root)
  }
  update(r: Race) {
    this.updateCrowd(r)
    for (const advance of this.hazards) advance(r)
  }
  dispose() {
    this.root.traverse((obj) => {
      if (obj instanceof T.InstancedMesh) obj.dispose()
    })
    // Track.dispose owns the scene's remaining geometries and materials.
  }
}
