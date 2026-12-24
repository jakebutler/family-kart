import * as T from 'three'
import { canvasTex } from './mesh'
import { lit as light, litDefines, litKey, LIT_PARS, look } from './light'
import { clock, ROUND_FOG } from './world'

/** Colours of a sign made for one course. */
export type SignLook = {
  back: string
  edge: string
  ink: string
  /** Any CSS font family. The usual one is bold and narrow. */
  font?: string
  /** Shines by itself at night. */
  lit?: boolean
  /** No frame. */
  bare?: boolean
  /** Takes half a slot: for signs at least six times as wide as high. */
  slim?: boolean
}
export type SignStyle =
  'board' | 'neon' | 'check' | 'wood' | 'warn' | 'street' | 'banner' | SignLook
export type Painter = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
) => void

const LOOKS: Record<string, SignLook> = {
  board: { back: '#1d3f8f', edge: '#ffd24a', ink: '#ffffff' },
  neon: { back: '#2a1746', edge: '#ff6fd0', ink: '#7df3ff', lit: true },
  check: { back: '#fffaf0', edge: '#1d2333', ink: '#ffffff', lit: true },
  wood: { back: '#8a5733', edge: '#f0d2a0', ink: '#fff0cf' },
  warn: { back: '#ffc531', edge: '#1d2333', ink: '#1d2333' },
  street: { back: '#17663f', edge: '#ffffff', ink: '#ffffff' },
  banner: { back: '#e5382f', edge: '#ffd24a', ink: '#fff8e8' },
}
const lookOf = (s: SignStyle) => (typeof s === 'string' ? LOOKS[s] : s)

/** Pixels of one slot. Pictures may be two or four slots high. */
const WIDE = 512
const HIGH = 128
const COLS = 4
const ROWS = 16

type Slot = {
  key: string
  paint: Painter
  lit: boolean
  tall: number
  col: number
  row: number
}

function letters(
  ctx: CanvasRenderingContext2D,
  text: string,
  style: SignStyle,
  w: number,
  h: number,
) {
  const { back, edge, ink, font: family, bare } = lookOf(style)
  ctx.fillStyle = back
  ctx.fillRect(0, 0, w, h)
  if (style === 'check') {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#fffaf0' : '#1d2333'
        ctx.fillRect((x * w) / 16, (y * h) / 4, w / 16 + 1, h / 4 + 1)
      }
    ctx.fillStyle = '#e5382f'
    ctx.fillRect(w * 0.12, h * 0.14, w * 0.76, h * 0.72)
  }
  if (style === 'wood') {
    ctx.fillStyle = '#74462a'
    for (let y = 1; y < 4; y++) ctx.fillRect(0, (y * h) / 4, w, 3)
  }
  if (!bare) {
    ctx.strokeStyle = edge
    const pen = h < 100 ? 4 : 7
    ctx.lineWidth = pen
    ctx.strokeRect(pen, pen, w - pen * 2, h - pen * 2)
  }
  ctx.fillStyle = ink
  let size = h < 100 ? 44 : 74
  const font = (n: number) =>
    `900 ${n}px ${family ?? '"Barlow Condensed", Impact, "Arial Narrow", sans-serif'}`
  ctx.font = font(size)
  const room = style === 'check' ? w * 0.7 : w - 44
  const wide = ctx.measureText(text).width || 1
  if (wide > room) ctx.font = font((size *= room / wide))
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, w / 2, h / 2 + h / 32)
}

const VERTEX = `
attribute float lit;
varying float vLit;
varying vec3 vPlace;
#include <common>`

const DRIFT = `
vLit = lit;
vPlace = position;`

const FRAGMENT = `
uniform float uTime;
uniform vec3 uSky;
uniform sampler2D uNoise;
varying float vLit;
varying vec3 vPlace;
#include <common>
${LIT_PARS}`

/** Painted boards grow dim at night, unless a lamp or a kart shines on them. */
const DUSK = `
#include <map_fragment>
#ifdef FINE
{
  vec3 face = normalize(cross(dFdx(vPlace), dFdy(vPlace)));
  float open = openAt(vPlace);
  vec3 falls = ambientAt(face) * open + lampAt(vPlace, face)
    + uSunHue * max(0.0, dot(face, uSunDir)) * sunAt(vPlace, face) * cloudAt(vPlace.xz);
  // A lacquered board, or a tube that glows by itself.
  vec3 view = normalize(cameraPosition - vPlace);
  float f = 0.04 + 0.5 * pow(1.0 - abs(dot(view, face)), 5.0);
  diffuseColor.rgb = vLit > 0.5
    ? diffuseColor.rgb * (1.1 + 1.5 * uNight)
    : diffuseColor.rgb * falls + envAt(reflect(-view, face), 0.4) * f * open;
}
#else
if (uNight > 0.0 && vLit < 0.5) {
  vec3 face = normalize(cross(dFdx(vPlace), dFdy(vPlace)));
  diffuseColor.rgb *= mix(vec3(1.0), min(vec3(1.0), vec3(0.4, 0.43, 0.52) + 0.75 * lampAt(vPlace, face)), uNight);
}
#endif
diffuseColor.rgb = gloomy(diffuseColor.rgb, vPlace);`

/** Every sign and picture on the course, in one draw call. */
export class Signs {
  private slots: Slot[] = []
  /** Rows used so far in each column. */
  private used = Array.from({ length: COLS }, () => 0)
  private pos: number[] = []
  /** For each corner: its slot, then its place there. */
  private at: [slot: Slot, u: number, v: number][] = []
  private idx: number[] = []
  /** Some pictures have holes. */
  private clear = false

  private slot(key: string, tall: number, lit: boolean, paint: Painter) {
    const old = this.slots.find((s) => s.key === key)
    if (old) return old
    const col = this.used.indexOf(Math.min(...this.used))
    const row = this.used[col]
    if (row + tall > ROWS) throw Error('The sign atlas is full.')
    this.used[col] += tall
    const slot: Slot = { key, paint, lit, tall, col, row }
    this.slots.push(slot)
    return slot
  }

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
    const look = lookOf(style)
    const slot = this.slot(
      `${text}|${typeof style === 'string' ? style : JSON.stringify(style)}`,
      look.slim ? 0.5 : 1,
      !!look.lit,
      (ctx, w, h) => letters(ctx, text, style, w, h),
    )
    this.place(slot, x, y, z, yaw, w, h, back)
  }

  /**
   * A picture that `draw` paints on a canvas of 512 by 128 times `tall`. Give
   * the same `key` to show one picture in several places. `part` cuts out a
   * share of its width, so that short words need not have a slot each.
   */
  picture(
    key: string,
    tall: 1 | 2 | 4,
    draw: Painter,
    x: number,
    y: number,
    z: number,
    yaw: number,
    w: number,
    h: number,
    {
      back = false,
      lit = false,
      part = [0, 1] as readonly [from: number, to: number],
      /** What is behind it shows where nothing is painted. */
      clear = false,
    } = {},
  ) {
    this.clear ||= clear
    this.place(this.slot(key, tall, lit, draw), x, y, z, yaw, w, h, back, part)
  }

  private place(
    slot: Slot,
    x: number,
    y: number,
    z: number,
    yaw: number,
    w: number,
    h: number,
    back: boolean,
    [u0, u1]: readonly [number, number] = [0, 1],
  ) {
    const rx = Math.cos(yaw) * (w / 2)
    const rz = Math.sin(yaw) * (w / 2)
    for (const flip of back ? [1, -1] : [1]) {
      const base = this.pos.length / 3
      // Lift each face off the board so that the two never fight.
      const ox = -Math.sin(yaw) * 0.05 * flip
      const oz = Math.cos(yaw) * 0.05 * flip
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        this.pos.push(
          x + rx * a * flip + ox,
          y + (h / 2) * b,
          z + rz * a * flip + oz,
        )
        this.at.push([slot, a < 0 ? u0 : u1, (b + 1) / 2])
      }
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
  }

  /**
   * `seenFrom` tells for a place the bits of the rooms that see it. What shares
   * them makes one mesh. The layers of the group count for all of them.
   */
  build(seenFrom?: (x: number, y: number, z: number) => number) {
    let rows = 4
    while (rows < Math.max(...this.used)) rows *= 2
    const cols = this.used[1] ? COLS : 1
    const uv: number[] = []
    const lit: number[] = []
    for (const [s, u, v] of this.at) {
      uv.push((s.col + u) / cols, 1 - (s.row + (1 - v) * s.tall) / rows)
      lit.push(+s.lit)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('lit', new T.Float32BufferAttribute(lit, 1))
    const map = canvasTex(cols * WIDE, rows * HIGH, (ctx) => {
      for (const { col, row, tall, paint } of this.slots) {
        ctx.save()
        ctx.translate(col * WIDE, row * HIGH)
        ctx.beginPath()
        ctx.rect(0, 0, WIDE, HIGH * tall)
        ctx.clip()
        paint(ctx, WIDE, HIGH * tall)
        ctx.restore()
      }
    })
    const mat = new T.MeshBasicMaterial({ map, color: '#e8e8e8' })
    if (this.clear) {
      mat.transparent = true
      mat.alphaTest = 0.03
    }
    Object.assign(mat, { defines: litDefines() })
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, clock, light)
      s.vertexShader = s.vertexShader
        .replace('#include <fog_vertex>', ROUND_FOG + DRIFT)
        .replace('#include <common>', VERTEX)
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', FRAGMENT)
        .replace('#include <map_fragment>', DUSK)
      if (look.fine)
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <opaque_fragment>',
            '#include <opaque_fragment>\ngl_FragColor.rgb = airOver(gl_FragColor.rgb, vPlace);',
          )
          .replace('#include <fog_fragment>', '')
    }
    mat.customProgramCacheKey = () => 'gp-signs' + litKey()
    const parts = new Map<number, number[]>()
    for (let i = 0; i < this.idx.length; i += 6) {
      const k = this.idx[i] * 3
      const bits =
        seenFrom?.(this.pos[k], this.pos[k + 1], this.pos[k + 2]) ?? -1
      let list = parts.get(bits)
      if (!list) parts.set(bits, (list = []))
      for (let j = 0; j < 6; j++) list.push(this.idx[i + j])
    }
    const group = new T.Group()
    for (const [rooms, idx] of parts) {
      const own = new T.BufferGeometry()
      for (const [name, a] of Object.entries(g.attributes))
        own.setAttribute(name, a)
      own.setIndex(idx)
      const mesh = new T.Mesh(own, mat)
      mesh.frustumCulled = false
      mesh.matrixAutoUpdate = false
      mesh.userData.rooms = rooms
      mesh.layers = group.layers
      group.add(mesh)
    }
    return group
  }
}
