/** How a kart handles. Each driver shares one of four sets of numbers. */
export const BUILDS = [
  { name: 'All-rounder', note: 'Good at everything' },
  { name: 'Light and fast', note: 'Top speed, but easy to push' },
  { name: 'Big and strong', note: 'Hard to push, happy on dirt' },
  { name: 'Quick starter', note: 'Jumps off the line' },
] as const

export type Driver = {
  key: string
  name: string
  species: string
  kart: string
  color: string
  /** Which of `BUILDS`. */
  build: number
  joke: string
  /** The key of the course that is this driver's home town. */
  home?: string
  outfits: readonly string[]
}

/** Everyone who can drive. The order is saved on phones: only add to the end. */
export const drivers: readonly Driver[] = [
  {
    key: 'blaze',
    name: 'Blaze',
    species: 'Fox',
    kart: 'Comet GT',
    color: '#ff5940',
    build: 0,
    joke: 'Late for everything except the finish line.',
    outfits: ['Racer', 'Orange picker', 'Pilot'],
  },
  {
    key: 'skye',
    name: 'Skye',
    species: 'Rabbit',
    kart: 'Twin Jet',
    color: '#3e9aff',
    build: 1,
    joke: 'Always early. Packs three spare carrots.',
    outfits: ['Racer', 'Surfer', 'Soccer star'],
  },
  {
    key: 'bruno',
    name: 'Bruno',
    species: 'Bear',
    kart: 'Rock Hopper',
    color: '#ffc427',
    build: 2,
    joke: 'Drives like a hug. A very heavy hug.',
    outfits: ['Racer', 'Park ranger', 'Woolly hat'],
  },
  {
    key: 'moss',
    name: 'Moss',
    species: 'Dragon',
    kart: 'Leaf Rocket',
    color: '#20dda4',
    build: 3,
    joke: 'Only sneezes a little bit of fire.',
    outfits: ['Racer', 'Festival coat', 'Astronaut'],
  },
  {
    key: 'otto',
    name: 'Otto',
    species: 'Shepherd puppy',
    kart: 'Log Roller',
    color: '#c98742',
    build: 0,
    joke: 'Thinks the finish line is a giant stick.',
    home: 'falls',
    outfits: ['Red bandana', 'Park ranger'],
  },
  {
    key: 'clementine',
    name: 'Clementine',
    species: 'Dairy cow',
    kart: 'Fruit Crate',
    color: '#ff9526',
    build: 2,
    joke: 'Udderly calm until the light turns green.',
    home: 'lindsay',
    outfits: ['Overalls', 'Pilot'],
  },
  {
    key: 'mochi',
    name: 'Mochi',
    species: 'Lucky cat',
    kart: 'Cable Drum',
    color: '#e23b63',
    build: 3,
    joke: 'Waves at everyone. Even the walls.',
    home: 'francisco',
    outfits: ['Happi coat', 'Surfer'],
  },
  {
    key: 'jojo',
    name: 'Jojo',
    species: 'Very large bunny',
    kart: 'Sunday Cruiser',
    color: '#ff9cc6',
    build: 2,
    joke: 'Would rather be napping. May already be.',
    home: 'longbeach',
    outfits: ['Heart shades', 'Beach day'],
  },
  {
    key: 'gil',
    name: 'Captain Gil',
    species: 'Seagull',
    kart: 'Paper Plane',
    color: '#8bd8ff',
    build: 1,
    joke: 'This is your captain squawking.',
    home: 'segundo',
    outfits: ['Captain', 'Astronaut'],
  },
  {
    key: 'sage',
    name: 'Sage',
    species: 'Roadrunner',
    kart: 'Side Line',
    color: '#9a62ff',
    build: 1,
    joke: 'Runs 20 miles an hour. Drives because of snacks.',
    home: 'rosemary',
    outfits: ['Soccer kit', 'Festival coat'],
  },
]
