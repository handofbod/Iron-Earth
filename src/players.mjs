import assert from 'node:assert/strict'
import {Match} from '../dist/match.js'
import {bases,inSpawn} from '../dist/field.js'
import {flagStatus,mission,noticeText,GOAL} from '../dist/flags.js'
import {board} from '../dist/hud.js'
import {Scene} from '../dist/scene.js'
import {launch} from '../dist/ordnance.js'

const dt=1/60
const opponents=[{team:0,role:4},{team:1,role:0}]
function step(match,ticks=1,inputs={}){
  for(let i=0;i<ticks;i++)match.tick(dt,inputs)
}

// Isolate two human controllers on the same clear lane used by the offline tests.
function lane(humans=opponents){
  const events=[]
  const match=new Match({humans,seed:123,emit:event=>events.push(event)})
  const [a,b]=match.players.values()
  for(const bot of match.bots)Object.assign(bot,{hp:0,dead:100,spawnIn:100})
  Object.assign(a.p,{x:48.5,z:36.5,yaw:0,pitch:-.058,guard:0})
  Object.assign(b.p,{x:48.5,z:30.5,yaw:Math.PI,pitch:-.058,guard:0})
  return {match,a,b,events}
}

for(const invalid of [{team:2,role:0},{team:1,slot:12,role:0},{team:0,role:6}]){
  assert.throws(()=>new Match({humans:[invalid]}),RangeError)
}
assert.throws(()=>new Match({humans:[opponents[0],opponents[0]]}),/Duplicate/)
{
  const {match,a,b,events}=lane([{team:1,slot:5,role:0},{team:0,slot:2,role:4}])
  assert.deepEqual([...match.players.keys()],[2,17])
  assert.equal(match.pawns.length,24)
  assert.equal(match.bots.length,22)
  assert.equal(match.bots.filter(p=>p.team===0).length,11)
  assert.equal(match.pawns[2],a.p)
  assert.equal(match.pawns[17],b.p)
  assert.notEqual(a.slots,b.slots)
  assert.equal(a.soil,8)
  assert.equal(b.soil,2)
  step(match,1,{2:{forward:1,turnX:.1,jump:true},17:{rightward:1,crouch:true,equip:1}})
  assert.ok(a.p.z<36.5&&a.p.y>0)
  assert.equal(a.p.yaw,.1)
  assert.equal(b.p.yaw,Math.PI)
  assert.ok(b.p.x<48.5&&b.p.crouch&&b.p.grounded)
  assert.ok(!a.pistol&&b.pistol)
  assert.deepEqual(events.filter(e=>e.type==='switch').map(e=>e.recipientId),[17])
  const previous=b.p.x
  step(match,18,{2:{right:true}})
  assert.equal(b.p.x,previous)
  assert.ok(!b.p.crouch&&a.aim>.9&&b.aim===0)
  step(match,1,{17:{tap:true}})
  assert.equal(b.ammo,b.gun.mag-1)
  assert.equal(b.slots[1].ammo,b.ammo)
  assert.equal(a.ammo,a.gun.mag)
  step(match,1,{17:{reload:true},2:{prime:true}})
  step(match,12)
  assert.ok(b.reload>0&&!a.reload&&a.priming&&!b.priming)
  step(match,1,{2:{release:true}})
  step(match,16)
  assert.equal(match.shells.length,1)
  assert.equal(match.shells[0].owner,a.p)
  assert.equal(a.grenades,1)
  assert.equal(b.grenades,2)
}
console.log('Human slots, movement, stance, independent equipment, actions and grenade ownership passed')

{
  const {match,a,b,events}=lane()
  // A crouching target leaves the standing head line clear.
  a.p.pitch=0
  step(match,1,{12:{crouch:true}})
  assert.equal(a.sight().victim,null)
  assert.ok(launch(match,b.p).y<launch(match,a.p).y)
  a.p.pitch=-.058
  step(match)
  assert.equal(a.sight().victim,b.p)
  assert.equal(b.sight().victim,a.p)
  step(match,1,{0:{tap:true}})
  assert.equal(b.p.hp,100-a.gun.damage)
  assert.equal(a.p.hp,100)
  assert.ok(a.hit>0&&b.hurt>0&&a.hurt<=0&&b.hit<=0)
  assert.deepEqual(events.filter(e=>e.type==='hit').map(e=>e.recipientId),[0])
  assert.deepEqual(events.filter(e=>e.type==='wound').map(e=>e.recipientId),[12])
  step(match,1,{12:{tap:true}})
  assert.equal(a.p.hp,0)
  assert.equal(a.killer,b.p.name)
  assert.equal(b.p.kills,1)
  assert.equal(a.p.deaths,1)
  assert.equal(match.feed[0].victim,a.p)
  const ammo=b.ammo
  step(match,180,{0:{tap:true}})
  assert.equal(a.p.hp,0)
  step(match,30)
  assert.equal(a.p.hp,100)
  assert.ok(inSpawn(0,a.p.x,a.p.z)&&a.p.guard>0)
  assert.equal(match.damage(a.p,b.p,100),false)
  assert.equal(b.ammo,ammo)
  assert.equal(b.p.hp,100-a.gun.damage)
  assert.equal(b.p.guard,0)
  assert.equal(a.ammo,a.gun.mag)
}
{
  const {match,a,b}=lane([{team:0,role:1},{team:0,role:2,slot:1}])
  assert.equal(a.sight().victim,null)
  assert.equal(match.damage(b.p,a.p,100),false)
  assert.equal(match.bots.filter(p=>p.team===0).length,10)
  assert.equal(match.bots.filter(p=>p.team===1).length,12)
  Object.assign(a.p,bases[1])
  step(match)
  assert.equal(flagStatus(a,1),'CARRYING')
  assert.equal(flagStatus(b,1),'TAKEN')
  assert.ok(mission(b).startsWith('ESCORT'))
  assert.ok(noticeText(a).startsWith('You have'))
  assert.ok(noticeText(b).includes(a.p.name))
  for(const viewer of [a,b]){
    const html=board(viewer)
    assert.equal(html.match(/class="me">You/g)?.length,1)
    assert.ok(html.includes((viewer===a?b:a).p.name))
  }
  Object.assign(a.p,bases[0])
  step(match)
  assert.deepEqual(match.scores,[1,0])
  assert.equal(a.p.captures,1)
  assert.equal(b.p.captures,0)
}
{
  const {match,a,b,events}=lane()
  Object.assign(b.p,bases[0])
  step(match)
  assert.equal(match.flags[0].carrier,b.p)
  Object.assign(b.p,{x:48.5,z:30.5,hp:50})
  match.shells.push({owner:a.p,x:49.5,y:.1,z:30.5,rest:true,life:.01})
  step(match)
  assert.equal(b.p.hp,0)
  assert.equal(a.p.kills,1)
  assert.equal(match.flags[0].carrier,null)
  assert.ok(!match.flags[0].home)
  assert.equal(b.source,Math.PI/2)
  assert.equal(events.find(e=>e.kind==='drop').actorId,12)
  assert.equal(events.find(e=>e.type==='explosion').actorId,0)
}
console.log('PvP hits, respawn isolation, friendly protection, player-specific HUD and flag outcomes passed')

{
  const {match,a,b,events}=lane()
  // Both aim at the same patch. The second player must see the first edit this tick.
  Object.assign(b.p,{z:32.5,pitch:-.65})
  a.p.pitch=-.65
  step(match,1,{0:{equip:2},12:{equip:2}})
  step(match,17)
  const i=a.toolTarget().i
  assert.equal(b.toolTarget().i,i)
  // Keep the real terrain chunk cache, skipping only GPU uploads.
  const scene=new Scene({ptr:0,reset(){},lightMap(){},mesh(){return {offset:0}}})
  scene.load(a)
  const cached=new Map(scene.chunks)
  step(match,1,{0:{tap:true},12:{altTap:true}})
  const edits=events.filter(e=>e.type==='earth')
  assert.deepEqual(edits.map(e=>[e.actorId,e.cell,e.version,e.height]),[[0,i,1,-1],[12,i,2,0]])
  assert.equal(match.map.soil[i],0)
  assert.equal(match.map.surface[i],0)
  assert.equal(match.map.altered[i],1)
  scene.ground(match)
  const rebuilt=[...cached].filter(([key,chunk])=>scene.chunks.get(key)!==chunk)
  assert.ok(rebuilt.length>0&&rebuilt.length<cached.size)
  assert.equal(a.soil,9)
  assert.equal(b.soil,1)
  assert.equal(a.mined,1)
  assert.equal(b.placed,1)
  step(match,15,{0:{tap:true},12:{altTap:true}})
  assert.equal(a.mined,2)
  assert.equal(b.placed,1)
  match.damage(a.p,b.p,100)
  step(match,210)
  assert.equal(a.soil,10)
  assert.equal(a.mined,2)
  assert.ok(!a.tool&&b.tool)
}
console.log('Concurrent terrain changes, independent cooldowns and persistent soil inventories passed')

// A real round at 60 Hz. No lane setup, forced scores or manual changes to any pawn.
{
  const shots=[0,0]
  const match=new Match({
    seed:452,humans:[{team:0,role:1},{team:1,role:2}],
    emit:event=>{
      if(event.type==='shot'&&(event.actorId===0||event.actorId===12))shots[event.actorId/12]++
    }
  })
  for(let i=0;i<60*1050&&!match.ended;i++){
    const a=i%360,b=i%420
    match.tick(dt,{
      0:{forward:1,sprint:a<100,fire:a>100&&a<320,turnX:a===0?.1:0},
      12:{rightward:b<120?1:-.2,forward:1,crouch:b<60,fire:b>80,turnX:b===0?-.1:0}
    })
  }
  assert.ok(match.ended&&match.scores.includes(GOAL))
  assert.equal(match.bots.length,22)
  assert.ok(shots.every(n=>n>0))
  assert.ok(match.bots.some(p=>p.kills>0))
  for(const team of [0,1]){
    const captures=match.pawns.filter(p=>p.team===team).reduce((n,p)=>n+p.captures,0)
    assert.equal(captures,match.scores[team])
  }
  const time=match.time
  match.tick(dt,{0:{tap:true},12:{forward:1}})
  assert.equal(match.time,time)
  console.log('Full match with two scripted human slots and 22 bots',match.scores,Math.round(time)+'s')
}
