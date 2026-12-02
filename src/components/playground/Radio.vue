<script setup lang="ts">
import { computed, onScopeDispose, ref, watch } from 'vue'
import { clamp, useDrag, useFrames } from './interaction'
const props=defineProps<{active:boolean}>()
const dial=ref(27), heard=ref(false), held=ref(false), phase=ref(0), error=ref('')
const stations=['雨巷','潮汐','海鸥','放映室']
const band=computed(()=>Math.min(3,Math.floor(dial.value/25)))
const frequency=computed(()=>(88+dial.value*.2).toFixed(1))
let velocity=0, priorAngle=0, lastTime=0, cx=0,cy=0
let audio:AudioContext|undefined, filter:BiquadFilterNode|undefined, gain:GainNode|undefined, bird:OscillatorNode|undefined, birdLevel:GainNode|undefined
function closeAudio(){
  heard.value=false
  if(audio) void audio.close().catch(()=>{})
  audio=undefined; filter=undefined;gain=undefined;bird=undefined;birdLevel=undefined
}
function tune(){
  if(!audio || !filter || !gain || !bird || !birdLevel) return
  const b=band.value,t=audio.currentTime
  filter.type=b===3?'highpass':'lowpass'
  filter.frequency.setTargetAtTime([3900,620,1600,5400][b],t,.09)
  gain.gain.setTargetAtTime([.085,.075+.045*Math.sin(t*.84),.029,.04][b],t,.08)
  bird.frequency.setTargetAtTime(830+340*Math.sin(t*3.8),t,.04)
  birdLevel.gain.setTargetAtTime(b===2? .037*Math.pow(Math.max(0,Math.sin(t*1.9)),6):0,t,.04)
}
async function sound(){
  if(audio){closeAudio();return}
  try{
    const ctx=new AudioContext();audio=ctx
    const src=ctx.createBufferSource(),buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
    src.buffer=buffer;src.loop=true;filter=ctx.createBiquadFilter();gain=ctx.createGain();gain.gain.value=0
    src.connect(filter).connect(gain).connect(ctx.destination);src.start()
    bird=ctx.createOscillator();bird.type='sine';birdLevel=ctx.createGain();birdLevel.gain.value=0;bird.connect(birdLevel).connect(ctx.destination);bird.start()
    await ctx.resume()
    if(audio!==ctx)return
    heard.value=true;error.value='';tune();wake()
  }catch{closeAudio();error.value='此浏览器未能打开音频'}
}
const wake=useFrames(()=>props.active,dt=>{
  if(!held.value){
    velocity*=Math.exp(-dt*8)
    dial.value=clamp(dial.value+velocity*dt,0,100)
    if(Math.abs(velocity)<2)dial.value+=(Math.round(dial.value)-dial.value)*(1-Math.exp(-dt*18))
  }
  if(heard.value){phase.value+=dt*5;tune()}
  return heard.value || Math.abs(velocity)>.15 || Math.abs(dial.value-Math.round(dial.value))>.002
})
const knob=useDrag(()=>props.active,e=>{
  const a=Math.atan2(e.clientY-cy,e.clientX-cx),delta=Math.atan2(Math.sin(a-priorAngle),Math.cos(a-priorAngle))*22
  if(Math.abs(delta)>.01){velocity=clamp(delta/Math.max(.016,(e.timeStamp-lastTime)/1000),-70,70);dial.value=clamp(dial.value+delta,0,100);priorAngle=a;lastTime=e.timeStamp}
},released=>{held.value=false;if(!released)velocity=0;wake()},e=>{
  const box=(e.currentTarget as HTMLElement).getBoundingClientRect();cx=box.x+box.width/2;cy=box.y+box.height/2
  priorAngle=Math.atan2(e.clientY-cy,e.clientX-cx);lastTime=e.timeStamp;held.value=true;velocity=0
})
watch(()=>props.active,v=>{if(!v)closeAudio()});onScopeDispose(closeAudio)
const trace=computed(()=>Array.from({length:90},(_,i)=>i*2+','+(17+Math.sin(i*(.19+band.value*.04)+phase.value)*Math.sin(i*.11-phase.value*.3)*11)).join(' '))
</script>
<template><div class="apparatus radio" :data-band="band">
<div class="radio-case"><div class="radio-face"><span>FROSTWICK FM</span><b>{{ frequency }} <small>MHz</small></b></div>
<div class="radio-scale"><i :style="{left:dial+'%'}"/></div>
<div class="receiver"><div><svg viewBox="0 0 180 34"><polyline :points="trace" fill="none" stroke="#b5d69c"/></svg><small>88　·　92　·　96　·　100　·　108</small></div>
<button class="brass-knob grip" aria-label="调谐旋钮" v-on="knob" @keydown.left.prevent="dial=clamp(Math.round(dial)-1,0,100)" @keydown.right.prevent="dial=clamp(Math.round(dial)+1,0,100)" :style="{transform:'rotate('+(dial*2.7-135)+'deg)'}"><i/></button></div></div>
<div class="bench-controls"><output>{{ error || stations[band] }}</output><button @click="sound" :aria-pressed="heard">{{ heard?'静音':'开启声音' }}</button></div>
</div></template>
