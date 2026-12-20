import { gpApi, gpHash, gpPendingTune, loadGp, setPendingTune } from './gp-host'
import { gpHudCss } from './gp-hud'
import type { Race } from '../../packages/sim'

type Tune = import('../../packages/gp/types').GpTune

let open = false
let draft: Tune | undefined
let onRestart: (() => void) | undefined
let raceOf: (() => Race) | undefined
let helpOpen = true

export function bindGpTune(restart: () => void, liveRace?: () => Race) {
  onRestart = restart
  raceOf = liveRace
}

export function gpTuneOpen() {
  return open
}

export async function toggleGpTune() {
  gpHudCss()
  const gp = await loadGp()
  draft = { ...(raceOf?.()?.gp?.tune ?? gpPendingTune() ?? gp.defaultTune()) }
  open = !open
  draw()
}

export function hideGpTune() {
  open = false
  document.getElementById('gpTune')?.remove()
}

function applyLive() {
  const gp = gpApi()
  const race = raceOf?.()
  if (!gp || !draft || !race?.gp) return
  const state = race.gp
  state.tune = gp.clampTune(draft)
  state.tuneHash = gp.hashTune(state.tune)
  state.liveTune = true
  for (const k of state.karts)
    k.stats = gp.statsFor(
      k.seat,
      state.seatClass?.[k.seat] ?? state.klass,
      state.tune,
    )
  const hash = document.getElementById('gpTuneHash')
  if (hash) hash.textContent = state.tuneHash
}

function draw() {
  document.getElementById('gpTune')?.remove()
  if (!open || !draft) return
  const gp = gpApi()
  if (!gp) return
  const root = document.createElement('div')
  root.id = 'gpTune'
  const spec = gp.TUNE_SPEC
  const keys = Object.keys(spec) as (keyof Tune)[]
  const quick: Partial<Record<keyof Tune, string>> = {
    steerRampIn: 'Steering response',
    steerRampOut: 'Steering release',
    turnRateFloor: 'High-speed turning',
    gripRoad: 'Road grip',
    gripDriftOut: 'Drift grip · outward',
    gripDriftIn: 'Drift grip · inward',
    camYawLag: 'Camera delay',
    camFovBase: 'Field of view',
  }
  const slider = (key: keyof Tune) => {
    const row = spec[key]
    return `<label title="${key}">${quick[key] ?? key}<input type="range" data-k="${key}" min="${row.min}" max="${row.max}" step="${row.step}" value="${draft![key]}"><span>${draft![key]}</span></label>`
  }
  const groups = [...new Set(keys.map((k) => spec[k].group))]
  root.innerHTML = `
    <header><h2>Falls tune</h2><button type="button" id="gpClose">Close · T</button></header>
    <div class="options">
      <button type="button" class="helpBtn" id="gpTuneHelpBtn" aria-expanded="${helpOpen}">? Help</button>
      <div class="help" id="gpTuneHelp" ${helpOpen ? '' : 'hidden'}>Sliders change this race immediately. Try a lower steering response for gentler taps, or raise road grip to slide less. Press T to return to driving. Apply next race keeps your settings until reload.</div>
      ${(Object.keys(quick) as (keyof Tune)[]).map(slider).join('')}
      ${groups
        .map(
          (g) =>
            `<details><summary>${g}</summary>${keys
              .filter((k) => !(k in quick) && spec[k].group === g)
              .map(slider)
              .join('')}</details>`,
        )
        .join('')}
      <details><summary>Share or import settings</summary>
      <textarea id="gpTuneJson" aria-label="Tuning JSON" spellcheck="false"></textarea>
      <div class="row"><button type="button" id="gpCopy">Copy JSON</button><button type="button" id="gpPaste">Load JSON</button></div>
      <small>Track ${gpHash()} · tune <span id="gpTuneHash">${gp.hashTune(draft)}</span></small></details>
    </div>
    <div role="status"></div>
    <div class="row"><button type="button" id="gpApply">Apply next race</button><button type="button" id="gpRestart">Restart race</button><button type="button" id="gpReset">Reset</button></div>`
  const status = root.querySelector<HTMLElement>('[role=status]')!
  document.body.append(root)
  const area = root.querySelector('textarea')!
  area.value = JSON.stringify(draft, null, 2)
  root.querySelector('#gpTuneHelpBtn')!.addEventListener('click', () => {
    helpOpen = !helpOpen
    const help = root.querySelector<HTMLElement>('#gpTuneHelp')!
    help.hidden = !helpOpen
    root
      .querySelector('#gpTuneHelpBtn')!
      .setAttribute('aria-expanded', String(helpOpen))
  })
  root.querySelectorAll<HTMLInputElement>('input[type=range]').forEach((el) => {
    el.addEventListener('pointerup', () => el.blur())
    el.oninput = () => {
      const key = el.dataset.k as keyof Tune
      draft![key] = Number(el.value)
      el.nextElementSibling!.textContent = el.value
      area.value = JSON.stringify(draft, null, 2)
      applyLive()
      status.textContent = 'Live · this race'
    }
  })
  root.querySelector('#gpCopy')!.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(draft))
      status.textContent = 'Copied settings'
    } catch {
      area.select()
      status.textContent = 'Press ⌘C or Ctrl+C to copy'
    }
  })
  root.querySelector('#gpPaste')!.addEventListener('click', () => {
    try {
      const parsed = JSON.parse(area.value)
      if (!parsed || !keys.some((k) => Number.isFinite(parsed[k])))
        throw Error()
      draft = gp.clampTune(parsed)
      applyLive()
      draw()
    } catch {
      status.textContent = 'Check the JSON and try again.'
    }
  })
  root.querySelector('#gpApply')!.addEventListener('click', () => {
    setPendingTune(gp.clampTune(draft!), false)
    status.textContent = 'Saved for upcoming races'
  })
  root.querySelector('#gpRestart')!.addEventListener('click', () => {
    setPendingTune(gp.clampTune(draft!), false)
    onRestart?.()
  })
  root.querySelector('#gpReset')!.addEventListener('click', () => {
    draft = gp.defaultTune()
    applyLive()
    draw()
  })
  root.querySelector('#gpClose')!.addEventListener('click', () => hideGpTune())
  root.addEventListener('keydown', (e) => {
    e.stopPropagation()
    if (
      !e.repeat &&
      (e.key === 'Escape' || (e.target !== area && e.code === 'KeyT'))
    )
      hideGpTune()
  })
}
