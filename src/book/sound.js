// All sources feed a user-controlled master. Only the sea and the filament loop.
export class Sound {
 enabled=false;inside=false;voices=new Map();
 set(on){
   if(on){
     this.ctx??=new AudioContext();
     if(!this.master){this.master=this.ctx.createGain();this.master.gain.value=.62;this.master.connect(this.ctx.destination);}
     this.ctx.resume().catch(()=>{});this.enabled=true;
     if(this.inside)this.ambience();
   }else{this.enabled=false;this.stopAll();this.ctx?.suspend().catch(()=>{});}
 }
 watch(source,nodes,scope){
   const clean=()=>{for(const node of [source,...nodes])node.disconnect();this.voices.delete(source);};
   this.voices.set(source,{scope,clean});source.onended=clean;
 }
 stopAll(scope){
   for(const [source,v] of [...this.voices])if(!scope||scope===v.scope){source.onended=null;try{source.stop();}catch{}v.clean();}
   if(!scope||scope==='chapter'){this.sea=null;this.filament=null;}
 }
 enter(){this.inside=true;if(this.enabled)this.ambience();}
 exit(){this.inside=false;this.endMemory();this.stopAll('chapter');}
 endMemory(){this.stopAll('memory');}
 noise(){
   if(!this.buffer){const c=this.ctx,n=c.sampleRate*2,b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0);
     let seed=417,value=0;for(let i=0;i<n;i++){seed=seed*16807%2147483647;value=.91*value+.09*(2*seed/2147483647-1);a[i]=value;}this.buffer=b;
   }return this.buffer;
 }
 ambience(){
   if(this.sea||!this.enabled||!this.inside)return;
   const c=this.ctx,sea=c.createBufferSource(),g=c.createGain(),filter=c.createBiquadFilter();sea.buffer=this.noise();sea.loop=true;filter.type='lowpass';filter.frequency.value=550;
   sea.connect(filter).connect(g).connect(this.master);g.gain.value=.11;this.watch(sea,[filter,g],'chapter');sea.start();this.sea=g;
   const hum=c.createOscillator(),tone=c.createGain();hum.frequency.value=146.83;tone.gain.value=.0001;hum.connect(tone).connect(this.master);this.watch(hum,[tone],'chapter');hum.start();this.filament=tone;
 }
 update(time,charge,echo){
   if(!this.sea)return;this.sea.gain.value=.12+.045*Math.sin(time*.63)+.03*Math.min(1,echo);
   this.filament.gain.value=.0001+.037*charge*charge;
 }
 postRoll(speed,distance){
   if(!this.enabled||speed<.04)return;const now=this.ctx.currentTime;if(now-(this.lastRoll??-1)<.21/Math.max(.5,speed))return;
   this.lastRoll=now;this.note(138+speed*44,.08,'triangle',.027,distance*1.4-.7);
 }
 rustle(scope='book'){
   if(!this.enabled)return;const c=this.ctx,s=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain(),now=c.currentTime;
   s.buffer=this.noise();filter.type='bandpass';filter.frequency.setValueAtTime(790,now);filter.frequency.exponentialRampToValueAtTime(390,now+.34);
   g.gain.setValueAtTime(.001,now);g.gain.linearRampToValueAtTime(.37,now+.08);g.gain.exponentialRampToValueAtTime(.001,now+.38);
   s.connect(filter).connect(g).connect(this.master);this.watch(s,[filter,g],scope);s.start();s.stop(now+.39);
 }
 note(hz,duration=.16,type='sine',level=.055,pan=0,delay=0,scope='chapter'){
   if(!this.enabled)return;const c=this.ctx,start=c.currentTime+delay,osc=c.createOscillator(),gain=c.createGain(),panner=c.createStereoPanner();
   osc.type=type;osc.frequency.setValueAtTime(hz,start);osc.frequency.exponentialRampToValueAtTime(hz*.986,start+duration);
   gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(level,start+.015);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
   panner.pan.value=pan;osc.connect(gain).connect(panner).connect(this.master);this.watch(osc,[gain,panner],scope);osc.start(start);osc.stop(start+duration+.02);
 }
 memoryNote(hz,duration,level,pan,delay=0){this.note(hz,duration,'sine',level,pan,delay,'memory');}
 memoryNoise(hz,duration,level,pan){
   if(!this.enabled)return;
   const c=this.ctx,s=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain(),p=c.createStereoPanner(),now=c.currentTime;
   s.buffer=this.noise();filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.8;p.pan.value=pan;
   g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(level,now+duration*.32);g.gain.exponentialRampToValueAtTime(.0001,now+duration);
   s.connect(filter).connect(g).connect(p).connect(this.master);this.watch(s,[filter,g,p],'memory');s.start();s.stop(now+duration+.01);
 }
 tick(){if(!this.enabled)return;const t=this.ctx.currentTime;if(t-(this.lastTick??-1)<.095)return;this.lastTick=t;this.note(173,.069,'triangle',.033,.34);}
 sweep(){this.note(220,1.24,'sine',.056,-.64);this.note(329.63,1.32,'sine',.045,.12,.25);}
 answer(){this.note(554.37,.50,'sine',.048,.85);this.note(440,.63,'sine',.035,.72,.33);}
 collect(){this.note(659.25,.76,'sine',.043,.28);this.note(880,.62,'sine',.024,.16,.14);}
 get activeChapterSources(){return [...this.voices.values()].filter(v=>(v.scope==='chapter'||v.scope==='memory')).length;}
}
