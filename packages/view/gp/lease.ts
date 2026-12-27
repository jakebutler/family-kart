import * as T from 'three'
import { lit, look } from './light'
import type { Alive } from './steps'
import { clock } from './world'

/**
 * Two worlds can live on one page, such as the room under the tree and a course.
 * They share the uniforms of all shaders, so only one may be drawn at a time.
 * Each takes a lease when it is built, and claims it before it is drawn.
 */
export type Lease = {
  claim(): void
  /**
   * Takes this world down. That empties the uniforms, so whoever else holds
   * them gets them back just as they were. Never dispose of a world without it.
   */
  drop(dispose: () => void): void
}
type Held = Lease & { keep(): void }

type Copies = { copy(from: unknown): unknown; clone(): unknown }
const isValue = (v: unknown): v is Copies =>
  !!v &&
  !(v instanceof T.Texture) &&
  typeof (v as Copies).copy === 'function' &&
  typeof (v as Copies).clone === 'function'

/** Notes a value, and returns what puts it back. */
function note(slot: { value: unknown }): () => void {
  const { value } = slot
  if (Array.isArray(value)) {
    const parts = value.map((v) => (isValue(v) ? v.clone() : v))
    return () => {
      slot.value = value
      parts.forEach((p, i) =>
        isValue(value[i]) ? value[i].copy(p) : (value[i] = p),
      )
    }
  }
  if (!isValue(value)) return () => (slot.value = value)
  const own = value.clone()
  return () => {
    slot.value = value
    value.copy(own)
  }
}

let holder: Held | null = null

/**
 * For a world that is built in the breaths of another one that is still drawn:
 * each finds everything as it left it.
 */
export function beside(alive: () => boolean): Alive {
  // The work begins right after this, and writes over what is there.
  holder?.keep()
  let mine: Lease | undefined
  return Object.assign(() => alive(), {
    leave: () => void (mine = lease()),
    enter: () => mine?.claim(),
  })
}

/** Call this once a world is complete, before anything else is built. */
export function lease(): Lease {
  let flags: typeof look
  let back: (() => void)[]
  const mine: Held = {
    // A world draws maps and changes its sky long after it was built.
    keep() {
      flags = { ...look }
      back = [...Object.values(lit), ...Object.values(clock)].map((slot) =>
        note(slot as { value: unknown }),
      )
    },
    claim() {
      if (holder === mine) return
      holder?.keep()
      holder = mine
      Object.assign(look, flags)
      for (const put of back) put()
    },
    drop(dispose) {
      const other = holder === mine ? null : holder
      mine.claim()
      try {
        dispose()
      } finally {
        if (other) other.claim()
        else holder = null
      }
    },
  }
  mine.keep()
  return (holder = mine)
}
