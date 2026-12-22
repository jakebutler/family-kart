import { el } from '../../packages/contracts'
import {
  gpCoinSvg,
  gpEmptyItemSvg,
  gpItemHint,
  gpItemName,
  gpItemPips,
  gpItemSvg,
  gpItemTeach,
  GP_ROULETTE,
} from '../../packages/contracts/gp-items'
import type { Race } from '../../packages/sim'
import { gpKart, gpProgress } from './gp-host'

const SPARK = ['', '#4db2ff', '#ff9a2a', '#d46bff']
const PLACE = ['1st', '2nd', '3rd', '4th']
const TEACH_ITEM = 'kart:gpTaughtItem'
const TEACH_DRIFT = 'kart:gpTaughtDrift'
const TEACH_FLY = 'kart:gpTaughtFly'
const TEACH_SWIM = 'kart:gpTaughtSwim'

let bannerUntil = 0
let bannerText = ''
let coachUntil = 0
let coachText = ''
const lastCoins = new Map<number, number>()
const lastRoll = new Map<number, number>()
const dingUntil = new Map<number, number>()
const coinPopUntil = new Map<number, number>()
const coinLossUntil = new Map<number, number>()
const coinDelta = new Map<number, number>()

function stored(key: string) {
  try {
    return sessionStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function remember(key: string) {
  try {
    sessionStorage.setItem(key, '1')
  } catch {}
}

export function gpHudReset() {
  lastCoins.clear()
  lastRoll.clear()
  dingUntil.clear()
  coinPopUntil.clear()
  coinLossUntil.clear()
  coinDelta.clear()
  coachUntil = 0
}

export function gpBanner(text: string, ms = 1400) {
  bannerText = text
  bannerUntil = performance.now() + ms
}

export function gpCoach(text: string, ms = 4200) {
  coachText = text
  coachUntil = performance.now() + ms
}

function showBanner() {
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

function showCoach() {
  let coach = document.getElementById('gpCoach')
  if (!coach) {
    coach = document.createElement('div')
    coach.id = 'gpCoach'
    el('game').append(coach)
  }
  const live = performance.now() < coachUntil
  coach.hidden = !live
  if (live) coach.textContent = coachText
}

function ensureSlot(pane: HTMLElement) {
  let slot = pane.querySelector<HTMLElement>('.gp-item')
  if (slot) return slot
  slot = document.createElement('div')
  slot.className = 'gp-item'
  slot.innerHTML =
    '<div class="gp-item-box"><i class="gp-item-icon"></i><span class="gp-item-pips"></span></div><b class="gp-item-name"></b><span class="gp-item-hint"></span>'
  pane.append(slot)
  return slot
}

function paintPips(node: HTMLElement, n: number) {
  const want = n > 1 ? n : 0
  if (node.childElementCount === want) return
  node.replaceChildren()
  for (let i = 0; i < want; i++) node.append(document.createElement('i'))
}

export function gpHud(
  race: Race,
  seat: number,
  rank: number,
  pane: HTMLElement,
  human = false,
  pad = false,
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
      '<b class="gp-lap"></b><b class="gp-coins"><i class="gp-coin-icon"></i><span class="gp-coin-n"></span><em class="gp-coin-max" hidden>MAX</em><i class="gp-coin-delta"></i></b><i class="gp-spark"></i><em class="gp-wrong" hidden>WRONG WAY</em>'
    extra.querySelector('.gp-coin-icon')!.innerHTML = gpCoinSvg()
    pane.append(extra)
  }
  const meter = pane.querySelector<HTMLElement>('.charge')
  if (meter) meter.hidden = true
  const hint = pane.querySelector<HTMLElement>('.turnhint')
  if (hint) hint.removeAttribute('data-state')
  const prize = pane.querySelector<HTMLElement>('.prize')
  if (prize) {
    prize.hidden = true
    prize.textContent = ''
  }
  set('.place', PLACE[rank - 1] ?? '')
  const lap = Math.max(1, k.lap || 1)
  set('.gp-lap', 'LAP ' + lap + '/' + (race.gp?.laps ?? 3))
  const coins = extra.querySelector<HTMLElement>('.gp-coins')!
  const coinN = extra.querySelector<HTMLElement>('.gp-coin-n')!
  const coinMax = extra.querySelector<HTMLElement>('.gp-coin-max')!
  const deltaEl = extra.querySelector<HTMLElement>('.gp-coin-delta')!
  const prevCoins = lastCoins.get(seat)
  const now = performance.now()
  if (prevCoins !== undefined && k.coins !== prevCoins) {
    const d = k.coins - prevCoins
    coinDelta.set(seat, d)
    if (d > 0) coinPopUntil.set(seat, now + 520)
    else coinLossUntil.set(seat, now + 700)
  }
  lastCoins.set(seat, k.coins)
  if (coinN.textContent !== String(k.coins)) coinN.textContent = String(k.coins)
  coinMax.hidden = k.coins < 10
  coins.classList.toggle('max', k.coins >= 10)
  const popping = now < (coinPopUntil.get(seat) ?? 0)
  const losing = now < (coinLossUntil.get(seat) ?? 0)
  coins.classList.toggle('pop', popping)
  coins.classList.toggle('loss', losing)
  const delta = coinDelta.get(seat) ?? 0
  if (popping || losing) {
    const label = (delta > 0 ? '+' : '') + delta
    if (deltaEl.textContent !== label) deltaEl.textContent = label
    deltaEl.hidden = false
  } else deltaEl.hidden = true
  set(
    '.distance',
    Math.max(
      0,
      Math.round(gpProgress(race, seat) * (race.gp!.laps * race.gp!.lapLength)),
    ) + ' m',
  )
  const slot = ensureSlot(pane)
  const rolling = k.rouletteTicks > 0
  const prevRoll = lastRoll.get(seat) ?? 0
  if (prevRoll > 0 && !rolling) dingUntil.set(seat, now + 480)
  lastRoll.set(seat, k.rouletteTicks)
  const ding = now < (dingUntil.get(seat) ?? 0)
  slot.classList.toggle('rolling', rolling)
  slot.classList.toggle('ding', ding)
  slot.classList.toggle('held', !!k.item && !rolling)
  slot.classList.toggle('empty', !k.item && !rolling)
  const icon = slot.querySelector<HTMLElement>('.gp-item-icon')!
  const name = slot.querySelector<HTMLElement>('.gp-item-name')!
  const useHint = slot.querySelector<HTMLElement>('.gp-item-hint')!
  const pips = slot.querySelector<HTMLElement>('.gp-item-pips')!
  let face = ''
  let title = ''
  let hintText = ''
  let pipN = 0
  if (rolling) {
    face = GP_ROULETTE[Math.floor(now / 70) % GP_ROULETTE.length]
    title = '···'
    hintText = gpItemHint(null, pad, true)
  } else if (k.item) {
    face = k.item
    title = gpItemName(k.item)
    hintText = gpItemHint(k.item, pad)
    pipN = gpItemPips(k.item, k.itemCount)
  } else {
    title = ''
    hintText = ''
  }
  const mark = rolling ? 'roll:' + face : face || 'empty'
  if (icon.dataset.face !== mark) {
    icon.dataset.face = mark
    icon.innerHTML = face ? gpItemSvg(face) : gpEmptyItemSvg()
  }
  if (name.textContent !== title) name.textContent = title
  if (useHint.textContent !== hintText) useHint.textContent = hintText
  paintPips(pips, pipN)
  const spark = extra.querySelector<HTMLElement>('.gp-spark')!
  spark.style.background = SPARK[k.driftTier] || 'transparent'
  spark.hidden = !k.driftOn && k.driftTier <= 0
  const wrong = extra.querySelector<HTMLElement>('.gp-wrong')!
  wrong.hidden = k.wrongWayTicks <= 40
  const bar = pane.querySelector<HTMLElement>('.progress div')
  if (bar)
    bar.style.width =
      Math.max(0, Math.min(100, gpProgress(race, seat) * 100)) + '%'
  if (human && race.gp?.flow === 'race') {
    if (!stored(TEACH_DRIFT) && !k.item && k.rouletteTicks <= 0) {
      remember(TEACH_DRIFT)
      gpCoach(
        pad
          ? 'Hold DRIFT while turning, then release on sparks'
          : 'Hold Space while turning to drift, then release on sparks',
        4600,
      )
    }
    if (k.mode === 'glide' && !stored(TEACH_FLY)) {
      remember(TEACH_FLY)
      gpCoach(
        pad
          ? 'You can fly! Push the stick up to climb, down to dive'
          : 'You can fly! Press ↑ again to climb, ↓ to dive',
        4600,
      )
    }
    if (k.mode === 'swim' && !stored(TEACH_SWIM)) {
      remember(TEACH_SWIM)
      gpCoach(
        pad
          ? 'Stick down swims deeper, up comes back. Follow the gold rings'
          : '↓ swims deeper, ↑ comes back up. Follow the gold rings',
        4600,
      )
    }
    if (!stored(TEACH_ITEM) && k.item && k.rouletteTicks <= 0) {
      remember(TEACH_ITEM)
      gpCoach(gpItemTeach(k.item, pad), 5200)
    }
  }
  showBanner()
  showCoach()
}

export function gpHudCss() {
  if (document.getElementById('gpHudCss')) return
  const style = document.createElement('style')
  style.id = 'gpHudCss'
  style.textContent = `
.gp-pane .prize{display:none!important}
.gp-pane .gp-extra{position:absolute;left:.55em;bottom:.55em;display:flex;gap:.4em;align-items:center;font:800 .92em/1 Barlow,sans-serif;text-shadow:0 1px 2px #041022;z-index:2}
.gp-pane .gp-lap,.gp-pane .gp-coins{background:#0a1e42ee;border:2px solid #ffffffb0;border-radius:.4em;padding:.22em .45em;display:flex;align-items:center;gap:.28em}
.gp-pane .gp-coins{position:relative;min-width:3.4em}
.gp-pane .gp-coin-icon,.gp-pane .gp-coin-icon svg{width:1.15em;height:1.15em;display:block}
.gp-pane .gp-coin-n{font-variant-numeric:tabular-nums;min-width:.7em}
.gp-pane .gp-coin-max{font-style:normal;font-size:.62em;letter-spacing:.06em;color:#ffdc35}
.gp-pane .gp-coin-max[hidden]{display:none}
.gp-pane .gp-coin-delta{position:absolute;left:50%;top:-1.05em;transform:translateX(-50%);font-style:normal;font-size:.78em;color:#ffe56a;text-shadow:0 1px 2px #041022}
.gp-pane .gp-coin-delta[hidden]{display:none}
.gp-pane .gp-coins.pop{animation:gp-coin-pop .5s ease-out}
.gp-pane .gp-coins.loss{animation:gp-coin-loss .7s ease-out;border-color:#ff5a6a;background:#5a1020ee}
.gp-pane .gp-coins.loss .gp-coin-delta{color:#ff8a96}
.gp-pane .gp-coins.max{border-color:#ffdc35}
.gp-pane .gp-spark{width:.85em;height:.85em;border-radius:50%;box-shadow:0 0 8px currentColor;display:inline-block}
.gp-pane .gp-spark[hidden]{display:none}
.gp-pane .gp-wrong{position:absolute;left:50%;top:28%;transform:translateX(-50%);background:#c4122fcc;padding:.25em .6em;border-radius:.35em;font-style:normal;letter-spacing:.08em}
.gp-pane .gp-item{position:absolute;left:.5em;top:2.35em;z-index:2;display:flex;flex-direction:column;align-items:center;gap:.14em;pointer-events:none;text-align:center;max-width:9.2em}
.gp-pane .gp-item-box{position:relative;width:3.85em;height:3.85em;border-radius:.55em;background:#0a1e42f2;border:3px solid #ffdc35;box-shadow:0 .14em #061633,0 0 12px #0006;display:grid;place-items:center}
.gp-pane .gp-item.empty .gp-item-box{border-color:#ffffff66;opacity:.72}
.gp-pane .gp-item.held .gp-item-box{box-shadow:0 .14em #061633,0 0 14px #ffdc3588}
.gp-pane .gp-item.rolling .gp-item-box{border-color:#d7b6ff;animation:gp-roll .28s linear infinite}
.gp-pane .gp-item.ding .gp-item-box{animation:gp-ding .48s ease-out;border-color:#fff6bb;background:#3a2a08f2}
.gp-pane .gp-item-icon,.gp-pane .gp-item-icon svg{width:2.7em;height:2.7em;display:block}
.gp-pane .gp-item-pips{position:absolute;right:-.15em;bottom:-.15em;display:flex;gap:.12em}
.gp-pane .gp-item-pips i{width:.42em;height:.42em;border-radius:50%;background:#ffdc35;border:1px solid #10203f;display:block}
.gp-pane .gp-item-name{font:800 .78em/1.1 Barlow,sans-serif;color:#fff;text-shadow:0 1px 2px #041022;min-height:1em}
.gp-pane .gp-item-hint{font:700 .62em/1.2 Barlow,sans-serif;color:#ffe9a0;text-shadow:0 1px 2px #041022;white-space:pre-line}
#views:not(.players1) .gp-pane .gp-item{top:2.1em;max-width:7.4em}
#views:not(.players1) .gp-pane .gp-item-box{width:2.9em;height:2.9em;border-width:2px}
#views:not(.players1) .gp-pane .gp-item-icon,#views:not(.players1) .gp-pane .gp-item-icon svg{width:2.05em;height:2.05em}
#views:not(.players1) .gp-pane .gp-item-hint{font-size:.54em}
#gpBanner{position:absolute;left:50%;top:18%;transform:translateX(-50%);z-index:4;padding:.35em .9em;background:#0b1d44e8;border:3px solid #ffdc35;border-radius:.5em;font:400 2.1em/1 'Racing Sans One',sans-serif;color:#ffdc35;pointer-events:none}
#gpCoach{position:absolute;left:50%;bottom:14%;transform:translateX(-50%);z-index:5;max-width:min(42em,86vw);padding:.45em .9em;background:#0b1d44f0;border:3px solid #8eb6ff;border-radius:.55em;font:800 clamp(14px,2.2vh,26px)/1.25 Barlow,sans-serif;color:#fff;text-align:center;pointer-events:none}
#gpTune{position:fixed;right:12px;top:12px;z-index:20;width:min(360px,92vw);max-height:92vh;display:flex;flex-direction:column;background:#0c1a38f2;border:2px solid #8eb6ff;border-radius:12px;padding:12px;color:#fff;font:600 13px/1.3 Barlow,sans-serif}
#gpTune header{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
#gpTune .options{overflow:auto;min-height:0;padding-right:6px}
#gpTune summary{cursor:pointer;padding:7px 0;font-size:15px;text-transform:capitalize;border-top:1px solid #ffffff28}
#gpTune [role=status]{color:#95ffdd}
#gpTune h2{margin:0;font:400 22px/1 'Racing Sans One',sans-serif}
#gpTune .help{margin:0 0 8px;padding:8px;background:#10244cee;border-radius:8px;font-weight:600;color:#d7e6ff}
#gpTune .help[hidden]{display:none}
#gpTune .helpBtn{display:block;width:100%;margin:0 0 8px;cursor:pointer;font-weight:800;color:#10203f;background:#ffdc35}
#gpTune label{display:grid;grid-template-columns:1.45fr minmax(60px,1fr) 38px;gap:6px;align-items:center;margin:4px 0}
#gpTune input[type=range]{width:100%;margin:0;accent-color:#ffcf33}
#gpTune .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
#gpTune button{background:#ffcf33;color:#10203f;border:0;border-radius:8px;padding:6px 10px;font-weight:800}
#gpTune textarea{width:100%;min-height:72px;margin-top:6px}
@keyframes gp-roll{0%{filter:brightness(1)}50%{filter:brightness(1.35)}100%{filter:brightness(1)}}
@keyframes gp-ding{0%{transform:scale(1.16);filter:brightness(1.7)}100%{transform:scale(1);filter:none}}
@keyframes gp-coin-pop{0%{transform:scale(1)}40%{transform:scale(1.16)}100%{transform:scale(1)}}
@keyframes gp-coin-loss{0%{transform:translateX(0)}20%{transform:translateX(-3px)}40%{transform:translateX(3px)}100%{transform:translateX(0)}}
@media (prefers-reduced-motion:reduce){
.gp-pane .gp-item.rolling .gp-item-box,.gp-pane .gp-item.ding .gp-item-box,.gp-pane .gp-coins.pop,.gp-pane .gp-coins.loss{animation:none}
}
`
  document.head.append(style)
}
