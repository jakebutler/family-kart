import * as T from 'three'
import type { GpQuality } from '../gp'
import { beside, lease, type Lease } from '../gp/lease'
import { firstCorner, picturesCheap } from '../chip'
import { Pace } from '../gp/pace'
import { stroll } from '../gp/steps'
import { STAND_Y, STANDS } from './set'
import { type ShotName, SHOTS } from './shots'
import { type Shot, ShowWorld } from './world'

export type { ShotName }

/** Seconds that the lens takes from one place to another. */
const FLIGHT = 1.7
/** Share of the time that a computer without a graphics chip may spend here. */
const SHARE = 0.2

const asked = (name: string) => new URLSearchParams(location.search).get(name)
const calm = () =>
  typeof matchMedia === 'function' &&
  matchMedia('(prefers-reduced-motion: reduce)').matches
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - (2 - 2 * u) ** 3 / 2)

/** The room under the tree on a canvas of its own. */
export class Showroom {
  readonly cam = new T.PerspectiveCamera()
  private from: Shot = SHOTS.title
  private to: Shot = SHOTS.title
  private flown = 1
  /** Moves every picture aside, as a share of its width. */
  lean = 0
  private name: ShotName = 'title'
  private last = 0
  private free = 0
  private fine = 1
  private slow = 0
  private lost = false
  private awake = true

  private constructor(
    private canvas: HTMLCanvasElement,
    private gl: T.WebGLRenderer,
    readonly world: ShowWorld,
    private rent: Lease,
  ) {
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      e.stopPropagation()
      this.lost = true
    })
    canvas.addEventListener('webglcontextrestored', () => {
      firstCorner(gl.getContext())
      this.lost = false
      this.world.rest()
    })
  }

  /**
   * Builds it in slices. Nothing else may be built meanwhile, so it fails as
   * soon as `alive` says that somebody wants to drive. That gets true once more
   * than half is done: then it had better be finished.
   */
  static async open(
    canvas: HTMLCanvasElement,
    holiday: boolean,
    alive: (half: boolean) => boolean = () => true,
  ) {
    // It would take all of its time, and phones wait for an answer.
    if (!picturesCheap()) throw Error('No room without a graphics chip')
    const gl = new T.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
    })
    gl.autoClear = false
    const context = gl.getContext()
    firstCorner(context)
    const info = context.getExtension('WEBGL_debug_renderer_info')
    const chip = info
      ? String(context.getParameter(info.UNMASKED_RENDERER_WEBGL))
      : ''
    const tier: GpQuality = new Pace(false, asked('quality')).first(chip)
    const phone = tier === 'low'
    const world = await stroll(
      ShowWorld.paced({
        quality: tier,
        phone,
        holiday,
        reducedMotion: calm(),
      }),
      beside(() => alive(false)),
    ).catch((e) => {
      gl.dispose()
      throw e
    })
    const room = new Showroom(canvas, gl, world, lease())
    try {
      await world.warmly(
        gl,
        room.cam,
        beside(() => alive(true)),
      )
      room.rent = lease()
    } catch (e) {
      // A race may have begun meanwhile, and keeps its light.
      room.rent.drop(() => world.dispose())
      gl.dispose()
      throw e
    }
    if (phone) room.fine = 0.6
    return room
  }

  get shot() {
    return this.name
  }

  /** Flies to another place, or is there at once. */
  go(name: ShotName, now = false) {
    if (name === this.name && !now) return
    this.from = now ? SHOTS[name] : this.now()
    this.to = SHOTS[name]
    this.flown = now || calm() ? 1 : 0
    this.name = name
  }

  /** The end of a cup. See `ShowWorld.prize`. */
  prize(...[table, auto]: Parameters<ShowWorld['prize']>) {
    this.world.prize(table, auto)
    if (table) this.go('steps', true)
  }

  /** Lets third, second or first place drop onto its step. */
  reveal(place: number) {
    this.world.gala?.reveal(place)
  }

  private now(): Shot {
    const u = ease(Math.min(1, this.flown))
    const { from: a, to: b } = this
    const mix = (p: number, q: number) => p + (q - p) * u
    const three = (
      p: readonly [number, number, number],
      q: readonly [number, number, number],
    ) => p.map((v, i) => mix(v, q[i])) as [number, number, number]
    return {
      from: three(a.from, b.from),
      to: three(a.to, b.to),
      fov: mix(a.fov, b.fov),
      focus: mix(a.focus, b.focus),
      soft: mix(a.soft, b.soft),
      slide: mix(a.slide ?? 0, b.slide ?? 0),
    }
  }

  /** Moves on and draws. Call it for each frame of the screen. */
  frame(now: number) {
    if (this.lost || !this.awake) return false
    // A computer that draws slowly must still answer phones.
    if (now < this.free) return false
    const ms = this.last ? Math.min(100, now - this.last) : 16
    this.last = now
    this.rent.claim()
    this.flown = Math.min(1, this.flown + ms / 1000 / FLIGHT)
    const w = Math.max(1, this.canvas.clientWidth || innerWidth)
    const h = Math.max(1, this.canvas.clientHeight || innerHeight)
    const { world, gl, cam } = this
    const film = world.filmed
    const sharp = Math.min(devicePixelRatio, 1920 / w, 1.5)
    const scale = film ? sharp : sharp * this.fine
    const [pw, ph] = [Math.round(w * scale), Math.round(h * scale)]
    if (this.canvas.width !== pw || this.canvas.height !== ph)
      gl.setSize(pw, ph, false)
    world.fineness = film ? this.fine : 1
    const from = performance.now()
    for (let left = ms; left > 0; left -= 34) world.play(Math.min(34, left))
    if (world.gala) this.go(world.gala.shot())
    const s = this.now()
    // Beside a table there is only half the width for all three steps. A
    // flight begins where `now` says, so this may not be a part of it.
    s.fov *= 1 + Math.abs(this.lean) * 2
    s.slide = (s.slide ?? 0) + this.lean
    if (!calm()) {
      // A hand that is not quite still.
      const t = now / 1000
      s.from = [
        s.from[0] + Math.sin(t * 0.21) * 0.5,
        s.from[1] + Math.sin(t * 0.27 + 1) * 0.16,
        s.from[2] + Math.sin(t * 0.13 + 2) * 0.3,
      ]
    }
    // A narrow window sees as much from side to side as a TV does.
    const aspect = w / h
    if (aspect < 16 / 9) {
      const half = Math.tan(T.MathUtils.degToRad(s.fov / 2))
      s.fov = 2 * T.MathUtils.radToDeg(Math.atan((half * 16) / 9 / aspect))
      s.fov = Math.min(80, s.fov)
    }
    gl.setScissorTest(false)
    gl.clear()
    gl.setScissorTest(true)
    world.aimAt(cam, s, aspect)
    world.draw(gl, cam, 0, 0, pw, ph)
    const cost = performance.now() - from
    this.free = cost > 40 ? performance.now() + cost * (1 / SHARE - 1) : 0
    this.pace(ms)
    return true
  }

  /** Gives up pixels while frames come late. */
  private pace(ms: number) {
    this.slow += ((ms > 24 ? 1 : 0) - this.slow) * 0.03
    if (this.slow > 0.6 && this.fine > 0.5 && this.world.filmed) {
      this.fine -= 0.14
      this.slow = 0
    }
  }

  /** Where the foot of a turntable shows, as shares of the picture. */
  spot(seat: number) {
    const { x, z } = STANDS[seat]
    const v = new T.Vector3(x, STAND_Y - 0.4, z + 1.9).project(this.cam)
    return { x: v.x / 2 + 0.5, y: 0.5 - v.y / 2 }
  }

  /** A course is about to be built or drawn: take no more room than needed. */
  rest() {
    if (!this.awake) return
    this.awake = false
    this.world.rest()
  }
  wake() {
    this.awake = true
    this.last = 0
  }
}
