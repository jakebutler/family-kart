import * as T from 'three'
import { crew } from '../contracts/crew'
import { pose, type Race } from '../sim'
import { buildKart, dropKart } from './kart'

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
  private tag?: T.Sprite
  private look = -1

  constructor(private readonly scene: T.Scene) {}

  private load(look: number) {
    this.dispose()
    const model = buildKart(look, false, 2, true)
    // It throws no shadow.
    for (const child of [...model.kart.children])
      if (child instanceof T.Mesh && !(child instanceof T.SkinnedMesh)) {
        child.removeFromParent()
        child.geometry.dispose()
      }
    this.model = model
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
    this.model!.doll.look.uFade.value = fade * clearance
    const tag = this.tag!
    const width = Math.max(1.55, (range + 6) * 0.105)
    tag.scale.set(width, width * (88 / 256), 1)
    tag.material.opacity = clearance * fade * smooth(range, 2.8, 6)
    tag.visible = r.tick === 0 || tag.material.opacity > 0
  }

  dispose() {
    if (!this.model) return
    dropKart(this.model.kart)
    this.tag?.material.map?.dispose()
    this.tag?.material.dispose()
    this.model = undefined
    this.tag = undefined
    this.look = -1
  }
}
