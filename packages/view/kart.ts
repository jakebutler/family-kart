import {
  disc,
  part,
  oval,
  soft,
  plate,
  group,
  sides,
  dark,
  white,
  gold,
  ice,
  hues,
} from './garage'
import { driver } from './drivers'
import * as T from 'three'
import { batch, box, partDetail } from './geometry'
import { colors } from '../contracts'
import { HZ } from '../sim'

const shadowTx = (() => {
  const el = document.createElement('canvas')
  el.width = el.height = 128
  const ctx = el.getContext('2d')!,
    g = ctx.createRadialGradient(64, 64, 3, 64, 64, 64)
  g.addColorStop(0, 'rgba(7,14,49,.94)')
  g.addColorStop(0.6, 'rgba(7,14,49,.76)')
  g.addColorStop(1, 'rgba(7,14,49,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const texture = new T.CanvasTexture(el)
  texture.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  })
})()
function tires(rear: T.Group, wheels: T.Group, seat: number, rolling: boolean) {
  const rim = ['#ffbc28', '#41f5ff', '#feb32a', '#b3ff29'][seat]
  const rubber = '#121932'
  const wheelStyle = [
    { x: 0.712, front: 0.304, rear: 0.356, width: 0.413 },
    { x: 0.679, front: 0.29, rear: 0.305, width: 0.345 },
    { x: 0.718, front: 0.379, rear: 0.414, width: 0.45 },
    { x: 0.685, front: 0.307, rear: 0.386, width: 0.413 },
  ][seat]
  const far = partDetail() === 2
  const pivots: T.Group[] = []
  const spins: T.Group[] = []
  const radii: number[] = []
  for (const s of sides)
    for (const z of sides) {
      const pivot = group(
        z === 1 ? rear : wheels,
        s * wheelStyle.x,
        (z === 1 ? wheelStyle.rear : wheelStyle.front) + 0.013,
        z * 0.626,
      )
      const wheel = rolling ? group(pivot, 0, 0, 0) : pivot
      if (rolling && z < 0) pivots.push(pivot)
      spins.push(wheel)
      radii.push(z === 1 ? wheelStyle.rear : wheelStyle.front)
      const r = z === 1 ? wheelStyle.rear : wheelStyle.front
      const width = wheelStyle.width
      const x = s * (width / 2)
      disc(wheel, rubber, 0, 0, 0, r, width, 18, true)
      if (!far) disc(wheel, '#344168', x, 0, 0, r * 0.92, 0.04, 16, true)
      disc(wheel, rim, x * 1.13, 0, 0, r * 0.709, 0.028, 14, true)
      if (!far) disc(wheel, dark, x * 1.19, 0, 0, r * 0.542, 0.029, 14, true)
      if (!far)
        disc(
          wheel,
          seat === 1 ? white : ice,
          x * 1.27,
          0,
          0,
          r * 0.274,
          0.055,
          7,
          true,
        )
      if (seat === 2) {
        const knobs = far ? 6 : 12
        for (let i = 0; i < knobs; i++) {
          const a = (i * Math.PI * 2) / knobs
          const tread = box(
            wheel,
            '#273049',
            0,
            Math.sin(a) * r,
            Math.cos(a) * r,
            width * 0.978,
            0.128,
            0.054,
          )
          tread.rotation.x = -a
          tread.rotation.z = i % 2 ? 0.11 : -0.11
        }
      } else if (!partDetail())
        for (const side of sides) {
          disc(
            wheel,
            seat === 3 ? '#2c3954' : '#273653',
            side * width * 0.29,
            0,
            0,
            r + 0.004,
            0.045,
            18,
            true,
          )
        }
      const spokes = [5, 3, 4, 6][seat]
      for (let i = 0; i < spokes; i++) {
        const a = (i * Math.PI * 2) / spokes
        box(
          wheel,
          rim,
          x * 1.25,
          Math.sin(a) * r * 0.39,
          Math.cos(a) * r * 0.39,
          0.019,
          0.046,
          r * 0.39,
        ).rotation.x = -a
      }
      if (rolling) {
        const treads = [8, 5, 0][partDetail()]
        for (let i = 0; i < treads; i++) {
          const a = (Math.PI * 2 * i) / treads
          box(
            wheel,
            '#2a3348',
            0,
            Math.sin(a) * r,
            Math.cos(a) * r,
            width * 0.8,
            0.06,
            0.11,
          ).rotation.x = -a
        }
        box(wheel, rim, x * 1.38, r * 0.4, 0, 0.045, r * 0.68, 0.045)
        batch(wheel)
      }
    }
  return { spins, radii, pivots }
}
function suit(g: T.Group, seat: number) {
  const c = colors[seat],
    trim = [gold, '#45d6ff', '#f26e26', '#ccfb38'][seat]
  soft(g, dark, 0, 0.69, 0.193, 0.86, 0.348, 0.575, 0.114)
  oval(g, c, 0, 0.884, 0.062, 0.382, 0.328, 0.318)
  oval(g, trim, 0, 1.067, 0.029, 0.352, 0.122, 0.34)
  const wheel = part(
    g,
    dark,
    new T.TorusGeometry(
      0.257,
      0.038,
      ...[
        [5, 16],
        [4, 9],
        [3, 6],
      ][partDetail()],
    ),
    0,
    0.874,
    -0.468,
  )
  wheel.rotation.x = 0.42
  disc(g, trim, 0, 0.834, -0.476, 0.089, 0.112)
  for (const s of sides) {
    const arm = group(g, 0.31 * s, 0.927, -0.166)
    arm.rotation.y = 0.235 * s
    arm.rotation.x = -0.17
    soft(arm, c, 0, 0, 0, 0.202, 0.22, 0.508, 0.089)
    box(arm, trim, 0, 0, -0.143, 0.211, 0.217, 0.075)
    oval(arm, seat === 2 ? '#b85022' : white, 0, 0, -0.28, 0.129, 0.127, 0.154)
  }
}
export function buildKart(seat: number, rolling = false) {
  const kart = new T.Group(),
    body = new T.Group(),
    wheels = new T.Group(),
    rear = new T.Group()
  const shadow = new T.Mesh(new T.PlaneGeometry(2.935, 3.145), shadowTx)
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.065
  kart.add(shadow)
  const rolled = tires(rolling ? rear : body, wheels, seat, rolling)
  soft(body, dark, 0, 0.322, 0, 1.27, 0.249, 1.772, 0.087)
  if (seat === 0) formula(body)
  else if (seat === 1) jet(body)
  else if (seat === 2) buggy(body)
  else roadster(body)
  suit(body, seat)
  batch(body)
  if (rolling) kart.add(rear)
  else batch(wheels)
  const pilot = driver(body, seat)
  const exhaust = boostJets(body, seat)
  // Separate movable assemblies. All offsets derive from simulation time
  // so repeated calls for different cameras cannot advance the animation.
  function animate(tick: number, speed: number, turn: number, boost: boolean) {
    const t = tick / HZ
    const pace = Math.min(1, Math.abs(speed) / 17)
    pilot(t, pace, turn, boost)
    exhaust.visible = boost
    exhaust.scale.z = 0.86 + 0.12 * Math.sin(24 * t)
  }
  animate(0, 0, 0, false)
  kart.add(body, wheels)
  return {
    kart,
    body,
    wheels,
    animate,
    pivots: rolled.pivots,
    spins: rolled.spins,
    radii: rolled.radii,
  }
}

// Blaze • open-wheel single seater, broad wing and central turbine.
function formula(g: T.Group) {
  const c = colors[0]
  soft(g, c, 0, 0.565, -0.013, 1.088, 0.262, 1.34, 0.117)
  soft(g, c, 0, 0.566, -0.676, 0.629, 0.263, 0.96, 0.082).rotation.x = -0.142
  box(g, white, 0, 0.699, -0.676, 0.133, 0.024, 0.965).rotation.x = -0.142
  soft(g, dark, 0, 0.254, -1.027, 1.637, 0.095, 0.347, 0.041)
  soft(g, c, 0, 0.335, -1.031, 1.613, 0.088, 0.338, 0.033)
  soft(g, dark, 0, 0.758, 0.783, 1.823, 0.096, 0.329, 0.041)
  soft(g, c, 0, 0.876, 0.829, 1.855, 0.151, 0.378, 0.037).rotation.x = -0.083
  box(g, white, 0, 0.912, 0.83, 0.228, 0.138, 0.405).rotation.x = -0.083
  for (const s of sides) {
    box(g, c, 0.82 * s, 0.367, -1.053, 0.048, 0.21, 0.368).rotation.x = -0.209
    box(g, white, 0.535 * s, 0.409, -1.064, 0.328, 0.085, 0.231).rotation.y =
      -s * 0.153
    soft(g, hues[0], s * 0.596, 0.494, 0.024, 0.354, 0.283, 0.563)
    box(g, white, s * 0.71, 0.59, 0.004, 0.156, 0.09, 0.461).rotation.x = 0.121
    box(g, dark, s * 0.39, 0.649, 0.699, 0.091, 0.455, 0.101).rotation.x = 0.498
    box(g, hues[0], s * 0.912, 0.882, 0.854, 0.072, 0.295, 0.494).rotation.x =
      -0.182
    for (const x of [0.538, 0.638])
      box(g, white, s * x, 0.933, 0.854, 0.045, 0.067, 0.392).rotation.y =
        s * 0.21
    soft(g, hues[0], s * 0.335, 0.476, 0.945, 0.27, 0.231, 0.217)
    box(g, '#ff5b35', s * 0.335, 0.506, 1.061, 0.199, 0.084, 0.036)
    box(g, white, s * 0.335, 0.511, 1.081, 0.143, 0.022, 0.012)
    for (const x of [0.324, 0.441])
      box(g, dark, s * x, 0.212, 0.955, 0.049, 0.187, 0.366).rotation.x = -0.23
  }
  disc(g, '#42577d', 0, 0.432, 0.945, 0.213, 0.321, 14)
  disc(g, ice, 0, 0.432, 1.116, 0.165, 0.055, 14)
  disc(g, dark, 0, 0.432, 1.152, 0.132, 0.044, 14)
  disc(g, '#ff7023', 0, 0.432, 1.178, 0.087, 0.018, 10)
  disc(g, '#fff59a', 0, 0.432, 1.193, 0.045, 0.011, 8)
}

// Skye • paired nacelles, swept fins, icy running lights.
function jet(g: T.Group) {
  const c = colors[1],
    cyan = '#18eaff'
  oval(g, c, 0, 0.553, -0.188, 0.571, 0.205, 0.981)
  oval(g, ice, 0, 0.585, -0.554, 0.238, 0.194, 0.649)
  box(g, c, 0, 0.78, -0.672, 0.087, 0.023, 0.266).rotation.x = -0.089
  plate(
    g,
    white,
    0,
    0.748,
    -0.89,
    [-0.137, 0, 0.137, 0, 0, -0.172],
    0.034,
  ).rotation.x = 0.994
  for (const s of sides) {
    soft(g, c, s * 0.448, 0.493, -0.682, 0.35, 0.341, 0.811, 0.151).rotation.y =
      s * 0.171
    soft(g, dark, s * 0.496, 0.489, -1.018, 0.269, 0.211, 0.123, 0.048)
    soft(g, cyan, s * 0.496, 0.497, -1.078, 0.18, 0.112, 0.036, 0.03)
    box(g, hues[1], s * 0.592, 0.512, 0.08, 0.476, 0.144, 0.666).rotation.z =
      s * 0.37
    box(g, ice, s * 0.752, 0.633, 0.114, 0.133, 0.101, 0.61).rotation.z =
      s * 0.37
    const fin = group(g, s * 0.629, 0.802, 0.682)
    fin.rotation.z = -s * 0.453
    fin.rotation.y = -Math.PI / 2
    plate(
      fin,
      c,
      0,
      0,
      0,
      [-0.54, 0.011, 0.089, 0.461, 0.316, 0.432, 0.214, -0.057],
      0.102,
    )
    plate(
      fin,
      white,
      0,
      0,
      0,
      [-0.289, 0.101, 0.115, 0.395, 0.299, 0.394, 0.27, 0.303],
      0.109,
    )
    plate(fin, cyan, 0, 0, 0, [-0.108, 0.09, 0.27, 0.231, 0.246, 0.134], 0.117)
    const x = 0.536 * s
    disc(g, c, x, 0.652, 0.681, 0.277, 0.712, 14)
    disc(g, white, x, 0.652, 0.88, 0.288, 0.096, 14)
    disc(g, hues[1], x, 0.652, 1.016, 0.272, 0.151, 14)
    disc(g, dark, x, 0.652, 1.11, 0.242, 0.055, 14)
    disc(g, cyan, x, 0.652, 1.142, 0.183, 0.024, 14)
    disc(g, '#018ff3', x, 0.652, 1.161, 0.131, 0.019, 14)
    disc(g, '#ccffff', x, 0.652, 1.179, 0.079, 0.025, 12)
  }
  soft(g, c, 0, 0.525, 0.799, 0.618, 0.413, 0.52, 0.115)
  for (const y of [0.43, 0.521, 0.616])
    box(g, cyan, 0, y, 1.069, 0.318, 0.03, 0.064)
}

// Bruno • spare wheel, rally lamps, oversized tires and an exposed roll bar.
function buggy(g: T.Group) {
  const yellow = colors[2],
    steel = '#4b5b78',
    blaze = '#e25a14'
  soft(g, yellow, 0, 0.561, -0.059, 1.225, 0.495, 1.805, 0.102)
  box(g, blaze, 0, 0.729, -0.84, 0.351, 0.188, 0.285)
  box(g, dark, 0, 0.524, -0.987, 0.631, 0.259, 0.115)
  for (let i = -2; i <= 2; i++)
    box(g, steel, i * 0.112, 0.529, -1.054, 0.056, 0.221, 0.031)
  soft(g, steel, 0, 0.344, -1.017, 1.308, 0.152, 0.177)
  soft(g, steel, 0, 0.289, 1.01, 1.264, 0.144, 0.187)
  for (const s of sides) {
    disc(g, dark, s * 0.42, 0.262, 1.07, 0.105, 0.124)
    disc(g, ice, s * 0.42, 0.262, 1.138, 0.086, 0.029)
    disc(g, dark, s * 0.42, 0.262, 1.158, 0.06, 0.027)
  }
  for (const s of sides) {
    disc(g, dark, s * 0.441, 0.603, -0.976, 0.142, 0.126)
    disc(g, '#fffdbb', s * 0.441, 0.603, -1.046, 0.105, 0.055)
    box(g, blaze, s * 0.417, 0.354, -1.05, 0.114, 0.174, 0.17)
    soft(g, blaze, s * 0.69, 0.504, 0.019, 0.32, 0.176, 0.503, 0.065)
    box(g, dark, s * 0.612, 0.633, 0.029, 0.14, 0.157, 0.424)
    soft(g, yellow, s * 0.658, 0.833, 0.596, 0.468, 0.106, 0.772, 0.045)
    soft(g, yellow, s * 0.647, 0.804, -0.612, 0.485, 0.092, 0.687, 0.043)
    box(g, steel, s * 0.482, 0.94, 0.588, 0.09, 0.643, 0.144).rotation.x =
      -0.358
    soft(g, dark, s * 0.466, 1.162, 0.505, 0.239, 0.221, 0.266, 0.059)
    disc(g, white, s * 0.466, 1.171, 0.365, 0.075, 0.03)
    soft(g, dark, s * 0.467, 0.618, 0.975, 0.225, 0.24, 0.113, 0.051)
    box(g, '#ff2e18', s * 0.467, 0.662, 1.038, 0.156, 0.076, 0.038)
    box(g, white, s * 0.467, 0.568, 1.04, 0.156, 0.052, 0.032)
  }
  box(g, steel, 0, 1.173, 0.499, 1.003, 0.076, 0.124)
  disc(g, '#202541', 0, 0.693, 1.002, 0.344, 0.235, 16)
  for (let j = 0; j < 12; j++) {
    const t = (j * Math.PI) / 6
    box(
      g,
      dark,
      0.342 * Math.sin(t),
      0.693 + 0.342 * Math.cos(t),
      1.007,
      0.128,
      0.053,
      0.252,
    ).rotation.z = -t
  }
  disc(g, steel, 0, 0.693, 1.14, 0.256, 0.056, 16)
  disc(g, yellow, 0, 0.693, 1.178, 0.208, 0.041, 16)
  disc(g, dark, 0, 0.693, 1.207, 0.13, 0.031, 9)
  box(g, white, 0, 0.693, 1.232, 0.126, 0.126, 0.027)
}

// Moss • twin brass pipes and veined, scalloped dragon wings.
function roadster(g: T.Group) {
  const c = colors[3],
    lime = '#c4ff39',
    brass = '#e88920'
  soft(g, c, 0, 0.588, -0.106, 1.179, 0.364, 1.722, 0.168)
  soft(g, c, 0, 0.577, -0.699, 0.794, 0.418, 0.797, 0.161)
  soft(g, dark, 0, 0.537, -1.079, 0.486, 0.263, 0.102, 0.056)
  for (const y of [0.483, 0.551, 0.618])
    box(g, brass, 0, y, -1.138, 0.401, 0.029, 0.042)
  soft(g, hues[3], 0, 0.412, 0.851, 1.024, 0.484, 0.356)
  for (const s of sides) {
    const wing = group(g, 0.35 * s, 0.59, 0.806)
    wing.rotation.y = -s * 0.22
    const lobe = (a: number[]) => a.map((v, i) => (i % 2 ? v : s * v))
    plate(
      wing,
      hues[3],
      0,
      0,
      0,
      lobe([
        -0.122, 0.028, 0.171, 0.397, 0.623, 0.613, 0.526, 0.29, 0.647, 0.296,
        0.493, 0.134, 0.586, 0.062, 0.235, -0.052,
      ]),
      0.201,
    )
    plate(
      wing,
      lime,
      0,
      0,
      0,
      lobe([
        -0.059, 0.059, 0.199, 0.352, 0.527, 0.53, 0.403, 0.26, 0.52, 0.236,
        0.331, 0.153, 0.431, 0.068, 0.198, 0.044,
      ]),
      0.212,
    )
    plate(
      wing,
      c,
      0,
      0,
      0,
      lobe([
        -0.06, 0.013, 0.503, 0.431, 0.346, 0.169, 0.42, 0.14, 0.171, 0.093,
      ]),
      0.22,
    )
    soft(g, c, s * 0.597, 0.591, -0.608, 0.374, 0.177, 0.738, 0.087)
    disc(g, dark, s * 0.418, 0.641, -0.974, 0.14, 0.119)
    disc(g, lime, s * 0.418, 0.641, -1.043, 0.105, 0.039)
    disc(g, white, s * 0.418, 0.656, -1.072, 0.071, 0.028)
    for (const x of [0.576, 0.703])
      disc(g, brass, s * x, 0.501, 0.052, 0.068, 0.595)
    const pipe = group(g, s * 0.285, 0.484, 0.99)
    pipe.rotation.x = -0.15
    disc(pipe, brass, 0, 0, 0, 0.182, 0.334, 12)
    disc(pipe, gold, 0, 0, 0.17, 0.193, 0.07, 12)
    disc(pipe, dark, 0, 0, 0.214, 0.149, 0.04, 12)
    disc(pipe, '#66ff22', 0, 0, 0.235, 0.099, 0.026, 12)
    disc(pipe, white, 0, 0, 0.251, 0.061, 0.012)
  }
  for (const z of [-0.857, -0.66, -0.473])
    part(g, lime, new T.ConeGeometry(0.08, 0.151, 5), 0, 0.825, z).rotation.x =
      0.49
  for (const y of [0.354, 0.492, 0.63, 0.773])
    box(g, c, 0, y, 0.98, 0.141, 0.141, 0.17).rotation.z = Math.PI / 4
}

function boostJets(g: T.Group, seat: number) {
  const vents = [
    [0, 0.432, 1.17],
    [0.536, 0.652, 1.16],
    [0.42, 0.262, 1.16],
    [0.285, 0.528, 1.208],
  ][seat]
  const [x, y, z] = vents
  const flare = group(g, 0, y, z)
  for (const s of x === 0 ? [0] : sides) {
    const fire = ['#ff7427', '#00dcff', '#ffc824', '#81f62b'][seat]
    const nozzle = part(
      flare,
      fire,
      new T.ConeGeometry(0.16, 0.84, 8),
      x * s,
      0,
      0.404,
    )
    nozzle.rotation.x = Math.PI / 2
    const core = part(
      flare,
      '#ffffcc',
      new T.ConeGeometry(0.096, 0.964, 6),
      x * s,
      0,
      0.557,
    )
    core.rotation.x = Math.PI / 2
  }
  batch(flare)
  return flare
}
