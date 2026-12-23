import {
  crew,
  driverOf,
  FIRST_CREW,
  isLook,
  lookOf,
  setCrew,
} from '../../packages/contracts/crew'
import { drivers } from '../../packages/contracts/drivers'

const MINE = 'family-kart:look'
const SAVED = 'family-kart:crew'
type Store = Pick<Storage, 'getItem' | 'setItem'> | null

/** What is going on when the seats are filled. */
export type Scene = {
  /** Seats of people. The keyboard counts while there are no phones. */
  people: readonly number[]
  keyboard: boolean
  /** The key of the course. */
  course: string
  /** Changes with every race, and the computer sends other drivers. */
  round: number
  /** A cup is on: rivals stay until it is over. */
  keep: boolean
}

/**
 * Decides who sits where. People get the driver they ask for, unless another
 * person has it. The computer's drivers make room for them.
 */
export class Casting {
  /** Called when somebody at this computer has chosen. */
  changed = () => {}
  private asked = new Map<number, number>()
  private people: readonly number[] = []
  private mine: number | null = null
  private last = ''

  constructor(
    private store: Store,
    private random: () => number = Math.random,
  ) {
    const mine = Number(this.read(MINE) || NaN)
    if (isLook(mine)) this.mine = mine
    // A reload in the middle of a cup brings the same rivals back.
    const saved = (this.read(SAVED) || '').split(',').map(Number)
    const who = new Set(saved.map(driverOf))
    if (saved.length === 4 && saved.every(isLook) && who.size === 4)
      setCrew(saved)
  }

  private read(key: string) {
    try {
      return this.store?.getItem(key)
    } catch {
      return null
    }
  }
  private write(key: string, value: string) {
    try {
      this.store?.setItem(key, value)
    } catch {}
  }

  /** The seats of other people, by the driver they have. */
  takenFrom(seat: number) {
    return new Map(
      this.people
        .filter((s) => s !== seat)
        .map((s) => [driverOf(crew[s]), s] as const),
    )
  }

  /** Someone wants this look. Returns false if another person has the driver. */
  pick(seat: number, look: number) {
    if (!isLook(look) || !(seat in crew)) return false
    if (this.takenFrom(seat).has(driverOf(look))) return false
    this.asked.set(seat, look)
    this.give(seat, look)
    return true
  }

  /** The same for whoever plays on this computer, who is remembered. */
  pickMine(seat: number, look: number) {
    if (!this.pick(seat, look)) return false
    this.mine = look
    this.write(MINE, String(look))
    this.changed()
    return true
  }

  /** Seats a look. A driver who sat elsewhere swaps places. */
  private give(seat: number, look: number) {
    const next = [...crew]
    const other = next.findIndex(
      (l, s) => s !== seat && driverOf(l) === driverOf(look),
    )
    if (other >= 0) next[other] = next[seat]
    next[seat] = look
    if (setCrew(next)) this.write(SAVED, next.join())
  }

  /** Fills every seat. Returns true if anybody changed. */
  deal({ people, keyboard, course, round, keep }: Scene) {
    const before = crew.join()
    this.people = [...people]
    for (const seat of this.asked.keys())
      if (!people.includes(seat)) this.asked.delete(seat)
    if (keyboard && this.mine !== null)
      for (const seat of people)
        if (!this.asked.has(seat)) this.pick(seat, this.mine)
    // Without a wish, each seat has its own first driver.
    for (const seat of people) {
      if (this.asked.has(seat) || keep) continue
      const first = FIRST_CREW[seat]
      if (!this.takenFrom(seat).has(driverOf(first))) this.give(seat, first)
    }
    const scene = course + ':' + round
    if (!keep && scene !== this.last) this.invite(course)
    this.last = scene
    return crew.join() !== before
  }

  /** Other rivals for a new race. Whoever lives there likes to come. */
  private invite(course: string) {
    const free = drivers.map((_, i) => i)
    const drop = (driver: number) => {
      const at = free.indexOf(driver)
      if (at >= 0) free.splice(at, 1)
    }
    for (const seat of this.people) drop(driverOf(crew[seat]))
    const seats = crew.map((_, s) => s).filter((s) => !this.people.includes(s))
    const any = (n: number) => Math.floor(this.random() * n)
    const local = free.find((i) => drivers[i].home === course)
    const next = [...crew]
    while (seats.length) {
      const host = local !== undefined && free.includes(local)
      const seat = seats.splice(host ? any(seats.length) : 0, 1)[0]
      const driver = host ? local : free[any(free.length)]
      drop(driver)
      next[seat] = lookOf(driver, any(drivers[driver].outfits.length))
    }
    if (setCrew(next)) this.write(SAVED, next.join())
  }
}

let store: Store = null
try {
  store = localStorage
} catch {}
/** The one that the host uses. */
export const casting = new Casting(store)
