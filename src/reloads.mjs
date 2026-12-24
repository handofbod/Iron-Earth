import assert from 'node:assert/strict'
import {singlePlayer} from '../dist/match.js'
import {GUNNER,PISTOL} from '../dist/arsenal.js'
import {pistol,weapon} from '../dist/models.js'
import {Scene} from '../dist/scene.js'
import {feed,roundAt} from '../dist/reload.js'

function setup(side,role,log=[]){
  const m=singlePlayer(side,role===PISTOL?0:role,e=>log.push(e.type),85)
  Object.assign(m.p,{x:48.5,y:0,z:36.5})
  for(const a of m.match.bots)Object.assign(a,{hp:0,dead:100,spawnIn:100})
  if(role===PISTOL){m.equip(1);m.swap=0}
  return m
}
function step(m,input={}){
  m.match.tick(1/60,{[m.p.id]:input})
}

// Run the actual first-person transforms with a recording draw target.
function pose(m,gun){
  const parts=new Map()
  const sleeves=[]
  let cartridges=0
  const r={draw(mesh,...transform){
    if(!mesh?.data.length)return
    assert.ok(transform.every(Number.isFinite),m.gun.name)
    if(mesh===gun.sleeve)sleeves.push(transform)
    if(mesh===gun.cartridge)cartridges++
    parts.set(mesh,transform)
  }}
  Scene.prototype.firstPerson.call({r,weapons:[gun,gun]},m,0,0,0)
  return {parts,sleeves,cartridges}
}

// Transform glove and cuff vertices back into the moving part's local
// coordinates. Test the solid interior so contact on the surface is allowed.
function checkClearance(mesh,pose,target,inside,label){
  const [x,y,z,yaw,pitch]=pose
  const [tx,ty,tz,angle,tilt]=target
  const sn=Math.sin(yaw-angle),cs=Math.cos(yaw-angle)
  const sp=Math.sin(pitch),cp=Math.cos(pitch),s=Math.sin(tilt),c=Math.cos(tilt)
  const dx=(x-tx)*Math.cos(angle)+(z-tz)*Math.sin(angle)
  const dz=(z-tz)*Math.cos(angle)-(x-tx)*Math.sin(angle)
  const d=mesh.data
  for(let i=0;i<d.length;i+=7){
    const depth=d[i+1]*sp+d[i+2]*cp
    const a=dx+d[i]*cs-depth*sn,b=y-ty+d[i+1]*cp-d[i+2]*sp,h=dz+d[i]*sn+depth*cs
    if(inside(a,b*c+h*s,h*c-b*s))assert.fail(label+' intersects weapon')
  }
}
function checkPose(m,gun,parts,sleeves){
  const receiver=m.pistol?
    (x,y,z)=>Math.abs(x)<.022&&y>-.118&&y<.01&&z>-.051&&z<.002:
    (x,y,z)=>Math.abs(x)<.035&&y>-.043&&y<.019&&z>-.29&&z<-.016
  const box=(x,y,z)=>x>-.22&&x<-.083&&y>-.199&&y<-.005&&z>-.27&&z<-.107
  const drum=(x,y,z)=>x>-.134&&x<-.045&&(y+.064)**2+(z+.18)**2<.098**2
  function check(mesh,transform){
    checkClearance(mesh,transform,parts.get(gun.mesh),receiver,m.gun.name)
    if(m.action==='belt')checkClearance(mesh,transform,parts.get(gun.mag),m.side?drum:box,m.gun.name)
  }
  for(const hand of [gun.hand,gun.trigger,gun.wrap,gun.pinch,gun.cradle,gun.grasp])if(parts.has(hand))check(hand,parts.get(hand))
  for(const sleeve of sleeves)check(gun.sleeve,sleeve)
}

for(const side of [0,1])for(let role=0;role<=PISTOL;role++){
  const gun=role===PISTOL?pistol(side):weapon(side,role)
  for(const kind of ['empty','partial','limited']){
    const log=[],m=setup(side,role,log),{mag,name,reload}=m.gun
    const initial=m.ammo=kind==='partial'?mag-1:0
    const stock=m.reserve=kind==='limited'?2:mag
    const count=Math.min(mag-initial,stock)
    m.reloadGun()
    const loose=m.scoped||side===1&&role===0&&count<mag
    const duration=loose?.9+count*(role===0?.6:side?.56:.54):reload
    assert.equal(m.action==='single',loose,name)
    assert.ok(Math.abs(m.reloadTime-duration)<1e-9,name)
    const ticks=Math.ceil(duration*60-1e-9)
    let shown=false,presentations=0
    for(let i=1;i<=ticks;i++){
      step(m,{tap:i<ticks})
      const u=1-m.reload/duration
      assert.equal(m.reload>0,i<ticks,name)
      assert.equal(m.ammo+m.reserve,initial+stock,name)
      assert.equal(m.ammo,initial+m.loaded,name)
      const {parts,sleeves,cartridges}=pose(m,gun)
      assert.ok(parts.has(gun.hand)&&parts.has(gun.bolt),name)
      assert.equal(sleeves.length,2,name)
      assert.ok(parts.has(gun.trigger),name)
      checkPose(m,gun,parts,sleeves)
      if(loose){
        assert.ok(!parts.has(gun.strip),name)
        assert.ok(cartridges<=1,name)
        if(cartridges)assert.ok(parts.has(gun.pinch),name)
        if(parts.has(gun.cartridge)&&!shown)presentations++
        shown=parts.has(gun.cartridge)
        if(m.loaded)assert.ok(i/60>=roundAt(m.gun,m.loaded)-1e-9,name)
      }else{
        const seat=feed[m.action].seat
        if(Math.abs(u-seat)>1e-9)assert.equal(m.loaded,u>=seat?count:0,name)
        if(m.action==='belt'){
          const angle=parts.get(gun.mesh)[4]-parts.get(gun.lid)[4]
          if(u>.21&&u<.69)assert.ok(angle>1,name)
          if(u>.82)assert.ok(angle===0&&parts.has(gun.belt),name)
          if(!initial&&u<.4)assert.ok(!parts.has(gun.belt),name)
        }else if(m.action==='clip'||m.action==='stripper'){
          if(u>.25&&u<.55)assert.ok(parts.has(gun.cartridge),name)
          if(m.action==='stripper'&&u>.3&&u<.55)assert.equal(cartridges,5)
          if(u>seat)assert.ok(!parts.has(gun.cartridge),name)
          if(u>.65&&u<.75)assert.equal(parts.has(gun.strip),m.action==='stripper',name)
        }else if(u>.7)assert.deepEqual(parts.get(gun.mag),parts.get(gun.mesh),name)
      }
    }
    assert.equal(m.ammo,initial+count,name)
    if(loose)assert.equal(presentations,count,name)
    assert.equal(log.filter(e=>e==='round'||e==='seat').length,loose?count:1,name)
    assert.equal(log.includes('returnBolt'),!initial||!['slide','mag'].includes(m.action),name)
    assert.ok(!log.includes('shot'),name)
    m.fire()
    assert.equal(m.ammo,initial+count-1,name)
  }
}
console.log('All 14 weapons passed empty, partial and reserve-limited reloads and first-person animation checks')

for(const side of [0,1])for(let role=0;role<=PISTOL;role++){
  const log=[],m=setup(side,role,log)
  m.ammo=2
  step(m,{tap:true})
  while(m.p.cool>0)step(m)
  assert.ok(!log.includes('ping'))
  step(m,{tap:true})
  assert.equal(m.ammo,0)
  step(m,{reload:true})
  assert.equal(log.filter(event=>event==='ping').length,side===0&&role===0?1:0)
}

// Test every loose-round count both as a top-up and with a depleted reserve.
// Switching away must keep exactly the rounds already inserted.
for(let count=1;count<=4;count++)for(const limited of [false,true]){
  const log=[],m=setup(1,0,log)
  const start=m.ammo=limited?0:5-count
  const stock=m.reserve=limited?count:10
  m.reloadGun()
  assert.equal(m.scoped,false)
  assert.equal(m.action,'single')
  assert.ok(Math.abs(m.reloadTime-(.9+.6*count))<1e-9)
  for(let i=1;i<=24+36*count;i++){
    step(m)
    const inserted=Math.max(0,Math.floor((i-24)/36))
    assert.equal(m.ammo,start+inserted)
    assert.equal(m.reserve,stock-inserted)
    assert.equal(m.action,'single')
    if(i===60&&count>1){
      m.equip(1);m.equip(0)
      assert.equal(m.ammo,start+1)
      assert.equal(m.reserve,stock-1)
      m.reloadGun()
      assert.equal(m.action,'single')
      assert.equal(m.loading,count-1)
      for(let j=0;j<24;j++)step(m)
    }
  }
  assert.equal(log.filter(e=>e==='round').length,count)
  assert.ok(!log.includes('seat'))
}
console.log('Kar98k single rounds, partial reserves and interrupted top-ups passed')

for(const side of [0,1]){
  const log=[],m=setup(side,GUNNER,log)
  assert.equal(m.gun.reload,side?5.5:6.5)
  m.ammo=0
  const stock=m.reserve
  m.reloadGun()
  for(let i=0;i<120;i++)step(m)
  m.equip(1)
  assert.equal(m.slots[0].ammo,0)
  assert.equal(m.slots[0].reserve,stock)
  m.equip(0)
  log.length=0
  m.reloadGun()
  const end=m.match.time+m.reloadTime
  while(!m.ammo&&m.reload)step(m)
  assert.deepEqual(log.filter(e=>e!=='step'),['reload','cover','attach','feed','seat'])
  m.equip(2);m.switchTool(false)
  while(m.match.time+1/60<end-1e-9)step(m,{fire:true})
  assert.equal(m.ammo,m.gun.mag)
  step(m,{fire:true})
  assert.equal(m.ammo,m.gun.mag-1)
  const rifle=setup(side,3)
  rifle.ammo=0
  rifle.reloadGun()
  for(let i=0;i<60;i++)step(rifle)
  rifle.equip(1)
  assert.equal(rifle.slots[0].ammo,1)
  assert.equal(rifle.slots[0].reserve,29)
}
console.log('Belt reload interruptions, equipment switching and retained individual rounds passed')
