import { colors, el, names } from '../../packages/contracts'
import { ordered, type Race } from '../../packages/sim'

export function showAwards(r: Race) {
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
    else award = 'Grand Prix · Three laps of Snoqualmie Falls'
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
export function celebrate() {
  el('confetti')?.remove()
  const wrap = document.createElement('div')
  wrap.id = 'confetti'
  for (let i = 0; i < 96; i++) {
    const p = document.createElement('i')
    p.style.cssText =
      'left:' +
      (((i * 37) % 107) - 6) +
      '%;background:' +
      colors[i % 4] +
      ';animation-delay:' +
      ((i * 27) % 101) / 45 +
      's;animation-duration:' +
      (1.6 + (i % 11) / 7) +
      's'
    wrap.append(p)
  }
  el('shade').append(wrap)
  setTimeout(() => wrap.remove(), 6800)
}
