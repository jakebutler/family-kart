import { beforeEach, describe, expect, it } from 'vitest'
import { Casting, type Scene } from '../apps/host/crew'
import {
  buildOf,
  crew,
  driverOf,
  FIRST_CREW,
  isLook,
  lookOf,
  names,
  outfitOf,
  setCrew,
} from '../packages/contracts/crew'
import { message } from '../packages/contracts'
import { BUILDS, drivers } from '../packages/contracts/drivers'
import { face } from '../packages/contracts/faces'
import {
  isHoliday,
  readHoliday,
  saveHoliday,
} from '../packages/contracts/holiday'

const BLAZE = 0
const OTTO = 4
const JOJO = 7

/** A shelf that works like localStorage. */
function shelf() {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  }
}
/** The same numbers in every run. */
function dice(seed = 7) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}
const scene = (over: Partial<Scene> = {}): Scene => ({
  people: [0],
  keyboard: false,
  course: 'falls',
  round: 0,
  keep: false,
  ...over,
})
const who = () => crew.map(driverOf)

describe('drivers', () => {
  it('has ten of them, each with a build, a joke and clothes', () => {
    expect(drivers).toHaveLength(10)
    expect(new Set(drivers.map((d) => d.key)).size).toBe(10)
    for (const d of drivers) {
      expect(BUILDS[d.build]).toBeDefined()
      expect(d.joke.length).toBeGreaterThan(10)
      expect(d.outfits.length).toBeGreaterThan(1)
      expect(d.color).toMatch(/^#[0-9a-f]{6}$/)
    }
    for (const d of drivers.slice(0, 4))
      expect(d.outfits.length).toBeGreaterThanOrEqual(3)
  })

  it('has one from each home town, and every build twice or more', () => {
    expect(drivers.flatMap((d) => d.home ?? []).sort()).toEqual([
      'falls',
      'francisco',
      'lindsay',
      'longbeach',
      'rosemary',
      'segundo',
    ])
    BUILDS.forEach((_, build) =>
      expect(
        drivers.filter((d) => d.build === build).length,
      ).toBeGreaterThanOrEqual(2),
    )
  })

  it('packs a driver and an outfit into one number', () => {
    expect(driverOf(lookOf(OTTO, 1))).toBe(OTTO)
    expect(outfitOf(lookOf(OTTO, 1))).toBe(1)
    expect(isLook(lookOf(OTTO, 1))).toBe(true)
    for (const bad of [lookOf(OTTO, 9), 100, -1, 1.5, NaN, '1', undefined])
      expect(isLook(bad)).toBe(false)
  })

  it('can draw a simple face for everyone', () => {
    drivers.forEach((_, i) => {
      const svg = face(lookOf(i))
      expect(svg).toContain('class="portrait"')
      expect(svg).not.toContain('undefined')
    })
  })

  it('takes a wish from a phone, and no nonsense', () => {
    const gen = 'a'.repeat(32)
    expect(message.safeParse({ t: 'look', gen, look: 40 }).success).toBe(true)
    expect(message.safeParse({ t: 'look', gen, look: -1 }).success).toBe(false)
    const hello = { t: 'hello', v: 1, token: gen }
    expect(message.safeParse(hello).success).toBe(true)
    expect(message.safeParse({ ...hello, look: 71 }).success).toBe(true)
  })
})

describe('casting', () => {
  beforeEach(() => void setCrew(FIRST_CREW))

  it('never seats a driver twice', () => {
    const casting = new Casting(null, dice())
    for (let round = 0; round < 200; round++) {
      const people = [0, 1, 2, 3].filter((s) => (round >> s) & 1)
      casting.deal(scene({ people, round }))
      casting.pick(round % 4, lookOf((round * 7) % 10))
      casting.deal(scene({ people, round }))
      expect(new Set(who()).size).toBe(4)
      expect(crew.every(isLook)).toBe(true)
      expect(names).toEqual(who().map((d) => drivers[d].name))
    }
  })

  it('sends the driver who lives there', () => {
    const casting = new Casting(null, dice())
    for (const [i, d] of drivers.entries()) {
      if (!d.home) continue
      casting.deal(scene({ course: d.home, round: i }))
      expect(who()).toContain(i)
      expect(who()[0]).toBe(BLAZE)
    }
  })

  it('gives a person any driver that no other person has', () => {
    const casting = new Casting(null, dice())
    casting.deal(scene({ people: [0, 1] }))
    expect(casting.pick(0, lookOf(JOJO, 1))).toBe(true)
    expect(casting.pick(1, lookOf(JOJO))).toBe(false)
    casting.deal(scene({ people: [0, 1] }))
    expect(crew[0]).toBe(lookOf(JOJO, 1))
    expect(who()[1]).toBe(1)
    // Another outfit of one's own driver is always free.
    expect(casting.pick(0, lookOf(JOJO))).toBe(true)
  })

  it('makes the computer give up its seat, by swapping', () => {
    const casting = new Casting(null, dice())
    casting.deal(scene())
    const rival = crew.findIndex((_, s) => s > 0 && who()[s] === OTTO)
    expect(rival).toBeGreaterThan(0)
    casting.pick(0, lookOf(OTTO))
    expect(who()[0]).toBe(OTTO)
    expect(who()[rival]).toBe(BLAZE)
  })

  it('keeps rivals until the race, the course or the cup is over', () => {
    const casting = new Casting(null, dice())
    casting.deal(scene())
    const first = crew.join()
    expect(casting.deal(scene())).toBe(false)
    casting.deal(scene({ course: 'lindsay', round: 1, keep: true }))
    expect(crew.join()).toBe(first)
    casting.deal(scene({ course: 'lindsay', round: 2 }))
    expect(who()).toContain(5)
  })

  it('brings the same crew back after a reload', () => {
    const store = shelf()
    new Casting(store, dice()).deal(scene())
    const before = crew.join()
    setCrew(FIRST_CREW)
    const again = new Casting(store, dice(3))
    again.deal(scene({ keep: true }))
    expect(crew.join()).toBe(before)
  })

  it('remembers the driver of the keyboard', () => {
    const store = shelf()
    const casting = new Casting(store, dice())
    casting.deal(scene({ keyboard: true }))
    casting.pickMine(0, lookOf(JOJO, 1))
    setCrew(FIRST_CREW)
    const again = new Casting(store, dice())
    again.deal(scene({ keyboard: true }))
    expect(crew[0]).toBe(lookOf(JOJO, 1))
    // A phone in that seat brings its own.
    again.deal(scene({ people: [0], keyboard: false }))
    expect(isLook(crew[0])).toBe(true)
  })

  it('names the build of each look', () => {
    drivers.forEach((d, i) => expect(buildOf(lookOf(i, 1))).toBe(d.build))
  })
})

describe('holiday', () => {
  const december = new Date(2026, 11, 24)
  const july = new Date(2026, 6, 4)

  it('comes in December, by itself', () => {
    expect(isHoliday(december)).toBe(true)
    expect(isHoliday(new Date(2026, 11, 1))).toBe(true)
    expect(isHoliday(new Date(2027, 0, 1))).toBe(false)
    expect(readHoliday('', null, july)).toBe(false)
  })

  it('follows the address first, then the switch', () => {
    const store = shelf()
    saveHoliday(false, store, december)
    expect(readHoliday('', store, december)).toBe(false)
    expect(readHoliday('?holiday=1', store, december)).toBe(true)
    expect(readHoliday('?holiday=0', null, december)).toBe(false)
    expect(readHoliday('?holiday=1', null, july)).toBe(true)
    // The switch counts for the rest of the month only.
    expect(readHoliday('', store, new Date(2027, 11, 1))).toBe(true)
  })
})
