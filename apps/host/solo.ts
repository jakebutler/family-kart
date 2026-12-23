import { drivers, portrait } from '../../packages/contracts/drivers'
import { type Race, clock } from '../../packages/sim'
import type { Skill } from '../../packages/sim/skill'
import { gpOn } from './gp-courses'

export const levelName = { easy: 'Family', normal: 'Standard', hard: 'Expert' }
const guide = {
  easy: 'More steering help and relaxed rivals.',
  normal: 'Balanced rivals and lighter steering help.',
  hard: 'Faster rivals. Read the road without turn prompts.',
}
export const soloGuide = (skill: Skill, phones: number) =>
  (phones === 1 ? 'One phone' : phones ? 'Keep one phone' : 'Keyboard') +
  ' vs 3 CPUs. ' +
  guide[skill]
export const rosterButtons = (current: number) =>
  '<div role="group" aria-label="Choose driver" class="roster">' +
  drivers
    .map(
      (d, i) =>
        `<button id="soloDriver${i}" title="${d.name} · ${d.kart}" class="solo-driver" data-solo-driver="${i}" aria-label="${d.name}" aria-pressed="${current === i}">${portrait(i)}<span>${d.name}</span></button>`,
    )
    .join('') +
  '</div>'

// Most Grand Prix courses share a key with an older, shorter circuit. Their
// medals are kept apart.
const prefix = (id: string, skill: Skill) =>
  'family-kart:solo:' +
  (gpOn(id) && id !== 'falls' ? 'gp' : '1') +
  ':' +
  id +
  ':' +
  skill
const medals = ['Gold', 'Silver', 'Bronze']
function prior(id: string, skill: Skill) {
  if (id !== 'studio')
    try {
      const info = JSON.parse(localStorage.getItem(prefix(id, skill)) ?? 'null')
      if (
        Number.isInteger(info?.place) &&
        info.place >= 1 &&
        info.place <= 4 &&
        Number.isInteger(info.ms) &&
        info.ms > 0 &&
        info.ms <= 1e6
      )
        return { place: Number(info.place), ms: Number(info.ms) }
    } catch {}
  return null
}
export function soloBadge(id: string, skill: Skill) {
  const entry = prior(id, skill)
  if (!entry || entry.place > 3) return ''
  const name = medals[entry.place - 1]
  return `<span role="img" class="solo-badge ${name}" aria-label="${name}" title="${levelName[skill]} · ${name} · ${clock(entry.ms)}">★</span>`
}
export function soloRecord(id: string, skill: Skill, race: Race) {
  const people = race.karts.filter((k) => !race.cpu?.includes(k.seat))
  const player = people[0]
  if (
    !race.done ||
    race.arena ||
    people.length !== 1 ||
    race.karts.length !== 4 ||
    player.retired ||
    player.finish === null
  )
    return null
  const time = player.finish
  const place =
    1 + race.karts.filter((k) => k.finish !== null && k.finish < time).length
  const was = prior(id, skill)
  const best = Math.min(time, was?.ms ?? Infinity)
  const top = Math.min(place, was?.place ?? Infinity)
  const record = id !== 'studio' && (!was || time < was.ms)
  if (id !== 'studio' && (!was || record || place < was.place)) {
    try {
      localStorage.setItem(
        prefix(id, skill),
        JSON.stringify({ place: top, ms: best }),
      )
    } catch {}
  }
  return {
    best,
    place,
    record,
    boosts: race.gp ? null : (player.drift?.chains ?? 0),
  }
}
export function soloResult(result: NonNullable<ReturnType<typeof soloRecord>>) {
  return (
    '<p class="award solo-award"><strong>' +
    (result.place === 4 ? '4th place' : '★ ' + medals[result.place - 1]) +
    '</strong> · ' +
    (result.record ? 'New best ' : 'Best ') +
    clock(result.best) +
    (result.boosts === null
      ? ''
      : ' · ' +
        result.boosts +
        ' corner boost' +
        (result.boosts === 1 ? '' : 's')) +
    '</p>'
  )
}
