import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1200 } })
  await page.goto(process.env.PORTAL_TEST_URL || 'http://127.0.0.1:49190/')
  await page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
  await page.locator('#apps').evaluate(el => scrollTo({ top: el.getBoundingClientRect().top + scrollY, behavior: 'instant' }))
  await page.waitForFunction(() => [...document.querySelectorAll('.coral-garden img')].every(img => img.complete && img.naturalWidth))
  const endpoints = await page.locator('.coral-garden').evaluate(el => {
    const scene = el.getBoundingClientRect()
    function outside(element) {
      const box = element.getBoundingClientRect()
      return box.right <= scene.left || box.left >= scene.right || box.bottom <= scene.top || box.top >= scene.bottom
    }
    return [...el.querySelectorAll('.cruise, .bubbles i')].map(element => {
      const animation = element.getAnimations()[0]
      const { duration, delay } = animation.effect.getTiming()
      animation.pause()
      const start = 2 * duration + delay
      animation.currentTime = start + 1
      const startOutside = outside(element)
      animation.currentTime = start + duration - 1
      const endOutside = outside(element)
      animation.currentTime = start + duration * .5
      return { actor: element.className || 'bubble', startOutside, endOutside }
    })
  })
  assert.ok(endpoints.every(e => e.startOutside && e.endOutside))
  const fishCompletelyBehindPanel = await page.locator('.return').evaluate(el => {
    const fish = el.getBoundingClientRect(), panel = document.querySelector('.win-body').getBoundingClientRect()
    return fish.left >= panel.left && fish.right <= panel.right && fish.top >= panel.top && fish.bottom <= panel.bottom
  })
  assert.ok(fishCompletelyBehindPanel)
  const pixels = async () => createHash('sha256').update(await page.locator('.win-body').screenshot()).digest('hex')
  const bodyPngWithFish = await pixels()
  await page.locator('.water-life').evaluate(el => { el.style.visibility = 'hidden' })
  const bodyPngWithoutFish = await pixels()
  assert.equal(bodyPngWithFish, bodyPngWithoutFish)
  const result = { endpoints, fishCompletelyBehindPanel, bodyPngWithFish, bodyPngWithoutFish }
  console.log('PASS', endpoints.length, 'hidden resets and matching panel pixels')
  if (process.env.SEA_EVIDENCE) await writeFile(join(process.env.SEA_EVIDENCE, 'occlusion.json'), JSON.stringify(result, null, 2) + '\n')
} finally {
  await browser.close()
}
