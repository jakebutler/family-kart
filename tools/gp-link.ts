import * as T from 'three'
import { type ArenaDef, ARENAS } from '../packages/battle'
import { COURSES } from '../packages/gp/courses'
import { LABS } from '../packages/gp/courses/labs'
import { setGpTrack } from '../packages/gp/session'
import { compileTrack } from '../packages/gp/track'
import { BattleWorld } from '../packages/view/battle'
import { GpWorld, type GpQuality } from '../packages/view/gp'
import '../packages/view/gp/all'
import { look } from '../packages/view/gp/light'
import { skinsOf } from '../packages/view/gp/skins'

const params = new URLSearchParams(location.search)
const quality = params.get('quality') as GpQuality
const course = params.get('course')!
const arena = (ARENAS as Record<string, ArenaDef | undefined>)[course]
const gl = new T.WebGLRenderer({
  canvas: document.querySelector('canvas')!,
  antialias: false,
})
// Each fault is told below, with its line.
gl.debug.onShaderError = () => {}
const opts = {
  quality,
  phone: quality === 'low',
  holiday: params.get('holiday') === '1',
}
function build() {
  if (arena) return BattleWorld.arena(arena, opts)
  const track = compileTrack({ ...COURSES, ...LABS }[course])
  setGpTrack(track)
  return new GpWorld(track, opts)
}
const world = build()
const film = world.aside(gl)

/** Links every shader of the course. Returns what is wrong with them. */
async function link() {
  if (film) {
    await skinsOf(gl, look.skin).ready(gl)
    await world.env?.ready(gl)
  }
  const lens = new T.PerspectiveCamera(60, 1, 0.1, 200)
  await gl.compileAsync(world.scene, lens)
  if (film) await world.finish.ready(gl)
  await world.shadows?.ready(gl)
  const c = gl.getContext()
  const programs = gl.info.programs as unknown as {
    program: WebGLProgram
    vertexShader: WebGLShader
    fragmentShader: WebGLShader
  }[]
  const faults: string[] = []
  for (const p of programs) {
    if (c.getProgramParameter(p.program, c.LINK_STATUS)) continue
    const before = faults.length
    for (const shader of [p.vertexShader, p.fragmentShader]) {
      const lines = (c.getShaderSource(shader) ?? '').split('\n')
      const log = c.getShaderInfoLog(shader) ?? ''
      for (const [text, n] of log.matchAll(/ERROR: \d+:(\d+):.*/g))
        faults.push(`${text}\n    ${lines[Number(n) - 1]?.trim()}`)
    }
    if (faults.length === before)
      faults.push(c.getProgramInfoLog(p.program) || 'A program does not link.')
  }
  return { programs: programs.length, faults }
}

Object.assign(window, { link })
