import * as T from 'three'
import { pose, type Race } from '../sim'
import { group, part, disc, plate, sides } from './garage'
import { box } from './geometry'
import { station, beside, type DistrictPlan } from './district'

const rock = new T.IcosahedronGeometry(1)
const chip = new T.DodecahedronGeometry(1)
const leaf = new T.OctahedronGeometry(1)
const trunk = new T.CylinderGeometry(0.27, 0.47, 4.8, 7)
const discGround = new T.CircleGeometry(1, 9).rotateX(-Math.PI / 2)
const cedar = '#83452e',
  wood = '#cd8351',
  pine = '#164d41',
  stone = '#736872',
  shale = '#59646a',
  cream = '#ffdb8c'

function sharpCanopy() {
  const points: number[] = []
  const faces: number[] = []
  // Alternating tips and recessed notches give each tier its own jagged skirt.
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      r = i % 2 ? 0.64 : 1
    points.push(
      r * Math.cos(a),
      i % 2 ? 0.23 : 0.016 * Math.cos(i),
      r * Math.sin(a),
    )
    faces.push(i, 16, (i + 1) % 16, i, (i + 1) % 16, 17)
  }
  points.push(0, 1, 0, 0, 0.06, 0)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}
const canopy = sharpCanopy()
const farNeedles = new T.ConeGeometry(1, 1, 6, 1, true)
const farBark = new T.CylinderGeometry(0.21, 0.38, 3.1, 6, 1, true)
function distantFir(g: T.Group) {
  part(g, cedar, farBark, 0, 1.55, 0)
  for (let n = 0; n < 3; n++)
    part(
      g,
      ['#255248', '#27654c', '#257a55'][n],
      farNeedles,
      0,
      4 + n * 2.35,
      0,
    ).scale.set(2.91 - 0.48 * n, 5, 2.91 - 0.48 * n)
}
export function fir(g: T.Group, variant: number) {
  const shades = [
    ['#134340', '#145740', '#10734b', '#19874c'],
    ['#0c4646', '#0e6156', '#0a7362', '#288660'],
    ['#2c5836', '#437236', '#548132', '#7b9c32'],
  ][variant]
  part(g, '#345f36', discGround, 0, 0.004, 0).scale.set(2.6, 1, 2.52)
  part(g, cedar, trunk, 0, 2.4, 0)
  for (let i = 0; i < 4; i++) {
    const w = 2.78 - i * 0.43
    const branch = part(g, shades[i], canopy, 0, 2.05 + i * 1.89, 0)
    branch.scale.set(w, 4.9 - i * 0.21, w)
    branch.rotation.y = i * 0.54
  }
}

function outcrop(g: T.Group, n: number) {
  const m = part(g, n % 2 ? stone : shale, rock, 0, 0.4, 0)
  m.scale.set(1.96, 1.23, 1.54)
  m.rotation.y = n * 0.78
  part(g, '#77a43d', rock, 0, 1.09, 0).scale.set(1.37, 0.57, 1.18)
  part(g, shale, rock, 0.61, 0.22, 1.45).scale.set(0.64, 0.47, 0.43)
  for (let i = 0; i < 6; i++) {
    const angle = (i - 2) * 0.42
    const tuft = part(
      g,
      i % 2 ? '#97c736' : '#4aa439',
      leaf,
      -0.87 + Math.sin(angle) * 0.36,
      0.38,
      1.25,
    )
    tuft.scale.set(0.13, 0.6, 0.18)
    tuft.rotation.z = -angle
  }
}
function groundCover(g: T.Group, n: number) {
  part(g, '#447437', discGround, 0, 0.006, 0).scale.set(1.05, 1, 1.67)
  for (let i = 0; i < 3; i++) {
    const a = i * 2.34
    part(
      g,
      i % 2 ? '#7ea93d' : '#467d34',
      rock,
      0.47 * Math.cos(a),
      0.16,
      0.86 * Math.sin(a),
    ).scale.set(0.63, 0.44, 0.64)
  }
  for (let i = 0; i < 5; i++) {
    const m = part(
      g,
      i % 2 ? '#b1ce44' : '#68ad46',
      leaf,
      (i - 2) * 0.29,
      0.62,
      0.35,
    )
    m.scale.set(0.14, 0.61, 0.21)
    m.rotation.z = (2 - i) * 0.51
  }
  if (n === 0)
    for (let i = 0; i < 6; i++)
      part(
        g,
        i % 2 ? '#ff942d' : '#ff4d26',
        leaf,
        Math.sin(i * 4) * 0.7,
        0.49 + 0.07 * (i % 2),
        -0.59 + i * 0.2,
      ).scale.setScalar(0.146)
  if (n === 1)
    for (let i = 0; i < 3; i++) {
      box(g, cream, 0.44, 0.26, -1.21 + i * 0.31, 0.12, 0.52, 0.12)
      part(g, '#fd6322', rock, 0.44, 0.51, -1.21 + i * 0.31).scale.set(
        0.28,
        0.155,
        0.26,
      )
    }
}
function lumber(g: T.Group) {
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 4 - j; i++) {
      const y = 0.56 + j * 0.95,
        x = 1.13 * (i + j * 0.5 - 1.5)
      disc(g, j % 2 ? '#623425' : cedar, x, y, 0, 0.56, 6.4, 8)
      for (const sign of sides) {
        disc(g, '#ebb46c', x, y, 3.22 * sign, 0.46, 0.08, 8)
        disc(g, wood, x, y, 3.28 * sign, 0.31, 0.06, 8)
        disc(g, '#efbc89', x, y, 3.33 * sign, 0.16, 0.045, 8)
      }
    }
}
function cabin(g: T.Group) {
  box(g, cedar, 0, 2, 0, 8, 4, 7)
  plate(g, cedar, 0, 4, 0, [-4, 0, 0, 3.1, 4, 0], 7)
  for (const sign of sides) {
    const roof = box(g, pine, sign * 2.31, 5.44, 0, 5.95, 0.43, 9.54)
    roof.rotation.z = -sign * 0.66
    for (let i = 0; i < 7; i++) {
      box(g, wood, 0, 0.28 + i * 0.49, 3.52, 8.1, 0.08, 0.17)
      box(g, wood, 4 * sign, 0.28 + i * 0.49, 0, 0.19, 0.08, 7.33)
    }
    box(g, '#613932', sign * 2.24, 1.97, 3.61, 2, 1.71, 0.19)
    box(g, cream, sign * 2.24, 1.97, 3.74, 1.65, 1.33, 0.12)
    box(g, cedar, sign * 2.24, 1.97, 3.81, 0.14, 1.33, 0.08)
    box(g, cedar, sign * 2.24, 1.97, 3.81, 1.65, 0.14, 0.08)
    box(g, cedar, sign * 3.7, 1.82, 4.49, 0.27, 3.64, 0.26)
  }
  box(g, wood, 0, 0.14, 4.23, 8.3, 0.28, 1.91)
  box(g, '#512b22', 0, 1.61, 3.67, 1.51, 2.72, 0.19)
  box(g, wood, 0, 1.61, 3.8, 1.24, 2.66, 0.15)
  disc(g, cream, 0, 4.84, 3.5, 0.57, 0.12)
  box(g, stone, 2.42, 5.6, -0.76, 1.07, 3.52, 0.87)
}

function waterfall(g: T.Group) {
  for (let i = -4; i <= 4; i++) {
    const h = 9 + 3.9 * Math.cos(i * 0.97)
    part(g, i % 2 ? shale : stone, chip, i * 2.73, h * 0.33, -3.5).scale.set(
      4.2,
      h * 0.81,
      5.1,
    )
    part(g, '#628d41', rock, i * 2.73, h * 1.04, -3.5).scale.set(
      3.53,
      1.12,
      4.5,
    )
  }
  for (let i = -4; i <= 4; i++) {
    const h = 12.9 - i * i * 0.055,
      z = 1.24 + 0.49 * Math.sin(6 * i)
    const stream = box(
      g,
      ['#a4edff', '#68c8f7', '#8ceefe'][Math.abs(i) % 3],
      i * 0.64,
      h * 0.5,
      z,
      0.71,
      h,
      0.81,
    )
    stream.rotation.x = -0.16
    box(
      g,
      '#e3ffff',
      i * 0.66,
      h * 0.67,
      z + 0.26,
      0.19,
      h * 0.44,
      0.77,
    ).rotation.x = -0.16
  }
  part(g, '#48c5d3', discGround, 0, 0.023, 6.37).scale.set(10.5, 1, 6.3)
  for (let i = 0; i < 27; i++) {
    const x = Math.sin(i * 17) * 3.9
    part(
      g,
      i % 2 ? '#dbffff' : '#a9eef4',
      rock,
      x,
      0.85 * Math.sin(i),
      3 + (i % 3) * 0.63,
    ).scale.set(1.29, 1.17, 1.03)
    part(g, '#bcf6ed', leaf, x * 1.8, 0.042, 7 + (i % 7) * 0.59).scale.set(
      0.64,
      0.009,
      0.13,
    )
  }
  for (const sign of sides) {
    for (let j = 0; j < 4; j++)
      part(g, stone, rock, sign * (4.56 + j), 0.33, 4 + j).scale.set(
        1.33,
        1,
        1.2,
      )
  }
}

function trestle(plan: DistrictPlan, s: number) {
  const { section, lots } = plan
  // Build each plank in the tangent frame, including on an edited bend.
  for (let j = -17; j <= 17; j++) {
    const u = s + j * 0.66
    const p = pose(u)
    const g = group(section(s), p.x, 0, p.z)
    g.rotation.y = -p.yaw
    box(g, j % 2 ? '#bc7140' : '#ce8851', 0, 0.033, 0, 11.79, 0.02, 0.68)
    for (const side of sides) {
      box(g, '#69372b', 4.91 * side, 0.049, 0, 0.33, 0.008, 0.63)
      box(g, cream, 4.91 * side, 0.054, 0, 0.119, 0.006, 0.124)
      box(g, '#7c4031', 5.74 * side, 0.28, 0, 0.41, 0.51, 0.72)
      box(g, wood, 5.74 * side, 1.21, 0, 0.29, 0.29, 0.75)
      if (j % 3 === 0) {
        box(g, cedar, 5.72 * side, 0.74, 0, 0.4, 1.48, 0.41)
        box(g, cream, 5.72 * side, 1.51, 0, 0.44, 0.1, 0.44)
      }
      if (Math.abs(j) === 17) {
        box(g, cedar, 5.88 * side, 2.12, 0, 0.57, 4.24, 0.57)
        box(g, cream, 5.88 * side, 4.52, 0, 0.56, 0.76, 0.56)
        box(g, pine, 5.88 * side, 4.99, 0, 0.82, 0.21, 0.83)
      }
    }
  }
  const p = pose(s)
  const g = group(section(s), p.x, 0, p.z)
  g.rotation.y = -p.yaw
  for (const side of sides) {
    for (let i = 0; i < 6; i++) {
      const span = 11 + i * 9,
        center = pose(s, span * side)
      if (i > 0 && lots.space(center, 6) < 6) break
      lots.reserve(center, 7.1)
      box(g, i % 2 ? '#198fad' : '#199fbc', span * side, 0.001, 0, 9, 0.01, 19)
      for (const z of sides) {
        for (let n = 0; n < 4; n++) {
          const x = side * (span + n * 2.31 - 3.34)
          part(
            g,
            n % 2 ? stone : shale,
            rock,
            x,
            0.26,
            (9.45 + Math.sin(n * 3 + i)) * z,
          ).scale.set(1.69, 0.65 + 0.31 * Math.cos(n), 1.51)
          part(
            g,
            n % 2 ? '#8de9ef' : '#52c8d9',
            leaf,
            x,
            0.016,
            (1 + n * 1.8) * z,
          ).scale.set(1.8, 0.008, 0.15)
        }
      }
    }
  }
}

export function evergreen(plan: DistrictPlan) {
  const { lots, instance, route: r } = plan
  const camp = station(r, 'Logging Camp', 0.64)
  const falls = station(r, 'Falls Lookout', 0.8)
  const bridge = station(r, 'Timber Bridge', 0.45)
  trestle(plan, bridge)
  const mill = r.landmarks.find((l) => l.name === 'Mill Pond Bridge')
  if (mill) trestle(plan, mill.s)
  beside(plan, falls, -1, 23, 15, waterfall)
  beside(plan, camp, 1, 16, 7, cabin)
  beside(plan, station(r, 'Trailhead', 0.1), 1, 16, 7, cabin)
  for (const j of [-1, 0, 1]) beside(plan, camp + j * 9, -1, 13, 4, lumber)
  for (let k = 0, s = 1; s < r.length; s += 3.85, k++) {
    for (const side of sides) {
      // Broken edges of moss and shale soften the road cut.
      const edge = pose(s, (6.42 + 0.35 * Math.sin(k * 5.59)) * side)
      if (Math.abs(s - bridge) > 13 && (!mill || Math.abs(s - mill.s) > 13)) {
        const along = group(plan.section(s), edge.x, 0, edge.z)
        along.rotation.y = -edge.yaw
        part(
          along,
          k % 3 ? '#77953c' : '#62783a',
          discGround,
          0,
          0.006,
          0,
        ).scale.set(1.52, 1, 2.94)
        for (let i = 0; i < 3; i++) {
          const size = 0.08 + 0.06 * Math.cos(k * 5 + i)
          part(
            along,
            i % 2 ? '#835331' : '#c0926c',
            leaf,
            side * (i * 0.32 - 0.87),
            0.039,
            i * 1.5 - 1.5,
          ).scale.set(size, 0.07, size * 1.33)
        }
      }
      const seed = k * 5 + side
      const p = pose(s, (9.15 + Math.sin(seed) * 0.93) * side)
      const variant = k % 3
      if (lots.space(p, 1.6) > 1.59) {
        if ((k + side) % 5 === 0)
          instance(
            s,
            'boulder',
            (g) => outcrop(g, 0),
            p,
            seed,
            0.75 + Math.cos(seed) * 0.23,
          )
        else
          instance(
            s,
            'brush' + variant,
            (g) => groundCover(g, variant),
            p,
            seed,
            1.1 + Math.cos(seed) * 0.41,
          )
      }
    }
  }
  for (let row = 0; row < 6; row++) {
    const spacing = row === 0 ? 5.7 : 7.2 + row * 0.57
    for (let i = 0, s = 2 + row; s < r.length; s += spacing, i++) {
      for (const side of sides) {
        const seed = 71 * i + 13 * row + side * 5
        const meadow = Math.sin(s * 0.041 + side * 1.4) > 0.57
        if (meadow && row < 2 && i % 4) continue
        const offset =
          13 + row * 8.25 + Math.cos(seed * 16.42) * (row === 0 ? 1.8 : 3.28)
        const p = pose(s + 1.41 * Math.sin(seed * 36.71), side * offset)
        if (lots.space(p, 2.35) < 2.35) continue
        lots.reserve(p, 2.35)
        const variant = (Math.abs(seed) % 7) % 3
        const h = 1.12 + 0.56 * Math.sin(7.23 * seed) + row * 0.14
        if (row < 2)
          instance(s, 'fir' + variant, (g) => fir(g, variant), p, seed, h)
        else instance(s, 'farPines', distantFir, p, seed, h)
      }
    }
  }
  return () => true
}

// Reconstruct a short wake from the track tangent and tick. Replays, each
// split-screen pane and phone cameras then agree without a particle history.
export function dustTrails(parent: T.Group) {
  const puff = new T.InstancedMesh(
    rock,
    new T.MeshBasicMaterial({
      color: '#ffdea2',
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
    }),
    4 * 2 * 6,
  )
  puff.frustumCulled = false
  puff.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(puff)
  const m = new T.Matrix4()
  return (race: Race) => {
    puff.count = 0
    for (const k of race.karts) {
      if (k.v < 4 || k.finish !== null || k.retired) continue
      for (const side of sides) {
        for (let i = 0; i < 6; i++) {
          const life = ((race.tick + side * 3 + i * 4 + 24) % 24) / 24
          const offset = k.x + side * (0.61 + 0.64 * life) - life * k.turn
          const p = pose(k.s - 1 - life * k.v * 0.21, offset)
          const r = 0.11 + 0.19 * Math.sin(life * Math.PI)
          m.makeScale(r, r * 0.71, r * 1.2)
          m.setPosition(p.x, 0.13 + life * (0.44 + 0.1 * Math.sin(i * 26)), p.z)
          puff.setMatrixAt(puff.count++, m)
        }
      }
    }
    puff.instanceMatrix.needsUpdate = true
  }
}
