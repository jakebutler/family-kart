import * as T from 'three'
import type { Burst } from './bunches'

const MOST = 6
const SPAN = 0.85

/** A star with a word on it, as in a comic. */
function sticker(word: string, fill: string, ink: string) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')!
  c.translate(128, 128)
  c.rotate(-0.12)
  const star = (big: number, small: number, color: string) => {
    c.beginPath()
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2
      const r = (i % 2 ? small : big) * (1 + 0.1 * Math.sin(i * 2.7))
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.86)
    }
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  star(118, 84, ink)
  star(106, 76, '#fff')
  star(97, 68, fill)
  c.font = `400 66px "Racing Sans One","Titan One",Impact,sans-serif`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  c.lineWidth = 15
  c.strokeStyle = ink
  c.strokeText(word, 0, 4)
  c.fillStyle = '#fff'
  c.fillText(word, 0, 4)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

/** The words that jump out of a balloon when it bursts. */
export class Pops {
  readonly root = new T.Group()
  private maps = [
    sticker('POP!', '#ffcf1f', '#3a1552'),
    sticker('OUT!', '#ff4a5e', '#2a0f45'),
    sticker('BYE!', '#37b6ff', '#10265c'),
  ]
  private list = Array.from({ length: MOST }, () => {
    const mat = new T.SpriteMaterial({
      map: this.maps[0],
      transparent: true,
      depthWrite: false,
      fog: false,
    })
    const sprite = new T.Sprite(mat)
    sprite.visible = false
    sprite.renderOrder = 20
    this.root.add(sprite)
    return { sprite, age: SPAN, last: false }
  })
  private next = 0

  add(b: Burst) {
    const one = this.list[this.next++ % MOST]
    one.sprite.position.copy(b.at)
    one.sprite.material.map = this.maps[b.last ? 1 : 0]
    one.sprite.visible = true
    one.age = 0
    one.last = b.last
  }

  /** The farewell of a kart that is taken away. */
  bye(x: number, y: number, z: number) {
    const one = this.list[this.next++ % MOST]
    one.sprite.position.set(x, y, z)
    one.sprite.material.map = this.maps[2]
    one.sprite.visible = true
    one.age = 0
    one.last = true
  }

  update(dt: number) {
    for (const one of this.list) {
      if (!one.sprite.visible) continue
      one.age += dt
      const u = one.age / (one.last ? SPAN * 1.5 : SPAN)
      if (u >= 1) {
        one.sprite.visible = false
        continue
      }
      // Jumps out too far, settles, and is gone.
      const big =
        u < 0.16 ? (u / 0.16) * 1.25 : 1 + 0.25 * Math.exp((0.16 - u) * 18)
      one.sprite.scale.setScalar(big * (one.last ? 2.6 : 1.8))
      one.sprite.position.y += dt * 0.9
      one.sprite.material.opacity = Math.min(1, (1 - u) * 4)
      // The scene does not place anything by itself: see `GpWorld`.
      one.sprite.updateMatrixWorld()
    }
  }

  dispose() {
    for (const { sprite } of this.list) sprite.material.dispose()
    for (const map of this.maps) map.dispose()
    this.root.removeFromParent()
  }
}
