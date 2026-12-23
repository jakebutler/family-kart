import { type Driver, drivers } from './drivers'

/**
 * Who sits where. A look is a driver and an outfit in one number: ten times the
 * driver plus the outfit. Looks never change how the race runs, except through
 * the driver's build.
 */
export const lookOf = (driver: number, outfit = 0) => driver * 10 + outfit
export const driverOf = (look: number) => Math.floor(look / 10)
export const outfitOf = (look: number) => look % 10

export const isLook = (look: unknown): look is number =>
  Number.isInteger(look) &&
  (look as number) >= 0 &&
  outfitOf(look as number) <
    (drivers[driverOf(look as number)]?.outfits.length ?? 0)

export const buildOf = (look: number) => drivers[driverOf(look)]?.build ?? 0

/** The four at the start, before anyone has chosen. */
export const FIRST_CREW: readonly number[] = [0, 10, 20, 30]

/** The look in each seat, in this browser. Change it with `setCrew`. */
export const crew: number[] = [...FIRST_CREW]
/** The name in each seat. */
export const names: string[] = crew.map((l) => drivers[driverOf(l)].name)

/** The driver in a seat. */
export const pilot = (seat: number): Driver =>
  drivers[driverOf(crew[seat] ?? 0)] ?? drivers[0]

/** Seats a crew. Returns true if anyone changed. */
export function setCrew(looks: readonly number[]) {
  let changed = false
  looks.slice(0, 4).forEach((look, seat) => {
    if (!isLook(look) || crew[seat] === look) return
    crew[seat] = look
    names[seat] = drivers[driverOf(look)].name
    changed = true
  })
  return changed
}
