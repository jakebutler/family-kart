// The dunes below the flight path, the beach and its fires, and the pier.
import { type Bag, hash, ink, KIND, noise2 } from '../../mesh'
import { fan } from '../../kit'
import { ball, lathe } from '../../shapes'
import type { Site, Stage } from '../../stage'
import {
  boat,
  car,
  crowd,
  palm,
  stall,
  streetLamp,
  stringLights,
  umbrella,
} from '../../town'
import { across, anywhere, bedOf, C, fin, hull, type Ring, trail } from './draw'
import { inland } from './ground'
import { passenger } from './jumbo'

/** A place on the ground as it is drawn. */
export function onBed(stage: Stage, x: number, z: number, yaw = 0): Site {
  return { ...anywhere(stage, x, bedOf(stage)(x, z), z, yaw) }
}

// ---- The old streets --------------------------------------------------------

type Path = readonly (readonly [number, number])[]
const STREETS: Path[] = [
  [
    [-262, -252],
    [-264, -204],
    [-262, -152],
  ],
  [
    [-228, -262],
    [-230, -206],
    [-226, -154],
  ],
  [
    [-284, -206],
    [-216, -203],
  ],
  [
    [-204, -98],
    [-208, -54],
    [-206, -6],
  ],
  [
    [-168, -92],
    [-170, -50],
    [-166, 4],
  ],
  [
    [-226, -50],
    [-140, -48],
  ],
]

/** Steps that lead up to a house that moved away long ago. */
function steps(b: Bag) {
  for (let i = 0; i < 4; i++)
    b.box('#d6cdbb', 0, 0.2 + i * 0.32, -i * 0.7, 3.2, 0.5 + i * 0.3, 0.8)
  b.box('#cfc5b2', 0, 1.1, -4.6, 6.4, 0.5, 4.6)
  b.box('#b9a98a', -2.4, 1.9, -6, 0.9, 1.4, 0.9)
}

/**
 * Streets whose houses left when the jets came. Palms, lamps and front steps
 * are still there, and butterflies have the place to themselves.
 */
function oldStreets(stage: Stage) {
  const { land } = stage
  STREETS.forEach((path, n) => {
    trail(stage, path, 8.4, (k, l) =>
      hash(k * 3.1 + l) > 0.9
        ? '#a9b56a'
        : l % 3 === 1 && k % 4 < 2
          ? '#e6d9a4'
          : ['#8d9196', '#85898f', '#969a9e'][(k + l) % 3],
    )
    let m = 0
    for (let i = 0; i + 1 < path.length; i++) {
      const [a, b] = [path[i], path[i + 1]]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      const yaw = Math.atan2(b[0] - a[0], -(b[1] - a[1]))
      for (let d = 7; d < len; d += 13, m++) {
        const side = m % 2 ? 1 : -1
        const x = a[0] + ((b[0] - a[0]) * d) / len + Math.cos(yaw) * side * 6.4
        const z = a[1] + ((b[1] - a[1]) * d) / len + Math.sin(yaw) * side * 6.4
        const near = land.nearest(x, z).d
        if (near < 9) continue
        const at = onBed(stage, x, z)
        if ((m + n) % 3 === 2) {
          stage.stand({ ...at, yaw: yaw + (side * Math.PI) / 2 }, (bag, far) =>
            streetLamp(bag, far, '#5b6675', 6.4, 1.8),
          )
          stage.lamp(at, '#ffc27a', 17, 1.1, 5.6)
          const house = onBed(
            stage,
            x + Math.cos(yaw) * side * 6,
            z + Math.sin(yaw) * side * 6,
            yaw - (side * Math.PI) / 2,
          )
          if (near > 14) stage.stand(house, (bag) => steps(bag))
        } else {
          const tall = 10 + hash(m + n * 7) * 5
          stage.stand(at, (bag, far) => palm(bag, far, tall, m + n * 5))
          land.cast(x, z, 2.6, 6, 0.3)
        }
      }
    }
  })
  // A barrier that nobody has moved since.
  for (const [x, z] of [
    [-263, -154],
    [-227, -156],
    [-204, -97],
    [-168, -91],
  ])
    stage.stand(onBed(stage, x, z, z < -120 ? Math.PI : 0), (b) => {
      for (let i = 0; i < 8; i++)
        b.box(i % 2 ? C.orange : '#ffffff', -3.5 + i, 1.3, 0, 1, 0.6, 0.16)
      for (const x1 of [-3, 3]) b.box('#5b6675', x1, 0.6, 0, 0.16, 1.4, 0.7)
      b.glow = 1
      for (const x1 of [-3.4, 3.4])
        b.lump('#ff8a1f', x1, 1.9, 0, 0.26, 0.3, 0.26, 1)
      b.glow = 0
    })
}

const FONT: Record<string, string[]> = {
  H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  ' ': ['.', '.', '.', '.', '.'],
}

/** A greeting in beach towels, to be read from an aircraft. */
function towels(stage: Stage) {
  const bed = bedOf(stage)
  const unit = 1.9
  let col = 0
  const spots: [number, number, number][] = []
  ;[...'HI MARY'].forEach((ch, n) => {
    const rows = FONT[ch]
    rows.forEach((row, j) =>
      [...row].forEach((dot, i) => {
        if (dot === '#') spots.push([col + i, j, n])
      }),
    )
    col += rows[0].length + 1
  })
  for (const [i, j, n] of spots) {
    // Seen by pilots who fly south, so it runs from east to west.
    const x = -205 - i * unit
    const z = -29 + (4 - j) * unit
    const q = onBed(stage, x, z)
    const slope = Math.atan2(bed(x + 0.9, z) - bed(x - 0.9, z), 1.8)
    const c = [
      '#e5382f',
      '#2f7fd0',
      '#ffc42e',
      '#1fa7a0',
      '#ff6fa0',
      '#ff7a2f',
    ][n % 6]
    stage.plot.both(q.s, (b) => {
      b.place(q.x, q.y + 0.28, q.z, 0)
      b.box(c, 0, 0, 0, unit * 0.94, 0.12, unit * 0.9, { z: slope })
      b.box('#ffffff', 0, 0.04, -0.5, unit * 0.95, 0.12, 0.24, { z: slope })
      b.home()
    })
  }
}

/** Crooked slats and wire that hold the sand. */
function sandFence(b: Bag, far: boolean, long: number, seed: number) {
  const n = far ? 5 : 14
  b.kind = KIND.wood
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * long
    b.box(
      '#b98f5e',
      x,
      0.6,
      0,
      far ? 0.3 : 0.16,
      1.4 + hash(seed + i) * 0.4,
      0.06,
      {
        z: (hash(seed + i * 3) - 0.5) * 0.24,
        x: 0.12,
      },
    )
  }
  b.box('#a07a4c', 0, 0.9, 0, long, 0.07, 0.05)
  b.kind = KIND.plain
}

/** Stiff grass that grows out of a dune. */
export function duneGrass(b: Bag, seed: number, size = 1) {
  b.kind = KIND.leaf
  for (let i = 0; i < 6; i++) {
    const a = seed * 2.3 + i * 1.05
    const r = 0.18 + hash(seed + i) * 0.2
    const h = (0.9 + hash(seed * 3 + i) * 0.8) * size
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    const [ox, oz] = [Math.cos(a) * h * 0.42, Math.sin(a) * h * 0.42]
    const tone = ['#a9bd62', '#c6cc78', '#8aa552'][i % 3]
    b.sway = 0
    const l = b.vert(x - z * 0.3, -0.1, z + x * 0.3, ink(tone), 0.6)
    const m = b.vert(x + z * 0.3, -0.1, z - x * 0.3, ink(tone), 0.6)
    b.sway = 0.16
    const t = b.vert(x + ox, h, z + oz, ink(tone), 1.06)
    b.idx.push(l, m, t, m, l, t)
  }
  b.sway = 0
  b.kind = KIND.plain
}

/** A mat of ice plant: fat fingers and pink flowers. */
export function icePlant(b: Bag, far: boolean, seed: number, size = 1) {
  const n = far ? 3 : 7
  for (let i = 0; i < n; i++) {
    const a = seed + i * 2.4
    const r = Math.sqrt(i / n) * 1.5 * size
    b.lump(
      ['#6d9a4a', '#84ab52', '#a2603f'][i % 3],
      Math.cos(a) * r,
      0.12,
      Math.sin(a) * r,
      0.8 * size,
      0.34,
      0.7 * size,
      seed + i,
    )
    if (!far)
      b.cone(
        ['#ff5fae', '#ff8fd0', '#ffd23f'][((i + seed) % 3) | 0],
        Math.cos(a + 0.4) * r,
        0.5,
        Math.sin(a + 0.4) * r,
        0.34,
        -0.24,
        6,
      )
  }
}

function dunes(stage: Stage) {
  const bed = bedOf(stage)
  let seed = 5
  // Tufts, thick near the flight and thinner beyond it.
  for (let z = -258; z < 116; z += 6.5)
    for (let x = -318; x < -62; x += 6.5) {
      seed++
      const px = x + (hash(seed) - 0.5) * 6
      const pz = z + (hash(seed * 1.7) - 0.5) * 6
      const l = inland(px, pz)
      if (l < 12) continue
      const { d, p } = stage.land.nearest(px, pz)
      const y = bed(px, pz)
      if (y > 16.5 || d < 2 || d > 70) continue
      const thick = noise2(px / 13 + 5, pz / 13)
      if (hash(seed * 3.1) > (thick > 0.5 ? 0.75 : 0.26)) continue
      const at = { x: px, y, z: pz, yaw: seed, s: p.s, p }
      if (hash(seed * 5.3) > 0.8)
        stage.stand(at, (b, far) => icePlant(b, far, seed, 1.5))
      else
        for (let k = 0; k < 3; k++) {
          const gx = px + Math.cos(k * 2.1 + seed) * 1.3
          const gz = pz + Math.sin(k * 2.1 + seed) * 1.3
          stage.close({ ...at, x: gx, z: gz, y: bed(gx, gz) }, (b) =>
            duneGrass(b, seed + k, 1.25),
          )
        }
    }
  for (const [s, lat, long] of [
    [700, 21, 9],
    [714, 21.6, 9],
    [728, 20.8, 9],
    [742, 21.4, 9],
    [694, -20.6, 9],
    [708, -21.6, 9],
    [722, -20.4, 9],
    [736, -21, 9],
    [750, -20.8, 9],
  ]) {
    const at = stage.site(s, lat)
    stage.stand(
      { ...at, y: bed(at.x, at.z) },
      (b, far) => sandFence(b, far, long, s),
      1,
      0.12 * Math.sin(s),
    )
  }
}

// ---- The beach --------------------------------------------------------------

/** The pale blue hut on stilts that every beach here has. */
export function guardTower(b: Bag, far: boolean) {
  for (const x of [-1.5, 1.5])
    for (const z of [-1.5, 1.5]) b.box('#e8edf2', x, 1.4, z, 0.26, 3.4, 0.26)
  b.box('#e8edf2', 0, 3, 0.4, 5, 0.24, 5)
  b.kind = KIND.wood
  b.box('#7cc3dc', 0, 4.5, -0.3, 3.6, 2.8, 3.2)
  b.kind = KIND.plain
  b.glow = 0.5
  b.box('#ffe2a0', 0, 4.8, 1.32, 2.8, 1.2, 0.08)
  b.box('#ffe2a0', -1.82, 4.8, -0.2, 0.08, 1.2, 2)
  b.box('#ffe2a0', 1.82, 4.8, -0.2, 0.08, 1.2, 2)
  b.glow = 0
  // Shutters held open on struts.
  b.box('#5fa9c6', 0, 5.7, 2, 3.2, 0.1, 1.4, { x: 0.34 })
  b.box('#fffaf0', 0, 6.05, -0.2, 4.6, 0.24, 4.4)
  if (!far) {
    for (const x of [-2.4, 2.4]) {
      b.box('#e8edf2', x, 3.7, 0.4, 0.1, 0.1, 5)
      for (let i = 0; i < 4; i++)
        b.box('#e8edf2', x, 3.4, -1.9 + i * 1.5, 0.1, 0.8, 0.1)
    }
    b.box(C.red, 1.9, 3.9, 2.5, 0.8, 0.9, 0.2)
    fan(b, -1.2, 3.1, 1.9, 8, far)
  }
  // The ramp down to the sand.
  b.box('#e8edf2', 0, 1.5, 4.8, 1.8, 0.16, 5, { x: 0.6 })
  b.tube('#e8edf2', 2, 6, -1.8, 0.06, 2, 9.4, -1.8, 0.04, 4)
  b.sway = 0.24
  b.tri(
    b.vert(2, 9.3, -1.8, ink(C.yellow)),
    b.vert(2, 8.1, -1.8, ink(C.yellow)),
    b.vert(4.2, 8.7, -1.8, ink(C.yellow)),
  )
  b.tri(
    b.vert(2, 9.3, -1.8, ink(C.yellow)),
    b.vert(4.2, 8.7, -1.8, ink(C.yellow)),
    b.vert(2, 8.1, -1.8, ink(C.yellow)),
  )
  b.sway = 0
}

const RINGSTONE = '#c9beac'

/** Logs and flames in a concrete ring. Big ones stand on the road. */
export function fire(b: Bag, far: boolean, r = 1, high = 1.6) {
  lathe(
    b,
    (j) => (j === 1 ? '#e2d8c6' : RINGSTONE),
    0,
    -0.2,
    0,
    [
      [r * 1.02, 0],
      [r, 0.9],
      [r * 0.8, 0.94],
      [r * 0.76, 0.5],
      [0.01, 0.46],
    ],
    far ? 7 : 12,
  )
  b.kind = KIND.wood
  for (let i = 0; i < 4; i++) {
    const a = i * 0.8 + 0.3
    const l = r * 0.62
    b.tube(
      '#6b4a2f',
      Math.cos(a) * l,
      0.4,
      Math.sin(a) * l,
      r * 0.12,
      Math.cos(a) * -l * 0.3,
      0.7 + r * 0.7,
      Math.sin(a) * -l * 0.3,
      r * 0.09,
      5,
    )
  }
  b.kind = KIND.plain
  // Tongues of flame: red outside, then orange, with a bright heart.
  b.glow = 1
  const tongues: [string, number, number, number][] = [
    ['#ff3d12', 0.6, 0.66, 7],
    ['#ff7a12', 0.42, 0.86, 5],
    ['#ffb81e', 0.2, 1.1, 3],
  ]
  tongues.forEach(([color, out, tall, n], ring) => {
    for (let i = 0; i < (far ? Math.ceil(n / 2) : n); i++) {
      const a = (i / (far ? Math.ceil(n / 2) : n)) * Math.PI * 2 + ring
      const h = high * tall * (0.7 + hash(i * 3.1 + ring) * 0.5)
      const w = r * (0.3 - ring * 0.03)
      const [x, z] = [Math.cos(a) * r * out, Math.sin(a) * r * out]
      b.phase = hash(i * 7.7 + ring * 3)
      b.sway = 0.3
      // A leaf of fire: narrow foot, wide belly, long tip.
      const m = far ? 3 : 5
      const at = (k: number, y: number, rr: number) => {
        const c = (k / m) * Math.PI * 2
        return b.vert(
          x + Math.cos(c) * rr,
          0.35 + y,
          z + Math.sin(c) * rr,
          ink(color),
          1.05,
        )
      }
      const low = Array.from({ length: m }, (_, k) => at(k, 0, w * 0.5))
      const mid = Array.from({ length: m }, (_, k) => at(k, h * 0.3, w))
      const tip = at(0, h, 0)
      for (let k = 0; k < m; k++) {
        const l = (k + 1) % m
        b.idx.push(low[k], mid[k], mid[l], low[k], mid[l], low[l])
        b.idx.push(mid[k], tip, mid[l])
      }
    }
  })
  b.sway = 0
  b.phase = 0
  b.glow = 0
}

/** The two great fires that stand in the way. */
export function bonfire(stage: Stage, s0: number, s1: number, lat: number) {
  const s = (s0 + s1) / 2
  const at = across(stage, s, lat, 0)
  stage.stand(at, (b, far) => {
    const from = b.pos.length
    fire(b, far, 2, 4.4)
    // The ring is longer than it is wide, as the way past it is.
    b.rework(from, (v) => v.setZ(v.z * 1.72))
    // Marshmallows on sticks as long as a bus.
    for (const [x, turn] of [
      [-2.6, 1],
      [2.6, -1],
    ]) {
      b.tube('#7d5233', x, 0, 2.4, 0.07, x * 0.36, 3.6, 0.6, 0.05, 4)
      b.box('#fff6ea', x * 0.36, 3.7, 0.6, 0.6, 0.55, 0.6, { y: turn, z: 0.4 })
      b.box('#c98a4a', x * 0.33, 3.95, 0.6, 0.5, 0.2, 0.5, { y: turn, z: 0.4 })
    }
  })
  stage.lamp(at, '#ff8a34', 26, 2.4, 3)
}

/** Friends round a fire pit. */
function party(stage: Stage, x: number, z: number, seed: number) {
  const at = onBed(stage, x, z, seed)
  if (stage.land.nearest(x, z).d < 4) return
  stage.stand(at, (b, far) => {
    fire(b, far, 0.9, 1.5)
    const n = far ? 3 : 5
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.4
      const r = 2.5
      b.place(at.x + Math.sin(a) * r, at.y, at.z + Math.cos(a) * r, Math.PI - a)
      b.kind = KIND.wood
      if (i % 2) b.tube('#8a6240', -0.8, 0.24, 0, 0.26, 0.8, 0.24, 0, 0.26, 6)
      b.kind = KIND.plain
      fan(b, 0, 0.1, -0.1, seed * 3 + i, far)
    }
  })
  stage.lamp(at, '#ff9440', 12, 1.8, 1.6)
}

function volleyball(b: Bag, far: boolean) {
  for (const x of [-4.4, 4.4])
    b.tube('#e5382f', x, -0.2, 0, 0.12, x, 2.9, 0, 0.12, 5)
  b.box('#ffffff', 0, 2.8, 0, 8.8, 0.12, 0.05)
  b.box('#ffffff', 0, 2, 0, 8.8, 0.06, 0.05)
  if (!far) {
    for (let i = 0; i < 18; i++)
      b.box('#ffffff', -4.2 + i * 0.5, 2.4, 0, 0.03, 0.8, 0.03)
    for (let i = 1; i < 3; i++)
      b.box('#ffffff', 0, 2 + i * 0.26, 0, 8.8, 0.03, 0.03)
  }
  for (const [x, z] of [
    [-2, 2.4],
    [2.2, 3.4],
    [1.4, -2.6],
    [-2.6, -3.2],
  ])
    fan(b, x, 0, z, x * 3 + z, far)
  b.cheer = 0.9
  b.phase = 0.3
  ball(b, '#fff3b8', 0.6, 4.6, 0.8, 0.36, 0.36, far ? 6 : 10, far ? 4 : 6)
  b.cheer = 0
  b.phase = 0
}

/** A sand castle with a control tower. */
function sandCastle(b: Bag, far: boolean) {
  const c = '#e0c388'
  const n = far ? 6 : 10
  b.kind = KIND.sand
  b.box(c, 0, 0.7, 0, 5, 1.8, 3.4)
  for (const [x, z, h] of [
    [-2.5, -1.7, 3],
    [2.5, -1.7, 3.4],
    [-2.5, 1.7, 2.8],
    [2.5, 1.7, 2.8],
  ])
    lathe(
      b,
      c,
      x,
      0,
      z,
      [
        [0.9, 0],
        [0.76, h],
        [0.95, h + 0.1],
        [0.95, h + 0.5],
        [0.02, h + 1.6],
      ],
      n,
    )
  lathe(
    b,
    '#ecd6a4',
    0,
    1,
    0,
    [
      [0.9, 0],
      [0.6, 3.6],
      [1.5, 4.4],
      [1.6, 5.2],
      [0.4, 5.7],
    ],
    n,
  )
  b.kind = KIND.plain
  b.box('#5b4632', 0, 0.8, 1.74, 1, 1.4, 0.06)
  b.tube('#e8edf2', 0, 5.6, 0, 0.05, 0, 7.4, 0, 0.04, 4)
  b.sway = 0.2
  b.box(C.orange, 0.6, 7.1, 0, 1.2, 0.6, 0.05)
  b.sway = 0
}

/** Towels, umbrellas and people who came to watch jets. */
function sunbathers(stage: Stage) {
  const spots: [number, number, number][] = []
  for (let i = 0; i < 26; i++)
    spots.push([1026 + i * 4.3, 17 + hash(i * 3.7) * 10, i])
  for (let i = 0; i < 9; i++)
    spots.push([762 + i * 3.6, -20 - hash(i * 2.7) * 9, i + 40])
  for (const [s, lat, i] of spots) {
    const q = stage.site(s, lat)
    const at = onBed(stage, q.x, q.z, hash(i) * 6)
    if (at.y < 0.35 || stage.land.nearest(at.x, at.z).d < 3.4) continue
    if (s > 1080 && s < 1100 && lat < 24) continue
    const hue = [
      '#e5382f',
      '#ffc42e',
      '#1fa7a0',
      '#ff6fa0',
      '#2f7fd0',
      '#ff7a2f',
    ][i % 6]
    stage.stand(at, (b, far) => {
      if (i % 3) umbrella(b, far, hue)
      b.box(hue, 1.6, 0.06, 0.6, 1, 0.1, 2.2)
      b.box('#ffffff', 1.6, 0.08, 1.3, 1.01, 0.1, 0.3)
      if (i % 2) fan(b, 1.4, 0, -1.2, i * 5, far)
      else if (!far) {
        // One who is asleep.
        b.box('#e8b58c', 1.6, 0.26, 0.5, 0.4, 0.28, 1.1)
        b.box('#2f7fd0', 1.6, 0.28, -0.2, 0.42, 0.28, 0.5)
        b.box('#e8b58c', 1.6, 0.32, 1.3, 0.4, 0.36, 0.4)
        b.box('#5b3a22', 1.6, 0.4, 1.5, 0.42, 0.3, 0.2)
      }
      if (i % 4 === 1) {
        // A board stuck in the sand.
        b.tube(hue, -1.7, -0.3, 0, 0.1, -1.7, 1.2, 0, 0.36, 6)
        b.tube(hue, -1.7, 1.2, 0, 0.36, -1.7, 3.2, 0, 0.05, 6)
      }
      if (i % 5 === 2) b.box('#7cc3dc', -0.8, 0.3, 0.9, 0.9, 0.6, 0.6)
    })
  }
}

/** Silver trailers and vans: the camp site by the sea. */
function camper(b: Bag, far: boolean, color: string, seed: number) {
  const n = far ? 6 : 12
  const from = b.pos.length
  b.kind = KIND.gloss
  lathe(
    b,
    (_, k) => {
      const a = (k + 0.5) / n
      return a > 0.4 && a < 0.62 ? color : '#e6ebee'
    },
    0,
    0,
    0,
    [
      [0.02, -3.3],
      [0.8, -3.1],
      [1.25, -2.2],
      [1.3, 2.2],
      [0.8, 3.1],
      [0.02, 3.3],
    ],
    n,
  )
  b.rework(from, (v) => v.set(v.y, 1.75 + v.z * 1.02, v.x))
  b.kind = KIND.plain
  for (const z of [-1.1, 1.1])
    b.tube(C.ink, -0.3, 0.46, z, 0.46, 0.5, 0.46, z, 0.46, 8)
  b.glow = 0.7
  b.box('#ffd98a', -1.6, 2.1, 1.28, 1.1, 0.7, 0.1)
  b.box('#ffd98a', 1.7, 2.1, 1.28, 0.9, 0.7, 0.1)
  b.glow = 0
  b.box(color, 0.2, 1.6, 1.3, 0.9, 2, 0.08)
  for (let i = 0; i < 6; i++)
    b.box(
      i % 2 ? color : '#ffffff',
      -2.1 + i * 0.84,
      2.95,
      2.4,
      0.84,
      0.08,
      2.4,
      {
        x: 0.2,
      },
    )
  for (const x of [-2.4, 2.4]) b.box('#e8edf2', x, 1.3, 3.5, 0.08, 2.8, 0.08)
  if (far) return
  fan(b, -0.8, 0, 2.6, seed, far)
  fan(b, 1.4, 0, 3, seed + 3, far)
  b.box('#7cc3dc', -2, 0.3, 2.9, 0.8, 0.6, 0.5)
  stringLights(b, [-2.4, 2.7, 3.5], [2.4, 2.7, 3.5], { n: 7 })
}

/** Narrow houses of glass and stucco that all want to see the sea. */
function beachHouse(
  b: Bag,
  far: boolean,
  wall: string,
  trim: string,
  seed: number,
) {
  const w = 7.4
  b.kind = KIND.stucco
  b.box(wall, 0, 4.4, -4, w, 10.4, 9)
  b.box(trim, -w * 0.3, 9.4, -4.6, w * 0.4, 3, 6)
  b.kind = KIND.plain
  for (let f = 0; f < 3; f++) {
    const y = 0.4 + f * 3.1
    b.box('#fffaf0', 0, y + 2.9, 0.9, w + 0.4, 0.26, 2.6)
    b.kind = KIND.glass
    for (let i = 0; i < 2; i++) {
      b.phase = hash(seed + f * 3 + i)
      b.box('#ffd98a', -1.7 + i * 3.4, y + 1.5, 0.54, 2.6, 2, 0.08)
    }
    b.phase = 0
    b.kind = KIND.plain
    b.kind = KIND.glass
    for (const z of [-2, -5.6]) {
      b.phase = hash(seed * 3 + f - z)
      b.box('#ffd98a', w / 2, y + 1.6, z, 0.16, 1.3, 1.5)
    }
    b.phase = 0
    b.kind = KIND.plain
    if (f && !far) {
      b.box(trim, 0, y + 0.8, 2, w, 0.08, 0.08)
      for (let i = 0; i < 9; i++)
        b.box(trim, -3.6 + i * 0.9, y + 0.4, 2, 0.06, 0.9, 0.06)
      if ((seed + f) % 3 === 1)
        fan(b, (seed % 3) - 1, y - 0.1, 1.3, seed * 3 + f, far)
    }
  }
}

/** A cyclist in bright clothes on the path along the beach. */
function cyclist(b: Bag, far: boolean, color: string) {
  const n = far ? 6 : 10
  for (const z of [-0.8, 0.8]) {
    const from = b.pos.length
    lathe(
      b,
      '#20262f',
      0,
      -0.07,
      0,
      [
        [0.44, 0],
        [0.5, 0.07],
        [0.44, 0.14],
        [0.36, 0.07],
        [0.44, 0],
      ],
      n,
    )
    b.rework(from, (v) => v.set(v.y, v.x + 0.5, v.z + z))
  }
  b.tube(color, 0, 0.5, 0.8, 0.05, 0, 1.1, 0.2, 0.05, 4)
  b.tube(color, 0, 1.1, 0.2, 0.05, 0, 1.1, -0.6, 0.05, 4)
  b.tube(color, 0, 0.5, -0.8, 0.05, 0, 1.3, -0.6, 0.05, 4)
  passenger(b, far, 0, 0.7, 0.2, color.length + 3)
}

function strand(stage: Stage) {
  // The path runs along the left of the road, from the camp to the bluff.
  trail(
    stage,
    [
      [-214, 62],
      [-190, 63],
      [-150, 64],
      [-112, 64.5],
      [-90, 65],
    ],
    4.4,
    (k, l) =>
      l === 0 && k % 3 === 0 ? '#ffe08a' : k % 2 ? '#cfc9bb' : '#d8d2c4',
  )
  const house: [number, number, string, string][] = [
    [-150, 49, '#f7f4ec', '#1fa7a0'],
    [-141, 49, '#ffb39a', '#8f3f5c'],
    [-132, 49, '#8fd3e6', '#1f5f8f'],
    [-123, 49, '#ffe08a', '#d9551f'],
    [-114, 49, '#e8e3f4', '#5b4a8f'],
    [-105, 49, '#bfe0d8', '#0f5e63'],
  ]
  house.forEach(([x, z, wall, trim], i) => {
    const at = onBed(stage, x, z + 4)
    // The front looks south, over the road.
    stage.stand({ ...at, yaw: Math.PI }, (b, far) =>
      beachHouse(b, far, wall, trim, i + 2),
    )
    stage.land.cast(x, z, 6, 6, 0.3)
    stage.lamps.add(x, at.y + 4, z + 9, '#ffd9a0', 11, 0.9)
  })
  for (const [x, color] of [
    [-186, '#e5382f'],
    [-160, '#ffc42e'],
    [-137, '#1fa7a0'],
    [-104, '#ff6fa0'],
  ] as const)
    stage.stand(onBed(stage, x, 64, Math.PI / 2), (b, far) =>
      cyclist(b, far, color),
    )
  const vans: [number, number, string][] = [
    [-212, 47, '#e5382f'],
    [-203, 45, '#1fa7a0'],
    [-194, 45, '#ff7a2f'],
    [-185, 44, '#2f7fd0'],
    [-176, 43, '#ffc42e'],
  ]
  vans.forEach(([x, z, color], i) => {
    const at = onBed(stage, x, z, Math.PI)
    if (at.y < 0.4) return
    stage.stand(at, (b, far) => camper(b, far, color, i * 7))
    stage.lamps.add(x, at.y + 3, z + 4, '#ffd98a', 9, 1.2)
  })
  // Lunch. The kart-sized queue is part of the show.
  for (const [s, lat, c, name] of [
    [1056, -17, C.orange, 'FISH TACOS'],
    [1066, -17, '#ff6fa0', 'SHAVE ICE'],
  ] as const) {
    const q = stage.site(s, lat)
    const at = { ...onBed(stage, q.x, q.z), yaw: q.yaw }
    stage.stand(at, (b, far) => stall(b, far, c, '#fff8ec', c), 1.3)
    stage.letter(at, name, 4.1, 1.7, 4.6, 1.1, {
      back: '#fff3dc',
      edge: c,
      ink: '#5b2433',
    })
    stage.lamp(at, '#ffd98a', 9, 1.2, 3)
    crowd(stage, s + 4, lat + 2.6, 3)
  }
  for (const [x, z] of [
    [-168, 66],
    [-152, 67],
    [-128, 67],
    [-108, 68],
    [-96, 68],
    [-198, 66],
  ])
    stage.stand(onBed(stage, x, z), (b, far) =>
      palm(b, far, 8 + hash(x) * 5, -x | 0),
    )
}

function beach(stage: Stage) {
  sunbathers(stage)
  const tower = stage.site(1092, 19.5)
  stage.stand({ ...onBed(stage, tower.x, tower.z), yaw: 0 }, (b, far) =>
    guardTower(b, far),
  )
  stage.lamp(tower, '#ffe2a0', 12, 1, 5)
  const two = onBed(stage, -262, -64, 2.4)
  stage.stand(two, (b, far) => guardTower(b, far))
  const net = stage.site(1064, 24)
  stage.stand({ ...onBed(stage, net.x, net.z), yaw: 0.5 }, volleyball)
  const castle = stage.site(1040, 21)
  stage.stand(onBed(stage, castle.x, castle.z, 0.4), sandCastle, 1.2)
  for (const [s, lat, i] of [
    [1034, -19, 1],
    [1050, -24, 2],
    [1078, -18, 3],
    [1090, -20, 4],
    [1102, -17, 5],
    [1030, 27, 6],
    [1052, 30, 7],
    [1076, 30, 8],
    [1108, 24, 9],
    [1120, 26, 10],
  ]) {
    const q = stage.site(s, lat)
    party(stage, q.x, q.z, i)
  }
  for (const [s, lat, n] of [
    [1024, -16, 6],
    [1086, -15.4, 5],
    [1112, -15.2, 6],
    [1128, -15.2, 4],
    [1036, 15.6, 4],
    [1072, 15.6, 4],
  ])
    crowd(stage, s, lat, n)
  stage.notice(
    1030,
    -14.6,
    'WELCOME ASHORE. WIPE YOUR FEET.',
    7.4,
    1.7,
    {
      slim: true,
      back: '#fff3dc',
      edge: C.teal,
      ink: C.deep,
    },
    3.4,
  )
  stage.notice(
    1070,
    14.6,
    'NO LIFEGUARD ON DUTY. HE IS RACING.',
    7,
    1.6,
    {
      slim: true,
      back: '#ffc42e',
      edge: C.ink,
      ink: C.ink,
    },
    3.2,
  )
  stage.notice(
    1096,
    -14.8,
    'FIRE PITS: MARSHMALLOWS FIRST',
    6.6,
    1.5,
    {
      slim: true,
      back: '#5b2433',
      edge: '#ff9a4a',
      ink: '#ffd98a',
      lit: true,
    },
    3.2,
  )
}

// ---- At sea -----------------------------------------------------------------

/** The pier, with a round aquarium at its end. */
export const PIER = { x0: -170, z0: 114, x1: -322, z1: 146, y: 6.4 }

function pier(stage: Stage) {
  const { x0, z0, x1, z1, y } = PIER
  const len = Math.hypot(x1 - x0, z1 - z0)
  const [ux, uz] = [(x1 - x0) / len, (z1 - z0) / len]
  const yaw = Math.atan2(ux, -uz)
  for (let d = 0; d < len; d += 9) {
    const x = x0 + ux * (d + 4.5)
    const z = z0 + uz * (d + 4.5)
    const at = anywhere(stage, x, 0, z, yaw)
    stage.stand(at, (b, far) => {
      b.kind = KIND.wood
      b.box('#a9764a', 0, y, 0, 8, 0.4, 9)
      b.box('#8f6038', 0, y - 0.5, 0, 6.4, 0.5, 0.6)
      for (const px of [-2.8, 2.8])
        b.tube('#7a5232', px, -9.6, 0, 0.42, px, y, 0, 0.36, far ? 5 : 7)
      if (!far) b.box('#7a5232', 0, 2.6, 0, 7.6, 0.3, 0.3, { z: 0.9 })
      for (const px of [-3.8, 3.8]) {
        b.box('#fffaf0', px, y + 1.1, 0, 0.14, 0.14, 9)
        b.box('#fffaf0', px, y + 0.65, 0, 0.1, 0.1, 9)
        for (const pz of far ? [0] : [-3, 0, 3])
          b.box('#fffaf0', px, y + 0.6, pz, 0.14, 1.2, 0.14)
      }
      b.kind = KIND.plain
      if ((d / 9) % 2 < 1) {
        // The pair of round lamps that this pier is known for.
        b.tube('#5b6675', -3.4, y, 0, 0.1, -3.4, y + 3.6, 0, 0.08, 5)
        b.glow = 1
        ball(
          b,
          '#ffdf9a',
          -3.4,
          y + 3.9,
          0,
          0.42,
          0.42,
          far ? 5 : 8,
          far ? 4 : 6,
        )
        b.glow = 0
      } else if (!far) {
        b.place(x, 0, z, yaw + (d % 4 < 2 ? 1.4 : -1.7))
        fan(b, 0, y + 0.2, -2.4, d, far)
        b.tube('#7d5233', 0.4, y + 1.2, -3, 0.03, 0.6, y + 3, -5.4, 0.02, 3)
      }
    })
    if ((d / 9) % 2 < 1) stage.lamps.add(x, y + 4, z, '#ffd9a0', 13, 1.1)
  }
  const end = anywhere(stage, x1 + ux * 6, 0, z1 + uz * 6, yaw + Math.PI)
  stage.stand(end, (b, far) => {
    const n = far ? 8 : 12
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      b.tube(
        '#7a5232',
        Math.cos(a) * 9,
        -9.8,
        Math.sin(a) * 9,
        0.5,
        Math.cos(a) * 9,
        y,
        Math.sin(a) * 9,
        0.44,
        5,
      )
    }
    lathe(
      b,
      '#a9764a',
      0,
      y - 0.6,
      0,
      [
        [12, 0],
        [12, 0.8],
        [0.1, 0.84],
      ],
      n,
    )
    lathe(
      b,
      '#fffaf0',
      0,
      y,
      0,
      [
        [7.4, 0],
        [7.4, 4.2],
      ],
      n,
    )
    b.kind = KIND.glass
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2
      b.phase = hash(i)
      b.box(
        '#ffd98a',
        Math.cos(a) * 7.2,
        y + 2.3,
        Math.sin(a) * 7.2,
        0.3,
        2,
        2.4,
        { y: -a },
      )
    }
    b.phase = 0
    b.kind = KIND.tile
    lathe(
      b,
      (_, k) => (k % 2 ? '#d9551f' : '#c8492f'),
      0,
      y + 4,
      0,
      [
        [8.6, 0],
        [3, 3.2],
        [3, 4.2],
      ],
      n,
    )
    b.kind = KIND.plain
    lathe(
      b,
      '#fffaf0',
      0,
      y + 8,
      0,
      [
        [2.8, 0],
        [2.8, 1.6],
      ],
      n,
    )
    lathe(
      b,
      '#d9551f',
      0,
      y + 9.6,
      0,
      [
        [3.4, 0],
        [0.1, 2.6],
      ],
      n,
    )
    b.tube('#e8edf2', 0, y + 12, 0, 0.1, 0, y + 16, 0, 0.06, 4)
    b.glow = 1
    b.lump('#ff4636', 0, y + 16.2, 0, 0.4, 0.4, 0.4, 1)
    b.glow = 0
  })
  stage.lamps.add(end.x, y + 6, end.z, '#ffd98a', 24, 1.6)
  stage.signs.add(
    'ROUNDHOUSE: THE FISH WATCH YOU',
    { slim: true, back: '#1fa7a0', edge: '#fff3dc', ink: '#fff3dc', lit: true },
    end.x,
    y + 7.6,
    end.z - 7.4,
    Math.PI,
    11,
    2.2,
    false,
  )
}

/** A ship that has been waiting its turn since Tuesday. */
function tanker(b: Bag, far: boolean) {
  const rings: Ring[] = [
    [-41, 0.3, 4, 3],
    [-36, 4, 4.6, 2],
    [-27, 7, 5, 1.4],
    [30, 7.2, 5, 1.4],
    [38, 5.6, 5, 1.6],
    [40, 4.8, 3.4, 3],
  ]
  b.kind = KIND.gloss
  hull(b, rings, far ? 10 : 18, (_, a) =>
    Math.sin(a) > 0.3 ? null : Math.sin(a) > -0.16 ? '#20406b' : '#c8492f',
  )
  // Straight sides above the waterline.
  const deck = 6.4
  for (const x of [-6.9, 6.9])
    fin(
      b,
      '#24508f',
      [
        [-34, 7.2],
        [-30, 0.4],
        [38, 0.4],
        [40, deck],
        [-26, deck],
      ],
      0.7,
      x,
    )
  // The bow flares out and up.
  for (const side of [-1, 1]) {
    const c = ink('#24508f')
    const v = [
      b.vert(0, 8.6, -44, c),
      b.vert(0, 0.2, -39, c, 0.8),
      b.vert(side * 7.2, 7.2, -33.6, c),
      b.vert(side * 7.2, 0.2, -29.8, c, 0.8),
    ]
    if (side > 0) b.quad(v[1], v[3], v[0], v[2])
    else b.quad(v[3], v[1], v[2], v[0])
  }
  b.box('#24508f', 0, 4, 38.4, 13.4, 6, 3)
  b.kind = KIND.plain
  b.box('#a24b36', 0, deck - 0.2, 0, 13.4, 0.4, 66)
  b.box('#fffaf0', 0, 11, 27, 12, 9, 9)
  b.box('#fffaf0', 0, 16.4, 25.6, 15, 2, 6)
  b.kind = KIND.glass
  b.box('#ffd98a', 0, 16.6, 22.5, 14, 1.2, 0.2)
  for (let f = 0; f < 3; f++)
    b.box('#ffd98a', 0, 9 + f * 2.4, 22.4, 10, 0.9, 0.2)
  b.kind = KIND.plain
  b.tube(C.orange, 0, 15, 31, 1.8, 0, 22, 31.6, 1.6, far ? 6 : 10)
  b.tube(C.ink, 0, 22, 31.6, 1.7, 0, 23, 31.7, 1.7, far ? 6 : 10)
  for (const z of [-24, -8, 8]) {
    b.tube('#e8edf2', 0, deck, z, 0.4, 0, deck + 7, z, 0.24, 5)
    b.tube('#e8edf2', 0, deck + 6, z, 0.2, 0, deck + 2.4, z - 7, 0.16, 4)
  }
  if (!far)
    for (let z = -28; z < 20; z += 3.4) {
      b.tube('#d9a05f', -2, deck + 0.5, z, 0.3, -2, deck + 0.5, z + 3.4, 0.3, 5)
      b.tube('#d9a05f', 2, deck + 0.5, z, 0.3, 2, deck + 0.5, z + 3.4, 0.3, 5)
    }
  b.glow = 1
  for (let i = 0; i < 8; i++)
    b.lump(
      '#ffe2a0',
      0,
      deck + 7.6 - Math.abs(i - 3.5) * 0.2,
      -26 + i * 6.4,
      0.4,
      0.4,
      0.4,
      i,
    )
  b.glow = 0
}
function buoy(b: Bag, far: boolean, color: string) {
  const n = far ? 6 : 10
  b.sway = 0.04
  lathe(
    b,
    color,
    0,
    -0.7,
    0,
    [
      [0.4, 0],
      [1.5, 0.5],
      [1.5, 1.1],
      [0.9, 1.5],
    ],
    n,
  )
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.7
    b.tube(
      color,
      Math.cos(a) * 0.9,
      0.7,
      Math.sin(a) * 0.9,
      0.09,
      Math.cos(a) * 0.3,
      3.6,
      Math.sin(a) * 0.3,
      0.07,
      4,
    )
  }
  b.box('#fffaf0', 0, 2.2, 0, 1.2, 0.8, 1.2)
  b.glow = 1
  b.lump(color, 0, 3.9, 0, 0.34, 0.4, 0.34, 2)
  b.glow = 0
  b.sway = 0
}

function offshore(stage: Stage) {
  pier(stage)
  const ship = anywhere(stage, -392, 0, -66, 0.12)
  stage.stand(ship, tanker)
  stage.lamps.add(ship.x, 14, ship.z, '#ffe2a0', 40, 1.4)
  stage.signs.add(
    'SALAD OIL ONLY',
    {
      slim: true,
      back: '#24508f',
      edge: '#24508f',
      ink: '#ffffff',
      bare: true,
    },
    ship.x + 7.5,
    4.2,
    ship.z + 0.8,
    Math.PI / 2 + 0.12,
    26,
    3.6,
    false,
  )
  const sails: [number, number, string, number][] = [
    [-356, -118, '#ffffff', 0.4],
    [-372, 34, '#ff7a2f', 2.4],
    [-344, 92, '#1fa7a0', 1],
    [-388, 84, '#ffc42e', 0.2],
    [-352, -8, '#ff6fa0', 2.9],
    [-250, 150, '#ffffff', 1.8],
    [-140, 160, '#2f7fd0', 2.2],
    [-96, 178, '#ff7a2f', 1.4],
  ]
  for (const [x, z, sail, yaw] of sails)
    stage.stand(
      anywhere(stage, x, 0, z, yaw),
      (b, far) => boat(b, far, '#fffaf0', sail, sail),
      2,
    )
  for (const [s, lat, c] of [
    [818, 21, '#e5382f'],
    [846, -24, '#23b06b'],
    [860, 22, '#e5382f'],
    [896, 24, '#e5382f'],
    [934, 24, '#e5382f'],
    [962, -20, '#23b06b'],
    [990, 21, '#e5382f'],
  ] as const) {
    const q = across(stage, s, lat)
    stage.stand({ ...q, y: 0 }, (b, far) => buoy(b, far, c), 1.3)
    stage.lamps.add(q.x, 4.4, q.z, c, 9, 1.2)
  }
  // The gate to the sea, for those who dive under the last rings.
  const gate = across(stage, 806, -20.6)
  stage.stand({ ...gate, y: 0 }, (b) => {
    for (const x of [-5.4, 5.4])
      b.tube('#7a5232', x, -8, 0, 0.5, x, 8.4, 0, 0.42, 6)
  })
  stage.signs.add(
    'PACIFIC OCEAN. PLEASE HOLD YOUR BREATH.',
    { slim: true, back: '#0f5e63', edge: '#ffc42e', ink: '#fff3dc', lit: true },
    gate.x,
    6,
    gate.z,
    gate.yaw,
    13,
    3.2,
  )
  // Rocks outside the bend, let to sea lions by the week.
  const rock = anywhere(stage, -334, -0.6, 82, 2.2)
  stage.stand(rock, (b) => {
    b.kind = KIND.rock
    b.lump('#7d776d', 0, 0, 0, 8, 3, 6, 1)
    b.lump('#8a8478', 5, -0.4, 4, 5, 2.4, 4, 2)
    b.lump('#726c62', -6, -0.8, 2, 4, 2.2, 4, 3)
    b.kind = KIND.plain
    b.cheer = 0.16
    for (const [x, y, z, a] of [
      [0, 2.5, 0.6, 0.3],
      [4.6, 1.6, 3.4, 1.2],
      [-5, 1, 2, -0.6],
    ])
      seaLion(b, x, y, z, a)
    b.cheer = 0
  })
}

/** A sea lion that looks at the sky. */
export function seaLion(b: Bag, x: number, y: number, z: number, turn: number) {
  const from = b.pos.length
  hull(
    b,
    [
      [-2.2, 0.02, 0.02, 1.9],
      [-1.8, 0.3, 0.26, 1.86],
      [-1.2, 0.46, 0.44, 1.7],
      [-0.4, 0.7, 0.7, 0.8],
      [0.8, 0.6, 0.46, 0.3],
      [1.8, 0.14, 0.1, 0.1],
    ],
    8,
    (j) => ['#4a3b32', '#6b5547', '#6b5547', '#5d4a3e', '#5d4a3e'][j],
  )
  for (const s of [-1, 1]) {
    b.box('#4a3b32', s * 0.8, 0.3, -0.2, 0.9, 0.1, 0.5, { z: s * -0.3 })
    b.box('#ffffff', s * 0.3, 2.02, -1.6, 0.14, 0.18, 0.18)
    b.box('#14181f', s * 0.36, 2.02, -1.66, 0.08, 0.12, 0.12)
  }
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  b.rework(from, (v) =>
    v.set(x + v.x * c - v.z * s, y + v.y, z + v.x * s + v.z * c),
  )
}

export function coast(stage: Stage) {
  oldStreets(stage)
  towels(stage)
  dunes(stage)
  strand(stage)
  beach(stage)
  offshore(stage)
  // A sign for pilots and one for everybody else.
  stage.notice(
    700,
    19.4,
    'BLUE BUTTERFLIES HAVE PRIORITY',
    9,
    2.2,
    {
      slim: true,
      back: '#ffc42e',
      edge: '#2f5fd0',
      ink: '#1f3f9f',
    },
    5,
  )
  stage.notice(
    744,
    -19.6,
    'CAPTAIN GIL: I ALSO DO PARKING',
    8,
    1.9,
    {
      slim: true,
      back: '#fff3dc',
      edge: '#e5382f',
      ink: '#24406b',
    },
    4.4,
  )
  const look = onBed(stage, -236, -74, 0.6)
  stage.stand(look, (b, far) => car(b, far, '#6fd0c4', 'van'))
}
