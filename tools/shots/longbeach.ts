import { from, type ShotList } from './shot'

export const longbeach: ShotList = {
  shots: [
    from('start', 'Start', 8, [26, 0, 6], [22, 0, 3]),
    from(
      'coaster',
      'The coaster from the beach',
      330,
      [-90, 60, 26],
      [0, 0, 10],
    ),
    from('ship', 'The ship from the bay', 690, [20, 90, 22], [0, 0, 14]),
    from('wave', 'The wave from the beach', 984, [-70, 40, 14], [0, 0, 12]),
    from('tube', 'Inside the wave', 944, [10, 0, 4], [30, 2, 4]),
    from('flight', 'Out of the wave', 1000, [14, 0, 8], [80, 0, -4]),
    from('bowl', 'Cyclone Bowl', 440, [30, -50, 34], [0, 30, 0]),
    from('harbor', 'Swimming', 830, [14, 0, 5], [20, 0, 2]),
  ],
}
