import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { lookOf } from '../packages/contracts/crew'
import { drivers } from '../packages/contracts/drivers'

describe('photos of the drivers', () => {
  it('are there for every outfit, with and without Christmas', () => {
    const missing = drivers.flatMap((d, i) =>
      d.outfits.flatMap((_, o) =>
        ['', '-holiday']
          .map((s) => `apps/shared/faces/${lookOf(i, o)}${s}.webp`)
          .filter((file) => !existsSync(file)),
      ),
    )
    // Run `npm run cards faces`.
    expect(missing).toEqual([])
  })
})
