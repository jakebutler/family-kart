// The page behind battle-shoot.mjs: a battle of computer drivers, stepped to
// any moment and drawn in one to four panes.
import * as T from 'three'
import {
  ARENA_KEYS,
  type ArenaKey,
  arenaOf,
  battleBot,
  initBattle,
  stepBattle,
} from '../packages/battle'
import type { Input } from '../packages/contracts'
import { createRace, type Race } from '../packages/sim'
import { BattleWorld } from '../packages/view/battle/world'
import { look } from '../packages/view/gp/light'
import type { GpQuality } from '../packages/view/gp/quality'
import { battleAims, battleHud, battleHudCss } from '../apps/host/battle-hud'
import { gpHudCss } from '../apps/host/gp-hud'

const ask = new URLSearchParams(location.search)
const key = (ask.get('arena') ?? 'park') as ArenaKey
if (!ARENA_KEYS.includes(key)) throw Error(`No arena ${key}`)
const quality = (ask.get('quality') ?? 'high') as GpQuality
const canvas = document.querySelector('canvas')!
const gl = new T.WebGLRenderer({ canvas, antialias: false })
gl.autoClear = false
gl.setPixelRatio(1)
gl.setSize(innerWidth, innerHeight, false)
gl.info.autoReset = false

// Finer surfaces take a machine without a graphics chip a minute to paint.
const skin = Number(ask.get('skin'))
if (skin && look.skin) look.skin = Math.min(look.skin, skin)
const race: Race = createRace([0, 1, 2, 3], Number(ask.get('seed') ?? 1))
const no = [false, false, false, false]
initBattle(race, {
  arena: key,
  klass: 'gp',
  assists: no,
  autoGas: no,
  level: 'hard',
})
const def = arenaOf(key)
const world = BattleWorld.arena(def, { quality, phone: quality === 'low' })
const cams = [0, 1, 2, 3].map(() => new T.PerspectiveCamera())

function step() {
  const inputs = new Map<number, Input>()
  for (const k of race.karts)
    inputs.set(k.seat, battleBot(race, k.seat, 'normal'))
  stepBattle(race, inputs)
}

/** The panes with all that is written on them, as on the TV. */
function signs(seats: number[]) {
  const views = document.getElementById('views')
  if (!views) return
  gpHudCss()
  battleHudCss()
  document.body.dataset.phase = 'race'
  if (views.childElementCount !== seats.length) {
    views.className = 'players' + seats.length
    views.innerHTML = seats
      .map(
        (s) =>
          `<div class="pane" style="--n:5" id="pane${s}"><b class="flag" style="--c:#38a">P${s + 1} · Pilot</b><b class="place"></b><div class="progress"><div></div></div><span class="distance"></span><div class="over"></div></div>`,
      )
      .join('')
  }
  for (const s of seats) {
    const pane = document.getElementById('pane' + s)!
    battleHud(race, s, pane, true, true, world.captions[s] ?? '')
    battleAims(race, s, pane, world.spots[s])
  }
}

/** Draws the panes of these seats, or the view of a camera set by hand. */
function draw(seats: number[], by?: number[], clear = 0) {
  gl.setRenderTarget(null)
  gl.setScissorTest(false)
  gl.clear()
  gl.setScissorTest(true)
  gl.info.reset()
  const cols = seats.length === 1 ? 1 : 2
  const rows = seats.length <= 2 ? 1 : 2
  const w = Math.floor(innerWidth / cols)
  const h = Math.floor(innerHeight / rows)
  seats.forEach((seat, i) => {
    const cam = cams[i]
    if (by) {
      cam.position.set(by[0], by[1], by[2])
      cam.up.set(0, 1, 0)
      cam.lookAt(by[3], by[4], by[5])
      cam.fov = by[6] || 60
      cam.aspect = w / h
      cam.near = 0.1
      cam.far = 720
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld(true)
      world.followSky(cam, clear)
    } else world.camera(seat, cam, w / h, 16.7)
    world.draw(
      gl,
      cam,
      (i % cols) * w,
      innerHeight - (Math.floor(i / cols) + 1) * h,
      w,
      h,
    )
  })
  if (!by) signs(seats)
  const { calls, triangles } = gl.info.render
  return { calls, triangles, tick: race.tick, done: race.done }
}

/** Names what the world is made of after the fields that hold it. */
function label() {
  const seen = new Set<unknown>()
  const walk = (v: unknown, name: string, deep: number) => {
    if (!v || typeof v !== 'object' || seen.has(v)) return
    seen.add(v)
    if (v instanceof T.Scene) return
    if (v instanceof T.Object3D) {
      v.name ||= name
      return
    }
    if (deep > 3 || ArrayBuffer.isView(v)) return
    const list = v instanceof Map || v instanceof Set ? [...v.values()] : v
    for (const [k, o] of Object.entries(list))
      if (k !== 'race')
        walk(o, Array.isArray(list) ? name : `${name}.${k}`, deep + 1)
  }
  for (const [k, v] of Object.entries(world)) walk(v, k, 0)
}

/**
 * What a moment of play costs: triangles in one frame by pass, which is the
 * size of what is drawn into, and by the name of the thing. `frames` go by,
 * for much is drawn only now and then: this is the mean, and the worst one.
 */
function weigh(seats: number[], frames = 24) {
  label()
  const sums: Record<string, Record<string, [tris: number, calls: number]>> = {}
  const once = gl.renderBufferDirect
  gl.renderBufferDirect = (cam, scene, geometry, material, object, group) => {
    const was = gl.info.render.triangles
    once.call(gl, cam, scene, geometry, material, object, group)
    const n = gl.info.render.triangles - was
    const to = gl.getRenderTarget()
    const key = `${to ? `${to.width}x${to.height}` : 'screen'}${cam instanceof T.OrthographicCamera ? ' flat' : ''}`
    let name = ''
    for (let o: T.Object3D | null = object; o && !name; o = o.parent)
      name = o.name
    const row = ((sums[key] ??= {})[name || object.type] ??= [0, 0])
    row[0] += n / frames
    row[1] += 1 / frames
  }
  const all: number[] = []
  for (let i = 0; i < frames; i++) {
    step()
    world.update(race, 16.7, seats.length)
    all.push(draw(seats).triangles)
  }
  gl.renderBufferDirect = once
  return { all, sums }
}

/** Until everything on the panes has come to rest. */
async function settle(seats: number[]) {
  for (const until = performance.now() + 700; performance.now() < until;) {
    signs(seats)
    await new Promise(requestAnimationFrame)
  }
}

const api = {
  weigh,
  settle,
  /** Plays on to a second on the clock, with the lenses following at the end. */
  play(to: number, seats: number[]) {
    while ((race.battle!.clock < to * 60 || to < 0) && !race.done) {
      step()
      if (to < 0 && race.gp!.countdownTick >= (3 + to) * 60) break
      if (race.battle!.clock > to * 60 - 100 || race.gp!.flow === 'countdown') {
        world.update(race, 16.7, seats.length)
        seats.forEach((s, i) => world.camera(s, cams[i], 16 / 9, 16.7))
      }
    }
  },
  draw,
  /** Puts the clock on, for what happens late: the battle may end before. */
  jump(to: number) {
    race.battle!.clock = Math.max(race.battle!.clock, to * 60)
  },
  /** Plays until something happens, then so many ticks more. */
  until(kind: string, more: number, seats: number[], who = -1) {
    for (let i = 0; i < 60 * 160 && !race.done; i++) {
      step()
      world.update(race, 16.7, seats.length)
      seats.forEach((s, n) => world.camera(s, cams[n], 16 / 9, 16.7))
      const e = race.gp!.events.find(
        (e) => e.kind === kind && (who < 0 || e.seat === who),
      )
      if (!e) continue
      // The race uses its events again.
      const what = { ...e }
      for (let k = 0; k < more; k++) {
        step()
        world.update(race, 16.7, seats.length)
        seats.forEach((s, n) => world.camera(s, cams[n], 16 / 9, 16.7))
      }
      return what
    }
  },
  race,
  world,
  ready: true,
}
Object.assign(window, { battle: api })
