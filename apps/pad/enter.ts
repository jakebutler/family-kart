// Getting into the room, however slow the Wi-Fi or the TV is this morning.
import { join, type JoinError, type Pad } from 'joinstick/client'

/** How long a silent TV may be busy. Building a course can take a while. */
export const PATIENCE = 60000
/** From here on the button says what we are waiting for. */
export const SLOW = 2500

type Wanted = { server: string; room: string; slot?: number }

/**
 * Joins, and tries again if the Wi-Fi lets us down. `fixed` means that only
 * this seat will do. Any other remembered seat may have a new owner by now.
 */
export async function enter(
  { slot, ...where }: Wanted,
  fixed: boolean,
  knock: typeof join = join,
  pause = 700,
): Promise<Pad> {
  for (let left = 4; ; left--) {
    try {
      return await knock({ ...where, slot })
    } catch (error) {
      const { code, free } = error as JoinError
      if (code === 'slot-taken' && slot && !fixed && free?.length)
        slot = undefined
      else if (code !== 'unreachable' || !left) throw error
      else await new Promise((done) => setTimeout(done, pause))
    }
  }
}
