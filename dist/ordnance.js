import {FRAG} from './arsenal.js'
import {ground,ceiling} from './soil.js'
import {cell,clamp,inside,trace} from './field.js'
export function launch(m,a,target=null){
  const y=a.human?m.players.get(a.id).eye:a.y+1.49
  let yaw=a.yaw,pitch=clamp(a.pitch+.17,-1.24,1.35),speed=19
  if(target){
    yaw=Math.atan2(target.x-a.x,a.z-target.z)+(m.r()-.5)*.32
    pitch=.42;speed=Math.sqrt(Math.hypot(target.x-a.x,target.z-a.z)*13.8)
  }
  const f=speed*Math.cos(pitch)
  return {x:a.x,y:y-.06,z:a.z,vx:Math.sin(yaw)*f,vz:-Math.cos(yaw)*f,vy:speed*Math.sin(pitch),owner:a,life:3.15}
}
export function advance(map,q,dt){
  q.life-=dt
  if(q.rest&&Math.abs(ground(map,cell(q.x,q.z),q.y)+.1-q.y)<.03)return
  q.rest=false
  q.vy-=13.6*dt
  const nx=q.x+q.vx*dt,nz=q.z+q.vz*dt
  const blocked=(x,z)=>!inside(x,z)||ground(map,cell(x,z),q.y)>q.y-.078||ceiling(map,cell(x,z),q.y)<q.y+.078
  let hit=false
  if(blocked(nx,q.z)){q.vx*=-.44;hit=true}else q.x=nx
  if(blocked(q.x,nz)){q.vz*=-.44;hit=true}else q.z=nz
  const i=cell(q.x,q.z),floor=ground(map,i,q.y)+.1,roof=ceiling(map,i,q.y)-.1
  q.y+=q.vy*dt
  if(q.y>roof){q.y=roof;q.vy=-Math.abs(q.vy)*.29;hit=true}
  if(q.y<floor){
    q.y=floor;hit=q.vy< -1.6||hit
    q.vy=Math.max(0,-q.vy*.29);q.vx*=.63;q.vz*=.63
    if(q.vy<.52){q.vy=0;if(Math.abs(q.vx)+Math.abs(q.vz)<.5)q.rest=true}
  }
  return hit
}
export function ordnance(m,dt){
  for(let n=m.shells.length-1;n>=0;n--){
    const q=m.shells[n]
    if(advance(m.map,q,dt))m.emit({type:'bounce',actorId:q.owner.id,x:q.x,y:q.y,z:q.z})
    if(q.life>0)continue
    m.shells.splice(n,1)
    m.blasts.push({x:q.x,y:q.y,z:q.z,time:m.time})
    m.emit({type:'explosion',actorId:q.owner.id,x:q.x,y:q.y,z:q.z})
    for(const a of m.pawns){
      if(a.hp<=0||a.team===q.owner.team&&a!==q.owner)continue
      const dx=a.x-q.x,dy=a.y+.96-q.y,dz=a.z-q.z,d=Math.hypot(dx,dy,dz)
      if(d>8.4||trace(m.map,q.x,q.y+.14,q.z,dx,dy-.14,dz,.99))continue
      const power=(a.human&&a!==q.owner?59:147)*clamp((8.4-d)/6.9,0,1)
      m.damage(a,q.owner,power,false,FRAG,q)
    }
  }
}
