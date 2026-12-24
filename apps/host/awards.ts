import { colors, el, names } from '../../packages/contracts'
import { portrait } from '../../packages/contracts/faces'
import { ordered, type Race } from '../../packages/sim'
import type { Tally } from './gp-tally'

type Award = { seat: number; title: string; detail: string }
const fun = (list: Award[]) =>
  '<ul class="fun">' +
  list
    .map(
      (a) =>
        `<li style="--c:${colors[a.seat]}">${portrait(a.seat)}<div><b>${a.title}</b><span>${a.detail}</span></div></li>`,
    )
    .join('') +
  '</ul>'

const times = (n: number, one: string, many = one + 's') =>
  n + ' ' + (n === 1 ? one : many)

/** One medal for each driver, for what they did more than anybody else. */
export function battleAwards(r: Race): Award[] {
  const st = r.battle!
  const people = r.karts.map((k) => k.seat)
  const by = (seat: number, ...causes: string[]) =>
    st.hits.filter((h) => h.by === seat && causes.includes(h.cause)).length
  const lost = (seat: number, ...causes: string[]) =>
    st.hits.filter((h) => h.seat === seat && causes.includes(h.cause)).length
  const lived = (seat: number) => {
    const d = st.drivers[seat]
    return Math.round(((d.out < 0 ? r.tick : d.out) - 180) / 60)
  }
  // The rarest feats come first, so that they are not lost to common ones.
  const wins: {
    title: string
    count: (seat: number) => number
    say: (n: number) => string
    least?: number
  }[] = [
    {
      title: 'Balloon thief',
      count: (s) => st.drivers[s].steals,
      say: (n) => 'Stole ' + times(n, 'balloon'),
    },
    {
      title: 'Trick shot',
      count: (s) => by(s, 'bouncer'),
      say: (n) => times(n, 'pop') + ' with bouncing shells',
      least: 2,
    },
    {
      title: 'Bumper car',
      count: (s) => by(s, 'ram', 'star', 'stomp'),
      say: (n) => times(n, 'pop') + ' at full tilt',
    },
    {
      title: 'Cat toy',
      count: (s) => lost(s, 'paw'),
      say: () => 'Jojo sends her regards',
    },
    {
      title: 'Globe trotter',
      count: (s) => st.drivers[s].trips,
      say: (n) => times(n, 'trip') + ' through the portals',
      least: 5,
    },
    {
      title: 'Banana farmer',
      count: (s) => by(s, 'peel'),
      say: (n) => times(n, 'pop') + ' with peels',
    },
    {
      title: 'Balloon hunter',
      count: (s) => st.drivers[s].pops,
      say: (n) => times(n, 'pop') + ' in one battle',
      least: 2,
    },
    {
      title: 'Own goal',
      count: (s) => st.hits.filter((h) => h.seat === s && h.by === s).length,
      say: () => 'Popped by your own shell',
    },
    {
      title: 'Survivor',
      count: lived,
      say: (n) => 'Held on for ' + n + ' seconds',
      least: 40,
    },
    {
      title: 'Magnet',
      count: (s) => st.hits.filter((h) => h.seat === s).length,
      say: () => 'Everybody was after you',
    },
  ]
  const given: Award[] = []
  for (const w of wins) {
    const left = people.filter((s) => !given.some((g) => g.seat === s))
    const best = left.reduce(
      (p, q) => (w.count(q) > w.count(p) ? q : p),
      left[0],
    )
    if (best === undefined) break
    const n = w.count(best)
    if (n >= (w.least ?? 1))
      given.push({ seat: best, title: w.title, detail: w.say(n) })
  }
  // Nobody goes home without one, whatever happened to them.
  const comfort = [
    ['Good sport', 'Gave the others all the balloons'],
    ['Secret agent', 'Nobody knows what you were up to'],
    ['Sunday driver', 'Came for the view'],
    ['Gentle soul', 'Would not hurt a balloon'],
  ]
  for (const seat of people)
    if (!given.some((g) => g.seat === seat)) {
      const [title, detail] = comfort.shift()!
      given.push({ seat, title, detail })
    }
  return given.sort((p, q) => p.seat - q.seat)
}

/** `tally` counted this race, if it was a Grand Prix. */
export function showAwards(r: Race, tally?: Tally) {
  let award = ''
  if (r.battle) {
    return fun(battleAwards(r))
  } else if (r.gp) {
    const finishers = ordered(r).filter((k) => k.finish !== null)
    const margin =
      finishers.length > 1
        ? finishers[1].finish! - finishers[0].finish!
        : Infinity
    if (margin < 550 && margin > 0)
      award = 'Photo finish · Just ' + margin + ' ms between the leaders'
    const humans = r.karts
      .map((k) => k.seat)
      .filter((seat) => !r.cpu?.includes(seat))
    const given = (tally?.awards(humans) ?? []).filter((a) =>
      humans.includes(a.seat),
    )
    return (award ? '<p class="award">' + award + '</p>' : '') + fun(given)
  } else {
    const finishers = ordered(r).filter((k) => k.finish !== null)
    const margin =
      finishers.length > 1
        ? finishers[1].finish! - finishers[0].finish!
        : Infinity
    const drift = finishers
      .slice()
      .sort((a, b) => (b.drift?.chains ?? 0) - (a.drift?.chains ?? 0))
    if (margin < 550 && margin > 0)
      award = 'Photo finish · Just ' + margin + ' ms between the leaders'
    else if (
      drift[0]?.drift?.chains &&
      drift[0].drift.chains !== drift[1]?.drift?.chains
    )
      award =
        'Corner ace · ' +
        names[drift[0].seat] +
        ' fired ' +
        drift[0].drift.chains +
        ' corner boost' +
        (drift[0].drift.chains === 1 ? '' : 's')
    else if (!drift[0]?.drift?.chains)
      award =
        'Try a corner boost · Steer into a bend, then let go when the meter turns gold.'
  }
  return award ? '<p class="award">' + award + '</p>' : ''
}
/** Drops paper over a screen. Returns a function that clears it away. */
export function confetti(home: HTMLElement, count = 96, forever = false) {
  const wrap = document.createElement('div')
  wrap.className = 'confetti' + (forever ? ' forever' : '')
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i')
    p.style.cssText =
      'left:' +
      (((i * 37) % 107) - 6) +
      '%;background:' +
      (forever && i % 5 === 4 ? '#fff' : colors[i % 4]) +
      ';animation-delay:' +
      ((i * 27) % 101) / (forever ? 24 : 45) +
      's;animation-duration:' +
      (forever ? 3.4 + (i % 11) / 5 : 1.6 + (i % 11) / 7) +
      's'
    wrap.append(p)
  }
  home.append(wrap)
  return () => wrap.remove()
}
export function celebrate() {
  el('confetti')?.remove()
  const clear = confetti(el('shade'))
  el('shade').lastElementChild!.id = 'confetti'
  setTimeout(clear, 6800)
}
