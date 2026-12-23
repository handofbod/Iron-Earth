import assert from 'node:assert/strict'
import fs from 'node:fs'
import {singlePlayer} from '../dist/match.js'
import {lightScene,sunlight} from '../dist/lighting.js'
import {drop,flagsTick,GOAL,RETURN,LIMIT} from '../dist/flags.js'
import {ordnance,advance,launch} from '../dist/ordnance.js'
import {weapons,pistols} from '../dist/arsenal.js'
import {cell,pathTo,visible,makeField,W,D,bases,inSpawn,protectedCell} from '../dist/field.js'
import {scenery,terrain,verge} from '../dist/scenery.js'
import {soldier,weapon,shovel,pistol,grenade,standardMesh} from '../dist/models.js'
function step(m,n=1,input={}){
  const inputs={[m.p.id]:input}
  for(let i=0;i<n;i++)m.match.tick(1/60,inputs)
}
assert.equal(W,96);assert.equal(D,152)
function lane(m){
  Object.assign(m.p,{x:48.5,z:36.5,y:0,yaw:0,pitch:-.058,guard:0})
  m.eye=1.61
  for(const a of m.match.bots)Object.assign(a,{hp:0,dead:100,spawnIn:100})
}
for(let s=0;s<2;s++){
 const m=singlePlayer(s,0,()=>{},974)
 const {match}=m
 const cells=new Set()
 for(let i=0;i<120;i++){
   const a=m.p;match.spawn(a)
   assert.ok(inSpawn(s,a.x,a.z));assert.ok(a.guard>0)
   assert.equal(match.map.surface[cell(a.x,a.z)],0)
   cells.add(cell(a.x,a.z))
   for(const b of match.bots){
     assert.ok(inSpawn(b.team,b.x,b.z))
     assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=2)
   }
 }
 assert.ok(cells.size>55)
 assert.equal(match.damage(m.p,match.bots.find(a=>a.team!==s),100),false)
 assert.ok(protectedCell(bases[s].x,bases[s].z))
 m.p.pitch=-1.54
 assert.ok(!m.toolTarget().canDig)
}
console.log('Both spawn zones passed 240 random spawns, protection and terrain checks')
// Capture v0.2 movement over half a second on a clear, level stretch of road.
for(const [input,distance] of [
  [{},2.275],[{rightward:1},2.275],[{sprint:true},3.5],
  [{crouch:true},.925],[{right:true},1.175],[{jump:true},2.275]
]){
  const m=singlePlayer(0,0,()=>{},123)
  lane(m)
  step(m,30,{forward:1,...input})
  assert.ok(Math.abs(Math.hypot(m.p.x-48.5,m.p.z-36.5)-distance)<1e-8)
  assert.ok(Math.abs(m.p.y-(input.jump?1.0125:0))<1e-8)
  assert.equal(m.p.grounded,!input.jump)
}
// Tick intervals at 60 Hz, preserving existing weapon timings including the relocated MG 42.
const cadence=[[15,6,7,56,11,8],[39,7,7,54,16,5]]
for(let side=0;side<2;side++)for(let role=0;role<weapons[side].length;role++){
  const shots=[]
  const m=singlePlayer(side,role,({type,actorId})=>{
    if(type==='shot'&&actorId===m.p.id)shots.push(Math.round(m.match.time*60))
  },123)
  lane(m)
  step(m,120,{fire:true,tap:!m.gun.auto})
  const period=cadence[side][role]
  const count=Math.min(m.gun.mag,Math.ceil(120/period))
  assert.deepEqual(shots,Array.from({length:count},(_,i)=>1+i*period),m.gun.name)
}
console.log('Movement, jump and all twelve primary weapon timings passed at 60 Hz')
for(let s=0;s<2;s++)for(let role=0;role<weapons[s].length;role++){
  const log=[],m=singlePlayer(s,role,event=>log.push(event.type),3394)
  const {match}=m
  assert.equal(match.bots.filter(a=>a.team===s).length,7)
  assert.equal(match.bots.filter(a=>a.team!==s).length,8)
  assert.equal(m.gun,weapons[s][role])
  assert.equal(m.soil,role===4?8:2)
  const p=m.p,bot=match.bots.find(a=>a.team!==s)
  // Isolated firing lane.
  lane(m)
  Object.assign(bot,{x:48.5,z:30.5,y:0,hp:65,guard:0,cool:10})
  p.pitch=-.058
  assert.equal(m.sight().victim,bot)
  step(m,1,{tap:true})
  assert.equal(m.ammo,m.gun.mag-1)
  assert.equal(bot.hp<=0,m.gun.damage>=65)
  if(bot.hp>0){bot.x=p.x;bot.z=30.5;p.cool=0;p.pitch=-.058;m.fire()}
  assert.equal(bot.hp,0)
  assert.equal(match.scores[s],0)
  assert.equal(p.kills,1)
  assert.ok(m.cycle>0)
  m.reloadGun()
  assert.ok(m.requestReload)
  step(m,Math.ceil(m.cycleTime*60)+1)
  assert.ok(m.reload>0)
  const reloadAction=m.action
  if(m.bolt)assert.ok(log.includes('bolt'))
  step(m,Math.ceil(m.reloadTime*60)+1)
  assert.equal(m.ammo,m.gun.mag)
  assert.ok(log.includes(reloadAction==='single'?'round':'seat'))
  assert.equal(log.includes('returnBolt'),m.action!=='mag')
  m.fire()
  const left=m.ammo,stock=m.reserve
  m.equip(1);step(m,60)
  assert.equal(m.scoped,false);assert.equal(m.gun,pistols[s])
  step(m,1,{tap:true});step(m,14)
  assert.equal(m.ammo,pistols[s].mag-1)
  m.reloadGun();step(m,16);m.equip(2);m.switchTool(false)
  assert.equal(m.ammo,pistols[s].mag-1)
  m.equip(0)
  assert.equal(m.ammo,left);assert.equal(m.reserve,stock)
  m.equip(1);m.reloadGun();step(m,110)
  assert.equal(m.ammo,pistols[s].mag)
  assert.equal(m.reserve,m.gun.mag*6-1)
  const meshes=[...Object.values(weapon(s,role)),...Object.values(pistol(s)),soldier(s,role).body,shovel(s),standardMesh(s,0),grenade(s,true)].filter(g=>g.finish)
  for(const mesh of meshes)assert.ok(mesh.finish().every(Number.isFinite))
}
console.log('All twelve loadouts passed shooting, damage, team size, sidearm, bolt and reload tests')
for(let side=0;side<2;side++){
 const m=singlePlayer(side,4,()=>{},33)
 const {match}=m
 const p=m.p;lane(m)
 m.switchTool(true);p.pitch=-.65;step(m,17)
 const q=m.toolTarget()
 assert.ok(q.canDig&&q.canBuild)
 const n=m.soil
 step(m,1,{tap:true})
 assert.equal(match.map.surface[q.i],-1);assert.equal(m.soil,n+1)
 // Aim through the opening at its far face. The nearer lip occludes the bottom.
 step(m,20)
 assert.equal(m.toolTarget().build,q.i)
 step(m,1,{altTap:true});assert.equal(match.map.surface[q.i],0);assert.equal(m.soil,n)
 p.pitch=-.65;step(m,20);step(m,1,{altTap:true})
 assert.equal(match.map.surface[q.i],1)
 p.pitch=-Math.atan(.61/Math.abs(q.z+.5-p.z));step(m,20)
 step(m,1,{altTap:true})
 assert.equal(match.map.surface[q.i],2)
 assert.equal(m.placed,3)
 const target=match.bots.find(a=>a.team!==side)
 Object.assign(target,{x:p.x,z:p.z-6,y:0,hp:65,guard:0,cool:15})
 p.pitch=0
 assert.equal(m.sight().victim,null)
 assert.equal(visible(match.map,target,p),false)
 const path=pathTo(match.map,cell(target.x,target.z),cell(p.x,p.z))
 assert.ok(path.length&&!path.includes(q.i))
 assert.ok(match.map.version===4)
 p.pitch=-1.54
 step(m,20)
 assert.equal(m.toolTarget().canBuild,false)
 step(m,1,{tap:true});step(m,35)
 assert.equal(p.y,-1)
 step(m,62,{forward:-1,jump:true})
 assert.ok(p.y>=0)
}
console.log('Excavation, filling, stacking, line of sight, routing, occupied cells and climbing passed')
for(let s=0;s<2;s++){
 const m=singlePlayer(s,0,()=>{},992);lane(m)
 const {match}=m
 const p=m.p,enemy=match.bots.find(b=>b.team!==s),ally=match.bots.find(b=>b.team===s)
 m.prime();step(m,25)
 assert.ok(m.priming&&m.grenades===2&&!match.shells.length)
 m.release();step(m,17)
 assert.equal(match.shells.length,1);assert.equal(m.grenades,1)
 step(m,199);assert.ok(match.blasts.length&&match.shells.length===0)
 m.prime();m.release();step(m,215);m.prime()
 assert.equal(m.grenades,0);assert.equal(m.priming,false)
 for(const a of [ally,enemy])Object.assign(a,{hp:65,x:48.5,y:0,z:30.5,guard:0})
 const q={x:48.5,z:32.5,y:.1,owner:p,rest:true,life:.01}
 match.shells.push({...q});ordnance(match,.02)
 assert.equal(enemy.hp,0);assert.equal(ally.hp,65);assert.equal(match.feed[0].weapon,s?'M24':'Mk II')
 assert.equal(match.scores[s],0)
 match.map.surface[cell(48,31)]=2;enemy.hp=65
 match.shells.push({...q});ordnance(match,.02);assert.equal(enemy.hp,65)
 const live={...launch(match,p),z:32.1,y:.5}
 assert.ok(advance(match.map,live,1/60));assert.ok(live.vz>0)
}
console.log('Grenade inventory, fuse, bounce, blast, cover and friendly protection passed')
for(let s=0;s<2;s++){
 const m=singlePlayer(s,0,()=>{},23)
 const {match}=m
 const p=m.p,rival=match.bots.find(b=>b.team!==s),ally=match.bots.find(b=>b.team===s)
 const target=match.flags[1-s],home=match.flags[s]
 const place=(a,b)=>Object.assign(a,{x:b.x,y:0,z:b.z,hp:65,guard:0})
 place(p,target);flagsTick(match);assert.equal(target.carrier,p)
 place(p,{x:48.5,z:35.5})
 match.damage(p,rival,999)
 assert.equal(target.carrier,null);assert.ok(!target.home);assert.equal(target.backAt,RETURN)
 assert.equal(match.scores[1-s],0)
 place(rival,target);flagsTick(match);assert.ok(target.home);assert.equal(rival.returns,1)
 step(m,210);assert.equal(p.hp,100);assert.ok(inSpawn(s,p.x,p.z))
 place(p,target);flagsTick(match);assert.equal(target.carrier,p)
 place(p,{x:48.5,z:34.5});drop(match,p);place(p,bases[s]);match.time+=RETURN+.1
 for(const b of match.bots)match.spawn(b)
 flagsTick(match);assert.ok(target.home)
 place(p,target);place(rival,home);flagsTick(match)
 assert.equal(home.carrier,rival);assert.equal(target.carrier,p)
 place(p,bases[s]);place(rival,{x:48.5,z:36.5});flagsTick(match)
 assert.equal(match.scores[s],0)
 drop(match,rival);place(ally,rival);place(rival,bases[1-s])
 flagsTick(match);assert.ok(home.home);assert.equal(p.captures,1);assert.equal(match.scores[s],1)
 for(let i=1;i<GOAL;i++){
   place(p,bases[1-s]);flagsTick(match);place(p,bases[s]);flagsTick(match)
 }
 assert.ok(match.ended);assert.equal(match.scores[s],GOAL)
 const before=match.time;step(m,20);assert.equal(match.time,before)
 const overtimePlayer=singlePlayer(s,0),over=overtimePlayer.match;over.time=LIMIT;flagsTick(over);assert.ok(over.overtime&&!over.ended)
 place(overtimePlayer.p,bases[1-s]);flagsTick(over);place(overtimePlayer.p,bases[s]);flagsTick(over)
 assert.ok(over.ended&&over.scores[s]===1)
 const timed=singlePlayer(s,0).match;timed.scores[s]=2;timed.time=LIMIT;flagsTick(timed);assert.ok(timed.ended&&!timed.overtime)
}
console.log('Flags passed pickup, death, returns, own flag rule, three captures, time and overtime')
for(let s=0;s<2;s++){
 const m=singlePlayer(s,0,()=>{},452+s).match
 for(let n=0;n<30*1050&&!m.ended;n++)m.tick(1/30)
 assert.ok(m.ended);assert.ok(m.scores.includes(GOAL))
 assert.equal(m.scores.reduce((a,b)=>a+b),m.pawns.reduce((a,b)=>a+b.captures,0))
 assert.ok(m.pawns.reduce((n,b)=>n+b.kills,0)>15)
 console.log('Full match',s,m.scores,Math.round(m.time)+'s')
}
const code=fs.readFileSync(new URL('../dist/raster.wasm',import.meta.url))
const {instance:{exports:r}}=await WebAssembly.instantiate(code,{env:{abort(){throw Error('abort')}}})
r.memory.grow(1024)
let index=20*1024*1024
const map=makeField()
const shade=new Uint8Array(r.memory.buffer,17367040,1024*2048);sunlight(map,shade)
assert.ok(shade.some(v=>v<80)&&shade.some(v=>v>140))
const meshes=[terrain(map),scenery(map),verge(map)]
const buffers=meshes.map(geo=>{
 const a=geo===meshes[1]?lightScene(geo.finish(),map):geo.finish()
 assert.ok(a.every(Number.isFinite));assert.equal(a.length%21,0)
 new Float32Array(r.memory.buffer,index,a.length).set(a)
 const item=[index,a.length/7];index+=a.byteLength
 return item
})
assert.ok(index<42*1024*1024)
for(const [x,z,yaw] of [[47.5,141.5,0],[48.5,10.5,Math.PI]]){
 r.frame(800,480);r.view(x,1.61,z,yaw,-.038,345,0)
 for(const [a,n] of buffers)r.draw(a,n,0,0,0,0,0)
 const pix=new Uint32Array(r.memory.buffer,65536,800*480)
 const n=pix.filter(c=>c!==0).length
 assert.ok(n>80000&&n<800*480)
 r.cache(1);r.frame(800,480);r.cache(0)
 assert.equal(pix.filter(c=>c!==0).length,n)
}
console.log('Map geometry and software rasterisation passed')
