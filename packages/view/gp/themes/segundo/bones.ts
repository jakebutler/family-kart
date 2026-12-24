// What the X-ray machine shows: bones, a kart of pipes, and what each driver has
// swallowed. Half way along, every skull turns round and grins at the lens.
import * as T from 'three'
import { crew, driverOf, buildOf } from '../../../../contracts/crew'
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { KART_SCALE } from '../../../../gp/stats'
import type { GpKart } from '../../../../gp/types'
import { Bag, clamp, ease, geometryOf, hash } from '../../mesh'
import { ball, hoop, pipe } from '../../shapes'

const BONE = '#e6f6ff'
const SPARE = '#7fc4ea'
const SNACK = '#ffd27a'
const DARK = '#06101f'

type P3 = readonly [number, number, number]
const TAU = Math.PI * 2

/** A long bone with a knuckle at either end. */
function bone(b: Bag, from: P3, to: P3, r = 0.045) {
  b.tube(BONE, ...from, r, ...to, r, 9)
  const [dx, dy, dz] = [0, 1, 2].map((i) => to[i] - from[i])
  const l = Math.hypot(dx, dy, dz) || 1
  // Two knobs side by side, across the bone.
  const [ax, az] = [(-dz / l) * r, (dx / l) * r]
  const flat = Math.hypot(ax, az) < r * 0.3
  for (const p of [from, to])
    for (const s of [-1, 1])
      ball(
        b,
        BONE,
        p[0] + s * (flat ? r * 0.8 : ax),
        p[1],
        p[2] + s * (flat ? 0 : az),
        r * 1.55,
        r * 1.55,
        10,
        7,
      )
}

/** Things that nobody should eat. */
const SNACKS: ((b: Bag, y: number, z: number) => void)[] = [
  // A whole fish.
  (b, y, z) => {
    b.tube(SNACK, -0.2, y, z, 0.03, 0.14, y, z, 0.03, 6)
    for (let i = 0; i < 5; i++) {
      const h = 0.12 - Math.abs(i - 2) * 0.03
      const x = -0.12 + i * 0.055
      b.tube(SNACK, x, y - h, z, 0.014, x, y + h, z, 0.014, 5)
    }
    ball(b, SNACK, 0.2, y, z, 0.09, 0.075, 12, 8)
    for (const s of [-1, 1])
      b.tube(SNACK, -0.2, y, z, 0.022, -0.3, y + s * 0.1, z, 0.012, 5)
  },
  // An alarm clock, still running.
  (b, y, z) => {
    hoop(b, SNACK, 0, y, z, 0.17, 0.035, 0.05, 20)
    b.tube(SNACK, 0, y, z, 0.016, 0, y + 0.11, z, 0.012, 5)
    b.tube(SNACK, 0, y, z, 0.016, 0.02, y, z + 0.08, 0.012, 5)
    for (const s of [-1, 1]) ball(b, SNACK, 0, y + 0.2, z + s * 0.1, 0.055)
  },
  // The front door key.
  (b, y, z) => {
    hoop(b, SNACK, 0, y + 0.1, z, 0.09, 0.03, 0.05, 16)
    b.tube(SNACK, 0, y + 0.02, z, 0.025, 0, y - 0.24, z, 0.025, 6)
    for (const up of [0.16, 0.22])
      b.box(SNACK, 0, y - up, z + 0.05, 0.04, 0.035, 0.1)
  },
  // A gingerbread man, holding on.
  (b, y, z) => {
    ball(b, SNACK, 0, y + 0.17, z, 0.09, 0.09, 12, 8)
    pipe(
      b,
      SNACK,
      [
        [-0.17, y + 0.06, z],
        [0, y + 0.03, z],
        [0.17, y + 0.06, z],
      ],
      0.045,
      7,
    )
    for (const s of [-1, 1])
      b.tube(SNACK, s * 0.02, y, z, 0.055, s * 0.09, y - 0.2, z, 0.05, 7)
  },
]

/** Everything below the neck, and the kart: one figure at its size. */
function frame(kind: number) {
  const b = new Bag()
  b.fine = 1
  // The spine leans back in its seat. Each of its bones has two wings.
  for (let i = 0; i < 9; i++) {
    const y = 0.56 + i * 0.078
    const z = 0.27 - i * 0.022 + Math.sin(i * 0.4) * 0.03
    ball(b, BONE, 0, y, z, 0.066, 0.036, 10, 6)
    b.tube(BONE, -0.12, y + 0.02, z + 0.03, 0.014, 0, y, z, 0.022, 5)
    b.tube(BONE, 0.12, y + 0.02, z + 0.03, 0.014, 0, y, z, 0.022, 5)
  }
  // Ribs.
  for (let i = 0; i < 5; i++) {
    const y = 0.8 + i * 0.078
    const w = 0.3 - Math.abs(i - 2) * 0.03
    for (const s of [-1, 1])
      pipe(
        b,
        BONE,
        Array.from({ length: 9 }, (_, j): P3 => {
          const a = (j / 8) * Math.PI
          return [
            s * Math.sin(a) * w,
            y - j * 0.016,
            0.02 + Math.cos(a) * 0.2 - 0.02,
          ]
        }),
        (u) => 0.026 - 0.008 * u,
        7,
      )
  }
  b.tube(BONE, 0, 0.72, -0.19, 0.03, 0, 1.12, -0.17, 0.04, 7)
  // Shoulder blades.
  for (const s of [-1, 1]) {
    pipe(
      b,
      BONE,
      [
        [s * 0.1, 1.14, 0.26],
        [s * 0.3, 1.16, 0.2],
        [s * 0.17, 0.9, 0.29],
        [s * 0.1, 1.14, 0.26],
      ],
      0.028,
      7,
    )
    // Arms to the wheel, and three fingers round it.
    bone(b, [s * 0.35, 1.13, 0.1], [s * 0.48, 0.86, -0.12], 0.042)
    bone(b, [s * 0.48, 0.86, -0.12], [s * 0.27, 0.98, -0.45], 0.036)
    for (let i = 0; i < 3; i++)
      pipe(
        b,
        BONE,
        [
          [s * 0.27, 0.98 - i * 0.045, -0.47],
          [s * 0.22, 1.01 - i * 0.045, -0.56],
          [s * 0.16, 0.97 - i * 0.045, -0.53],
        ],
        0.02,
        6,
      )
    // Pelvis and legs.
    pipe(
      b,
      BONE,
      [
        [0, 0.5, 0.26],
        [s * 0.17, 0.6, 0.24],
        [s * 0.23, 0.5, 0.12],
        [s * 0.1, 0.42, 0.12],
        [0, 0.5, 0.26],
      ],
      0.036,
      7,
    )
    bone(b, [s * 0.2, 0.47, 0.1], [s * 0.26, 0.6, -0.34], 0.046)
    bone(b, [s * 0.26, 0.6, -0.34], [s * 0.24, 0.34, -0.72], 0.038)
    bone(b, [s * 0.24, 0.32, -0.72], [s * 0.26, 0.42, -0.9], 0.034)
  }
  // A tail: beads that get smaller. Birds and bears have next to none.
  const tail = kind === 1 ? 3 : kind === 3 ? 5 : 11
  for (let i = 0; i < tail; i++) {
    const u = i / 11
    const r = 0.05 * (1 - u * 0.62)
    ball(
      b,
      BONE,
      Math.sin(u * 2.6) * 0.34,
      0.5 + u * u * 0.72,
      0.36 + Math.sin(u * 1.9) * 0.52,
      r * 1.35,
      r,
      9,
      6,
    )
  }
  SNACKS[kind % 4](b, 0.72, 0.02)

  // The kart: a frame of tubes, axles, springs, an engine and one spanner that
  // somebody forgot.
  const long = (x: number, y: number, z0: number, z1: number) =>
    b.tube(SPARE, x, y, z0, 0.035, x, y, z1, 0.035, 8)
  for (const s of [-1, 1]) {
    long(s * 0.42, 0.34, -1.1, 1.05)
    for (const z of [-0.63, 0.63]) {
      const r = z > 0 ? 0.36 : 0.3
      hoop(b, SPARE, s * 0.74, r, z, r, 0.035, 0.05, 26)
      hoop(b, SPARE, s * 0.74, r, z, r * 0.52, 0.03, 0.12, 20)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU
        b.tube(
          SPARE,
          s * 0.74,
          r,
          z,
          0.02,
          s * 0.74,
          r + Math.sin(a) * r * 0.94,
          z + Math.cos(a) * r * 0.94,
          0.016,
          5,
        )
      }
      // A spring for each.
      pipe(
        b,
        SPARE,
        Array.from({ length: 34 }, (_, i): P3 => {
          const a = (i / 33) * TAU * 4
          return [
            s * 0.52 + Math.cos(a) * 0.06,
            0.3 + (i / 33) * 0.26,
            z + Math.sin(a) * 0.06,
          ]
        }),
        0.016,
        5,
      )
    }
  }
  for (const z of [-0.63, 0.63])
    b.tube(SPARE, -0.74, 0.33, z, 0.036, 0.74, 0.33, z, 0.036, 8)
  for (const z of [-1.1, -0.2, 0.42, 1.05])
    b.tube(SPARE, -0.42, 0.34, z, 0.03, 0.42, 0.34, z, 0.03, 8)
  // Steering wheel and column.
  {
    const from = b.pos.length
    hoop(b, SPARE, 0, 0, 0, 0.2, 0.024, 0.04, 26)
    b.rework(from, (v) => v.set(v.z, 0.95 + v.y * 0.86, -0.54 + v.y * 0.4))
    b.tube(SPARE, 0, 0.95, -0.54, 0.024, 0, 0.36, -0.98, 0.024, 7)
  }
  // Two pistons, a flywheel and a belt.
  for (const s of [-1, 1]) {
    b.tube(SPARE, s * 0.15, 0.42, 0.86, 0.1, s * 0.15, 0.62, 0.86, 0.1, 14)
    b.tube(SPARE, s * 0.15, 0.62, 0.86, 0.03, s * 0.15, 0.8, 0.86, 0.03, 7)
    for (const y of [0.46, 0.52, 0.58])
      hoopFlat(b, SPARE, s * 0.15, y, 0.86, 0.13)
  }
  hoop(b, SPARE, 0.34, 0.5, 0.86, 0.16, 0.03, 0.05, 20)
  b.tube(SNACK, -0.3, 0.4, 0.2, 0.024, -0.3, 0.4, -0.12, 0.024, 6)
  hoopFlat(b, SNACK, -0.3, 0.4, 0.25, 0.055)
  return b
}

/** A ring that lies level. */
function hoopFlat(b: Bag, hue: string, x: number, y: number, z: number, r = 1) {
  pipe(
    b,
    hue,
    Array.from({ length: 17 }, (_, i): P3 => {
      const a = (i / 16) * TAU
      return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]
    }),
    0.018,
    5,
  )
}

/** A skull that looks towards -z, its middle at the origin. */
function skull(kind: number) {
  const b = new Bag()
  b.fine = 1
  ball(b, BONE, 0, 0.06, 0.04, 0.5, 0.43, 34, 22)
  // Cheeks, and a snout as long as the driver's own.
  for (const s of [-1, 1]) ball(b, BONE, s * 0.24, -0.16, -0.26, 0.17, 0.13)
  const nose = kind === 3 ? 0.62 : 0.34
  pipe(
    b,
    BONE,
    [
      [0, -0.12, -0.2],
      [0, -0.15, -0.44],
      [0, -0.2, -0.36 - nose],
    ],
    (u) => 0.24 - (kind === 3 ? 0.2 : 0.1) * u,
    16,
  )
  // Round eyes, with rings, and a nose like a heart turned over.
  for (const s of [-1, 1]) {
    ball(b, DARK, s * 0.2, 0.08, -0.36, 0.15, 0.17, 18, 12)
    if (kind !== 3)
      ball(b, DARK, s * 0.045, -0.13, -0.36 - nose, 0.045, 0.06, 10, 7)
  }
  // Teeth.
  if (kind !== 3)
    for (let i = 0; i < 7; i++) {
      const x = -0.15 + i * 0.05
      const big = kind === 1 && i > 1 && i < 5
      b.box(
        BONE,
        x,
        big ? -0.37 : -0.33,
        -0.31 - nose * (0.86 - Math.abs(x) * 1.2),
        0.042,
        big ? 0.15 : 0.08,
        0.05,
      )
    }
  // Ears, horns or a crest.
  for (const s of [-1, 1]) {
    const loop: P3[] =
      kind === 1
        ? [
            [s * 0.1, 0.4, 0.05],
            [s * 0.13, 0.78, 0.1],
            [s * 0.24, 1.1, 0.12],
            [s * 0.32, 0.78, 0.1],
            [s * 0.24, 0.4, 0.05],
          ]
        : [
            [s * 0.14, 0.4, 0],
            [s * 0.36, 0.76, 0.02],
            [s * 0.42, 0.24, 0.02],
          ]
    if (kind < 2) pipe(b, BONE, loop, 0.032, 8)
    else if (kind === 2)
      pipe(
        b,
        BONE,
        [
          [s * 0.24, 0.36, 0.06],
          [s * 0.42, 0.52, 0.12],
          [s * 0.42, 0.78, 0.2],
        ],
        (u) => 0.09 * (1 - u * 0.85),
        12,
      )
  }
  // The seam that runs over the top of every skull.
  pipe(
    b,
    SPARE,
    Array.from({ length: 17 }, (_, i): P3 => {
      const a = -0.5 + (i / 16) * 2.7
      return [
        i % 2 ? 0.016 : -0.016,
        0.06 + Math.cos(a) * 0.435,
        0.04 + Math.sin(a) * 0.505,
      ]
    }),
    0.013,
    5,
  )
  return b
}

function jaw(kind: number) {
  const b = new Bag()
  b.fine = 1
  const nose = kind === 3 ? 0.6 : 0.3
  pipe(
    b,
    BONE,
    [
      [-0.32, 0.04, 0.06],
      [-0.29, -0.14, -0.1],
      [-0.13, -0.17, -0.32 - nose],
      [0.13, -0.17, -0.32 - nose],
      [0.29, -0.14, -0.1],
      [0.32, 0.04, 0.06],
    ],
    0.05,
    10,
  )
  if (kind !== 3)
    for (let i = 0; i < 6; i++)
      b.box(
        BONE,
        -0.125 + i * 0.05,
        -0.1,
        -0.3 - nose * 0.94,
        0.04,
        0.075,
        0.05,
      )
  return b
}

/** Pointed ears, long ears, horns or a beak, for each of the drivers. */
const KINDS = [0, 1, 0, 2, 0, 2, 0, 0, 3, 3]

const VERTEX = `
attribute vec3 color;
varying vec3 vHue, vNormal_, vEye;
void main() {
  vHue = color;
  vec4 eye = modelViewMatrix * vec4(position, 1.0);
  vNormal_ = normalMatrix * normal;
  vEye = -eye.xyz;
  gl_Position = projectionMatrix * eye;
  // As deep as if it stood nearer: it shows through its owner, not through walls.
  float far_ = length(eye.xyz);
  vec4 near_ = projectionMatrix * vec4(eye.xyz * max(0.2, 1.0 - 2.6 / far_), 1.0);
  gl_Position.z = near_.z / near_.w * gl_Position.w;
}`
const FRAGMENT = `
uniform float uOn;
varying vec3 vHue, vNormal_, vEye;
void main() {
  vec3 n = normalize(vNormal_), v = normalize(vEye);
  float facing = abs(dot(n, v));
  // Bright in the middle and brighter at the rim, as on a doctor's screen.
  float lit_ = 0.42 + 0.4 * max(0.0, n.y * 0.6 + facing * 0.4) + 0.5 * pow(1.0 - facing, 2.0);
  gl_FragColor = vec4(vHue * vec3(0.8, 0.96, 1.08) * lit_ * (0.55 + 0.75 * uOn), min(1.0, uOn * 1.6));
  #include <colorspace_fragment>
}`

type Figure = {
  root: T.Group
  head: T.Group
  jaw: T.Mesh
  on: { value: number }
  look: number
  /** Frames since it was built. */
  age: number
}

const [FROM, TO] = [S.hall + 5, S.xray - 2]

/** One skeleton for each kart, seen in the machine only. */
export class Bones {
  private figures: (Figure | undefined)[] = []
  private shapes = new Map<string, T.BufferGeometry>()

  constructor(private scene: T.Object3D) {}

  private shape(name: string, kind: number, make: (kind: number) => Bag) {
    const key = name + kind
    let g = this.shapes.get(key)
    if (!g) this.shapes.set(key, (g = geometryOf([make(kind)])))
    return g
  }

  private figure(look: number): Figure {
    const kind = KINDS[driverOf(look)] ?? 0
    const on = { value: 0 }
    const mat = new T.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: { uOn: on },
      transparent: true,
    })
    const mesh = (g: T.BufferGeometry) => {
      const m = new T.Mesh(g, mat)
      m.frustumCulled = false
      m.renderOrder = 8
      return m
    }
    const root = new T.Group()
    root.rotation.order = 'YXZ'
    const head = new T.Group()
    head.rotation.order = 'YXZ'
    head.position.set(0, 1.66, 0)
    const chin = mesh(this.shape('jaw', kind, jaw))
    chin.position.set(0, -0.2, 0)
    head.add(mesh(this.shape('skull', kind, skull)), chin)
    root.add(mesh(this.shape('frame', kind, frame)), head)
    root.scale.setScalar(KART_SCALE[buildOf(look)] ?? 1)
    root.visible = false
    this.scene.add(root)
    return { root, head, jaw: chin, on, look, age: 0 }
  }

  update(karts: readonly GpKart[], t: number) {
    let built = false
    karts.forEach((k, i) => {
      const look = crew[k.seat] ?? 0
      let o = this.figures[i]
      if (!o || o.look !== look) {
        // One a frame, while the lights are still red.
        if (built) return
        built = true
        if (o) o.root.removeFromParent()
        o = this.figures[i] = this.figure(look)
      }
      const s = k.wrapS
      const inside = ease(FROM, FROM + 3, s) * (1 - ease(TO - 3, TO, s))
      // Drawn unseen at first, so that the graphics chip knows it in time.
      o.root.visible = inside > 0.01 || o.age++ < 3
      if (!o.root.visible) return
      // Each ring of light that one passes flashes.
      const ring = 0.5 + 0.5 * Math.cos(((s - S.hall - 6.5) / 4) * TAU)
      const flick = hash(Math.floor(t * 24) + i) > 0.94 ? 0.5 : 1
      o.on.value = inside * (0.62 + 0.5 * ring ** 3) * flick
      o.root.position.set(k.x, k.y + 0.02, k.z)
      o.root.rotation.set(k.pitch, -k.yaw, 0)
      const mid = (s - FROM) / (TO - FROM)
      // Round like an owl's, a grin, and back to the road.
      const back = ease(0.24, 0.36, mid) * (1 - ease(0.72, 0.84, mid))
      o.head.rotation.set(
        -0.1 * back + Math.sin(t * 21 + i) * 0.03,
        Math.PI * 0.94 * back * (i % 2 ? 1 : -1),
        Math.sin(t * 6 + i) * 0.1 * back,
      )
      const chat = Math.abs(Math.sin(t * 19 + i * 2))
      o.jaw.rotation.x = 0.08 + clamp(chat, 0, 1) * (0.14 + 0.3 * back)
    })
  }
}
