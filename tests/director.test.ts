import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { Director, type Shot, type Star } from '../packages/view/gp/director'

const stage = {
  sees: () => 1,
  ground: () => 0,
  ahead: () => null,
}
const star = (seat: number, x: number): Star => ({
  seat,
  x,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: -20,
  yaw: 0,
  room: 0,
})

/** All shots of so many seconds. */
function shots(seconds: number, faces: boolean) {
  const director = new Director(stage)
  const cam = new T.PerspectiveCamera()
  const seen = new Set<Shot>()
  const dt = 1 / 30
  for (let t = 0; t < seconds; t += dt) {
    director.frame(cam, {
      stars: [star(0, 0), star(1, 3)],
      t,
      dt,
      aspect: 16 / 9,
      faces,
    })
    seen.add(director.shot)
  }
  return seen
}

describe('the director', () => {
  it('uses every kind of shot while a race goes on', () => {
    expect(shots(60, false)).toContain('sky')
    expect(shots(60, false)).toContain('chase')
  })

  it('shows faces in the best moment', () => {
    for (const shot of shots(60, true)) expect(['low', 'orbit']).toContain(shot)
  })
})
