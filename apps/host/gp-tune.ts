import { gpApi, gpHash, gpPendingTune, loadGp, setPendingTune } from './gp-host'
import { gpHudCss } from './gp-hud'

type Tune = import('../../packages/gp/types').GpTune

let open = false
let draft: Tune | undefined
let onRestart: (() => void) | undefined

export function bindGpTune(restart: () => void) {
  onRestart = restart
}

export function gpTuneOpen() {
  return open
}

export async function toggleGpTune() {
  gpHudCss()
  const gp = await loadGp()
  draft = { ...(gpPendingTune() ?? gp.defaultTune()) }
  open = !open
  draw()
}

export function hideGpTune() {
  open = false
  document.getElementById('gpTune')?.remove()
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
  root.innerHTML =
    '<h2>Falls tune</h2><p>track ' +
    gpHash() +
    ' · tune ' +
    gp.hashTune(draft) +
    '</p>' +
    keys
      .map((key) => {
        const row = spec[key]
        return (
          '<label>' +
          key +
          '<input type="range" data-k="' +
          key +
          '" min="' +
          row.min +
          '" max="' +
          row.max +
          '" step="' +
          row.step +
          '" value="' +
          draft![key] +
          '"><span>' +
          draft![key] +
          '</span></label>'
        )
      })
      .join('') +
    '<textarea id="gpTuneJson" spellcheck="false"></textarea>' +
    '<div class="row"><button type="button" id="gpCopy">Copy JSON</button><button type="button" id="gpPaste">Paste JSON</button><button type="button" id="gpApply">Apply next race</button><button type="button" id="gpRestart">Restart race</button><button type="button" id="gpReset">Reset</button><button type="button" id="gpClose">Close</button></div>'
  document.body.append(root)
  const area = root.querySelector('textarea')!
  area.value = JSON.stringify(draft, null, 2)
  root.querySelectorAll<HTMLInputElement>('input[type=range]').forEach((el) => {
    el.oninput = () => {
      const key = el.dataset.k as keyof Tune
      draft![key] = Number(el.value)
      el.nextElementSibling!.textContent = el.value
      area.value = JSON.stringify(draft, null, 2)
    }
  })
  root.querySelector('#gpCopy')!.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(draft))
    } catch {
      area.select()
    }
  })
  root.querySelector('#gpPaste')!.addEventListener('click', () => {
    try {
      draft = gp.clampTune(JSON.parse(area.value) as Tune)
      draw()
    } catch {
      area.value = 'Invalid JSON'
    }
  })
  root.querySelector('#gpApply')!.addEventListener('click', () => {
    setPendingTune(gp.clampTune(draft!), false)
  })
  root.querySelector('#gpRestart')!.addEventListener('click', () => {
    setPendingTune(gp.clampTune(draft!), false)
    onRestart?.()
  })
  root.querySelector('#gpReset')!.addEventListener('click', () => {
    draft = gp.defaultTune()
    draw()
  })
  root.querySelector('#gpClose')!.addEventListener('click', () => hideGpTune())
}
