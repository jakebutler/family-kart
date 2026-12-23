import { season } from '../contracts/holiday'
import * as T from 'three'
import { colors, names } from '../contracts'
import type { Kart } from '../sim'
import { ARENA, PADS, bearing, type Arena } from '../sim/arena'
import { batch, box } from './geometry'
import { buildKart } from './kart'
import { solid, paint } from './arena-park'
const turn = Math.PI * 2

function hoop(r: number, width: number, angle = turn) {
  return new T.RingGeometry(r - width, r, 36, 1, 0, angle).rotateX(-Math.PI / 2)
}

function balloon(seat: number, i: number) {
  const g = new T.Group()
  const dx = [-0.67, -1.59, -1.08][i],
    dy = [1.08, 1.21, 2.04][i]
  const profile = [
    [0, -0.56],
    [0.14, -0.42],
    [0.31, -0.24],
    [0.42, -0.01],
    [0.426, 0.17],
    [0.37, 0.33],
    [0.23, 0.45],
    [0, 0.5],
  ]
  const shell = new T.LatheGeometry(
    profile.map((p) => new T.Vector2(p[0], p[1])),
    14,
  )
  solid(g, shell, colors[seat], dx, dy, 0, 1)
  const end = solid(
    g,
    new T.ConeGeometry(0.093, 0.135, 7),
    colors[seat],
    dx,
    dy - 0.58,
    0,
    1,
  )
  end.rotation.x = 0.08
  const wire = box(
    g,
    '#fffaca',
    dx / 2,
    (dy - 0.61) / 2,
    0,
    0.022,
    Math.hypot(dx, dy - 0.61),
    0.022,
  )
  wire.rotation.z = -Math.atan2(dx, dy - 0.61)
  solid(
    g,
    new T.SphereGeometry(1, 8, 6),
    '#fffceb',
    dx - 0.18,
    dy + 0.248,
    0.313,
    0.074,
    0.112,
    0.038,
  ).rotation.z = -0.49
  batch(g)
  const m = g.children[0] as T.Mesh
  m.material = new T.MeshPhongMaterial({
    vertexColors: true,
    specular: '#fff5ce',
    shininess: 36,
  })
  g.position.set(-0.58, 0.81, 0.96)
  return g
}

function shield() {
  const g = new T.Group()
  const shell = new T.Mesh(
    new T.SphereGeometry(1.62, 20, 12),
    new T.MeshBasicMaterial({
      color: '#66faff',
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
    }),
  )
  shell.position.y = 0.84
  g.add(shell)
  const rings = new T.Group()
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const arc = solid(
        rings,
        hoop(1.57, 0.095, 1.61),
        '#63feff',
        0,
        0.65 + i * 0.16,
        0,
        1,
      )
      arc.rotation.y = (side < 0 ? Math.PI : 0) + i * 0.51
    }
  }
  solid(rings, hoop(1.53, 0.105), '#ffffff', 0, 0.079, 0, 1)
  solid(rings, hoop(1.72, 0.155), '#12cbff', 0, 0.077, 0, 1)
  batch(rings)
  g.add(rings)
  return { aura: g, shell }
}

export function character(seat: number, look: number) {
  const kart = buildKart(look, false, season.on)
  const balloons = [0, 1, 2].map((i) => balloon(seat, i))
  const { aura, shell } = shield()
  kart.kart.add(...balloons, aura)
  return { ...kart, look, balloons, aura, shell }
}

export function pads(scene: T.Scene) {
  const face = paint(256, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 225, 256)
    g.addColorStop(0, '#26f3ff')
    g.addColorStop(0.33, '#1286ff')
    g.addColorStop(0.73, '#7245e3')
    g.addColorStop(1, '#ff4bca')
    c.fillStyle = '#18274b'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#fff478'
    c.beginPath()
    c.roundRect(4, 4, 248, 248, 31)
    c.fill()
    c.fillStyle = g
    c.beginPath()
    c.roundRect(16, 16, 224, 224, 23)
    c.fill()
    c.fillStyle = '#ffffff3d'
    c.beginPath()
    c.moveTo(24, 24)
    c.lineTo(215, 24)
    c.lineTo(24, 147)
    c.fill()
    c.font = 'italic 900 206px sans-serif'
    c.textAlign = 'center'
    c.fillStyle = '#24346f'
    c.fillText('?', 119, 215)
    c.fillStyle = '#fffbdc'
    c.fillText('?', 119, 202)
  })
  const shape = new T.BoxGeometry(1.49, 1.49, 1.49)
  const mat = new T.MeshBasicMaterial({ map: face })
  const ring = new T.Group()
  solid(ring, hoop(ARENA.padRadius, 0.18), '#ffda32', 0, 0.026, 0, 1)
  solid(ring, hoop(1.46, 0.054), '#94fff7', 0, 0.029, 0, 1)
  for (let i = 0; i < 6; i++) {
    const t = (i * Math.PI) / 3
    box(
      ring,
      '#fff8c5',
      1.61 * Math.sin(t),
      0.061,
      1.61 * Math.cos(t),
      0.12,
      0.1,
      0.12,
    ).rotation.y = t + 0.78
  }
  batch(ring)
  const aura = ring.children[0] as T.Mesh
  const spots = PADS.map(({ x, z }) => {
    const tile = aura.clone(),
      gift = new T.Mesh(shape, mat)
    tile.position.set(x, 0, z)
    gift.position.set(x, 1.47, z)
    scene.add(tile, gift)
    return { tile, gift }
  })
  return (a: Arena, t: number) => {
    for (let i = 0; i < spots.length; i++) {
      const { tile, gift } = spots[i]
      gift.visible = tile.visible = a.pads[i] === 0
      gift.position.y = 1.51 + 0.17 * Math.sin(t * 3 + i)
      gift.rotation.set(0.17 * Math.sin(t * 1.75 + i), t * 1.47 + i, 0.12)
      tile.rotation.y = t
    }
  }
}

function bubbleEdge() {
  // Paint the rim in screen space over the three-dimensional core. Its two
  // highlights stay legible from the side and at overhead camera distances.
  return paint(160, 160, (c) => {
    c.translate(80, 80)
    const halo = c.createRadialGradient(0, 0, 25, 0, 0, 79)
    halo.addColorStop(0, '#ffffff00')
    halo.addColorStop(0.49, '#13d8ff66')
    halo.addColorStop(0.61, '#17c5fd')
    halo.addColorStop(0.69, '#ffffff')
    halo.addColorStop(0.74, '#103e84')
    halo.addColorStop(0.8, '#07ffee88')
    halo.addColorStop(1, '#c4f3ff00')
    c.fillStyle = halo
    c.fillRect(-80, -80, 160, 160)
    c.lineCap = 'round'
    c.strokeStyle = '#ffffff'
    c.lineWidth = 9
    c.beginPath()
    c.arc(0, 0, 46, 3.47, 4.23)
    c.stroke()
    c.lineWidth = 6
    c.strokeStyle = '#fff7a0'
    c.beginPath()
    c.arc(0, 0, 48, 0.7, 1.88)
    c.stroke()
  })
}
function bubble(map: T.Texture) {
  const g = new T.Group(),
    radius = ARENA.bubbleRadius
  // A stationary screen-facing highlight keeps the front visible even at a
  // glancing angle, while the color bands orbit in the direction of flight.
  const shell = new T.Mesh(
    new T.SphereGeometry(radius, 18, 12),
    new T.MeshPhongMaterial({
      color: '#1f92ff',
      specular: '#ffffff',
      shininess: 27,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    }),
  )
  const rim = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false }))
  rim.scale.setScalar(radius * 2.72)
  rim.renderOrder = 2
  const ring = new T.Mesh(
    new T.TorusGeometry(radius - 0.02, 0.039, 5, 30),
    new T.MeshBasicMaterial({ color: '#ffeb60' }),
  )
  ring.rotation.x = 0.5 * Math.PI
  const star = new T.Mesh(
    new T.OctahedronGeometry(0.49),
    new T.MeshBasicMaterial({ color: '#ffef62' }),
  )

  const trail = new T.Group()
  for (let i = 0; i < 5; i++) {
    const a = i * 2.6,
      size = 0.28 - i * 0.039
    solid(
      trail,
      new T.IcosahedronGeometry(size),
      i % 2 ? '#efffff' : '#25e7ff',
      Math.sin(a) * 0.17,
      Math.cos(a) * 0.22,
      0.86 + 0.36 * i,
      1,
      1,
      1.3,
    )
  }
  for (const side of [-1, 1])
    box(
      trail,
      '#cefaff',
      side * 0.44,
      0.02,
      0.93,
      0.075,
      0.09,
      1.68,
    ).rotation.y = -side * 0.23
  batch(trail)
  const shadow = new T.Group()
  solid(
    shadow,
    new T.CircleGeometry(0.54, 14).rotateX(-Math.PI / 2),
    '#165c5c',
    0,
    0.043,
    0,
    1,
  )
  solid(shadow, hoop(0.59, 0.063), '#6cffff', 0, 0.049, 0, 1)
  batch(shadow)
  const core = new T.Group()
  core.add(shell, rim, ring, star)
  g.add(core, trail, shadow)
  return { g, core, trail, ring, star }
}
function ribbon(owner: number) {
  const g = new T.Group(),
    r = ARENA.ribbonRadius
  solid(g, hoop(r, 0.11), '#13284c', 0, 0.044, 0, 1)
  solid(g, hoop(r - 0.08, 0.35), colors[owner], 0, 0.049, 0, 1)
  solid(g, hoop(r - 0.48, 0.52), '#482655', 0, 0.022, 0, 1)
  solid(g, hoop(r - 0.39, 0.078), '#fffadb', 0, 0.056, 0, 1)
  solid(g, hoop(r - 0.58, 0.13), colors[owner], 0, 0.046, 0, 1)
  for (let j = 0; j < 12; j++) {
    const a = (j * turn) / 12
    box(
      g,
      '#fff988',
      1.82 * Math.sin(a),
      0.09,
      1.82 * Math.cos(a),
      0.25,
      0.13,
      0.13,
    ).rotation.y = a + 0.41
  }
  for (const s of [-1, 1]) {
    solid(
      g,
      new T.TorusGeometry(0.46, 0.155, 6, 12),
      colors[owner],
      s * 0.46,
      0.67,
      0,
      1,
      0.74,
      1,
    ).rotation.z = s * 0.31
    box(g, colors[owner], s * 0.31, 0.26, 0.065, 0.27, 0.58, 0.16).rotation.z =
      s * 0.71
  }
  solid(g, new T.DodecahedronGeometry(0.23), '#ffcf43', 0, 0.52, 0, 1)
  batch(g)
  // The toothed inner edge appears only once the trap can pop a balloon.
  const danger = new T.Group()
  for (let i = 0; i < 8; i++) {
    const a = (i * turn) / 8
    for (const side of [-1, 1]) {
      const x = side * 0.095
      box(
        danger,
        '#fff2c5',
        1.04 * Math.sin(a) + x * Math.cos(a),
        0.066,
        1.04 * Math.cos(a) - x * Math.sin(a),
        0.096,
        0.054,
        0.37,
      ).rotation.y = a + side * 0.66
    }
  }
  batch(danger)
  g.add(danger)
  return { g, danger }
}

export function effects(scene: T.Scene) {
  // Retain a pool for bursts of simultaneous item use across many rematches.
  const map = bubbleEdge()
  const bubbles = [bubble(map)]
  const ribbons = colors.map((_, owner) => ribbon(owner))
  scene.add(...ribbons.map((r) => r.g), ...bubbles.map((b) => b.g))
  return (arena: Arena, t: number) => {
    for (const e of ribbons) e.g.visible = false
    let count = 0
    for (const effect of arena.effects) {
      if (effect.kind === 'Ribbon') {
        const { g: r, danger } = ribbons[effect.owner]
        danger.visible = effect.age >= 30
        danger.rotation.y = -t * 1.82
        danger.scale.setScalar(1 + 0.09 * Math.sin(t * 12))
        r.visible = true
        r.position.set(effect.x, 0, effect.z)
        r.scale.setScalar(effect.age >= 30 ? 1 : 0.5 + effect.age / 60)
        r.rotation.y =
          effect.age < 30 ? effect.age * 0.05 : 1.5 + (effect.age - 30) * 0.011
        if (effect.age >= 270)
          r.scale.y = 0.68 + 0.27 * Math.cos(effect.age * 0.47)
      } else {
        if (!bubbles[count]) {
          const b = bubble(map)
          bubbles.push(b)
          scene.add(b.g)
        }
        const b = bubbles[count++]
        b.g.visible = true
        b.g.position.set(effect.x, 0, effect.z)
        b.g.rotation.y = -effect.yaw
        b.trail.position.y = b.core.position.y =
          0.97 + 0.086 * Math.sin(effect.age * 0.21)
        b.core.rotation.z = t * 4
        b.star.rotation.y = t * 5.1
        b.trail.rotation.z = t * 6
        b.trail.scale.z = Math.min(1, effect.age / 10)
        b.ring.material.color.set(colors[effect.owner])
      }
    }
    for (; count < bubbles.length; count++) bubbles[count].g.visible = false
  }
}

function icon(map: T.Texture) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map,
      depthTest: false,
      depthWrite: false,
      fog: false,
    }),
  )
  sprite.renderOrder = 20
  return sprite
}

// Small floor chevrons show the assisted launch direction. An auto-aimed
// bubble leads a crossing rival slightly so the cue must use the same bearing
// as the item itself. The target ring stays pinned to the actual rival.
function lockLine(scene: T.Scene) {
  const line = new T.Group(),
    chevrons: T.Group[] = []
  for (let i = 0; i < 6; i++) {
    const pair = new T.Group()
    for (const side of [-1, 1]) {
      box(
        pair,
        '#214872',
        side * 0.19,
        0.108,
        0,
        0.18,
        0.048,
        0.65,
      ).rotation.y = side * 0.91
      box(
        pair,
        '#fff865',
        side * 0.19,
        0.145,
        0,
        0.104,
        0.035,
        0.58,
      ).rotation.y = side * 0.91
    }
    batch(pair)
    chevrons.push(pair)
    line.add(pair)
  }
  scene.add(line)
  return (a: Arena, seat: number, karts: Kart[], t: number, show: boolean) => {
    const d = a.drivers[seat]
    line.visible = show && d.aim !== null
    if (!line.visible || d.aim === null) return
    const target = a.drivers[d.aim],
      speed = karts.find((k) => k.seat === d.aim)?.v ?? 0
    line.position.set(d.x, 0, d.z)
    line.rotation.y = -bearing(
      d,
      target,
      speed * Math.sin(target.yaw),
      -speed * Math.cos(target.yaw),
    )
    const range = Math.hypot(target.x - d.x, target.z - d.z)
    chevrons.forEach((pair, i) => {
      const spacing = Math.max(1.16, range / 6)
      const n = 1.52 + (i + ((t * 2) % 1)) * spacing
      pair.visible = n < range - 1.05
      pair.position.z = -n
      pair.scale.setScalar(
        Math.min(1, (range - n - 1) / 0.77, (n - 1.48) / 0.77),
      )
    })
  }
}
export function indicators(scene: T.Scene) {
  const pointer = lockLine(scene)
  const marker = icon(
    paint(256, 256, (c) => {
      for (let i = 0; i < 4; i++) {
        c.beginPath()
        const a = (i * Math.PI) / 2
        c.arc(128, 128, 111, a + 0.21, a + 1.36)
        c.lineCap = 'round'
        c.strokeStyle = '#173059'
        c.lineWidth = 25
        c.stroke()
        c.strokeStyle = '#fff349'
        c.lineWidth = 13
        c.stroke()
      }
      c.fillStyle = '#fff749'
      c.beginPath()
      c.moveTo(99, 3)
      c.lineTo(128, 40)
      c.lineTo(157, 3)
      c.closePath()
      c.strokeStyle = '#173059'
      c.lineWidth = 5
      c.stroke()
      c.fill()
    }),
  )
  const protectedIcon = icon(
    paint(112, 128, (c) => {
      c.beginPath()
      c.moveTo(56, 7)
      c.lineTo(105, 24)
      c.quadraticCurveTo(111, 91, 56, 121)
      c.quadraticCurveTo(1, 91, 7, 24)
      c.closePath()
      c.lineWidth = 9
      c.strokeStyle = '#123657'
      c.stroke()
      c.fillStyle = '#40dffc'
      c.fill()
      c.beginPath()
      c.moveTo(31, 58)
      c.lineTo(50, 75)
      c.lineTo(81, 42)
      c.strokeStyle = '#fff'
      c.lineWidth = 12
      c.stroke()
    }),
  )
  const watching = names.map((name, i) =>
    icon(
      paint(512, 96, (c) => {
        c.fillStyle = '#142542ec'
        c.beginPath()
        c.roundRect(0, 0, 512, 96, 18)
        c.fill()
        c.fillStyle = colors[i]
        c.fillRect(19, 19, 12, 58)
        c.fillStyle = '#fff'
        c.font = 'bold 48px sans-serif'
        c.textAlign = 'center'
        c.fillText('Watching ' + name, 270, 65)
      }),
    ),
  )
  scene.add(marker, protectedIcon, ...watching)
  return (
    arena: Arena,
    karts: Kart[],
    seat: number,
    spectator: boolean,
    broadcast: boolean,
    cam: T.PerspectiveCamera,
    t: number,
  ) => {
    const d = arena.drivers[seat]
    const target = d.aim === null ? null : arena.drivers[d.aim]
    pointer(arena, seat, karts, t, !spectator && !broadcast)
    marker.visible = !!target
    if (target) {
      marker.position.set(target.x, 1.55, target.z)
      marker.scale.setScalar(4.34 + 0.22 * Math.sin(6 * t))
    }
    protectedIcon.visible = !broadcast && (d.shield > 0 || d.protection > 0)
    protectedIcon.position.set(
      d.x + 2.23 * Math.cos(d.yaw),
      1.15,
      d.z + 2.23 * Math.sin(d.yaw),
    )
    protectedIcon.scale.set(0.77, 0.89, 1)
    for (let i = 0; i < watching.length; i++) {
      const s = watching[i]
      s.visible = spectator && i === seat
      if (s.visible) {
        s.position.set(0, -0.73, 0.1).unproject(cam)
        s.scale.set(0.071, 0.0133, 1)
      }
    }
  }
}
