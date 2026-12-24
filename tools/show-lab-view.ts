// The page behind show-lab.mjs: the world of the title and the lobby.
import * as T from 'three'
import type { GpQuality } from '../packages/view/gp/quality'
import { look } from '../packages/view/gp/light'
import { ShowWorld, type Shot } from '../packages/view/show/world'
import { setCrew } from '../packages/contracts/crew'
import { SHOTS, type ShotName } from '../packages/view/show/shots'

const ask = new URLSearchParams(location.search)
const quality = (ask.get('quality') ?? 'high') as GpQuality
const canvas = document.querySelector('canvas')!
const gl = new T.WebGLRenderer({ canvas, antialias: false })
gl.autoClear = false
gl.setPixelRatio(1)
gl.setSize(innerWidth, innerHeight, false)
gl.info.autoReset = false
const skin = Number(ask.get('skin'))
const cam = new T.PerspectiveCamera()

async function begin() {
  await document.fonts.load("900 40px 'Grandstander'")
  const work = ShowWorld.paced({
    quality,
    phone: quality === 'low',
    holiday: ask.get('holiday') !== '0',
  })
  const spent = new Map<string, number>()
  let last = performance.now()
  let world: ShowWorld
  for (;;) {
    const step = work.next()
    if (skin && look.skin) look.skin = Math.min(look.skin, skin)
    const now = performance.now()
    if (step.done) {
      world = step.value
      break
    }
    spent.set(step.value, (spent.get(step.value) ?? 0) + now - last)
    last = now
  }
  Object.assign(window, {
    show: {
      world,
      spent: [...spent].map(([k, v]) => `${k} ${Math.round(v)}`).join(', '),
      prize(looks: number[]) {
        setCrew(looks)
        world.prize(looks.map((_, seat) => ({ seat, place: seat + 1 })))
      },
      play(seconds: number) {
        for (let i = 0; i < seconds * 60; i++) world.play(1000 / 60)
      },
      draw(name: ShotName | Shot) {
        const s = typeof name === 'string' ? SHOTS[name] : name
        gl.setRenderTarget(null)
        gl.setScissorTest(false)
        gl.clear()
        gl.setScissorTest(true)
        gl.info.reset()
        world.aimAt(cam, s, innerWidth / innerHeight)
        world.draw(gl, cam, 0, 0, innerWidth, innerHeight)
        const { calls, triangles } = gl.info.render
        return { calls, triangles }
      },
    },
  })
}
void begin()
