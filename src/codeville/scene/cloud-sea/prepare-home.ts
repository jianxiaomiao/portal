import type { PreparedClouds } from './index.js'

export function prepareHomeClouds(signal: AbortSignal): Promise<PreparedClouds | undefined> {
  return new Promise(resolve => {
    if (signal.aborted) return resolve(undefined)
    let worker: Worker
    try {
      worker = new Worker(new URL('./prepare.worker.js', import.meta.url), { type: 'module' })
    } catch { return resolve(undefined) }
    function finish(data?: PreparedClouds) {
      signal.removeEventListener('abort', cancel)
      worker.terminate()
      resolve(data)
    }
    function cancel() { finish() }
    signal.addEventListener('abort', cancel, { once: true })
    worker.onmessage = event => finish(event.data)
    worker.onerror = event => {
      event.preventDefault()
      cancel()
    }
    worker.onmessageerror = cancel
  })
}
