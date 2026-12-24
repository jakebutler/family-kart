import {
  battlePlace,
  CAUSES,
  Radar,
  radarOf,
  secondsLeft,
  standing,
  START_BALLOONS,
  type Cause,
} from '../../packages/battle'
import { crew } from '../../packages/contracts/crew'
import type { Race } from '../../packages/sim'
import { colorOf } from '../../packages/view/battle/colors'
import { gpKart } from './gp-host'
import {
  gpAlerts,
  gpBanner,
  gpItemSlot,
  gpSay,
  gpSigns,
  gpTeachItem,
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

const BALLOON =
  '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 1c6 0 10 4.600 10 10.500S16.500 23 12.900 24.200L14.500 27h-5l1.600-2.800C7.500 23 2 17.400 2 11.500S6 1 12 1z" fill="currentColor" stroke="#fff" stroke-width="1.700"/><path d="M6.500 9.500C7 6.600 8.900 5 11 4.600" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/></svg>'
/** A row of balloons, for the picture on the TV and the results. */
export const balloonRow = (count: number, color: string) =>
  `<span class="bt-row" style="color:${color}">${BALLOON.repeat(count)}</span>`

/** Says what just happened to whom. */
export function battleNotes(race: Race) {
  const st = race.battle
  if (!st) return
  for (const e of race.gp?.events ?? []) {
    const { seat, a, b } = e
    if (e.kind === 'balloon') {
      const cause = CAUSES[b]
      if (cause === 'left') continue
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
      gpSay(seat, 'good', 'You stole a balloon from ' + seatName(a) + '!')
      gpSay(a, 'bad', seatName(seat) + ' stole a balloon!')
    } else if (e.kind === 'out' && b > 1)
      gpBanner(seatName(seat) + ' IS OUT!', 1500)
    else if (e.kind === 'pop') gpSay(seat, 'good', 'Blocked!', 'bubble')
    else if (e.kind === 'sudden')
      gpBanner(
        st.arena === 'mantel' ? 'LIGHTS OUT! KEEP MOVING' : 'CLOSING IN!',
        2400,
      )
    else if (e.kind === 'slide' && a === 0) gpBanner('THE WALLS MOVE!', 1500)
    else if (e.kind === 'shake' && a === 0) gpBanner('HOLD ON TIGHT!', 1500)
    else if (e.kind === 'jojo' && a === 1) gpBanner('JOJO WAKES UP…', 1700)
  }
}

const radars = new WeakMap<HTMLCanvasElement, Radar>()
let painted = -1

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
      '<canvas class="bt-radar" width="264" height="264"></canvas><b class="bt-watch" hidden><i></i><span></span><em></em></b>'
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
  const [canvas, watch] = box.children as unknown as [
    HTMLCanvasElement,
    HTMLElement,
  ]
  const slot = pane.querySelector<HTMLElement>('.gp-item')
  if (slot) slot.hidden = !inPlay
  // The words about the controls stand there before the start.
  canvas.hidden = !inPlay || race.gp!.flow === 'countdown'
  if (inPlay) gpItemSlot(k, pane)
  if (!canvas.hidden) {
    const v = radarOf(race)
    if (v) {
      let radar = radars.get(canvas)
      if (!radar) radars.set(canvas, (radar = new Radar(canvas)))
      radar.draw(v, seat, colors)
    }
  }
  watch.hidden = inPlay || !watching
  if (!watch.hidden && watch.dataset.text !== watching) {
    watch.dataset.text = watching
    const [who, how] = watching.split(' · ')
    watch.children[0].textContent = how ? 'WATCHING' : ''
    watch.children[1].textContent = who
    watch.children[2].textContent = how
      ? human
        ? how + (pad ? ' · ITEM: next driver' : ' · X: next driver')
        : how
      : ''
  }
  if (human) {
    gpAlerts(race, seat, pane)
    if (race.gp!.flow === 'race' && inPlay) {
      gpTeachOnce(
        'kart:btTaught',
        'Drive through a ? box, then pop the balloons of the others. The last one with a balloon wins!',
        6000,
      )
      gpTeachItem(k, pad)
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
.bt-pane .bt-watch{position:absolute;left:50%;bottom:.7em;transform:translateX(-50%);z-index:3;display:flex;align-items:baseline;gap:.5em;white-space:nowrap;padding:.3em .8em;background:#0a1e42e8;border:2px solid #ffffffb0;border-radius:.45em;font:800 .95em/1.1 Barlow,sans-serif}
.bt-pane .bt-watch[hidden]{display:none}
.bt-pane .bt-watch i{font-style:normal;font-size:.62em;letter-spacing:.1em;color:#9fc0ff}
.bt-pane .bt-watch i:empty{display:none}
.bt-pane .bt-watch em{font-style:normal;font-size:.66em;color:#ffe9a0}
.bt-pane .over{top:16%}
.bt-line{display:flex;align-items:center;gap:.6em}
@keyframes bt-hit{0%{transform:scale(1.5);background:#c4122f}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.bt-pane .bt-lives.hit{animation:none}}
`
  document.head.append(style)
}
