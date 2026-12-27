import { compiled } from './compile'
import * as T from 'three'
import { CLONE_PARS } from './clones'
import { NO_SHADOW, lit } from './light'

/** Things on this layer cast moving shadows. */
export const CASTS = 1

/** Metres that one pane's moving shadows cover, and how deep. */
const NEAR_SPAN = 46
const NEAR_DEPTH = 70
/** They are centred on a place this far ahead of the lens. */
export const AHEAD = 17
/** Metres from the lens beyond which nothing can reach the moving shadows. */
export const CAST_REACH =
  AHEAD + Math.hypot(NEAR_SPAN / 2, NEAR_SPAN / 2, NEAR_DEPTH / 2)
/**
 * Each pane also has a fine map of what stands still round its lens: this many
 * metres wide, centred on a place ahead, and drawn anew once that has moved.
 */
const MID_SPAN = 84
const MID_AHEAD = 25
const MID_STEP = 7
/** The same for one of many panes, where its edge is a few pixels wide. */
const MID_STRIDE = 12
/** Sine of the lowest angle that shadows fall at: 25 degrees. */
const LEAST = 0.42

const toUnit = new T.Matrix4().set(
  ...([0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1] as const),
)
const zero = new T.Vector3()
const up = new T.Vector3(0, 1, 0)
const north = new T.Vector3(0, 0, 1)

function depthTarget(size: number) {
  const t = new T.WebGLRenderTarget(size, size, {
    // Three insists on a colour. This is the smallest there is.
    format: T.RedFormat,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  // Two bytes are steps of a centimetre across a whole course: finer than the
  // bias, and half the memory of three.
  t.depthTexture = new T.DepthTexture(size, size, T.UnsignedShortType)
  t.depthTexture.compareFunction = T.LessEqualCompare
  t.depthTexture.minFilter = t.depthTexture.magFilter = T.LinearFilter
  return t
}

const FLAT = `void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`

/** The same for clones, which stand still in the map. */
const CLONED = `uniform float uTime;
attribute vec4 fx;
attribute vec2 lane;
${CLONE_PARS}
void main() { gl_Position = projectionMatrix * viewMatrix * vec4(cloneAt(position), 1.0); }`

const makeOf = (o: T.Object3D) =>
  o instanceof T.SkinnedMesh ? 2 : o instanceof T.InstancedMesh ? 1 : 0
const byMake = (a: { object: T.Object3D }, b: { object: T.Object3D }) =>
  makeOf(a.object) - makeOf(b.object)

type Mid = {
  to: T.WebGLRenderTarget
  mat: T.Matrix4
  at: T.Vector3
  /** Which sun it was drawn for. */
  sun: number
}

/** Scenery that a camera of the sun may leave out in part. */
export type Caster = {
  mesh: T.Mesh
  /** Chooses what this camera sees, and all of it when there is none. */
  cull?: (cam: T.Camera | null) => void
}

/**
 * Sun shadows. One large map holds all static scenery and is drawn again only
 * when the sun has moved. Each pane has a finer one of what stands still round
 * its lens. A small one follows the driver of each pane and holds the karts and
 * hazards there. A last map, drawn once, looks straight down and
 * tells how open the sky is above each spot and how deep the water.
 */
export class SunShadow {
  private far: T.WebGLRenderTarget
  private near: T.WebGLRenderTarget
  private open: T.WebGLRenderTarget | null = null
  private ground: T.WebGLRenderTarget | null = null
  private cam = new T.OrthographicCamera()
  private nearCam = new T.OrthographicCamera()
  private scene = new T.Scene()
  private solid: T.Mesh
  private paint = new T.ShaderMaterial({
    vertexShader: FLAT,
    fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }',
    colorWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1.6,
    polygonOffsetUnits: 3,
  })
  private clones = Object.assign(this.paint.clone(), {
    vertexShader: CLONED,
    uniforms: { uTime: { value: 0 }, uCalm: lit.uCalm },
  })
  private skin = new T.MeshBasicMaterial({
    colorWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1.2,
    polygonOffsetUnits: 2,
    fog: false,
  })
  private box = new T.Box3()
  private drawn = new T.Vector3()
  /** How deep the course lies as the sun sees it. */
  private depth: [number, number] = [-500, 500]
  private mids: Mid[] = []
  private midCam = new T.OrthographicCamera()
  private casters: Caster[] = []
  private turn = new T.Quaternion()
  private v = new T.Vector3()
  private slant = new T.Vector3()
  /** How many times the large map was drawn. */
  drawnCount = 0

  /**
   * `geo` is the scenery at full detail, with its draw range set. Shadows fall
   * inside `floor`, a box in x and z.
   */
  constructor(
    geo: T.BufferGeometry,
    private floor: T.Box2,
    size: number,
    nearSize: number,
    readonly midSize = 0,
    cull?: (cam: T.Camera | null, mesh: T.Mesh) => void,
  ) {
    this.far = depthTarget(size)
    this.near = depthTarget(nearSize)
    this.solid = new T.Mesh(geo, this.paint)
    this.solid.frustumCulled = false
    this.scene.add(this.solid)
    this.scene.matrixWorldAutoUpdate = false
    const { solid } = this
    this.casters.push({ mesh: solid, cull: cull && ((c) => cull(c, solid)) })
    const p = geo.getAttribute('position').array
    const list = geo.index!.array
    const end = Math.min(list.length, geo.drawRange.count)
    const { min, max } = this.box
    for (let i = 0; i < end; i++) {
      const at = list[i] * 3
      min.x = Math.min(min.x, p[at])
      min.y = Math.min(min.y, p[at + 1])
      min.z = Math.min(min.z, p[at + 2])
      max.x = Math.max(max.x, p[at])
      max.y = Math.max(max.y, p[at + 1])
      max.z = Math.max(max.z, p[at + 2])
    }
    this.nearCam.layers.set(CASTS)
  }

  /** Something else that stands still and casts a shadow. */
  also(
    geo: T.BufferGeometry,
    cull?: (cam: T.Camera | null, mesh: T.Mesh) => void,
    /** Made of clones: see clones.ts. */
    cloned = false,
  ) {
    const mesh = new T.Mesh(geo, cloned ? this.clones : this.paint)
    mesh.frustumCulled = false
    this.scene.add(mesh)
    this.casters.push({ mesh, cull: cull && ((c) => cull(c, mesh)) })
  }

  /** Points a camera from the sun and says how the scene lies in its view. */
  private face(cam: T.OrthographicCamera, dir: T.Vector3) {
    const top = Math.abs(dir.y) > 0.98 ? north : up
    this.turn.setFromRotationMatrix(new T.Matrix4().lookAt(dir, zero, top))
    cam.quaternion.copy(this.turn)
  }

  private place(cam: T.OrthographicCamera, out: T.Matrix4, b: T.Box3) {
    cam.position.set(0, 0, 0)
    cam.left = b.min.x
    cam.right = b.max.x
    cam.bottom = b.min.y
    cam.top = b.max.y
    cam.near = -b.max.z
    cam.far = -b.min.z
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld(true)
    out
      .copy(toUnit)
      .multiply(cam.projectionMatrix)
      .multiply(cam.matrixWorldInverse)
  }

  /**
   * Where shadows come from. A sun near the horizon casts them as if it stood a
   * little higher, or the hills would put the whole course in the shade.
   */
  private lean(dir: T.Vector3) {
    if (dir.y >= LEAST) return dir
    const wide = Math.hypot(dir.x, dir.z)
    const k = Math.sqrt(1 - LEAST * LEAST) / wide
    return this.slant.set(dir.x * k, LEAST, dir.z * k)
  }

  /** Has the driver build the shader of the large map, and waits for it. */
  async ready(gl: T.WebGLRenderer) {
    gl.setRenderTarget(this.far)
    const wait = compiled(gl, this.scene, this.cam)
    gl.setRenderTarget(null)
    await wait
  }

  /** Draws the large map again if the sun has moved. True if it was drawn. */
  refresh(gl: T.WebGLRenderer, sun: T.Vector3) {
    const dir = this.lean(sun)
    if (!this.open) this.lookDown(gl)
    if (this.drawnCount && this.drawn.dot(dir) > Math.cos(0.005)) return false
    this.drawn.copy(dir)
    this.drawnCount++
    this.face(this.cam, dir)
    const { min, max } = this.floor
    const back = this.turn.clone().invert()
    const fit = new T.Box3()
    for (const y of [this.box.min.y, this.box.max.y])
      for (const x of [min.x, max.x])
        for (const z of [min.y, max.y])
          fit.expandByPoint(this.v.set(x, y, z).applyQuaternion(back))
    // Hills outside may still stand between the sun and the course.
    for (const y of [this.box.min.y, this.box.max.y])
      for (const x of [this.box.min.x, this.box.max.x])
        for (const z of [this.box.min.z, this.box.max.z]) {
          const d = this.v.set(x, y, z).applyQuaternion(back).z
          fit.max.z = Math.max(fit.max.z, d)
          fit.min.z = Math.min(fit.min.z, d)
        }
    this.depth = [fit.min.z, fit.max.z]
    this.place(this.cam, lit.uSunMat.value, fit)
    for (const c of this.casters) c.cull?.(null)
    this.draw(gl, this.far, this.scene, this.cam)
    // Only now is there a map that a shader can read.
    lit.uSunMap.value = this.far.depthTexture!
    return true
  }

  /**
   * The fine map of still things for the pane that comes next. `look` is the
   * way the lens points.
   */
  close(
    gl: T.WebGLRenderer,
    pane: number,
    eye: T.Vector3,
    look: T.Vector3,
    small = false,
  ) {
    const to = this.v.set(look.x, look.y * 0.4, look.z).normalize()
    const place = to.multiplyScalar(MID_AHEAD).add(eye)
    this.over(gl, pane, place, small ? MID_STRIDE : MID_STEP)
  }

  /** The same round a place, for whoever looks at it: each has its own map. */
  over(gl: T.WebGLRenderer, pane: number, place: T.Vector3, step = MID_STEP) {
    if (!this.midSize || !this.drawnCount) return
    const to = this.v.copy(place)
    const mid = (this.mids[pane] ??= {
      to: depthTarget(this.midSize),
      mat: new T.Matrix4(),
      at: new T.Vector3(Infinity, 0, 0),
      sun: -1,
    })
    if (mid.sun !== this.drawnCount || mid.at.distanceTo(to) > step) {
      mid.sun = this.drawnCount
      mid.at.copy(to)
      this.face(this.midCam, this.drawn)
      const c = to.applyQuaternion(this.turn.clone().invert())
      const texel = MID_SPAN / this.midSize
      c.x = Math.round(c.x / texel) * texel
      c.y = Math.round(c.y / texel) * texel
      const h = MID_SPAN / 2
      this.place(
        this.midCam,
        mid.mat,
        new T.Box3(
          new T.Vector3(c.x - h, c.y - h, this.depth[0]),
          new T.Vector3(c.x + h, c.y + h, this.depth[1]),
        ),
      )
      for (const c of this.casters) c.cull?.(this.midCam)
      this.draw(gl, mid.to, this.scene, this.midCam)
    }
    lit.uMidMap.value = mid.to.depthTexture!
    lit.uMidMat.value.copy(mid.mat)
    lit.uMid.value = 1
  }

  /** Draws what moves near `at` for the pane that comes next. */
  follow(gl: T.WebGLRenderer, scene: T.Scene, sun: T.Vector3, at: T.Vector3) {
    this.face(this.nearCam, this.lean(sun))
    const c = this.v.copy(at).applyQuaternion(this.turn.clone().invert())
    // Whole texels, so that edges do not crawl.
    const step = NEAR_SPAN / this.near.width
    c.x = Math.round(c.x / step) * step
    c.y = Math.round(c.y / step) * step
    const h = NEAR_SPAN / 2
    const d = NEAR_DEPTH / 2
    this.place(
      this.nearCam,
      lit.uNearMat.value,
      new T.Box3(
        new T.Vector3(c.x - h, c.y - h, c.z - d),
        new T.Vector3(c.x + h, c.y + h, c.z + d),
      ),
    )
    const old = scene.overrideMaterial
    const back = scene.background
    scene.overrideMaterial = this.skin
    scene.background = null
    // The map must not be read while it is drawn.
    lit.uNearMap.value = NO_SHADOW
    // One material for all of them has a shader for each make of thing.
    gl.setOpaqueSort(byMake)
    this.draw(gl, this.near, scene, this.nearCam)
    gl.setOpaqueSort(null as never)
    lit.uNearMap.value = this.near.depthTexture!
    scene.overrideMaterial = old
    scene.background = back
    lit.uNear.value = 1
  }

  private draw(
    gl: T.WebGLRenderer,
    to: T.WebGLRenderTarget,
    scene: T.Scene,
    cam: T.Camera,
  ) {
    const old = gl.getRenderTarget()
    gl.setRenderTarget(to)
    gl.clear()
    gl.render(scene, cam)
    gl.setRenderTarget(old)
  }

  /** Heights from above, then averaged over circles. Drawn once. */
  private lookDown(gl: T.WebGLRenderer) {
    const { min, max } = this.floor
    const span = Math.max(max.x - min.x, max.y - min.y)
    const cx = (min.x + max.x) / 2
    const cz = (min.y + max.y) / 2
    const cam = new T.OrthographicCamera(
      -span / 2,
      span / 2,
      span / 2,
      -span / 2,
    )
    cam.position.set(cx, 0, cz)
    // Straight down, with z growing up the picture.
    cam.up.set(0, 0, 1)
    cam.lookAt(cx, -1, cz)
    const tall = this.box.max.y + 1
    cam.far = -(this.box.min.y - 1)
    const target = () =>
      new T.WebGLRenderTarget(2048, 2048, {
        type: T.HalfFloatType,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
      })
    const heights = new T.ShaderMaterial({
      vertexShader: `attribute vec3 color;
        varying vec4 vHue;
        void main() {
          vHue = vec4(color, position.y);
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: 'varying vec4 vHue; void main() { gl_FragColor = vHue; }',
      side: T.DoubleSide,
    })
    const old = gl.getRenderTarget()
    const hue = gl.getClearColor(new T.Color())
    const alpha = gl.getClearAlpha()
    gl.setClearColor(0x000000, 1)
    for (const c of this.casters) c.cull?.(null)
    // Only the course itself shades corners and holds water.
    for (const m of this.scene.children) m.visible = m === this.solid
    this.solid.material = heights
    const maps = [tall, 0.25].map((y) => {
      cam.near = -y
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld(true)
      const t = target()
      // Where nobody built a bed, the water is deep.
      gl.setClearColor(0x000000, y < 1 ? -24 : 1)
      gl.setRenderTarget(t)
      // Where nobody drew a bed, the sea is deep.
      gl.setClearAlpha(y === tall ? 1 : -20)
      gl.clear()
      gl.render(this.scene, cam)
      return t
    })
    this.solid.material = this.paint
    for (const m of this.scene.children) m.visible = true
    const open = (this.open = new T.WebGLRenderTarget(1024, 1024, {
      type: T.HalfFloatType,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      depthBuffer: false,
    }))
    const blur = new T.ShaderMaterial({
      vertexShader:
        'varying vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 vAt;
        uniform sampler2D uTop, uBed;
        uniform float uSpan, uHues;
        void main() {
          if (uHues > 0.5) {
            // Colours near and wide, and the height that they lie at.
            vec4 hue = vec4(0.0);
            for (int i = 0; i < 24; i++) {
              float a = float(i) * 2.39996;
              vec2 d = vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 24.0) / uSpan;
              hue += texture2D(uTop, vec2(1.0 - vAt.x, vAt.y) + d * 2.4);
            }
            gl_FragColor = hue / 24.0;
            return;
          }
          vec3 sum = vec3(0.0);
          for (int i = 0; i < 24; i++) {
            float a = float(i) * 2.39996;
            float r = sqrt((float(i) + 0.5) / 24.0);
            // The camera looks down with x running to the left.
            vec2 d = vec2(cos(a), sin(a)) * r / uSpan;
            vec2 at = vec2(1.0 - vAt.x, vAt.y);
            sum.r += texture2D(uTop, at + d * 1.7).a;
            sum.g += texture2D(uTop, at + d * 7.0).a;
            sum.b += texture2D(uBed, at + d * 0.7).a;
          }
          gl_FragColor = vec4(sum / 24.0, 1.0);
        }`,
      uniforms: {
        uTop: { value: maps[0].texture },
        uBed: { value: maps[1].texture },
        uSpan: { value: span },
        uHues: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    })
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), blur)
    quad.frustumCulled = false
    const flat = new T.Scene()
    flat.add(quad)
    gl.setRenderTarget(open)
    gl.render(flat, cam)
    const ground = (this.ground = new T.WebGLRenderTarget(1024, 1024, {
      type: T.HalfFloatType,
      depthBuffer: false,
    }))
    blur.uniforms.uHues.value = 1
    gl.setRenderTarget(ground)
    gl.render(flat, cam)
    lit.uGround.value = ground.texture
    gl.setRenderTarget(old)
    gl.setClearColor(hue, alpha)
    for (const m of maps) m.dispose()
    quad.geometry.dispose()
    blur.dispose()
    heights.dispose()
    lit.uOpen.value = open.texture
    lit.uOpenBox.value.set(cx - span / 2, cz - span / 2, 1 / span, 1 / span)
    lit.uOpenOn.value = 1
  }

  dispose() {
    const mids = this.mids.flatMap((m) => m.to)
    for (const t of [this.far, this.near, this.open, this.ground, ...mids]) {
      t?.depthTexture?.dispose()
      t?.dispose()
    }
    this.paint.dispose()
    this.clones.dispose()
    this.skin.dispose()
    lit.uSunMap.value = lit.uNearMap.value = lit.uMidMap.value = NO_SHADOW
    lit.uGround.value = lit.uOpen.value = null
    lit.uNear.value = lit.uMid.value = lit.uOpenOn.value = 0
  }
}
