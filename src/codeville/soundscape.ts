import type { WorldState } from './worldState'

type Cue = 'page' | 'stamp' | 'festival' | 'water' | 'bird' | 'car' | 'canopy'

/** One graph per town. Only a trusted sound-button gesture creates or resumes it. */
export class Soundscape {
  private ctx?: AudioContext
  private bus?: GainNode
  private noise?: AudioBuffer
  private beds: GainNode[] = []
  private nodes = new Set<AudioNode>()
  private unsubscribe?: () => void
  private drip?: ReturnType<typeof setTimeout>
  private revision = 0
  private disposed = false
  enabled = false
  ducked = false
  private world: WorldState
  constructor(world: WorldState) { this.world = world }

  private pan(ctx: AudioContext, at: number, dest: AudioNode) {
    const pan = ctx.createStereoPanner()
    pan.pan.value = at
    pan.connect(dest)
    return pan
  }
  private build(ctx: AudioContext) {
    this.bus = ctx.createGain()
    this.bus.gain.value = 0
    this.bus.connect(ctx.destination)
    this.nodes.add(this.bus)
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const samples = this.noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    // River, canopy rain, winter air, wind in leaves and distant night hum.
    let rainFilter!: BiquadFilterNode
    for (const [i, hz] of [490, 2600, 360, 1150, 170].entries()) {
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
      const pan = this.pan(ctx, [-.62,.28,-.22,.64,.1][i], this.bus)
      source.buffer = this.noise
      source.loop = true
      filter.type = i === 2 ? 'lowpass' : 'bandpass'
      filter.frequency.value = hz
      if (i === 1) rainFilter = filter
      filter.Q.value = i === 1 ? .42 : .75
      gain.gain.value = 0
      source.connect(filter).connect(gain).connect(pan)
      source.start(0, i * .41)
      this.beds.push(gain)
      for (const node of [pan,source,filter,gain]) this.nodes.add(node)
    }
    const lfo = ctx.createOscillator(), depth = ctx.createGain()
    lfo.frequency.value = .31
    depth.gain.value = 170
    lfo.connect(depth).connect(rainFilter.frequency)
    lfo.start()
    this.nodes.add(lfo); this.nodes.add(depth)
    this.unsubscribe = this.world.subscribe((state, old) => {
      this.mix()
      if (state.festival !== 'none' && state.festival !== old.festival) this.cue('festival')
    })
    this.mix()
  }
  private canopy = () => {
    clearTimeout(this.drip)
    if (!this.enabled || this.ducked || this.world.state.weather!=='rain') return
    this.drip=setTimeout(()=>{
      this.cue('canopy',Math.random()*1.3-.65)
      this.canopy()
    },210+Math.random()*540)
  }
  private ramp(param: AudioParam, to: number, seconds: number) {
    const now = this.ctx!.currentTime
    if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now)
    else { const value = param.value; param.cancelScheduledValues(now); param.setValueAtTime(value, now) }
    param.linearRampToValueAtTime(to, now + seconds)
  }
  private mix() {
    const s = this.world.state, rain=s.weather==='rain', cold=s.weather==='snow'||s.season==='winter'
    const levels = [rain || cold ? .011 : .038, rain ? .095 : 0, cold ? .057 : 0,
      s.weather==='wind' ? .083 : .009, s.timeOfDay==='night' ? .047 : 0]
    this.canopy()
    this.beds.forEach((g,i) => this.ramp(g.gain,levels[i],1.5))
  }
  private volume() { this.canopy(); if (this.bus) this.ramp(this.bus.gain,this.enabled && !this.ducked ? .67 : 0,.28) }
  async toggle() {
    if (this.disposed) return false
    const rev = ++this.revision
    if (this.enabled) { this.enabled = false; this.volume(); return false }
    try {
      if (!this.ctx) { this.ctx = new AudioContext(); this.build(this.ctx) }
      await this.ctx.resume()
      if (this.disposed || rev !== this.revision) return this.enabled
      this.enabled = this.ctx.state === 'running'
      this.volume()
    } catch { this.enabled = false }
    return this.enabled
  }
  duck(value: boolean) { this.ducked=value; this.volume() }
  cue(kind: Cue, x = 0) {
    const c = this.ctx
    if (!c || !this.bus || !this.enabled || this.ducked || c.state !== 'running') return
    const play = (hz: number, end: number, duration: number, peak: number, delay=0, rustle=false) => {
      const t=c.currentTime+delay, gain=c.createGain(), filter=c.createBiquadFilter()
      const source=rustle ? c.createBufferSource() : c.createOscillator()
      if (source instanceof OscillatorNode) {
        source.type=kind==='stamp'||kind==='car'?'triangle':'sine'
        source.frequency.setValueAtTime(hz,t); source.frequency.exponentialRampToValueAtTime(end,t+duration)
      } else source.buffer=this.noise!
      filter.type=rustle?'bandpass':'lowpass'; filter.frequency.value=rustle?hz:3400
      const pan=this.pan(c,Math.max(-1,Math.min(1,x)),this.bus!)
      gain.gain.setValueAtTime(.00001,t); gain.gain.exponentialRampToValueAtTime(peak,t+.008)
      gain.gain.exponentialRampToValueAtTime(.00001,t+duration)
      source.connect(filter).connect(gain).connect(pan)
      const voice=[source,filter,gain,pan]
      for (const node of voice) this.nodes.add(node)
      source.onended=()=>{for(const node of voice){node.disconnect();this.nodes.delete(node)}}
      source.start(t); source.stop(t+duration+.015)
    }
    if(kind==='festival'){play(784,784,.72,.065);play(1175,1175,.75,.029,.09);play(1568,1568,.56,.013,.16)}
    if(kind==='stamp'){play(285,106,.074,.19);play(1650,900,.042,.10,0,true)}
    if(kind==='canopy')play(440+Math.random()*210,170,.045,.027)
    if(kind==='page')play(1550,600,.14,.05,0,true)
    if(kind==='water'){play(630,218,.16,.082);play(1100,540,.17,.032,.062,true)}
    if(kind==='bird'){play(1940,2530,.084,.034);play(2280,1710,.09,.024,.106)}
    if(kind==='car'){play(349,344,.125,.058);play(440,434,.119,.023)}
  }
  dispose() {
    this.disposed = true; this.enabled=false; this.revision++
    clearTimeout(this.drip)
    this.unsubscribe?.()
    for (const node of this.nodes) {
      if (node instanceof AudioScheduledSourceNode) { node.onended=null; try {node.stop()} catch {} }
      node.disconnect()
    }
    this.nodes.clear(); this.beds=[]; this.noise=undefined; this.bus=undefined
    if(this.ctx) void this.ctx.close().catch(()=>{})
    this.ctx=undefined
  }
}
