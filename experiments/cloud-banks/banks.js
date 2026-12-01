// x, base elevation, z, three half-extents, yaw, density profile.
// Tufts develop in wind rows that continue on both sides of the island.
const waterfront=[
  [-26,-1.7,8,13,6.7,8.3,-.34,0],[-18,-2.1,15.6,12,6.6,7.2,-.26,3],
  [-32,.3,12,8.8,7.5,7,-.51,2],[-11,-.58,17.0,7,2.35,4.5,.32,4]]
const westCurrent=[
  [-38,.2,8,14,7,10,.44,0],[-45,1.6,4,11,10.7,10,-.66,1],
  [-50,-.8,13.5,14.5,7,10,-.25,3],[-56,2.7,-.5,14,11,10,.56,2],
  [-70,.1,-4.8,16.5,8.5,12,-.67,0]]
const northUplift=[
  [-9,-.35,-24.4,12,7.4,7.4,.39,2],[-16,1.0,-31,10,11.5,9,-.48,1],
  [-4,2.2,-35,15,10.2,10,-.73,2],[-22,2,-37,13.5,10,12,.18,0],
  [-30,2.5,-44,17,14,15,-.18,1],[9,1.4,-39,11,7.6,8.2,-.72,0]]
const eastShelf=[
  [26.1,-1.7,-7.8,8.6,5.6,7.2,.73,3],[31.6,-.6,-11.0,9.4,6.4,8,-.71,0],
  [37,.8,-13.6,10,9,7.8,.68,2],[48,1,-20,14,8.4,10,.27,0]]
const foreground=[
  [13.2,-.45,17.3,13.1,7.0,7.2,-.24,3],[21.4,-.5,23.5,10.5,7.8,7,-.34,2],
  [30.5,1.3,27.2,9,9.4,7,-.48,1],[37,-.5,27,14.1,5.8,8,.47,0],
  [-1,-.95,19.1,10.2,4.6,7.1,.33,0],[5.3,-.13,16.4,7.1,2.3,4.4,.29,4]]
const groups={
 C1:[waterfront.slice(0,2),northUplift.slice(3,5),eastShelf.slice(1,3),westCurrent.slice(2,4)],
 C2:[waterfront,northUplift,eastShelf,foreground,westCurrent],
 C3:[waterfront.slice(0,3),[[-6,.4,-28,16,11,10,.41,2],[-19,1,-32,12,15.5,11,-.39,1],[-10,1.3,-36,14,10,11,.47,0]],
     [[23,-1.15,16.3,10,5.1,6.9,-.8,0],[31,.35,19,12,8.8,9,.4,2],[41,1.8,22,13,10.2,9.5,-.3,1]],
     [westCurrent[0],westCurrent[1],westCurrent[3]],[eastShelf[0],eastShelf[2]]]
}
export const specimenScales=[[6.4,3.1,3.7],[4.1,5.15,3.95],[5.8,4.1,3.8],[5.55,4.05,4.2],[6.3,2.45,3.3]]
export function cloudLayout(env){
 if(env.scene==='single')return [[0,0,0,...specimenScales[env.form],-.16,env.form]]
 const layout=groups[env.mode].flat().map(v=>v.slice())
 // A second, much larger scale of distant updrafts is visible when retreating.
 // Leave actual open lanes between banks; the relief beneath fills those lanes.
 const distant=[[-88,38,3],[-30,80,4],[76,-68,5],[94,39,3],[-86,-69,4],[-10,-105,3],[143,10,4],[-134,70,4],[62,134,5]]
 let seed=701
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(const [x,z,count] of distant.slice(0,env.mode==='C1'?4:env.mode==='C3'?7:9)){
   for(let j=0;j<count;j++){
     const w=10+rand()*14,form=[2,0,1,3][j%4]
     layout.push([x+(j-1)*8+rand()*4,-.8+rand()*4,z+(j-1)*4+rand()*6,w,(form===1?1.03:.56)*w,.73*w,rand()*2-.9,form])
   }
 }
 return layout
}
