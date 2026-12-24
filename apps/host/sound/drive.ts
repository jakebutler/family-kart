import type { ArenaDef } from '../../../packages/battle/types'
import type { RideOf } from '../../../packages/gp/rides/types'
import type { GpKart, GpTrack } from '../../../packages/gp/types'
import { flickerOf, type GpGravity } from '../../../packages/gp/rides/gravity'
import type { Race } from '../../../packages/sim'
import { driverOf } from '../../../packages/contracts/crew'
import { drivers } from '../../../packages/contracts/drivers'
import { early, humOf, startOf, voicesOf } from '../gp-sounds'
import { COAST, type Motor, SPEEDS } from './motors'
import { type Ear, soundIds, type Stage } from './play'
import type { SoundName } from './recipes'
import type { Id } from './render'
import { airOf, airsOf, everywhere, greetingOf, local, strays } from './scenery'
import { type Juice, Sights } from './sights'
import type { Place } from './spaces'

// Everything that sounds for as long as a kart drives: its engine, its tyres,
// the wind, what it rides on, and the air of the place it is in.

const { min, max, abs, hypot, sin, log } = Math

/** The engine under each driver, by the driver's key. */
const engines: Record<string, Motor> = {
  blaze: 'racer',
  skye: 'buzz',
  bruno: 'rumble',
  moss: 'growl',
  otto: 'racer',
  clementine: 'putt',
  mochi: 'buzz',
  jojo: 'cruise',
  gil: 'prop',
  sage: 'racer',
}
export const motorOf = (race: Race, seat: number): Motor =>
  engines[drivers[driverOf(race.looks?.[seat] ?? seat * 10)]?.key ?? ''] ??
  (['racer', 'buzz', 'rumble', 'growl'] as const)[seat % 4]

export const motorIds = (race: Race): Id[] =>
  race.karts.flatMap((k) =>
    [0, 1, 2, COAST].map((i): Id => `motor/${motorOf(race, k.seat)}/${i}`),
  )

/** Top speeds of the gears, as shares of the top speed of the kart. */
const GEARS = [0.2, 0.37, 0.56, 0.78, 1.02]
/** Metres a second that count as flat out. */
const TOP = 23.4

/** The gearbox and the pedal of one kart, worked out from how it moves. */
export class Gearbox {
  gear = 0
  /** 0 idle to 1 the red line, and past it on a boost. */
  revs = 0.1
  /** 0 coasting to 1 flat out. */
  load = 0
  private shift = 0
  private speed = 0
  /** `aloft`: the wheels turn freely. `gas` is only known on the grid. */
  step(speed: number, dt: number, aloft: boolean, boost: boolean, gas = false) {
    const pace = speed / TOP
    const push = (speed - this.speed) / max(dt, 1e-3)
    this.speed = speed
    if (this.shift > 0) this.shift -= dt
    if (!aloft) {
      if (this.gear < GEARS.length - 1 && pace > GEARS[this.gear]) {
        this.gear++
        this.shift = 0.11
      } else if (
        this.gear > 0 &&
        pace < GEARS[this.gear - 1] * 0.82 &&
        this.shift <= 0
      ) {
        this.gear--
        this.shift = 0.05
      }
    }
    let revs = 0.12 + 0.88 * (pace / GEARS[this.gear]) ** 0.9
    let load = min(1, max(0.12, 0.62 + push * 0.075))
    if (pace < 0.03) {
      revs = gas ? 0.8 : 0.1
      load = gas ? 0.9 : 0.2
    }
    if (aloft) {
      revs = min(1.15, revs + 0.28)
      load = 0.75
    }
    if (boost) {
      revs += 0.16
      load = 1
    }
    if (this.shift > 0) load *= 0.25
    // Engines rise faster than they fall.
    const quick = revs > this.revs ? 13 : 9
    this.revs += (revs - this.revs) * min(1, dt * quick)
    this.load += (load - this.load) * min(1, dt * 18)
    return this
  }
}

/** Four recordings that turn into one engine. */
class Engine {
  private sources: AudioBufferSourceNode[] = []
  private levels: GainNode[] = []
  private shown = [-1, -1, -1, -1]
  private pitch = 0
  private tone: BiquadFilterNode
  private volume: GainNode
  private pan: StereoPannerNode
  private side = 9
  private loud = -1
  private bright = 0
  private out: AudioNode | undefined
  constructor(
    private ctx: AudioContext,
    buffers: AudioBuffer[],
  ) {
    this.tone = ctx.createBiquadFilter()
    this.tone.type = 'lowpass'
    this.tone.Q.value = 0.3
    this.tone.frequency.value = 900
    this.volume = ctx.createGain()
    this.volume.gain.value = 0
    this.pan = ctx.createStereoPanner()
    this.tone.connect(this.volume).connect(this.pan)
    for (const buffer of buffers) {
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      const level = ctx.createGain()
      level.gain.value = 0
      source.connect(level).connect(this.tone)
      source.start(ctx.currentTime, Math.random() * buffer.duration)
      this.sources.push(source)
      this.levels.push(level)
    }
  }
  set(
    revs: number,
    load: number,
    volume: number,
    pan: number,
    pitch: number,
    out: AudioNode,
  ) {
    const now = this.ctx.currentTime
    const speed = (0.86 + 2.35 * revs) * pitch
    if (abs(speed / this.pitch - 1) > 0.004) {
      this.pitch = speed
      this.sources.forEach((s, i) =>
        s.playbackRate.setTargetAtTime(
          speed / (i === COAST ? 1.5 : SPEEDS[i]),
          now,
          0.03,
        ),
      )
      // Two neighbours share the work, so that no recording is stretched far.
      const u = log(speed)
      for (let i = 0; i < 3; i++) {
        const here = log(SPEEDS[i])
        const before = i ? log(SPEEDS[i - 1]) : -9
        const after = i < 2 ? log(SPEEDS[i + 1]) : 9
        const w =
          u < here
            ? max(0, (u - before) / (here - before))
            : max(0, (after - u) / (after - here))
        this.mix(i, sin((min(1, w) * Math.PI) / 2) * (0.35 + 0.65 * load), now)
      }
    }
    this.mix(COAST, 0.75 * (1 - load), now)
    const bright = (650 + 5200 * load * load + 2600 * revs) * pitch
    if (abs(bright / (this.bright || 1) - 1) > 0.04) {
      this.bright = bright
      this.tone.frequency.setTargetAtTime(bright, now, 0.05)
    }
    if (abs(volume - this.loud) > 0.012) {
      this.loud = volume
      this.volume.gain.setTargetAtTime(volume, now, 0.06)
    }
    if (abs(pan - this.side) > 0.03) {
      this.side = pan
      this.pan.pan.setTargetAtTime(min(1, max(-1, pan)), now, 0.06)
    }
    if (out !== this.out) {
      if (this.out) this.pan.disconnect()
      this.out = out
      this.pan.connect(out)
    }
  }
  private mix(i: number, level: number, now: number) {
    if (abs(level - this.shown[i]) < 0.02) return
    this.shown[i] = level
    this.levels[i].gain.setTargetAtTime(level, now, 0.04)
  }
  stop() {
    const now = this.ctx.currentTime
    this.volume.gain.setTargetAtTime(0, now, 0.03)
    for (const s of this.sources) s.stop(now + 0.2)
    this.sources[0].onended = () => this.pan.disconnect()
  }
}

/** Fields that some rides add to a kart. */
type Riding = GpKart & {
  ride?: number
  rideU?: number
  /** Which stretch it is the size of a toy in. */
  small?: number
}
type Course = GpTrack & {
  rides?: {
    kind: string
    look?: string
    s0: number
    s1: number
    pipe?: number
    pace?: string | number
  }[]
}
export type Sources = {
  track: () => Course | null | undefined
  /** The arena of a battle. */
  ground?: () => ArenaDef | null
  /** Is everything afloat in this room just now? */
  floats?: (room: number) => boolean
  /** Speed along the road, for karts that drive upside down. */
  pace?: (k: GpKart) => number
  /** Where every hazard is now. */
  poses?: () => {
    id: number
    x: number
    z: number
    active: boolean
    warn: number
    kind?: string
    y?: number
    ground?: number
  }[]
  /** The drops of juice in the station, as they are drawn. */
  juices?: () => readonly Juice[] | undefined
}

const floors: Record<string, SoundName> = {
  road: 'onRoad',
  boost: 'onRoad',
  dirt: 'onDirt',
  grass: 'onGrass',
  ice: 'onIce',
  water: 'onWater',
}

/** One race, heard from the pit wall and from every kart at once. */
export class Drive {
  readonly race: Race
  private stage: Stage
  private from: Sources
  private boxes = [0, 1, 2, 3].map(() => new Gearbox())
  private engines: (Engine | undefined)[] = []
  private beds = new Map<SoundName, number>()
  private last = 0
  private stray = 6
  private slow = 0
  private lively = new Map<number, boolean>()
  private humming = new Map<SoundName, { x: number; z: number }>()
  private tramp = 0
  private sights: Sights | undefined
  /** The section where each driver was a moment ago. */
  private here: (GpTrack['sections'][number] | undefined)[] = []

  constructor(stage: Stage, race: Race, from: Sources) {
    this.stage = stage
    this.race = race
    this.from = from
    stage.bank.want(raceIds(race, from.track()))
    this.last = stage.ctx.currentTime
    stage.where = (seat) => race.gp?.karts.find((k) => k.seat === seat)
  }

  update() {
    const { stage, race } = this
    const { ears, ctx } = stage
    const now = ctx.currentTime
    const dt = min(0.1, now - this.last)
    if (dt <= 0) return
    this.last = now
    stage.listen(race)
    const track = race.gp ? this.from.track() : null
    // The more engines there are, the less each may say.
    const share = 0.58 / max(1, ears.length) ** 0.35
    this.beds.clear()
    for (const k of race.karts) {
      const g = race.gp?.karts.find((g) => g.seat === k.seat)
      const ear = ears.find((e) => e.seat === k.seat)
      const x = g?.x ?? k.x
      const z = g?.z ?? -k.s
      const speed = g ? (this.from.pace?.(g) ?? hypot(g.vx, g.vz)) : k.v * 1.38
      if (k.retired || (race.done && !ear)) {
        this.engine(k.seat)?.set(0.1, 0, 0, 0, 1, stage.mixer.nobody.motor)
        continue
      }
      const ride = g && track?.rides?.[(g as Riding).ride ?? -1]?.kind
      const look = g ? this.look(g, track) : ''
      const mode = g?.mode ?? 'ground'
      const aloft = mode === 'air' || mode === 'glide' || mode === 'leap'
      const boost = !!g && g.boostTicks > 0
      const box = this.boxes[k.seat]
      box.step(
        speed,
        dt,
        aloft,
        boost,
        !!g?.gasOn3 && race.gp?.flow === 'countdown',
      )

      // Who hears it, from where, and does it come or go?
      let volume = share
      let pan = ear?.pan ?? 0
      let strip = ear?.strip
      let doppler = 1
      if (!ear) {
        let best: Ear | undefined
        let near = Infinity
        for (const e of ears) {
          const far = hypot(x - e.x, z - e.z)
          if (far < near) {
            near = far
            best = e
          }
        }
        volume = best ? (share * 1.1) / (1 + (near / 9) ** 2) : 0
        strip = best?.strip
        if (best && g) {
          const right =
            (x - best.x) * Math.cos(best.yaw) + (z - best.z) * sin(best.yaw)
          pan = best.pan + (right / (near + 4)) * best.wide
          const b = race.gp!.karts.find((o) => o.seat === best.seat)
          if (b && near > 1) {
            const away =
              ((g.vx - b.vx) * (x - best.x) + (g.vz - b.vz) * (z - best.z)) /
              near
            // More than nature would: a kart that passes should be heard to.
            doppler = min(1.12, max(0.88, 1 - away / 160))
          }
        }
      }
      if (mode === 'glide') volume *= 0.3
      if (mode === 'swim') volume *= 0.55
      if ((mode as string) === 'rail') volume *= 0.45
      if (mode === 'spin' || mode === 'rescue') volume *= 0.5
      if (ride === 'ball') volume *= 0.35
      if (ride === 'cannon') volume *= 0.25
      const small = (g as Riding | undefined)?.small === undefined ? 1 : 1.35
      this.engine(k.seat)?.set(
        box.revs,
        box.load,
        volume,
        pan,
        doppler * small,
        (strip ?? stage.mixer.nobody).motor,
      )
      if (ear && g) this.wheels(ear, g, speed, mode, ride, look, track)
      else if (ear) {
        stage.hold('onRoad', {
          seat: ear.seat,
          strength: 0.7 * min(1, speed / TOP),
          pitch: 7 * (speed / TOP) - 5,
        })
        this.breeze('bedTown')
      }
    }
    for (const [bed, n] of this.beds)
      stage.hold(bed, { strength: n / max(1, ears.length) })
    if (race.gp?.flow === 'race') {
      this.stroll(dt)
      if (track) this.wake(track, dt)
      else this.arena()
    }
    stage.sweep()
  }

  private breeze(bed: SoundName | undefined) {
    if (bed) this.beds.set(bed, (this.beds.get(bed) ?? 0) + 1)
  }

  /** Which kind of magnetic road, if any, is under a kart. */
  private look(g: GpKart, track: Course | null | undefined) {
    const s = g.wrapS
    const on = track?.rides?.find(
      (r): r is RideOf<'mag'> => r.kind === 'mag' && s >= r.s0 && s <= r.s1,
    )
    return on?.kind === 'mag' ? (on.look ?? (on.pipe ? 'pipe' : 'loop')) : ''
  }

  /** All that one driver hears besides the engine. */
  private wheels(
    ear: Ear,
    g: GpKart,
    speed: number,
    mode: string,
    ride: string | undefined,
    look: string,
    track: Course | null | undefined,
  ) {
    const { stage } = this
    const seat = ear.seat
    const pace = min(1.4, speed / TOP)
    const n = stage.ears.length
    // Four of everything is a lot of noise. It goes down a little for each.
    const calm = 1 / n ** 0.3
    const section = track?.sections.find((s) =>
      s.s0 <= s.s1
        ? g.wrapS >= s.s0 && g.wrapS < s.s1
        : g.wrapS >= s.s0 || g.wrapS < s.s1,
    )
    if (section && section !== this.here[seat]) {
      // The first who arrives is greeted, for whoever comes soon after as well.
      const hello = this.here[seat] && greetingOf(track!.key, section)
      this.here[seat] = section
      if (
        hello &&
        !stage.ears.some((e) => e !== ear && this.here[e.seat] === section)
      )
        stage.play(hello, { strength: 0.45 })
    }
    const air = airOf(track?.key ?? this.race.battle?.arena ?? '', section)
    const swim = mode === 'swim'
    // From a roof onto cables.
    const leaps = mode === 'air' && ride === 'rail'
    // The last balloon of a battle goes in slow motion.
    const slow = !!this.race.battle && this.race.gp?.flow === 'finish'
    let place: Place = air.place
    if (swim) place = 'under'
    else if (ride === 'ball') place = 'ball'
    else if (leaps || slow) place = 'sky'
    else if (/pipe|drain/.test(look)) place = 'pipe'
    else if (/barrel|wave/.test(look)) place = 'wave'
    stage.move(place, seat)
    this.breeze(swim ? undefined : air.bed)
    const hold = (name: SoundName, strength: number, pitch = 0) => {
      if (strength > 0.02)
        stage.hold(name, { seat, strength: strength * calm, pitch })
    }

    if (swim) hold('under', 0.9)
    else {
      const flying = mode === 'glide' || ride === 'cannon' || leaps
      hold(
        'wind',
        flying ? 0.55 + 0.5 * pace : 0.42 * max(0, pace - 0.35) ** 1.4,
        flying ? 3 * pace : 5 * pace - 4,
      )
    }
    const down =
      mode === 'ground' ||
      mode === 'spin' ||
      mode === 'squash' ||
      mode === 'bullet'
    if (down && ride !== 'ball') {
      const own = g.surface === 'road' || g.surface === 'boost'
      const floor = (own && air.floor) || floors[g.surface] || 'onRoad'
      hold(floor, 0.95 * min(1, pace * 1.2), 9 * pace - 7)
      // Rubber complains in a hard bend.
      const lean = abs(g.yawRate) * speed
      const slip = g.skid ? 1 : (g.wideTicks ?? 0) > 0 ? 0.8 : 0
      hold('skid', max(slip, min(0.3, (lean - 26) * 0.025)), 4 * pace - 3)
    }
    if (mode === 'rail') hold('grind', 0.55 + 0.45 * pace, 6 * pace - 5)
    if (ride === 'ball' && mode === 'ground')
      hold('roll', min(1, 0.25 + pace * 0.8), 10 * pace - 8)
    if (/barrel|wave/.test(look)) hold('barrel', 0.9)
    else if (
      /loop|screw|coaster/.test(look) ||
      (air.bed === 'bedPier' &&
        /lift|jojo|drop|loop|bowl|screw/.test(section?.key ?? ''))
    ) {
      hold('coaster', 0.3 + 0.6 * pace, 6 * pace - 5)
      if (look) hold('loopRush', 0.8, 5 * pace - 4)
    } else if (look) hold('loopRush', 0.6 * pace, 5 * pace - 5)
    if (section && /lift/.test(section.key)) hold('chain', 0.8)
    if (section && /re-?entry/i.test(section.key + section.name))
      hold('reentry', 0.9)
    if (place === 'space') hold('breath', 0.8)
    // Three pips, and a long one when the rocket has you.
    for (const r of track?.rides ?? [])
      if (r.kind === 'cannon' && r.pace === 'rocket') {
        const left = (r.s0 - g.wrapS) / max(6, speed)
        if (left > 1.1 && left < 1.5) stage.play('launchCount', { seat })
      }
    if (g.boostTicks > 0) hold('burn', min(0.8, 0.25 + g.boostTicks / 60))
    if (g.starTicks > 0) hold('shine', min(1, g.starTicks / 40))
    if (g.rouletteTicks > 0) hold('roulette', 0.8)
  }

  /** Now and then somebody far away. */
  private stroll(dt: number) {
    const { stage, race } = this
    this.stray -= dt
    if (this.stray > 0 || !stage.ears.length) return
    this.stray = 7 + 11 * Math.random()
    const list = strays[this.from.track()?.key ?? race.battle?.arena ?? '']
    if (list)
      stage.play(list[Math.floor(Math.random() * list.length)], {
        pan: Math.random() * 1.8 - 0.9,
        strength: 0.12,
      })
  }

  /** What goes on for a while in an arena. */
  private arena() {
    const { stage, race } = this
    const { battle } = race
    const def = this.from.ground?.()
    if (!battle || !def) return
    if (def.cat && battle.cat.mood === 'sleep') {
      // A few snores, then a while of only purring.
      if (this.last % 21 < 9)
        stage.hold('snore', { at: def.cat, strength: 1.1 })
      else stage.hold('purr', { at: def.cat, strength: 0.9 })
    }
    if (battle.slide >= 0) stage.hold('wallSlide', { strength: 0.6 })
    for (const { seat, x, z, yaw } of stage.ears) {
      const { room } = battle.drivers[seat]
      if (this.from.floats?.(room))
        stage.hold('floating', { seat, strength: 0.7 })
      let near = 16
      let pan = 0
      for (const p of def.portals) {
        const d = hypot(p.x - x, p.z - z)
        if (d > near || p.room !== room) continue
        near = d
        pan = ((p.x - x) * Math.cos(yaw) + (p.z - z) * sin(yaw)) / (d + 3)
      }
      if (near < 16)
        stage.hold('portalHum', { seat, pan, strength: 0.7 * (1 - near / 16) })
    }
  }

  /** Hazards that wake up near a driver. */
  private wake(track: Course, dt: number) {
    const { stage, race } = this
    for (const [name, at] of this.humming) stage.hold(name, { at, strength: 1 })
    this.alarm(track)
    this.sights ??= new Sights(stage, race, track, this.from.juices)
    this.sights.update()
    this.slow -= dt
    if (this.slow > 0 || !this.from.poses) return
    this.slow = 0.12
    const poses = this.from.poses()
    this.sights?.poll(poses)
    const now = stage.ctx.currentTime
    this.humming.clear()
    for (const h of track.hazards) {
      const look = h.look ?? h.kind
      const name = startOf(look, track.key)
      const hum = humOf(look)
      if (!name && !hum) continue
      const close = race.gp!.karts.some((k) => {
        if (!stage.ears.some((e) => e.seat === k.seat)) return false
        const d = abs(k.wrapS - h.s)
        return min(d, track.lapLength - d) < 70
      })
      const pose = close ? poses.find((p) => p.id === h.id) : undefined
      const on = !!pose && (pose.active || (early.test(look) && pose.warn > 0))
      if (name && on && !this.lively.get(h.id))
        stage.play(name, { at: pose, strength: 0.7 })
      if (hum && pose?.active) {
        const [sound, every] = hum
        if (!every) this.humming.set(sound, pose)
        else if (now > this.tramp) {
          this.tramp = now + every
          stage.play(sound, { at: pose, strength: 0.7 })
        }
      }
      this.lively.set(h.id, on)
    }
  }

  private alarmed = false
  /** The station warns before its gravity fails. */
  private alarm(track: Course) {
    const { tick, gp } = this.race
    let soon = false
    for (const r of track.rides ?? [])
      if (r.kind === 'gravity' && 'flicker' in r) {
        const u = flickerOf(r as GpGravity, tick, gp!.leaderLap)
        soon ||= u > 0 && u < 1
        if (!soon || this.alarmed) continue
        for (const { seat } of this.stage.ears) {
          const k = gp!.karts.find((k) => k.seat === seat)
          if (k && k.wrapS > r.s0 - 30 && k.wrapS < r.s1)
            this.stage.play('siren', { seat, strength: 0.5 })
        }
      }
    this.alarmed = soon
  }

  private engine(seat: number) {
    const had = this.engines[seat]
    if (had) return had
    const { bank, ctx } = this.stage
    const motor = motorOf(this.race, seat)
    const buffers = [0, 1, 2, COAST].map((i) => bank.get(`motor/${motor}/${i}`))
    if (!buffers.every((b) => b)) return
    return (this.engines[seat] = new Engine(ctx, buffers as AudioBuffer[]))
  }

  stop() {
    for (const e of this.engines) e?.stop()
    this.engines = []
    this.stage.stop()
  }
}

/** Every recording that this race can need, the first things first. */
export const raceIds = (race: Race, track: Course | null | undefined): Id[] => [
  ...motorIds(race),
  ...placeIds(track?.key ?? race.battle?.arena ?? '', track),
]
/** What a course or an arena needs, whoever drives there. */
export function placeIds(key: string, track?: Course | null): Id[] {
  const { sounds, places } = airsOf(key, track?.sections ?? [])
  const own = [...(local[key] ?? []), ...(strays[key] ?? [])]
  const alive = (track?.hazards ?? []).flatMap((h) =>
    voicesOf(h.look ?? h.kind, key),
  )
  return [
    ...places.map((p): Id => `clap/${p}/0`),
    ...(track?.rides?.length
      ? (['pipe', 'ball', 'wave', 'sky'].map((p) => `clap/${p}/0`) as Id[])
      : []),
    'clap/under/0',
    ...soundIds([...new Set([...everywhere, ...sounds, ...own, ...alive])]),
  ]
}
