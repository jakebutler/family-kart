import { describe, it, expect, afterEach } from 'vitest'
import {
  createRace,
  step,
  setRoute,
  pose,
  active,
  giftRows,
  LENGTH,
  gates,
  ordered,
} from '../packages/sim'
import {
  compileProject,
  sampleProject,
  parseRaceRoute,
} from '../packages/routes'
import { rosemary } from '../packages/routes/rosemary'
import { coursePackets, courseReceiver } from '../packages/contracts/course'
import { message } from '../packages/contracts'

afterEach(() => setRoute(null))
describe('Course handoff', () => {
  it('splits local routes into ordered messages small enough for the LAN relay', () => {
    const route = rosemary(),
      packets = coursePackets(route),
      receive = courseReceiver()
    expect(packets.length).toBeGreaterThan(1)
    for (const packet of packets) {
      const bytes = Buffer.byteLength(
        JSON.stringify({ t: 'message', slot: 4, data: packet }),
      )
      expect(bytes).toBeLessThan(8192)
      expect(receive(packet)).toEqual(packet.last ? route : undefined)
    }
    expect(receive(coursePackets(null)[0])).toBe(null)
    expect(receive(packets.at(-1))).toBeUndefined()
    expect(receive({ ...packets[0], last: true })).toBeUndefined()
  })
  it('never sends authoring coordinates or unexpected fields to the renderer', () => {
    const p = sampleProject()
    const route = parseRaceRoute({
      ...compileProject(p),
      center: p.center,
      token: 'denied',
    })
    const json = JSON.stringify(route)
    for (const key of ['lat', 'lon', 'center', 'token'])
      expect(json).not.toContain('"' + key + '"')
  })
  it('runs a whole studio race, dynamic gates and seam, then restores the short loop', () => {
    for (const route of [compileProject(sampleProject()), rosemary()]) {
      setRoute(route, true)
      expect(LENGTH).toBeCloseTo(route.length)
      expect(gates.slice(0, 3)).toEqual(route.gates)
      expect(giftRows).toHaveLength(6)
      const start = pose(0.001),
        end = pose(-0.001)
      expect(Math.hypot(start.x - end.x, start.z - end.z)).toBeCloseTo(0.002, 4)
      const race = createRace([0, 1, 2, 3])
      const pickups = new Set<number>()
      while (!race.done && race.tick < 14400) {
        const inputs = new Map(
          race.karts.map((k) => [
            k.seat,
            { steer: 0, brake: false, use: !!k.gift.held },
          ]),
        )
        step(race, inputs)
        for (const k of race.karts) if (k.gift.ticks) pickups.add(k.seat)
      }
      expect(pickups.size).toBe(4)
      expect(
        ordered(race).every(
          (k) => !active(k) && k.finish !== null && k.next === 4,
        ),
      ).toBe(true)
    }
    setRoute(null)
    expect(LENGTH).toBe(320)
    expect(giftRows).toHaveLength(0)
  })
  it('slows the kart in a marked hazard and only in its lane', () => {
    const r = rosemary()
    setRoute({
      ...r,
      hazards: [{ s: 30, kind: 'barrier', name: 'Barrier', offset: 2.4 }],
    })
    const race = createRace([0, 1])
    for (const [i, k] of race.karts.entries())
      Object.assign(k, { s: 29.9, v: 14, x: i ? 2.4 : -2.4, next: 0 })
    step(race, new Map())
    expect(race.karts[0].v).toBeGreaterThan(10)
    expect(race.karts[1].v).toBeLessThan(5)
  })
})
describe('Host control validation', () => {
  const p = {
    t: 'controls',
    gen: 'a'.repeat(32),
    seq: 1,
    epoch: 0,
    use: 0,
    steer: 0,
    brake: false,
    ready: true,
  }
  it('rejects invalid generation, sequence and non-finite controls', () => {
    for (const patch of [
      { gen: '' },
      { seq: -1 },
      { epoch: 0.1 },
      { use: -1 },
      { steer: Infinity },
      { steer: NaN },
      { steer: 1.01 },
      { ready: 'ready' },
    ])
      expect(message.safeParse({ ...p, ...patch }).success).toBe(false)
  })
  it('only accepts driver commands, even if a pad claims to have finished', () => {
    expect(
      message.parse({ ...p, finish: 100, position: 304, held: 'Dash' }),
    ).toEqual(p)
  })
})
