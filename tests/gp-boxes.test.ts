import * as T from 'three'
import { afterEach, describe, expect, it } from 'vitest'
import { createRace } from '../packages/sim'
import { fallsCourse } from '../packages/gp/courses/falls'
import { initGp, stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import { boxHeight } from '../packages/gp/items'
import { at, compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import { applyGpView, compactGpView } from '../packages/gp/view-codec'
import '../packages/view/gp/all'
import { buildPickups } from '../packages/view/gp/pickups'

const track = compileTrack(fallsCourse)
const spots = track.boxes.flatMap((row) =>
  row.lanes.map((lane) => {
    const p = at(track, row.s, lane)
    return new T.Vector3(p.x, boxHeight(track, row, lane, p.y), p.z)
  }),
)

afterEach(() => setGpTrack(null))

function boot() {
  setGpTrack(track)
  const race = createRace([0], 1)
  initGp(race, track, {
    klass: 'rally',
    laps: 3,
    hazards: false,
    tune: defaultTune(),
    liveTune: false,
    assists: [false, false, false, false],
    autoGas: [false, false, false, false],
  })
  for (let i = 0; i < 180; i++) stepGp(race, new Map())
  return race
}
type Race = ReturnType<typeof boot>

/** Puts the kart on the road and lets it stand there for one step. */
function stand(race: Race, s: number, lat: number) {
  const p = at(track, s, lat)
  const k = race.gp!.karts[0]
  Object.assign(k, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: 0, vy: 0, vz: 0 })
  Object.assign(k, { mode: 'ground', wrapS: s, prevS: s, projI: p.i, lap: 1 })
  Object.assign(k, { hitLevel: p.level, armed: 1, groundedTicks: 12 })
  stepGp(race, new Map())
  return k
}
const taken = (race: Race) =>
  race.gp!.boxes.filter((b) => b.cool > 0).map((b) => b.id)

const none = new Proxy({}, { get: () => () => {}, set: () => true }) as never

/** Draws the race and says which boxes a camera next to each of them sees. */
function drawn(
  pickups: ReturnType<typeof buildPickups>,
  race: Race,
  t: number,
) {
  const { boxes, coins, karts } = race.gp!
  pickups.update(t, boxes, coins, karts, [], none)
  const cam = new T.PerspectiveCamera(60, 1, 0.1, 500)
  const m = new T.Matrix4()
  const p = new T.Vector3()
  return spots.flatMap((spot, i) => {
    cam.position.copy(spot).add(new T.Vector3(0, 1, 8))
    cam.lookAt(spot)
    cam.updateMatrixWorld()
    pickups.view(cam, 12)
    const seen = pickups.root.children.some((o) => {
      if (!(o instanceof T.InstancedMesh) || !o.visible) return false
      for (let n = 0; n < o.count; n++) {
        o.getMatrixAt(n, m)
        if (p.setFromMatrixPosition(m).distanceTo(spot) < 0.3) return true
      }
      return false
    })
    return seen ? [i] : []
  })
}

describe.each([
  ['the television', false, false],
  ['a phone', true, false],
  ['the television at Christmas', false, true],
])('item boxes on %s', (_, phone, holiday) => {
  const show = (race: Race) =>
    phone ? applyGpView(race, compactGpView(race), track) : race

  it('shows every box of the course', () => {
    const pickups = buildPickups(track, phone, holiday)
    expect(drawn(pickups, show(boot()), 1)).toEqual(spots.map((_, i) => i))
  })

  it('hides a box from the moment somebody has it until it can be taken again', () => {
    const race = boot()
    const pickups = buildPickups(track, phone, holiday)
    drawn(pickups, show(race), 1)
    const { boxes } = race.gp!
    boxes[1].cool = race.gp!.tune.boxRespawn
    expect(drawn(pickups, show(race), 2)).not.toContain(1)
    boxes[1].cool = 1
    expect(drawn(pickups, show(race), 3)).not.toContain(1)
    boxes[1].cool = 0
    drawn(pickups, show(race), 4)
    expect(drawn(pickups, show(race), 4.1)).toContain(1)
  })
})

describe('reaching for item boxes', () => {
  const row = track.boxes[0]
  const wide = Math.max(...row.lanes)
  const last = row.lanes.indexOf(wide)

  it('gives the box to a kart that passes well beside it', () => {
    const race = boot()
    const k = stand(race, row.s, wide + 2.8)
    expect(taken(race)).toEqual([last])
    expect(k.item).not.toBeNull()
  })

  it('takes only the nearer of two boxes', () => {
    const race = boot()
    const [a, b] = row.lanes
    stand(race, row.s, a + (b - a) * 0.4)
    expect(taken(race)).toEqual([0])
  })

  it('leaves a box that it does not touch to others when its hands are full', () => {
    const race = boot()
    race.gp!.karts[0].item = 'peel'
    stand(race, row.s, wide + 2.8)
    expect(taken(race)).toEqual([])
    stand(race, row.s, wide + 1)
    expect(taken(race)).toEqual([last])
    expect(race.gp!.karts[0].item).toBe('peel')
  })
})
