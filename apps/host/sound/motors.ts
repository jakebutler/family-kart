import { Filter, Tape, TAU } from './dsp'

// Every kart has an engine of its own: how many cylinders, how unevenly they
// fire, how long the exhaust is, what the body rattles like. Each is recorded
// at three speeds and, for when the driver lets go, coasting.

type Engine = {
  /** Beats a second at the lowest of the three speeds. */
  hz: number
  /** How strong and how late each beat of one round is. */
  beats: readonly (readonly [strength: number, late: number])[]
  /** Length of the exhaust in milliseconds, there and back. */
  pipe: number
  /** What the body and the box round the engine answer to. */
  body: readonly (readonly [hz: number, q: number, level: number])[]
  /** Sharpness of each beat, 0 a thud, 1 a crack. */
  edge: number
  /** Breath of the carburettor. */
  air: number
  /** Whine of the gears: teeth for each beat, and how loud. */
  gear: readonly [teeth: number, level: number]
  grit: number
}
export const motors = {
  // The fox: a clean racing single, a little cheeky.
  racer: {
    hz: 52,
    beats: [
      [1, 0],
      [0.86, 0.02],
    ],
    pipe: 6.1,
    body: [
      [230, 2.2, 0.9],
      [640, 2.4, 0.8],
      [1500, 2, 0.6],
      [2900, 2, 0.35],
    ],
    edge: 0.6,
    air: 0.35,
    gear: [6.5, 0.05],
    grit: 1.5,
  },
  // The rabbit's little two-stroke: high, dry and in a hurry.
  buzz: {
    hz: 74,
    beats: [[1, 0]],
    pipe: 3.6,
    body: [
      [420, 2.4, 0.8],
      [1050, 2.4, 1],
      [2350, 2, 0.7],
      [4300, 2, 0.4],
    ],
    edge: 0.85,
    air: 0.28,
    gear: [4.5, 0.03],
    grit: 1.9,
  },
  // The bear's two big cylinders, which never agree.
  rumble: {
    hz: 39,
    beats: [
      [1, 0],
      [0.8, 0.24],
      [0.95, 0.02],
      [0.72, 0.2],
    ],
    pipe: 9.5,
    body: [
      [120, 1.8, 1.1],
      [330, 2.2, 0.9],
      [820, 2, 0.5],
      [1900, 2, 0.25],
    ],
    edge: 0.35,
    air: 0.4,
    gear: [9.5, 0.03],
    grit: 1.7,
  },
  // The dragon's: something in there breathes fire.
  growl: {
    hz: 47,
    beats: [
      [1, 0],
      [0.9, 0.08],
      [0.7, -0.06],
    ],
    pipe: 7.6,
    body: [
      [180, 2, 0.9],
      [520, 3, 1],
      [1240, 3, 0.7],
      [2500, 2, 0.35],
    ],
    edge: 0.5,
    air: 0.55,
    gear: [7.5, 0.06],
    grit: 2.4,
  },
  // Lawn mower, tractor, fruit cart.
  putt: {
    hz: 34,
    beats: [
      [1, 0],
      [0.5, 0.12],
    ],
    pipe: 5,
    body: [
      [210, 3, 1],
      [560, 3, 0.7],
      [1300, 2, 0.6],
      [3400, 2, 0.4],
    ],
    edge: 0.7,
    air: 0.3,
    gear: [11.5, 0.04],
    grit: 1.6,
  },
  // A soft old six for a very large passenger.
  cruise: {
    hz: 58,
    beats: [
      [1, 0],
      [0.92, 0.03],
      [0.97, -0.02],
      [0.9, 0.04],
    ],
    pipe: 8.4,
    body: [
      [160, 1.6, 1],
      [400, 2, 0.6],
      [900, 2, 0.35],
    ],
    edge: 0.2,
    air: 0.5,
    gear: [5.5, 0.03],
    grit: 1.1,
  },
  // Half propeller, half paper.
  prop: {
    hz: 62,
    beats: [
      [1, 0],
      [0.75, 0.05],
      [0.88, 0],
    ],
    pipe: 4.4,
    body: [
      [300, 3, 0.8],
      [760, 3, 0.9],
      [1750, 2.4, 0.6],
      [3300, 2, 0.4],
    ],
    edge: 0.55,
    air: 0.7,
    gear: [3.5, 0.07],
    grit: 1.4,
  },
} satisfies Record<string, Engine>
export type Motor = keyof typeof motors

/** Beats a second of each recording, over the lowest. The last one coasts. */
export const SPEEDS = [1, 1.72, 2.9]
export const COAST = 3
const RATE = 32000

/** One endless turn of an engine. Take 0 to 2 are under load, 3 is not. */
export function motorLoop(name: Motor, take: number) {
  const m: Engine = motors[name]
  const coast = take === COAST
  const speed = coast ? 1.5 : SPEEDS[take]
  const hz = m.hz * speed
  // Whole rounds only, so that the end meets the beginning.
  const rounds = Math.max(4, Math.round((hz * 0.9) / m.beats.length))
  const beats = rounds * m.beats.length
  const seconds = beats / hz
  const n = Math.round(seconds * RATE)
  const t = new Tape(seconds, false, RATE, 31 + take)
  const { roll } = t
  const power = Array.from({ length: beats }, (_, i) => {
    const [strength, late] = m.beats[i % m.beats.length]
    // No two explosions are alike, least of all without gas.
    const miss = coast ? (roll() < 0.3 ? 0.25 : 0.75) : 1
    return {
      at: ((i + late + 0.02 * roll.side()) / hz) * RATE,
      strength: strength * miss * (1 - (coast ? 0.35 : 0.13) * roll()),
    }
  })
  const raw = new Float32Array(n)
  const breath = new Float32Array(n)
  const wide = (0.0011 - 0.0006 * m.edge) * RATE * (coast ? 1.6 : 1)
  for (const { at, strength } of power)
    for (let i = 0; i < wide * 9; i++) {
      const u = i / wide
      const j = (((Math.round(at) + i) % n) + n) % n
      // A push, and the pull that follows it.
      raw[j] +=
        strength *
        (u * Math.exp(1 - u) - 0.42 * u * Math.exp((1 - u) * 0.36) * 0.36)
      breath[j] += strength * Math.exp(-u * 0.45)
    }
  // Twice round: the first turn fills the pipe, the second is kept.
  const out = t.left
  const long = Math.max(8, Math.round((m.pipe / 1000) * RATE))
  const pipe = new Float32Array(long)
  let w = 0
  let dull = 0
  const body = m.body.map(([f, q]) => new Filter(RATE, f, q))
  const intake = new Filter(RATE, 900 + 500 * speed, 1.1)
  const hiss = new Filter(RATE, 3600, 0.8)
  let gear = 0
  const teeth = Math.round(m.gear[0] * beats) / seconds
  const noise = new Float32Array(n).map(() => roll.side())
  for (let turn = 0; turn < 2; turn++)
    for (let i = 0; i < n; i++) {
      dull += 0.45 * (pipe[w] - dull)
      const x = raw[i] - dull * 0.52
      pipe[w] = x
      w = (w + 1) % long
      let y = x * 0.55
      for (let b = 0; b < body.length; b++)
        y += (body[b].run(x).band / m.body[b][1]) * m.body[b][2] * 1.5
      const suck = breath[i] * noise[i]
      y +=
        intake.run(suck).band * m.air * (coast ? 0.35 : 1.1) +
        hiss.run(suck).band * m.air * m.edge * 0.5
      gear = Math.sin((TAU * teeth * i) / RATE)
      y += gear * m.gear[1] * (coast ? 1.6 : 1)
      if (turn) out[i] = Math.tanh(y * m.grit * 0.55)
    }
  // All engines are equally loud here; the driver decides the rest.
  let sum = 0
  for (const x of out) sum += x * x
  const gain = 0.1 / Math.sqrt(sum / n || 1)
  for (let i = 0; i < n; i++) out[i] *= gain
  return { channels: [out], rate: RATE }
}
