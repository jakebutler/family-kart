import { SEGUNDO as S } from '../../packages/gp/courses/segundo'
import { from, ride, type ShotList } from './shot'

export const segundo: ShotList = {
  shots: [
    from('start', 'Main Street', 8, [26, 9, 6], [22, -6, 3]),
    from('xray', 'X-ray machine', S.hall + 16, [12, 0, 3], [14, 0, 1.6]),
    from('carousel', 'Carousel', S.xray + 70, [24, 4, 9], [20, 10, 2]),
    from('jumbo', 'Through the jumbo', S.cabin[0] + 30, [16, 0, 4], [30, 0, 1]),
    from('runway', 'Runway', S.runway - 60, [30, 12, 6], [40, -4, 6]),
    from('launch', 'Launch ramp', S.lip - 10, [40, 16, 8], [30, 0, 20]),
    from('dock', 'Arrival in orbit', S.dock - 10, [22, 6, 7], [40, 0, 2]),
    from('dish', 'The dish', S.gap + 30, [24, -10, 12], [20, 4, 0]),
    from('houses', 'Greenhouse', S.solar + 20, [14, 5, 4], [30, 6, 2]),
    from('wheel', 'The great wheel', S.lab + 20, [30, 34, 26], [30, 0, -20]),
    from('beach', 'Beach fires', S.down + 30, [22, 8, 6], [30, 0, 3]),
    from('dunes', 'Dunes', S.dunes - 20, [16, 6, 6], [24, -6, 3]),
  ],
  rides: [ride('lap', 'One lap')],
}
