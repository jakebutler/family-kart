import { driverOf } from '../../contracts/crew'
import { drivers } from '../../contracts/drivers'

/** The colour of a driver, by look. */
export const colorOf = (look: number) =>
  drivers[driverOf(look)]?.color ?? '#ff5940'
