import { afterEach, describe, expect, it } from 'vitest'
import { hashGp } from '../packages/gp/hash'
import { setGpTrack } from '../packages/gp/session'
import { boot, drive, SEEDS } from './gp-ai-harness'

afterEach(() => {
  setGpTrack(null)
})

describe('GP AI determinism', () => {
  it('hashes identically when the same seed is raced twice', () => {
    for (let s = 0; s < SEEDS.length; s++) {
      const a = boot(SEEDS[s])
      drive(a, 'normal', false)
      const hashA = hashGp(a)
      const b = boot(SEEDS[s])
      drive(b, 'normal', false)
      expect(hashGp(b)).toBe(hashA)
    }
  }, 600_000)
})
