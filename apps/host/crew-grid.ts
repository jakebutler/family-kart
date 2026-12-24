import { crew, pilot } from '../../packages/contracts/crew'
import { drivers } from '../../packages/contracts/drivers'
import { lookOf } from '../../packages/contracts/crew'
import { drawsSlowly } from '../../packages/view/chip'

let painted = ''

/** Shows the crew on the starting grid. Returns true if anybody changed. */
export function paintGrid() {
  if (crew.join() === painted) return false
  painted = crew.join()
  crew.forEach((_, i) => {
    const name = document.getElementById('seatname' + i)
    if (name) name.textContent = pilot(i).name
  })
  if (open) void photos()
  return true
}

let open = false
/**
 * Photos of the grid first, then those for the menus. Call it once nobody
 * waits for the page any more. Until then faces are drawn.
 */
export async function photos() {
  open = true
  if (drawsSlowly()) return
  const { takePhotos } = await import('../../packages/view/cast/studio')
  takePhotos([...crew, ...drivers.map((_, i) => lookOf(i))])
}
