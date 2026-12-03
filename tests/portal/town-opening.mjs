import assert from 'node:assert/strict'
import test from 'node:test'
import { createTownOpeningClock, openingStages } from '../../src/components/townOpening.ts'

function sample(advance, frames, sceneReady) {
  return Array.from({ length: frames }, () => advance(16, sceneReady))
}

test('the east gate unlocks once and both sides draw during a pause at 60%', () => {
  const frames = sample(createTownOpeningClock(true), 220, true)
  const stopped = frames.filter(frame => frame.progress === 60)
  const west = openingStages.findIndex(stage => stage.id === 'west')
  const east = openingStages.findIndex(stage => stage.id === 'east')
  const cloudEnd = openingStages.findIndex(stage => stage.id === 'cloud-end')

  assert.ok(stopped.length > 20)
  assert.ok(stopped[0].elapsed[west] > 0)
  assert.equal(stopped[0].elapsed[east], 0)
  assert.ok(stopped.at(-1).elapsed[west] - stopped[0].elapsed[west] > 400)
  assert.ok(stopped.at(-1).elapsed[east] > 400)
  assert.equal(stopped.at(-1).elapsed[cloudEnd], null)

  const firstMoveAfterPause = frames.find(frame => frame.progress > 60)
  assert.ok(firstMoveAfterPause.elapsed[east] > stopped.at(-1).elapsed[east])
  assert.equal(frames.at(-1).seam, 1)
})

test('late scene readiness holds the pen while ink finishes and then allows the reveal', () => {
  const advance = createTownOpeningClock(false)
  const waiting = sample(advance, 175, false)
  const late = waiting.at(-1)

  assert.equal(late.progress, 90)
  assert.deepEqual(late.elapsed, openingStages.map(stage => stage.duration))
  assert.ok(waiting.every(frame => frame.seam === 0))

  const resumed = sample(advance, 40, true)
  assert.ok(resumed[0].progress > 90)
  assert.equal(resumed.at(-1).seam, 1)
})

test('an early 3D frame still waits for the final ink before opening the curtain', () => {
  const frames = sample(createTownOpeningClock(false), 190, true)
  const atEnd = frames.find(frame => frame.progress === 100)
  const firstSeam = frames.find(frame => frame.seam > 0)

  assert.equal(atEnd.seam, 0)
  assert.ok(atEnd.elapsed.at(-1) < openingStages.at(-1).duration)
  assert.deepEqual(firstSeam.elapsed, openingStages.map(stage => stage.duration))
  assert.equal(frames.at(-1).seam, 1)
})
