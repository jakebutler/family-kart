import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { beside, lease } from '../packages/view/gp/lease'
import { lit, look } from '../packages/view/gp/light'

/** Stands for a world: lamps of its own and a sky. */
function build(night: number) {
  const lamps = new T.Texture()
  lit.uLampHue.value = lamps
  lit.uNight.value = night
  lit.uSunHue.value.setScalar(night)
  look.lamps = true
  return lamps
}
/** What `GpWorld.dispose` leaves behind. */
function dispose() {
  lit.uLampHue.value = null
  look.lamps = false
}

describe('two worlds on one page', () => {
  it('leaves the lamps on when a room gives up during a race', () => {
    build(0)
    const room = lease()
    const lamps = build(1)
    const course = lease()
    room.drop(dispose)
    course.claim()
    expect(lit.uLampHue.value).toBe(lamps)
    expect(lit.uNight.value).toBe(1)
    expect(look.lamps).toBe(true)
  })

  it('gives a course back as it was drawn last, not as it was built', () => {
    build(0)
    const course = lease()
    // The sun map is drawn and night falls once the race is on.
    const map = new T.DepthTexture(8, 8)
    lit.uSunMap.value = map
    lit.uNight.value = 1
    lit.uSunHue.value.setScalar(0.25)
    build(0)
    const room = lease()
    course.claim()
    room.claim()
    lit.uNight.value = 0.5
    course.claim()
    lit.uSunMap.value = map
    lit.uNight.value = 1
    lit.uSunHue.value.setScalar(0.25)
    room.claim()
    expect(lit.uNight.value).toBe(0.5)
    course.claim()
    expect(lit.uSunMap.value).toBe(map)
    expect(lit.uNight.value).toBe(1)
    expect(lit.uSunHue.value.r).toBe(0.25)
  })

  it('keeps the course while a room is built between its pictures', () => {
    build(0)
    const course = lease()
    lit.uNight.value = 1
    const work = beside(() => true)
    build(0)
    work.leave!()
    course.claim()
    expect(lit.uNight.value).toBe(1)
    work.enter!()
    expect(lit.uNight.value).toBe(0)
  })

  it('takes down the world that holds everything', () => {
    const lamps = build(0)
    const room = lease()
    build(1)
    const course = lease()
    course.drop(dispose)
    room.claim()
    expect(lit.uLampHue.value).toBe(lamps)
  })
})
