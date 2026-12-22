import * as T from 'three'
import { canvasTex } from './mesh'
import { ROUND_FOG } from './world'

export type SignStyle = 'board' | 'neon' | 'check' | 'wood' | 'warn'
type Sign = { text: string; style: SignStyle }
const COLS = 2
const ROWS = 8

function paint(
  ctx: CanvasRenderingContext2D,
  sign: Sign,
  w: number,
  h: number,
) {
  const { style, text } = sign
  const back = {
    board: '#1d3f8f',
    neon: '#2a1746',
    check: '#fffaf0',
    wood: '#8a5733',
    warn: '#ffc531',
  }[style]
  ctx.fillStyle = back
  ctx.fillRect(0, 0, w, h)
  if (style === 'check')
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#fffaf0' : '#1d2333'
        ctx.fillRect((x * w) / 16, (y * h) / 4, w / 16 + 1, h / 4 + 1)
      }
  if (style === 'check') {
    ctx.fillStyle = '#e5382f'
    ctx.fillRect(w * 0.12, h * 0.14, w * 0.76, h * 0.72)
  }
  if (style === 'wood') {
    ctx.fillStyle = '#74462a'
    for (let y = 1; y < 4; y++) ctx.fillRect(0, (y * h) / 4, w, 3)
  }
  ctx.strokeStyle = {
    board: '#ffd24a',
    neon: '#ff6fd0',
    check: '#1d2333',
    wood: '#f0d2a0',
    warn: '#1d2333',
  }[style]
  ctx.lineWidth = 7
  ctx.strokeRect(7, 7, w - 14, h - 14)
  ctx.fillStyle = {
    board: '#ffffff',
    neon: '#7df3ff',
    check: '#ffffff',
    wood: '#fff0cf',
    warn: '#1d2333',
  }[style]
  let size = 74
  const font = (n: number) =>
    `900 ${n}px "Barlow Condensed", Impact, "Arial Narrow", sans-serif`
  ctx.font = font(size)
  const room = style === 'check' ? w * 0.7 : w - 44
  const wide = ctx.measureText(text).width || 1
  if (wide > room) ctx.font = font((size *= room / wide))
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, w / 2, h / 2 + 4)
}

/** Every lettered board on the course, in one draw call. */
export class Signs {
  private list: Sign[] = []
  private pos: number[] = []
  private uv: number[] = []
  private idx: number[] = []

  /** `yaw` is the way the lettering faces away from: drivers heading `yaw` read it. */
  add(
    text: string,
    style: SignStyle,
    x: number,
    y: number,
    z: number,
    yaw: number,
    w: number,
    h: number,
    back = true,
  ) {
    let slot = this.list.findIndex((s) => s.text === text && s.style === style)
    if (slot < 0) slot = this.list.push({ text, style }) - 1
    if (slot >= COLS * ROWS) throw Error('The sign atlas is full.')
    const u0 = (slot % COLS) / COLS
    const v1 = 1 - Math.floor(slot / COLS) / ROWS
    const u1 = u0 + 1 / COLS
    const v0 = v1 - 1 / ROWS
    const rx = Math.cos(yaw) * (w / 2)
    const rz = Math.sin(yaw) * (w / 2)
    for (const flip of back ? [1, -1] : [1]) {
      const base = this.pos.length / 3
      // Lift each face off the board so that the two never fight.
      const ox = -Math.sin(yaw) * 0.05 * flip
      const oz = Math.cos(yaw) * 0.05 * flip
      for (const [a, b, u, v] of [
        [-1, -1, u0, v0],
        [1, -1, u1, v0],
        [1, 1, u1, v1],
        [-1, 1, u0, v1],
      ]) {
        this.pos.push(
          x + rx * a * flip + ox,
          y + (h / 2) * b,
          z + rz * a * flip + oz,
        )
        this.uv.push(u, v)
      }
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
  }

  build() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.idx)
    const map = canvasTex(1024, 1024, (ctx, w, h) => {
      this.list.forEach((s, i) => {
        ctx.save()
        ctx.translate(
          ((i % COLS) * w) / COLS,
          (Math.floor(i / COLS) * h) / ROWS,
        )
        ctx.beginPath()
        ctx.rect(0, 0, w / COLS, h / ROWS)
        ctx.clip()
        paint(ctx, s, w / COLS, h / ROWS)
        ctx.restore()
      })
    })
    const mat = new T.MeshBasicMaterial({ map, color: '#e8e8e8' })
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace(
        '#include <fog_vertex>',
        ROUND_FOG,
      )
    }
    const mesh = new T.Mesh(g, mat)
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
    return mesh
  }
}
