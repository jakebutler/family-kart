import * as T from 'three'
import type { ArenaDef, Portal } from '../../battle'
import { carry } from '../../battle/drive'
import type { Race } from '../../sim'
import type { GpCaps } from '../gp/quality'
import { clock } from '../gp/world'

const up = new T.Vector3(0, 1, 0)

const VERTEX = `
varying vec2 vAt;
varying vec3 vWorld;
uniform float uPush;
void main() {
  vAt = position.xy;
  vec4 p = modelMatrix * vec4(position.x, position.y, position.z - uPush, 1.0);
  vWorld = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}`

const FRAGMENT = `
varying vec2 vAt;
varying vec3 vWorld;
uniform sampler2D uLive, uSnap;
uniform vec2 uPane, uTan;
uniform vec3 uColor, uAhead, uRight;
uniform float uTime, uLiveOn, uSnapOn, uWide, uTall, uHit;
uniform sampler2D uNoise;
/** Metres from the edge of the arch, inward. */
float inward(vec2 p) {
  float r = uWide * 0.5;
  float spring = uTall - r;
  if (p.y > spring) return r - length(vec2(p.x, p.y - spring));
  return r - abs(p.x);
}
void main() {
  float e = inward(vAt);
  if (e < 0.0) discard;
  float n = texture2D(uNoise, vAt * 0.11 + vec2(uTime * 0.05, -uTime * 0.08)).g
    + texture2D(uNoise, vAt * 0.23 - vec2(uTime * 0.07, uTime * 0.03)).g - 1.0;
  float rim = exp(-e * 2.6);
  // Rings run in from the rim, more of them when somebody has just gone through.
  float ring = sin(e * 9.0 - uTime * 5.0 + n * 3.0);
  vec2 bend = vec2(n, ring) * (0.012 * rim + 0.02 * uHit);
  vec3 c = uColor * (0.35 + 0.3 * n);
  if (uLiveOn > 0.5) c = texture2D(uLive, gl_FragCoord.xy / uPane + bend).rgb;
  else if (uSnapOn > 0.5) {
    // Beyond the arch hangs a wide picture of the other side, 14 m away.
    vec3 ray = vWorld - cameraPosition;
    float ahead = max(0.05, dot(ray, uAhead));
    float across = dot(ray, uRight) / ahead;
    float rise = ray.y / ahead;
    vec2 q = vec2(vAt.x, vAt.y - 1.7) / 14.0 + vec2(across, rise);
    vec2 uv = q / uTan * 0.5 + 0.5;
    c = texture2D(uSnap, clamp(uv + bend, 0.004, 0.996)).rgb;
  }
  // A lens in the door must see the other side as clearly as this one.
  float off = smoothstep(1.5, 6.0, length(vWorld - cameraPosition));
  float veil = rim * (0.75 + 0.35 * ring) * mix(0.4, 1.0, off)
    + (0.05 + uHit * 0.2) * off + uHit * 0.25 * rim;
  c = mix(c, uColor * 1.25, clamp(veil, 0.0, 0.9));
  c += uColor * exp(-e * 9.0) * 1.6;
  gl_FragColor = vec4(c, 1.0);
}`

type Gate = {
  p: Portal
  mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  snap: T.WebGLRenderTarget | null
  /** Shows how recently somebody went through, 1 to 0. */
  hit: number
}

/** Half the width and height of the wide picture, 1 m from the eye. */
const WIDE = 1.35
const TALL = 0.95

/**
 * Doors that show what is behind them, wherever that is. The nearest ones are
 * drawn as if the wall were open: the other room through a lens that stands
 * there as ours stands here. The rest show a wide picture that is taken anew
 * every now and then.
 */
export class Portals {
  readonly root = new T.Group()
  readonly gates: Gate[]
  private live: T.WebGLRenderTarget[] = []
  private lens = new T.PerspectiveCamera()
  private frame = new T.PerspectiveCamera()
  private snapLens = new T.PerspectiveCamera(
    (Math.atan(TALL) * 360) / Math.PI,
    WIDE / TALL,
    0.15,
    400,
  )
  private turn = 0
  private frustum = new T.Frustum()
  private m = new T.Matrix4()
  private blank = new T.DataTexture(new Uint8Array(4), 1, 1)

  constructor(
    def: ArenaDef,
    private caps: GpCaps,
  ) {
    this.root.matrixAutoUpdate = false
    this.blank.needsUpdate = true
    this.gates = def.portals.map((p) => {
      const { w, h } = p
      const geo = new T.PlaneGeometry(w, h)
      geo.translate(0, h / 2, 0)
      const ahead = new T.Vector3(-Math.sin(p.yaw), 0, Math.cos(p.yaw))
      const mat = new T.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: {
          uLive: { value: this.blank },
          uSnap: { value: this.blank },
          uPane: { value: new T.Vector2(1, 1) },
          uTan: { value: new T.Vector2(WIDE, TALL) },
          uColor: {
            value: new T.Color(p.color).convertLinearToSRGB(),
          },
          uAhead: { value: ahead },
          uRight: { value: new T.Vector3(-ahead.z, 0, ahead.x) },
          uTime: clock.uTime,
          uNoise: clock.uNoise,
          uLiveOn: { value: 0 },
          uSnapOn: { value: 0 },
          uWide: { value: w },
          uTall: { value: h },
          uHit: { value: 0 },
          uPush: { value: 0 },
        },
      })
      const mesh = new T.Mesh(geo, mat)
      mesh.position.set(p.x, p.y, p.z)
      // The plane's front is +z, and the door looks along its yaw.
      mesh.rotation.y = -p.yaw + Math.PI
      mesh.updateMatrixWorld(true)
      mesh.matrixAutoUpdate = false
      this.root.add(mesh)
      const snap = caps.film
        ? target(448, Math.round((448 * TALL) / WIDE), 0)
        : null
      return { p, mesh, snap, hit: 0 }
    })
  }

  /** `since` is the last tick whose events were seen. */
  update(race: Race, since: number, dt: number) {
    for (const e of race.gp!.recent ?? race.gp!.events)
      if (e.kind === 'portal' && e.tick > since) {
        this.gates[e.a].hit = 1
        this.gates[e.b].hit = 1
      }
    for (const g of this.gates) {
      g.hit *= Math.exp(-dt * 2.6)
      g.mesh.material.uniforms.uHit.value = g.hit
    }
  }

  /** The portals worth a true view for this lens, best first. */
  private best(cam: T.PerspectiveCamera, room: number, most: number) {
    this.frustum.setFromProjectionMatrix(
      this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    const found: { g: Gate; size: number }[] = []
    const ball = new T.Sphere()
    for (const g of this.gates) {
      const { p } = g
      if (p.room !== room) continue
      const dx = cam.position.x - p.x
      const dz = cam.position.z - p.z
      const front = dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw)
      if (front < -0.3) continue
      ball.center.set(p.x, p.y + p.h / 2, p.z)
      ball.radius = Math.hypot(p.w, p.h) / 2
      if (!this.frustum.intersectsSphere(ball)) continue
      const d = Math.max(0.5, Math.hypot(dx, dz))
      found.push({ g, size: (Math.max(0.3, front) / d) * (p.w / d) })
    }
    found.sort((a, b) => b.size - a.size)
    return found.filter((f) => f.size > 0.06).slice(0, most)
  }

  /**
   * Draws what lies behind the doors that this lens sees. `render` draws the
   * world for a lens in a room, and `aim` chooses what that lens sees.
   */
  peer(
    gl: T.WebGLRenderer,
    cam: T.PerspectiveCamera,
    room: number,
    w: number,
    h: number,
    panes: number,
    draw: (
      cam: T.PerspectiveCamera,
      room: number,
      clip: T.Plane,
      frame: T.PerspectiveCamera,
      /** How much of the pane the door covers. */
      share: number,
    ) => void,
  ) {
    const { film } = this.caps
    for (const g of this.gates) {
      g.mesh.material.uniforms.uLiveOn.value = 0
      g.mesh.material.uniforms.uPush.value = 0
    }
    if (!film) return
    const list = this.best(cam, room, panes > 1 ? 1 : 2)
    const views = list.map(({ g }, i) => {
      const t = (this.live[i] ??= target(
        4,
        4,
        i ? 0 : film.samples > 2 ? 2 : 0,
      ))
      if (t.width !== w || t.height !== h) t.setSize(w, h)
      const { p } = g
      const to = this.gates[p.to].p
      const { lens } = this
      lens.fov = cam.fov
      lens.aspect = cam.aspect
      lens.near = cam.near
      lens.far = cam.far
      lens.position.copy(cam.position)
      lens.quaternion.copy(cam.quaternion)
      through(lens, p, to)
      lens.updateProjectionMatrix()
      lens.updateMatrixWorld(true)
      const box = this.span(cam, p, w, h)
      t.scissorTest = true
      t.scissor.set(box[0], box[1], box[2] - box[0], box[3] - box[1])
      const n = new T.Vector3(Math.sin(to.yaw), 0, -Math.cos(to.yaw))
      // A little before the sill, so that no strip of wall shows.
      const clip = new T.Plane().setFromNormalAndCoplanarPoint(
        n,
        new T.Vector3(to.x, to.y, to.z).addScaledVector(n, 0.02),
      )
      const old = gl.getRenderTarget()
      gl.setRenderTarget(t)
      // The same lens, but no wider than the door.
      const { frame } = this
      frame.copy(lens, false)
      frame.setViewOffset(
        w,
        h,
        box[0],
        h - box[3],
        Math.max(1, box[2] - box[0]),
        Math.max(1, box[3] - box[1]),
      )
      frame.updateMatrixWorld(true)
      const share = ((box[2] - box[0]) * (box[3] - box[1])) / (w * h)
      draw(lens, to.room, clip, frame, share)
      gl.setRenderTarget(old)
      return { g, t }
    })
    for (const { g, t } of views) {
      const u = g.mesh.material.uniforms
      u.uLive.value = t.texture
      u.uLiveOn.value = 1
      u.uPane.value.set(w, h)
      const { p } = g
      const front =
        (cam.position.x - p.x) * Math.sin(p.yaw) -
        (cam.position.z - p.z) * Math.cos(p.yaw)
      // A lens that is almost in the door must not cut into the picture.
      u.uPush.value = front < 0.6 ? 0.6 - front : 0
    }
  }

  /** The part of the pane that a door covers, in pixels. */
  private span(cam: T.PerspectiveCamera, p: Portal, w: number, h: number) {
    const v = new T.Vector3()
    let [x0, y0, x1, y1] = [1, 1, -1, -1]
    const rx = Math.cos(p.yaw) * (p.w / 2 + 0.3)
    const rz = Math.sin(p.yaw) * (p.w / 2 + 0.3)
    for (const s of [-1, 1])
      for (const y of [-0.1, p.h + 0.2]) {
        v.set(p.x + rx * s, p.y + y, p.z + rz * s).applyMatrix4(
          cam.matrixWorldInverse,
        )
        if (v.z > -0.4) return [0, 0, w, h]
        v.applyMatrix4(cam.projectionMatrix)
        x0 = Math.min(x0, v.x)
        x1 = Math.max(x1, v.x)
        y0 = Math.min(y0, v.y)
        y1 = Math.max(y1, v.y)
      }
    const px = (u: number, n: number) =>
      Math.max(0, Math.min(n, Math.round(((u + 1) / 2) * n)))
    return [
      Math.max(0, px(x0, w) - 6),
      Math.max(0, px(y0, h) - 6),
      Math.min(w, px(x1, w) + 6),
      Math.min(h, px(y1, h) + 6),
    ]
  }

  /** Small pictures of the same make as those in the doors, to rehearse in. */
  likes(): T.WebGLRenderTarget[] {
    const { film } = this.caps
    if (!film) return []
    return (film.samples > 2 ? [2, 0] : [0]).map((n) => target(16, 16, n))
  }

  /** Does every door have a wide picture by now? */
  get ready() {
    return this.turn >= this.gates.length
  }

  /** Takes the next wide picture, or all of them. */
  snap(
    gl: T.WebGLRenderer,
    draw: (cam: T.PerspectiveCamera, room: number) => void,
    all = false,
  ) {
    const n = all ? this.gates.length : 1
    for (let i = 0; i < n; i++) {
      const g = this.gates[this.turn++ % this.gates.length]
      if (!g.snap) return
      const to = this.gates[g.p.to].p
      const { snapLens } = this
      const [sin, cos] = [Math.sin(to.yaw), -Math.cos(to.yaw)]
      snapLens.position.set(to.x + sin * 0.1, to.y + 1.7, to.z + cos * 0.1)
      snapLens.up.copy(up)
      snapLens.lookAt(to.x + sin * 9, to.y + 1.7, to.z + cos * 9)
      snapLens.updateProjectionMatrix()
      snapLens.updateMatrixWorld(true)
      const old = gl.getRenderTarget()
      gl.setRenderTarget(g.snap)
      draw(snapLens, to.room)
      gl.setRenderTarget(old)
      const u = g.mesh.material.uniforms
      u.uSnap.value = g.snap.texture
      u.uSnapOn.value = 1
    }
  }

  dispose() {
    for (const g of this.gates) g.snap?.dispose()
    for (const t of this.live) t.dispose()
    this.blank.dispose()
  }
}

/** Holds colours like the film of a pane: in sRGB's curve, past white. */
function target(w: number, h: number, samples: number) {
  const t = new T.WebGLRenderTarget(w, h, {
    type: T.HalfFloatType,
    colorSpace: T.SRGBColorSpace,
    samples,
    resolveDepthBuffer: false,
  })
  Object.assign(t, { isXRRenderTarget: true })
  return t
}

const turned = new T.Quaternion()
const body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0 }

/** Moves a lens, or anything else with a place, to the other side. */
export function through(o: T.Object3D, from: Portal, to: Portal) {
  Object.assign(body, { x: o.position.x, y: o.position.y, z: o.position.z })
  const a = carry(from, to, body)
  o.position.set(body.x, body.y, body.z)
  turned.setFromAxisAngle(up, -a)
  o.quaternion.premultiply(turned)
}
