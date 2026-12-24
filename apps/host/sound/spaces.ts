import { dice, Filter } from './dsp'

/** What the walls around a driver do to every sound. */
type Room = {
  /** Seconds until an echo has died away. 0 has none at all. */
  tail: number
  /** Metres to the walls: when the first echoes come back. */
  walls: number
  /** How much of the high end the walls swallow, 0 to 1. */
  soft: number
  /** How much echo there is next to the sound itself. */
  wet: number
  /** Part of every sound that arrives at all. */
  air?: number
  /** Nothing above this frequency gets through, and the same for the music. */
  muffle?: number
  music?: number
}
export const rooms = {
  open: { tail: 0.5, walls: 14, soft: 0.75, wet: 0.07 },
  // Houses on both sides.
  street: { tail: 0.7, walls: 7, soft: 0.5, wet: 0.16 },
  // A valley with a waterfall: one long answer from the other side.
  valley: { tail: 1.5, walls: 34, soft: 0.65, wet: 0.15 },
  room: { tail: 0.42, walls: 3, soft: 0.7, wet: 0.2 },
  cabin: { tail: 0.32, walls: 1.5, soft: 0.75, wet: 0.26, music: 7000 },
  hall: { tail: 1.7, walls: 11, soft: 0.4, wet: 0.36 },
  stadium: { tail: 1.9, walls: 26, soft: 0.6, wet: 0.24 },
  tunnel: { tail: 1.5, walls: 3.5, soft: 0.3, wet: 0.5, music: 8500 },
  pipe: { tail: 1.1, walls: 1.6, soft: 0.2, wet: 0.62, music: 6000 },
  // Inside the barrel, water all round.
  wave: {
    tail: 1.2,
    walls: 4,
    soft: 0.55,
    wet: 0.5,
    muffle: 7500,
    music: 5000,
  },
  // A leap from a roof. The band holds its breath as well.
  sky: { tail: 0.8, walls: 40, soft: 0.8, wet: 0.06, air: 0.75, music: 700 },
  // Inside an orange.
  ball: {
    tail: 0.28,
    walls: 0.7,
    soft: 0.6,
    wet: 0.45,
    muffle: 3600,
    music: 7000,
  },
  under: {
    tail: 1.3,
    walls: 8,
    soft: 0.85,
    wet: 0.4,
    muffle: 900,
    music: 1100,
  },
  // No air, no sound: only what comes through the seat and the helmet.
  space: {
    tail: 2.4,
    walls: 5,
    soft: 0.8,
    wet: 0.3,
    air: 0.6,
    muffle: 1500,
    music: 3600,
  },
  globe: { tail: 0.9, walls: 2.2, soft: 0.05, wet: 0.38 },
  // Where the band plays. No driver ever gets there.
  concert: { tail: 1.5, walls: 9, soft: 0.5, wet: 0.25 },
} satisfies Record<string, Room>
export type Place = keyof typeof rooms
export const places = Object.keys(rooms) as Place[]
export const roomOf = (place: Place): Room => rooms[place]

/** One clap in that place, for both ears. */
export function clap(place: Place, rate: number): Float32Array[] {
  const { tail, walls, soft } = rooms[place]
  const n = Math.ceil(tail * rate)
  const roll = dice(places.indexOf(place) + 3)
  return [0, 1].map((ear) => {
    const out = new Float32Array(n)
    // The first few walls, one by one.
    const first = (walls * 2) / 343
    for (let i = 0; i < 9; i++) {
      const at = Math.floor(
        rate * first * (0.6 + i * 0.37 + 0.22 * roll() + ear * 0.03),
      )
      if (at < n) out[at] += (roll() < 0.5 ? -1 : 1) * 0.75 ** i * 1.3
    }
    // Then thousands at once. High notes go first.
    const f = new Filter(rate, 9000, 0.6)
    const start = Math.floor(first * 0.8 * rate)
    let power = 0
    for (let i = start; i < n; i++) {
      const u = (i - start) / rate
      if ((i & 31) === 0)
        f.set(400 + 15000 * (1 - soft * 0.8) * Math.exp((-3 * u) / tail), 0.6)
      const grow = Math.min(1, u / (first + 0.004))
      out[i] +=
        f.run(roll.side()).low * 0.2 * grow * Math.exp((-6.9 * u) / tail)
    }
    const thin = new Filter(rate, 140, 0.7)
    for (let i = 0; i < n; i++) {
      out[i] = thin.run(out[i]).high * Math.min(1, (n - i) / (0.02 * rate))
      power += out[i] * out[i]
    }
    // Every place gives back as much as it gets; `wet` says how much of it.
    const gain = 1 / Math.sqrt(power || 1)
    for (let i = 0; i < n; i++) out[i] *= gain
    return out
  })
}
