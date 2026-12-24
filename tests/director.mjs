import assert from 'node:assert/strict'
import { rehearse } from './phone.mjs'
await rehearse(
  'director',
  'tv=director',
  async ({ phone, tv, out, controls }) => {
    // The initial lobby snapshot should warm the actual WebGL canvas offscreen.
    await phone.waitForFunction(
      () => document.querySelector('#chase').width > 300,
    )
    console.log('Lobby preload complete')
    assert(await phone.locator('#chase').isHidden())
    await phone.locator('#ready').tap({ force: true })
    await tv.locator('#start:enabled').click()
    await phone.locator('body[data-phase=countdown] #chase').waitFor()
    console.log('Countdown on phone')
    await phone.locator('body[data-phase=race] #chase').waitFor()
    await tv.locator('body[data-phase=race] #broadcast').waitFor()
    console.log('Race live on phone and broadcast')
    assert(await tv.locator('#views').isHidden())
    const brake = await phone.locator('#brake').boundingBox()
    assert(
      brake && brake.x > 640 * 0.67 && brake.height >= 56,
      'Brake must leave the lane visible',
    )
    await phone.locator('#left').tap()
    assert(
      controls.some((m) => m.steer === -1),
      'Steering missing in chase view',
    )
    await phone.screenshot({ path: out + '/chase.png' })
    await tv.screenshot({ path: out + '/broadcast.png' })
    await phone.locator('#camera').tap()
    await phone.locator('#chase').waitFor({ state: 'hidden' })
    await phone.locator('#camera').tap()
    await phone.locator('#chase').waitFor()
    await tv.keyboard.press('v')
    await tv.locator('body[data-phase=race] #views').waitFor()
    assert(await tv.locator('#broadcast').isHidden())
    await phone
      .locator('body[data-phase=race] #chase')
      .waitFor({ state: 'hidden' })
    assert.equal(await phone.locator('body').getAttribute('data-phase'), 'race')
    assert(await phone.locator('#camera').isHidden())
  },
)
