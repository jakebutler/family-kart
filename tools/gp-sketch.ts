import { writeFileSync } from 'node:fs'
import * as T from 'three'
import '../packages/view/gp/foliage'
import { Bag, rawSteps } from '../packages/view/gp/mesh'
import { rush } from '../packages/view/gp/steps'

const [dir, size, quality, spot, , ...jobs] = process.argv.slice(2)
const [W, H] = size.split('x').map(Number)
const [PX, PY] = (spot || '-1,-1').split(',').map(Number)
export { jobs, quality, W, H }

const SUN = new T.Vector3(0.55, 0.62, 0.35).normalize()
const DAY = [1.5, 1.38, 1.15]
const SKY = [0.36, 0.44, 0.56]
const GROUND = [0.22, 0.2, 0.17]
const FOG = [0.62, 0.74, 0.86]
/** Nearer than this to the lens a triangle is cut off. */
const NEAR = 0.15

/** A corner on its way to the picture: clip x, y, w and three colours. */
type Corner = [number, number, number, number, number, number]
const corner = (): Corner => [0, 0, 0, 0, 0, 0]

/** Draws triangles with a depth for each pixel. */
export class Paper {
  private depth = new Float32Array(W * H).fill(1e9)
  private ink = new Float32Array(W * H * 3)
  private three = [corner(), corner(), corner()]
  private to: ArrayLike<number>
  /** Whatever drew the pixel that was asked for. */
  hit: unknown = null
  tag: unknown = null

  constructor(
    cam: T.PerspectiveCamera,
    /** Metres at which the haze has a third of the colour, or 0. */
    private haze: number,
  ) {
    cam.updateMatrixWorld(true)
    this.to = new T.Matrix4().multiplyMatrices(
      cam.projectionMatrix,
      cam.matrixWorldInverse,
    ).elements
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const g = Math.min(1, (y / H) * 1.6)
        const o = (y * W + x) * 3
        this.ink[o] = 0.16 + 0.46 * g
        this.ink[o + 1] = 0.36 + 0.38 * g
        this.ink[o + 2] = 0.78 + 0.08 * g
      }
  }

  /** Corner `i` of the next triangle. */
  put(
    i: number,
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    r: number,
    g: number,
    b: number,
    glow = 0,
  ) {
    const { to } = this
    const c = this.three[i]
    c[0] = to[0] * x + to[4] * y + to[8] * z + to[12]
    c[1] = to[1] * x + to[5] * y + to[9] * z + to[13]
    c[2] = to[3] * x + to[7] * y + to[11] * z + to[15]
    const long = Math.hypot(nx, ny, nz) || 1
    const sun = Math.max(0, (nx * SUN.x + ny * SUN.y + nz * SUN.z) / long)
    const up = (ny / long) * 0.5 + 0.5
    for (let k = 0; k < 3; k++)
      c[3 + k] =
        [r, g, b][k] *
        (DAY[k] * sun + SKY[k] * up + GROUND[k] * (1 - up) + glow)
  }

  /** Draws the three corners; from behind only if `both`. */
  fill(both: boolean) {
    const [a, b, c] = this.three
    const behind = [a, b, c].filter((p) => p[2] < NEAR).length
    if (behind === 3) return
    if (!behind) return this.flat(a, b, c, both)
    // Cut off what is behind the lens.
    const ring: Corner[] = []
    for (let i = 0; i < 3; i++) {
      const p = this.three[i]
      const q = this.three[(i + 1) % 3]
      if (p[2] >= NEAR) ring.push(p)
      if (p[2] < NEAR !== q[2] < NEAR) {
        const u = (NEAR - p[2]) / (q[2] - p[2])
        ring.push(p.map((v, k) => v + (q[k] - v) * u) as Corner)
      }
    }
    for (let i = 1; i + 1 < ring.length; i++)
      this.flat(ring[0], ring[i], ring[i + 1], both)
  }

  private flat(a: Corner, b: Corner, c: Corner, both: boolean) {
    const { depth, ink } = this
    const x = (p: Corner) => ((p[0] / p[2]) * 0.5 + 0.5) * W
    const y = (p: Corner) => (0.5 - (p[1] / p[2]) * 0.5) * H
    const [ax, ay, bx, by, cx, cy] = [x(a), y(a), x(b), y(b), x(c), y(c)]
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
    if (!area || (!both && area > 0)) return
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5))
    const x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5))
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5))
    const y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5))
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) {
        const [px, py] = [i + 0.5, j + 0.5]
        const u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / area
        const v = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / area
        const w = 1 - u - v
        if (u < 0 || v < 0 || w < 0) continue
        const [p, q, r] = [u / a[2], v / b[2], w / c[2]]
        const d = 1 / (p + q + r)
        const o = j * W + i
        if (d >= depth[o]) continue
        depth[o] = d
        if (i === PX && j === PY) this.hit = this.tag
        const fog = this.haze ? 1 - Math.exp(-((d / this.haze) ** 2)) : 0
        for (let k = 0; k < 3; k++)
          ink[o * 3 + k] =
            (p * a[3 + k] + q * b[3 + k] + r * c[3 + k]) * d * (1 - fog) +
            FOG[k] * fog
      }
  }

  save(n: number) {
    const bytes = Buffer.alloc(W * H * 3)
    for (let i = 0; i < bytes.length; i++) {
      const v = this.ink[i]
      const tone = (v * (1 + v / 6)) / (1 + v * 0.75)
      bytes[i] = Math.min(255, Math.max(0, 255 * tone ** (1 / 2.2)))
    }
    const head = Buffer.from(`P6 ${W} ${H} 255\n`)
    writeFileSync(`${dir}/${n}.ppm`, Buffer.concat([head, bytes]))
  }
}

type Shape = {
  pos: ArrayLike<number>
  nor: ArrayLike<number>
  col: ArrayLike<number>
  idx: ArrayLike<number>
}

/** A model with joints as it stands, if a prop gave one back. */
export function posed(made: unknown, level: number): Shape | null {
  const { root, meshes } = (made ?? {}) as {
    root?: T.Object3D
    meshes?: T.SkinnedMesh[]
  }
  if (!root || !meshes?.length) return null
  root.updateMatrixWorld(true)
  const mesh = meshes[Math.min(level, meshes.length - 1)]
  const { bones, boneInverses } = mesh.skeleton
  const at = bones.map((b, i) =>
    new T.Matrix4().multiplyMatrices(b.matrixWorld, boneInverses[i]),
  )
  const g = mesh.geometry
  const [from, turn, bone] = ['position', 'normal', 'skinIndex'].map((k) =>
    g.getAttribute(k),
  )
  const hue = g.getAttribute('color') ?? g.getAttribute('tone')
  const [pos, nor, col]: number[][] = [[], [], []]
  const v = new T.Vector3()
  for (let i = 0; i < from.count; i++) {
    const m = at[bone.getX(i)]
    v.fromBufferAttribute(from, i)
      .applyMatrix4(m)
      .toArray(pos, i * 3)
    v.fromBufferAttribute(turn, i)
      .transformDirection(m)
      .toArray(nor, i * 4)
    v.fromBufferAttribute(hue, i).toArray(col, i * 3)
  }
  const { start, count } = g.drawRange
  const all = g.index!.array
  return { pos, nor, col, idx: all.slice(start, Math.min(all.length, count)) }
}

export function sketchModels(
  props: Record<string, (b: Bag, far: boolean) => unknown>,
) {
  jobs.forEach((job, n) => {
    const [name, turn = 25, level = 0, zoom = 1, pitch = 14] = job
      .split(':')
      .map((v, i) => (i ? Number(v) : v)) as [string, ...number[]]
    if (!props[name]) throw Error(`No model ${name}`)
    const b = new Bag()
    b.fine = [1, 0.6, 0.3, 0][level]
    const made = props[name](b, level > 2)
    const { pos, nor, col, idx } =
      posed(made, level) ?? (rush(rawSteps([b])) as Shape)
    const box = new T.Box3().setFromArray(pos)
    const ball = box.getBoundingSphere(new T.Sphere())
    const cam = new T.PerspectiveCamera(36, W / H, 0.1, 1e4)
    const [a, e] = [T.MathUtils.degToRad(turn), T.MathUtils.degToRad(pitch)]
    cam.position
      .set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e))
      .multiplyScalar((ball.radius * 3.1) / zoom)
      .add(ball.center)
    cam.lookAt(ball.center)
    const paper = new Paper(cam, 0)
    for (let i = 0; i < idx.length; i++) {
      const v = idx[i]
      paper.put(
        i % 3,
        pos[v * 3],
        pos[v * 3 + 1],
        pos[v * 3 + 2],
        nor[v * 4],
        nor[v * 4 + 1],
        nor[v * 4 + 2],
        col[v * 3],
        col[v * 3 + 1],
        col[v * 3 + 2],
      )
      if (i % 3 === 2) paper.fill(false)
    }
    paper.save(n)
    const s = box.getSize(new T.Vector3())
    const across = s.toArray().map((v) => v.toFixed(2))
    console.log(
      `${name} level ${level}: ${idx.length / 3} triangles, ${across.join(' x ')} m`,
    )
  })
}
