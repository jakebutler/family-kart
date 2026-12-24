import { sidesOf } from './forms'
import type { Bag } from './mesh'
import { type Raw, smoothed, UNIT } from './normals'
import { rush } from './steps'

/**
 * Rounds a coarse shape. Every triangle becomes a patch that bends with the
 * normals at its corners, and edges between patches meet without a gap, also
 * where a crease splits the normals.
 */
export function soften(b: Bag, from: number, asked?: number) {
  const end = b.idx.length
  if (end - from < 3) return
  const list = b.idx.all.slice(from)
  const slot = new Map<number, number>()
  const own: number[] = []
  const idx = Uint32Array.from(list, (v) => {
    let at = slot.get(v)
    if (at === undefined) {
      slot.set(v, (at = own.length))
      own.push(v)
    }
    return at
  })
  const pick = <A extends Float32Array | Int16Array>(raw: A, wide: number) => {
    const Kind = raw.constructor as new (n: number) => A
    const out = new Kind(own.length * wide)
    own.forEach((v, i) => {
      for (let c = 0; c < wide; c++) out[i * wide + c] = raw[v * wide + c]
    })
    return out
  }
  const pos = pick(b.pos.raw, 3)
  const col = pick(b.col.raw, 3)
  const fx = pick(b.fx.raw, 4)
  // Bytes are too coarse to carry the pen, so numbers of corners go instead.
  const which = new Float32Array(own.length * 3)
  for (let i = 0; i < own.length; i++) which[i * 3] = i
  const raw: Raw = rush(
    smoothed({
      pos,
      col: which,
      fx: new Uint8Array(own.length * 4),
      nor: pick(b.nor.raw, 4),
      lane: null,
      idx,
    }),
  )

  // How often to cut an edge: until the whole looks round.
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = 0; i < pos.length; i++) {
    box[i % 3] = Math.min(box[i % 3], pos[i])
    box[3 + (i % 3)] = Math.max(box[3 + (i % 3)], pos[i])
  }
  let cuts = asked ?? 0
  if (!cuts) {
    const wide =
      Math.hypot(box[3] - box[0], box[4] - box[1], box[5] - box[2]) / 2
    let sum = 0
    for (let i = 0; i < raw.idx.length; i += 3) {
      const [p, q] = [raw.idx[i] * 3, raw.idx[i + 1] * 3]
      sum += Math.hypot(
        raw.pos[p] - raw.pos[q],
        raw.pos[p + 1] - raw.pos[q + 1],
        raw.pos[p + 2] - raw.pos[q + 2],
      )
    }
    const edge = sum / (raw.idx.length / 3)
    const [sides] = sidesOf(b, wide / b.size, 5)
    cuts = Math.ceil((edge * sides) / (Math.PI * 2 * wide || 1))
  }
  cuts = Math.max(1, Math.min(6, cuts))
  if (cuts < 2) return

  // Control points on edges, the mean of what both sides ask for.
  const name = (v: number) =>
    [0, 1, 2].map((c) => Math.round(raw.pos[v * 3 + c] * 500 + 0.137)).join()
  const names = Array.from({ length: raw.pos.length / 3 }, (_, v) => name(v))
  const edges = new Map<string, number[]>()
  const normal = (v: number, c: number) => raw.nor[v * 4 + c] / UNIT
  const ends = (p: number, q: number) => {
    // A third of the way from p to q, laid down on the plane at p.
    let w = 0
    for (let c = 0; c < 3; c++)
      w += (raw.pos[q * 3 + c] - raw.pos[p * 3 + c]) * normal(p, c)
    return [0, 1, 2].map(
      (c) =>
        (2 * raw.pos[p * 3 + c] + raw.pos[q * 3 + c] - w * normal(p, c)) / 3,
    )
  }
  const eachEdge = (use: (p: number, q: number) => void) => {
    for (let i = 0; i < raw.idx.length; i += 3)
      for (let k = 0; k < 3; k++) {
        use(raw.idx[i + k], raw.idx[i + ((k + 1) % 3)])
        use(raw.idx[i + ((k + 1) % 3)], raw.idx[i + k])
      }
  }
  eachEdge((p, q) => {
    const key = `${names[p]}|${names[q]}`
    const sum = edges.get(key) ?? [0, 0, 0, 0]
    ends(p, q).forEach((v, c) => (sum[c] += v))
    sum[3]++
    edges.set(key, sum)
  })
  const at = (p: number, q: number) => {
    const [x, y, z, n] = edges.get(`${names[p]}|${names[q]}`)!
    return [x / n, y / n, z / n]
  }

  b.idx.length = from
  const made = new Map<string, number>()
  const corner = (
    abc: number[],
    ctrl: number[][],
    mid: number[],
    u: number,
    v: number,
  ) => {
    const w = 1 - u - v
    const [p, q, r] = abc
    // Corners on an edge are shared by the patches that share its ends.
    const key =
      u + v === 0
        ? `${p}`
        : [p, q, r]
            .map((n, k) => [n, Math.round([w, u, v][k] * cuts)] as const)
            .filter(([, n]) => n)
            .sort((m, n) => m[0] - n[0])
            .join()
    const old = made.get(key)
    if (old !== undefined) return old
    const place = b.pos.room(3)
    const paint = b.col.room(3)
    const tag = b.fx.room(4)
    const lie = b.nor.room(4)
    let len = 0
    const n = [0, 0, 0]
    for (let c = 0; c < 3; c++) {
      b.pos.raw[place + c] =
        raw.pos[p * 3 + c] * w ** 3 +
        raw.pos[q * 3 + c] * u ** 3 +
        raw.pos[r * 3 + c] * v ** 3 +
        3 *
          (ctrl[0][c] * w * w * u +
            ctrl[1][c] * w * u * u +
            ctrl[2][c] * u * u * v +
            ctrl[3][c] * u * v * v +
            ctrl[4][c] * v * v * w +
            ctrl[5][c] * v * w * w) +
        6 * mid[c] * u * v * w
      const hue = (k: number) => col[raw.col[k * 3] * 3 + c]
      b.col.raw[paint + c] = hue(p) * w + hue(q) * u + hue(r) * v
      n[c] = normal(p, c) * w + normal(q, c) * u + normal(r, c) * v
      len += n[c] * n[c]
    }
    len = Math.sqrt(len) || 1
    for (let c = 0; c < 3; c++)
      b.nor.raw[lie + c] = Math.round((n[c] / len) * UNIT)
    b.nor.raw[lie + 3] = 0
    for (let c = 0; c < 4; c++) {
      const tone = (k: number) => fx[raw.col[k * 3] * 4 + c]
      // Sway may differ from corner to corner. The rest does not.
      b.fx.raw[tag + c] = c ? tone(p) : tone(p) * w + tone(q) * u + tone(r) * v
    }
    made.set(key, place / 3)
    return place / 3
  }
  for (let i = 0; i < raw.idx.length; i += 3) {
    const abc = [raw.idx[i], raw.idx[i + 1], raw.idx[i + 2]]
    const [p, q, r] = abc
    const ctrl = [at(p, q), at(q, p), at(q, r), at(r, q), at(r, p), at(p, r)]
    const mid = [0, 1, 2].map((c) => {
      const e = ctrl.reduce((sum, v) => sum + v[c], 0) / 6
      const f =
        (raw.pos[p * 3 + c] + raw.pos[q * 3 + c] + raw.pos[r * 3 + c]) / 3
      return e + (e - f) / 2
    })
    const spot = (a: number, c: number) =>
      corner(abc, ctrl, mid, a / cuts, c / cuts)
    for (let a = 0; a < cuts; a++)
      for (let c = 0; a + c < cuts; c++) {
        b.near(spot(a, c), spot(a + 1, c), spot(a, c + 1))
        if (a + c + 1 < cuts)
          b.near(spot(a + 1, c), spot(a + 1, c + 1), spot(a, c + 1))
      }
    b.rest(list[i], list[i + 1], list[i + 2])
  }
}
