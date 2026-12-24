import assert from 'node:assert/strict'
import { rehearse } from './phone.mjs'

await rehearse(
  'party',
  'course=rosemary',
  async ({ tv, phone, out, controls }) => {
    const gift = phone.locator('#gift')
    await phone.locator('#ready').waitFor()
    assert(await gift.isHidden())
    await phone.locator('#ready').tap({ force: true })
    await tv.locator('#start:enabled').click()
    await phone.locator('body[data-phase=countdown]').waitFor()
    assert(await gift.isHidden())
    await phone
      .locator('body[data-phase=race] #gift[data-item="Empty"]')
      .waitFor()
    const session = await phone.context().newCDPSession(phone)
    async function touch(type, ...buttons) {
      const points = await Promise.all(
        buttons.map(async (button, id) => {
          const r = await button.boundingBox()
          return { id: id + 1, x: r.x + r.width / 2, y: r.y + r.height / 2 }
        }),
      )
      await session.send('Input.dispatchTouchEvent', {
        type: 'touch' + type,
        touchPoints: points,
      })
    }
    // An empty press held over the first gift row must not spend the new Dash.
    await touch('Start', gift)
    await phone.locator('#gift[data-item="Dash"]').waitFor({ timeout: 45000 })
    await tv.locator('#pane0 .prize', { hasText: 'Dash' }).waitFor()
    assert.equal(controls.at(-1).use, 1)
    await touch('End')
    await phone.screenshot({ path: out + '/pickup.png' })
    const brake = phone.locator('#brake')
    await touch('Start', brake)
    await touch('Start', brake, gift)
    await tv.locator('#pane0 .indicator', { hasText: 'BRAKE' }).waitFor()
    assert(controls.some((m) => m.brake && m.use === 2))
    await touch('End')
    assert.equal(await gift.getAttribute('data-item'), 'Dash')
    // Only the fresh, unbraked press spends the gift.
    await gift.tap()
    await tv.locator('#pane0 .prize', { hasText: 'TURBO' }).waitFor()
    await phone.locator('#gift[data-item="Empty"]').waitFor()
    assert.equal(controls.at(-1).use, 3)
    await tv.screenshot({ path: out + '/turbo.png' })
    await session.detach()
  },
)
