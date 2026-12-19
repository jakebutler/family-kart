import { el } from '../../packages/contracts'
import type { Race } from '../../packages/sim'
import { gpKart, gpProgress } from './gp-host'

const ITEM: Record<string, string> = {
  acorn: 'Acorn',
  peel: 'Peel',
  bouncer: 'Shell',
  seeker: 'Seeker',
  mushroom: 'Shroom',
  star: 'Star',
  bolt: 'Bolt',
  jay: 'Jay',
  salmon: 'Salmon',
  pie: 'Pie',
  triplePeel: 'Peels',
  tripleBouncer: 'Shells',
  tripleSeeker: 'Seekers',
  tripleMushroom: 'Shrooms',
}

const SPARK = ['', '#4db2ff', '#ff9a2a', '#d46bff']
const PLACE = ['1st', '2nd', '3rd', '4th']

let bannerUntil = 0
let bannerText = ''

export function gpBanner(text: string, ms = 1400) {
  bannerText = text
  bannerUntil = performance.now() + ms
}

export function gpHud(
  race: Race,
  seat: number,
  rank: number,
  pane: HTMLElement,
) {
  const k = gpKart(race, seat)
  if (!k) return
  const set = (s: string, t: string) => {
    const node = pane.querySelector(s)
    if (node && node.textContent !== t) node.textContent = t
  }
  pane.classList.add('gp-pane')
  let extra = pane.querySelector<HTMLElement>('.gp-extra')
  if (!extra) {
    extra = document.createElement('div')
    extra.className = 'gp-extra'
    extra.innerHTML =
      '<b class="gp-lap"></b><b class="gp-coins"></b><i class="gp-spark"></i><em class="gp-wrong" hidden>WRONG WAY</em>'
    pane.append(extra)
  }
  const meter = pane.querySelector<HTMLElement>('.charge')
  if (meter) meter.hidden = true
  const hint = pane.querySelector<HTMLElement>('.turnhint')
  if (hint) hint.removeAttribute('data-state')
  set('.place', PLACE[rank - 1] ?? '')
  const lap = Math.max(1, k.lap || 1)
  set('.gp-lap', 'LAP ' + lap + '/' + (race.gp?.laps ?? 3))
  set('.gp-coins', k.coins + '/10')
  set(
    '.distance',
    Math.max(
      0,
      Math.round(gpProgress(race, seat) * (race.gp!.laps * race.gp!.lapLength)),
    ) + ' m',
  )
  const prize = pane.querySelector<HTMLElement>('.prize')
  const rolling = k.rouletteTicks > 0
  const label = rolling
    ? '···'
    : k.item
      ? (ITEM[k.item] ?? k.item) + (k.itemCount > 1 ? ' ×' + k.itemCount : '')
      : ''
  if (prize) {
    if (prize.textContent !== label) prize.textContent = label
    prize.style.backgroundColor = rolling
      ? '#5b38a8'
      : k.item
        ? '#9e5100'
        : 'transparent'
  }
  const spark = extra.querySelector<HTMLElement>('.gp-spark')!
  spark.style.background = SPARK[k.driftTier] || 'transparent'
  spark.hidden = !k.driftOn && k.driftTier <= 0
  const wrong = extra.querySelector<HTMLElement>('.gp-wrong')!
  wrong.hidden = k.wrongWayTicks <= 40
  const bar = pane.querySelector<HTMLElement>('.progress div')
  if (bar)
    bar.style.width =
      Math.max(0, Math.min(100, gpProgress(race, seat) * 100)) + '%'
  let banner = document.getElementById('gpBanner')
  if (!banner) {
    banner = document.createElement('div')
    banner.id = 'gpBanner'
    el('game').append(banner)
  }
  const live = performance.now() < bannerUntil
  banner.hidden = !live
  if (live) banner.textContent = bannerText
}

export function gpHudCss() {
  if (document.getElementById('gpHudCss')) return
  const style = document.createElement('style')
  style.id = 'gpHudCss'
  style.textContent = `
.gp-pane .gp-extra{position:absolute;left:.6em;bottom:.55em;display:flex;gap:.45em;align-items:center;font:800 .92em/1 Barlow,sans-serif;text-shadow:0 1px 2px #041022}
.gp-pane .gp-lap,.gp-pane .gp-coins{background:#0a1e42cc;border:2px solid #ffffffb0;border-radius:.4em;padding:.22em .45em}
.gp-pane .gp-spark{width:.85em;height:.85em;border-radius:50%;box-shadow:0 0 8px currentColor;display:inline-block}
.gp-pane .gp-spark[hidden]{display:none}
.gp-pane .gp-wrong{position:absolute;left:50%;top:28%;transform:translateX(-50%);background:#c4122fcc;padding:.25em .6em;border-radius:.35em;font-style:normal;letter-spacing:.08em}
#gpBanner{position:absolute;left:50%;top:18%;transform:translateX(-50%);z-index:4;padding:.35em .9em;background:#0b1d44e8;border:3px solid #ffdc35;border-radius:.5em;font:400 2.1em/1 'Racing Sans One',sans-serif;color:#ffdc35;pointer-events:none}
#gpTune{position:fixed;right:12px;top:12px;z-index:20;width:min(360px,92vw);max-height:86vh;overflow:auto;background:#0c1a38f2;border:2px solid #8eb6ff;border-radius:12px;padding:12px;color:#fff;font:600 13px/1.3 Barlow,sans-serif}
#gpTune h2{margin:0 0 8px;font:400 22px/1 'Racing Sans One',sans-serif}
#gpTune label{display:grid;grid-template-columns:1fr 72px;gap:6px;align-items:center;margin:4px 0}
#gpTune input[type=range]{width:100%}
#gpTune .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
#gpTune button{background:#ffcf33;color:#10203f;border:0;border-radius:8px;padding:6px 10px;font-weight:800}
#gpTune textarea{width:100%;min-height:72px;margin-top:6px}
`
  document.head.append(style)
}
