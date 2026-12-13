export const drivers = [
  { name: 'Blaze', species: 'Fox', kart: 'Comet GT', color: '#ff5940' },
  { name: 'Skye', species: 'Rabbit', kart: 'Twin Jet', color: '#3e9aff' },
  { name: 'Bruno', species: 'Bear', kart: 'Rock Hopper', color: '#ffc427' },
  { name: 'Moss', species: 'Dragon', kart: 'Leaf Rocket', color: '#20dda4' },
] as const

// Self-contained vector portraits. The same identity appears at the grid,
// on a controller, on the scoreboard and in the garage.
export function portrait(seat: number) {
  const ink = '#102040',
    cream = '#fff4d9',
    c = drivers[seat].color
  const pair = (s: string) =>
    s + '<g transform="translate(100 0) scale(-1 1)">' + s + '</g>'
  const ears = [
    '<path d="M14 51 9 9Q8 1 17 7L42 28" fill="#ff8743"/><path d="m18 36-3-22 16 16" fill="#ffe0ad" stroke-width="0"/>',
    '<path d="M28 42Q0 5 20 3Q30 1 40 35" fill="#fcfbff"/><path d="M30 32Q16 13 21 9Q25 6 35 33" fill="#ff91b0" stroke="none"/>',
    '<circle cx="21" cy="27" r="16" fill="#b85d31"/><circle cx="21" cy="27" r="9" fill="#6e3633" stroke="none"/>',
    '<path d="m28 44-24-13 10 29L2 61l24 9" fill="#70f7bf"/><path d="M24 36Q10 24 18 5Q24 17 42 21" fill="#ffd251"/>',
  ][seat]
  const fur = ['#ff8738', '#eff9ff', '#b96934', '#58e89e'][seat]
  const nose =
    seat === 3
      ? pair('<ellipse cx="40" cy="69" rx="3.1" ry="4.6" fill="#0a7356"/>')
      : '<path d="M43 66Q43 62 50 62Q57 62 57 66Q51 77 43 66" fill="' +
        ink +
        '"/>'
  const mouth =
    seat === 3
      ? '<path d="M31 76Q49 85 68 76" fill="none" stroke-width="3" stroke="' +
        ink +
        '"/><path fill="white" d="m32 76 9 3-6 6z"/>'
      : '<path d="M50 69v4q-6 7-12 0m12 0q6 7 12 0" stroke-width="3" stroke="' +
        ink +
        '" fill="none"/>'
  return (
    '<svg class="portrait" viewBox="0 0 100 100" aria-hidden="true"><g stroke="' +
    ink +
    '" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">' +
    pair(ears) +
    '<path d="M12 61C10 37 24 22 50 22S90 38 88 61Q89 91 50 94Q11 91 12 61Z" fill="' +
    c +
    '"/>' +
    '<path d="M16 57 Q14 36 50 37Q86 36 84 57L80 74Q76 87 50 88Q24 87 20 74Z" fill="' +
    fur +
    '"/>' +
    (seat === 0
      ? pair('<path d="M28 64 9 51 14 64 6 64Q23 84 48 88" fill="#ffcc80"/>')
      : '') +
    '</g><path d="M42 24h6l-1 10-9 1zm10 0h6l4 11-9-1z" fill="#fff"/>' +
    pair(
      '<ellipse cx="35" cy="54" rx="5" ry="7" fill="' +
        ink +
        '"/><circle cx="36" cy="51" r="1.9" fill="white"/><path d="' +
        (seat === 0 ? 'M29 44 40 47' : 'M29 45Q35 40 40 44') +
        '" stroke="' +
        ink +
        '" stroke-linecap="round" stroke-width="3.4" fill="none"/>',
    ) +
    '<ellipse cx="50" cy="73" rx="' +
    [24, 20, 22, 30][seat] +
    '" ry="13" fill="' +
    (seat === 3 ? '#bbff9e' : cream) +
    '"/>' +
    (seat === 1
      ? pair('<ellipse cx="25" cy="66" rx="5" ry="3.4" fill="#ff8daa"/>')
      : '') +
    nose +
    mouth +
    '</svg>'
  )
}
