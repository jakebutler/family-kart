import {
  gpCoinSvg,
  gpEmptyItemSvg,
  gpItemHint,
  gpItemName,
  gpItemSvg,
  gpItemTeach,
  BATTLE_ROULETTE,
  GP_ROULETTE,
} from '../../packages/contracts/gp-items'
import { colors, el, names } from '../../packages/contracts'
import { crew } from '../../packages/contracts/crew'
import { portrait } from '../../packages/contracts/faces'
import { createHints, locked, type Hint } from '../../packages/gp/hints'
import { gpTrack } from '../../packages/gp/session'
import { STUNT } from '../../packages/gp/strikes'
import { GP_ITEMS, type GpKart } from '../../packages/gp/types'
import type { Race } from '../../packages/sim'
import { arena } from '../../packages/battle/session'
import { padlock, sticker } from '../shared/stickers'
import { gpApi, gpKart, gpMustBrake, gpProgress } from './gp-host'

const PLACE = ['1st', '2nd', '3rd', '4th']
const TEACH_ITEM = 'kart:gpTaughtItem'
const TEACH_BRAKE = 'kart:gpTaughtBrake'
const TEACH_FLY = 'kart:gpTaughtFly'
const TEACH_SWIM = 'kart:gpTaughtSwim'
const TEACH_START = 'kart:gpTaughtStart'
/** What the coach says when one of these first runs ahead of a driver. */
const FRIENDS: Record<string, string> = {
  runner: 'Catch up with Bigfoot! His stars make you faster',
}

let bannerUntil = 0
let bannerText = ''
let bannerFrom = 0
let bannerLow = false
let coachUntil = 0
let coachText = ''
/** Whose pane the coach talks in, or -1 for the whole room. */
let coachSeat = -1
const lastCoins = new Map<number, number>()
const lastRoll = new Map<number, number>()
const dingUntil = new Map<number, number>()
const coinPopUntil = new Map<number, number>()
const coinLossUntil = new Map<number, number>()
const coinDelta = new Map<number, number>()

type Note = { text: string; tone: 'good' | 'bad'; face?: string; until: number }
const notes = new Map<number, Note>()
export const seatName = (seat: number) => names[seat] ?? 'a rival'

const CHEERS: Record<number, string> = {
  [STUNT.launch]: 'Big air!',
  [STUNT.spring]: 'Boing!',
  [STUNT.escort]: 'Great company!',
  [STUNT.under]: 'Under it! So close!',
}
const hazard = (id: number) => gpTrack()?.hazards.find((h) => h.id === id)

/** A short line for one driver. */
export function gpSay(
  seat: number,
  tone: Note['tone'],
  text: string,
  face?: string,
) {
  notes.set(seat, { text, tone, face, until: performance.now() + 1900 })
}

/** Turns this step's hits and corners into a short line for each driver. */
export function gpNotes(race: Race) {
  const say = gpSay
  for (const e of race.gp?.events ?? []) {
    if (e.kind === 'struck') {
      const item = GP_ITEMS[e.b]
      if (e.a === e.seat) say(e.seat, 'bad', 'Hit by your own ' + item, item)
      else {
        say(e.seat, 'bad', 'Hit by ' + seatName(e.a), item)
        say(e.a, 'good', 'You got ' + seatName(e.seat) + '!', item)
      }
    } else if (e.kind === 'corner') say(e.seat, 'good', 'Clean corner!')
    else if (e.kind === 'stunt')
      say(e.seat, 'good', hazard(e.b)?.cheer ?? CHEERS[e.a] ?? 'Nice!')
    else if (e.kind === 'crash' || e.kind === 'snatch') {
      const ouch = hazard(e.b)?.ouch
      if (ouch) say(e.seat, 'bad', ouch)
    } else if (e.kind === 'wide') say(e.seat, 'bad', 'Too fast! Brake earlier')
    else if (e.kind === 'pop') say(e.seat, 'good', 'Blocked!', 'bubble')
    else if (e.kind === 'ring' && e.a > 1)
      say(e.seat, 'good', e.a + ' rings in a row!')
    else if (e.kind === 'leap' && gpKart(race, e.seat)?.carry)
      say(e.seat, 'good', 'The salmon drives!', 'salmon')
    else if (e.kind === 'goal') say(e.seat, 'good', 'GOAL!')
    else if (e.kind === 'save') say(e.seat, 'bad', 'Saved! So close!')
    else if (
      e.kind === 'flipper' ||
      (e.kind === 'bumper' && hazard(e.b)?.cheer)
    )
      say(e.seat, 'good', hazard(e.b)?.cheer ?? 'Flip!')
    else if (e.kind === 'float' && e.a >= 12)
      say(e.seat, 'good', (e.a / 10).toFixed(1) + ' s in the air!')
    else if (e.kind === 'debris') {
      const ride = gpTrack()?.rides?.[e.a]
      const thing =
        ride?.kind === 'cannon'
          ? ride.debris?.[e.b < 0 ? -1 - e.b : e.b]
          : undefined
      if (thing && e.b < 0) say(e.seat, 'good', thing.cheer ?? 'So close!')
      else if (thing?.ouch) say(e.seat, 'bad', thing.ouch)
    } else if (e.kind === 'shrink') say(e.seat, 'good', 'Toy size!')
    else if (e.kind === 'grow') say(e.seat, 'good', 'Full size again!')
  }
}

/** The item closing in on this driver, if there is one. */
function incoming(race: Race, seat: number) {
  const k = gpKart(race, seat)
  if (!k) return ''
  for (const p of race.gp!.projectiles) {
    if (!p.live || p.kind === 'peel' || p.bounce < 0 || p.owner === seat)
      continue
    if (p.target !== seat) continue
    const reach = p.kind === 'jay' ? 90 : 45
    if (Math.hypot(p.x - k.x, p.z - k.z) < reach) return p.kind
  }
  return ''
}

export function gpAlerts(race: Race, seat: number, pane: HTMLElement) {
  let box = pane.querySelector<HTMLElement>('.gp-alerts')
  if (!box) {
    box = document.createElement('div')
    box.className = 'gp-alerts'
    box.innerHTML =
      '<b class="gp-brake" hidden>Brake!</b><b class="gp-danger" hidden><i></i><span></span></b><b class="gp-note" hidden><i></i><span></span></b>'
    pane.append(box)
  }
  const [brake, danger, note] = box.children as unknown as HTMLElement[]
  brake.hidden = !gpMustBrake(race, seat)
  const threat = race.gp?.flow === 'race' ? incoming(race, seat) : ''
  danger.hidden = !threat
  if (threat && danger.dataset.face !== threat) {
    danger.dataset.face = threat
    danger.children[0].innerHTML = gpItemSvg(threat)
    danger.children[1].textContent = gpItemName(threat) + ' incoming!'
  }
  const line = notes.get(seat)
  const live = !!line && performance.now() < line.until
  note.hidden = !live
  const key = live ? line.text + line.tone + line.face : ''
  if (live && note.dataset.key !== key) {
    note.dataset.key = key
    note.className = 'gp-note ' + line.tone
    note.children[0].innerHTML = line.face ? gpItemSvg(line.face) : ''
    note.children[1].textContent = line.text
  }
}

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

/** Whose item the current tip describes. Using the item ends the tip. */
let taught = -1

export function gpHudReset() {
  document.getElementById('gpRoute')?.remove()
  lastCoins.clear()
  lastRoll.clear()
  dingUntil.clear()
  coinPopUntil.clear()
  coinLossUntil.clear()
  coinDelta.clear()
  notes.clear()
  latest.clear()
  coachUntil = bannerUntil = 0
}

/** Big words for everybody. `low` leaves the sky to what bursts there. */
export function gpBanner(
  text: string,
  ms = 1400,
  { low = false, wait = 0 } = {},
) {
  bannerText = text
  bannerLow = low
  bannerFrom = performance.now() + wait
  bannerUntil = bannerFrom + ms
}

export function gpCoach(text: string, ms = 4200, seat = -1) {
  taught = -1
  coachSeat = seat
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
  const now = performance.now()
  const live = now >= bannerFrom && now < bannerUntil
  banner.classList.toggle('low', bannerLow)
  banner.hidden = !live
  if (!live) return
  const { clientWidth: wide } = el('game')
  const mark = bannerText + wide
  if (banner.dataset.mark === mark) return
  banner.dataset.mark = mark
  banner.textContent = bannerText
  // Long names shrink until they fit, with some air on both sides.
  banner.style.fontSize = ''
  const room = (wide * 0.88) / banner.offsetWidth
  if (room < 1)
    banner.style.fontSize =
      parseFloat(getComputedStyle(banner).fontSize) * room + 'px'
}

/** Nobody speaks into the results. */
export function gpHush() {
  bannerUntil = coachUntil = 0
  for (const id of ['gpBanner', 'gpCoach'])
    document.getElementById(id)?.setAttribute('hidden', '')
}

function showCoach() {
  let coach = document.getElementById('gpCoach')
  if (!coach) {
    coach = document.createElement('div')
    coach.id = 'gpCoach'
  }
  // With several panes it stands in the one that it talks to.
  const pane =
    document.querySelectorAll('#views .pane').length > 1 &&
    document.getElementById('pane' + coachSeat)
  const home = pane || el('game')
  if (coach.parentElement !== home) home.append(coach)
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
    '<div class="gp-item-box"><i class="gp-item-icon"></i>' +
    padlock +
    '</div><b class="gp-item-name"></b><span class="gp-item-hint"></span>'
  pane.append(slot)
  return slot
}

/** Explains the first item that a family gets, once. */
export function gpTeachItem(k: GpKart, pad: boolean) {
  const { seat } = k
  if (!stored(TEACH_ITEM) && k.item && k.rouletteTicks <= 0) {
    remember(TEACH_ITEM)
    gpCoach(gpItemTeach(k.item, pad), 5200, seat)
    taught = seat
  } else if (taught === seat && !k.item) coachUntil = 0
}

/** Tells one driver something for the first time that it matters. */
export function gpTeachOnce(
  key: string,
  text: string,
  ms = 5200,
  seat?: number,
) {
  if (stored(key)) return
  remember(key)
  gpCoach(text, ms, seat)
}

function teachFriend(race: Race, k: GpKart) {
  const { gp } = race
  const track = gpTrack()
  const look = track?.hazards.find((h) => h.look && FRIENDS[h.look])?.look
  const key = `kart:gpTaught:${look}`
  if (!gp || !track || !look || stored(key)) return
  const lap = track.lapLength
  const poses =
    gpApi()?.hazardPoseLap(
      track,
      race.tick,
      gp.hazards !== false,
      gp.leaderLap,
      gp.klass,
    ) ?? []
  for (const p of poses) {
    if (p.look !== look || !p.active) continue
    const ahead = (p.s - k.wrapS + lap) % lap
    if (ahead > 3 && ahead < 60) gpTeachOnce(key, FRIENDS[look], 4600, k.seat)
  }
}

/** Whoever works the gas can fly off the line. Told until it has worked. */
function teachStart(race: Race, k: GpKart, pad: boolean) {
  const gp = race.gp
  if (!gp || gp.autoGas?.[k.seat]) return
  if (k.rocket >= 2) remember(TEACH_START)
  else if (
    gp.flow === 'countdown' &&
    gp.countdownTick < 60 &&
    !stored(TEACH_START)
  )
    gpCoach(`Wait for it… ${pad ? 'GAS' : '↑'} on 2 gives you a flying start!`)
}

// Kept for the evening: nobody is told twice.
const hints = createHints()
const latest = new Map<number, Hint | null>()
function newWay(race: Race, seat: number) {
  const hint = hints.at(race, seat)
  latest.set(seat, hint)
  return hint
}
/** The hint that a pane shows now, for the phone of the same driver. */
export const hintOf = (seat: number) => latest.get(seat) ?? null
export const itemLocked = (race: Race, seat: number) => {
  const track = gpTrack()
  const k = gpKart(race, seat)
  return !!track && !!k && race.gp?.flow === 'race' && locked(track, k)
}

function showSticker(pane: HTMLElement, hint: Hint | null) {
  let home = pane.querySelector<HTMLElement>('.gp-sticker')
  if (!hint && !home) return
  if (!home) {
    home = document.createElement('div')
    home.className = 'gp-sticker'
    pane.append(home)
  }
  const key = hint?.key ?? ''
  if (home.dataset.key === key) return
  home.dataset.key = key
  home.innerHTML = hint ? sticker(hint.kind, hint.words) : ''
}

/** What the driver holds, with the roulette. `count`: if there are several. */
export function gpItemSlot(k: GpKart, pane: HTMLElement, count = 1) {
  const { seat } = k
  const now = performance.now()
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
  let face = ''
  let title = ''
  let hintText = ''
  if (rolling) {
    const reel = arena() ? BATTLE_ROULETTE : GP_ROULETTE
    face = reel[Math.floor(now / 70) % reel.length]
    title = '···'
    hintText = gpItemHint(null, true)
  } else if (k.item) {
    face = k.item
    title = gpItemName(k.item)
    hintText = gpItemHint(k.item)
  } else {
    title = ''
    hintText = ''
  }
  const many = rolling || !face || count < 2 ? '' : 'x' + count
  const mark = rolling ? 'roll:' + face : (face || 'empty') + many
  if (icon.dataset.face !== mark) {
    icon.dataset.face = mark
    icon.innerHTML = many
      ? gpItemSvg(face).repeat(count)
      : face
        ? gpItemSvg(face)
        : gpEmptyItemSvg()
  }
  if (name.textContent !== title) name.textContent = title
  if (useHint.textContent !== hintText) useHint.textContent = hintText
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
  // Whoever is through has nothing left to press.
  const driver = race.karts.find((o) => o.seat === seat)
  const through = !race.battle && (driver?.finish ?? null) !== null
  pane.classList.toggle('through', through)
  if (through && taught === seat) coachUntil = 0
  let extra = pane.querySelector<HTMLElement>('.gp-extra')
  if (!extra) {
    extra = document.createElement('div')
    extra.className = 'gp-extra'
    extra.innerHTML =
      '<b class="gp-lap"></b><b class="gp-coins"><i class="gp-coin-icon"></i><span class="gp-coin-n"></span><em class="gp-coin-max" hidden>MAX</em><i class="gp-coin-delta"></i></b><em class="gp-wrong" hidden>Turn round!</em>'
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
  const spot = pane.querySelector<HTMLElement>('.place')
  if (spot && spot.dataset.rank !== String(rank)) {
    const was = Number(spot.dataset.rank ?? rank)
    spot.dataset.rank = String(rank)
    spot.textContent = PLACE[rank - 1] ?? ''
    // The number jumps up for a place won, and only sinks for one lost.
    spot.classList.remove('up', 'down')
    void spot.offsetWidth
    if (was !== rank) spot.classList.add(rank < was ? 'up' : 'down')
  }
  const lap = Math.max(1, k.lap || 1)
  const laps = race.gp?.laps ?? 3
  set('.gp-lap', 'Lap ' + Math.min(lap, laps) + '/' + laps)
  extra.querySelector('.gp-lap')!.classList.toggle('last', lap >= laps)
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
  gpItemSlot(k, pane)
  pane
    .querySelector('.gp-item')!
    .classList.toggle('locked', !!k.item && itemLocked(race, seat))
  const wrong = extra.querySelector<HTMLElement>('.gp-wrong')!
  wrong.hidden = k.wrongWayTicks <= 40
  const bar = pane.querySelector<HTMLElement>('.progress div')
  if (bar)
    bar.style.width =
      Math.max(0, Math.min(100, gpProgress(race, seat) * 100)) + '%'
  if (human) {
    teachStart(race, k, pad)
    gpAlerts(race, seat, pane)
    showSticker(pane, newWay(race, seat))
  }
  if (human && race.gp?.flow === 'race') {
    if (gpMustBrake(race, seat) && !stored(TEACH_BRAKE)) {
      remember(TEACH_BRAKE)
      gpCoach(
        (pad ? 'Tap BRAKE' : 'Tap ↓') +
          ' before a tight bend. A clean corner gives you a boost',
        5200,
        seat,
      )
    }
    if (k.mode === 'glide' && !stored(TEACH_FLY)) {
      remember(TEACH_FLY)
      gpCoach(
        pad
          ? 'You can fly! Push the stick up to climb, down to dive'
          : 'You can fly! Press ↑ again to climb, ↓ to dive',
        4600,
        seat,
      )
    }
    if (k.mode === 'swim' && !stored(TEACH_SWIM)) {
      remember(TEACH_SWIM)
      gpCoach(
        pad
          ? 'Stick down swims deeper, up comes back. Follow the gold rings'
          : '↓ swims deeper, ↑ comes back up. Follow the gold rings',
        4600,
        seat,
      )
    }
    if (!through) {
      teachFriend(race, k)
      gpTeachItem(k, pad)
    }
  }
  gpSigns(race)
}

/** How far everybody is, on one string of lights from the start to the flag. */
export function gpRoute(race: Race) {
  let rope = document.getElementById('gpRoute')
  const wanted = !!race.gp && !race.battle && race.karts.length > 1
  if (!wanted) return rope?.remove()
  if (!rope) {
    rope = document.createElement('div')
    rope.id = 'gpRoute'
    rope.setAttribute('aria-hidden', 'true')
    rope.innerHTML = '<b></b>'
    el('game').append(rope)
  }
  const cast = race.karts.map((k) => k.seat + ':' + crew[k.seat]).join()
  if (rope.dataset.cast !== cast) {
    rope.dataset.cast = cast
    const laps = race.gp!.laps
    rope.innerHTML =
      Array.from(
        { length: laps - 1 },
        (_, i) => `<u style="left:${((i + 1) / laps) * 100}%"></u>`,
      ).join('') +
      '<b></b>' +
      race.karts
        .map(
          ({ seat }) =>
            `<i data-seat="${seat}" style="--c:${colors[seat]}">${portrait(seat)}</i>`,
        )
        .join('')
  }
  const order = rankings(race)
  for (const face of rope.querySelectorAll<HTMLElement>('i')) {
    const seat = Number(face.dataset.seat)
    const u = Math.max(0, Math.min(1, gpProgress(race, seat)))
    const left = (u * 100).toFixed(1) + '%'
    if (face.style.left !== left) face.style.left = left
    const z = String(9 - order.indexOf(seat))
    if (face.style.zIndex !== z) face.style.zIndex = z
  }
}
const rankings = (race: Race) =>
  race.karts
    .map((k) => k.seat)
    .sort((a, b) => gpProgress(race, b) - gpProgress(race, a))

/** The lines across the whole picture. */
export function gpSigns(race?: Race) {
  if (race) gpRoute(race)
  showBanner()
  showCoach()
}

export function gpHudCss() {
  if (document.getElementById('gpHudCss')) return
  const style = document.createElement('style')
  style.id = 'gpHudCss'
  style.textContent = `
.gp-pane .prize{display:none!important}
.gp-pane .flag{border-radius:.5em .4em .55em .38em;transform:none;box-shadow:inset 0 0 0 .1em rgba(255,243,220,.55),0 .12em 0 rgba(20,4,20,.45);font-weight:900}
#views .gp-pane .place:not(.bt-lives,.trial-rival){left:auto;right:.28em;top:auto;bottom:.18em;padding:0;background:none;box-shadow:none;font:900 3.6em/.9 var(--type);color:var(--cream);-webkit-text-stroke:.16em var(--ink);paint-order:stroke fill;filter:drop-shadow(0 .05em 0 rgba(20,4,20,.55))}
#views .gp-pane .place[data-rank='1']:not(.bt-lives,.trial-rival){color:var(--gold)}
.gp-pane.through :is(.gp-item,.gp-alerts){display:none}
.gp-pane.through .over{top:17%;font-size:1.7em}
#views:is(.players3,.players4) .gp-pane.through .over{top:14%;font-size:1.2em}
#game:has(#gpBanner:not([hidden],.low)) .players1 .bt-pane :is(.over,.gp-alerts){visibility:hidden}
body[data-phase='countdown'] #views .gp-pane .place:not(.bt-lives,.trial-rival){visibility:hidden}
.pane>#gpCoach{top:9%;bottom:auto;max-width:56%;font-size:clamp(13px,2.1vh,27px)}
.gp-pane .place.up{animation:gp-place-up .5s var(--spring)}
.gp-pane .place.down{animation:gp-place-down .4s ease-out}
.gp-pane .distance{display:none}
.gp-pane .gp-extra{position:absolute;left:.55em;bottom:.6em;display:flex;gap:.45em;align-items:center;font:900 1em/1 var(--type);z-index:2}
.gp-pane .gp-lap,.gp-pane .gp-coins{color:var(--cream);background:rgba(43,23,51,.82);box-shadow:inset 0 0 0 .1em rgba(255,243,220,.42),0 .12em 0 rgba(20,4,20,.45);border-radius:.6em .48em .66em .44em;padding:.34em .6em .24em;display:flex;align-items:center;gap:.28em}
.gp-pane .gp-lap.last{color:var(--ink);background:var(--gold)}
.gp-pane .gp-coins{position:relative;min-width:3.2em}
.gp-pane .gp-coin-icon,.gp-pane .gp-coin-icon svg{width:1.15em;height:1.15em;display:block;margin-top:-.04em}
.gp-pane .gp-coin-n{font-variant-numeric:tabular-nums;min-width:.7em}
.gp-pane .gp-coin-max{font-style:normal;font-size:.62em;color:var(--gold)}
.gp-pane .gp-coin-max[hidden]{display:none}
.gp-pane .gp-coin-delta{position:absolute;left:50%;top:-1.05em;transform:translateX(-50%);font-style:normal;font-size:.9em;color:var(--gold);-webkit-text-stroke:.16em var(--ink);paint-order:stroke fill}
.gp-pane .gp-coin-delta[hidden]{display:none}
.gp-pane .gp-coins.pop{animation:gp-coin-pop .5s ease-out}
.gp-pane .gp-coins.loss{animation:gp-coin-loss .7s ease-out;background:var(--cranberry-deep)}
.gp-pane .gp-coins.loss .gp-coin-delta{color:#ffb3b0}
.gp-pane .gp-coins.max{box-shadow:inset 0 0 0 .12em var(--gold),0 .12em 0 rgba(20,4,20,.45)}
.gp-pane .gp-wrong,.gp-pane .gp-alerts b{color:var(--cream);background:rgba(43,23,51,.88);box-shadow:inset 0 0 0 .1em rgba(255,243,220,.5),0 .14em 0 rgba(20,4,20,.5);border-radius:.6em .48em .66em .44em}
.gp-pane .gp-wrong{position:absolute;left:50%;top:30%;transform:translateX(-50%);background:var(--cranberry);padding:.34em .8em .22em;font:900 1.7em/1 var(--type);font-style:normal;animation:gp-wrong .36s linear infinite alternate}
.gp-pane .gp-item{position:absolute;left:.5em;top:2.35em;z-index:2;display:flex;flex-direction:column;align-items:center;gap:.14em;pointer-events:none;text-align:center;max-width:9.2em}
.gp-pane .gp-item-box{position:relative;width:3.85em;height:3.85em;border-radius:1em .8em 1.1em .75em;background:rgba(43,23,51,.82);border:.14em dashed rgba(255,243,220,.75);box-shadow:0 .16em 0 rgba(20,4,20,.5);display:grid;place-items:center}
.gp-pane .gp-item.empty .gp-item-box{border-color:rgba(255,243,220,.4);opacity:.7}
.gp-pane .gp-item.held .gp-item-box{background:var(--cream);border-color:var(--cranberry);box-shadow:0 .16em 0 rgba(20,4,20,.5),0 0 1em rgba(255,191,46,.65)}
.gp-pane .gp-item.rolling .gp-item-box{border-color:var(--gold);animation:gp-roll .28s linear infinite}
.gp-pane .gp-item.ding .gp-item-box{animation:gp-ding .48s var(--spring)}
.gp-pane .gp-item-icon,.gp-pane .gp-item-icon svg{width:2.7em;height:2.7em;display:block}
.gp-pane .gp-item-box .padlock{display:none;position:absolute;right:-.5em;bottom:-.45em;width:1.7em;height:1.7em}
.gp-pane .gp-item.locked .padlock{display:block}
.gp-pane .gp-item.locked .gp-item-icon{opacity:.45}
.gp-pane .gp-sticker{position:absolute;left:50%;top:20%;transform:translateX(-50%);z-index:4;font-size:1.25em}
#views:not(.players1) .gp-pane .gp-sticker{top:12%;font-size:1em}
.gp-pane .gp-item-name{font:900 .86em/1.1 var(--type);color:var(--cream);-webkit-text-stroke:.2em var(--ink);paint-order:stroke fill;min-height:1em}
.gp-pane .gp-item-hint{font:700 .66em/1.2 var(--type);color:#ffe3a0;-webkit-text-stroke:.2em var(--ink);paint-order:stroke fill;white-space:pre-line}
#views:not(.players1) .gp-pane .gp-item{top:2.1em;max-width:7.4em}
#views:not(.players1) .gp-pane .gp-item-box{width:2.9em;height:2.9em}
#views:not(.players1) .gp-pane .gp-item-icon,#views:not(.players1) .gp-pane .gp-item-icon svg{width:2.05em;height:2.05em}
#views:not(.players1) .gp-pane .gp-item-hint{font-size:.58em}
.gp-pane .gp-alerts{position:absolute;left:50%;top:24%;transform:translateX(-50%);z-index:3;display:flex;flex-direction:column;align-items:center;gap:.35em;pointer-events:none;white-space:nowrap}
.gp-pane .gp-alerts b{display:flex;align-items:center;gap:.35em;padding:.42em .8em .3em;font:900 1.1em/1 var(--type)}
.gp-pane .gp-alerts b[hidden]{display:none}
.gp-pane .gp-alerts{width:94%}
.gp-pane .gp-alerts .gp-note{max-width:74%;white-space:normal;text-wrap:balance;text-align:center;line-height:1.1}
.gp-pane .gp-alerts i:empty{display:none}
.gp-pane .gp-alerts i svg{width:1.5em;height:1.5em;display:block;margin-top:-.1em}
.gp-pane .gp-alerts .gp-brake{background:var(--cranberry);font-size:1.6em}
.gp-pane .gp-alerts .gp-danger{background:var(--cranberry);animation:gp-danger .36s linear infinite alternate}
.gp-pane .gp-alerts .gp-note.good{color:var(--ink);background:var(--gold);animation:gp-note .34s var(--spring)}
.gp-pane .gp-alerts .gp-note.bad{background:var(--cranberry-deep);animation:gp-note .34s var(--spring)}
@keyframes gp-note{from{transform:scale(.3) rotate(-8deg);opacity:0}}
@keyframes gp-danger{from{transform:scale(1)}to{transform:scale(1.07)}}
@keyframes gp-wrong{from{transform:translateX(-50%) scale(1)}to{transform:translateX(-50%) scale(1.08)}}
@keyframes gp-place-up{0%{transform:translateY(60%) scale(.6)}60%{transform:scale(1.3) rotate(-6deg)}}
@keyframes gp-place-down{0%{transform:translateY(-40%) scale(.85)}}
#gpRoute{position:absolute;left:50%;top:7.2vh;width:calc(46*var(--s));height:calc(.7*var(--s));transform:translateX(-50%);z-index:3;pointer-events:none;background:repeating-linear-gradient(115deg,var(--cream) 0 calc(1.1*var(--s)),var(--cranberry) calc(1.1*var(--s)) calc(2.2*var(--s)));border-radius:9em;box-shadow:0 0 0 calc(.25*var(--s)) rgba(43,23,51,.75)}
#views:is(.players3,.players4)~#gpRoute{top:50%;translate:0 -50%}
#gpRoute b{position:absolute;left:100%;top:50%;width:calc(2.2*var(--s));height:calc(2.2*var(--s));translate:-30% -50%;border-radius:.3em;background:conic-gradient(#fff 25%,var(--ink) 0 50%,#fff 0 75%,var(--ink) 0) 0 0/50% 50%;box-shadow:0 0 0 calc(.25*var(--s)) var(--cream)}
#gpRoute u{position:absolute;top:50%;width:calc(.5*var(--s));height:calc(1.6*var(--s));translate:-50% -50%;border-radius:9em;background:var(--gold)}
#gpRoute i{position:absolute;top:50%;width:calc(3.5*var(--s));height:calc(3.5*var(--s));translate:-50% -50%;border-radius:50%;background:var(--c);box-shadow:0 0 0 calc(.28*var(--s)) var(--cream),0 calc(.3*var(--s)) calc(.6*var(--s)) rgba(20,4,20,.6);transition:left .3s linear}
#gpRoute i svg{display:block;width:100%;height:100%;border-radius:50%}
#gpBanner{position:absolute;left:50%;top:15%;transform:translateX(-50%) rotate(-2deg);z-index:4;font:900 calc(9*var(--s))/1 var(--type);white-space:nowrap;color:var(--gold);-webkit-text-stroke:.16em var(--cranberry-deep);paint-order:stroke fill;filter:drop-shadow(0 .06em 0 #4b0716);pointer-events:none;animation:gp-banner .42s var(--spring)}
#gpBanner.low{top:auto;bottom:13%}
#gpBanner[hidden]{display:none}
@keyframes gp-banner{from{transform:translateX(-50%) rotate(-14deg) scale(.2);opacity:0}}
#gpCoach{position:absolute;left:50%;bottom:12%;transform:translateX(-50%);z-index:5;max-width:min(42em,86vw);padding:.6em 1.2em .45em;background:var(--cream);border-radius:.9em .7em 1em .65em;box-shadow:0 .2em 0 rgba(43,12,34,.55),0 .7em 1.2em rgba(20,4,20,.4);font:900 clamp(16px,2.7vh,34px)/1.2 var(--type);color:var(--ink);text-align:center;pointer-events:none}
#gpTune{position:fixed;right:12px;top:12px;z-index:20;width:min(360px,92vw);max-height:92vh;display:flex;flex-direction:column;background:#0c1a38f2;border:2px solid #8eb6ff;border-radius:12px;padding:12px;color:#fff;font:600 13px/1.3 var(--type)}
#gpTune header{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
#gpTune .options{overflow:auto;min-height:0;padding-right:6px}
#gpTune summary{cursor:pointer;padding:7px 0;font-size:15px;text-transform:capitalize;border-top:1px solid #ffffff28}
#gpTune [role=status]{color:#95ffdd}
#gpTune h2{margin:0;font:400 22px/1 var(--type)}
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
#gpBanner,.gp-pane .place,.gp-pane .gp-wrong,.gp-pane .gp-alerts .gp-note.good,.gp-pane .gp-alerts .gp-note.bad{animation:none!important}
.gp-pane .gp-danger,.gp-pane .gp-item.rolling .gp-item-box,.gp-pane .gp-item.ding .gp-item-box,.gp-pane .gp-coins.pop,.gp-pane .gp-coins.loss{animation:none}
}
`
  document.head.append(style)
}
