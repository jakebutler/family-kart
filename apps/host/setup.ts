import { soloBadge, soloGuide, rosterButtons } from './solo'
import { confirmGame } from './confirm'
import { tracks, marks } from './cards'
import { el } from '../../packages/contracts'
import { parseRaceRoute, compileProject, RACE_KEY } from '../../packages/routes'
import { rosemary } from '../../packages/routes/rosemary'
import { lindsay } from '../../packages/routes/lindsay'
import { francisco } from '../../packages/routes/francisco'
import { segundo } from '../../packages/routes/segundo'
import { snoqualmie } from '../../packages/routes/snoqualmie'
import { longbeach } from '../../packages/routes/longbeach'
import { postcard } from './postcards'
import type { Skill } from '../../packages/sim/skill'
import type { CupHost } from './cup'
import { gpAllowed } from './gp-flag'
import { forcedHoliday, holidaySwitch } from './holiday'
import './setup.css'

export const circuits = {
  snow: ['Snow Circuit', '320 m · Learn to boost', () => null],
  rosemary: ['Rosemary Run', '1.31 km · Murrieta', rosemary],
  lindsay: [
    'Citrus Crossing',
    '1.48 km · Lindsay',
    () => compileProject(lindsay),
  ],
  francisco: [
    'Japantown Dash',
    '2.11 km · San Francisco',
    () => compileProject(francisco),
  ],
  segundo: [
    'Jetstream Junction',
    '1.90 km · El Segundo',
    () => compileProject(segundo),
  ],
  snoqualmie: [
    'Evergreen Rally',
    '1.95 km · Snoqualmie',
    () => compileProject(snoqualmie),
  ],
  longbeach: [
    'Retro Row',
    '1.90 km · Long Beach',
    () => compileProject(longbeach),
  ],
  falls: ['Snoqualmie Falls GP', '1.2 km × 3 laps · Snoqualmie', () => null],
  studio: [
    'Studio track',
    'Your saved course',
    () => parseRaceRoute(JSON.parse(localStorage.getItem(RACE_KEY) || 'null')),
  ],
} as const
type Key = keyof typeof circuits
export type Options = {
  mode: 'solo' | 'race' | 'battle' | 'cup' | 'trial'
  music: boolean
  key: Key
  skill: Skill
  hazards: boolean
  fill: boolean
  steal: boolean
}
export function options(q: URLSearchParams): Options {
  const raw = q.get('course') as Key
  const key =
    Object.hasOwn(circuits, raw) && (raw !== 'falls' || gpAllowed(q))
      ? raw
      : 'snow'
  const mode = q.get('mode')
  const skill = q.get('difficulty')
  return {
    mode:
      mode === 'solo' || mode === 'trial' || mode === 'cup' || mode === 'battle'
        ? mode
        : 'race',
    key,
    skill: skill === 'hard' || skill === 'normal' ? skill : 'easy',
    music: q.get('music') !== '0',
    hazards: q.get('hazards') !== '0',
    fill:
      mode === 'solo' ||
      (mode !== 'trial' &&
        (q.get('cpu') === '1' || (mode === 'battle' && q.get('cpu') !== '0'))),
    steal: q.get('steal') === '1' && key !== 'snow',
  }
}
export function saveOptions(o: Options, director: boolean) {
  const q = new URLSearchParams({
    mode: o.mode,
    course: o.key,
    music: String(+o.music),
    difficulty: o.skill,
    hazards: String(+o.hazards),
    cpu: String(+o.fill),
    steal: String(+o.steal),
    tv: director ? 'director' : 'split',
    ...forcedHoliday(),
  })
  history.replaceState(null, '', '?' + q)
}
const modes = {
  race: 'Race',
  solo: 'Solo',
  cup: '3-heat cup',
  battle: 'Balloons',
  trial: 'Time trial',
}
const brief = {
  solo: 'Race three computer drivers.',
  race: 'First across the line wins. Steer into a bend and release on gold for a boost.',
  cup: 'Race three heats. Places earn 3, 2, 1 or 0 points. Highest total wins.',
  trial:
    'One driver. Beat your best lap and race its ghost. No items or computer rivals.',
  battle:
    'Last driver with balloons wins. At two minutes, the driver with the most balloons wins.',
}
const courseID = (key: string) =>
  key === 'rosemary' ? 'hood' : key === 'studio' ? 'saved' : key
const studioLink = 'href="/studio/" target="_blank" rel="noopener"'
const shuffle =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3"><path d="M3 6h3c5 0 6 12 11 12h4m-3-3 3 3-3 3M3 18h3c2 0 3-2 4-4m4-5c1-2 2-3 4-3h3m-3-3 3 3-3 3"/></svg>'
const viewIcon = (director: boolean) =>
  `<svg aria-hidden="true" viewBox="0 0 30 26" fill="none" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"><rect x="2" y="3" width="26" height="17" rx="2"/><path d="M10 24h10${director ? 'M13 8l6 3.5-6 3.5Z' : 'M2 11.5h26M15 3v17'}"/></svg>`
const battleGuide = `<section class="balloon-guide">
 ${postcard('battle')}
 <div><h3>Balloon Park</h3><p>Start with three balloons. Collect gifts to get an item.</p>
 <ul><li><b>Bubble</b> Aim at a rival and fire.</li><li><b>Ribbon</b> Leave a trap behind you.</li><li><b>Shield</b> Block an incoming hit.</li></ul>
 </div></section>`

function courseCard(
  id: string,
  selected: Key,
  title: string,
  hint: string,
  solo: Options['skill'] | null,
) {
  return `<button class="choice" id="${courseID(id)}" data-course="${id}" aria-pressed="${id === selected}">
 <div class="picture">${postcard(id)}${tracks[id] || ''}${solo ? soloBadge(id, solo) : ''}</div>
 <strong>${title}</strong><span>${hint}</span></button>`
}

// Keep native Tab and Enter handling. Arrow keys move around one control
// group at a time, including the two-column layout on a narrow display.
function navigate(e: KeyboardEvent) {
  if (
    !e.key.startsWith('Arrow') ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    !(e.target instanceof HTMLElement)
  )
    return
  const group = e.target.closest('.tabs,.picks')
  if (!group) return
  const nodes = [
    ...group.querySelectorAll<HTMLElement>('button:enabled,a[href]'),
  ]
  const i = nodes.indexOf(e.target)
  if (i < 0 || !nodes.length) return
  const columns = getComputedStyle(group).gridTemplateColumns.split(' ').length
  const v = e.key === 'ArrowUp' || e.key === 'ArrowDown'
  if (v && !group.classList.contains('picks')) return
  const step =
    (v ? columns : 1) * (e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1)
  e.preventDefault()
  nodes[(i + step + nodes.length) % nodes.length].focus()
}
const gpBrief = {
  easy: 'Family: just steer. Every bend can be taken flat out.',
  normal: 'Standard: brake into tight bends to earn a boost on the way out.',
  hard: 'Expert: more bends need the brakes, and rivals are quick.',
}
const levels = { easy: 'Family', normal: 'Standard', hard: 'Expert' }
const row = (label: string, items: Record<string, string>, selected: string) =>
  '<div class="tabs" role="group" aria-label="' +
  label +
  '">' +
  Object.entries(items)
    .map(
      ([id, label]) =>
        '<button id="' +
        id +
        '" aria-pressed="' +
        (id === selected) +
        '">' +
        (marks[id] || '') +
        label +
        '</button>',
    )
    .join('') +
  '</div>'
const toggle = (id: string, copy: string, on: boolean) =>
  '<label class="toggle"><input id="' +
  id +
  '" type="checkbox" ' +
  (on ? 'checked' : '') +
  '>' +
  copy +
  '</label>'
export function setup(
  current: Options,
  tv: boolean,
  remote: boolean,
  cup: CupHost,
  apply: (v: Options, tv: boolean, driver: number) => void,
  phoneCount: () => number = () => 0,
  driver = 0,
) {
  const o = { ...current }
  const dialog = el<HTMLDialogElement>('info')
  const draw = () => {
    const focused = dialog.open && document.activeElement?.id
    const locked = o.mode === 'cup' && cup.active
    const solo = o.mode === 'solo'
    const battle = o.mode === 'battle'
    const keyboard = (solo || battle) && !phoneCount()
    const saved = cup.course()
    let studio = false
    try {
      studio = !!localStorage.getItem(RACE_KEY)
    } catch {}
    const selections = battle
      ? ''
      : Object.entries(circuits)
          .map(([id, [title, hint]]) =>
            id === 'falls' &&
            (!gpAllowed() || o.mode === 'cup' || o.mode === 'trial')
              ? ''
              : id === 'studio' && !studio
                ? `<a class="choice builder" ${studioLink}><div class="picture">${postcard('studio')}</div><strong>Track Studio <svg aria-hidden="true" viewBox="0 0 16 16" width=".76em" height=".76em"><path stroke="currentColor" fill="none" stroke-width="2.3" d="M2 14L14 2H4M14 2V12"/></svg></strong><span>Build a family circuit</span></a>`
                : courseCard(id, o.key, title, hint, solo ? o.skill : null),
          )
          .join('')
    const toggles = [
      !solo && o.mode !== 'trial' && toggle('fill', 'Fill with CPUs', o.fill),
      !battle &&
        o.key !== 'snow' &&
        toggle('hazards', 'Track hazards', o.hazards),
      o.mode === 'cup' &&
        o.key !== 'snow' &&
        toggle('steal', 'Steal points in heats 2 & 3', o.steal),
      holidaySwitch(),
    ]
      .filter(Boolean)
      .join('')
    el('details').innerHTML = `<section class="setup">
 <header><h2>Race setup</h2>${row('Mode', modes, o.mode)}</header>
 <p id="brief">${o.key === 'falls' ? gpBrief[o.skill] : solo ? soloGuide(o.skill, phoneCount()) : brief[o.mode]}</p>
 <fieldset ${locked ? 'disabled' : ''} aria-label="Race options">
 ${battle ? battleGuide : `<div class="picks" role="group" aria-label="Course">${selections}</div>`}
 <div class="tuning">
 ${row('Skill', levels, o.skill)}
 ${toggles ? `<div class="switches">${toggles}</div>` : ''}
 ${!battle && !locked ? `<button id="surprise" aria-label="Choose a random family course">${shuffle}Surprise me</button>` : ''}
 </div>
 </fieldset>
 ${locked ? `<section class="saved-cup"><strong>${cup.label} · Same players required</strong><button id="exportCup">Export scores</button><button id="endCup">End saved cup</button></section>` : ''}
 <footer>
 ${keyboard ? rosterButtons(driver) : `<button class="choice" id="director" aria-pressed="${tv}">${viewIcon(tv)}<div><strong>${tv ? 'TV director' : solo ? 'Chase camera' : 'Split-screen TV'}</strong><span>${tv ? 'Phone cameras on' : remote ? 'Remote phone views on' : 'Switch to phone views'}</span></div></button>`}
 ${toggle('music', 'Music', o.music)}
 ${studio || battle ? `<a class="studio" ${studioLink}>Track Studio <svg aria-hidden="true" viewBox="0 0 16 16" width=".76em" height=".76em"><path stroke="currentColor" fill="none" stroke-width="2.3" d="M2 14L14 2H4M14 2V12"/></svg></a>` : ''}
 <button class="btn primary" id="apply">${keyboard ? (battle ? 'Start battle' : 'Start solo') : 'Done'}</button></footer></section>`
    el('details').querySelector<HTMLElement>('.setup')!.onkeydown = navigate
    if (focused) el(focused)?.focus({ preventScroll: true })
    if (!battle && !locked) {
      el('surprise').onclick = () => {
        const choices = (Object.keys(circuits) as Key[]).filter(
          (key) =>
            key !== 'studio' &&
            key !== 'snow' &&
            key !== 'falls' &&
            key !== o.key,
        )
        o.key = choices[Math.floor(Math.random() * choices.length)]
        draw()
        const selected = el(courseID(o.key))
        selected.classList.add('surprised')
        selected.focus()
      }
    }
    for (const key of Object.keys(modes) as Options['mode'][]) {
      const tab = el<HTMLButtonElement>(key)
      if ((key === 'cup' || key === 'trial') && o.key === 'falls') {
        tab.disabled = true
        tab.title = 'Cup and time trial stay on the classic circuits for now'
      }
      tab.onclick = () => {
        if (tab.disabled) return
        if (o.mode !== key)
          o.fill = key === 'solo' || key === 'battle' || key === 'cup'
        o.mode = key
        if (key === 'cup' && saved) {
          o.key = saved.key as Key
          o.fill = !!cup.cpu.length
          o.skill = saved.difficulty as Skill
          o.hazards = saved.hazards
          o.steal = cup.steal
        }
        draw()
      }
    }
    for (const skill of Object.keys(levels) as Skill[])
      el(skill).onclick = () => {
        o.skill = skill
        draw()
      }
    el('details')
      .querySelectorAll<HTMLButtonElement>('[data-course]')
      .forEach(
        (b) =>
          (b.onclick = () => {
            o.key = b.dataset.course as Key
            if (o.key === 'falls' && (o.mode === 'cup' || o.mode === 'trial'))
              o.mode = 'race'
            draw()
          }),
      )
    for (const id of ['fill', 'music', 'steal', 'hazards'] as const) {
      const b = el<HTMLInputElement>(id)
      if (b) b.onchange = () => (o[id] = b.checked)
    }
    if (locked) {
      el('exportCup').onclick = () => cup.export()
      el('endCup').onclick = async () => {
        if (
          await confirmGame(
            'End tournament?',
            'Delete its saved standings?',
            'Delete cup',
          )
        ) {
          try {
            await cup.end()
            draw()
          } catch (e) {
            alert(String(e))
          }
        }
      }
    }
    el('details')
      .querySelectorAll<HTMLButtonElement>('[data-solo-driver]')
      .forEach(
        (b) =>
          (b.onclick = () => {
            driver = Number(b.dataset.soloDriver)
            draw()
          }),
      )
    if (el('director'))
      el('director').onclick = () => {
        tv = !tv
        draw()
      }
    el('apply').onclick = () => {
      dialog.close()
      apply(
        {
          ...o,
          fill: solo || o.fill,
          steal: o.mode === 'cup' && o.key !== 'snow' && o.steal,
        },
        (solo || battle) && !phoneCount() ? false : tv,
        driver,
      )
    }
  }
  draw()
  dialog.showModal()
  el(o.mode).focus({ preventScroll: true })
  dialog.scrollTop = 0
}
