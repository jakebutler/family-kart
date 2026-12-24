import { from, ride, type ShotList } from './shot'

export const segundo: ShotList = {
  shots: [
    from('start', 'Main Street', 8, [26, 9, 6], [22, -6, 3]),
  ],
  rides: [ride()],
}
