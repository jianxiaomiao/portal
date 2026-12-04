import type { WorldState } from './worldState'

type Bed = 'day' | 'rain' | 'night'
const effects = {
  stamp: { file: 'sfx-stamp', level: .72 },
  festival: { file: 'sfx-chime', level: .53 },
  water: { file: 'sfx-water', level: .64 },
  page: { file: 'sfx-page', level: .22 },
} as const
type Cue = keyof typeof effects
type Voice = { source: AudioBufferSourceNode; gain: GainNode; pan?: StereoPannerNode }

export class Soundscape {
  private world: WorldState
  private ctx?: AudioContext
  private bus?: GainNode
  private air?: BiquadFilterNode
  private buffers = new Map<string, Promise<AudioBuffer | undefined>>()
  private loading = new AbortController()
  private beds = new Map<Bed, Voice>()
  private voices = new Set<Voice>()
  private unsubscribe?: () => void
  private retire?: ReturnType<typeof setTimeout>
  private mixVersion = 0
  private gesture = 0
  private lastPage = -Infinity
  private disposed = false
  enabled = false
  ducked = false

  constructor(world: WorldState) { this.world = world }

  private ramp(param: AudioParam, value: number, seconds: number) {
    const now = this.ctx!.currentTime
    if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now)
    else {
      const current = param.value
      param.cancelScheduledValues(now)
      param.setValueAtTime(current, now)
    }
    param.linearRampToValueAtTime(value, now + seconds)
  }

  private init() {
    const ctx = this.ctx = new AudioContext()
    this.bus = ctx.createGain()
    this.bus.gain.value = 0
    this.bus.connect(ctx.destination)
    this.air = ctx.createBiquadFilter()
    this.air.type = 'lowpass'
    this.air.Q.value = .55
    this.air.connect(this.bus)
    this.unsubscribe = this.world.subscribe((state, previous) => {
      if (!this.enabled) return
      if (state.weather !== previous.weather || state.season !== previous.season || state.timeOfDay !== previous.timeOfDay) void this.mix()
      if (state.festival !== 'none' && state.festival !== previous.festival) void this.cue('festival')
    })
    return ctx
  }

  private sample(file: string) {
    const cached = this.buffers.get(file)
    if (cached) return cached
    const ctx = this.ctx!
    const signal = this.loading.signal
    const request = (async () => {
      try {
        const response = await fetch(import.meta.env.BASE_URL + 'audio/' + file + '.mp3', { signal })
        if (!response.ok) throw Error('sample unavailable')
        const bytes = await response.arrayBuffer()
        if (signal.aborted) return
        const decoded = await ctx.decodeAudioData(bytes)
        if (signal.aborted) return
        if (file.startsWith('ambience-')) {
          // The splice is baked into the MP3. Taper the decoded edge to remove
          // sub-frame codec ringing where Web Audio wraps its loop cursor.
          const end = Math.min(decoded.length, Math.round(10 * decoded.sampleRate))
          const edge = Math.min(Math.round(.0025 * decoded.sampleRate), end >> 1)
          for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
            const pcm = decoded.getChannelData(ch)
            for (let i = 0; i < edge; i++) {
              const gain = i / edge
              pcm[i] *= gain
              pcm[end - 1 - i] *= gain
            }
          }
        }
        return decoded
      } catch {
        this.buffers.delete(file)
      }
    })()
    this.buffers.set(file, request)
    return request
  }

  private voice(buffer: AudioBuffer, target: AudioNode, level: number, pan?: number): Voice {
    const ctx = this.ctx!, source = ctx.createBufferSource(), gain = ctx.createGain()
    source.buffer = buffer
    gain.gain.value = level
    source.connect(gain)
    const voice: Voice = { source, gain }
    if (pan !== undefined) {
      voice.pan = ctx.createStereoPanner()
      voice.pan.pan.value = Math.max(-1, Math.min(1, pan))
      gain.connect(voice.pan).connect(target)
    } else gain.connect(target)
    this.voices.add(voice)
    source.onended = () => this.release(voice)
    return voice
  }

  private release(voice: Voice) {
    if (!this.voices.delete(voice)) return
    voice.source.onended = null
    voice.source.stop()
    voice.source.disconnect()
    voice.gain.disconnect()
    voice.pan?.disconnect()
  }

  private async mix() {
    const version = ++this.mixVersion
    const { weather, season, timeOfDay } = this.world.state
    const night = timeOfDay === 'night' ? 1 : timeOfDay === 'dusk' ? .48 : 0
    const rain = weather === 'rain'
    const levels: Record<Bed, number> = {
      day: rain ? 0 : .78 * (1 - night),
      night: rain ? 0 : .67 * night,
      rain: rain ? .83 : 0,
    }
    const cutoff = season === 'winter' || weather === 'snow' ? 2700 : weather === 'wind' ? 4400 : 10500 - night * 4900
    this.ramp(this.air!.frequency, cutoff, 1.5)
    const desired = (Object.keys(levels) as Bed[]).filter(id => levels[id] > 0)
    const samples = await Promise.all(desired.map(id => this.sample('ambience-' + id)))
    if (version !== this.mixVersion || !this.enabled || this.disposed || !samples.some(Boolean)) return
    clearTimeout(this.retire)
    desired.forEach((id, i) => {
      if (this.beds.has(id) || !samples[i]) return
      const voice = this.voice(samples[i]!, this.air!, 0)
      voice.source.loop = true
      // The files carry gapless LAME metadata and exactly ten seconds of loop material.
      voice.source.loopEnd = Math.min(10, samples[i]!.duration)
      voice.source.start()
      this.beds.set(id, voice)
    })
    for (const [id, voice] of this.beds) this.ramp(voice.gain.gain, levels[id], 1.5)
    this.retire = setTimeout(() => {
      for (const [id, voice] of this.beds) {
        if (levels[id] > 0) continue
        this.release(voice)
        this.beds.delete(id)
      }
    }, 1550)
  }

  async toggle() {
    if (this.disposed) return false
    const gesture = ++this.gesture
    if (this.enabled) {
      this.enabled = false
      this.mixVersion++
      this.volume()
      return false
    }
    try {
      const ctx = this.ctx ?? this.init()
      await ctx.resume()
      if (gesture !== this.gesture || this.disposed) return this.enabled
      this.enabled = ctx.state === 'running'
      if (this.enabled) {
        this.volume()
        void this.mix()
      }
    } catch { this.enabled = false }
    return this.enabled
  }

  private volume() {
    if (this.bus) this.ramp(this.bus.gain, this.enabled && !this.ducked ? .67 : 0, .28)
  }
  duck(value: boolean) {
    if (value !== this.ducked) this.gesture++
    this.ducked = value
    this.volume()
  }

  async cue(kind: Cue, pan = 0) {
    if (!this.enabled || this.ducked || this.ctx?.state !== 'running') return
    const started = performance.now(), gesture = this.gesture
    if (kind === 'page') {
      if (started - this.lastPage < 160) return
      this.lastPage = started
    }
    const { file, level } = effects[kind]
    const buffer = await this.sample(file)
    if (!buffer || gesture !== this.gesture || !this.enabled || this.ducked || performance.now() - started > 1400) return
    const voice = this.voice(buffer, this.bus!, level, kind === 'water' ? pan : undefined)
    if (kind === 'festival') voice.source.playbackRate.value = .97 + Math.random() * .06
    voice.source.start()
  }

  dispose() {
    this.disposed = true
    this.enabled = false
    this.gesture++
    this.mixVersion++
    clearTimeout(this.retire)
    this.unsubscribe?.()
    this.unsubscribe = undefined
    this.loading.abort()
    for (const voice of this.voices) this.release(voice)
    this.beds.clear()
    this.buffers.clear()
    this.air?.disconnect()
    this.bus?.disconnect()
    if (this.ctx) void this.ctx.close().catch(() => {})
    this.air = undefined
    this.bus = undefined
    this.ctx = undefined
  }
}
