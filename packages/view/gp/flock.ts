import * as T from 'three'
import { leaning, leanPlace, leanTurn } from './lean'
import { type Bag, geometryOf } from './mesh'
import { ROUND_FOG } from './world'

const frustum = new T.Frustum()
const view = new T.Matrix4()
const ball = new T.Sphere()
const m4 = new T.Matrix4()
const q4 = new T.Quaternion()
const e3 = new T.Euler()
const s3 = new T.Vector3()

const plain = () => {
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
  })
  roundFog(mat)
  return mat
}
/** Fog that depends on how far something is, not on how deep in the picture. */
function roundFog(mat: T.Material) {
  const own = mat.onBeforeCompile
  mat.onBeforeCompile = (s, gl) => {
    own.call(mat, s, gl)
    s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', ROUND_FOG)
  }
}

/** Many copies of one small model. Each camera draws only those it can see. */
export class Flock {
  /** The model for near the lens, then a plainer one for further away. */
  readonly meshes: T.InstancedMesh[]
  private all: Float32Array
  private n = 0
  /** Where the plainer model takes over, in metres. */
  swap = 15
  /**
   * For hoops: their radius at scale 1. A lens that comes this many metres from
   * the rim sees no hoop, or it would look at nothing else.
   */
  rim: readonly [radius: number, clear: number] | null = null

  constructor(
    shape: Bag | T.BufferGeometry | readonly T.BufferGeometry[],
    readonly max: number,
    readonly radius: number,
    mat?: T.Material,
  ) {
    // Coats know all about fog.
    const { defines = {} } = (mat ?? {}) as { defines?: object }
    if (mat && !('COAT' in defines)) roundFog(mat)
    const skin = mat ?? plain()
    const list = Array.isArray(shape)
      ? (shape as readonly T.BufferGeometry[])
      : [shape instanceof T.BufferGeometry ? shape : geometryOf([shape as Bag])]
    this.meshes = list.map((geo) => {
      const mesh = new T.InstancedMesh(geo, skin, max)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled = false
      mesh.matrixAutoUpdate = false
      mesh.visible = false
      return mesh
    })
    this.all = new Float32Array(max * 16)
  }

  get mesh() {
    return this.meshes[0]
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

  /** Is the rim of hoop `o`, whose middle is `d` metres off, in the way? */
  private brushes(o: number, d: number, eye: T.Vector3) {
    const [r, clear] = this.rim!
    const { all } = this
    const [x, y, z] = [all[o + 8], all[o + 9], all[o + 10]]
    const size = Math.hypot(x, y, z)
    if (d > size * r + clear) return false
    // Along its axis and away from that.
    const a =
      ((eye.x - all[o + 12]) * x +
        (eye.y - all[o + 13]) * y +
        (eye.z - all[o + 14]) * z) /
      size
    const out = Math.sqrt(Math.max(0, d * d - a * a))
    return Math.hypot(a, out - size * r) < clear
  }

  /**
   * `clear` is how near the lens anything may come. One of many panes is
   * `small`, and shows the plainer model sooner.
   */
  view(cam: T.PerspectiveCamera, far: number, clear: number, small = false) {
    frustum.setFromProjectionMatrix(
      view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    const near = this.swap * (small ? 0.4 : 1)
    const counts = this.meshes.map(() => 0)
    ball.radius = this.radius
    for (let i = 0; i < this.n; i++) {
      const o = i * 16
      ball.center.set(this.all[o + 12], this.all[o + 13], this.all[o + 14])
      const d = ball.center.distanceTo(cam.position)
      if (d > far || d < clear || !frustum.intersectsSphere(ball)) continue
      if (this.rim && this.brushes(o, d, cam.position)) continue
      const k = this.meshes.length > 1 && d > near ? 1 : 0
      const out = this.meshes[k].instanceMatrix.array
      const at = counts[k]++ * 16
      for (let j = 0; j < 16; j++) out[at + j] = this.all[o + j]
    }
    this.meshes.forEach((mesh, k) => {
      const n = (mesh.count = counts[k])
      mesh.visible = n > 0
      if (!n) return
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0, n * 16)
      mesh.instanceMatrix.needsUpdate = true
    })
  }
}
