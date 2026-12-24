import type { Race } from '../../../packages/sim'
import type { Stage } from './play'

// Moments that belong to one place on one course, and what they sound like.

/** A hazard as this file needs to know it. */
export type Runner = {
  id: number
  kind?: string
  look?: string
  x: number
  y?: number
  z: number
  ground?: number
  active: boolean
}
type Ride = { kind: string; s0: number; s1: number; pace?: string | number }
/** Juice in free fall. `hit` is the moment when somebody drove through it. */
export type Juice = { x: number; z: number; hit: number }

/** Metres between two steps of Bigfoot: half of the stride in his model. */
const STEP = 5.5
/** Metres before the end of the ramp where the fires come up. */
const FIRES = 62

export class Sights {
  private stage: Stage
  private race: Race
  private course: string
  /** The way up into orbit, and the way down again. */
  private up: Ride | undefined
  private down: Ride | undefined
  private polled = 0
  private juices: () => readonly Juice[] | undefined
  private runs = new Map<
    number,
    { x: number; z: number; far: number; up: boolean; ahead: number[] }
  >()
  private hits: number[] = []
  private spots: string[] = []

  constructor(
    stage: Stage,
    race: Race,
    { key, rides = [] }: { key: string; rides?: readonly Ride[] },
    juices: () => readonly Juice[] | undefined = () => undefined,
  ) {
    this.stage = stage
    this.race = race
    this.course = key
    const way = (pace: string) =>
      rides.find((r) => r.kind === 'cannon' && r.pace === pace)
    this.up = way('rocket')
    this.down = way('fall')
    this.juices = juices
  }

  /** Called every frame. */
  update() {
    if (this.course === 'segundo') this.segundo()
    for (const at of this.runs.values())
      this.stage.hold('treeBells', { at, strength: 1 })
  }

  private lately = new Map<string, number>()
  /** There is one sleigh for all who fall together, and one crowd. */
  private rested(name: string, seconds: number) {
    const now = this.stage.ctx.currentTime
    if (now - (this.lately.get(name) ?? -99) < seconds) return false
    this.lately.set(name, now)
    return true
  }

  private segundo() {
    const { stage, race, up, down } = this
    for (const { seat } of stage.ears) {
      const k = race.gp?.karts.find((k) => k.seat === seat)
      if (!k) continue
      const u = down ? (k.wrapS - down.s0) / (down.s1 - down.s0) : 0
      const spot =
        up && k.wrapS > up.s0 - FIRES && k.wrapS < up.s0
          ? 'lip'
          : u > 0.4 && u < 0.6
            ? 'cloud'
            : ''
      if (spot === this.spots[seat]) continue
      this.spots[seat] = spot
      // Fire on both sides, and everybody who came to count down.
      if (spot === 'lip') {
        stage.play('gasFlames', { seat, strength: 0.9 })
        if (this.rested('cheer', 3))
          stage.play('cheer', { seat, strength: 0.6, delay: 0.5 })
      }
      // Below the clouds somebody else is on the way as well.
      if (spot === 'cloud' && this.rested('sleigh', 4))
        stage.play('sleigh', { seat, strength: 1 })
    }
    for (const [i, j] of (this.juices() ?? []).entries()) {
      if (this.hits[i] !== undefined && j.hit > this.hits[i])
        stage.play('juicePop', { at: j, strength: 0.9 })
      this.hits[i] = j.hit
    }
  }

  /** Called a few times a second with all hazards. */
  poll(poses: readonly Runner[]) {
    if (this.course !== 'falls') return
    const { stage, runs } = this
    const now = stage.ctx.currentTime
    const every = Math.min(0.5, now - this.polled)
    this.polled = now
    for (const p of poses) {
      if (p.kind !== 'escort') continue
      if (!p.active) {
        runs.delete(p.id)
        continue
      }
      const had = runs.get(p.id)
      const up = (p.y ?? 0) - (p.ground ?? p.y ?? 0) > 0.5
      if (!had) {
        runs.set(p.id, { x: p.x, z: p.z, far: 0, up, ahead: [] })
        continue
      }
      const went = Math.hypot(p.x - had.x, p.z - had.z)
      const old = had.far
      had.x = p.x
      had.z = p.z
      had.far += went
      if (had.up && !up) stage.play('bigStep', { at: p, strength: 1 })
      else if (!up)
        // Somewhere since we last looked a foot came down. Two steps must stay
        // as far apart as they were, so each is late by the same time.
        for (
          let n = Math.floor(old / STEP) + 1;
          n * STEP <= had.far && went > 0;
          n++
        )
          stage.play('bigStep', {
            at: p,
            strength: 0.8,
            delay: (every * (n * STEP - old)) / went,
          })
      had.up = up
      for (const e of stage.ears) {
        const [dx, dz] = [p.x - e.x, p.z - e.z]
        const ahead = dx * Math.sin(e.yaw) - dz * Math.cos(e.yaw)
        const was = had.ahead[e.seat]
        // He goes by, or a kart does. Either way he is pleased.
        if (was !== undefined && was * ahead < 0 && Math.hypot(dx, dz) < 16)
          stage.play('bigfoot', { at: p, strength: 1 })
        had.ahead[e.seat] = ahead
      }
    }
  }
}
