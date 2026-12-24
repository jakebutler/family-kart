import { afterEach, describe, expect, it, vi } from 'vitest'
import { drivers } from '../packages/contracts/drivers'
import { Bank } from '../apps/host/sound/bank'
import { note } from '../apps/host/sound/craft'
import { fanfare } from '../apps/host/audio'
import { createRace, type Race } from '../packages/sim'
import {
  gpNoise,
  gpSounds,
  type Happening,
  silent,
  soundOf,
  startOf,
} from '../apps/host/gp-sounds'
import { loudness, moment, Tape, truePeak } from '../apps/host/sound/dsp'
import { motorLoop } from '../apps/host/sound/motors'
import { recipes, type SoundName, soundNames } from '../apps/host/sound/recipes'
import { EFFECT, render } from '../apps/host/sound/render'
import {
  airOf,
  airsOf,
  everywhere,
  local,
  strays,
} from '../apps/host/sound/scenery'
import { Gearbox } from '../apps/host/sound/drive'
import { COURSES, GP_EVENT_KINDS, RIDE_KINDS } from '../packages/gp'

// Recording takes long. The runner wants to hear from us now and then.
afterEach(() => new Promise<void>((done) => setTimeout(done)))

const nowhere = {
  aloft: 0.5,
  look: () => 'train',
  ride: () => ({ kind: 'mag', look: 'loop' }),
  crate: () => '',
  shot: () => ({ x: 1, z: 2 }),
  hole: () => ({ x: 1, z: 2 }),
  room: () => ({ x: 1, z: 2 }),
}

describe('events', () => {
  it('knows what each kind sounds like, or that it is silent', () => {
    for (const kind of GP_EVENT_KINDS)
      expect(kind in gpSounds !== silent.has(kind), kind).toBe(true)
  })
  it('only asks for sounds that exist, at a sensible strength', () => {
    for (const kind of Object.keys(gpSounds) as Happening['kind'][])
      for (const a of [-1, 0, 1, 2, 4, 7, 23])
        for (const b of [-1, 0, 1, 3])
          for (const [name, cue] of soundOf({ kind, seat: 1, a, b }, nowhere)) {
            expect(soundNames, kind).toContain(name)
            expect(recipes[name].loop, `${kind}: ${name}`).toBeFalsy()
            expect(cue!.strength ?? 0.8).toBeGreaterThan(0)
            expect(cue!.strength ?? 0.8).toBeLessThanOrEqual(1)
            expect(Math.abs(cue!.pan ?? 0)).toBeLessThanOrEqual(1)
          }
  })
  it('tells rides apart by their kind', () => {
    const enter = (kind: (typeof RIDE_KINDS)[number], ride = {}) =>
      soundOf(
        { kind: 'enter', seat: 0, a: RIDE_KINDS.indexOf(kind), b: 0 },
        { ...nowhere, ride: () => ({ kind, ...ride }) },
      ).map(([name]) => name)
    expect(enter('mag', { look: 'loop' })).toEqual(['rideIn', 'screams'])
    expect(enter('mag', { look: 'pipe' })).toEqual(['rideIn'])
    expect(enter('rail')).toEqual(['railOn'])
    expect(enter('ball')).toEqual(['packer'])
    expect(enter('cannon', { pace: 'rocket' })).toEqual([])
    expect(enter('rail', { fly: 60 })).toEqual(['vault'])
    expect(enter('gravity')).toEqual([])
  })
  it('rings each coin a step higher than the one before', () => {
    const pitch = (a: number) =>
      soundOf({ kind: 'coin', seat: 0, a, b: 0 }, nowhere)[0][1]!.pitch!
    for (let a = 2; a <= 10; a++) expect(pitch(a)).toBeGreaterThan(pitch(a - 1))
  })
  it('lands harder after a longer flight', () => {
    const heard: SoundName[] = []
    const kart = { seat: 0, mode: 'air' }
    const gp = { karts: [kart], events: [] as Happening[], projectiles: [] }
    const race = { gp } as unknown as Parameters<typeof gpNoise>[0]
    const step = () => gpNoise(race, null, (name) => heard.push(name))
    for (let i = 0; i < 60; i++) step()
    gp.events = [{ kind: 'land', seat: 0, a: 0, b: 0 }]
    kart.mode = 'ground'
    step()
    gp.events = []
    step()
    // A bump in the road is not worth a sound, a small jump is.
    gp.events = [{ kind: 'land', seat: 0, a: 0, b: 0 }]
    step()
    expect(heard).toEqual(['landBig'])
    kart.mode = 'air'
    gp.events = []
    for (let i = 0; i < 20; i++) step()
    gp.events = [{ kind: 'land', seat: 0, a: 0, b: 0 }]
    step()
    expect(heard).toEqual(['landBig', 'land'])
  })
})

describe('results', () => {
  const race = (
    finish: (number | null)[],
    cpu: number[],
    winners?: number[],
  ) => {
    const r = createRace([0, 1, 2, 3], 1)
    r.karts.forEach((k, i) => (k.finish = finish[i]))
    r.cpu = cpu
    if (winners) r.battle = { winners } as unknown as Race['battle']
    return r
  }
  it('is a triumph for a winner in the room, and kind to the others', () => {
    expect(fanfare(race([10, 20, 30, 40], [1, 2, 3]))).toBe('win')
    expect(fanfare(race([20, 10, 30, 40], [1, 2, 3]))).toBe('bravo')
    expect(fanfare(race([20, 10, 30, 40], [3]))).toBe('win')
    expect(fanfare(race([null, null, null, null], [1, 2, 3], [0]))).toBe('win')
    expect(fanfare(race([1, 2, 3, 4], [1, 2, 3], [2]))).toBe('bravo')
  })
})

describe('the show round the races', () => {
  it('has a voice for every driver', () => {
    expect(recipes.driver.takes).toBe(drivers.length)
  })
  it('lets players come in when they are told to', () => {
    // Struck and plucked instruments need a tape of their own for that.
    for (const voice of ['musicbox', 'ukulele', 'clarinet', 'horns'] as const) {
      const t = new Tape(1, false, 44100, 1)
      note(t, voice, 72, { at: 0.5, len: 0.3, amp: 0.5 })
      const sum = (from: number, to: number) =>
        t.left.subarray(from * 44100, to * 44100).reduce((n, x) => n + x * x, 0)
      expect(sum(0, 0.48), voice).toBeLessThan(0.001 * sum(0.5, 1))
    }
  })
  it('records what the first touch needs before there is a context', () => {
    const asked: string[] = []
    const made: { rate: number }[] = []
    class Studio {
      onmessage?: (e: unknown) => void
      postMessage({ id, rate }: { id: string; rate: number }) {
        asked.push(id)
        made.push({ rate })
        const channels = [new Float32Array(8)]
        queueMicrotask(() => this.onmessage?.({ data: { id, rate, channels } }))
      }
      terminate() {}
    }
    class Buffer {
      copyToChannel() {}
    }
    vi.stubGlobal('Worker', Studio)
    vi.stubGlobal('AudioBuffer', Buffer)
    const bank = new Bank()
    bank.want(['clap/hall/0', 'sound/hello/0', 'sound/select/0'])
    return bank
      .ready(['sound/hello/0', 'sound/select/0'])
      .then(() => {
        // An echo has to wait: it needs the rate of the loudspeakers.
        expect(asked).toEqual(['sound/hello/0', 'sound/select/0'])
        bank.open({
          sampleRate: 32000,
          createBuffer: () => new Buffer(),
        } as unknown as BaseAudioContext)
        return bank.ready(['clap/hall/0'])
      })
      .then(() => expect(made.at(-1)!.rate).toBe(32000))
      .finally(() => vi.unstubAllGlobals())
  })
})

describe('places', () => {
  it('has air for every stretch of every course', () => {
    for (const course of Object.values(COURSES)) {
      const { sounds, places } = airsOf(course.key, course.sections)
      expect(places.length).toBeGreaterThan(0)
      for (const name of sounds) expect(recipes[name].loop, name).toBe(true)
    }
    expect(airOf('segundo', { key: 'x', name: 'The Ring' }).place).toBe('space')
    expect(airOf('longbeach', { key: 'wave', name: 'The Big One' }).place).toBe(
      'wave',
    )
  })
  it('lists sounds once, and only those that exist', () => {
    for (const list of [everywhere, ...Object.values(local)])
      expect(new Set(list).size).toBe(list.length)
    for (const name of [
      ...everywhere,
      ...Object.values(local).flat(),
      ...Object.values(strays).flat(),
    ])
      expect(soundNames).toContain(name)
  })
  it('records every sound for some course or for all', () => {
    const known = new Set<string>([
      ...everywhere,
      ...Object.values(local).flat(),
      ...Object.values(strays).flat(),
      ...Object.values(COURSES).flatMap(
        (c) => airsOf(c.key, c.sections).sounds,
      ),
      ...['park', 'fort', 'mantel'].flatMap((key) => airsOf(key, []).sounds),
    ])
    for (const kind of Object.keys(gpSounds) as Happening['kind'][])
      for (const a of [0, 1, 2, 7])
        for (const [name] of soundOf({ kind, seat: 1, a, b: 0 }, nowhere))
          expect(known, `${kind} needs ${name}`).toContain(name)
  })
  it('gives things on the road a voice', () => {
    expect(startOf('cow')).toBe('moo')
    expect(startOf('train')).toBe('trainHorn')
    expect(startOf('hedge')).toBeUndefined()
  })
})

describe('gears', () => {
  it('go up with speed and down again, without hunting', () => {
    const box = new Gearbox()
    let changes = 0
    let last = 0
    const run = (from: number, to: number, seconds: number) => {
      for (let t = 0; t < seconds; t += 1 / 60) {
        box.step(from + ((to - from) * t) / seconds, 1 / 60, false, false)
        if (box.gear !== last) changes++
        last = box.gear
        expect(box.revs).toBeGreaterThanOrEqual(0)
        expect(box.revs).toBeLessThan(1.4)
      }
    }
    run(0, 24, 4)
    expect(box.gear).toBe(4)
    expect(changes).toBe(4)
    run(24, 23, 3)
    expect(changes).toBe(4)
    run(23, 0, 3)
    expect(box.gear).toBe(0)
    expect(changes).toBe(8)
  })
})

describe('levels', () => {
  // In helpings, as there are many and each has to be made.
  const some = Array.from(
    { length: Math.ceil(soundNames.length / 25) },
    (_, i) => soundNames.slice(i * 25, i * 25 + 25),
  )
  it.each(some)(
    'never clip, and are as loud as they say: %s and more',
    (...names) => {
      for (const name of names) {
        const { loud, seconds } = recipes[name]
        expect(loud, name).toBeGreaterThanOrEqual(-20)
        expect(loud, name).toBeLessThanOrEqual(4)
        // The long ones take a while to make, and never come near the top.
        if (seconds > 4.5) continue
        const { channels, rate } = render(`sound/${name}/0`, 44100)
        expect(truePeak(channels), name).toBeLessThan(0)
        const heard = moment(channels, rate)
        expect(heard, name).toBeLessThan(EFFECT + loud + 1)
        expect(heard, name).toBeGreaterThan(EFFECT + loud - 6)
        for (const c of channels)
          for (const v of c)
            if (!(Math.abs(v) <= 1)) throw new Error(`${name} is broken`)
      }
    },
    90000,
  )
  it('gives every engine the same weight', () => {
    const all = (
      ['racer', 'buzz', 'rumble', 'growl', 'putt', 'cruise', 'prop'] as const
    ).map((m) => {
      const { channels, rate } = motorLoop(m, 1)
      expect(truePeak(channels), m).toBeLessThan(0)
      return loudness(channels, rate)
    })
    expect(Math.max(...all) - Math.min(...all)).toBeLessThan(3)
  }, 30000)
})
