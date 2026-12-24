import { beforeAll, expect, test, vi } from 'vitest'

/** Takes every order to draw and does nothing. */
const pen: unknown = new Proxy(
  {},
  {
    get: (_, name) =>
      /Gradient$/.test(String(name))
        ? () => ({ addColorStop() {} })
        : name === 'measureText'
          ? () => ({ width: 10 })
          : name === 'getImageData' || name === 'createImageData'
            ? (...a: number[]) => {
                const [w, h] = a.slice(-2)
                return {
                  width: w,
                  height: h,
                  data: new Uint8ClampedArray(w * h * 4),
                }
              }
            : () => {},
    set: () => true,
  },
)

let world: import('../packages/view/show/world').ShowWorld
beforeAll(async () => {
  vi.stubGlobal('document', {
    createElement: () => ({ getContext: () => pen }),
  })
  const { ShowWorld } = await import('../packages/view/show/world')
  const { rush } = await import('../packages/view/gp/steps')
  world = rush(ShowWorld.paced({ phone: true }))
}, 400_000)

const wait = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i++) world.play(50)
}

// The first thing that anybody sees of the game.
test('guests come, change, get ready and leave', () => {
  expect(world.invite(0, 70)).toBe(true)
  expect(world.invite(1, 0)).toBe(true)
  wait(1)
  expect(world.invite(1, 10)).toBe(false)
  world.ready(0, true)
  world.steer(0, 1)
  world.hop(1)
  wait(2)
  world.invite(1, -1)
  wait(1)
  expect(world.guests.map((g) => g.open)).toEqual([true, false, false, false])
})

test('the end of a cup is celebrated there, and then it is a lobby again', () => {
  const looks = [70, 0, 80, 60]
  for (const [seat, look] of looks.entries()) world.invite(seat, look)
  world.prize(looks.map((_, seat) => ({ seat, place: seat + 1 })))
  wait(12)
  expect(world.gala!.cup()).not.toBeNull()
  world.prize(null)
  wait(1)
  expect(world.gala).toBeNull()
})

// The lens jumped to the side with every new shot beside a table.
test('a flight to another shot starts where the lens is', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const { Showroom } = await import('../packages/view/show')
  const { SHOTS } = await import('../packages/view/show/shots')
  const room = Object.create(Showroom.prototype)
  const { steps } = SHOTS
  Object.assign(room, { from: steps, to: steps, name: 'steps', flown: 1 })
  room.lean = -0.19
  room.go('hero')
  expect(room.from).toMatchObject({ slide: 0, fov: steps.fov })
  room.flown = 1
  room.go('prize')
  expect(room.from).toMatchObject({ slide: 0, fov: SHOTS.hero.fov })
})
