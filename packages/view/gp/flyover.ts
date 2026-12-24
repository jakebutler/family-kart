import * as T from 'three'
import type { GpKart, GpRide, GpSample, GpTrack } from '../../gp'
import { flightPlace } from '../../gp/rides/cannon'
import { blankFrame, frameOf, type GpAtPose, sampleAt } from '../../gp/track'
import { HORIZON } from './chase'

/** One stretch that the lens flies along, and what one does there. */
export type Take = {
  s0: number
  s1: number
  /** Metres above the road and to its right. */
  up: number
  side: number
  /** Off the road: down on a parachute, or along the flight of a cannon. */
  air?: 'glide' | Extract<GpRide, { kind: 'cannon' }>
  word: string
}

/** Seconds of a stretch, and of the look at the drivers on the grid. */
const SPAN = 1.9
const GRID = 2.3
/** Metres that the lens flies in one stretch. */
const REACH = 46
/** How far up or down it looks in a flight, for each metre ahead. */
const STEEP = 0.2

const WORDS: Record<GpRide['kind'], string> = {
  mag: 'Drive on the ceiling!',
  rail: 'Grind the rails!',
  gravity: 'Float in space!',
  trough: 'Surf it!',
  ball: 'Roll in a ball!',
  cannon: 'Blast off!',
}
/** Better words for some of them, by how they look. */
const LOOKS: Record<string, string> = {
  orange: 'Roll in an orange!',
  bridge: 'Grind the Golden Gate!',
  wires: 'Grind the wires!',
  chimney: 'Down the chimney!',
  loop: 'Upside down!',
  coaster: 'Upside down!',
  wave: 'Inside the wave!',
  tube: 'Inside the wave!',
  plunger: 'Be the pinball!',
  rocket: 'Ride a rocket!',
}
/** What a family has not seen elsewhere comes first. */
const RARE: GpRide['kind'][] = [
  'cannon',
  'mag',
  'ball',
  'rail',
  'gravity',
  'trough',
]

/** The best stretches of a course, in the order that one meets them. */
export function reel(track: GpTrack, most = 3): Take[] {
  const all: Take[] = []
  const add = (s0: number, s1: number, word: string, more?: Partial<Take>) => {
    // The middle says more than the way in.
    const long = Math.min(REACH, Math.max(24, s1 - s0))
    const from = Math.max(s0 - 6, (s0 + s1) / 2 - long / 2)
    all.push({ s0: from, s1: from + long, up: 4.4, side: 1.2, word, ...more })
  }
  const rides = [...(track.rides ?? [])].sort(
    (a, b) => RARE.indexOf(a.kind) - RARE.indexOf(b.kind),
  )
  const met = new Set<string>()
  for (const r of rides) {
    if (met.has(r.kind)) continue
    met.add(r.kind)
    const word = LOOKS[('look' in r && r.look) || ''] ?? WORDS[r.kind]
    if (r.kind === 'cannon')
      add(r.s0, r.s1, word, {
        // A rocket is worth a look before it goes. High up there is only sky.
        s0: r.s0 - (r.look === 'rocket' ? 44 : 8),
        s1:
          r.s0 +
          (r.look === 'rocket' ? 30 : Math.min(72, (r.s1 - r.s0) * 0.45)),
        up: 3.4,
        side: 2.4,
        air: r,
      })
    else if (r.kind === 'mag' && r.pipe)
      add(r.s0, r.s1, word, { up: Math.min(3.6, r.pipe * 0.6), side: 0 })
    else if (r.kind === 'rail') add(r.s0, r.s1, word, { up: 6.5, side: 3 })
    else add(r.s0, r.s1, word)
  }
  for (const s of track.small ?? []) add(s.s0, s.s1, 'Toy size!', { up: 3 })
  for (const a of track.air)
    all.push({
      s0: a.s0 - 4,
      s1: Math.min(a.s0 + 64, a.s1),
      up: 6,
      side: 3,
      air: 'glide',
      word: 'Fly!',
    })
  for (const w of track.water) add(w.s0, w.s1, 'Dive!', { up: 3.2 })
  const best: Take[] = []
  const free = (t: Take) =>
    best.every((b) => t.s0 > b.s1 + 20 || t.s1 < b.s0 - 20)
  for (const t of all) if (best.length < most && free(t)) best.push(t)
  for (const { s } of track.introShots) {
    const t = { s0: s - 20, s1: s + 26, up: 6, side: 2, word: '' }
    if (best.length < most && s > 80 && free(t)) best.push(t)
  }
  // A course with few tricks still has a long road to show.
  for (const part of [0.5, 0.25, 0.75, 0.4, 0.6, 0.15, 0.85]) {
    const s = track.lapLength * part
    const t = { s0: s, s1: s + REACH, up: 6, side: 2, word: '' }
    if (best.length < most && free(t)) best.push(t)
  }
  return best.sort((a, b) => a.s0 - b.s0)
}

const smooth = (u: number) => u * u * (3 - 2 * u)

/**
 * A look round before the race: along the best stretches as a bird flies, then
 * past the drivers on the grid.
 */
export class Flyover {
  readonly seconds: number
  private takes: Take[]
  private a: GpSample = {} as GpSample
  private b: GpSample = {} as GpSample
  private over = blankFrame()
  private pos = new T.Vector3()
  private at = new T.Vector3()
  private up = new T.Vector3()
  /** Still pictures, for whoever feels sick when a picture moves. */
  constructor(
    private track: GpTrack,
    private calm = false,
    takes?: readonly Take[],
  ) {
    this.takes = takes?.length ? [...takes] : reel(track)
    this.seconds = this.takes.length * SPAN + GRID
  }

  /** Seconds after which it looks at the grid. */
  get home() {
    return this.takes.length * SPAN
  }

  /** What one does in the stretch that shows now. */
  word(t: number) {
    return this.takes[Math.floor(t / SPAN)]?.word ?? ''
  }

  /** The number of the picture, to hear a cut. */
  cut(t: number) {
    return Math.min(this.takes.length, Math.floor(t / SPAN))
  }

  private along(s: number, out: GpSample) {
    const { lapLength } = this.track
    return sampleAt(this.track, ((s % lapLength) + lapLength) % lapLength, out)
  }

  /** Puts the lens where it is after so many seconds. */
  aim(cam: T.PerspectiveCamera, t: number, karts: readonly GpKart[]) {
    const n = this.cut(t)
    const take = this.takes[n]
    cam.up.set(0, 1, 0)
    if (take) {
      let u = (t - n * SPAN) / SPAN
      if (this.calm) u = 0.35
      const s = take.s0 + (take.s1 - take.s0) * u
      const a = this.along(s, this.a)
      const b = this.along(s + 15, this.b)
      // A sample's own normal points to the left. Up is in its frame.
      const f = frameOf(a, take.side * (1.6 - 1.2 * u), take.up, this.over)
      this.pos.set(f.x, f.y, f.z)
      this.up.set(f.ux, f.uy, f.uz).lerp(cam.up, 0.15)
      const g = frameOf(b, 0, 1.4, this.over)
      this.at.set(g.x, g.y, g.z)
      if (take.air) {
        // Whoever flies sees a level horizon, wherever the road below goes.
        this.up.copy(cam.up)
        if (take.air === 'glide') {
          // It leaves the road where the karts do, and sinks as they do.
          const start = this.along(take.s0, this.b).y
          const high = start + take.up - 5 * u * u
          this.pos.y = Math.max(this.pos.y, high)
          const far = this.along(s + 34, this.b)
          this.at.set(far.x, Math.max(far.y, this.pos.y - 7 - 5 * u), far.z)
        } else {
          this.shot(take.air, s, take.side, take.up, this.pos)
          this.shot(take.air, s + 14, 0, 1.4, this.at)
          // Any steeper, and there would be nothing in the picture but sky.
          const far = Math.hypot(this.at.x - this.pos.x, this.at.z - this.pos.z)
          const rise = T.MathUtils.clamp(
            this.at.y - this.pos.y,
            -far * STEEP,
            far * STEEP,
          )
          this.at.y = this.pos.y + rise
        }
      }
      if (this.up.lengthSq() > 0.1) cam.up.copy(this.up.normalize())
      cam.fov = 68
    } else {
      const u = this.calm
        ? 0.5
        : smooth(Math.min(1, (t - n * SPAN) / (GRID + 0.2)))
      this.grid(cam, u, karts)
    }
    cam.position.copy(this.pos)
    cam.lookAt(this.at)
    // Whoever has enough of it in the middle of a loop starts upright.
    cam.up.set(0, 1, 0)
    cam.near = 0.1
    cam.far = HORIZON
  }

  /** A place beside whoever a cannon has fired, or on the road before it. */
  private shot(
    c: Exclude<Take['air'], 'glide' | undefined>,
    s: number,
    side: number,
    up: number,
    out: T.Vector3,
  ) {
    const u = (s - c.s0) / (c.s1 - c.s0)
    const f = frameOf(this.along(s, this.a), side, up, this.over)
    out.set(f.x, f.y, f.z)
    if (u <= 0) return
    out.y = flightPlace(this.track, c, u, side, {} as GpAtPose).y + up
  }

  /** From the first one on the grid to the last one, close to their faces. */
  private grid(cam: T.PerspectiveCamera, u: number, karts: readonly GpKart[]) {
    const row = [...karts].sort((a, b) => b.wrapS - a.wrapS)
    const from = row[0]
    const to = row.at(-1)!
    const mix = (p: number, q: number) => p + (q - p) * u
    const [x, y, z] = [mix(from.x, to.x), mix(from.y, to.y), mix(from.z, to.z)]
    const { yaw } = from
    const [fx, fz] = [Math.sin(yaw), -Math.cos(yaw)]
    // Beside the row, on the outer side of whoever is nearest.
    const away = 4.6 + 1.4 * u
    const side = mix(-2.2, 2.6)
    this.pos.set(
      x + fx * away - fz * side,
      y + 1.7 + 0.5 * u,
      z + fz * away + fx * side,
    )
    this.at.set(x - fx * 1.2, y + 1.05, z - fz * 1.2)
    cam.fov = 46
  }
}
