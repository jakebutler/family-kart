import { describe, expect, it } from 'vitest'
import { hash2 } from '../packages/view/gp/mesh'
import { Steps } from '../packages/sim/steps'

/** Steps for each picture on a screen, with times that are not quite even. */
function shown(hertz: number, seconds = 60, jitter = 1.5) {
  const steps = new Steps()
  const list: number[] = []
  let last = 0
  for (let i = 1; i <= seconds * hertz; i++) {
    const at = (i * 1000) / hertz + (hash2(i, 3) - 0.5) * jitter
    list.push(steps.take(at - last))
    last = at
  }
  return list
}
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)

describe('steps for each picture', () => {
  it.each([
    [60, 1],
    [59.94, 1],
    [30, 2],
    [29.97, 2],
  ])('are always the same on a screen with %d a second', (hertz, many) => {
    const list = shown(hertz)
    // One in a minute may make up for the screen's own pace.
    expect(list.filter((n) => n !== many).length).toBeLessThanOrEqual(5)
    expect(Math.abs(sum(list) - 3600)).toBeLessThanOrEqual(2)
  })

  it.each([50, 75, 120, 144])('keep time at %d a second', (hertz) => {
    expect(Math.abs(sum(shown(hertz)) - 3600)).toBeLessThanOrEqual(2)
  })

  it('catch up after a hitch, and give up on a long one', () => {
    const steps = new Steps()
    for (let i = 0; i < 100; i++) steps.take(1000 / 60)
    expect(steps.take(50)).toBe(3)
    expect(steps.behind).toBe(false)
    expect(steps.take(900)).toBe(5)
    expect(steps.behind).toBe(true)
    expect(steps.take(1000 / 60)).toBeLessThanOrEqual(2)
    expect(steps.behind).toBe(false)
  })

  it('run slowly when time does', () => {
    const steps = new Steps()
    let n = 0
    for (let i = 0; i < 600; i++) {
      n += steps.take(1000 / 60, 0.25)
      expect(steps.due).toBeGreaterThanOrEqual(0)
    }
    expect(Math.abs(n - 150)).toBeLessThanOrEqual(1)
  })
})
