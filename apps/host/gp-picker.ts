import { CUPS, type CupId } from '../../packages/sim/tour'
import { scene } from './gp-art'
import { gpCourses, gpKeys, type GpKey } from './gp-courses'

/** The six Grand Prix courses, large and first in the list. */
export const gpCards = (
  selected: string,
  badge: (key: GpKey) => string = () => '',
) =>
  gpKeys
    .map((key) => {
      const { name, place, tease, color } = gpCourses[key]
      return `<button class="choice grand" id="${key}" data-course="${key}" style="--tint:${color}" aria-pressed="${key === selected}">
 <div class="picture">${scene(key)}${badge(key)}</div>
 <div class="title"><em>${place}</em><strong>${name}</strong><span>${tease}</span></div></button>`
    })
    .join('')

const about: Record<CupId, string> = {
  country: 'Farm, forest and hometown',
  coast: 'Three races by the ocean',
  tour: 'All six courses in one big cup',
}

/** One card for each cup, with its courses in the order they will be raced. */
export const cupCards = (cup: CupId, route: readonly GpKey[]) =>
  (Object.keys(CUPS) as CupId[])
    .map((id) => {
      const keys = id === cup ? route : (CUPS[id].keys as readonly GpKey[])
      return `<button class="choice cup" id="cup-${id}" data-cup="${id}" data-size="${keys.length}" aria-pressed="${id === cup}">
 <div class="title"><strong>${CUPS[id].name}</strong><span>${about[id]}</span></div>
 <ol>${keys
   .map(
     (key, i) =>
       `<li style="--tint:${gpCourses[key].color}"><div class="picture">${scene(key)}</div><b>${i + 1}</b><span>${gpCourses[key].name.replace(/ GP$/, '')}</span></li>`,
   )
   .join('')}</ol></button>`
    })
    .join('')
