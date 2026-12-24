import { from, type ShotList } from './shot'

export const longbeach: ShotList = {
  shots: [
    from('start', 'Start', 8, [26, 0, 6], [22, 0, 3]),
    from(
      'coaster',
      'The coaster from the bay',
      250,
      [-80, 90, 30],
      [40, 0, 10],
    ),
    from('yawn', 'Into her mouth', 205, [22, 0, 8], [20, 0, -8]),
    from('loop', 'The loop from the side', 290, [-34, 40, 12], [0, 0, 0]),
    from('ship', 'The ship from the bay', 690, [40, -80, 14], [0, 0, 10]),
    from('wave', 'The wave from the harbor', 860, [-20, -110, 26], [0, 0, 8]),
    from('bow', 'Off the bow', 734, [16, 0, 8], [40, 0, -4]),
    from('tube', 'Inside the wave', 870, [10, 0, 4], [30, 0, 4]),
    from('pike', 'The Pike from its top', 1084, [30, 0, 20], [80, 0, 0]),
    from('table', 'On the table', 1190, [14, 0, 5], [24, 0, 2]),
  ],
}
