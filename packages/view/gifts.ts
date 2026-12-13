import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { HZ, pose } from '../sim'
import { batch, box } from './geometry'

// Identical wrapping in all four lanes. Every driver gets a roll from the
// whole band, independent of which parcel they drive through or who led.
const lanes = [-3.6, -1.2, 1.2, 3.6]
const gold = '#ffc524'
const lemon = '#fff58a'

function ornament(
  g: T.Group,
  geometry: T.BufferGeometry,
  color: string,
  x: number,
  y: number,
  z: number,
) {
  const m = new T.Mesh(geometry, new T.MeshLambertMaterial({ color }))
  m.position.set(x, y, z)
  g.add(m)
  return m
}

function parcel() {
  const g = new T.Group()
  ornament(
    g,
    new RoundedBoxGeometry(1, 0.81, 1, 1, 0.064),
    '#e71534',
    0,
    -0.07,
    0,
  )
  ornament(
    g,
    new RoundedBoxGeometry(1.1, 0.25, 1.1, 1, 0.045),
    '#ff3546',
    0,
    0.32,
    0,
  )
  box(g, '#a61639', 0, 0.158, 0, 1.015, 0.085, 1.015)
  for (const [w, h, d] of [
    [1.028, 0.77, 0.19],
    [0.19, 0.77, 1.028],
    [1.122, 0.266, 0.19],
    [0.19, 0.266, 1.122],
  ]) {
    box(g, gold, 0, h > 0.5 ? -0.086 : 0.32, 0, w, h, d)
  }
  for (const side of [-1, 1]) {
    // Hollow, angled loops keep a recognizable bow silhouette from above.
    const loop = ornament(
      g,
      new T.TorusGeometry(0.212, 0.062, 5, 12),
      gold,
      side * 0.23,
      0.58,
      0,
    )
    loop.rotation.z = side * 0.42
    loop.scale.set(1.1, 0.62, 1.38)
    box(g, lemon, side * 0.258, 0.773, 0, 0.18, 0.028, 0.062).rotation.z =
      side * 0.3
    box(
      g,
      '#eb9533',
      side * 0.285,
      0.461,
      0.224,
      0.125,
      0.044,
      0.43,
    ).rotation.y = side * 0.77
    box(g, '#fff1aa', side * 0.29, 0.406, 0.552, 0.254, 0.027, 0.02)
  }
  ornament(g, new T.DodecahedronGeometry(0.142), lemon, 0, 0.56, 0.015)
  // A green wax seal and four-point star on the front of the wrapping.
  ornament(
    g,
    new T.CylinderGeometry(0.187, 0.187, 0.047, 10),
    '#00846c',
    0,
    -0.072,
    0.526,
  ).rotation.x = Math.PI / 2
  for (const angle of [0, Math.PI / 4])
    box(g, lemon, 0, -0.072, 0.555, 0.16, 0.16, 0.021).rotation.z = angle

  batch(g)
  return g.children[0] as T.Mesh
}

function band() {
  const g = new T.Group()
  const shadow = new T.CircleGeometry(0.68, 18).rotateX(-Math.PI / 2)
  const rim = new T.RingGeometry(0.605, 0.67, 20).rotateX(-Math.PI / 2)
  for (const x of lanes) {
    ornament(g, shadow, '#192e50', x, 0.042, 0)
    ornament(g, rim, gold, x, 0.049, 0)
    for (const side of [-1, 1]) {
      box(g, lemon, x + side * 0.938, 0.046, 0, 0.354, 0.018, 0.135)
    }
  }
  batch(g)
  return g.children[0] as T.Mesh
}

function glint() {
  const shape = new T.Shape()
  shape.moveTo(0, 0.2)
  shape.lineTo(0.037, 0.04)
  shape.lineTo(0.145, 0)
  shape.lineTo(0.037, -0.04)
  shape.lineTo(0, -0.2)
  shape.lineTo(-0.037, -0.04)
  shape.lineTo(-0.145, 0)
  shape.lineTo(-0.037, 0.04)
  shape.closePath()
  return new T.ShapeGeometry(shape)
}

/** Install once per track. No grant state lives here. Race ticks keep the
 * bob and twinkle in sync across split screens, pauses and replays. */
export function gifts(
  scene: T.Scene,
  rows: readonly number[],
): (tick: number) => void {
  if (!rows.length) return () => {}
  const wrapped = parcel(),
    laneMarks = band()
  const spark = glint()
  const glow = new T.MeshBasicMaterial({ color: '#fffbd4', side: T.DoubleSide })
  const bands = rows.map((s, index) => {
    const p = pose(s)
    const lod = new T.LOD()
    lod.position.set(p.x, 0, p.z)
    lod.rotation.y = -p.yaw
    // Three evaluates this for each camera. Hide under the chase camera
    // after passing the band and beyond the distance where gifts read.
    const row = new T.Group()
    lod.addLevel(new T.Group(), 0)
    lod.addLevel(row, 5.9)
    lod.addLevel(new T.Group(), 90)
    scene.add(lod)
    row.add(laneMarks.clone())
    const presents = lanes.map((x) => {
      const gift = wrapped.clone()
      gift.position.x = x
      row.add(gift)
      return gift
    })
    const stars = new T.InstancedMesh(spark, glow, lanes.length * 3)
    stars.instanceMatrix.setUsage(T.DynamicDrawUsage)
    // Bound all sparkle positions for frustum culling without recomputing
    // the sphere after each change to the instance buffer.
    stars.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 5)
    row.add(stars)
    return { presents, stars, phase: index * 1.9 }
  })

  const glimmer = new T.Object3D()
  function animate(tick: number) {
    const t = tick / HZ
    for (const { presents, stars, phase } of bands) {
      for (let i = 0; i < presents.length; i++) {
        const gift = presents[i]
        const u = t * 3.1 + phase + i * 0.81
        gift.position.y = 1.02 + 0.136 * Math.sin(u)
        gift.rotation.y = 0.46 * Math.sin(u * 0.69)
        gift.rotation.z = 0.059 * Math.cos(u)
        for (let j = 0; j < 3; j++) {
          const a = j * 2.094 + i + 0.43 * Math.sin(u)
          glimmer.position.set(
            gift.position.x + 0.82 * Math.cos(a),
            gift.position.y + 0.19 + 0.735 * Math.sin(a),
            0.41,
          )
          glimmer.scale.setScalar(0.64 + 0.46 * Math.sin(u * 1.92 + 2.1 * j))
          glimmer.rotation.z = 0.18 * Math.sin(u + j)
          glimmer.updateMatrix()
          stars.setMatrixAt(i * 3 + j, glimmer.matrix)
        }
      }
      stars.instanceMatrix.needsUpdate = true
    }
  }
  animate(0)
  return animate
}
