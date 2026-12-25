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
import type { TourHost } from './tour'
import { tourRoute } from './tour'
import { CUPS, isCup, type CupId } from '../../packages/sim/tour'
import { gpAllowed } from './gp-flag'
import { forcedHoliday, holidaySwitch } from './holiday'
import {
  gpCourses,
  gpKeys,
  gpOn,
  gpRename,
  isGpKey,
  type GpKey,
} from './gp-courses'
import { trialBadge } from './gp-trial'
import { cupCards, gpCards } from './gp-picker'
import { arenaCards } from './scenes'
import { ARENA_KEYS, type ArenaKey } from '../../packages/battle/types'
import './setup.css'

/** The circuits of the first engine. Grand Prix courses replace all but two. */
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
  studio: [
    'Studio track',
    'Your saved course',
    () => parseRaceRoute(JSON.parse(localStorage.getItem(RACE_KEY) || 'null')),
  ],
} as const
type Circuit = keyof typeof circuits
export type Key = Circuit | GpKey

/** What the menus call this course today. */
export const titleOf = (key: string) =>
  gpOn(key)
    ? gpCourses[key].name
    : Object.hasOwn(circuits, key)
      ? circuits[key as Circuit][0]
      : 'Snow Circuit'

/** The road of a circuit of the first engine. Throws if it cannot be read. */
export const roadOf = (key: Key) =>
  Object.hasOwn(circuits, key) ? circuits[key as Circuit][2]() : null

const inList = (key: string, allowed: boolean) =>
  allowed
    ? isGpKey(key) || key === 'snow' || key === 'studio'
    : Object.hasOwn(circuits, key)

export type Options = {
  mode: 'solo' | 'race' | 'battle' | 'cup' | 'trial'
  music: boolean
  key: Key
  skill: Skill
  hazards: boolean
  fill: boolean
  steal: boolean
  /** Which Grand Prix Cup, and its courses in the order of the races. */
  cup: CupId
  route: GpKey[]
  /** Where balloon battles are, or a different place each time. */
  arena: ArenaKey | 'surprise'
}

/** A saved route, if it still has every course of its cup exactly once. */
function readRoute(cup: CupId, text: string | null) {
  const keys = (text ?? '').split('-')
  const own = CUPS[cup].keys as readonly string[]
  return keys.length === own.length && own.every((k) => keys.includes(k))
    ? (keys as GpKey[])
    : tourRoute(cup, false)
}

export function options(q: URLSearchParams): Options {
  const allowed = gpAllowed(q)
  const raw = gpRename(q.get('course') ?? '', allowed)
  const known = inList(raw, allowed)
  const mode = q.get('mode')
  const skill = q.get('difficulty')
  const id = q.get('cup')
  const place = q.get('arena') as ArenaKey
  const cup = isCup(id) ? id : 'country'
  const route = readRoute(cup, q.get('route'))
  const key = (
    allowed && mode === 'cup'
      ? route[0]
      : known
        ? raw
        : allowed
          ? 'falls'
          : 'snow'
  ) as Key
  return {
    mode:
      mode === 'solo' || mode === 'trial' || mode === 'cup' || mode === 'battle'
        ? mode
        : 'race',
    key,
    skill: skill === 'hard' || skill === 'normal' ? skill : 'easy',
    music: q.get('music') !== '0',
    hazards: q.get('hazards') !== '0',
    // Computer drivers fill the Grand Prix grid unless someone said no.
    fill:
      mode === 'solo' ||
      (mode !== 'trial' &&
        (q.get('cpu') === '1' ||
          ((mode === 'battle' || allowed) && q.get('cpu') !== '0'))),
    steal: q.get('steal') === '1' && key !== 'snow',
    cup,
    route,
    arena: ARENA_KEYS.includes(place) ? place : 'surprise',
  }
}
export function saveOptions(o: Options, director: boolean) {
  const now = new URLSearchParams(location.search)
  const off = now.get('gp') === '0'
  const q = new URLSearchParams({
    mode: o.mode,
    course: o.key,
    music: String(+o.music),
    difficulty: o.skill,
    hazards: String(+o.hazards),
    cpu: String(+o.fill),
    steal: String(+o.steal),
    tv: director ? 'director' : 'split',
    ...(o.mode === 'battle' ? { arena: o.arena } : {}),
    ...forcedHoliday(),
    ...(o.mode === 'cup' && !off
      ? { cup: o.cup, route: o.route.join('-') }
      : {}),
    // The switch that brings back the first engine must outlive a reload.
    ...(off ? { gp: '0' } : {}),
  })
  // A quality that was asked for in the address holds for every course.
  for (const k of ['quality', 'scale']) {
    const v = now.get(k)
    if (v) q.set(k, v)
  }
  history.replaceState(null, '', '?' + q)
}
const modes = {
  race: 'One race',
  cup: 'Three heats',
  battle: 'Balloon battle',
  solo: 'On my own',
  trial: 'Time trial',
}
const brief = {
  solo: 'Race three computer drivers.',
  race: 'First across the line wins. Steer into a bend and release on gold for a boost.',
  cup: 'Race three heats. Places earn 3, 2, 1 or 0 points. Highest total wins.',
  trial:
    'One driver. Beat your best lap and race its ghost. No items or computer rivals.',
  battle:
    'Five balloons each. Pop the others with what you find in the ? boxes. The last one with a balloon wins.',
}
const grandBrief = {
  race: 'Three laps, four karts and a surprise in every box.',
  solo: 'You against three computer drivers. Three laps.',
  cup: 'A race on every course. Win points each time and climb the podium.',
  trial: 'Just you and the clock, with a ghost of the best run to chase.',
}
/** Private windows can refuse storage altogether. */
function trialStore() {
  try {
    return localStorage
  } catch {
    return null
  }
}
const courseID = (key: string) =>
  key === 'rosemary' && !gpOn(key) ? 'hood' : key === 'studio' ? 'saved' : key
const studioLink = 'href="/studio/" target="_blank" rel="noopener"'
const shuffle =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3"><path d="M3 6h3c5 0 6 12 11 12h4m-3-3 3 3-3 3M3 18h3c2 0 3-2 4-4m4-5c1-2 2-3 4-3h3m-3-3 3 3-3 3"/></svg>'
const viewIcon = (director: boolean) =>
  `<svg aria-hidden="true" viewBox="0 0 30 26" fill="none" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"><rect x="2" y="3" width="26" height="17" rx="2"/><path d="M10 24h10${director ? 'M13 8l6 3.5-6 3.5Z' : 'M2 11.5h26M15 3v17'}"/></svg>`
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
  const back = e.key === 'ArrowUp' || e.key === 'ArrowLeft'
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    if (!group.classList.contains('picks')) return
    e.preventDefault()
    // Rows can differ in how many cards they hold. Go to the nearest one.
    const here = e.target.getBoundingClientRect()
    const x = here.left + here.width / 2
    const far = (node: HTMLElement) => {
      const box = node.getBoundingClientRect()
      const down = (box.top - here.top) * (back ? -1 : 1)
      const aside = Math.max(0, box.left - x, x - box.right)
      return down < 4 ? Infinity : down * 4 + aside
    }
    const next = nodes.reduce((a, b) => (far(b) < far(a) ? b : a))
    if (far(next) < Infinity) next.focus()
    return
  }
  e.preventDefault()
  nodes[(i + (back ? -1 : 1) + nodes.length) % nodes.length].focus()
}
const gpBrief = {
  easy: 'Family: just steer! For little ones, and for grown-ups who never play.',
  normal:
    'Standard: you brake for the bends yourself. For everyone after a race or two.',
  hard: 'Expert: quick rivals and no help. For whoever always wins.',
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
  tour?: TourHost,
) {
  const o = { ...current }
  const dialog = el<HTMLDialogElement>('info')
  const gp = gpAllowed()
  const draw = () => {
    const focused = dialog.open && document.activeElement?.id
    const grand = gp && o.mode === 'cup'
    const locked = o.mode === 'cup' && (gp ? !!tour?.active : cup.active)
    const solo = o.mode === 'solo'
    const battle = o.mode === 'battle'
    const keyboard =
      (solo || battle || grand || (gp && o.mode === 'trial')) && !phoneCount()
    const saved = cup.course()
    let studio = false
    try {
      studio = !!localStorage.getItem(RACE_KEY)
    } catch {}
    const card = (id: Circuit, hint?: string) => {
      const [title, about] = circuits[id]
      return id === 'studio' && !studio
        ? `<a class="choice builder" ${studioLink}><div class="picture">${postcard('studio')}</div><strong>Track Studio <svg aria-hidden="true" viewBox="0 0 16 16" width=".76em" height=".76em"><path stroke="currentColor" fill="none" stroke-width="2.3" d="M2 14L14 2H4M14 2V12"/></svg></strong><span>Build a family circuit</span></a>`
        : courseCard(id, o.key, title, hint ?? about, solo ? o.skill : null)
    }
    const lucky =
      battle || locked || grand
        ? ''
        : `<button class="choice slim" id="surprise" aria-label="Choose a random family course"><div class="picture lucky-dip"><b>?</b></div><strong>Surprise me</strong><span>Any course will do</span></button>`
    const selections = battle
      ? arenaCards(o.arena)
      : grand
        ? cupCards(o.cup, o.route)
        : gp
          ? gpCards(o.key, (key) =>
              solo
                ? soloBadge(key, o.skill)
                : o.mode === 'trial'
                  ? trialBadge(trialStore(), key, o.skill)
                  : '',
            ) +
            `<div class="aside">${lucky}${card('snow', 'Short and easy')}${card('studio')}</div>`
          : (Object.keys(circuits) as Circuit[])
              .map((id) => card(id))
              .join('') + lucky
    const toggles = [
      !solo &&
        !grand &&
        o.mode !== 'trial' &&
        toggle('fill', 'Fill with CPUs', o.fill),
      !battle &&
        o.key !== 'snow' &&
        !(gpOn(o.key) && o.mode === 'trial') &&
        toggle('hazards', 'Track hazards', o.hazards),
      !gp &&
        o.mode === 'cup' &&
        o.key !== 'snow' &&
        toggle('steal', 'Steal points in heats 2 & 3', o.steal),
      holidaySwitch(),
    ]
      .filter(Boolean)
      .join('')
    const go = !keyboard
      ? 'That’s it!'
      : battle
        ? 'Start battle'
        : grand
          ? locked
            ? 'Continue'
            : 'Start cup'
          : o.mode === 'trial'
            ? 'Start trial'
            : 'Start solo'
    const words = battle
      ? brief.battle
      : grand || gpOn(o.key)
        ? grandBrief[o.mode as keyof typeof grandBrief] +
          `<b>${gpBrief[o.skill]}</b>`
        : solo
          ? soloGuide(o.skill, phoneCount())
          : brief[o.mode]
    el('details').innerHTML = `<section class="setup">
 <header>${row('Mode', gp ? { ...modes, cup: 'Grand Prix Cup' } : modes, o.mode)}</header>
 <p id="brief">${words}</p>
 <fieldset ${locked ? 'disabled' : ''} aria-label="Race options">
 <div class="picks${battle ? ' arenas' : grand ? ' cups' : gp ? ' grands' : ''}" role="group" aria-label="${battle ? 'Arena' : grand ? 'Cup' : 'Course'}">${selections}</div>
 <div class="tuning">
 ${row('Skill', levels, o.skill)}
 <div class="switches">${toggles}${toggle('music', 'Music', o.music)}</div>
 ${grand && !locked ? `<button id="surprise" class="felt paper">${shuffle}Shuffle the courses</button>` : ''}
 </div>
 </fieldset>
 ${locked ? (grand ? `<section class="saved-cup"><strong>${tour!.name} · ${tour!.label}</strong><span>Your cup is saved. Anyone can join in.</span><button id="endCup" class="felt paper">End this cup</button></section>` : `<section class="saved-cup"><strong>${cup.label} · Same players required</strong><button id="exportCup" class="felt paper">Export scores</button><button id="endCup" class="felt paper">End saved cup</button></section>`) : ''}
 <footer>
 ${keyboard ? rosterButtons(driver) : `<button class="choice" id="director" aria-pressed="${tv}">${viewIcon(tv)}<div><strong>${tv ? 'TV cameras' : solo ? 'Chase camera' : 'Split screen'}</strong><span>${tv ? 'Everyone drives by the picture on the phone' : remote ? 'Phones show the race too' : 'Everyone drives by the picture on the TV'}</span></div></button>`}
 ${studio && !battle ? `<a class="studio" ${studioLink}>Track Studio <svg aria-hidden="true" viewBox="0 0 16 16" width=".76em" height=".76em"><path stroke="currentColor" fill="none" stroke-width="2.3" d="M2 14L14 2H4M14 2V12"/></svg></a>` : ''}
 <button class="felt main" id="apply">${go}</button></footer></section>`
    el('details').querySelector<HTMLElement>('.setup')!.onkeydown = navigate
    if (focused) el(focused)?.focus({ preventScroll: true })
    if (!battle && !locked) {
      el('surprise').onclick = () => {
        if (grand) {
          const was = o.route.join()
          while (o.route.join() === was) o.route = tourRoute(o.cup, true)
          o.key = o.route[0]
          draw()
          el('cup-' + o.cup).classList.add('surprised')
          return
        }
        const choices: Key[] = gp
          ? gpKeys
          : (Object.keys(circuits) as Circuit[]).filter(
              (key) => key !== 'studio' && key !== 'snow',
            )
        const others = choices.filter((key) => key !== o.key)
        o.key = others[Math.floor(Math.random() * others.length)]
        draw()
        const selected = el(courseID(o.key))
        selected.classList.add('surprised')
        selected.focus()
      }
    }
    for (const key of Object.keys(modes) as Options['mode'][])
      el<HTMLButtonElement>(key).onclick = () => {
        if (o.mode !== key)
          o.fill =
            key === 'solo' ||
            key === 'battle' ||
            key === 'cup' ||
            (gp && key === 'race')
        o.mode = key
        if (key === 'cup' && gp) {
          const rules = tour?.rules
          if (rules) {
            o.cup = rules.cup
            o.route = tour!.keys
            o.skill = rules.difficulty
            o.hazards = rules.hazards
          }
          o.key = tour?.key ?? o.route[0]
        } else if (key === 'cup' && saved) {
          o.key = saved.key as Key
          o.fill = !!cup.cpu.length
          o.skill = saved.difficulty as Skill
          o.hazards = saved.hazards
          o.steal = cup.steal
        }
        draw()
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
            draw()
          }),
      )
    el('details')
      .querySelectorAll<HTMLButtonElement>('[data-arena]')
      .forEach(
        (b) =>
          (b.onclick = () => {
            o.arena = b.dataset.arena as Options['arena']
            draw()
          }),
      )
    el('details')
      .querySelectorAll<HTMLButtonElement>('[data-cup]')
      .forEach(
        (b) =>
          (b.onclick = () => {
            const id = b.dataset.cup as CupId
            if (id !== o.cup) o.route = tourRoute(id, false)
            o.cup = id
            o.key = o.route[0]
            draw()
          }),
      )
    for (const id of ['fill', 'music', 'steal', 'hazards'] as const) {
      const b = el<HTMLInputElement>(id)
      if (b) b.onchange = () => (o[id] = b.checked)
    }
    if (locked) {
      if (!grand) el('exportCup').onclick = () => cup.export()
      el('endCup').onclick = async () => {
        if (
          await confirmGame(
            'End tournament?',
            'Delete its saved standings?',
            'Delete cup',
          )
        ) {
          try {
            await (grand ? tour!.end() : cup.end())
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
          fill: solo || grand || (o.mode !== 'trial' && o.fill),
          steal: o.mode === 'cup' && o.key !== 'snow' && o.steal,
        },
        keyboard ? false : tv,
        driver,
      )
    }
  }
  draw()
  dialog.showModal()
  el(o.mode).focus({ preventScroll: true })
  dialog.scrollTop = 0
}
