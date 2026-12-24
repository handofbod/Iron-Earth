import assert from 'node:assert/strict'
import {roles,weapons} from '../dist/arsenal.js'
import {bipod as bipodMesh} from '../dist/models.js'
import {soldierModels,drawSoldier} from '../dist/soldiers.js'

// Record the same geometry and transforms consumed by WebGL and WASM.
const burst={},bipod=bipodMesh().finish(),folded=bipodMesh(true).finish()
const models=soldierModels({mesh(mesh){
 const data=mesh.finish()
 assert.ok(data.length&&data.length%21===0&&data.every(Number.isFinite))
 return data
}})
assert.equal(models.length,2*roles.length)
function pose(model,changes){
 const draws=new Map()
 const a=Object.freeze({id:0,human:true,x:0,y:0,z:0,pitch:0,yaw:0,step:0,moving:0,hp:100,flash:0,...changes})
 drawSoldier({draw(part,x,y,z,yaw,pitch){
   assert.ok(part&&[x,y,z,yaw,pitch].every(Number.isFinite))
   if(!draws.has(part))draws.set(part,[])
   draws.get(part).push({x,y,z,yaw,pitch})
 }},model,a,1.5,burst,bipod,folded)
 return draws
}
function lowest(mesh,{y,pitch}){
 let min=Infinity
 const c=Math.cos(pitch),s=Math.sin(pitch)
 for(let i=0;i<mesh.length;i+=7)min=Math.min(min,y+c*mesh[i+1]-s*mesh[i+2])
 return min
}
for(const [i,model] of models.entries()){
 const team=Math.floor(i/roles.length),role=i%roles.length
 const mounted=!!weapons[team][role].bipod
 assert.equal(pose(model,{team,role}).has(folded),mounted)
 for(const pistol of [false,true]){
   const draws=pose(model,{team,role,id:i,pistol,flash:.07,pitch:.52,yaw:.7,y:-1,bipod:!pistol&&mounted?{height:0}:null})
   assert.ok(!draws.has(folded))
   assert.equal(draws.has(model.sidearm),pistol)
   assert.equal(draws.has(model.arms),!pistol)
   assert.equal(draws.has(model.gun),!pistol)
   assert.equal(draws.has(bipod),!pistol&&mounted)
   if(draws.has(bipod))assert.ok(Math.abs(lowest(bipod,draws.get(bipod)[0]))<.001)
   if(!pistol)assert.deepEqual(draws.get(model.arms),draws.get(model.gun))
   // The flash follows the muzzle, including the vertical component of aim.
   const gun=draws.get(pistol?model.sidearm:model.gun)[0],flash=draws.get(burst)[0]
   assert.equal(gun.pitch,flash.pitch)
   const fwd=(flash.x-gun.x)*Math.sin(gun.yaw)-(flash.z-gun.z)*Math.cos(gun.yaw)
   const reach=fwd*Math.cos(gun.pitch)+(flash.y-gun.y)*Math.sin(gun.pitch)
   const mesh=pistol?model.sidearm:model.gun
   let tip=0
   for(let j=2;j<mesh.length;j+=7)tip=Math.max(tip,-mesh[j])
   assert.ok(Math.abs(reach-tip)<.002)
 }
 const fallen=pose(model,{team,role,hp:0,dead:1,spawnIn:2,flash:.07})
 assert.ok(!fallen.has(burst)&&fallen.get(model.body)[0].y<.3)
}
for(const model of [models[0],models[roles.length]]){
 const head=model.heads[0]
 const drop=pose(model,{}).get(head)[0].y-pose(model,{crouch:true}).get(head)[0].y
 assert.ok(drop>.54&&drop<.62)
 for(const crouch of [false,true])for(const moving of [0,.5,1]){
   for(let n=0;n<36;n++){
     const draws=pose(model,{crouch,moving,step:n*Math.PI/18})
     const feet=draws.get(model.boot).map(t=>lowest(model.boot,t))
     assert.equal(feet.length,2)
     assert.ok(Math.abs(Math.min(...feet))<.001)
     for(const part of [model.thigh,model.shin])for(const t of draws.get(part)){
       assert.ok(lowest(part,t)>=0)
     }
   }
 }
}
console.log('Soldier meshes, equipped weapons, muzzle positions and foot contact passed')
