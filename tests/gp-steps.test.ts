import { describe, expect, it } from 'vitest'
import { compileTrack } from '../packages/gp/track'
import { COURSES } from '../packages/gp/courses'
import '../packages/view/gp/all'
import { plotCourse, plotSteps } from '../packages/view/gp/plot'
import { capsOf } from '../packages/view/gp/quality'
import { Signs } from '../packages/view/gp/signs'
import {
  longest,
  patiently,
  rush,
  type Run,
  type Steps,
  stroll,
} from '../packages/view/gp/steps'

function* busy(steps: number, ms: number): Steps<string> {
  for (let i = 0; i < steps; i++) {
    const from = performance.now()
    while (performance.now() - from < ms);
    yield 'step ' + i
  }
  return 'done'
}

describe('work in steps', () => {
  it('gives everything else a turn', async () => {
    let turns = 0
    const id = setInterval(() => turns++, 1)
    expect(await stroll(busy(30, 5))).toBe('done')
    clearInterval(id)
    expect(turns).toBeGreaterThan(5)
    // All at once, nobody else gets one.
    turns = 0
    const other = setInterval(() => turns++, 1)
    expect(rush(busy(10, 5))).toBe('done')
    expect(turns).toBe(0)
    clearInterval(other)
  })

  it('names the steps that take long', async () => {
    await stroll(busy(2, 25))
    expect(longest.map((l) => l.name)).toEqual(['step 0', 'step 1'])
  })

  it('stops when nobody wants it any more', async () => {
    let done = 0
    function* count(): Steps<void> {
      for (const _ of Array(100)) {
        done++
        yield* busy(1, 13)
      }
    }
    await expect(stroll(count(), () => done < 4)).rejects.toThrow('wanted')
    expect(done).toBe(4)
  })

  it('lets a constructor hand its work over', () => {
    class House {
      rooms = 0
      constructor(run: Run = rush) {
        run(this.raise())
      }
      private *raise(): Steps<void> {
        for (let i = 0; i < 3; i++) {
          this.rooms++
          yield 'room'
        }
      }
    }
    expect(new House().rooms).toBe(3)
    const work = patiently((run) => new House(run))
    expect(work.next().value).toBe('room')
    expect(rush(work).rooms).toBe(3)
  })
})

describe('a course in steps', () => {
  it.each(Object.keys(COURSES))('%s is the same either way', (key) => {
    const track = compileTrack(COURSES[key])
    const caps = capsOf(false)
    const whole = plotCourse(track, caps, new Signs())
    const work = plotSteps(track, caps, new Signs())
    let steps = 0
    for (;;) {
      const step = work.next()
      if (step.done) {
        const sizes = (plot: typeof whole.plot) =>
          plot.near.map((b) => [b.pos.length, b.idx.length])
        expect(sizes(step.value.plot)).toEqual(sizes(whole.plot))
        break
      }
      steps++
    }
    expect(steps).toBeGreaterThan(20)
  })
})
