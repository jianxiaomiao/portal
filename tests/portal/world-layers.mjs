import assert from 'node:assert/strict'
import { ResourceLayers } from '../../src/codeville/scene/resourceLayers.ts'
import { WorldState } from '../../src/codeville/worldState.ts'

const world = new WorldState()
const updates = []
const off = world.subscribe((next, previous) => updates.push({next, previous}))
world.set({weather:'rain', season:'spring'})
world.set({timeOfDay:'dusk', festival:'lanterns'})
assert.throws(() => world.set({season:'summer', weather:'invalid'}), RangeError)
assert.equal(world.state.season, 'spring')
off()
world.set({festival:'none'})
assert.equal(updates.length, 2)
assert.equal(updates[1].previous.timeOfDay, 'day')
assert.equal(updates[1].next.weather, 'rain')

const layers = new ResourceLayers()
const events = []
const resource = id => ({
  attach: () => events.push('attach ' + id),
  dispose: () => events.push('dispose ' + id),
})
await layers.loadBase(async () => resource('base'))
await layers.select('living', 'early', async () => assert.fail('living mounted before the first frame'))
layers.firstFrameRendered()
await layers.select('living', 'residents', async () => resource('residents'))
let finish, signal
const late = layers.select('overlay', 'A', async request => {
  signal = request
  return new Promise(resolve => { finish = resolve })
})
await layers.select('overlay', 'B', async () => resource('B'))
assert.ok(signal.aborted)
finish(resource('A'))
await late
await layers.select('overlay', 'B', async () => assert.fail('duplicate overlay mount'))
await layers.select('overlay')
await assert.rejects(layers.select('overlay', 'C', async () => { throw Error('interrupted') }))
await layers.select('overlay', 'C', async () => resource('C'))
layers.dispose()
layers.dispose()
assert.deepEqual(events, ['attach residents','attach B','dispose A','dispose B','attach C','dispose C','dispose residents','dispose base'])
console.log('WorldState、首帧门控、节日切换竞态、重试与卸载通过')
