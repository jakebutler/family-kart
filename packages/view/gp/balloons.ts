import * as T from 'three'
import { limb } from '../cast/clay'
import { MAT } from '../cast/mats'
import { withDetail } from '../geometry'
import { coatMaterial, coatUniforms, veiled } from './coat'
import { solidOf } from './doll'
import { CASTS } from './shadow'

/** Where a kart is, how it moves and how many balloons it has left. */
export type Carrier = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  yaw: number
  /** Seconds, and seconds since the last frame. */
  t: number
  dt: number
  count: number
}

const MOST = 6
/** Half the width of a balloon, in metres. */
const R = 0.29
/** The strings are tied here: behind the seat. */
const TIE = new T.Vector3(0, 1.02, 0.86)
/**
 * Where balloons stand for each count: angles of a fan like a peacock's tail.
 * The middle stays free, for the driver's head, the item above it and the road.
 */
const FAN: number[][] = [
  [],
  [0.46],
  [-0.62, 0.62],
  [-1.0, 0.0, 1.0],
  [-1.12, -0.4, 0.4, 1.12],
  [-1.28, -0.7, 0, 0.7, 1.28],
  [-1.36, -0.9, -0.36, 0.36, 0.9, 1.36],
]
/** One bunch, but not one lump. */
const SHADES = [1, 0.8, 0.94, 0.74, 0.88]
const ALONG = 9
const AROUND = 4

/** A balloon hangs from its knot, which lies at nought. */
function shape(level: 0 | 2 | 3) {
  return withDetail(level, () =>
    solidOf(
      limb(null, 0, 0, 0, (c) => {
        const p = c.as(MAT.latex, 1)
        const n = [30, 20, 14, 9][level]
        const line = Array.from({ length: n + 1 }, (_, i): [number, number] => {
          const a = Math.PI * (1 - i / n)
          const low = Math.max(0, -Math.cos(a))
          return [
            R * Math.sin(a) * (1 - 0.3 * low * low) + 0.022 * low ** 6,
            0.455 + 0.335 * Math.cos(a) * (1 + 0.24 * low),
          ]
        })
        p.lathe('#ffffff', 0, 0, 0, line)
        // The neck is tied, and what is left of it flares.
        p.lathe('#ffffff', 0, 0, 0, [
          [0.05, -0.055],
          [0.036, -0.035],
          [0.02, -0.008],
          [0.018, 0.012],
          [0.03, 0.05],
        ])
        p.hoop('#ffffff', 0, 0.002, 0, 0.021, 0.0115)
        c.as(MAT.cloth, 0).hoop('#f6efe0', 0, -0.012, 0, 0.022, 0.008)
      }),
    ),
  )
}
const shapes = new Map<number, T.BufferGeometry>()
const shapeOf = (level: 0 | 2 | 3) => {
  let hit = shapes.get(level)
  if (!hit) shapes.set(level, (hit = shape(level)))
  return hit
}

type One = {
  /** From the tie to its knot, in the world's axes, and how fast it moves. */
  at: T.Vector3
  v: T.Vector3
  /** Swells as it is blown up, and in the blink before it is gone. */
  size: number
  /** Seconds since it popped, or -1. */
  gone: number
  /** The skin wobbles like jelly after a knock. */
  jelly: number
  jellyV: number
  slot: number
  seed: number
}

const goal = new T.Vector3()
const push = new T.Vector3()
const lean = new T.Vector3()
const mid = new T.Vector3()
const p0 = new T.Vector3()
const p1 = new T.Vector3()
const p2 = new T.Vector3()
const way = new T.Vector3()
const up = new T.Vector3(0, 1, 0)
const turn = new T.Quaternion()
const size3 = new T.Vector3()
const m4 = new T.Matrix4()

/**
 * The balloons that a kart carries into battle. They pull at their strings, lag
 * in turns, lean back at speed and bump each other. One draw is the balloons
 * and one the strings.
 */
export class Balloons {
  readonly balls: T.InstancedMesh
  readonly strings: T.Mesh
  private look = coatUniforms()
  // One each. With a shared one three would look for the shader anew at every
  // switch from many balls to a plain mesh, and build another one in the middle
  // of a battle as soon as the balloons are half there.
  private mats = [coatMaterial(this.look), coatMaterial(this.look)] as const
  private veils = this.mats.map((mat) => veiled(mat, this.look, {}))
  private list: One[] = []
  private last = new T.Vector3()
  private started = false
  private pos: T.BufferAttribute
  private nor: T.BufferAttribute
  private made = 0
  private kart = new T.Vector3()
  private near = false
  private tie = new T.Vector3()

  constructor(
    color: T.ColorRepresentation,
    private phone = false,
  ) {
    this.balls = new T.InstancedMesh(
      shapeOf(phone ? 3 : 0),
      this.mats[0],
      MOST + 3,
    )
    this.balls.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const main = new T.Color(color)
    const c = new T.Color()
    for (let i = 0; i < MOST + 3; i++)
      this.balls.setColorAt(i, c.copy(main).multiplyScalar(SHADES[i % 5]))
    const n = (MOST + 3) * (ALONG + 1) * AROUND
    const geo = new T.BufferGeometry()
    this.pos = new T.BufferAttribute(new Float32Array(n * 3), 3)
    this.nor = new T.BufferAttribute(new Float32Array(n * 3), 3)
    this.pos.setUsage(T.DynamicDrawUsage)
    this.nor.setUsage(T.DynamicDrawUsage)
    geo.setAttribute('position', this.pos)
    geo.setAttribute('normal', this.nor)
    const four = (v: number[]) => {
      const list = new Uint8Array(n * 4)
      for (let i = 0; i < n; i++) list.set(v, i * 4)
      return new T.BufferAttribute(list, 4, true)
    }
    geo.setAttribute('tone', four([250, 246, 236, 0]))
    geo.setAttribute('alt', four([250, 246, 236, 255]))
    geo.setAttribute('surf', four([MAT.cloth, 20, 0, 0]))
    geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2))
    const idx: number[] = []
    for (let s = 0; s < MOST + 3; s++)
      for (let i = 0; i < ALONG; i++)
        for (let k = 0; k < AROUND; k++) {
          const a = (s * (ALONG + 1) + i) * AROUND + k
          const b = (s * (ALONG + 1) + i) * AROUND + ((k + 1) % AROUND)
          idx.push(a, b, b + AROUND, a, b + AROUND, a + AROUND)
        }
    geo.setIndex(idx)
    this.strings = new T.Mesh(geo, this.mats[1])
    for (const m of [this.balls, this.strings]) {
      m.frustumCulled = false
      m.matrixAutoUpdate = false
      m.layers.enable(CASTS)
      m.visible = false
    }
  }

  addTo(scene: T.Object3D) {
    scene.add(this.balls, this.strings)
    return this
  }

  /** Draws them for the pane that comes next. `left` is 0 if they are gone. */
  show(left: number) {
    const on = left > 0.03 && this.balls.count > 0
    this.balls.visible = this.strings.visible = on
    this.look.uFade.value = left
    for (const veil of this.veils) veil.set(left < 0.99)
  }

  /** Smaller for the pane of their own driver, whose road they would hide. */
  own(near: boolean) {
    if (near === this.near) return
    this.near = near
    this.blow()
  }

  /** As round as they need to be, seen from here; `less` in a small picture. */
  from(eye: T.Vector3, less: boolean) {
    if (this.phone) return
    const d = eye.distanceTo(this.kart) * (less ? 1.7 : 1)
    this.balls.geometry = shapeOf(d < 16 ? 0 : d < 42 ? 2 : 3)
  }

  /** From 0, one of them is right before this lens, to 1, all are well away. */
  room(eye: T.Vector3) {
    let least = Infinity
    for (const b of this.list)
      least = Math.min(
        least,
        this.middle(b, mid).add(this.kart).distanceTo(eye),
      )
    return T.MathUtils.smoothstep(least, 1.1, 2.3)
  }

  dispose() {
    for (const m of [this.balls, this.strings]) m.removeFromParent()
    this.balls.dispose()
    this.strings.geometry.dispose()
    for (const it of [...this.mats, ...this.veils]) it.dispose()
  }

  /** Moves them, once a frame. Returns the places where one has just popped. */
  update(o: Carrier): T.Vector3[] {
    const popped: T.Vector3[] = []
    const [sin, cos] = [Math.sin(o.yaw), Math.cos(o.yaw)]
    // Out of the kart's own axes: it looks along -z, turned by its yaw.
    const world = (out: T.Vector3, x: number, y: number, z: number) =>
      out.set(x * cos - z * sin, y, x * sin + z * cos)
    world(this.tie, TIE.x, TIE.y, TIE.z)
    const dt = Math.min(0.1, Math.max(0, o.dt))
    const count = Math.max(0, Math.min(MOST, o.count))
    const alive = this.list.filter((b) => b.gone < 0)
    while (alive.length > count) {
      // Never the same one twice running, so that the fan keeps its shape.
      const b = alive.splice((this.made++ * 3 + 1) % alive.length, 1)[0]
      b.gone = 0
      popped.push(this.middle(b, new T.Vector3()).add(p0.set(o.x, o.y, o.z)))
      for (const near of alive) {
        push.subVectors(near.at, b.at)
        const far = Math.max(0.3, push.length())
        near.v.addScaledVector(push, 3.4 / far / far)
        near.jellyV += 5 / far
      }
    }
    while (alive.length < count) {
      const b: One = {
        at: world(new T.Vector3(), 0, 0.5, 0.2),
        v: new T.Vector3(),
        size: this.started ? 0.05 : 1,
        gone: -1,
        jelly: 0,
        jellyV: 0,
        slot: 0,
        seed: this.made++ * 2.4,
      }
      if (!this.started) {
        const a = FAN[count][alive.length]
        world(b.at, Math.sin(a) * 1.2, 0.35 + Math.cos(a) * 1.7, 0.5)
      }
      this.list.push(b)
      alive.push(b)
    }
    // From left to right, so that strings do not cross.
    alive
      .map((b) => ({ b, x: b.at.x * cos + b.at.z * sin }))
      .sort((a, b) => a.x - b.x)
      .forEach(({ b }, i) => (b.slot = FAN[count][i]))
    if (!this.started) this.last.set(o.vx, o.vy, o.vz)
    // What the kart does to them: it brakes, they swing on.
    push.set(o.vx, o.vy, o.vz).sub(this.last)
    this.last.set(o.vx, o.vy, o.vz)
    if (push.length() > 9) push.setLength(9)
    const speed = Math.hypot(o.vx, o.vz)
    const steps = Math.max(1, Math.ceil(dt * 120))
    const h = dt / steps
    for (const b of this.list) {
      if (b.gone < 0) b.v.addScaledVector(push, -0.32)
      const gust = 0.05 + Math.min(1, speed / 20) * 0.07
      for (let i = 0; i < steps; i++) {
        const t = o.t - dt + h * i
        world(
          goal,
          Math.sin(b.slot) * 1.16,
          0.42 + Math.cos(b.slot) * 1.62,
          0.42 + 0.14 * Math.abs(Math.sin(b.slot)),
        )
        // The wind of driving.
        lean.set(-o.vx, 0, -o.vz).multiplyScalar(0.026)
        goal.add(lean)
        goal.y -= speed * 0.011 + o.vy * 0.03
        goal.x += gust * Math.sin(t * 3.1 + b.seed)
        goal.y += gust * 0.8 * Math.sin(t * 4.3 + b.seed * 1.7)
        goal.z += gust * Math.sin(t * 2.7 + b.seed * 2.3)
        b.v.addScaledVector(goal.sub(b.at), 46 * h)
        b.v.multiplyScalar(Math.exp(-3.4 * h))
        // They bump into each other and bounce off.
        for (const c of this.list) {
          if (c === b || c.gone >= 0 || b.gone >= 0) continue
          mid.subVectors(b.at, c.at)
          const gap = mid.length()
          if (gap > R * 2.05 || gap < 1e-4) continue
          b.v.addScaledVector(mid, ((R * 2.05 - gap) / gap) * 190 * h)
          b.jellyV += (R * 2.05 - gap) * 30 * h
        }
        b.at.addScaledVector(b.v, h)
        b.jellyV += (-b.jelly * 420 - b.jellyV * 7) * h
        b.jelly += b.jellyV * h
        if (b.gone >= 0) b.gone += h
        else b.size += (1 - b.size) * (1 - Math.exp(-h * 9))
      }
    }
    this.started = true
    this.list = this.list.filter((b) => b.gone < 0.16)
    this.draw(o)
    return popped
  }

  /** The middle of a balloon, from the kart's own place. */
  private middle(b: One, out: T.Vector3) {
    way.copy(b.at).normalize()
    return out
      .copy(this.tie)
      .add(b.at)
      .addScaledVector(way, 0.45 * b.size)
  }

  private draw(o: Carrier) {
    const { pos, nor } = this
    this.kart.set(o.x, o.y, o.z)
    this.list.forEach((b, i) => this.string(i, this.kart, b, this.top(b)))
    this.blow()
    pos.needsUpdate = nor.needsUpdate = true
    this.strings.geometry.setDrawRange(0, this.list.length * ALONG * AROUND * 6)
    this.show(1)
  }

  /** Which way the top of a balloon points. */
  private top(b: One) {
    return way.copy(b.at).addScaledVector(up, 0.9).normalize()
  }

  /** Puts the balloons on their strings, as large as they are now. */
  private blow() {
    const { balls } = this
    balls.count = this.list.length
    this.list.forEach((b, i) => {
      const u = b.gone < 0 ? 0 : b.gone / 0.16
      // A last gasp: it swells, then there is only a scrap on a string.
      const pop = u < 0.35 ? 1 + u * 0.8 : Math.max(0.02, 1.28 * (1 - u) ** 2)
      const s =
        b.size *
        (b.gone < 0 ? 1 : pop) *
        (this.near ? (this.list.length > 3 ? 0.62 : 0.74) : 1)
      const wide = s * (1 + b.jelly * 0.5)
      turn.setFromUnitVectors(up, this.top(b))
      mid.copy(this.kart).add(this.tie).add(b.at)
      m4.compose(mid, turn, size3.set(wide, s * (1 - b.jelly * 0.7), wide))
      balls.setMatrixAt(i, m4)
    })
    balls.instanceMatrix.needsUpdate = true
  }

  /** A string that hangs through a little and swings behind its balloon. */
  private string(slot: number, from: T.Vector3, b: One, top: T.Vector3) {
    const start = p1.copy(from).add(this.tie)
    const end = p2.copy(start).add(b.at)
    mid.copy(start).lerp(end, 0.55)
    mid.addScaledVector(top, -0.16).addScaledVector(b.v, -0.05)
    mid.y -= 0.1
    let at = slot * (ALONG + 1) * AROUND
    for (let i = 0; i <= ALONG; i++) {
      const u = i / ALONG
      const [a, c, d] = [(1 - u) ** 2, 2 * u * (1 - u), u * u]
      const x = start.x * a + mid.x * c + end.x * d
      const y = start.y * a + mid.y * c + end.y * d
      const z = start.z * a + mid.z * c + end.z * d
      for (let k = 0; k < AROUND; k++) {
        // Strings run upward, more or less, so a flat ring will do.
        const t = (k / AROUND) * Math.PI * 2 + 0.6
        const [nx, nz] = [Math.sin(t), Math.cos(t)]
        this.pos.setXYZ(at, x + nx * 0.0085, y, z + nz * 0.0085)
        this.nor.setXYZ(at++, nx, 0, nz)
      }
    }
  }
}
