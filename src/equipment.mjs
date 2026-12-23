import assert from 'node:assert/strict'
import {cell,makeField,move,pathTo,trace,visible} from '../dist/field.js'
import {MIN,MAX,bit,column,ground,ceiling,setColumn} from '../dist/soil.js'
import {weapons,roles,shortName,mechanism,GUNNER,PISTOL,FRAG} from '../dist/arsenal.js'
import {singlePlayer} from '../dist/match.js'
import {bipodLimit} from '../dist/player.js'
import {report,artillery} from '../dist/gunfire.js'
import {advance} from '../dist/ordnance.js'
import {terrain} from '../dist/scenery.js'
import {Room} from '../server/room.mjs'
import {NetworkView} from '../dist/network.js'

assert.equal(roles[GUNNER],'Machine Gunner')
assert.equal(weapons[1][2].name,'StG 44')
assert.equal(mechanism(1,2),'mag')
assert.equal(shortName(0,GUNNER),'M1919')
assert.equal(shortName(1,GUNNER),'MG 42')
assert.equal(shortName(0,PISTOL),'M1911A1')
assert.equal(shortName(1,FRAG),'M24')
const clips=new Set()
for(const side of [0,1]){
  assert.equal(mechanism(side,GUNNER),'belt')
  for(let i=0;i<=PISTOL;i++){
    const data=report(24000,side,i)
    assert.ok(data.every(Number.isFinite)&&data.some(x=>Math.abs(x)>.4))
    clips.add(data.length)
  }
}
assert.equal(clips.size,14)
assert.ok(artillery(24000).every(Number.isFinite))
console.log('New loadouts, kill feed names and fourteen weapon reports passed')

function isolate(m){
  for(const b of m.match.bots)Object.assign(b,{hp:0,dead:100,spawnIn:100})
  Object.assign(m.p,{x:48.5,y:0,z:36.5,yaw:0,pitch:0})
}
const wall=cell(48,34),near=cell(48,35)
for(const side of [0,1])for(let role=0;role<roles.length;role++){
  const m=singlePlayer(side,role,undefined,44),p=m.p
  isolate(m)
  m.toggleBipod()
  assert.equal(p.bipod,null)
  // Low cover in the north camp faces the player's standing position.
  Object.assign(p,{x:43.5,z:19.5})
  m.toggleBipod()
  const eligible=role===GUNNER||(!side&&role===2)
  assert.equal(!!p.bipod,eligible)
  if(!eligible)continue
  m.turn(20,0)
  assert.equal(p.yaw,Math.PI/8)
  m.turn(-20,0)
  assert.equal(p.yaw,-bipodLimit)
  m.fire()
  assert.ok(p.pitch<m.gun.kick*.3)
  m.update(1/60,{forward:1})
  assert.equal(p.bipod,null)
  // A one-block trench lip also supports the mount.
  setColumn(m.match.map,near,3)
  Object.assign(p,{x:48.5,z:35.5,y:-1,yaw:Math.PI,moving:0})
  m.toggleBipod()
  assert.equal(p.bipod.i,cell(48,36))
  setColumn(m.match.map,p.bipod.i,3)
  m.update(1/60)
  assert.equal(p.bipod,null)
}
console.log('Bipod eligibility, traverse, recoil, movement and loss of support passed')

// Compare the cached column against a layer-by-layer scan of every pattern.
{
  const map=makeField()
  for(let blocks=0;blocks<bit(MAX);blocks++){
    setColumn(map,wall,blocks)
    assert.equal(column(map,wall),blocks)
    for(let layer=MIN;layer<MAX;layer++){
      if(blocks&bit(layer))continue
      let floor=layer,roof=layer+1
      while(floor>MIN&&!(blocks&bit(floor-1)))floor--
      while(roof<MAX&&!(blocks&bit(roof)))roof++
      const y=layer+.5,limit=roof<MAX?roof:Infinity
      assert.equal(ground(map,wall,y),floor)
      assert.equal(ceiling(map,wall,y),limit)
      assert.equal(trace(map,48.5,y,34.5,0,-1,0,7).layer,floor-1)
      assert.equal(trace(map,48.5,y,34.5,0,1,0,7)?.layer??Infinity,limit)
    }
  }
  assert.equal(map.hollows,0)
}

{
  const m=singlePlayer(0,4,undefined,45),p=m.p,map=m.match.map
  isolate(m)
  setColumn(map,wall,63)
  const target={x:p.x,y:0,z:32.5}
  assert.ok(!visible(map,p,target))
  assert.equal(m.toolTarget().layer,1)
  m.dig()
  assert.equal(column(map,wall),47)
  assert.equal(map.surface[wall],3)
  assert.equal(ground(map,wall,1.6),1)
  assert.equal(ceiling(map,wall,1.6),2)
  assert.ok(visible(map,p,target))
  assert.ok(!pathTo(map,cell(48,36),cell(48,32)).includes(wall))
  const first=terrain(map,48,34,49,35).finish()
  p.pitch=-.42
  m.dig()
  assert.equal(column(map,wall),39)
  assert.equal(map.surface[wall],3)
  assert.notDeepEqual(terrain(map,48,34,49,35).finish(),first)
  assert.ok(pathTo(map,cell(48,36),cell(48,32)).includes(wall))
  const shell={x:48.5,z:34.5,y:1.8,vx:0,vy:10,vz:0,life:2}
  assert.ok(advance(map,shell,.025))
  assert.ok(shell.y<2&&shell.vy<0)
  for(let n=0;n<24;n++)move(map,p,0,-5,1/60)
  assert.equal(p.y,0)
  assert.equal(cell(p.x,p.z),wall)
  p.vy=7
  move(map,p,0,0,.04)
  assert.ok(p.y<.16&&p.vy===0)
  assert.equal(trace(map,p.x,1.6,p.z,0,1,0,2).ny,-1)
  p.pitch=1.5
  assert.equal(m.toolTarget().canBuild,false)
  // Place against the underside from outside without filling the block below.
  Object.assign(p,{z:35.5,y:0,pitch:.43})
  assert.equal(m.toolTarget().by,1)
  assert.equal(m.toolTarget().ny,-1)
  m.dig(true)
  assert.equal(column(map,wall),55)
  p.pitch=0
  m.dig(true)
  assert.equal(column(map,near),7,'Do not place inside the player')
  p.z=36.5
  m.dig(true)
  assert.equal(column(map,near),23,'Side placement must leave air underneath')
  assert.equal(m.soil,8)
}
console.log('Exact block removal, roof and side placement, headroom, sight, routing and grenade collision passed')

{
  const room=new Room('SOIL42')
  const peer=()=>({send(message){if(message.type==='state')this.state=structuredClone(message)}})
  const a=peer(),b=peer()
  room.join(a,0,4);room.deploy(a,0,4)
  const host=new NetworkView(a.state,()=>{})
  const m=a.player
  isolate(m)
  setColumn(m.match.map,wall,63)
  m.dig()
  for(let i=0;i<3;i++)room.step()
  host.apply(a.state)
  assert.equal(column(host.player.match.map,wall),47)
  room.join(b,1,GUNNER);room.deploy(b,1,GUNNER)
  const guest=new NetworkView(b.state,()=>{})
  assert.equal(column(guest.player.match.map,wall),47)
  Object.assign(b.player.p,{x:43.5,z:19.5,yaw:0})
  const input=(seq,input)=>room.receive(b,{type:'input',seq,input})
  assert.equal(input(1,{bipod:{yaw:1}}),'Invalid controls.')
  input(1,{bipod:true})
  for(let i=0;i<3;i++)room.step()
  guest.apply(b.state)
  assert.ok(guest.player.p.bipod)
  guest.turn(2,0)
  assert.equal(guest.player.p.yaw,bipodLimit)
  input(2,{turnX:2})
  for(let i=0;i<3;i++)room.step()
  assert.equal(b.player.p.yaw,bipodLimit)
  host.apply(a.state)
  assert.ok(host.player.match.pawns[b.player.p.id].bipod)
}
console.log('Private room terrain deltas, late joins and authoritative bipod limits passed')
