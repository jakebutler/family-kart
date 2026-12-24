import { Object3D, PerspectiveCamera } from 'three'
import { describe, expect, it } from 'vitest'
import { coverOf, thinned } from '../packages/view/gp/chase'

// A rival right before the lens may not hide the race.

/** The usual lens behind a kart at 0, and a rival so far ahead and beside it. */
function rival(ahead: number, side: number, aspect = 16 / 9) {
  const cam = new PerspectiveCamera(70, aspect, 0.12, 500)
  cam.position.set(0, 2.6, 6)
  cam.lookAt(0, 1.1, -5)
  cam.updateMatrixWorld()
  const body = new Object3D()
  body.position.set(side, 0, -ahead)
  return coverOf(cam, body)
}

describe('a rival before the lens', () => {
  it('hides less the further ahead it is', () => {
    let last = 1
    for (let ahead = -3; ahead < 30; ahead++) {
      const now = rival(ahead, 1)
      expect(now).toBeLessThanOrEqual(last)
      last = now
    }
    expect(last).toBeGreaterThan(0)
    expect(last).toBeLessThan(0.005)
  })

  it('is whole beside our kart and ahead of it', () => {
    for (const side of [-2, 0, 2])
      for (const ahead of [0, 3, 10])
        expect(thinned(rival(ahead, side)), `${ahead} ${side}`).toBe(1)
  })

  it('is hardly there once it hides an eighth of the picture', () => {
    expect(thinned(0.08)).toBe(1)
    expect(thinned(0.125)).toBeLessThan(0.5)
    expect(thinned(0.2)).toBeLessThan(0.21)
    expect(thinned(0.3)).toBe(0)
  })

  it('is thin or gone near the lens, and hides nothing behind it', () => {
    // Nearer than 2.8 m it is left out anyway.
    for (const side of [-1.2, 0, 1.2])
      expect(thinned(rival(-3.5, side)), `${side}`).toBeLessThan(0.25)
    expect(rival(-9, 0)).toBe(0)
  })
})
