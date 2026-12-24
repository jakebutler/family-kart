import * as T from 'three'
import { leaning, leanPlace, leanTurn } from './lean'
import { type Bag, geometryOf } from './mesh'
import { look } from './light'
import { richPaint } from './rig'
import { CASTS } from './shadow'
import { ROUND_FOG } from './world'

const frustum = new T.Frustum()
const view = new T.Matrix4()
const ball = new T.Sphere()
const m4 = new T.Matrix4()
const q4 = new T.Quaternion()
const e3 = new T.Euler()
const s3 = new T.Vector3()

/** Many copies of one small model. Each camera draws only those it can see. */
export class Flock {
  readonly mesh: T.InstancedMesh
  private all: Float32Array
  private n = 0

  constructor(
    shape: Bag | T.BufferGeometry,
    readonly max: number,
    readonly radius: number,
    paint?: T.Material,
  ) {
    const geo = shape instanceof T.BufferGeometry ? shape : geometryOf([shape])
    // What pens drew has the surfaces of the scenery.
    const rich = !paint && look.fine && geo.hasAttribute('fx')
    const mat =
      paint ??
      (rich
        ? richPaint()
        : new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }))
    const own = mat.onBeforeCompile
    if (!(mat instanceof T.ShaderMaterial))
      mat.onBeforeCompile = (s, gl) => {
        own.call(mat, s, gl)
        s.vertexShader = s.vertexShader.replace(
          '#include <fog_vertex>',
          ROUND_FOG,
        )
      }
    this.mesh = new T.InstancedMesh(geo, mat, max)
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
    this.mesh.visible = false
    if (!mat.transparent) this.mesh.layers.enable(CASTS)
    this.all = new Float32Array(max * 16)
  }

  begin() {
    this.n = 0
  }

  add(
    x: number,
    y: number,
    z: number,
    yaw = 0,
    pitch = 0,
    roll = 0,
    scale = 1,
  ) {
    if (this.n >= this.max || scale <= 0) return
    q4.setFromEuler(e3.set(pitch, -yaw, roll, 'YXZ'))
    if (leaning()) q4.premultiply(leanTurn())
    m4.compose(leanPlace(x, y, z), q4, s3.setScalar(scale))
    m4.toArray(this.all, this.n++ * 16)
  }

  /** The same for something that rolls, tumbles or is squashed. */
  addAs(m: T.Matrix4) {
    if (this.n < this.max) m.toArray(this.all, this.n++ * 16)
  }

  /** `clear` is how near the lens anything may come. */
  view(cam: T.PerspectiveCamera, far: number, clear: number) {
    frustum.setFromProjectionMatrix(
      view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    const out = this.mesh.instanceMatrix.array as Float32Array
    let n = 0
    ball.radius = this.radius
    for (let i = 0; i < this.n; i++) {
      const o = i * 16
      ball.center.set(this.all[o + 12], this.all[o + 13], this.all[o + 14])
      const d = ball.center.distanceTo(cam.position)
      if (d > far || d < clear || !frustum.intersectsSphere(ball)) continue
      for (let k = 0; k < 16; k++) out[n * 16 + k] = this.all[o + k]
      n++
    }
    this.mesh.count = n
    this.mesh.visible = n > 0
    if (!n) return
    this.mesh.instanceMatrix.clearUpdateRanges()
    this.mesh.instanceMatrix.addUpdateRange(0, n * 16)
    this.mesh.instanceMatrix.needsUpdate = true
  }
}
