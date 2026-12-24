import { expect, it } from 'vitest'
import { arenaOf, initBattle, stepBattle } from '../packages/battle'
import { createRace } from '../packages/sim'
import { Ring } from '../packages/view/battle/ring'
import { Spare } from '../packages/view/battle/spare'

function battle() {
  const race = createRace([0, 1], 1)
  const no = [false, false, false, false]
  initBattle(race, {
    arena: 'fort',
    klass: 'rally',
    assists: no,
    autoGas: no,
    level: 'normal',
  })
  while (race.gp!.flow === 'countdown') stepBattle(race, new Map())
  return race
}

// The scene of a world never works out where things are, for the sake of
// speed: whatever moves has to do that itself, or it stays in the middle.
it('draws the closing ring as wide as it is', () => {
  const race = battle()
  const ring = new Ring(arenaOf('fort'))
  ring.update(race, 0, 0.016)
  expect(ring.mesh.visible).toBe(false)
  Object.assign(race.battle!, { sudden: 0, clock: 600, ring: 32 })
  ring.update(race, 1, 0.016)
  expect(ring.mesh.visible).toBe(true)
  expect(ring.mesh.matrixWorld.elements[0]).toBeCloseTo(32)
})

it('hangs the spare balloon over its box', () => {
  const race = battle()
  const def = arenaOf('fort')
  const spare = new Spare(def)
  race.battle!.spare.at = 3
  spare.update(race, 1, 0.05)
  expect(spare.root.visible).toBe(true)
  const at = spare.root.matrixWorld.elements
  expect(at[12]).toBeCloseTo(def.boxes[3].x)
  expect(at[14]).toBeCloseTo(def.boxes[3].z)
})
