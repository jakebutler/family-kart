// The lens during El Segundo's rocket flights stands far behind the kart. With
// "reduce motion" on it once fell back by six metres within a single picture.
import * as T from 'three'
import { expect, it } from 'vitest'
import * as gp from '../packages/gp'
import { createRace } from '../packages/sim'
import { blankChase, frameChase } from '../packages/view/gp/chase'

const track = gp.compileTrack(gp.COURSES.segundo)
const flights = track.rides!.flatMap((ride, i) =>
  ride.kind === 'cannon' && ride.lens ? [{ ride, i }] : [],
)

/** The largest step of the lens against its kart from one picture to the next. */
function largestStep(reduced: boolean, at: number) {
  const { ride, i } = flights[at]
  const race = createRace([0], 5)
  race.cpu = [0]
  gp.initGp(race, track, {
    klass: 'picnic',
    laps: 3,
    hazards: false,
    tune: gp.defaultTune(),
    liveTune: false,
    assists: [true, false, false, false],
    autoGas: [false, false, false, false],
    cornering: 0,
  })
  const step = () =>
    gp.stepGp(race, new Map([[0, gp.gpBot(race, 0, 'normal')]]))
  while (race.tick < 400 && race.phase !== 'racing') step()
  const k = race.gp!.karts[0]
  const s = ride.s0 - 60
  const p = track.samples[Math.round(s / 2)]
  Object.assign(k, { x: p.x, y: p.y, z: p.z, s, wrapS: s })
  k.yaw = Math.atan2(p.tx, -p.tz)
  const cam = new T.PerspectiveCamera(70, 16 / 9)
  const state = blankChase()
  const now = new T.Vector3()
  const was = new T.Vector3()
  let flown = false
  let after = 0
  let worst = 0
  for (let t = 0; t < 2400 && after < 60; t++) {
    step()
    const { tune } = race.gp!
    frameChase(cam, k, tune, state, 1 / 60, 16 / 9, reduced, t / 60, track)
    now.copy(cam.position).sub(new T.Vector3(k.x, k.y, k.z))
    if (k.ride === i) flown = true
    else if (flown) after++
    if (flown && (k.rideU ?? 1) > 0.5)
      worst = Math.max(worst, now.distanceTo(was))
    was.copy(now)
  }
  expect(flown).toBe(true)
  return worst
}

it.each([0, 1])('flight %i ends without a jump of the lens', (at) => {
  expect(flights).toHaveLength(2)
  expect(largestStep(true, at)).toBeLessThan(1.5)
  expect(largestStep(false, at)).toBeLessThan(1.5)
})
