import * as T from 'three'
import { CLONE_PARS } from './clones'
import { lit } from './light'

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
  t.depthTexture = new T.DepthTexture(size, size, T.UnsignedIntType)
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

/**
 * Sun shadows. One large map holds all static scenery and is drawn again only
 * when the sun has moved. A small one follows the driver of each pane and holds
 * the karts and hazards there. A third map, drawn once, looks straight down and
 * tells how open the sky is above each spot and how deep the water.
 */
export class SunShadow {
  private far: T.WebGLRenderTarget
  private near: T.WebGLRenderTarget
  private open: T.WebGLRenderTarget | null = null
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
    uniforms: { uTime: { value: 0 } },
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
  ) {
    this.far = depthTarget(size)
    this.near = depthTarget(nearSize)
    this.solid = new T.Mesh(geo, this.paint)
    this.solid.frustumCulled = false
    this.scene.add(this.solid)
    this.scene.matrixWorldAutoUpdate = false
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
    lit.uSunMap.value = this.far.depthTexture
    lit.uNearMap.value = this.near.depthTexture
  }

  /** Something else that stands still and casts a shadow. */
  also(geo: T.BufferGeometry, cloned = false) {
    const mesh = new T.Mesh(geo, cloned ? this.clones : this.paint)
    mesh.frustumCulled = false
    this.scene.add(mesh)
  }

  /** Points a camera from the sun and says how the scene lies in its view. */
  private face(cam: T.OrthographicCamera, dir: T.Vector3) {
    const top = Math.abs(dir.y) > 0.98 ? north : up
    this.turn.setFromRotationMatrix(new T.Matrix4().lookAt(dir, zero, top))
    cam.quaternion.copy(this.turn)
  }

  private place(
    cam: T.OrthographicCamera,
    uniform: { value: T.Matrix4 },
    b: T.Box3,
  ) {
    cam.position.set(0, 0, 0)
    cam.left = b.min.x
    cam.right = b.max.x
    cam.bottom = b.min.y
    cam.top = b.max.y
    cam.near = -b.max.z
    cam.far = -b.min.z
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld(true)
    uniform.value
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
    const wait = gl.compileAsync(this.scene, this.cam)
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
    this.place(this.cam, lit.uSunMat, fit)
    this.draw(gl, this.far, this.scene, this.cam)
    return true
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
      lit.uNearMat,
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
    lit.uNearMap.value = null
    this.draw(gl, this.near, scene, this.nearCam)
    lit.uNearMap.value = this.near.depthTexture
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
      vertexShader: `varying float vY;
        void main() {
          vY = position.y;
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader:
        'varying float vY; void main() { gl_FragColor = vec4(vY, 0.0, 0.0, 1.0); }',
      side: T.DoubleSide,
    })
    const old = gl.getRenderTarget()
    const hue = gl.getClearColor(new T.Color())
    const alpha = gl.getClearAlpha()
    gl.setClearColor(0x000000, 1)
    // Only the course itself shades corners and holds water.
    for (const m of this.scene.children) m.visible = m === this.solid
    this.solid.material = heights
    const maps = [tall, 0.25].map((y) => {
      cam.near = -y
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld(true)
      const t = target()
      gl.setRenderTarget(t)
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
        uniform float uSpan;
        void main() {
          vec3 sum = vec3(0.0);
          for (int i = 0; i < 24; i++) {
            float a = float(i) * 2.39996;
            float r = sqrt((float(i) + 0.5) / 24.0);
            // The camera looks down with x running to the left.
            vec2 d = vec2(cos(a), sin(a)) * r / uSpan;
            vec2 at = vec2(1.0 - vAt.x, vAt.y);
            sum.r += texture2D(uTop, at + d * 1.7).r;
            sum.g += texture2D(uTop, at + d * 7.0).r;
            sum.b += texture2D(uBed, at + d * 0.7).r;
          }
          gl_FragColor = vec4(sum / 24.0, 1.0);
        }`,
      uniforms: {
        uTop: { value: maps[0].texture },
        uBed: { value: maps[1].texture },
        uSpan: { value: span },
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
    for (const t of [this.far, this.near, this.open]) {
      t?.depthTexture?.dispose()
      t?.dispose()
    }
    this.paint.dispose()
    this.clones.dispose()
    this.skin.dispose()
    lit.uSunMap.value = lit.uNearMap.value = lit.uOpen.value = null
    lit.uNear.value = lit.uOpenOn.value = 0
  }
}
