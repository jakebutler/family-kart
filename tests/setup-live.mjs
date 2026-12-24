// Verify scene changes while a controller remains connected to the same room.
import assert from 'node:assert/strict'
import { rehearse } from './phone.mjs'
await rehearse('setup-live', '', async ({ tv, phone, out }) => {
  for (const [width, height] of [
    [1366, 768],
    [1456, 848],
    [1280, 720],
    [1920, 1080],
  ]) {
    await tv.setViewportSize({ width, height })
    await tv.locator('#chooser').click()
    await tv.locator('#info').evaluate(async (el) => {
      await Promise.all(
        el
          .getAnimations({ subtree: true })
          .map((a) => a.finished.catch(() => {})),
      )
    })
    if (width === 1456) await tv.screenshot({ path: out + '/setup.png' })
    const pinned = ['.setup > header', '.setup .tuning', '.setup > footer']
    const before = await Promise.all(
      pinned.map((s) => tv.locator(s).boundingBox()),
    )
    for (const box of before) {
      assert(
        box && box.y >= 0 && box.y + box.height <= height,
        `Setup controls clipped at ${width}x${height}: ${JSON.stringify(before)}`,
      )
    }
    const cards = await tv.locator('.setup .picks .choice').evaluateAll((els) =>
      els.map((el) => {
        const box = el.getBoundingClientRect()
        return {
          name: el.textContent.trim(),
          fits: el.scrollHeight <= el.clientHeight + 1,
          contentFits: [...el.querySelectorAll('.picture, strong, span')].every(
            (child) => {
              const content = child.getBoundingClientRect()
              return content.top >= box.top && content.bottom <= box.bottom
            },
          ),
        }
      }),
    )
    assert(cards.length > 1, 'Course cards are present')
    for (const card of cards) {
      assert(
        card.fits && card.contentFits,
        `Course content clipped at ${width}x${height}: ${card.name}`,
      )
    }
    await tv.locator('.setup .picks').evaluate((el) => {
      el.scrollTop = el.scrollHeight
    })
    const studio = await tv.locator('.setup .picks a.builder').boundingBox()
    const grid = await tv.locator('.setup .picks').boundingBox()
    assert(
      studio &&
        grid &&
        studio.y >= grid.y - 1 &&
        studio.y + studio.height <= grid.y + grid.height + 1,
      'Track Studio is reachable in the course grid',
    )
    const after = await Promise.all(
      pinned.map((s) => tv.locator(s).boundingBox()),
    )
    assert.deepEqual(
      after,
      before,
      'Scrolling courses moved pinned setup controls',
    )
    await tv.locator('#close').click()
  }
  await tv.setViewportSize({ width: 752, height: 423 })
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
    await phone.locator('#ready').tap({ force: true })
    await tv.locator('#start:enabled').waitFor()
    await tv.locator('#chooser').click()
    await tv.locator('#' + choice).click()
    if (choice === 'francisco' || choice === 'snow')
      await tv.locator('#director').click()
    await tv.locator('#apply').click()
    await tv.locator('#course', { hasText: name }).waitFor()
    await tv.locator('#seat0 strong', { hasText: 'Getting ready' }).waitFor()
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
  await phone.locator('#ready').tap({ force: true })
  await tv.locator('#start:enabled').click()
  await tv.locator('body[data-phase=race] #game').waitFor()
  assert.equal(await tv.locator('#code').textContent(), code)
  console.log(
    'Seven tracks, two TV settings, cup and arena on a single phone pairing',
  )
})
