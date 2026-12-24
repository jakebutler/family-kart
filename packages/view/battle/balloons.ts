import * as T from 'three'
import { MOST_BALLOONS } from '../../battle'
import { look } from '../gp/light'
import { polished } from '../gp/polish'
import { ROUND_FOG } from '../gp/world'

export type Tow = {
  /** The kart, how it moves, and how many balloons it has. */
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  yaw: number
  t: number
  dt: number
  count: number
}

/**
 * Where each one floats: right, up and back of the tie behind the seat. The way
 * ahead stays free for the lens that follows.
 */
const PLACES = [
  [-0.8, 1.05, 0.3],
  [0.8, 1.1, 0.35],
  [0, 2.1, 0.75],
  [-0.62, 1.8, 0.75],
  [0.62, 1.85, 0.8],
]

const up = new T.Vector3(0, 1, 0)

/**
 * A bunch of balloons on strings behind the seat. They lag behind, sway, and
 * shrink away in an instant when they pop.
 */
export class Balloons {
  private skins: T.InstancedMesh
  private lines: T.InstancedMesh
  private all = PLACES.map(() => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    size: 0,
  }))
  private fresh = true
  private m = new T.Matrix4()
  private q = new T.Quaternion()
  private s = new T.Vector3()
  private d = new T.Vector3()
  private tie = new T.Vector3()

  constructor(color: string, phone: boolean) {
    const r = 0.34
    const points: T.Vector2[] = []
    const n = phone ? 8 : 18
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI
      const wide = Math.sin(a) * r * (1 - 0.16 * Math.cos(a / 2 + 0.9))
      points.push(
        new T.Vector2(Math.max(0.0001, wide), -Math.cos(a) * r * 1.16),
      )
    }
    points.unshift(
      new T.Vector2(0.06, -r * 1.32),
      new T.Vector2(0.02, -r * 1.16),
    )
    const body = new T.LatheGeometry(points, phone ? 12 : 26)
    const skin = new T.MeshPhongMaterial({
      color,
      emissive: new T.Color(color).multiplyScalar(look.fine ? 0.05 : 0.22),
      specular: '#8a8a8a',
      shininess: 70,
    })
    const string = new T.MeshBasicMaterial({ color: '#f4efe2' })
    for (const mat of [skin, string])
      mat.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace(
          '#include <fog_vertex>',
          ROUND_FOG,
        )
      }
    // Latex: glossy, and the sun shines through it.
    polished(skin, { rough: 0.3, coat: 1, through: 0.8 })
    this.skins = new T.InstancedMesh(body, skin, MOST_BALLOONS)
    const line = new T.CylinderGeometry(0.011, 0.011, 1, 4, 1, true)
    line.translate(0, 0.5, 0)
    this.lines = new T.InstancedMesh(line, string, MOST_BALLOONS)
    for (const mesh of [this.skins, this.lines]) {
      mesh.frustumCulled = false
      mesh.matrixAutoUpdate = false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    }
  }

  addTo(scene: T.Object3D) {
    scene.add(this.skins, this.lines)
  }

  update(o: Tow) {
    const { t, dt } = o
    const [sin, cos] = [Math.sin(o.yaw), Math.cos(o.yaw)]
    const at = (out: T.Vector3, rx: number, y: number, back: number) =>
      out.set(o.x + cos * rx - sin * back, o.y + y, o.z + sin * rx + cos * back)
    at(this.tie, 0, 0.75, 0.62)
    const far = this.all[0].p.distanceTo(this.tie) > 9
    let n = 0
    this.all.forEach((one, i) => {
      const [rx, y, back] = PLACES[i]
      const want = i < o.count ? 1 : 0
      one.size += (want - one.size) * (1 - Math.exp(-dt * (want ? 7 : 30)))
      at(this.d, rx, 0.75 + y, 0.62 + back)
      this.d.x += Math.sin(t * 1.7 + i * 2.1) * 0.06 - o.vx * 0.055
      this.d.z += Math.cos(t * 1.5 + i * 1.7) * 0.06 - o.vz * 0.055
      this.d.y += Math.sin(t * 2.3 + i) * 0.05 - Math.hypot(o.vx, o.vz) * 0.012
      if (this.fresh || far) {
        one.p.copy(this.d)
        one.v.set(0, 0, 0)
      }
      // A spring that is a little too loose, moving along with the kart.
      const steps = 2
      for (let k = 0; k < steps; k++) {
        const h = dt / steps
        one.v.x += ((this.d.x - one.p.x) * 90 - (one.v.x - o.vx) * 9) * h
        one.v.y += ((this.d.y - one.p.y) * 90 - (one.v.y - o.vy) * 9) * h
        one.v.z += ((this.d.z - one.p.z) * 90 - (one.v.z - o.vz) * 9) * h
        one.p.addScaledVector(one.v, h)
      }
      if (one.size < 0.03) return
      const size = one.size * (1.35 - 0.35 * one.size)
      this.d.copy(one.p).sub(this.tie)
      const long = this.d.length()
      this.q.setFromUnitVectors(up, this.d.divideScalar(long || 1))
      this.m.compose(one.p, this.q, this.s.setScalar(size))
      this.skins.setMatrixAt(n, this.m)
      this.m.compose(
        this.tie,
        this.q,
        this.s.set(1, Math.max(0.01, long - 0.4 * size), 1),
      )
      this.lines.setMatrixAt(n, this.m)
      n++
    })
    this.fresh = false
    for (const mesh of [this.skins, this.lines]) {
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = true
    }
  }

  show(on: boolean) {
    this.skins.visible = this.lines.visible = on && this.skins.count > 0
  }

  dispose() {
    for (const mesh of [this.skins, this.lines]) {
      mesh.removeFromParent()
      mesh.geometry.dispose()
      ;(mesh.material as T.Material).dispose()
      mesh.dispose()
    }
  }
}
