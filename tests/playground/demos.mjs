import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { browser, ready, select, output } from './browser.mjs'
import { actions as physics } from './phase-B.mjs'
import { actions as optics } from './phase-C.mjs'
import { actions as paper } from './phase-D.mjs'
import { actions as toys } from './phase-E.mjs'
const temp = await mkdtemp(join(tmpdir(), 'codeville-films-'))
const ffmpeg = process.env.FFMPEG
// Record the signal connected to the radio speaker. No input device is opened.
async function tapRadio(page) {
  await page.evaluate(() => {
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (dest, ...args) {
      if (this instanceof AnalyserNode && dest === this.context.destination) {
        const stream = this.context.createMediaStreamDestination()
        connect.call(this, stream)
        const recorder = new MediaRecorder(stream.stream, {
          mimeType: 'audio/webm;codecs=opus',
        })
        const parts = []
        window.radioTrack = new Promise((resolve) => {
          recorder.ondataavailable = (e) => parts.push(e.data)
          recorder.onstop = async () =>
            resolve(
              Array.from(new Uint8Array(await new Blob(parts).arrayBuffer())),
            )
        })
        recorder.start()
        window.audioStarted = performance.now()
        window.recorder = recorder
      }
      return connect.call(this, dest, ...args)
    }
  })
}
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await ready(page)
  await page.locator('.fresh').click()
  await page.waitForFunction(
    () => document.querySelector('.deck-count').textContent === '2/18',
  )
  await tapRadio(page)
  for (const [id, action] of Object.entries({
    ...physics,
    ...optics,
    ...paper,
    ...toys,
  })) {
    const num = Number(id),
      name = id.padStart(2, '0')
    await select(page, num)
    const video =
      num === 5 && ffmpeg ? join(temp, 'radio.webm') : output + name + '.webm'
    await page.screencast.start({
      path: video,
      size: { width: 1440, height: 900 },
    })
    const start = await page.evaluate(() => performance.now())
    await page.screencast.showActions({ cursor: 'pointer', duration: 300 })
    await page.waitForTimeout(400)
    if (num === 8) {
      await page.getByRole('button', { name: '打印小票' }).click()
      await page.waitForSelector('.receipt[data-state="ready"]')
      await page.waitForTimeout(550)
      const b = await page.locator('.ticket').boundingBox()
      await page.mouse.move(b.x + b.width / 2, b.y + b.height * 0.8)
      await page.mouse.down()
      await page.mouse.move(b.x + b.width / 2 + 22, b.y + b.height * 0.8 + 38, {
        steps: 16,
      })
      await page.waitForTimeout(320)
      await page.mouse.up()
    } else await action(page, 0)
    if (num === 9)
      await page.waitForSelector('.photo[data-developed="1"]', {
        timeout: 20000,
      })
    if (num === 7) await page.waitForTimeout(900)
    if (num === 6) {
      await page.locator('.lens-surface').focus()
      for (let j = 0; j < 6; j++) await page.keyboard.press('ArrowLeft')
    }
    await page.waitForTimeout(500)
    await page.screencast.hideActions()
    await page.screenshot({ path: output + name + '.jpg', quality: 88 })
    await page.screencast.stop()
    if (num === 5 && ffmpeg) {
      const bytes = await page.evaluate(async () => {
        if (window.recorder.state === 'recording') window.recorder.stop()
        return await window.radioTrack
      })
      const audio = join(temp, 'sound.webm')
      await writeFile(audio, Buffer.from(bytes))
      const offset =
        ((await page.evaluate(() => window.audioStarted)) - start) / 1000
      execFileSync(
        ffmpeg,
        [
          '-y',
          '-i',
          video,
          '-itsoffset',
          String(offset),
          '-i',
          audio,
          '-map',
          '0:v:0',
          '-map',
          '1:a:0',
          '-c',
          'copy',
          output + '05.webm',
        ],
        { stdio: 'pipe' },
      )
    }
    console.log('Captured', name)
  }
} finally {
  await browser.close()
}
