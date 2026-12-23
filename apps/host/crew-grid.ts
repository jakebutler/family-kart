import { crew, pilot } from '../../packages/contracts/crew'
import { drivers } from '../../packages/contracts/drivers'
import { portrait } from '../../packages/contracts/faces'
import { lookOf } from '../../packages/contracts/crew'

let painted = ''

/** A captain has no room for his rank next to the button that lets him go. */
const short = (seat: number) => pilot(seat).name.split(' ').pop()!.toUpperCase()

/** Shows the crew on the starting grid. Returns true if anybody changed. */
export function paintGrid() {
  if (crew.join() === painted) return false
  painted = crew.join()
  crew.forEach((_, i) => {
    const badge = document.getElementById('driver' + i)
    const name = document.getElementById('seatname' + i)
    if (badge) badge.innerHTML = portrait(i)
    if (name) name.textContent = short(i)
  })
  void photos()
  return true
}

/** Photos for the grid first, then for the menus. */
async function photos() {
  const { takePhotos } = await import('../../packages/view/cast/studio')
  takePhotos([...crew, ...drivers.map((_, i) => lookOf(i))])
}
