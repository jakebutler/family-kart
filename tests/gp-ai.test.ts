import { afterEach, describe, expect, it } from 'vitest'
import { setGpTrack } from '../packages/gp/session'
import { boot, drive, expectFinished, meanFinish, SEEDS } from './gp-ai-harness'

afterEach(() => {
  setGpTrack(null)
})

describe('GP AI', () => {
  it('finishes 20 seeded Rally heats with 4 CPUs and stays in the corridor', () => {
    let fires = 0
    const times: number[] = []
    for (let s = 0; s < SEEDS.length; s++) {
      const race = boot(SEEDS[s])
      const result = drive(race, 'normal', true)
      expect(result.leftRoad).toBe(false)
      expectFinished(race)
      expect(result.itemFires).toBeGreaterThan(0)
      fires += result.itemFires
      times.push(meanFinish(race))
    }
    const avg = times.reduce((p, c) => p + c, 0) / times.length
    console.log('gpBot normal finish ms', avg, 'itemFiresPerRace', fires / 20)
  }, 600_000)
})
