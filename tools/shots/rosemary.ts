import { from, ride, type ShotList } from './shot'

export const rosemary: ShotList = {
  shots: [
    from('start', 'The living room', 8, [26, 9, 6], [22, -6, 3]),
    from('tree', 'The tree', 14, [14, -6, 4], [2, 14, 7]),
    from('steps', 'Down the front steps', 70, [16, 3, 6], [40, 10, 0]),
    from('ramp', 'Emerson over the street', 137, [30, 3, 4], [0, 0, 6]),
    from('stand', 'Lemonade', 151, [14, -2, 3.4], [2, -14, 3]),
    from('gardens', 'Gardens and trampolines', 190, [20, 16, 5], [24, 14, 2]),
    from('dog', 'The dog down the road', 184, [14, 4, 3.4], [2, -1, 1.4]),
    from('pitch', 'The big match', 300, [30, 10, 9], [40, 0, 2]),
    from('keeper', 'He has not had lunch', 353, [18, 0, 4], [4, 0, 3]),
    from('eliza', 'Eliza pitches', 506, [34, 2, 5], [0, -4, 11]),
    from('second', 'Second base', 520, [18, -4, 4], [4, -13, 4]),
    from('bat', 'The big bat', 632, [26, -4, 6], [6, -10, 2]),
    from('drain', 'Lost balls', 690, [22, 4, 4], [20, 0, 2]),
    from('creek', 'The little creek', 850, [22, 0, 8], [40, 0, 0]),
    from('garden', 'The veggie patch', 1056, [22, -4, 5], [16, 0, 2]),
    from('everlyn', 'Everlyn and her duck', 1168, [22, -2, 4], [0, -14, 5]),
    from('patio', 'Home for lunch', 1200, [20, 4, 5], [24, 0, 3]),
    ride('flight', 'Out of the park', 712),
    ride('swim', 'With the koi', 930),
  ],
  staged: {
    dog: ['dog', 184],
    keeper: ['keeper', 353],
    garden: ['scarecrow', 1056],
  },
}
