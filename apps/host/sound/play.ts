import type { Race } from '../../../packages/sim'
import { Bank } from './bank'
import { Mixer, type Strip } from './mixer'
import { type Recipe, recipes, type SoundName, soundNames } from './recipes'
import type { Id } from './render'
import { type Place, roomOf } from './spaces'

export type { SoundName } from './recipes'
export type { Place } from './spaces'

/** Where a sound comes from, how hard it hits and how high it is. */
export type Cue = {
  /** Whose kart. Heard from that pane, or from far off if a computer drives. */
  seat?: number
  /** A place on the course instead, in metres. */
  at?: { x: number; z: number }
  /** -1 left to 1 right, within the pane. */
  pan?: number
  /** 0 a touch, 1 as hard as it gets. */
  strength?: number
  /** Semitones up or down. */
  pitch?: number
  /** Seconds from now. */
  delay?: number
  /** Which take, if it matters: for `driver` the number of the driver. */
  take?: number
}

/** Somebody who listens: a driver with a part of the screen. */
export type Ear = {
  seat: number
  x: number
  z: number
  yaw: number
  pan: number
  strip: Strip
  /** How wide this pane is on the television. */
  wide: number
}
type Loop = {
  source: AudioBufferSourceNode
  gain: GainNode
  pan: StereoPannerNode
  level: number
  rate: number
  side: number
  seen: number
  out: AudioNode
}

/** No more than this many short sounds at once. */
const VOICES = 40
/** A loop that nobody asks for any more goes out after this many seconds. */
const PATIENCE = 0.16
/** At this many metres a sound is half as loud. */
const NEAR = 13

/** One audio context with its desk, its recordings and all that plays. */
export class Stage {
  readonly ctx: AudioContext
  readonly bank: Bank
  readonly mixer: Mixer
  readonly ears: Ear[] = []
  /** Semitones that the music is above C: tuned sounds follow it. */
  key = 0
  private loops = new Map<string, Loop>()
  /** How much each sound that plays now matters. */
  private voices = new Map<AudioBufferSourceNode, number>()
  private recent = new Map<string, number>()
  private takes = new Map<SoundName, number>()

  constructor(ctx: AudioContext, bank: Bank) {
    this.ctx = ctx
    this.bank = bank
    this.mixer = new Mixer(ctx, this.bank)
  }

  /** Who listens from where. Called for every frame of a race. */
  listen(race: Race | null) {
    const { ears } = this
    if (!race) {
      ears.length = 0
      return
    }
    let n = 0
    for (const k of race.karts)
      if ((!k.retired || race.battle) && !race.cpu?.includes(k.seat)) {
        // Whoever is out of a battle hears what they watch.
        const at = race.focus?.[k.seat] ?? k.seat
        const g = race.gp?.karts.find((g) => g.seat === at)
        const ear = (ears[n] ??= {} as Ear)
        ear.seat = k.seat
        ear.x = g?.x ?? k.x
        ear.z = g?.z ?? -k.s
        ear.yaw = g?.yaw ?? 0
        ear.strip = this.mixer.strips[n % 4]
        n++
      }
    if (ears.length !== Math.min(n, 4)) this.mixer.share(n)
    ears.length = Math.min(n, 4)
    for (const [i, ear] of ears.entries()) {
      ear.pan = ears.length === 1 ? 0 : i % 2 ? 0.55 : -0.55
      ear.wide = ears.length === 1 ? 0.85 : 0.4
    }
  }

  private spot = { strip: null as unknown as Strip, pan: 0, gain: 1 }
  /** Works out through which strip a cue is heard, how loud and from where. */
  private find(o: Cue, x?: number, z?: number) {
    const { ears, spot } = this
    const own =
      o.seat === undefined ? undefined : ears.find((e) => e.seat === o.seat)
    if (own) {
      spot.strip = own.strip
      spot.pan = own.pan + (o.pan ?? 0) * own.wide
      spot.gain = 1
      return spot
    }
    x ??= o.at?.x
    z ??= o.at?.z
    if (x === undefined || z === undefined || !ears.length) {
      // A computer driver of whom nothing is known, or everybody.
      spot.strip = this.mixer.nobody
      spot.pan = (o.pan ?? 0) * 0.85
      spot.gain = o.seat !== undefined && o.seat >= 0 && ears.length ? 0.4 : 1
      return spot
    }
    let best = ears[0]
    let near = Infinity
    for (const e of ears) {
      const d = Math.hypot(x - e.x, z - e.z)
      if (d < near) {
        near = d
        best = e
      }
    }
    const right =
      (x - best.x) * Math.cos(best.yaw) + (z - best.z) * Math.sin(best.yaw)
    spot.strip = best.strip
    spot.pan = best.pan + (right / (near + 5)) * best.wide
    spot.gain = 1 / (1 + (near / NEAR) ** 2)
    return spot
  }
  /** Where the kart of a seat is, from the race that is being heard. */
  where: (seat: number) => { x: number; z: number } | undefined = () =>
    undefined

  play(name: SoundName, o: Cue = {}) {
    const recipe = recipes[name] as Recipe | undefined
    // The show may ask for something that nobody has recorded.
    if (!recipe) return
    if (recipe.loop) return this.hold(name, o)
    const { ctx, bank } = this
    if (ctx.state === 'closed') return
    const all = recipe.takes ?? 1
    const take = (o.take ?? this.takes.get(name) ?? 0) % all
    const id: Id = `sound/${name}/${take}`
    const buffer = bank.get(id)
    if (!buffer) return
    const now = ctx.currentTime
    const start = now + 0.004 + (o.delay ?? 0)
    const key = name + (o.seat ?? '')
    const again = start - (this.recent.get(key) ?? -9)
    if (again < (recipe.gap ?? 0.05)) return
    const place = o.seat === undefined ? undefined : this.where(o.seat)
    const spot = this.find(o, o.at?.x ?? place?.x, o.at?.z ?? place?.z)
    const strength = Math.min(1, Math.max(0, o.strength ?? 0.8))
    let gain = spot.gain * (0.3 + 0.7 * strength) * 1.12
    // Whoever knocks against the same wall time after time is heard less.
    if (again < 0.5 && !recipe.tuned && !recipe.steps) gain *= 0.4 + 1.2 * again
    if (gain < 0.05) return
    // Four karts often do the same thing together. The same wave four times
    // over would be four times as loud.
    const since = start - (this.recent.get(name) ?? -9)
    if (Math.abs(since) < 0.07) gain *= 0.6
    if (!recipe.steps) gain *= this.familiar(name, now)
    if (this.mixer.solemn && !recipe.duck) gain *= 0.6
    const weight = gain * 10 ** (recipe.loud / 20) * (recipe.duck ? 3 : 1)
    if (this.voices.size >= VOICES && !this.yield(weight)) return
    this.recent.set(key, start)
    this.recent.set(name, start)
    this.takes.set(name, (take + 1) % all)

    const source = ctx.createBufferSource()
    source.buffer = buffer
    // A little different every time, and a heavy blow is a little lower.
    const own = recipe.tuned
      ? this.key > 6
        ? this.key - 12
        : this.key
      : (Math.random() - 0.5) * 0.7 + (0.8 - strength) * 1.4
    source.playbackRate.value = 2 ** ((own + (o.pitch ?? 0)) / 12)
    const level = ctx.createGain()
    level.gain.value = gain
    const pan = ctx.createStereoPanner()
    pan.pan.value = Math.min(1, Math.max(-1, spot.pan))
    source.connect(level).connect(pan)
    pan.connect(recipe.bus === 'menu' ? this.mixer.menu : spot.strip.effects)
    this.voices.set(source, weight)
    source.onended = () => {
      this.voices.delete(source)
      pan.disconnect()
    }
    source.start(start)
    if (recipe.duck && spot.gain > 0.5)
      this.mixer.duck(
        1 - (1 - recipe.duck) * strength,
        Math.min(1.8, recipe.seconds * 0.4),
      )
  }

  private heard = new Map<SoundName, { n: number; at: number }>()
  /** The tenth coin in a row needs to say less than the first. */
  private familiar(name: SoundName, now: number) {
    const had = this.heard.get(name) ?? { n: 0, at: now }
    const n = had.n * Math.exp((had.at - now) / 12)
    had.n = n + 1
    had.at = now
    this.heard.set(name, had)
    return Math.max(0.55, 1 - 0.07 * n)
  }

  /** Too much at once: the least of all goes, if it is less than this. */
  private yield(weight: number) {
    let least: AudioBufferSourceNode | undefined
    let low = weight
    for (const [voice, w] of this.voices)
      if (w < low) {
        low = w
        least = voice
      }
    if (!least) return false
    this.voices.delete(least)
    least.stop()
    return true
  }

  /**
   * Keeps a loop going for one more moment. Call it for as long as the thing
   * lasts, as often as you like; it fades out when the calls stop.
   */
  hold(name: SoundName, o: Cue = {}) {
    const recipe = recipes[name]
    const { ctx } = this
    if (ctx.state === 'closed') return
    const key = name + '/' + (o.seat ?? (o.at ? 'at' : ''))
    const place = o.seat === undefined ? undefined : this.where(o.seat)
    const spot = this.find(o, o.at?.x ?? place?.x, o.at?.z ?? place?.z)
    const level = spot.gain * Math.min(1.5, Math.max(0, o.strength ?? 0.8))
    const rate =
      2 ** (((o.pitch ?? 0) + (recipe.tuned ? this.key % 12 : 0)) / 12)
    const now = ctx.currentTime
    let loop = this.loops.get(key)
    if (!loop) {
      if (level < 0.02) return
      const buffer = this.bank.get(`sound/${name}/0`)
      if (!buffer) return
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.playbackRate.value = rate
      const gain = ctx.createGain()
      gain.gain.value = 0
      const pan = ctx.createStereoPanner()
      pan.pan.value = Math.min(1, Math.max(-1, spot.pan))
      const out = spot.strip.loops
      source.connect(gain).connect(pan).connect(out)
      // Two of the same must not run in step.
      source.start(now, Math.random() * buffer.duration)
      loop = {
        source,
        gain,
        pan,
        level: 0,
        rate,
        side: spot.pan,
        seen: now,
        out,
      }
      this.loops.set(key, loop)
    }
    loop.seen = now
    if (Math.abs(level - loop.level) > 0.015 + loop.level * 0.03) {
      loop.level = level
      loop.gain.gain.setTargetAtTime(level, now, 0.05)
    }
    if (Math.abs(rate / loop.rate - 1) > 0.006) {
      loop.rate = rate
      loop.source.playbackRate.setTargetAtTime(rate, now, 0.05)
    }
    if (Math.abs(spot.pan - loop.side) > 0.04) {
      loop.side = spot.pan
      loop.pan.pan.setTargetAtTime(spot.pan, now, 0.06)
    }
    if (spot.strip.loops !== loop.out) {
      loop.pan.disconnect()
      loop.out = spot.strip.loops
      loop.pan.connect(loop.out)
    }
  }

  /** Lets go of loops that nobody holds. */
  sweep() {
    const now = this.ctx.currentTime
    for (const [key, loop] of this.loops)
      if (now - loop.seen > PATIENCE) {
        this.loops.delete(key)
        loop.gain.gain.setTargetAtTime(0, now, 0.05)
        loop.source.stop(now + 0.35)
        loop.source.onended = () => loop.pan.disconnect()
      }
    this.mixer.settle()
  }

  /** Changes the echo round one driver, or round everybody. */
  move(place: Place, seat?: number) {
    for (const ear of this.ears)
      if (seat === undefined || ear.seat === seat) ear.strip.move(place)
    if (seat === undefined || this.ears.length === 1)
      this.mixer.nobody.move(place)
    // The music follows when most of the drivers are there.
    let sum = 0
    for (const ear of this.ears)
      sum += Math.log2(roomOf(ear.strip.place).music ?? 20000)
    this.mixer.drown(
      this.ears.length ? 2 ** (sum / this.ears.length) : undefined,
    )
  }

  /** Silence, at once. */
  stop() {
    const now = this.ctx.currentTime
    for (const loop of this.loops.values()) loop.source.stop(now + 0.02)
    for (const loop of this.loops.values())
      loop.gain.gain.setTargetAtTime(0, now, 0.005)
    this.loops.clear()
    for (const voice of this.voices.keys()) voice.stop(now + 0.02)
  }
  get busy() {
    return { loops: this.loops.size, voices: this.voices.size }
  }
}

/** Everything a short list of sounds needs, all takes of it. */
export const soundIds = (names: readonly SoundName[]): Id[] =>
  names.flatMap((name) =>
    Array.from(
      { length: recipes[name].takes ?? 1 },
      (_, i): Id => `sound/${name}/${i}`,
    ),
  )
export { soundNames }

let stage: Stage | undefined
let early: Bank | undefined
/** The desk of this context. Made on first use. */
export function stageOf(ctx: AudioContext, studio = true) {
  if (stage?.ctx !== ctx) {
    early?.open(ctx)
    stage = new Stage(ctx, early ?? new Bank(ctx, studio))
    early = undefined
  }
  return stage
}
/**
 * Records these before anybody has touched the page, when there may be no
 * sound yet, so that the first touch is answered at once.
 */
export function recordEarly(ids: readonly Id[]) {
  if (stage || typeof Worker === 'undefined' || !window.AudioContext) return
  early ??= new Bank()
  early.want(ids)
}

/**
 * Plays any sound of the game, from anywhere in the host:
 *
 *     play('batCrack', { seat: 2, strength: 1 })
 *     play('gull', { at: { x, z } })
 *
 * Long sounds, such as `grind` or `purr`, go on for as long as you call this
 * every frame, and fade out by themselves. Silent until somebody has touched
 * the page, and while the sound is off.
 */
export function play(name: SoundName, cue?: Cue) {
  if (audible && stage) stage.play(name, cue)
}
let audible = true
/** The switch in the corner of the screen. */
export function setAudible(on: boolean) {
  audible = on
  if (!on) stage?.stop()
}
