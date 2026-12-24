import * as T from 'three'
import { HORIZON } from './chase'

/** Somebody to watch. */
export type Star = {
  seat: number
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  yaw: number
  /** Only those in one room can be seen together. 0 on a race course. */
  room: number
}

/** What a director has to know about the place. Lines are 0 to 1 long. */
export type Stage = {
  /** How far one sees from a to b before something solid. */
  sees(
    room: number,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
  ): number
  /** The ground below a place, near a height. */
  ground(room: number, x: number, y: number, z: number): number
  /**
   * Where this one will soon be: the bend ahead, or the corner where it meets
   * somebody. The lens then waits there. Null if nothing is to be expected.
   */
  ahead?(star: Star, others: readonly Star[]): T.Vector3 | null
  /** Metres that a lens can climb to for a look from above. */
  high?: number
  /** A lens may stand this far from what it watches. */
  size?: number
}

export const SHOTS = {
  chase: 'Chase',
  low: 'Low side',
  sky: 'Sky cam',
  orbit: 'Orbit',
  shoulder: 'Over the shoulder',
  corner: 'Corner cam',
  final: 'Last pop',
} as const
export type Shot = keyof typeof SHOTS

/** The order that shots come in when nothing speaks for another one. */
const ROUND: Shot[] = ['chase', 'low', 'sky', 'shoulder', 'orbit', 'corner']
/** Shots that show a face. */
const FACES: Shot[] = ['low', 'orbit', 'corner', 'final']

export type Cut = {
  stars: readonly Star[]
  t: number
  dt: number
  aspect: number
  /** Whom other panes watch, so that this one can choose somebody else. */
  taken?: readonly number[]
  /** Watch this one, from close by and in slow motion. */
  final?: Star
  /** The best moment once more: faces only, nothing from behind or above. */
  faces?: boolean
  /** Keep the lens calm. */
  reduced?: boolean
}

const damp = (rate: number, dt: number) => 1 - Math.exp(-dt * rate)
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/**
 * Follows a game for somebody who is no longer in it. It watches whoever has
 * most going on, from angles that change with what happens, and only cuts when
 * there is a reason: the driver went out or drove off to another room, a wall
 * is in the way, or the shot has been on for long enough. One director serves
 * one pane. It asks nothing of the game but a `Stage`, so races and battles can
 * both use it.
 */
export class Director {
  seat = -1
  shot: Shot = 'chase'
  /** For the line that says whom one watches. */
  get caption() {
    return SHOTS[this.shot]
  }
  private since = 0
  private blocked = 0
  private turn: number
  private side = 1
  private angle = 0
  private wish = -1
  private room = 0
  private fov = 60
  private yaw = 0
  private last = new T.Vector3()
  private post = new T.Vector3()
  private from = new T.Vector3()
  private at = new T.Vector3()
  private want = new T.Vector3()
  private look = new T.Vector3()

  /** `n` keeps the panes from showing the same shots at the same time. */
  constructor(
    private stage: Stage,
    private n = 0,
  ) {
    this.turn = n * 2
  }

  /** Forgets everything, for a new game. */
  reset() {
    this.seat = this.wish = -1
    this.turn = this.n * 2
    this.shot = 'chase'
  }

  /** Watches the next driver instead. */
  next(stars: readonly Star[]) {
    if (!stars.length) return
    const seats = stars.map((s) => s.seat).sort((a, b) => a - b)
    this.wish = seats.find((s) => s > this.seat) ?? seats[0]
    this.since = 99
  }

  /** How much there is to see around this one. */
  private spice(o: Star, stars: readonly Star[]) {
    let best = 0
    for (const s of stars) {
      if (s === o || s.room !== o.room) continue
      const [dx, dy, dz] = [s.x - o.x, (s.y - o.y) * 2, s.z - o.z]
      const d = Math.hypot(dx, dy, dz)
      const closing = ((o.vx - s.vx) * dx + (o.vz - s.vz) * dz) / Math.max(1, d)
      best = Math.max(best, 14 / (6 + d) + Math.max(0, closing) * 0.03)
    }
    return best + Math.hypot(o.vx, o.vz) * 0.012
  }

  private rival(o: Star, stars: readonly Star[]) {
    let best: Star | null = null
    let near = 26
    for (const s of stars) {
      if (s === o || s.room !== o.room) continue
      const d = Math.hypot(s.x - o.x, s.y - o.y, s.z - o.z)
      if (d < near) {
        near = d
        best = s
      }
    }
    return best
  }

  /** Aims this lens. Returns whom it watches, or null if there is nobody. */
  frame(cam: T.PerspectiveCamera, c: Cut): Star | null {
    const stars = c.final ? [c.final] : c.stars
    if (!stars.length) return null
    this.since += c.dt
    let star = stars.find((s) => s.seat === this.seat)
    const lost = !star
    const score = (s: Star) =>
      this.spice(s, stars) +
      (s.seat === this.seat ? 0.45 : 0) -
      (c.taken?.includes(s.seat) ? 0.7 : 0)
    const best = stars.reduce((a, b) => (score(b) > score(a) ? b : a))
    const long = this.shot === 'corner' ? 5 : 4.4 + ((this.turn * 7) % 5) * 0.4
    let cut = lost || this.since > long || this.blocked > 0.45
    if (!lost && star!.room !== this.room) cut = true
    if (c.faces && !FACES.includes(this.shot)) cut = true
    // Somebody else is about to have a much better time.
    if (!cut && this.since > 2.4 && best !== star)
      cut = score(best) > score(star!) + 0.75
    if (!cut && this.shot === 'corner' && this.since > 1.2) {
      // It has gone by, and shows its back.
      const [dx, dz] = [star!.x - cam.position.x, star!.z - cam.position.z]
      cut = Math.hypot(dx, dz) > 15 && dx * star!.vx + dz * star!.vz > 0
    }
    const final = !!c.final && this.shot !== 'final'
    if (final || (cut && !(c.final && !lost))) {
      star = stars.find((s) => s.seat === this.wish) ?? (c.final || best)
      this.wish = -1
      this.start(star, c)
    }
    this.pose(cam, star!, c)
    this.last.set(star!.x, star!.y, star!.z)
    return star!
  }

  /** Chooses the next shot of this one, and sets it up. */
  private start(o: Star, c: Cut) {
    const { stage } = this
    const before = this.shot
    this.seat = o.seat
    this.room = o.room
    this.since = this.blocked = 0
    this.fov = 0
    if (c.final) this.shot = 'final'
    else {
      const wait = stage.ahead?.(o, c.stars) ?? null
      for (let i = 0; i < ROUND.length; i++) {
        const shot = ROUND[this.turn++ % ROUND.length]
        if (shot === before) continue
        if (c.faces && !FACES.includes(shot)) continue
        if (shot === 'corner' && !(wait && this.stand(o, wait))) continue
        if (shot === 'sky' && c.reduced) continue
        this.shot = shot
        break
      }
    }
    this.yaw = o.yaw
    // On the side with more room.
    const right = [Math.cos(o.yaw), Math.sin(o.yaw)]
    const free = (s: number) =>
      stage.sees(
        o.room,
        o.x,
        o.y + 1,
        o.z,
        o.x + right[0] * s * 5,
        o.y + 1,
        o.z + right[1] * s * 5,
      )
    this.side = free(1) >= free(-1) ? 1 : -1
    // Faces are seen from ahead: it swings from one cheek to the other.
    this.angle = o.yaw + this.side * (c.faces ? -0.9 : 2.2)
    if (this.shot === 'final') this.angle = this.open(o, c)
  }

  /** The side from which nothing hides this one: no wall and nobody else. */
  private open(o: Star, c: Cut) {
    let best = -1e9
    let angle = 0
    for (let i = 0; i < 16; i++) {
      // Each pane has its own idea of where to begin.
      const a = o.yaw + this.side * 2.2 + (i / 8) * Math.PI + this.n * 1.7
      const [dx, dz] = [Math.sin(a), -Math.cos(a)]
      let good =
        this.stage.sees(
          o.room,
          o.x,
          o.y + 1.2,
          o.z,
          o.x + dx * 6.5,
          o.y + 2.2,
          o.z + dz * 6.5,
        ) * 2
      for (const s of c.stars) {
        if (s.seat === o.seat || s.room !== o.room) continue
        const far = Math.hypot(s.x - o.x, s.z - o.z)
        const same = ((s.x - o.x) * dx + (s.z - o.z) * dz) / Math.max(0.5, far)
        if (far < 9) good -= Math.max(0, same) * 1.6
      }
      good -= i * 0.02
      if (good > best) {
        best = good
        angle = a
      }
    }
    return angle
  }

  /** Finds a place for a lens that waits near `at`. */
  private stand(o: Star, at: T.Vector3) {
    const { stage } = this
    let best = 0.5
    const way = Math.atan2(at.x - o.x, -(at.z - o.z))
    for (let i = 0; i < 16; i++) {
      const a = (i / 8) * Math.PI
      const r = i < 8 ? 4.6 : 7.4
      const high = i % 3 === 1 ? 2.6 : 0.7
      const x = at.x + Math.sin(a) * r
      const z = at.z - Math.cos(a) * r
      const y = stage.ground(o.room, x, at.y + 0.6, z)
      if (!Number.isFinite(y) || Math.abs(y - at.y) > 2.4) continue
      if (stage.sees(o.room, at.x, at.y + 1.1, at.z, x, y + high, z) < 0.99)
        continue
      // It wants to look the driver in the eye, and see it early on.
      const face = Math.cos(wrap(a - way))
      const early = stage.sees(o.room, x, y + high, z, o.x, o.y + 1.1, o.z)
      const good = 0.8 + 0.5 * face + 0.7 * early
      if (good > best) {
        best = good
        this.post.set(x, y + high, z)
      }
    }
    return best > 0.5
  }

  private pose(cam: T.PerspectiveCamera, o: Star, c: Cut) {
    const { stage, from, at, want, look } = this
    const { t, dt } = c
    const first = this.since === 0
    const v = Math.hypot(o.vx, o.vz)
    const size = stage.size ?? 1
    const rival = this.rival(o, c.stars)
    this.yaw += wrap(o.yaw - this.yaw) * damp(4.2, dt)
    const [sin, cos] = [Math.sin(this.yaw), Math.cos(this.yaw)]
    const by = (right: number, up: number, ahead: number, out: T.Vector3) =>
      out.set(
        o.x + cos * right + sin * ahead,
        o.y + up,
        o.z + sin * right - cos * ahead,
      )
    let fov = 58
    let hard = 9
    by(0, 1.15, 1.2, at)
    switch (this.shot) {
      case 'chase':
        by(0, 2.5 * size, -6.4 * size, want)
        by(0, 1.2, 2.5, at)
        fov = 62
        break
      case 'low':
        by(this.side * 3.4 * size, 0.55, 1.7 + v * 0.06, want)
        by(0, 0.95, -0.2, at)
        fov = 56
        hard = 7
        break
      case 'shoulder':
        by(this.side * 0.95, 1.75, -2.5, want)
        if (rival) at.lerp(by(0, 1.1, 9, from), 0.6).lerp(this.eye(rival), 0.3)
        else by(0, 1.05, 9, at)
        fov = 70
        hard = 16
        break
      case 'orbit':
        this.angle += dt * 0.55 * this.side
        want.set(
          o.x + Math.sin(this.angle) * 5.4 * size,
          o.y + 1.7 * size,
          o.z - Math.cos(this.angle) * 5.4 * size,
        )
        by(0, 1.1, 0.3, at)
        break
      case 'sky': {
        this.angle += dt * 0.1 * this.side
        const up = stage.high ?? 17
        if (rival) at.lerp(this.eye(rival), 0.45)
        want.set(
          at.x + Math.sin(this.angle) * up * 0.55,
          o.y + up,
          at.z - Math.cos(this.angle) * up * 0.55,
        )
        fov = 46
        hard = 3
        break
      }
      case 'corner': {
        want.copy(this.post)
        const d = want.distanceTo(at)
        if (rival) at.lerp(this.eye(rival), d < 9 ? 0.25 : 0)
        fov = T.MathUtils.clamp(560 / Math.max(5, d), 30, 66)
        break
      }
      case 'final': {
        // Creeps round the balloon that has just burst, then lifts off.
        this.angle += dt * 0.34 * this.side
        const u = Math.min(1, this.since / 3.4)
        const far = 4.9 + 1.9 * u
        want.set(
          o.x + Math.sin(this.angle) * far,
          o.y + 1.1 + 1.9 * u * u,
          o.z - Math.cos(this.angle) * far,
        )
        by(0, 1.6, 0, at)
        fov = 52
        break
      }
    }
    if (this.shot !== 'corner') {
      // Pull the lens in along its line of sight.
      const [x, y, z] = [o.x, o.y + 1.2, o.z]
      const free = stage.sees(o.room, x, y, z, want.x, want.y, want.z)
      if (free < 1) {
        const far = want.distanceTo(from.set(x, y, z))
        const keep = Math.max(0.12, free * 0.94)
        want.lerp(from, 1 - keep)
        // Too near to see the driver: it rises and looks down instead.
        const lack = 3.2 - far * keep
        if (lack > 0) {
          const up = Math.min(lack * 1.15, 3)
          const room = stage.sees(o.room, x, y, z, want.x, want.y + up, want.z)
          want.y += up * room * 0.92
        }
      }
      const low = stage.ground(o.room, want.x, want.y + 0.4, want.z)
      if (Number.isFinite(low)) want.y = Math.max(want.y, low + 0.42)
      this.blocked = free < 0.45 ? this.blocked + dt : 0
    } else {
      const seen = stage.sees(
        o.room,
        want.x,
        want.y,
        want.z,
        o.x,
        o.y + 1.2,
        o.z,
      )
      this.blocked = seen < 0.97 && this.since > 1.4 ? this.blocked + dt : 0
    }
    if (first) {
      cam.position.copy(want)
      look.copy(at)
      this.fov = fov
    } else {
      // It rides along, and only its place beside the kart is smoothed.
      const step = from.set(o.x, o.y, o.z).sub(this.last)
      if (this.shot !== 'corner') cam.position.add(step)
      look.add(step)
      cam.position.lerp(want, damp(hard, dt))
      look.lerp(at, damp(hard * 1.1, dt))
      this.fov += (fov - this.fov) * damp(5, dt)
    }
    cam.up.set(0, 1, 0)
    if (!c.reduced && this.shot === 'low')
      cam.up.set(Math.sin(t * 0.7) * 0.025, 1, 0).normalize()
    cam.lookAt(look)
    cam.fov = this.fov
    cam.aspect = c.aspect
    cam.near = 0.12
    cam.far = HORIZON
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld(true)
  }

  private spare = new T.Vector3()
  private eye(o: Star) {
    return this.spare.set(o.x, o.y + 1.1, o.z)
  }
}
