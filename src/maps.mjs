import assert from 'node:assert/strict'
import {maps} from '../dist/maps.js'
import {makeField,W,D,cell,bases,inSpawn,pathTo,visible} from '../dist/field.js'
import {Match,singlePlayer} from '../dist/match.js'
import {coordinate,reportContact,orders} from '../dist/tactics.js'
import {scenery,terrain,verge} from '../dist/scenery.js'

assert.equal(makeField().id,'village')
assert.throws(()=>makeField('unknown'),RangeError)
assert.equal(new Set(maps.map(map=>map.id)).size,maps.length)
const layouts=[]
for(const {id} of maps){
  const field=makeField(id)
  for(const other of layouts)assert.notDeepEqual(field.surface,other)
  layouts.push(field.surface)
  assert.deepEqual(field.surface,makeField(id).surface)
  for(let z=0;z<D;z++)for(let x=0;x<W;x++){
    const i=cell(x,z)
    if(inSpawn(0,x,z)||inSpawn(1,x,z))assert.equal(field.surface[i],0)
    if(id!=='village')assert.equal(field.surface[i],field.surface[W*D-1-i])
  }
  for(const [team,base] of bases.entries()){
    const start=cell(base.x,base.z),enemy=bases[1-team],end=cell(enemy.x,enemy.z)
    assert.equal(field.surface[start],0)
    assert.equal(pathTo(field,cell(48,team?9:D-9),start,team)[0],start)
    assert.equal(pathTo(field,start,end,team)[0],end)

    const {match,p}=singlePlayer(team,0,undefined,12,id)
    const camper=match.bots.find(b=>b.team!==team)
    Object.assign(camper,{x:48.5,z:team?9.5:D-9.5})
    const flanks=new Set()
    for(let i=0;i<24;i++){
      const soldier=i%2?p:match.bots.find(b=>b.team===team)
      match.spawn(soldier)
      const {x,z}=soldier
      assert.ok(!inSpawn(team,x,z)&&!visible(match.map,camper,soldier))
      assert.equal(match.map.surface[cell(x,z)],0)
      assert.equal(pathTo(match.map,cell(x,z),start,team)[0],start)
      assert.ok(soldier.guard>0)
      flanks.add(x<W/2)
    }
    assert.equal(flanks.size,2)
    // One flank is now sealed off and the other must handle the next wave.
    for(let z=2;z<D-2;z++)match.map.surface[cell(23,z)]=3
    match.spawn(p)
    assert.ok(p.x>74)
    Object.assign(p,{x:47.5,z:camper.z,guard:0})
    match.damage(p,camper,100)
    camper.hp=0
    match.time+=4
    match.spawn(p)
    assert.ok(!inSpawn(team,p.x,p.z))
    match.time+=16
    match.spawn(p)
    assert.ok(inSpawn(team,p.x,p.z))
  }
  for(const build of [scenery,terrain,verge]){
    const data=build(field).finish()
    assert.ok(data.length>0&&data.length%21===0&&data.every(Number.isFinite))
  }

  // Exercise the actual offline roster on each map, with no player input.
  const match=singlePlayer(0,0,undefined,0,id).match
  assert.equal(match.map.id,id)
  const guards=new Set()
  let last=null,still=0
  for(let i=0;i<30*900&&!match.ended;i++){
    match.tick(1/30)
    if(i>=30*30||i%30)continue
    const guard=match.bots.find(a=>a.team===0&&a.job==='patrol'&&a.hp>0)
    if(!guard)continue
    guards.add(guard.id)
    if(last&&last.id===guard.id&&Math.hypot(guard.x-last.x,guard.z-last.z)<1)still++
    else {still=0;last={id:guard.id,x:guard.x,z:guard.z}}
    assert.ok(still<5,'Sentry stopped patrolling on '+id)
  }
  assert.ok(guards.size>1,'Sentry duty should rotate')
  assert.ok(match.ended&&match.scores.some(score=>score>0))
  console.log(id,'spawn zones, routes, meshes, patrol rotation and full match passed',match.scores)
}

// Different soldiers can defend the same flag and the same soldier can take
// different routes. Replaying a seeded opening must still be reproducible.
function opening(seed){
  const m=new Match({humans:[],seed})
  m.tick(1/60)
  const guard=m.bots.find(a=>a.team===0&&a.job==='patrol')
  return {guard:guard.id,goals:m.bots.filter(a=>a.team===0).map(a=>a.goal)}
}
const waves=Array.from({length:8},(_,i)=>opening(i))
assert.deepEqual(opening(2),waves[2])
assert.ok(new Set(waves.map(w=>w.guard)).size>=3)
for(let i=0;i<12;i++)assert.ok(new Set(waves.map(w=>w.goals[i])).size>=3)

const m=new Match({humans:[],seed:3})
coordinate(m,0)
const defenders=()=>m.bots.filter(a=>a.team===0&&['patrol','reinforce'].includes(a.job))
assert.equal(defenders().length,1)
const sighting={x:35.5,z:116.5}
reportContact(m,0,sighting)
coordinate(m,0)
assert.equal(defenders().length,2)
assert.equal(m.squads[1].reports.length,0)
sighting.x=81
for(const defender of defenders()){
  const goal=orders(m,defender)
  assert.ok(Math.hypot(goal.x-35.5,goal.z-116.5)<8)
}
m.time=11
coordinate(m,0)
assert.equal(m.squads[0].reports.length,0)
assert.equal(defenders().length,1)
m.time=15
for(const team of [0,1])Object.assign(m.flags[team],{home:false,carrier:m.pawns[12*(1-team)]})
coordinate(m,0)
assert.equal(m.pawns[0].job,'carry')
assert.equal(orders(m,m.pawns[0]),bases[0])
assert.equal(m.bots.filter(a=>a.job==='escort').length,1)
assert.equal(m.bots.filter(a=>a.job==='recover').length,10)
console.log('Seeded route variation, local sightings, reinforcement, expiry and flag recovery passed')
