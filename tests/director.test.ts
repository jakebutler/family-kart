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
function shots(
  seconds: number,
  faces: boolean,
  look?: (cam: T.PerspectiveCamera) => void,
) {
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
    look?.(cam)
  }
  return seen
}

describe('the director', () => {
  it('uses every kind of shot while a race goes on', () => {
    expect(shots(60, false)).toContain('sky')
    expect(shots(60, false)).toContain('chase')
  })

  it('shows faces in the best moment', () => {
    let behind = 0
    let all = 0
    const seen = shots(60, true, (cam) => {
      all++
      // Both look towards minus z.
      if (cam.position.z > 0.5) behind++
    })
    for (const shot of seen) expect(['low', 'orbit']).toContain(shot)
    expect(behind / all).toBeLessThan(0.1)
  })
})
