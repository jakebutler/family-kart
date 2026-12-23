import { expect, test } from 'vitest'
import type { JoinOptions, Pad } from 'joinstick/client'
import { enter } from '../apps/pad/enter'

const pad = {} as Pad
const where = { server: 'http://tv', room: 'ABCD' }

/** A door that answers with these errors first. */
function door(...errors: { code: string; free?: number[] }[]) {
  const slots: (number | undefined)[] = []
  const knock = async ({ slot }: JoinOptions) => {
    slots.push(slot)
    const error = errors.shift()
    if (error) throw error
    return pad
  }
  return { slots, knock }
}

test('a phone knocks again when the Wi-Fi was not ready', async () => {
  const { slots, knock } = door(
    { code: 'unreachable' },
    { code: 'unreachable' },
  )
  expect(await enter({ ...where, slot: 2 }, false, knock, 1)).toBe(pad)
  expect(slots).toEqual([2, 2, 2])
})

test('a phone whose old seat has a new owner takes another one', async () => {
  const { slots, knock } = door({ code: 'slot-taken', free: [3] })
  await enter({ ...where, slot: 2 }, false, knock, 1)
  expect(slots).toEqual([2, undefined])
})

test('a seat that was asked for by number is not swapped', async () => {
  const { knock } = door({ code: 'slot-taken', free: [3] })
  await expect(
    enter({ ...where, slot: 2 }, true, knock, 1),
  ).rejects.toMatchObject({ code: 'slot-taken' })
})

test('a wrong code and a dead network are reported', async () => {
  await expect(
    enter(where, false, door({ code: 'room-not-found' }).knock, 1),
  ).rejects.toMatchObject({ code: 'room-not-found' })
  const dead = door(...Array(9).fill({ code: 'unreachable' }))
  await expect(enter(where, false, dead.knock, 1)).rejects.toMatchObject({
    code: 'unreachable',
  })
  expect(dead.slots).toHaveLength(5)
})
