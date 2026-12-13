import * as T from 'three'
import type { Arena, ArenaContact } from '../sim/arena'
import { colors } from '../contracts'
import { paint } from './arena-park'

// The host, each phone and the replay can see different subsets of ticks.
// Reconstruct the whole burst from the recorded contact, with no world-space
// emitter left behind after an elimination, rewind or rematch.
const tau = Math.PI * 2
const ice = '#96f9ff',
  foam = '#fffde5',
  sun = '#ffe23c'
const slots = 8
function stamp(word: string, top: string, bottom: string) {
  return paint(512, 240, (c) => {
    c.translate(256, 120)
    c.rotate(-0.08)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    const shape = () => {
      c.beginPath()
      for (let i = 0; i < 30; i++) {
        const a = (tau * i) / 30,
          scale = i % 2 ? 0.67 : 1
        const x = Math.cos(a) * 224 * scale
        c.lineTo(x, Math.sin(a) * 95 * scale - x * 0.08)
      }
      c.closePath()
    }
    c.save()
    c.translate(0, 7)
    shape()
    c.fillStyle = '#10234f'
    c.fill()
    c.strokeStyle = '#10234f'
    c.lineWidth = 15
    c.stroke()
    c.restore()
    shape()
    c.fillStyle = bottom
    c.fill()
    c.strokeStyle = top
    c.lineWidth = 6
    c.stroke()
    c.textAlign = 'center'
    c.font = 'italic 1000 131px sans-serif'
    c.lineWidth = 26
    c.strokeStyle = '#101c44'
    c.strokeText(word, -4, 52, 410)
    c.strokeStyle = '#ffffff'
    c.lineWidth = 13
    c.strokeText(word, -4, 46, 410)
    c.strokeStyle = '#15213f'
    c.lineWidth = 7
    c.strokeText(word, -4, 46, 410)
    const grad = c.createLinearGradient(0, -44, 0, 54)
    grad.addColorStop(0, '#ffffff')
    grad.addColorStop(0.37, top)
    grad.addColorStop(1, bottom)
    c.fillStyle = grad
    c.fillText(word, -4, 46, 410)
  })
}
function pool(scene: T.Scene, geo: T.BufferGeometry, size: number) {
  const mesh = new T.InstancedMesh(
    geo,
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    size,
  )
  const transform = new T.Object3D(),
    tint = new T.Color()
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0, tint)
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
  mesh.count = 1
  scene.add(mesh)
  function add(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    if (mesh.count >= size) return
    transform.position.set(x, y, z)
    transform.scale.set(w, h, d)
    transform.rotation.set(rx, ry, rz, 'YXZ')
    transform.updateMatrix()
    mesh.setMatrixAt(mesh.count, transform.matrix)
    mesh.setColorAt(mesh.count++, tint.set(c))
  }
  return {
    add,
    reset() {
      mesh.count = 0
    },
    flush() {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) return
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor!.needsUpdate = true
    },
  }
}

function star() {
  const shape = new T.Shape()
  for (let j = 0; j < 8; j++) {
    const r = j % 2 ? 0.27 : 1
    shape[j ? 'lineTo' : 'moveTo'](
      r * Math.cos((j * tau) / 8),
      r * Math.sin((j * tau) / 8),
    )
  }
  shape.closePath()
  return new T.ShapeGeometry(shape)
}

function impactAge(e: ArenaContact, tick: number) {
  return Math.max(0, tick - e.tick) / 24
}

export function collisions(scene: T.Scene) {
  const images = {
    pop: stamp('POP!', sun, '#ff592f'),
    shield: stamp('BLOCK!', ice, '#2097ff'),
    clash: stamp('CLASH!', '#ffc5fe', '#a96aff'),
  }
  const badges = Array.from({ length: slots }, () => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        transparent: true,
        depthWrite: false,
        map: images.pop,
        fog: false,
      }),
    )
    sprite.renderOrder = 11
    scene.add(sprite)
    return sprite
  })
  const sparks = pool(scene, new T.OctahedronGeometry(1), slots * 13)
  const chips = pool(scene, new T.BoxGeometry(1, 1, 1), slots * 17)
  const glints = pool(scene, star(), slots * 10)
  const rings = pool(
    scene,
    new T.RingGeometry(0.92, 1, 32).rotateX(-Math.PI / 2),
    slots * 2,
  )
  const arrays = [sparks, chips, glints, rings]
  const pilots = colors.map(() => ({ kick: 0, roll: 0, shield: 0 }))
  function recoil(seat: number, time: number, force: number) {
    const p = pilots[seat]
    if (!p) return
    const up = force * Math.sin(Math.min(1, time * 1.61) * Math.PI)
    p.kick = Math.max(p.kick, up)
    const tilt =
      force * Math.sin(time * 10) * (1 - time) ** 2 * (seat % 2 ? 1 : -1)
    if (Math.abs(tilt) > Math.abs(p.roll)) p.roll = tilt
  }
  return (arena: Arena, tick: number) => {
    for (const p of pilots) p.kick = p.roll = p.shield = 0
    for (const b of badges) b.visible = false
    for (const a of arrays) a.reset()
    let next = 0
    for (const e of arena.contacts ?? []) {
      const u = impactAge(e, tick)
      if (u >= 1 || e.tick > tick) continue
      const { kind, target } = e
      const x = e.x + (kind === 'scrape' ? Math.sin(e.yaw) * 0.89 : 0)
      const z = e.z - (kind === 'scrape' ? Math.cos(e.yaw) * 0.89 : 0)
      const burst = kind === 'pop' || kind === 'shield' || kind === 'clash'
      const touch = kind === 'bump' || kind === 'scrape'
      const trap = e.item === 'Ribbon'
      const splash = kind === 'shield' || kind === 'glance'
      const extent = burst ? 1 : touch ? 0.69 : 0.88
      const hue = touch
        ? sun
        : splash
          ? ice
          : kind === 'clash'
            ? '#ec99ff'
            : trap
              ? '#ff6584'
              : '#38dafa'
      const speed = 1 - (1 - u) ** 3
      const size = extent * (1 - u * u)
      const height = touch ? 0.79 : trap ? 0.47 : 0.92
      const victim = target === null ? colors[e.owner] : colors[target]
      // Keep labels above silhouettes. Wall, grazing and bumper contacts
      // use smaller, wordless streaks so successive glances remain quiet.
      if (burst && next < slots) {
        const badge = badges[next++]
        const width =
          (kind === 'pop' ? 3.65 : 4.13) *
          Math.min(1, 0.68 + u * 4.9) *
          (1 + 0.1 * Math.sin(u * 10))
        badge.visible = true
        badge.material.map = images[kind]
        badge.position.set(x, 2.93 + 0.99 * speed, z)
        badge.scale.set(width, width * 0.469, 1)
        badge.material.opacity = Math.min(1, (1 - u) * 4)
      }
      if (
        target !== null &&
        (kind === 'pop' || kind === 'bump' || kind === 'shield')
      ) {
        recoil(target, u, kind === 'pop' ? 1 : 0.45)
        if (kind === 'shield')
          pilots[target].shield = Math.max(pilots[target].shield, 1 - u)
      }
      if (touch) recoil(e.owner, u, kind === 'bump' ? 0.45 : 0.31)
      if (touch) {
        // Contact sparks rise just above the handlebars. At ground level the
        // two bodies in the same split-screen pane would hide the flash.
        for (let j = 0; j < 5; j++) {
          const a = e.yaw + (j * tau) / 5
          const cx = x + Math.sin(a) * (0.51 + 0.57 * speed)
          const cz = z + Math.cos(a) * (0.51 + 0.57 * speed)
          const y = 1.42 + ((j % 3) + 0.63) * speed * 0.73 - u * u
          glints.add(
            j % 2 ? foam : sun,
            cx,
            y,
            cz,
            0.32 * size,
            0.55 * size,
            1,
            0,
            e.yaw,
            0.38 * j,
          )
        }
      } else {
        const radius = extent * (0.48 + speed * 2.09)
        rings.add(u < 0.24 ? foam : hue, x, 0.092, z, radius, 1, radius)
        if (u < 0.6)
          rings.add(foam, x, 0.099, z, radius * 0.77, 1, radius * 0.77)
      }
      // Short radial streaks read at split-screen scale. Launch directions
      // and colors are stable across every camera, even during slow motion.
      const n = touch ? 9 : 13
      for (let i = 0; i < n; i++) {
        const theta = (i * tau) / n + e.id * 0.61
        const r = extent * (0.31 + speed * (1.01 + 0.35 * (i % 4)))
        const x1 = x + Math.sin(theta) * r,
          z1 = z + Math.cos(theta) * r
        const rise = 0.23 + (i % 3) * 0.35
        const y = height + rise * (1.5 * speed + 0.33) - u * u * 0.34
        const tint = i % 2 ? foam : hue
        sparks.add(
          tint,
          x1,
          y,
          z1,
          0.11 * size,
          0.12 * size,
          0.67 * size,
          -rise * 0.58,
          theta,
        )
        if (!touch && i < 9)
          glints.add(
            i % 2 ? foam : sun,
            x1,
            y + 0.44,
            z1,
            0.28 * size,
            0.43 * size,
            1,
            0.21,
            theta * 0.73,
            tau * u * 0.31,
          )
      }
      if (!burst) continue
      for (let i = 0; i < 17; i++) {
        const a = e.yaw + (tau * i) / 17 + e.id * 0.51
        const radius = 0.41 + speed * (1.06 + 0.7 * Math.sin(i * 11.1) ** 2)
        const x1 = x + radius * Math.cos(a),
          z1 = z + radius * Math.sin(a)
        const lift = 1.14 + (i % 5) * 0.92
        const y = height + speed * lift * 0.81 - 2.14 * u * u
        if (y < 0.09) continue
        chips.add(
          i % 3 === 0 ? foam : i % 3 === 1 ? hue : splash ? ice : victim,
          x1,
          y,
          z1,
          size * 0.115,
          size * (trap ? 0.56 : 0.24),
          size * 0.058,
          a + u * 12,
          i * 0.71 + tau * u,
          i + u * 3.85,
        )
      }
    }
    for (const a of arrays) a.flush()
    return pilots
  }
}
