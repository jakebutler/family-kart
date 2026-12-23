import { colors, el, names } from '../../packages/contracts'
import { portrait } from '../../packages/contracts/drivers'
import { ordered, type Race } from '../../packages/sim'
import type { Tally } from './gp-tally'

/** `tally` counted this race, if it was a Grand Prix. */
export function showAwards(r: Race, tally?: Tally) {
  let award = ''
  if (r.arena) {
    const sorted = r.karts
      .map((k) => ({ seat: k.seat, count: r.arena!.drivers[k.seat].grants }))
      .sort((x, y) => y.count - x.count)
    if (sorted[0].count && sorted[0].count !== sorted[1]?.count)
      award =
        'Gift collector · ' +
        names[sorted[0].seat] +
        ' grabbed ' +
        sorted[0].count +
        ' gifts'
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
    return (
      (award ? '<p class="award">' + award + '</p>' : '') +
      '<ul class="fun">' +
      given
        .map(
          (a) =>
            `<li style="--c:${colors[a.seat]}">${portrait(a.seat)}<div><b>${a.title}</b><span>${a.detail}</span></div></li>`,
        )
        .join('') +
      '</ul>'
    )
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
