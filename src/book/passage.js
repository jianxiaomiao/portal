import { registerCloseup } from './register.js';
import {ease,clamp} from './paper.js';

export const acts=[
 '在海的尽头，有一座很久没有收到回应的灯塔。',
 '即使如此，守塔人仍然每天擦拭灯芯。他相信，远方或许还有人在寻找方向。',
 '这一次，有人愿意和他一起点亮灯火。',
 '光穿过漫长的黑暗。终于，远方亮起了一点微弱的回应。',
 '即使没有回应，也总有人愿意为远方留一盏灯。'
];
export class ReadingSession{
 completed=new Set();
 keepsakes=new Set();
 earn(story,item){this.completed.add(story);this.keepsakes.add(item);}
}
const wide=[0,0,0,1,0,0];
const darkTower=[-1.38,.44,-.26,1.41,-.17,-.06];
const wheel=[1.98,-.36,1.22,1.68,.06,-.065];
const farBank=[1.07,.80,-.62,1.28,-.13,-.13];
export class FirstPassage{
 constructor(session,reduced){
   this.session=session;this.reduced=reduced;this.age=0;this.echo=0;this.charge=0;
   this.pose=[...wide];this.act=0;this.manual=false;this.winding=false;
   this.alreadyInBook=session.keepsakes.has('wick');this.finished=false;
 }
 hold(){this.winding=true;}
 takeover(){this.manual=true;}
 panorama(){this.manual=true;this.pose=[...wide];}
 inspectMark(){
   this.manual=true;
   if(!this.reduced)this.pose=registerCloseup(2.47,.05);
 }
 skip(){
   if(this.charge===1)this.echo=6;
   else this.age=Math.max(this.age,7.3);
 }
 tick(dt,c,sound){
   this.age+=dt;this.charge=c.charge;
   if(this.charge===1)this.echo+=dt;
   const compressed=this.reduced?3:1;
   const echo=this.echo*compressed;
   const next=this.charge===1?(echo>=4.9?4:3):this.charge>0?2:this.age*compressed>=2.6?1:0;
   if(next!==this.act&&next===3)sound.sweep();
   if(echo>=1.95&&!this.answered){this.answered=true;this.session.earn('lighthouse','wick');sound.answer();}
   if(next===4&&!this.finished){
     this.finished=true;
     if(!this.alreadyInBook)sound.collect();
   }
   this.act=next;
   if(!this.manual&&!this.reduced&&(!this.winding||this.charge===1&&!c.dragging)){
     let shot=this.age<.75?wide:this.age<3.45?darkTower:wheel;
     if(this.charge===1)shot=echo<4.1?farBank:wide;
     const mix=1-Math.exp(-dt*(next===4?1.65:1.28));
     for(let i=0;i<shot.length;i++)this.pose[i]+=(shot[i]-this.pose[i])*mix;
   }
 }
 get beat(){return this.echo*(this.reduced?3:1);}
 get walk(){return this.winding?1:ease(2.65,6.75,this.age*(this.reduced?3:1));}
 get idleHint(){return this.charge===0&&this.age>10?(1+Math.sin(this.age*2))*.5:0;}
 get collectionFlight(){return !this.alreadyInBook&&this.charge===1?clamp((this.beat-3.6)/1.30):0;}
}
