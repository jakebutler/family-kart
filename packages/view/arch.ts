import * as T from 'three'
import { pose } from '../sim'
import { box } from './geometry'
function signTexture(
  draw: (ctx: CanvasRenderingContext2D) => void,
  w = 512,
  h = 128,
) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const tx = new T.CanvasTexture(canvas)
  tx.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({
    map: tx,
    side: T.DoubleSide,
    transparent: true,
  })
}

function supports(group: T.Group, s: number) {
  const p = pose(s),
    gate = new T.Group()
  gate.position.set(p.x, 0, p.z)
  gate.rotation.y = -p.yaw
  group.add(gate)
  for (const dir of [-1, 1]) {
    box(gate, '#1a3461', dir * 5.89, 2.75, 0, 0.49, 5.5, 0.6)
    box(gate, '#ff4050', dir * 5.89, 1, 0, 0.76, 2, 0.82)
  }

  return gate
}

export function arch(group: T.Group, s = 0) {
  const gate = supports(group, s)
  for (let i = 0; i < 20; i++)
    for (let j = 0; j < 3; j++) {
      box(
        gate,
        (i + j) % 2 ? '#152340' : '#ffffff',
        -4.75 + i * 0.5,
        0.04,
        (j - 1) * 0.5,
        0.5,
        0.01,
        0.5,
      )
    }
  const paint = (ctx: CanvasRenderingContext2D, starting: boolean) => {
    ctx.fillStyle = '#112348'
    ctx.fillRect(0, 0, 512, 128)
    ctx.fillStyle = '#fff'
    for (const a of [0, 416])
      for (let x = 0; x < 3; x++)
        for (let y = 0; y < 4; y++)
          if ((x + y) % 2) ctx.fillRect(a + x * 32, y * 32, 32, 32)
    ctx.font = 'italic 900 71px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = starting ? '#ffdb32' : '#fff'
    ctx.fillText(starting ? 'START' : 'FINISH', 256, 91, 288)
  }
  const bannerMaterial = signTexture((ctx) => paint(ctx, true))
  let start = true
  bannerMaterial.userData.setStart = (show: boolean) => {
    if (show === start) return
    start = show
    const texture = bannerMaterial.map!
    paint((texture.image as HTMLCanvasElement).getContext('2d')!, show)
    texture.needsUpdate = true
  }
  box(gate, '#142444', 0, 5.55, 0, 11.8, 1.5, 0.44)
  box(gate, '#fc3654', 0, 6.32, 0, 12, 0.15, 0.52)
  box(gate, '#ffd349', 0, 4.78, 0, 11.74, 0.13, 0.53)
  for (const side of [-1, 1]) {
    box(gate, '#fc3654', side * 5.89, 4.76, 0, 0.72, 2.92, 0.79)
    for (let y = 2; y < 3.5; y += 0.6)
      box(gate, '#ffffff', side * 5.89, y, 0, 0.55, 0.25, 0.64)
    for (let h = 0; h < 3; h++) {
      box(gate, '#1b2648', side * 5.89, 4.14 + 0.67 * h, 0.42, 0.57, 0.58, 0.17)
      box(gate, '#7aff94', side * 5.89, 4.14 + 0.67 * h, 0.54, 0.38, 0.36, 0.15)
    }
  }
  const banner = new T.Mesh(new T.PlaneGeometry(8, 1.44), bannerMaterial)
  banner.name = 'race-gate'
  banner.position.set(0, 5.55, 0.25)
  gate.add(banner)
}

export function checkpoint(group: T.Group, s: number) {
  const gate = supports(group, s)
  for (const a of [-1, 1]) {
    box(gate, '#ffbb19', a * 5.55, 4.55, 0, 0.96, 1.52, 0.3)
    box(gate, '#fff7de', a * 5.89, 2.23, 0, 0.59, 0.12, 0.68)
    box(gate, '#29335d', a * 5.55, 5.29, 0.0, 1, 0.11, 0.35)
    box(gate, '#29335d', a * 5.55, 3.83, 0.0, 1, 0.11, 0.35)
  }
}
