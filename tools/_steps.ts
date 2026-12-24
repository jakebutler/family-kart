import { ARENAS } from '../packages/battle/arenas'
import { spaceOf } from '../packages/battle/space'
import { LOOKS } from '../packages/view/battle/looks'
import { Site } from '../packages/view/battle/site'
import { groundOf } from '../packages/view/battle/ground'
import { Plot, fineOf } from '../packages/view/gp/scenery'
import { Signs } from '../packages/view/gp/signs'
import { Bag, pen } from '../packages/view/gp/mesh'
const cpu = () => process.cpuUsage().user / 1000
const key = process.argv[2] as 'fort'
const def = (ARENAS as any)[key]
const caps = { phone: false, quality: 'high' } as any
pen.fine = fineOf(caps)
const track = groundOf(def)
const plot = new Plot(track, undefined, fineOf(caps))
const signs = new Signs()
const site = new Site(def, spaceOf(def), plot, signs, caps)
const look = LOOKS[key]
const run = (name: string, gen: any, p: Plot) => {
  let last = cpu()
  const slow: string[] = []
  const t0 = last
  let was = 0
  const each: string[] = []
  for (const s of gen ?? []) {
    const now = cpu()
    const tris = p.near.reduce((n, b) => n + b.idx.length / 3, 0)
    if (now - last > 30) slow.push(s + ':' + Math.round(now - last))
    each.push(s + ' ' + ((tris - was) / 1000).toFixed(0) + 'k')
    was = tris
    last = cpu()
  }
  const sum = (bs: any[]) =>
    Math.round(bs.reduce((n, b) => n + b.idx.length / 3, 0) / 1000)
  const only = p.near.reduce(
    (n, b) =>
      n +
      (() => {
        let k = 0
        const r = b.only.all
        for (let i = 0; i < r.length; i += 2) k += r[i + 1] - r[i]
        return k / 3
      })(),
    0,
  )
  console.log(
    name,
    'near',
    sum(p.near),
    'k, only near',
    Math.round(only / 1000),
    'k, mid',
    p.near.reduce((n, b) => n + b.mid.length / 3 / 1000, 0) | 0,
    'k, far',
    sum(p.far),
    'k; stamps',
    p.near.reduce((n, b) => n + b.stamps.length, 0),
    'ms',
    Math.round(cpu() - t0),
  )
  console.log('  slow:', slow.join(' '))
  console.log('  ', each.join(', '))
}
run('build', look.build(site), plot)
const beyond = new Plot(track, plot.lamps, fineOf(caps))
run('around', look.around?.(site, beyond), beyond)
console.log(
  'lamps',
  plot.lamps.list.length,
  'signs',
  (signs as any).slots.length,
  (signs as any).used,
)
{
  const sketch = (m: any, level: number) => {
    const b = new Bag()
    b.fine = [1, 0.6, 0.35][level] ?? 0
    b.away = level ? m.reach[level - 1] : 0
    m.draw(b, level)
    return b.idx.length / 3
  }
  const [vx, vz] = (process.argv[3] ?? '-18,8').split(',').map(Number)
  const zoom = Number(process.argv[4] ?? 1)
  const sum = new Map<string, { n: number[]; t: number }>()
  const memo = new Map<string, number>()
  for (const p of [plot, beyond])
    for (const b of p.near)
      for (const s of b.stamps) {
        const { model, at, size } = s
        const tall = Math.max(size.x, size.y, size.z)
        const d = Math.hypot(at.x - vx, at.y - 2, at.z - vz)
        let l = 0
        while (l < model.reach.length - 1 && d > model.reach[l] * zoom * tall)
          l++
        if (d > model.reach.at(-1)! * zoom * tall) continue
        const k = model.key + l
        if (!memo.has(k)) memo.set(k, sketch(model, l))
        const o = sum.get(model.key) ?? { n: [0, 0, 0, 0, 0], t: 0 }
        o.n[l]++
        o.t += memo.get(k)!
        sum.set(model.key, o)
      }
  const rows = [...sum].sort((a, b) => b[1].t - a[1].t)
  console.log(
    'stamps',
    Math.round(rows.reduce((n, r) => n + r[1].t, 0) / 1000) + 'k',
    rows
      .slice(0, 14)
      .map(([k, o]) => `${k} ${o.n.join('/')} ${Math.round(o.t / 1000)}k`)
      .join('; '),
  )
}
{
  // near triangles in view from vx, vz toward `yaw` (degrees), by kind.
  const [vx, vz] = (process.argv[3] ?? '-18,8').split(',').map(Number)
  const yaw = (Number(process.argv[5] ?? 90) * Math.PI) / 180
  const near = Number(process.argv[6] ?? 42)
  const out: Record<string, number> = {}
  for (const [name, p] of [
    ['in', plot],
    ['out', beyond],
  ] as const)
    for (const b of p.near) {
      const pos = (b.pos as any).raw,
        idx = (b.idx as any).raw,
        n = b.idx.length,
        fx = (b.fx as any).raw
      const kind = new Uint8Array(n / 3)
      const o = (b.only as any).raw
      for (let i = 0; i < b.only.length; i += 2)
        kind.fill(1, o[i] / 3, o[i + 1] / 3)
      for (let i = 0; i < n; i += 3) {
        const v = idx[i]
        const [x, z] = [pos[v * 3] - vx, pos[v * 3 + 2] - vz]
        const d = Math.hypot(x, z)
        const tile = 12
        if (kind[i / 3] && d > near + tile / 2) continue
        const a = Math.abs(
          ((Math.atan2(x, -z) - yaw + Math.PI * 5) % (Math.PI * 2)) - Math.PI,
        )
        if (d > tile && a > 1.05) continue
        const k =
          name + ' ' + (kind[i / 3] ? 'near' : 'both') + ' ' + fx[v * 4 + 2]
        out[k] = (out[k] ?? 0) + 1
      }
    }
  const all = Object.entries(out).sort((a, b) => b[1] - a[1])
  console.log(
    'in view',
    Math.round(all.reduce((n, r) => n + r[1], 0) / 1000) + 'k',
    all
      .slice(0, 16)
      .map(([k, n]) => k + ':' + Math.round(n / 1000) + 'k')
      .join(' '),
  )
}
if (process.argv[2] !== 'x') {
  const cast = look.cast(site, false)
  const g = (geo: any) =>
    Math.round((geo.index?.count ?? geo.attributes.position.count) / 3 / 100) /
    10
  console.log(
    'cast',
    cast.actors
      .map((a: any) => a.rig.meshes.map((m: any) => g(m.geometry)).join('/'))
      .join(' '),
  )
}
if (key === 'fort') {
  const p2 = new Plot(track, undefined, fineOf(caps))
  const s2 = new Site(def, spaceOf(def), p2, new Signs(), caps)
  let was = 0,
    wasK = [0, 0, 0, 0, 0, 0]
  const acc: Record<string, number[]> = {}
  let from = 0
  for (const s of look.build(s2) as any) {
    const b = p2.near[0],
      idx = (b.idx as any).raw,
      fx = (b.fx as any).raw
    const g = String(s).replace(/ ?\d+$/, '')
    const a = (acc[g] ??= [])
    for (let i = from; i < b.idx.length; i += 3) {
      const k = Math.round(fx[idx[i] * 4 + 2] * 64)
      a[k] = (a[k] ?? 0) + 1
    }
    from = b.idx.length
  }
  for (const [g, a] of Object.entries(acc))
    console.log(
      g,
      a
        .map((n, k) => [k, n])
        .filter(([, n]) => n > 1500)
        .sort((p, q) => q[1] - p[1])
        .map(([k, n]) => k + ':' + Math.round(n / 1000) + 'k')
        .join(' '),
    )
}
