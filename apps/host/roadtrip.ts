import { itinerary, lookIn, type Passport, type Stop, stops } from './passport'
import { face } from '../../packages/contracts/faces'
import { postcard } from './postcards'
import { titleOf } from './setup'
import { gpOn, gpRename } from './gp-courses'
import { scene } from './gp-art'
import './roadtrip.css'

/** The picture of a stop: the Grand Prix course that is there, if it runs. */
const view = (id: Stop) => {
  const key = gpRename(id)
  return gpOn(key) ? scene(key) : postcard(id)
}

const palette = [
  '#61ebbe',
  '#ff8aa2',
  '#67daff',
  '#ffb538',
  '#ff9ed3',
  '#c2f76a',
]
const check =
  '<svg viewBox="0 0 32 32"><path d="M6 17l7 7 13-16" fill="none" stroke="#102241" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
export function stampMessage(
  id: Stop,
  book: Passport,
  kind: 'first' | 'best' | 'return',
) {
  const msg =
    kind === 'first'
      ? book.complete
        ? 'All six stamps!'
        : stops[id] + ' stamp earned'
      : kind === 'best'
        ? 'New trip best!'
        : stops[id]
  return (
    '<button id="tripReview" class="trip-result">' +
    check +
    msg +
    ' <small>' +
    book.count +
    ' / 6 · Road trip ›</small></button>'
  )
}
export function openTrip(book: Passport, drive?: (stop: Stop) => void) {
  const panel = document.createElement('dialog')
  panel.id = 'journey'
  panel.setAttribute('aria-label', 'Family road trip')
  const sum = [...book.stamps.values()].reduce((sum, v) => sum + v.boosts, 0)
  panel.innerHTML = `
 <header><div><b>FAMILY KART &nbsp; / &nbsp; WEST COAST</b><h2>${book.complete ? 'Trip complete!' : 'Family road trip'}</h2></div>
 <strong>${book.count}<small> / 6</small></strong><button id="tripClose" aria-label="Close road trip">×</button></header>
 <p>${book.complete ? 'Six destinations' + (sum ? ', ' + sum + ' corner boosts on your best runs' : '') + '. Save your souvenir!' : 'Finish each circuit to collect its stamp. Everybody on this screen contributes.'}</p>
 <section>${itinerary
   .map((id, i) => {
     const stamp = book.stamps.get(id)
     return `<button style="--color:${palette[i]}" id="trip-${id}" class="destination ${stamp ? 'visited' : ''}" ${drive ? '' : 'disabled'}>
 <div class="vista">${view(id)}<i>${stamp ? check : '0' + (i + 1)}</i></div>
 <div><b>${stops[id]}</b><strong>${titleOf(gpRename(id))}</strong><span>${stamp ? face(lookIn(stamp)) : ''}${book.line(id)}</span></div></button>`
   })
   .join('')}</section>
 <footer><small>${!book.saved ? 'Progress lasts for this session.' : drive ? 'Pick a stop to set up a race.' : 'Choose a stop from the lobby.'}</small>
 <button class="btn ghost" id="keepsake" ${book.count ? '' : 'disabled'}>Save postcard</button></footer>`
  document.body.append(panel)
  panel.onclose = () => panel.remove()
  panel.querySelector<HTMLButtonElement>('#tripClose')!.onclick = () =>
    panel.close()
  if (drive)
    for (const id of itinerary)
      panel.querySelector<HTMLButtonElement>('#trip-' + id)!.onclick = () => {
        panel.close()
        drive(id)
      }
  const save = panel.querySelector<HTMLButtonElement>('#keepsake')!
  save.onclick = async () => {
    save.disabled = true
    try {
      await souvenir(book)
      save.textContent = 'Save another'
    } catch {
      save.textContent = 'Try saving again'
    } finally {
      save.disabled = false
    }
  }
  panel.showModal()
}

// Compose a self-contained print with local artwork. No location or room data.
async function souvenir(book: Passport) {
  const canvas = document.createElement('canvas')
  canvas.width = 1800
  canvas.height = 1200
  const ctx = canvas.getContext('2d')!
  const pictures = await Promise.all(
    itinerary.map(async (id) => {
      const img = new Image()
      img.src =
        'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(
          view(id).replace(
            '<svg ',
            '<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="448" ',
          ),
        )
      await img.decode()
      return img
    }),
  )
  await document.fonts.ready
  const back = ctx.createLinearGradient(0, 0, 1800, 1200)
  back.addColorStop(0, '#0b2142')
  back.addColorStop(1, '#124d79')
  ctx.fillStyle = back
  ctx.fillRect(0, 0, 1800, 1200)
  const fill = (s: string, x: number, y: number, font: string, c: string) => {
    ctx.fillStyle = c
    ctx.font = font
    ctx.fillText(s, x, y)
  }
  const race = (size: number) =>
    '400 ' + size + 'px "Racing Sans One", sans-serif'
  const sans = (size: number) => '800 ' + size + 'px Barlow, sans-serif'
  fill('FAMILY KART    /    WEST COAST', 82, 88, sans(33), '#76edd2')
  fill('Family road trip', 76, 193, race(112), 'white')
  ctx.textAlign = 'right'
  fill(
    book.complete ? 'All six stops!' : book.count + ' of 6 stops',
    1719,
    172,
    race(70),
    '#ffda4c',
  )
  ctx.textAlign = 'left'
  itinerary.forEach((id, i) => {
    const x = 80 + (i % 3) * 555,
      y = 250 + Math.floor(i / 3) * 426
    const hit = book.stamps.has(id)
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(x, y, 530, 398, 27)
    ctx.clip()
    ctx.fillStyle = hit ? '#fff8e6' : '#213f63'
    ctx.fillRect(x, y, 530, 398)
    ctx.globalAlpha = hit ? 1 : 0.35
    ctx.drawImage(pictures[i], x, y, 530, 212)
    ctx.globalAlpha = 1
    ctx.fillStyle = palette[i]
    ctx.fillRect(x, y + 212, 530, 10)
    fill(
      stops[id].toUpperCase(),
      x + 24,
      y + 264,
      sans(27),
      hit ? '#21608a' : '#c9def6',
    )
    fill(
      titleOf(gpRename(id)).replace(/ GP$/, ''),
      x + 22,
      y + 319,
      race(46),
      hit ? '#102647' : 'white',
    )
    fill(
      hit ? book.line(id) : 'Next time!',
      x + 25,
      y + 369,
      sans(31),
      hit ? '#235377' : '#bbdaff',
    )
    ctx.restore()
  })
  fill(
    'SOUTHERN CALIFORNIA    •    CENTRAL VALLEY    •    BAY AREA    •    PACIFIC NORTHWEST',
    84,
    1150,
    sans(26),
    '#b5e7fb',
  )
  const anchor = document.createElement('a')
  anchor.download = 'Family-Kart-Road-Trip.png'
  anchor.href = canvas.toDataURL('image/png')
  anchor.click()
}
