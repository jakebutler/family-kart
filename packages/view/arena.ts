import * as T from 'three'
import { HZ, type Race } from '../sim'
import type { ArenaDriver } from '../sim/arena'
import { names } from '../contracts'
import { crew } from '../contracts/crew'
import { parkSky, park } from './arena-park'
import { collisions } from './arena-impact'
import { character, pads, effects, indicators } from './arena-props'
import { dropKart } from './kart'

type Shot = 'Chase' | 'Skycam' | 'Orbit'

function frame(
  cam: T.PerspectiveCamera,
  d: ArenaDriver,
  shot: Shot,
  t: number,
) {
  const { x, z, yaw } = d
  if (shot === 'Skycam') {
    const arc = 0.25 * Math.sin(t * 0.55)
    cam.position.set(
      x * 0.57 + Math.sin(arc) * 13,
      30,
      z * 0.57 + Math.cos(arc) * 13,
    )
    cam.lookAt(x * 0.75, 0, z * 0.75)
  } else if (shot === 'Orbit') {
    // Stay on the field side of the boundary. Karts may pivot in place.
    const arc = t * 0.85
    cam.position.set(
      x * 0.78 + Math.sin(arc) * 9.5,
      10,
      z * 0.78 + Math.cos(arc) * 9.5,
    )
    cam.lookAt(x, 0.96, z)
  } else {
    const dx = Math.sin(yaw),
      dz = -Math.cos(yaw)
    cam.position.set(x - 7.25 * dx, 5.09, z - 7.25 * dz)
    cam.lookAt(x + dx * 4.62, 0.81, z + dz * 4.62)
  }
  cam.updateMatrixWorld()
}

export class ArenaView {
  caption = ''
  private scene = new T.Scene()
  private cam = new T.PerspectiveCamera(59, 1, 0.1, 240)
  private sky = parkSky()
  private blockers = park(this.scene)
  private pickups = pads(this.scene)
  private particles = effects(this.scene)
  private hud = indicators(this.scene)
  private hits = collisions(this.scene)
  private pilots = crew.map((look, i) => character(i, look))
  constructor(private gl: T.WebGLRenderer) {
    const sun = new T.DirectionalLight(0xfff2d9, 2.5)
    sun.position.set(-44, 76, 40)
    this.scene.fog = new T.Fog(0xcfeeff, 55, 145)
    this.scene.add(
      this.sky,
      sun,
      new T.HemisphereLight(0xfff7ed, 0xc2d6ff, 1.96),
    )
    for (const k of this.pilots) this.scene.add(k.kart)
    // Aiming, Bubble and Shield all introduce shaders on the first item
    // pickup. Warm them during grid setup, before controller heartbeats
    // become time critical. Some drivers defer compilation until rasterizing,
    // so actually draw one tiny frame. draw() immediately clears this pass.
    this.cam.position.set(0, 1.5, 7)
    this.cam.lookAt(0, 0.6, 0)
    gl.setScissorTest(true)
    gl.setViewport(0, 0, 8, 8)
    gl.setScissor(0, 0, 8, 8)
    gl.render(this.scene, this.cam)
  }

  /** Puts these drivers in their karts. Those who stay are left alone. */
  private seat(looks: readonly number[]) {
    looks.forEach((look, i) => {
      if (this.pilots[i].look === look) return
      dropKart(this.pilots[i].kart)
      this.pilots[i] = character(i, look)
      this.scene.add(this.pilots[i].kart)
    })
  }

  draw(r: Race, view?: number | 'director') {
    const gl = this.gl,
      cam = this.cam,
      a = r.arena
    this.caption = ''
    if (!a || !r.karts.length) return false
    const time = r.tick / HZ
    const alive = r.karts.filter(
      (k) => !k.retired && a.drivers[k.seat].balloons > 0,
    )
    const field = alive.length ? alive : r.karts
    const tv = view === 'director'
    const cut = Math.floor(time / 5)
    const subjects = tv
      ? [field[cut % field.length]]
      : typeof view === 'number'
        ? r.karts.filter((k) => k.seat === view)
        : r.views
          ? r.karts.filter((k) => r.views!.includes(k.seat))
          : r.karts
    const shot: Shot = tv
      ? (['Chase', 'Skycam', 'Orbit'] as const)[cut % 3]
      : 'Chase'
    if (tv) this.caption = names[subjects[0].seat] + ' · ' + shot
    const response = this.hits(a, r.tick)
    this.pickups(a, time)
    this.particles(a, time)
    this.seat(r.looks ?? crew)
    for (const p of this.pilots) p.kart.visible = false
    for (const k of r.karts) {
      const d = a.drivers[k.seat],
        p = this.pilots[k.seat]
      p.kart.visible = !k.retired
      p.kart.position.set(d.x, 0.01, d.z)
      p.kart.rotation.y = -d.yaw
      const { kick, roll, shield } = response[k.seat]
      p.body.position.y = kick * 0.19
      p.wheels.position.y = kick * 0.15
      p.body.rotation.x = -roll * 0.069
      p.body.rotation.z = -k.turn * 0.08 + roll * 0.18
      p.wheels.rotation.y = -k.turn * 0.16
      const won = r.done && alive.length === 1 && alive[0] === k
      p.animate(r.tick, k.v, k.turn, false, {
        joy: won ? 1 : 0,
        woe: kick > 0.05 || !d.balloons ? 1 : 0,
      })
      p.balloons.forEach((b, i) => {
        b.visible = i < d.balloons
        b.rotation.z =
          0.046 * Math.sin(time * 2.54 + i) - k.turn * 0.09 - roll * 0.29
        b.rotation.x =
          0.065 + 0.011 * k.v + 0.036 * Math.sin(time * 2.4 + k.seat)
      })
      p.aura.visible = !!(d.protection || d.shield)
      p.aura.rotation.y = time * 2
      const pulse = shield * Math.sin(shield * Math.PI)
      p.aura.scale.setScalar(1 + pulse * 0.53)
      p.shell.material.color.set(d.shield || shield ? '#4affef' : '#aec3ff')
      p.shell.material.opacity = 0.105 + (d.shield ? 0.09 : 0) + pulse * 0.37
    }

    const width = gl.domElement.width,
      height = gl.domElement.height
    const cols = subjects.length === 1 ? 1 : 2,
      rows = subjects.length <= 2 ? 1 : 2
    const w = Math.floor(width / cols),
      h = Math.floor(height / rows)
    gl.setScissorTest(false)
    gl.setClearColor(0x132347)
    gl.clear()
    gl.setScissorTest(true)
    cam.aspect = w / h
    cam.updateProjectionMatrix()
    subjects.forEach((k, i) => {
      const spectating = k.retired && !tv
      const seat = spectating ? field[k.seat % field.length].seat : k.seat
      const d = a.drivers[seat]
      frame(cam, d, shot, time)
      this.sky.position.set(cam.position.x, cam.position.y + 32, cam.position.z)
      this.hud(a, r.karts, seat, spectating, tv, cam, time)
      // If a bumper would mask the driver's rear, temporarily show just
      // its floor marking. Visibility is evaluated for each camera.
      for (const b of this.blockers) {
        const x = b.x - d.x,
          z = b.z - d.z
        const along = x * Math.sin(d.yaw) - z * Math.cos(d.yaw)
        const side = x * Math.cos(d.yaw) + z * Math.sin(d.yaw)
        b.m.visible =
          shot !== 'Chase' ||
          along >= 0 ||
          along < -8 ||
          Math.abs(side) > b.r + 0.8
      }
      const left = (i % cols) * w,
        bottom = height - (Math.floor(i / cols) + 1) * h
      gl.setViewport(left, bottom, w, h)
      gl.setScissor(left, bottom, w, h)
      gl.render(this.scene, cam)
    })
    return true
  }

  dispose() {
    const resources = new Set<T.BufferGeometry | T.Material | T.Texture>()
    this.scene.traverse((m) => {
      if (!(m instanceof T.Mesh || m instanceof T.Sprite)) return
      if (m instanceof T.InstancedMesh) m.dispose()
      if (m instanceof T.Mesh) resources.add(m.geometry)
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        resources.add(mat)
        if (mat.map) resources.add(mat.map)
      }
    })
    for (const item of resources) item.dispose()
    // Track owns the shared renderer and its canvas.
  }
}
