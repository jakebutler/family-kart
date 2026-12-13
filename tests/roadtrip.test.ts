import { describe, expect, it } from 'vitest'
import { Passport, itinerary, destination } from '../apps/host/passport'
import { soloRecord, soloGuide } from '../apps/host/solo'
import { bends } from '../apps/host/copilot'
import { createRace } from '../packages/sim'
function heat() {
  const r = createRace([0, 1, 2, 3])
  r.done = true
  r.cpu = [0, 1, 3]
  r.karts.forEach((k, i) => {
    k.finish = 25000 + i * 100
  })
  return r
}
describe('Road trip and single player', () => {
  it('collects stamps in any order, saves only human times, and skips stamped cities', () => {
    const data = new Map<string, string>()
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    }
    const book = new Passport(storage)
    expect(book.next('snow')).toBe('rosemary')
    const r = heat()
    expect(book.finish('snow', r)).toBeUndefined()
    expect(book.finish('studio', r)).toBeUndefined()
    expect(book.finish('longbeach', r)).toBe('first')
    expect(book.next('rosemary')).toBe('segundo')
    expect(book.stamps.get('longbeach')?.ms).toBe(25200)
    expect(book.finish('longbeach', r)).toBe('return')
    r.karts[2].finish = 23400
    expect(book.finish('longbeach', r)).toBe('best')
    for (const city of itinerary) book.finish(city, r)
    const loaded = new Passport(storage)
    expect(loaded.complete).toBe(true)
    expect(loaded.next('snoqualmie')).toBe('rosemary')
    expect(loaded.line('segundo')).toContain('Bruno')
    expect(loaded.stamps.get('longbeach')?.ms).toBe(23400)
    expect(destination('constructor')).toBe(false)
  })
  it('survives corrupt storage, quota limits and a disconnected player', () => {
    const p = new Passport({
      getItem: () => '{',
      setItem: () => {
        throw Error()
      },
    })
    const r = heat()
    r.karts[2].finish = null
    expect(p.finish('segundo', r)).toBeUndefined()
    r.karts[2].finish = 40000
    r.done = false
    expect(p.finish('segundo', r)).toBeUndefined()
    r.done = true
    p.finish('segundo', r)
    expect(p.count).toBe(1)
    expect(p.saved).toBe(false)
  })
  it('computes medals with actual ties and requires a single human finish', () => {
    const r = heat()
    expect(soloRecord('snow', 'normal', r)?.place).toBe(3)
    r.karts[2].finish = 25000
    expect(soloRecord('snow', 'easy', r)?.place).toBe(1)
    r.cpu = [0, 3]
    expect(soloRecord('snow', 'hard', r)).toBeNull()
    expect(soloGuide('easy', 1)).toContain('One phone')
  })
  it('cues sustained apexes in the correct direction and ignores short wiggles', () => {
    expect(
      bends(28, (s) => (s < 4 ? 0.02 : s < 8 ? 0 : s < 19 ? -0.04 : 0.02)),
    ).toEqual([
      { from: 8, to: 19, way: 'left' },
      { from: 19, to: 28, way: 'right' },
    ])
  })
})
