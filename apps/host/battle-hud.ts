import {
  battlePlace,
  battleOrder,
  CAUSES,
  DREAD,
  prank,
  Radar,
  radarOf,
  refuge,
  secondsLeft,
  standing,
  START_BALLOONS,
  type Cause,
} from '../../packages/battle'
import { crew } from '../../packages/contracts/crew'
import { gpItemSvg } from '../../packages/contracts/gp-items'
import type { Input } from '../../packages/contracts'
import type { Race } from '../../packages/sim'
import { colorOf } from '../../packages/view/battle/colors'
import type { Spots } from '../../packages/view/battle/spots'
import { Aims } from '../shared/battle-aims'
import { gpKart } from './gp-host'
import {
  gpAlerts,
  gpBanner,
  gpItemSlot,
  gpSay,
  gpSigns,
  gpTeachOnce,
  seatName,
} from './gp-hud'

const PLACE = ['1st', '2nd', '3rd', '4th']
/** Where nobody did it but the place itself. */
const OUCH: Partial<Record<Cause, string>> = {
  paw: 'Swatted by Jojo!',
  dark: 'Out of the light too long!',
}
/** Which picture goes with a pop. */
const FACE: Partial<Record<Cause, string>> = {
  bouncer: 'bouncer',
  seeker: 'seeker',
  peel: 'peel',
  horn: 'horn',
  star: 'star',
  ram: 'mushroom',
}

/** The colours of the balloons of each seat. */
export const balloonColors = (race: Race) => {
  const looks = race.looks ?? crew
  return [0, 1, 2, 3].map((seat) => colorOf(looks[seat]))
}

/** Seconds until somebody who is out can drop the next peel. */
export const prankIn = (race: Race, seat: number) => {
  const d = race.battle?.drivers[seat]
  return d && d.out >= 0 ? Math.ceil(d.prank / 60) : 0
}

const braked = [false, false, false, false]
/** Until when somebody who pressed ITEM still waits for the peel to fall. */
const wish = [0, 0, 0, 0]
/**
 * What somebody without balloons does with the buttons: ITEM drops a peel in
 * front of whoever is on the picture. True if it is time for another driver.
 */
export function battleOut(race: Race, seat: number, input: Input) {
  const was = braked[seat]
  braked[seat] = input.brake
  if (standing(race, seat)) {
    wish[seat] = 0
    return false
  }
  const { tick } = race
  if (input.use) wish[seat] = tick + 80
  if (wish[seat] > tick && wish[seat] <= tick + 80) {
    const seen = race.focus?.[seat] ?? -1
    const leader = battleOrder(race)[0].seat
    if (prank(race, seat, standing(race, seen) ? seen : leader)) wish[seat] = 0
  }
  return input.brake && !was
}

const BURST =
  '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 1l3.400 8.200L27 4.800l-2 8.200 6.500 3-6.500 3.200 2 8-7.600-4.400L16 31l-3.400-8.200L5 27.200l2-8L.5 16 7 13 5 4.800l7.600 4.400z" fill="#ffd21f" stroke="#fff" stroke-width="1.500"/></svg>'
const BALLOON =
  '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 1c6 0 10 4.600 10 10.500S16.500 23 12.900 24.200L14.500 27h-5l1.600-2.800C7.500 23 2 17.400 2 11.500S6 1 12 1z" fill="currentColor" stroke="#fff" stroke-width="1.700"/><path d="M6.500 9.500C7 6.600 8.900 5 11 4.600" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/></svg>'
/** A row of balloons, for the picture on the TV and the results. */
export const balloonRow = (count: number, color: string) =>
  `<span class="bt-row" style="color:${color}">${BALLOON.repeat(count)}</span>`

type Line = { html: string; until: number }
let feed: Line[] = []
let told = 0
/** Adds a pop to the list that everybody can read: who, with what, whom. */
function tell(race: Race, seat: number, by: number, cause: Cause) {
  const colors = balloonColors(race)
  const name = (s: number) => `<b style="color:${colors[s]}">${seatName(s)}</b>`
  const who =
    by >= 0 && by !== seat
      ? name(by)
      : `<b>${cause === 'paw' ? 'Jojo' : cause === 'dark' ? 'The dark' : 'Oops'}</b>`
  const face = FACE[cause]
  const left = race.battle!.drivers[seat].balloons
  const html =
    who +
    `<i>${face ? gpItemSvg(face) : BURST}</i>` +
    name(seat) +
    (left ? balloonRow(1, colors[seat]) + `<b>${left}</b>` : '<em>OUT</em>')
  feed = [...feed.slice(-2), { html, until: performance.now() + 4200 }]
  told++
}

const crowned = new WeakSet<Race>()
/** Says what just happened to whom. */
export function battleNotes(race: Race) {
  const st = race.battle
  if (!st) return
  const events = race.gp?.events ?? []
  if (race.gp?.flow === 'finish' && !crowned.has(race)) {
    crowned.add(race)
    // First the burst, then the name.
    if (st.winners?.length === 1)
      gpBanner(seatName(st.winners[0]) + ' WINS!', 4000, {
        low: true,
        wait: 900,
      })
  }
  // The last pop has the stage for itself.
  const banner = race.gp?.flow === 'race' ? gpBanner : () => {}
  // What follows from a pop is said instead of the pop itself.
  const [pops, rest] = [
    events.filter((e) => e.kind === 'balloon'),
    events.filter((e) => e.kind !== 'balloon'),
  ]
  for (const e of [...pops, ...rest]) {
    const { seat, a, b } = e
    if (e.kind === 'balloon') {
      const cause = CAUSES[b]
      if (cause === 'left') continue
      tell(race, seat, a, cause)
      if (a >= 0 && a !== seat) {
        gpSay(seat, 'bad', seatName(a) + ' popped you!', FACE[cause])
        gpSay(a, 'good', 'Pop! You got ' + seatName(seat) + '!', FACE[cause])
      } else
        gpSay(
          seat,
          'bad',
          OUCH[cause] ?? (a === seat ? 'Your own shell!' : 'Pop!'),
          a === seat ? FACE[cause] : undefined,
        )
    } else if (e.kind === 'steal') {
      if (b) gpSay(seat, 'good', 'Comeback! One balloon back!')
      else {
        gpSay(seat, 'good', 'You stole a balloon from ' + seatName(a) + '!')
        gpSay(a, 'bad', seatName(seat) + ' stole a balloon!')
      }
    } else if (e.kind === 'phew') {
      gpSay(seat, 'good', 'Phew! Your last balloon held!')
      if (a >= 0 && a !== seat)
        gpSay(a, 'bad', seatName(seat) + "'s balloon held! Try again!")
    } else if (e.kind === 'revenge')
      gpSay(seat, 'good', 'Revenge on ' + seatName(a) + '!')
    else if (e.kind === 'lastOne')
      gpSay(
        seat,
        'bad',
        a >= 0 && a !== seat
          ? seatName(a) + ' popped you! Last balloon!'
          : 'Last balloon!',
      )
    else if (e.kind === 'prank') {
      gpSay(a, 'bad', seatName(seat) + ' dropped a peel!', 'peel')
      gpSay(seat, 'good', 'Peel away!', 'peel')
    } else if (e.kind === 'spare') {
      if (a === 0) banner('A SPARE BALLOON! GET IT!', 1700)
      else if (a === 1) {
        gpSay(seat, 'good', 'One balloon more!')
        banner(seatName(seat) + ' GOT THE BALLOON', 1300)
      }
    } else if (e.kind === 'out' && b > 1)
      banner(seatName(seat) + ' IS OUT!', 1500, { low: true })
    else if (e.kind === 'pop') gpSay(seat, 'good', 'Blocked!', 'bubble')
    else if (e.kind === 'sudden')
      banner(
        st.arena === 'mantel' ? 'LIGHTS OUT! KEEP MOVING' : 'CLOSING IN!',
        2400,
      )
    else if (e.kind === 'slide' && a === 0) banner('THE WALLS MOVE!', 1500)
    else if (e.kind === 'shake' && a === 0) banner('HOLD ON TIGHT!', 1500)
    else if (e.kind === 'jojo' && a === 1) banner('JOJO WAKES UP…', 1700)
  }
}

const radars = new WeakMap<HTMLCanvasElement, Radar>()
let painted = -1

/** When each seat left the light, for a TV that is not told how long ago. */
const strayed: number[] = []

/** An arrow at the rim of the pane that leads out of the dark, and a count. */
function wayBack(race: Race, seat: number, box: HTMLElement) {
  const way = race.gp!.flow === 'race' ? refuge(race, seat) : null
  box.hidden = !way
  if (!way) {
    delete strayed[seat]
    return
  }
  const k = gpKart(race, seat)!
  const turn = Math.atan2(way.x, -way.z) - k.yaw
  const [arrow, words] = box.children as unknown as [SVGElement, HTMLElement]
  arrow.style.left = 50 + Math.sin(turn) * 40 + '%'
  arrow.style.top = 50 - Math.cos(turn) * 33 + '%'
  arrow.style.transform = `translate(-50%,-50%) rotate(${turn}rad)`
  box.classList.toggle('gone', way.gone)
  const text = way.gone
    ? race.battle!.arena === 'mantel'
      ? 'Too dark! Follow the arrow!'
      : 'Back into the ring!'
    : 'The light goes out! Leave!'
  if (words.children[0].textContent !== text)
    words.children[0].textContent = text
  if (!way.gone) delete strayed[seat]
  else strayed[seat] ??= race.tick
  const for_ =
    race.battle!.drivers[seat].dread || race.tick - (strayed[seat] ?? race.tick)
  const left = way.gone
    ? String(Math.max(1, Math.ceil((DREAD - for_) / 60)))
    : ''
  if (words.children[1].textContent !== left)
    words.children[1].textContent = left
}

const aims = new WeakMap<HTMLElement, Aims>()
/** How many lines of news stand on a pane, and how wide they are. */
const news = new WeakMap<HTMLElement, number[]>()
/**
 * The ring round whom somebody aims at, and arrows to the others. Call it right
 * after the picture was drawn, with what that knows about this seat.
 */
export function battleAims(
  race: Race,
  seat: number,
  pane: HTMLElement,
  spots: Spots | undefined,
) {
  let marks = aims.get(pane)
  if (!marks) {
    if (!spots) return
    aims.set(pane, (marks = new Aims(pane)))
  }
  marks.show(
    spots,
    {
      colors: balloonColors(race),
      balloons: race.battle!.drivers.map((d) => d.balloons),
    },
    news.get(pane),
    // Whoever has to get back into the light has one arrow to follow.
    seat in strayed,
  )
}

/** Everything on one pane of a battle. */
export function battleHud(
  race: Race,
  seat: number,
  pane: HTMLElement,
  human: boolean,
  pad: boolean,
  watching: string,
) {
  const st = race.battle
  const k = gpKart(race, seat)
  if (!st || !k) return
  const d = st.drivers[seat]
  const inPlay = standing(race, seat)
  const colors = balloonColors(race)
  pane.classList.add('gp-pane', 'bt-pane')
  let box = pane.querySelector<HTMLElement>('.bt')
  if (!box) {
    box = document.createElement('div')
    box.className = 'bt'
    box.innerHTML =
      '<canvas class="bt-radar" width="264" height="264"></canvas><b class="bt-watch" hidden><i></i><span></span><em></em><small></small></b><div class="bt-feed"></div><div class="bt-away" hidden><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 5l25 28H43v25H21V33H7z" fill="#ffe14a" stroke="#4a0716" stroke-width="5" stroke-linejoin="round"/></svg><b><span></span><i></i></b></div>'
    pane.append(box)
    for (const s of ['.charge', '.prize', '.progress', '.distance'])
      pane.querySelector<HTMLElement>(s)?.setAttribute('hidden', '')
  }
  const lives = pane.querySelector<HTMLElement>('.place')!
  const count = race.gp!.flow === 'countdown' ? START_BALLOONS : d.balloons
  const mark = count + colors[seat] + inPlay
  if (lives.dataset.mark !== mark) {
    const less = Number(lives.dataset.n ?? count) > count
    lives.dataset.mark = mark
    lives.dataset.n = String(count)
    lives.classList.add('bt-lives')
    lives.innerHTML = inPlay
      ? balloonRow(count, colors[seat])
      : PLACE[battlePlace(race, seat) - 1]
    if (less) {
      lives.classList.remove('hit')
      void lives.offsetWidth
      lives.classList.add('hit')
    }
  }
  const [canvas, watch, list, away] = box.children as unknown as [
    HTMLCanvasElement,
    HTMLElement,
    HTMLElement,
    HTMLElement,
  ]
  wayBack(race, seat, away)
  const slot = pane.querySelector<HTMLElement>('.gp-item')
  const over = race.gp!.flow === 'finish'
  if (slot) slot.hidden = !inPlay || over
  // The words about the controls stand there before the start.
  canvas.hidden = !inPlay || over || race.gp!.flow === 'countdown'
  const now = performance.now()
  if (feed.length && feed[0].until < now) {
    feed = feed.filter((l) => l.until >= now)
    told++
  }
  if (race.gp!.flow === 'countdown') feed = []
  const key = feed.length ? String(told) : ''
  if (list.dataset.key !== key) {
    list.dataset.key = key
    // Small panes have room for the last two.
    const most = document.getElementsByClassName('bt-pane').length > 2 ? 2 : 3
    const lines = feed.slice(-most)
    list.innerHTML = lines.map((l) => `<p>${l.html}</p>`).join('')
    news.set(pane, [lines.length, list.offsetWidth])
  }
  if (inPlay) {
    gpItemSlot(k, pane, d.shots)
    const box = pane.querySelector<HTMLElement>('.gp-item')!
    const shots = k.item && k.rouletteTicks <= 0 && d.shots > 1 ? d.shots : 0
    if (box.dataset.shots !== String(shots)) box.dataset.shots = String(shots)
    box.classList.toggle('bt-fire', d.locked)
  }
  if (!canvas.hidden) {
    const v = radarOf(race)
    if (v) {
      let radar = radars.get(canvas)
      if (!radar) radars.set(canvas, (radar = new Radar(canvas)))
      radar.draw(v, seat, colors)
    }
  }
  // At the end all of them read who has won.
  watch.hidden = (inPlay && !over) || !watching
  if (!watch.hidden) {
    const [who, how] = watching.split(' · ')
    // Whoever is out still has two buttons to play with.
    const wait = prankIn(race, seat)
    const keys =
      how && human
        ? `<kbd>${pad ? 'ITEM' : 'X'}</kbd> ${wait ? 'peel in ' + wait : 'drop a peel!'} <kbd>${pad ? 'BRAKE' : '↓'}</kbd> next driver`
        : ''
    const text = watching + keys
    if (watch.dataset.text !== text) {
      watch.dataset.text = text
      watch.children[0].textContent = how ? 'WATCHING' : ''
      watch.children[1].textContent = who
      watch.children[2].textContent = how ?? ''
      watch.children[3].innerHTML = keys
      watch.classList.toggle('armed', !!keys && !wait)
    }
  }
  if (human) {
    gpAlerts(race, seat, pane)
    if (race.gp!.flow === 'race' && inPlay) {
      gpTeachOnce(
        'kart:btTaught',
        `Drive at somebody. When the ring closes, press ${pad ? 'ITEM' : 'X'}!`,
        6000,
      )
      // Not all at once: this one when it is of use.
      if (race.battle!.clock > 14 * 60)
        gpTeachOnce(
          'kart:btSpin',
          `Somebody behind you? Hold ${pad ? 'BRAKE' : '↓'} and steer to spin round!`,
          5200,
        )
    }
  }
  if (painted !== race.tick) {
    painted = race.tick
    gpSigns()
  }
}

/** The clock at the top: until the last part, then until the end. */
export const battleTime = (race: Race) => {
  const s = secondsLeft(race)
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}

export function battleHudCss() {
  if (document.getElementById('btHudCss')) return
  const style = document.createElement('style')
  style.id = 'btHudCss'
  style.textContent = `
.bt-row{display:inline-flex;gap:.12em;vertical-align:-.2em}
.bt-row svg{height:1.25em;width:auto;display:block;filter:drop-shadow(0 .06em .08em #0008)}
.bt-pane .gp-extra{display:none}
#views .bt-pane .place.bt-lives{min-width:1.6em;min-height:1.25em;display:flex;align-items:center;padding:.16em .4em}
#views .bt-pane .place.bt-lives .bt-row svg{height:1.36em}
.bt-pane .bt-lives.hit{animation:bt-hit .7s ease-out}
.bt-pane .bt-radar{position:absolute;right:.55em;bottom:.6em;width:7.2em;height:7.2em;z-index:2;filter:drop-shadow(0 .1em .2em #0009)}
#views:not(.players1) .bt-pane .bt-radar{width:5.7em;height:5.7em;right:.4em;bottom:.45em}
.bt-pane .bt-radar[hidden],.bt-pane .gp-item[hidden]{display:none}
.bt-pane .bt-watch{position:absolute;left:50%;bottom:.7em;transform:translateX(-50%);z-index:3;display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:.2em .5em;width:max-content;max-width:94%;box-sizing:border-box;padding:.3em .8em;background:#0a1e42e8;border:2px solid #ffffffb0;border-radius:.45em;font:800 .95em/1.1 var(--type)}
.bt-pane .bt-watch[hidden],body[data-phase='results'] .bt-watch{display:none!important}
.bt-pane .bt-watch i{font-style:normal;font-size:.62em;letter-spacing:.1em;color:#9fc0ff}
.bt-pane .bt-watch i:empty{display:none}
.bt-pane .bt-watch em{font-style:normal;font-size:.66em;color:#ffe9a0}
.bt-pane .bt-watch small{flex-basis:100%;text-align:center;font-size:.68em;color:#dbe8ff}
.bt-pane .bt-watch small:empty{display:none}
.bt-pane .bt-watch.armed small{color:#ffe14a}
.bt-pane .bt-watch kbd{font:inherit;padding:.05em .4em;border:1px solid #ffffff90;border-radius:.3em;margin-left:.35em}
.bt-pane .bt-feed{position:absolute;left:.55em;bottom:.6em;z-index:2;display:grid;gap:.2em;justify-items:start;font:800 .74em/1 var(--type)}
.bt-pane .bt-watch:not([hidden])+.bt-feed{bottom:4.6em}
.bt-pane .bt-feed p{margin:0;display:flex;align-items:center;gap:.4em;padding:.24em .6em;background:#0a1e42d0;border-radius:.5em;animation:bt-line .22s ease-out}
.bt-pane .bt-feed i{width:1.5em;height:1.5em;display:block}
.bt-pane .bt-feed i svg{width:100%;height:100%;display:block}
.bt-pane .bt-away{position:absolute;inset:0;z-index:2;pointer-events:none;box-shadow:inset 0 0 2.4em .5em #ff9a2a90}
.bt-pane .bt-away[hidden]{display:none}
.bt-pane .bt-away.gone{animation:bt-dread .6s ease-in-out infinite alternate}
.bt-pane .bt-away svg{position:absolute;width:3.9em;height:3.9em;filter:drop-shadow(0 .15em .2em #000a)}
.bt-pane .bt-away>b{position:absolute;left:50%;top:21%;transform:translateX(-50%);display:flex;align-items:center;gap:.45em;white-space:nowrap;padding:.28em .7em;border-radius:.45em;background:#c4122fe8;border:2px solid #fff;font:800 1.15em/1.1 var(--type)}
.bt-pane .bt-away>b i{font-style:normal;font-size:1.5em;color:#ffe14a}
.bt-pane .bt-away>b i:empty{display:none}
@keyframes bt-dread{from{box-shadow:inset 0 0 2.4em .4em #ff1f3ab0}to{box-shadow:inset 0 0 4.6em 1.3em #ff1f3ae0}}
.bt-pane .bt-feed em{font-style:normal;color:#fff;background:#d5213c;border-radius:.3em;padding:.12em .36em}
#game:has(:is(.players3,.players4) .bt-pane)>#gpCoach{top:50%;bottom:auto;transform:translate(-50%,-50%);font-size:clamp(14px,2.4vh,32px);padding:.42em 1em .3em}
@keyframes bt-line{0%{transform:translateX(-1.5em);opacity:0}100%{transform:none;opacity:1}}
.bt-pane .over{top:16%}
#views:is(.players3,.players4) .bt-pane .gp-alerts{top:17%;left:58%;width:80%;font-size:.78em}
.bt-line{display:flex;align-items:center;gap:.6em}
.bt-pane .gp-item:not([data-shots='0']) .gp-item-icon{position:relative}
.bt-pane .gp-item:not([data-shots='0']) .gp-item-icon svg{position:absolute;width:60%!important;height:60%!important;left:47%;top:46%}
.bt-pane .gp-item:not([data-shots='0']) .gp-item-icon svg:first-child{left:20%;top:-6%}
.bt-pane .gp-item:not([data-shots='0']) .gp-item-icon svg:nth-child(2){left:-7%}
.bt-pane .gp-item[data-shots='2'] .gp-item-icon svg{width:64%!important;height:64%!important;left:0;top:0}
.bt-pane .gp-item[data-shots='2'] .gp-item-icon svg:nth-child(2){left:38%;top:38%}
.bt-pane .gp-item[data-shots='3'] .gp-item-name::after{content:' ×3'}
.bt-pane .gp-item[data-shots='2'] .gp-item-name::after{content:' ×2'}
.bt-pane .gp-item.bt-fire .gp-item-box{border:.16em solid #ff2036;background:#ffe14a;animation:bt-fire .32s ease-in-out infinite alternate}
@keyframes bt-fire{to{transform:scale(1.1);box-shadow:0 .16em 0 #14041480,0 0 1.2em #ff2036}}
@keyframes bt-hit{0%{transform:scale(1.5);background:#c4122f}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.bt-pane .bt-lives.hit,.bt-pane .bt-feed p,.bt-pane .bt-away.gone,.bt-pane .gp-item.bt-fire .gp-item-box{animation:none}}
`
  document.head.append(style)
}
