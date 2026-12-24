import {
  crew,
  driverOf,
  lookOf,
  outfitOf,
  pilot,
} from '../../packages/contracts/crew'
import { drivers } from '../../packages/contracts/drivers'
import { face } from '../../packages/contracts/faces'
import { casting } from './crew'
import { type Race, clock } from '../../packages/sim'
import type { Skill } from '../../packages/sim/skill'
import { CLASS } from '../../packages/sim/trial'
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
/** Everyone who can drive, for whoever plays on the keyboard. */
export const rosterButtons = (seat: number) => `
 <div role="group" aria-label="Choose driver" class="roster" data-seat="${seat}">${drivers
   .map((d, i) => {
     const on = driverOf(crew[seat]) === i
     return `<button id="soloDriver${i}" type="button" title="${d.name} · ${d.kart}" class="solo-driver" data-solo-look="${on ? crew[seat] : lookOf(i)}" aria-label="${d.name}" aria-pressed="${on}">${face(on ? crew[seat] : lookOf(i))}</button>`
   })
   .join('')}</div>
 <button type="button" class="solo-outfit" data-solo-outfit title="Change clothes"><svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M8 3 2 6l2 5 3-1v11h10V10l3 1 2-5-6-3q-4 4-8 0Z"/></svg><span><small>${pilot(seat).name}</small>${pilot(seat).outfits[outfitOf(crew[seat])]}</span></button>`

// Race setup is drawn again and again, so one listener serves them all.
if (typeof document !== 'undefined')
  document.addEventListener('click', (e) => {
    const hit = (e.target as Element).closest<HTMLElement>(
      '[data-solo-look],[data-solo-outfit]',
    )
    const roster = hit?.parentElement?.querySelector<HTMLElement>('.roster')
    const box = hit?.closest<HTMLElement>('.roster') ?? roster
    if (!hit || !box) return
    const seat = Number(box.dataset.seat)
    const who = driverOf(crew[seat])
    const look = hit.dataset.soloLook
      ? Number(hit.dataset.soloLook)
      : lookOf(who, (outfitOf(crew[seat]) + 1) % drivers[who].outfits.length)
    if (!casting.pickMine(seat, look)) return
    const id = hit.id
    box.nextElementSibling?.remove()
    box.outerHTML = rosterButtons(seat)
    const next = id
      ? document.getElementById(id)
      : document.querySelector<HTMLElement>('[data-solo-outfit]')
    next?.focus({ preventScroll: true })
    void import('../../packages/view/cast/studio').then((s) =>
      s.takePhotos([crew[seat]]),
    )
  })

// Most Grand Prix courses share a key with an older, shorter circuit. Their
// medals are kept apart, and so are those of another class.
const prefix = (id: string, skill: Skill) =>
  'family-kart:solo:' +
  (gpOn(id) && id !== 'falls' ? 'gp' : '1') +
  ':' +
  id +
  ':' +
  skill +
  (gpOn(id) && CLASS[skill] !== 'rally' ? ':' + CLASS[skill] : '')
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
    race.battle ||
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
