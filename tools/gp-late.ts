// The page behind tests/late.mjs: opens a course or an arena as the TV does,
// lets computer drivers play it to the end, and writes down what the graphics
// chip has to build after the light has gone green.
import * as T from 'three'
import { battleBot, initBattle, setArena, stepBattle } from '../packages/battle'
import { ARENAS } from '../packages/battle/arenas'
import type { ArenaKey } from '../packages/battle/types'
import type { Input } from '../packages/contracts'
import {
  compileTrack,
  COURSES,
  defaultTune,
  gpBot,
  initGp,
  setGpTrack,
  stepGp,
} from '../packages/gp'
import { createRace, type Race } from '../packages/sim'
import { Track } from '../packages/view'

type Program = { id: number; name: string; type: string; cacheKey: string }
/** Something that was built while somebody drove. */
type Late = { what: string; when: string; why: string }

declare global {
  interface Window {
    forms: { fresh: string[] }
  }
}

const canvas = document.querySelector('canvas')!
const all = [0, 1, 2, 3]
const no = [false, false, false, false]

let track: Track | undefined
let race: Race
let newest = -1
let begun = false
let late: Late[] = []

const chip = () => (track as unknown as { renderer: T.WebGLRenderer }).renderer
const programs = () => chip().info.programs as unknown as Program[]
const fresh = () => programs().filter((p) => p.id > newest)

function grid(key: string, seed: number): Race {
  const race = createRace(all, seed)
  if (key in ARENAS)
    initBattle(race, {
      arena: key as ArenaKey,
      klass: 'rally',
      assists: no,
      autoGas: no,
      level: 'normal',
    })
  else
    initGp(race, compileTrack(COURSES[key]), {
      klass: 'gp',
      laps: 3,
      hazards: true,
      tune: defaultTune(),
      liveTune: false,
      assists: no,
      autoGas: no,
    })
  return race
}

/** In what the shader differs from the one that is most like it. */
function apart(p: Program) {
  const words = p.cacheKey.split(',')
  let best = { n: Infinity, text: '' }
  for (const q of programs()) {
    if (q.id >= p.id) continue
    const other = q.cacheKey.split(',')
    if (other.length !== words.length) continue
    const odd = words.flatMap((w, i) =>
      w === other[i] ? [] : [`${i}: ${other[i]} -> ${w}`.slice(0, 90)],
    )
    if (odd.length < best.n) best = { n: odd.length, text: odd.join('; ') }
  }
  return best.text || 'nothing like it'
}

function name(o: T.Object3D) {
  const names: string[] = []
  for (let p: T.Object3D | null = o; p; p = p.parent) {
    const field = Object.entries(world()).find(([, v]) => {
      const it = v as { root?: unknown; mesh?: unknown } | null
      return it && (it === (p as unknown) || it.root === p || it.mesh === p)
    })?.[0]
    names.push(p.name || field || p.type)
  }
  return names.slice(0, 4).join(' < ')
}

const world = () => (track as unknown as { gpWorld: object }).gpWorld

function watch() {
  const gl = chip()
  const once = gl.renderBufferDirect
  gl.renderBufferDirect = (cam, scene, geometry, material, object, group) => {
    const shapes = gl.info.memory.geometries
    once.call(gl, cam, scene, geometry, material, object, group)
    const shown = window.forms.fresh.splice(0)
    const found = fresh()
    for (const p of found) newest = Math.max(newest, p.id)
    if (!begun) return
    const { battle, gp } = race
    const when = `tick ${race.tick}${battle ? ' clock ' + battle.clock : ''} ${gp!.flow}, ${[...new Set((gp!.recent ?? gp!.events).map((e) => e.kind))].join(' ')}`
    for (const p of found)
      late.push({
        what: `shader ${p.type} ${p.name} of ${name(object)}`,
        when,
        why: apart(p),
      })
    if (!found.length)
      for (const form of shown)
        late.push({ what: `form of ${name(object)}`, when, why: form })
    if (gl.info.memory.geometries > shapes)
      late.push({ what: `shape of ${name(object)}`, when, why: '' })
  }
}

const api = {
  async open(key: string, seed: number) {
    track?.dispose()
    track = undefined
    begun = false
    late = []
    newest = -1
    if (key in ARENAS) {
      setGpTrack(null)
      setArena(key as ArenaKey)
    } else {
      setArena(null)
      setGpTrack(compileTrack(COURSES[key]))
    }
    track = await Track.open(canvas)
    race = grid(key, seed)
    watch()
    track.draw(race)
    newest = Math.max(-1, ...programs().map((p) => p.id))
    return programs().length
  },
  /** Steps on, and draws every so many ticks: a pane for each of `views`. */
  play(ticks: number, every: number, views: number[], view: 'director' | null) {
    race.views = views
    const inputs = new Map<number, Input>()
    for (let i = 0; i < ticks && !race.done; i++) {
      for (const seat of all)
        inputs.set(
          seat,
          race.battle
            ? battleBot(race, seat, 'normal')
            : gpBot(race, seat, 'normal'),
        )
      if (race.battle) stepBattle(race, inputs)
      else stepGp(race, inputs)
      begun = race.gp!.flow !== 'countdown'
      if (i % every === 0) track!.draw(race, view ?? undefined)
    }
    return { done: race.done, tick: race.tick, clock: race.battle?.clock }
  },
  /** Lets the governor take a rung of its ladder. */
  rung(level: number) {
    const { governor } = (
      track as unknown as {
        pace: { governor: { level: number; ladder: unknown[] } }
      }
    ).pace
    governor.level = Math.min(governor.ladder.length - 1, level)
    return governor.level
  },
  late: () => late,
}
Object.assign(window, { late: api })
