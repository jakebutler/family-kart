import { afterEach, describe, expect, it } from 'vitest'
import { setGpTrack } from '../packages/gp/session'
import { boot, drive, expectFinished, meanFinish, SEEDS } from './gp-ai-harness'

afterEach(() => {
  setGpTrack(null)
})

describe('GP AI difficulty', () => {
  it('finishes hard heats faster than easy heats on average', () => {
    const easyTimes: number[] = []
    const hardTimes: number[] = []
    for (let s = 0; s < SEEDS.length; s++) {
      const easy = boot(SEEDS[s])
      drive(easy, 'easy', false)
      expectFinished(easy)
      easyTimes.push(meanFinish(easy))
      const hard = boot(SEEDS[s])
      drive(hard, 'hard', false)
      expectFinished(hard)
      hardTimes.push(meanFinish(hard))
    }
    const avg = (xs: number[]) => xs.reduce((p, c) => p + c, 0) / xs.length
    const easyAvg = avg(easyTimes)
    const hardAvg = avg(hardTimes)
    console.log('gpBot finish ms', { easy: easyAvg, hard: hardAvg })
    expect(hardAvg).toBeLessThan(easyAvg)
  }, 600_000)
})
