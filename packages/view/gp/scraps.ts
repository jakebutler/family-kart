import * as T from 'three'
import { Flock } from './flock'
import type { Pair } from './items'

/**
 * What is left of a box that somebody drove through: torn paper and curls of
 * ribbon, or splinters of glass. They are thrown up, tumble and lie down.
 */

type Bit = {
  at: T.Vector3
  v: T.Vector3
  q: T.Quaternion
  spin: T.Vector3
  size: number
  age: number
  life: number
  floor: number
  /** How much the air holds it back. */
  drag: number
  flock: Flock
}

const turn = new T.Quaternion()
const axis = new T.Vector3()
const size = new T.Vector3()
const m = new T.Matrix4()
const some = (a: number, b = -a) => b + Math.random() * (a - b)

export type Kind = { pair: Pair; mat: T.Material; many: number; drag: number }

export class Scraps {
  readonly flocks: Flock[]
  private bits: Bit[] = []
  private last = 0

  /** Each box breaks into one of these sets. */
  constructor(private sets: Kind[][]) {
    this.flocks = sets.flatMap((set) =>
      set.map((k) => new Flock(k.pair, k.many * 5, 0.5, k.mat)),
    )
  }

  /** `vx` and `vz` are how fast the kart drove through. */
  burst(
    which: number,
    x: number,
    y: number,
    z: number,
    vx: number,
    vz: number,
  ) {
    const n = which % this.sets.length
    let first = 0
    for (let i = 0; i < n; i++) first += this.sets[i].length
    this.sets[n].forEach((kind, k) => {
      const flock = this.flocks[first + k]
      for (let i = 0; i < kind.many; i++) {
        const a = ((i + Math.random()) / kind.many) * Math.PI * 2
        const out = some(2, 6)
        this.bits.push({
          at: new T.Vector3(
            x + Math.sin(a) * 0.4,
            y + some(0.5),
            z + Math.cos(a) * 0.4,
          ),
          v: new T.Vector3(
            Math.sin(a) * out + vx * some(0.35, 0.85),
            some(2.5, 7.5),
            Math.cos(a) * out + vz * some(0.35, 0.85),
          ),
          q: new T.Quaternion().random(),
          spin: new T.Vector3(some(14), some(14), some(14)),
          size: some(0.7, 1.25),
          age: 0,
          life: some(1.1, 1.9),
          floor: y - 1.02,
          drag: kind.drag * some(0.7, 1.4),
          flock,
        })
      }
    })
    if (this.bits.length > 240) this.bits.splice(0, this.bits.length - 240)
  }

  update(t: number) {
    const dt = Math.min(0.05, Math.max(0, t - this.last))
    this.last = t
    for (const f of this.flocks) f.begin()
    this.bits = this.bits.filter((b) => (b.age += dt) < b.life)
    for (const b of this.bits) {
      const lies = b.at.y <= b.floor && b.v.y <= 0
      if (lies) {
        b.at.y = b.floor
        b.v.multiplyScalar(Math.exp(-5 * dt)).setY(0)
        b.spin.multiplyScalar(Math.exp(-7 * dt))
      } else {
        const hold = Math.exp(-b.drag * dt)
        b.v.multiplyScalar(hold)
        b.v.y -= 15 * dt
        // Paper sails from side to side as it falls.
        const sail = Math.sin(b.age * 9 + b.life * 40) * b.drag * 3 * dt
        b.v.x += sail
        b.v.z += sail * 0.6
      }
      b.at.addScaledVector(b.v, dt)
      const w = b.spin.length()
      if (w > 0.01)
        b.q.premultiply(
          turn.setFromAxisAngle(axis.copy(b.spin).divideScalar(w), w * dt),
        )
      const end = Math.min(1, (b.life - b.age) / 0.35)
      m.compose(b.at, b.q, size.setScalar(b.size * end))
      b.flock.addAs(m)
    }
  }
}
