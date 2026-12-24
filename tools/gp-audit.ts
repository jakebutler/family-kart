import {
  auditCourse,
  auditRace,
  judgeRace,
  type GpFinding,
  type GpRaceReport,
} from '../packages/gp/audit'
import { COURSES } from '../packages/gp/courses'
import { LABS } from '../packages/gp/courses/labs'

const pct = (v: number) => `${Math.round(v * 100)}%`
const list = (v: number[]) => (v.length ? v.map(pct).join(' ') : 'none')

function print(r: GpRaceReport) {
  const { finish, lap, used } = r
  const rows: [string, string][] = [
    [
      'finish',
      `${finish.mean.toFixed(1)} s (${finish.best.toFixed(1)} to ${finish.last.toFixed(1)})`,
    ],
    [
      'lap',
      `${lap.mean.toFixed(1)} s (${lap.best.toFixed(1)} to ${lap.worst.toFixed(1)})`,
    ],
    ['first to last', `${r.spread.toFixed(1)} s`],
    ['lead changes', `${r.leads.toFixed(1)} a race`],
    ['rescues', `${r.rescues.toFixed(2)} a lap`],
    ['wall hits', `${r.walls.toFixed(2)} a lap`],
    ['went wide', `${r.wides.toFixed(2)} a lap`],
    ['stunts', `${r.stunts.toFixed(1)} a race`],
    [
      'hazard hits',
      Object.entries(r.hits)
        .map(([k, v]) => `${k} ${v.toFixed(1)}`)
        .join(', ') || 'none',
    ],
    ['raised lanes', list(used.decks)],
    ['ramps', list(used.ramps)],
    ['launches', list(used.glide)],
    ['rings', list(used.rings)],
    ['pads', list(used.pads)],
    ['box rows', list(used.boxes)],
    ['currents', list(used.currents)],
    [
      'forks',
      used.forks
        .map((f) => `${f.s} m: ${pct(f.left)} left, ${pct(f.right)} right`)
        .join('; ') || 'none',
    ],
    ...r.rides
      .filter((o) => o.share)
      .map((o): [string, string] => [
        o.look ?? o.kind,
        `${o.s0} to ${o.s1} m: ${pct(o.share)} of laps, ${o.seconds.toFixed(1)} s, in at ${o.enter.toFixed(0)}, ${o.mean.toFixed(0)} on average, ${o.low.toFixed(0)} m/s when slow`,
      ]),
    ['coins taken', pct(r.coins.share)],
    [
      'water',
      `${pct(r.water.surface)} near the surface, ${pct(r.water.deep)} deep`,
    ],
    ['air', `${pct(r.air.low)} low, ${pct(r.air.high)} high`],
    [
      'quietest',
      `${r.quiet.s0} to ${r.quiet.s1} m, ${r.quiet.seconds.toFixed(1)} s`,
    ],
    [
      'trouble',
      r.trouble.map((q) => `${q.what} ×${q.count} at ${q.s} m`).join(', ') ||
        'none',
    ],
  ]
  for (const [name, text] of rows) console.log(`  ${name.padEnd(14)} ${text}`)
}

function tell(findings: GpFinding[]) {
  for (const f of findings)
    console.log(
      `  ${f.level.padEnd(5)} ${String(f.s).padStart(5)} m  ${f.message}`,
    )
  if (!findings.length) console.log('  nothing to fix')
  return findings.filter((f) => f.level === 'error').length
}

const wanted = process.argv.slice(2)
let errors = 0
for (const key of wanted.length ? wanted : Object.keys(COURSES)) {
  const course = COURSES[key] ?? LABS[key]
  if (!course) {
    console.error(`No course "${key}". Try ${Object.keys(COURSES).join(', ')}.`)
    process.exit(1)
  }
  console.log(`\n${course.name}: the course`)
  errors += tell(auditCourse(course))
  const report = auditRace(course)
  console.log(`\n${course.name}: ${report.races} races between CPU drivers`)
  print(report)
  errors += tell(judgeRace(course, report))
}
process.exit(errors ? 1 : 0)
