let next = 0

/**
 * A phone that has played before remembers its driver, so the picker stays
 * shut. Each phone gets its own, as nobody can have the driver of another.
 */
export async function knowsDriver(page) {
  await page.addInitScript(
    (look) => {
      try {
        if (!localStorage.getItem('kart:look'))
          localStorage.setItem('kart:look', look)
      } catch {
        /* A blank page has no storage. */
      }
    },
    String((next++ % 10) * 10),
  )
  return page
}
