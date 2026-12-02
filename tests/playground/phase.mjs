import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { browser, ready, select, output } from './browser.mjs'
const phase = process.argv[2]
try {
  const actions = (await import('./phase-' + phase + '.mjs')).actions
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await ready(page)
  const rounds = {}
  for (const [id, action] of Object.entries(actions)) {
    const n = Number(id),
      num = String(n).padStart(2, '0')
    await select(page, n)
    await page.screencast.start({
      path: output + num + '.webm',
      size: { width: 1440, height: 900 },
    })
    await page.waitForTimeout(350)
    for (let i = 0; i < 20; i++) {
      await action(page, i)
      if (i === 0) {
        await page.waitForTimeout(280)
        await page.screenshot({ path: output + num + '.jpg', quality: 89 })
        await page.waitForTimeout(400)
        await page.screencast.stop()
      }
    }
    rounds[num] = 20
    console.log('PASS', num, '20 rounds')
  }
  assert.deepEqual(errors, [])
  await writeFile(
    output + 'phase-' + phase + '.json',
    JSON.stringify({ rounds, errors, browser: browser.version() }, null, 2) +
      '\n',
  )
} finally {
  await browser.close()
}
