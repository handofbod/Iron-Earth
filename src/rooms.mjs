import assert from 'node:assert/strict'
import {Room} from '../server/room.mjs'
import {NetworkView} from '../dist/network.js'
import {TICK_RATE} from '../dist/protocol.js'

function member(){
  return {
    frames:[],
    send(message){this.frames.push(JSON.parse(JSON.stringify(message)))},
    last(type){return this.frames.findLast(m=>m.type===type)}
  }
}
const room=new Room('TEST12')
const a=member(),b=member()
function step(n){for(let i=0;i<n;i++)room.step()}
function input(peer,seq,input){return room.receive(peer,{type:'input',seq,input})}
assert.equal(room.join(a,0,4),undefined)
assert.equal(room.match,null)
assert.ok(room.deploy(a,0,4)===undefined)
const match=room.match
const pa=a.player.p
assert.equal(match.bots.length,23)
const view=new NetworkView(a.last('state'),()=>{})
assert.equal(view.player.p.id,pa.id)
assert.equal(view.player.gun,a.player.gun)
assert.equal(match.players.size,1)

Object.assign(pa,{x:36.5,z:135.5,yaw:0,pitch:-.65})
input(a,1,{equip:2})
step(18)
input(a,2,{tap:true})
input(a,3,{forward:0})
step(3)
assert.equal(match.map.version,1)
const edit=a.last('state').events.find(e=>e.type==='earth')
assert.ok(edit)
view.apply(a.last('state'))
assert.equal(view.player.match.map.surface[edit.cell],-1)
assert.equal(view.player.soil,9)
assert.equal(a.last('state').ack,3)
assert.equal(a.last('state').terrain,undefined)

assert.equal(room.join(b,1,1),undefined)
assert.equal(room.join(member(),0,0),'Room is full.')
assert.equal(room.deploy(b,1,1),undefined)
assert.equal(room.match,match)
assert.equal(match.bots.length,22)
const pb=b.player.p
const guest=new NetworkView(b.last('state'),()=>{})
assert.equal(guest.player.match.map.soil[edit.cell],-1)
assert.equal(guest.player.match.map.altered[edit.cell],1)
assert.equal(guest.player.soil,2)
assert.equal(guest.player.match.pawns[pa.id].human,true)
assert.equal(guest.player.match.pawns[pb.id],guest.player.p)
assert.equal(guest.player.match.pawns[pa.id].path,undefined)
assert.equal(guest.player.match.pawns[pa.id].ammo,undefined)
assert.equal(guest.player.match.pawns[pa.id].target,undefined)

for(const invalid of [{team:1},{x:200},{id:pa.id},{damage:1},{fire:1},{forward:2},{turnX:Infinity},{equip:5},null]){
  assert.equal(input(b,1,invalid),'Invalid controls.')
}
assert.equal(b.sequence,0)
input(b,1,{forward:1,turnX:.15,tap:true})
input(b,1,{turnX:.7})
const yaw=pb.yaw,z=pb.z
step(3)
assert.ok(Math.abs(pb.yaw-yaw-.15)<1e-6)
assert.notEqual(pb.z,z)
assert.equal(b.player.ammo,b.player.gun.mag-1)
assert.equal(a.player.ammo,a.player.gun.mag)
assert.ok(!a.last('state').events.some(e=>e.recipientId===pb.id))
guest.apply(b.last('state'))
view.apply(a.last('state'))
assert.equal(view.player.match.pawns[pb.id].z,guest.player.p.z)
// A previously observed human moves between adjacent snapshots. The legs
// must advance in step with the displayed position, even on a busy frame.
const remote=view.player.match.pawns[pb.id]
const z0=remote.z,step0=remote.step
step(3)
view.apply(a.last('state'))
const z1=remote.z,step1=remote.step
assert.ok(step1>step0&&z1!==z0)
view.received=performance.now()-20
view.frame({})
assert.ok(Math.abs((remote.z-z0)/(z1-z0)-(remote.step-step0)/(step1-step0))<1e-8)
step(TICK_RATE)
const stopped=pb.z
step(3)
assert.equal(pb.z,stopped)
input(b,2,{prime:true})
step(3)
assert.equal(b.player.priming,true)
room.receive(b,{type:'idle'})
assert.equal(b.player.priming,false)
match.flags[1].carrier=pa
match.flags[1].home=false
step(3)
guest.apply(b.last('state'))
assert.equal(guest.player.match.flags[1].carrier,guest.player.match.pawns[pa.id])
room.leave(a)
assert.equal(match.players.size,1)
assert.equal(match.bots.length,23)
assert.ok(match.bots.includes(pa)&&!pa.human)
assert.equal(match.flags[1].carrier,pa)
assert.equal(b.last('lobby').other,null)
step(3)
assert.equal(b.last('state').tick,room.tick)
match.ended=true
step(1)
assert.equal(b.last('state').ended,true)
assert.equal(room.match,null)
room.deploy(b,1,1)
assert.equal(room.tick,0)
assert.equal(room.match.map.version,0)
assert.equal(room.match.bots.length,23)
console.log('Room ownership, input validation, late join, terrain, private state, AI takeover and fresh rounds passed')

// Room members share a layout even if the guest deploys first or joins mid-round.
{
  const room=new Room('MAP123','orchard'),host=member(),guest=member()
  room.join(host,0,0)
  room.join(guest,1,0)
  const choose=(peer,mapId)=>room.receive(peer,{type:'map',mapId})
  assert.ok(host.last('lobby').canChooseMap)
  assert.equal(guest.last('lobby').canChooseMap,false)
  choose(guest,'village')
  choose(host,'missing')
  assert.equal(room.mapId,'orchard')
  choose(host,'redoubt')
  assert.equal(guest.last('lobby').mapId,'redoubt')
  room.deploy(guest,1,0)
  assert.equal(host.last('lobby').canChooseMap,false)
  choose(host,'village')
  assert.equal(room.mapId,'redoubt')
  const map=room.match.map
  assert.equal(map.id,'redoubt')
  const crater=map.soil.indexOf(-2)
  assert.ok(crater>=0)
  map.soil[crater]=map.surface[crater]=-1
  map.altered[crater]=1
  map.version++
  room.deploy(host,0,0)
  const view=new NetworkView(host.last('state'),()=>{})
  assert.equal(view.player.match.map.id,'redoubt')
  assert.deepEqual(view.player.match.map.surface,map.surface)
  room.match.ended=true
  room.step()
  room.leave(host)
  assert.equal(guest.last('lobby').canChooseMap,true)
  room.deploy(guest,1,0)
  assert.equal(room.match.map.id,'redoubt')
  assert.equal(room.match.map.surface[crater],-2)
}
console.log('Host map selection, first deployment lock, late terrain and rematch reset passed')

// Run a shot, a carrier death and a respawn through the same frames the browsers consume.
{
  const duel=new Room('DUEL12')
  const shooter=member(),target=member()
  duel.join(shooter,1,0)
  duel.join(target,0,4)
  duel.deploy(shooter,1,0)
  duel.deploy(target,0,4)
  const blue=new NetworkView(target.last('state'),()=>{})
  const red=new NetworkView(shooter.last('state'),()=>{})
  const killer=shooter.player.p,victim=target.player.p
  for(const bot of duel.match.bots)Object.assign(bot,{hp:0,dead:100,spawnIn:100})
  Object.assign(killer,{x:48.5,z:36.5,yaw:0,pitch:-.058,guard:0})
  Object.assign(victim,{x:48.5,z:30.5,guard:0})
  Object.assign(duel.match.flags[1],{carrier:victim,home:false})
  duel.receive(shooter,{type:'input',seq:1,input:{tap:true}})
  for(let i=0;i<3;i++)duel.step()
  const hit=shooter.last('state'),wound=target.last('state')
  red.apply(hit)
  blue.apply(wound)
  assert.equal(red.player.p.kills,1)
  assert.equal(blue.player.p.hp,0)
  assert.equal(blue.player.match.feed[0].victim,blue.player.p)
  assert.equal(red.player.match.feed[0].killer,red.player.p)
  assert.equal(red.player.match.flags[1].carrier,null)
  assert.equal(blue.player.match.flags[1].home,false)
  assert.ok(hit.events.some(e=>e.type==='hit'&&e.lethal))
  assert.ok(!hit.events.some(e=>e.type==='wound'))
  assert.ok(wound.events.some(e=>e.type==='wound'))
  assert.ok(!wound.events.some(e=>e.type==='hit'))
  for(let i=0;i<210;i++)duel.step()
  blue.apply(target.last('state'))
  assert.equal(blue.player.p.hp,100)
  assert.ok(blue.player.p.guard>0)
}
console.log('Combat frames, private damage feedback, flag drop, kill feed and respawn passed')
