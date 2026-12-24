import { ARENAS } from '../packages/battle/arenas'
import { spaceOf } from '../packages/battle/space'
import { LOOKS } from '../packages/view/battle/looks'
import { Site } from '../packages/view/battle/site'
import { groundOf } from '../packages/view/battle/ground'
import { Plot, fineOf } from '../packages/view/gp/scenery'
import { Signs } from '../packages/view/gp/signs'
import { pen } from '../packages/view/gp/mesh'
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
  const sum = (bs: any[]) => Math.round(bs.reduce((n, b) => n + b.idx.length / 3, 0) / 1000)
  const only = p.near.reduce((n, b) => n + (() => { let k = 0; const r = b.only.all; for (let i = 0; i < r.length; i += 2) k += r[i + 1] - r[i]; return k / 3 })(), 0)
  console.log(name, 'near', sum(p.near), 'k, only near', Math.round(only / 1000), 'k, mid', p.near.reduce((n, b) => n + b.mid.length / 3 / 1000, 0) | 0, 'k, far', sum(p.far), 'k; stamps', p.near.reduce((n, b) => n + b.stamps.length, 0), 'ms', Math.round(cpu() - t0))
  console.log('  slow:', slow.join(' '))
  console.log('  ', each.join(', '))
}
run('build', look.build(site), plot)
const beyond = new Plot(track, plot.lamps, fineOf(caps))
run('around', look.around?.(site, beyond), beyond)
console.log('lamps', plot.lamps.list.length, 'signs', (signs as any).slots.length, (signs as any).used)
