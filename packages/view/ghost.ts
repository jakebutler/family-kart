import * as T from 'three'
import { crew } from '../contracts/crew'
import { HZ, pose, type Race } from '../sim'
import { buildKart } from './kart'

// One material for all the rigid pieces. A bright rim preserves the original
// silhouette and a little of the baked trim survives in the cyan projection.
function projection() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    uniforms: { fade: { value: 0 }, seconds: { value: 0 } },
    vertexShader: `
      varying float edge;
      varying float trim;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normal);
        edge = 1.0 - abs(dot(n, normalize(-eye.xyz)));
        trim = dot(color.rgb, vec3(0.3, 0.5, 0.2));
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform float fade;
      uniform float seconds;
      varying float edge;
      varying float trim;
      void main() {
        float rim = edge * edge;
        float line = smoothstep(0.65, 1.0, sin(gl_FragCoord.y - seconds * 8.0));
        float light = clamp(rim + trim * 0.47 + line * 0.15, 0.0, 1.0);
        vec3 ice = mix(vec3(0.018, 0.38, 0.95), vec3(0.81, 1.0, 1.0), light);
        gl_FragColor = vec4(ice, fade * (0.18 + light * 0.45));
        #include <colorspace_fragment>
      }`,
  })
}

function bestTag() {
  const el = document.createElement('canvas')
  el.width = 256
  el.height = 88
  const context = el.getContext('2d')!
  context.fillStyle = '#95fbff'
  context.fillRect(0, 0, 256, 74)
  context.beginPath()
  context.moveTo(112, 74)
  context.lineTo(144, 74)
  context.lineTo(128, 88)
  context.fill()
  context.fillStyle = '#0c3154'
  context.fillRect(5, 5, 246, 64)
  context.fillStyle = '#ddffff'
  context.textAlign = 'center'
  context.font = 'italic 900 56px sans-serif'
  context.fillText('BEST', 128, 57, 218)
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  const tag = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false }))
  tag.center.set(0.5, 0)
  tag.position.y = 2.75
  return tag
}

export class GhostKart {
  private model?: ReturnType<typeof buildKart>
  private material?: T.ShaderMaterial
  private tag?: T.Sprite
  private look = -1

  constructor(private readonly scene: T.Scene) {}

  private load(look: number) {
    this.dispose()
    const model = buildKart(look)
    const material = projection()
    // Drop the separate shadow plane before touching any materials. Its
    // texture and the normal kart paint belong to the shared model library.
    for (const child of [...model.kart.children]) {
      if (child instanceof T.Mesh) {
        child.removeFromParent()
        child.geometry.dispose()
      }
    }
    model.kart.traverse((node) => {
      if (node instanceof T.Mesh) node.material = material
    })
    this.model = model
    this.material = material
    this.tag = bestTag()
    model.kart.add(this.tag)
    this.scene.add(model.kart)
    this.look = look
  }

  update(r: Race) {
    const trace = r.ghost
    const player = r.karts.find((k) => !r.cpu?.includes(k.seat))
    if (
      !trace ||
      !player ||
      r.arena ||
      !Number.isInteger(trace.seat) ||
      trace.seat < 0 ||
      trace.seat > 3
    ) {
      if (this.model) this.model.kart.visible = false
      return
    }
    // Build once when a record first arrives, including a tied grid start.
    const look = (r.looks ?? crew)[trace.seat] ?? 0
    if (look !== this.look) this.load(look)
    const p = pose(trace.s, trace.x)
    const here = pose(player.s, player.x)
    const range = Math.hypot(p.x - here.x, p.z - here.z)
    const smooth = T.MathUtils.smoothstep
    const fade = smooth(range, 0.28, 3.6) * (1 - smooth(range, 70, 92))
    // A ghost just behind the player would sit directly in the chase camera.
    const clearance = Math.max(
      smooth(trace.s - player.s, -0.92, 0.42),
      smooth(range, 7, 10),
    )
    // Prime both transparent shader programs during the countdown. At
    // the grid their alpha is zero, but their first draw still warms the GPU.
    if (r.tick !== 0 && !(clearance * fade > 0)) {
      if (this.model) this.model.kart.visible = false
      return
    }
    const { kart, body, wheels, animate } = this.model!
    kart.visible = true
    kart.position.set(p.x, 0, p.z)
    kart.rotation.y = -p.yaw - trace.turn * 0.23
    body.rotation.z = -trace.turn * 0.08
    wheels.rotation.y = -trace.turn * 0.1
    animate(r.tick, 14, trace.turn, false)
    const uniforms = this.material!.uniforms
    uniforms.fade.value = fade * clearance
    uniforms.seconds.value = r.tick / HZ
    const tag = this.tag!
    const width = Math.max(1.55, (range + 6) * 0.105)
    tag.scale.set(width, width * (88 / 256), 1)
    tag.material.opacity = clearance * fade * smooth(range, 2.8, 6)
    tag.visible = r.tick === 0 || tag.material.opacity > 0
  }

  dispose() {
    if (!this.model) return
    this.model.kart.removeFromParent()
    this.model.kart.traverse((node) => {
      if (node instanceof T.Mesh) node.geometry.dispose()
    })
    this.tag?.material.map?.dispose()
    this.tag?.material.dispose()
    this.material?.dispose()
    this.model = undefined
    this.tag = undefined
    this.material = undefined
    this.look = -1
  }
}
