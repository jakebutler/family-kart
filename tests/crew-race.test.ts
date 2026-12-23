import { describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import { buildOf } from '../packages/contracts/crew'
import { compileTrack } from '../packages/gp/track'
import { fallsCourse } from '../packages/gp/courses/falls'
import { hashGp } from '../packages/gp/hash'
import { initGp, stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import { gpScriptedDrive } from '../packages/gp/testing'
import { defaultTune } from '../packages/gp/tune'
import type { GpViewMsg } from '../packages/gp/types'
import { applyGpView, buildGpViewMsg } from '../packages/gp/view-codec'
import { createRace } from '../packages/sim'

const track = compileTrack(fallsCourse)
const FIRST = [0, 10, 20, 30]

function start(looks?: number[]) {
  setGpTrack(track)
  const race = createRace([0, 1, 2, 3], 1)
  if (looks) race.looks = looks
  initGp(race, track, {
    klass: 'gp',
    laps: 3,
    hazards: true,
    tune: defaultTune(),
    liveTune: false,
    assists: [false, false, false, false],
    autoGas: [false, false, false, false],
    builds: looks?.map(buildOf),
  })
  return race
}
function drive(looks?: number[], ticks = 900) {
  const race = start(looks)
  for (let i = 0; i < ticks; i++) {
    const inputs = new Map<number, Input>()
    for (let seat = 0; seat < 4; seat++)
      inputs.set(seat, gpScriptedDrive(race, seat))
    stepGp(race, inputs)
  }
  return hashGp(race)
}

describe('drivers in a race', () => {
  it('leaves the race alone when only the clothes change', () => {
    const plain = drive(FIRST)
    expect(drive([1, 11, 22, 31])).toBe(plain)
    // Seats that nobody dressed drive as they always did.
    expect(drive()).toBe(plain)
  })

  it('races by the stat type of the driver, not by the seat', () => {
    const looks = [70, 0, 10, 60]
    expect(start(looks).gp!.karts.map((k) => k.build)).toEqual(
      looks.map(buildOf),
    )
    // The two of one type are alike in everything that counts.
    const twins = [40, 50, 60, 70, 80, 90].map((look) => [look, buildOf(look)])
    for (const [look, build] of twins) {
      const [mine] = start([look, 10, 20, 30]).gp!.karts
      const [first] = start([build * 10, 10, 20, 30]).gp!.karts
      expect(mine.stats).toEqual(first.stats)
    }
  })

  it('tells phones and replays who drives', () => {
    const race = start([71, 0, 42, 60])
    const sent = JSON.parse(JSON.stringify(buildGpViewMsg(race, 1)))
    const { race: got } = sent as GpViewMsg
    expect(got!.looks).toEqual([71, 0, 42, 60])
    const shown = applyGpView(
      got as unknown as Parameters<typeof applyGpView>[0],
      got!.gpView,
      track,
    )
    expect(shown.looks).toEqual([71, 0, 42, 60])
  })
})
