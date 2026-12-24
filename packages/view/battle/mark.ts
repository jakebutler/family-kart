import * as T from 'three'

/** A red target with an arrow below it. */
function target() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 160
  const c = canvas.getContext('2d')!
  const ring = (r: number, color: string) => {
    c.beginPath()
    c.arc(64, 62, r, 0, 7)
    c.fillStyle = color
    c.fill()
  }
  const arrow = (grow: number, color: string) => {
    c.beginPath()
    c.moveTo(38 - grow, 112 - grow * 0.6)
    c.lineTo(90 + grow, 112 - grow * 0.6)
    c.lineTo(64, 146 + grow * 1.3)
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  ring(58, '#2a0f22')
  arrow(6, '#2a0f22')
  ring(52, '#fff')
  arrow(0, '#ff3b4e')
  ring(43, '#ff3b4e')
  ring(29, '#fff')
  ring(16, '#ff3b4e')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

/**
 * Hangs over whoever has popped a balloon of the driver of this pane and has
 * not been paid back yet.
 */
export class Mark {
  readonly sprite: T.Sprite

  constructor() {
    this.sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: target(),
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    )
    this.sprite.visible = false
    this.sprite.renderOrder = 19
  }

  /** Call for each lens. `at` is null if there is nobody to pay back. */
  view(at: T.Vector3Like | null, cam: T.Camera, t: number) {
    const { sprite } = this
    sprite.visible = !!at
    if (!at) return
    const far = cam.position.distanceTo(sprite.position.copy(at))
    const size = T.MathUtils.clamp(far * 0.062, 0.62, 2.4)
    const beat = 1 + 0.08 * Math.sin(t * 7)
    // Above the balloons.
    sprite.position.y += 3.25 + size * 0.6 + 0.12 * Math.sin(t * 5)
    sprite.scale.set(size * 0.8 * beat, size * beat, 1)
    // The scene does not place anything by itself: see `GpWorld`.
    sprite.updateMatrixWorld()
  }

  dispose() {
    const { material } = this.sprite
    material.map!.dispose()
    material.dispose()
    this.sprite.removeFromParent()
  }
}
