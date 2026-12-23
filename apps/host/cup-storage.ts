// Keep a single active tournament. The configuration and next heat pointer
// move atomically with the immutable result row. No controller token is stored.
import { z } from 'zod'
import {
  HEATS,
  roster,
  standings,
  type CupRules,
  type CupHeat,
} from '../../packages/sim/cup'

export type Header = CupRules & { next: number; attempt: string | null }
export type SavedCup = { header: Header; rows: CupHeat[] }
const seat = z.number().int().min(0).max(3)
const id = z.string().regex(/^[a-f0-9]{32}$/)
const seed = z.number().int().min(0).max(0xffffffff)
const tag = z.string().min(1).max(256)
export const courseSchema = z.object({
  key: tag,
  hash: tag,
  difficulty: tag,
  hazards: z.boolean(),
})
const headerSchema = z.object({
  version: z.literal(1),
  id,
  seats: z.array(seat).min(2).max(4),
  cpu: z.array(seat).max(3),
  seeds: z.array(seed).length(HEATS),
  course: courseSchema,
  steal: z.boolean(),
  next: z.number().int().min(0).max(HEATS),
  attempt: id.nullable(),
})
const resultsSchema = z
  .array(
    z.object({
      cupId: id,
      index: z
        .number()
        .int()
        .min(0)
        .max(HEATS - 1),
      attempt: id,
      seed,
      times: z.array(z.number().int().nonnegative().nullable()).min(2).max(4),
      transfers: z.array(z.object({ from: seat, to: seat })).max(4),
    }),
  )
  .max(HEATS)

const unavailable =
  'Tournament storage unavailable. Keep this tab open and retry, or export your results.'
const stale =
  'A different tab changed this cup. Export any unsaved result, then reload.'
const corrupt = 'Saved cup is incomplete or incompatible with this build.'

function openDatabase(name: string) {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open(name, 1)
    let blocked = false
    open.onblocked = () => {
      blocked = true
      reject(new Error('Close the other Family Kart tab and retry.'))
    }
    open.onupgradeneeded = () => {
      open.result.createObjectStore('cup')
      open.result.createObjectStore('heats', { keyPath: ['cupId', 'index'] })
    }
    open.onerror = () => reject(new Error(unavailable))
    open.onsuccess = () => {
      const db = open.result
      if (blocked) {
        db.close()
        return
      }
      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}

type Pointer = { id: string; next: number; attempt: string | null }
export type Change<H, R> = { previous: H | null; next: H | null; result?: R }

/**
 * One saved tournament in a database of its own. `read` checks what comes back
 * and throws if the header and its rows do not belong together.
 */
export function cupStore<H extends Pointer, R>(
  name: string,
  most: number,
  read: (header: unknown, rows: unknown[]) => { header: H; rows: R[] },
) {
  type Saved = { header: H; rows: R[] }
  return async function access(change?: Change<H, R>): Promise<Saved | null> {
    let db: IDBDatabase
    try {
      db = await openDatabase(name)
    } catch (error) {
      throw error instanceof Error && !(error instanceof DOMException)
        ? error
        : Error(unavailable)
    }
    try {
      return await new Promise<Saved | null>((resolve, reject) => {
        const tx = db.transaction(
          ['cup', 'heats'],
          change ? 'readwrite' : 'readonly',
        )
        const cup = tx.objectStore('cup'),
          heats = tx.objectStore('heats')
        const all = (id: string) => IDBKeyRange.bound([id, 0], [id, most - 1])
        const found = cup.get('active')
        let value: Saved | null = null,
          reason = unavailable
        tx.onabort = () => reject(Error(reason))
        tx.oncomplete = () => resolve(value)
        found.onsuccess = () => {
          const current = found.result
          if (change) {
            // Compare-and-swap prevents a stale tab from writing into a new
            // attempt, rolling a committed score back or ending a different cup.
            const before = change.previous
            if (
              before
                ? current?.id !== before.id ||
                  current.next !== before.next ||
                  current.attempt !== before.attempt
                : current !== undefined
            ) {
              reason = stale
              tx.abort()
              return
            }
            if (!change.next) {
              cup.delete('active')
              if (before) heats.delete(all(before.id))
            } else {
              if (change.result) heats.add(change.result)
              cup.put(change.next, 'active')
            }
            return
          }
          if (current === undefined) return
          let list: IDBRequest<unknown[]>
          try {
            list = heats.getAll(all(current.id))
          } catch {
            reason = corrupt
            tx.abort()
            return
          }
          list.onsuccess = () => {
            try {
              value = read(current, list.result)
            } catch {
              reason = corrupt
              tx.abort()
            }
          }
        }
      })
    } finally {
      db.close()
    }
  }
}

/** Forgets a saved tournament that this build can no longer read. */
export function forgetCup(name: string) {
  return new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase(name)
    request.onsuccess = request.onerror = request.onblocked = () => resolve()
  })
}

export const access = cupStore<Header, CupHeat>(
  'family-kart-cup',
  HEATS,
  (saved, list) => {
    const header = headerSchema.parse(saved)
    const rows = resultsSchema.parse(list)
    const sorted = roster(header.seats, header.cpu)
    if (
      rows.length !== header.next ||
      String(sorted.seats) !== String(header.seats) ||
      String(sorted.cpu) !== String(header.cpu)
    )
      throw Error(corrupt)
    standings(header, rows)
    return { header, rows }
  },
)
