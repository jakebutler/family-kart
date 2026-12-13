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
function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('family-kart-cup', 1)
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

type Change = { previous: Header | null; next: Header | null; result?: CupHeat }
export async function access(change?: Change): Promise<SavedCup | null> {
  let db: IDBDatabase
  try {
    db = await openDatabase()
  } catch (error) {
    throw error instanceof Error && !(error instanceof DOMException)
      ? error
      : Error(unavailable)
  }
  try {
    return await new Promise<SavedCup | null>((resolve, reject) => {
      const tx = db.transaction(
        ['cup', 'heats'],
        change ? 'readwrite' : 'readonly',
      )
      const cup = tx.objectStore('cup'),
        heats = tx.objectStore('heats')
      const read = cup.get('active')
      let value: SavedCup | null = null,
        reason = unavailable
      tx.onabort = () => reject(Error(reason))
      tx.oncomplete = () => resolve(value)
      read.onsuccess = () => {
        const current = read.result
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
            if (before)
              heats.delete(
                IDBKeyRange.bound([before.id, 0], [before.id, HEATS - 1]),
              )
          } else {
            if (change.result) heats.add(change.result)
            cup.put(change.next, 'active')
          }
          return
        }
        if (current === undefined) return
        const valid = headerSchema.safeParse(current)
        const corrupt =
          'Saved cup is incomplete or incompatible with this build.'
        if (!valid.success) {
          reason = corrupt
          tx.abort()
          return
        }
        const header = valid.data
        const list = heats.getAll(
          IDBKeyRange.bound([header.id, 0], [header.id, HEATS - 1]),
        )
        list.onsuccess = () => {
          try {
            const rows = resultsSchema.parse(list.result)
            const sorted = roster(header.seats, header.cpu)
            if (
              rows.length !== header.next ||
              String(sorted.seats) !== String(header.seats) ||
              String(sorted.cpu) !== String(header.cpu)
            )
              throw Error(corrupt)
            standings(header, rows)
            value = { header, rows }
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
