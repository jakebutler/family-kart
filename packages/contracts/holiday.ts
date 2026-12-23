/** Whether the game wears its Christmas clothes. The host decides. */
export const season = { on: false }

/** Drivers dress up for the whole of December. */
export const isHoliday = (date = new Date()) => date.getMonth() === 11

const KEY = 'family-kart:holiday'
const monthOf = (d: Date) => d.getFullYear() + '-' + (d.getMonth() + 1)

/**
 * What the host starts with: the address first, then what somebody chose this
 * month, then the calendar. A choice lasts until the month is over, so that a
 * switch from December does not keep Christmas out for good.
 */
export function readHoliday(
  search: string,
  store: Pick<Storage, 'getItem'> | null,
  date = new Date(),
) {
  const forced = new URLSearchParams(search).get('holiday')
  if (forced === '0' || forced === '1') return forced === '1'
  try {
    const [month, on] = (store?.getItem(KEY) ?? '').split(':')
    if (month === monthOf(date) && (on === '0' || on === '1')) return on === '1'
  } catch {}
  return isHoliday(date)
}

export function saveHoliday(
  on: boolean,
  store: Pick<Storage, 'setItem'> | null,
  date = new Date(),
) {
  try {
    store?.setItem(KEY, monthOf(date) + ':' + (on ? 1 : 0))
  } catch {}
}
