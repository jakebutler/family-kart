import { rounded } from './dsp'
import { type Bank } from './bank'
import { type Place, roomOf } from './spaces'

/**
 * The mixing desk of one audio context.
 *
 *   every kart: effects ────────┐
 *               loops, motor ─ duck ─ muffle ─┬─────── world ┐
 *                                             └ echo ────────┤
 *   music ─ glue ─ muffle ─ duck ────────────────────────────┼ limiter ─ out
 *   menu ────────────────────────────────────────────────────┘
 *
 * Each pane of the television has a strip of its own, so that one driver can
 * be under water while the others are in the street.
 */

/** One driver's way into the mix. */
export type Strip = {
  effects: GainNode
  /** What goes on and on. Steps back for a big moment, as the engine does. */
  loops: GainNode
  motor: GainNode
  /** Where this driver is. Takes a moment to change over. */
  move: (place: Place) => void
  place: Place
}

/** How far down the music goes for a big moment, and how fast it is back. */
const DOWN = 0.03
const BACK = 0.22

export class Mixer {
  readonly ctx: BaseAudioContext
  readonly music: AudioNode
  readonly menu: GainNode
  /** One for each pane, and one for sounds that belong to nobody. */
  readonly strips: Strip[]
  readonly nobody: Strip
  private bank: Bank
  private world: GainNode
  private volume: GainNode
  private ducker: GainNode
  private veil: BiquadFilterNode
  private limiter: DynamicsCompressorNode
  /** Engines and all that goes on and on. */
  private steady: AudioParam[] = []
  private echoes = new Map<Place, { input: GainNode; ready: boolean }>()

  constructor(ctx: BaseAudioContext, bank: Bank) {
    this.ctx = ctx
    this.bank = bank
    const gain = (value: number) => {
      const node = ctx.createGain()
      node.gain.value = value
      return node
    }

    // The way out. The limiter catches what four karts and a band add up to,
    // and the last curve rounds what is too fast for it. Nothing gets past.
    this.limiter = ctx.createDynamicsCompressor()
    this.limiter.threshold.value = -9
    this.limiter.knee.value = 6
    this.limiter.ratio.value = 14
    this.limiter.attack.value = 0.002
    this.limiter.release.value = 0.14
    // Browsers turn a compressor up by themselves. Turn that back down.
    const trim = gain(MAKEUP)
    const curve = ctx.createWaveShaper()
    const points = new Float32Array(4097)
    for (let i = 0; i < points.length; i++)
      points[i] = rounded(((i - 2048) / 2048) * 2)
    curve.curve = points
    const half = gain(0.5)
    this.limiter.connect(trim).connect(half).connect(curve)
    // Between two samples a wave can go a little higher than either.
    curve.connect(gain(0.95)).connect(ctx.destination)

    this.world = gain(1)
    this.world.connect(this.limiter)
    this.menu = gain(0.9)
    this.menu.connect(this.limiter)

    // The band plays through one gentle compressor, which holds it together.
    const glue = ctx.createDynamicsCompressor()
    glue.threshold.value = -20
    glue.knee.value = 10
    glue.ratio.value = 2.5
    glue.attack.value = 0.012
    glue.release.value = 0.16
    this.veil = ctx.createBiquadFilter()
    this.veil.frequency.value = OPEN
    this.veil.Q.value = 0
    this.ducker = gain(1)
    this.volume = gain(MUSIC)
    const even = gain(GLUE)
    glue
      .connect(even)
      .connect(this.veil)
      .connect(this.ducker)
      .connect(this.volume)
      .connect(this.limiter)
    this.music = glue

    this.strips = [0, 1, 2, 3].map(() => this.strip())
    this.nobody = this.strip()
  }

  private strip(): Strip {
    const { ctx } = this
    const gain = (value: number) => {
      const node = ctx.createGain()
      node.gain.value = value
      return node
    }
    const effects = ctx.createGain()
    const motor = ctx.createGain()
    const loops = gain(1)
    const road = gain(1)
    this.steady.push(loops.gain, road.gain)
    const muffle = ctx.createBiquadFilter()
    muffle.frequency.value = OPEN
    muffle.Q.value = 0
    effects.connect(muffle)
    loops.connect(effects)
    motor.connect(road).connect(muffle)
    const air = gain(1)
    muffle.connect(air).connect(this.world)
    const sends = new Map<Place, GainNode>()
    const send = (place: Place) => {
      let node = sends.get(place)
      if (!node) {
        node = ctx.createGain()
        node.gain.value = 0
        muffle.connect(node).connect(this.echo(place))
        sends.set(place, node)
      }
      return node.gain
    }
    const strip: Strip = {
      effects,
      loops,
      motor,
      place: 'open',
      move: (place) => {
        if (strip.place === place) return
        const now = ctx.currentTime
        send(strip.place).setTargetAtTime(0, now, 0.12)
        send(place).setTargetAtTime(roomOf(place).wet * 1.6, now, 0.12)
        muffle.frequency.setTargetAtTime(
          roomOf(place).muffle ?? OPEN,
          now,
          0.08,
        )
        air.gain.setTargetAtTime(roomOf(place).air ?? 1, now, 0.1)
        strip.place = place
      },
    }
    send('open').value = roomOf('open').wet * 1.6
    return strip
  }

  private echo(place: Place) {
    let e = this.echoes.get(place)
    if (!e) {
      e = { input: this.ctx.createGain(), ready: false }
      this.echoes.set(place, e)
    }
    return e.input
  }
  /** Echoes come into being when the recordings of their places are there. */
  settle() {
    for (const [place, e] of this.echoes) {
      if (e.ready) continue
      const clap = this.bank.get(`clap/${place}/0`)
      if (!clap) continue
      const hall = this.ctx.createConvolver()
      hall.normalize = false
      hall.buffer = clap
      e.input.connect(hall).connect(this.world)
      e.ready = true
      return
    }
  }

  /** Four drivers have four times as much to say, so each is a bit quieter. */
  share(drivers: number) {
    for (const { effects } of this.strips)
      effects.gain.setTargetAtTime(
        1 / Math.max(1, drivers) ** 0.34,
        this.ctx.currentTime,
        0.05,
      )
  }

  private until = 0
  private depth = 1
  /** Makes room for something. `left` is how much of the music stays. */
  duck(left: number, hold = 0.12) {
    const now = this.ctx.currentTime
    // A smaller moment does not cut a big one short.
    if (now < this.until && left > this.depth) return
    this.until = now + hold
    this.depth = left
    const { gain } = this.ducker
    gain.cancelScheduledValues(now)
    gain.setTargetAtTime(left, now, DOWN)
    gain.setTargetAtTime(1, now + hold + DOWN * 2, BACK)
    if (left > 0.6) return
    // For the fanfares even the engines hold their breath.
    for (const param of this.steady) {
      param.cancelScheduledValues(now)
      param.setTargetAtTime(0.4 + 0.6 * left, now, DOWN)
      param.setTargetAtTime(1, now + hold + DOWN * 2, BACK)
    }
  }
  /** Is this one of the moments that everybody should hear? */
  get solemn() {
    return this.depth < 0.35 && this.ctx.currentTime < this.until
  }
  private heard = OPEN
  /** Dulls the music when everybody is under water or out in space. */
  drown(hz = OPEN) {
    if (Math.abs(hz - this.heard) < 40) return
    this.heard = hz
    this.veil.frequency.setTargetAtTime(hz, this.ctx.currentTime, 0.12)
  }
  /** 0 to 1 each, for settings. */
  levels(music: number, world: number) {
    const now = this.ctx.currentTime
    this.volume.gain.setTargetAtTime(MUSIC * music, now, 0.05)
    this.world.gain.setTargetAtTime(world, now, 0.05)
    this.menu.gain.setTargetAtTime(0.9 * world, now, 0.05)
  }
  /** How hard the limiter works, in dB. For tests. */
  get squeezed() {
    return this.limiter.reduction
  }
}

/** Filters that let everything through. */
const OPEN = 20000
const MUSIC = 1.12
/** Measured: these take away what the two compressors add by themselves. */
const MAKEUP = 0.638
const GLUE = 0.537
