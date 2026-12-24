// Photos of all drivers in all outfits, taken beforehand by `npm run cards
// faces`. A phone shows them at once and never has to build a kart for one.
import { lookOf } from '../../packages/contracts/crew'
import { drivers } from '../../packages/contracts/drivers'
import { awaitPhoto } from '../../packages/contracts/faces'
import { season } from '../../packages/contracts/holiday'

const files = import.meta.glob<string>('./faces/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
let hung: boolean | undefined

/** Hangs them, dressed for the season. Call it whenever that may change. */
export function hangFaces() {
  if (hung === season.on) return
  hung = season.on
  const most = Math.max(...drivers.map((d) => d.outfits.length))
  // First what everybody wears to begin with.
  for (let outfit = 0; outfit < most; outfit++)
    drivers.forEach((d, driver) => {
      const look = lookOf(driver, outfit)
      const file = files[`./faces/${look}${season.on ? '-holiday' : ''}.webp`]
      if (outfit < d.outfits.length && file) awaitPhoto(look, file)
    })
}
