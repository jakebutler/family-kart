export function gpAllowed(
  q?: URLSearchParams,
  store?: Pick<Storage, 'getItem'> | null,
) {
  try {
    const params =
      q ??
      (typeof location !== 'undefined'
        ? new URLSearchParams(location.search)
        : new URLSearchParams())
    if (params.get('gp') === '0') return false
  } catch {}
  try {
    const s =
      store !== undefined
        ? store
        : typeof localStorage !== 'undefined'
          ? localStorage
          : null
    if (s?.getItem('kart:gp') === '0') return false
  } catch {}
  return true
}
