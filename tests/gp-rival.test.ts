import { Object3D, PerspectiveCamera } from 'three'
import { describe, expect, it } from 'vitest'
import { coverOf, leaving, shownAt } from '../packages/view/gp/chase'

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
        expect(shownAt(rival(ahead, side), false), `${ahead} ${side}`).toBe(
          true,
        )
  })

  it('leaves once it hides an eighth of the picture, and does not flicker', () => {
    expect(shownAt(0.07, false)).toBe(true)
    expect(shownAt(0.125, true)).toBe(false)
    // In between it stays as it is.
    expect(shownAt(0.09, true)).toBe(true)
    expect(shownAt(0.09, false)).toBe(false)
  })

  it('is never half there for longer than a fifth of a second', () => {
    let left = 1
    for (let i = 0; i < 12; i++) left = leaving(left, false, 1 / 60)
    expect(left).toBeCloseTo(0)
    for (let i = 0; i < 12; i++) left = leaving(left, true, 1 / 60)
    expect(left).toBeCloseTo(1)
    // A cut to another place takes no time at all.
    expect(leaving(1, false, 3)).toBe(0)
  })

  it('is gone near the lens, and hides nothing behind it', () => {
    // Nearer than 2.8 m it is left out anyway.
    for (const side of [-1.2, 0, 1.2])
      expect(shownAt(rival(-3.5, side), true), `${side}`).toBe(false)
    expect(rival(-9, 0)).toBe(0)
  })
})
