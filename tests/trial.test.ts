import { it, expect } from 'vitest'
import { Trial } from '../apps/host/trial'
import { createRace, step } from '../packages/sim'
it('saves a solo best, reloads it as a ghost, and ignores slower laps', () => {
  const store = new Map<string, string>()
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  }
  const t = new Trial('snow-easy', storage)
  const first = createRace([3])
  t.update(first)
  while (!first.done) {
    step(first, new Map())
    t.update(first)
  }
  expect(t.finish(first).title).toContain('First family')
  const stored = Array.from(store.values())
  const next = new Trial('snow-easy', storage)
  const slower = createRace([1])
  for (let i = 0; i < 60; i++) {
    next.update(slower)
    step(slower, new Map([[1, { steer: 0, brake: true }]]))
  }
  expect(slower.ghost?.seat).toBe(3)
  expect(slower.karts.length).toBe(1)
  while (!slower.done) {
    next.update(slower)
    step(slower, new Map())
  }
  next.update(slower)
  expect(slower.ghost).toBeUndefined()
  expect(next.finish(slower).detail).toContain('Family best')
  expect(Array.from(store.values())).toEqual(stored)
  expect(new Trial('snow-hard', storage).best).toBeUndefined()
})
it('ignores broken records and handles unavailable storage', () => {
  const t = new Trial('x', {
    getItem: () => '{',
    setItem: () => {
      throw Error()
    },
  })
  const r = createRace([2])
  expect(t.best).toBeUndefined()
  expect(t.finish(r).title).toContain('incomplete')
  while (!r.done) {
    t.update(r)
    step(r, new Map())
  }
  expect(t.finish(r).detail).toContain('unsaved')
})
