// Verify scene changes while a controller remains connected to the same room.
import assert from 'node:assert/strict'
import { rehearse } from './phone.mjs'
await rehearse('setup-live', '', async ({ tv, phone, out }) => {
  const code = await tv.locator('#code').textContent()
  for (const [choice, name] of [
    ['lindsay', 'Citrus Crossing'],
    ['francisco', 'Japantown Dash'],
    ['segundo', 'Jetstream Junction'],
    ['snoqualmie', 'Evergreen Rally'],
    ['longbeach', 'Retro Row'],
    ['hood', 'Rosemary Run'],
    ['snow', 'Snow Circuit'],
  ]) {
    await phone.locator('#ready').tap()
    await tv.locator('#start:enabled').waitFor()
    await tv.locator('#chooser').click()
    await tv.locator('#' + choice).click()
    if (choice === 'francisco' || choice === 'snow')
      await tv.locator('#director').click()
    await tv.locator('#apply').click()
    await tv.locator('#course', { hasText: name }).waitFor()
    await tv.locator('#seat0 strong', { hasText: 'Connected' }).waitFor()
    assert.equal(await tv.locator('#code').textContent(), code)
    assert.equal(await phone.locator('#seat').textContent(), 'Player 1')
    assert(await tv.locator('#start').isDisabled())
    assert(await tv.locator('#warn').isHidden())
    if (choice === 'francisco') {
      await phone.waitForFunction(
        () => document.querySelector('#chase').width > 300,
      )
      await tv.screenshot({ path: out + '/paired.png' })
    }
  }
  await tv.locator('#chooser').click()
  await tv.locator('#cup').click()
  await tv.locator('#apply').click()
  await phone.locator('#controller[data-mode=cup]').waitFor()
  await tv.locator('#chooser').click()
  await tv.locator('#battle').click()
  await tv.locator('#apply').click()
  await phone.locator('#controller[data-mode=battle]').waitFor()
  await phone.locator('#ready').tap()
  await tv.locator('#start:enabled').click()
  await tv.locator('body[data-phase=race] #game').waitFor()
  assert.equal(await tv.locator('#code').textContent(), code)
  console.log(
    'Seven tracks, two TV settings, cup and arena on a single phone pairing',
  )
})
