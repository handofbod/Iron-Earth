import {W,cell,move,pathTo,visible,clamp} from './field.js'
import {orders,reportContact} from './tactics.js'
import {launch} from './ordnance.js'
import {weapons,pistols,PISTOL,GUNNER,mechanism} from './arsenal.js'
const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
// Riflemen and marksmen watch longer lanes. SMGs close before engaging.
const sightRange=[37,26,34,48,33,39]
function fire(m,a,b,d){
  const r=m.r,gun=a.pistol?pistols[a.team]:weapons[a.team][a.role]
  const rapid=gun.auto,marksman=!a.pistol&&a.role===3
  if(a.rounds<=0){
    if(!a.pistol&&d<12){
      a.pistol=true;a.rounds=pistols[a.team].mag;a.cool=.38
    }else{
      a.pistol=false;a.rounds=weapons[a.team][a.role].mag;a.cool=weapons[a.team][a.role].reload
    }
    return
  }
  if(a.frag&&d>10&&d<22&&m.time-a.spawned>7&&r()<.075&&!m.shells.some(q=>dist(q,b)<10)
    &&!m.pawns.some(ally=>ally.team===a.team&&ally.hp>0&&dist(ally,b)<6)){
    a.frag=false;a.cool=1.65
    m.shells.push(launch(m,a,b));m.emit({type:'toss',actorId:a.id})
    return
  }
  a.rounds--
  const burstLength=a.role===GUNNER?5:d<15?4:3
  if(rapid)a.burst++
  if(rapid&&a.burst<burstLength)a.cool=gun.delay
  else {
    a.burst=0
    const pause=a.pistol?.44:rapid?1.02:marksman?1.17:.76
    a.cool=Math.max(gun.delay,pause+r()*.48)
  }
  a.flash=.085;a.guard=0
  // A sustained sightline lets a bot settle its aim. Moving, ducking and
  // breaking contact all reduce the danger of subsequent shots.
  const focus=clamp((m.time-a.acquired)/2,0,1)
  const range=clamp(1.18-d*(marksman?.013:.021),.38,1)
  const aim=.31+focus*.12
  const accuracy=aim*range*(rapid?.68:marksman?1.19:1)*(a.moving>2.5?.75:1)
  const hit=r()<accuracy*(b.crouch?.63:1)*(b.speed>4.9?.34:b.speed>3?.67:1)
  const shot={x:b.x+(hit?0:(r()-.5)*4),y:b.y+(b.crouch?.78:1.23)+(hit?0:(r()-.5)*3),z:b.z+(hit?0:(r()-.5)*4)}
  m.emit({type:'shot',actorId:a.id,weapon:a.pistol?PISTOL:a.role,impact:shot})
  if(!a.rounds&&mechanism(a.team,a.role,a.pistol)==='clip')m.emit({type:'ping',actorId:a.id})
  if(hit){
    const damage=rapid||a.pistol?17:marksman?37:25
    m.damage(b,a,damage+r()*8)
  }
}
export function botTick(m,a,dt){
  if(m.time-a.lastHit>6)a.hp=Math.min(65,a.hp+dt*7)
  const r=m.r,flag=m.flags[1-a.team],home=m.flags[a.team],carrying=flag.carrier===a
  a.think-=dt;a.repath-=dt
  if(a.target?.hp<=0)a.target=null
  if(a.think<=0){
    a.think=.11+r()*.14
    let best=Infinity,chosen=null
    for(const b of m.pawns){
      if(b.team===a.team||b.hp<=0||b.guard>0)continue
      const d=dist(a,b)
      const alert=b===a.target||b.flash>0||home.carrier===b
      if(d>sightRange[a.role]*(alert?1:.81))continue
      const priority=d*(home.carrier===b?.45:1)*(a.target===b?.83:1)
      if(priority<best&&visible(m.map,a,b)){chosen=b;best=priority}
    }
    if(a.target!==chosen){
      a.acquired=m.time
      a.cool=Math.max(a.cool,.29+r()*.32);a.burst=0
      // Switching targets repeatedly must not keep a soldier rooted in place.
      if(chosen&&m.time-a.holdUntil>2)a.holdUntil=m.time+.35+r()*(a.role===3?2.5:1.25)
    }
    if(chosen)reportContact(m,a.team,chosen)
    a.target=chosen
  }
  const b=a.target
  const rushing=dist(a,flag)<21
  const moving=carrying||!b||m.time>=a.holdUntil||m.time-a.lastHit<1||a.job==='recover'||rushing
  let vx=0,vz=0
  if(b){
    const d=dist(a,b)
    a.yaw=Math.atan2(b.x-a.x,a.z-b.z)
    if(a.cool<=0&&b.guard<=0&&visible(m.map,a,b))fire(m,a,b,d)
    if(!moving){
      const strafe=a.flank*Math.sin((a.holdUntil-m.time)*2.6)
      const advance=d>22?1.56:d<3?-.75:0
      vx=Math.cos(a.yaw)*strafe*.88+Math.sin(a.yaw)*advance
      vz=Math.sin(a.yaw)*strafe*.88-Math.cos(a.yaw)*advance
      a.repath=0
    }
  }
  if(moving){
    if(a.repath<=0){
      const point=orders(m,a),goal=cell(point.x,point.z)
      if(a.goal!==goal||a.version!==m.map.version||a.stuck>.38||!a.path.length){
        a.path=pathTo(m.map,cell(a.x,a.z),goal,a.team,1+Math.floor(r()*255),a.y,point.y)
        a.goal=goal;a.version=m.map.version;a.stuck=0
      }
      const tracking=a.job==='escort'||point.carrier||point.hp
      a.repath=(tracking?.42:.83)+r()*.3
    }
    if(a.path.length){
      const next=a.path.at(-1)
      const dx=next%W+.5-a.x,dz=Math.floor(next/W)+.5-a.z,d=Math.hypot(dx,dz)
      const speed=carrying?5.95:b&&!rushing?4.36:5.15
      if(d<=speed*dt){
        a.path.pop()
        if(!a.path.length)a.repath=Math.min(a.repath,.15)
      }
      if(d>.01){
        const pace=Math.min(speed,d/dt)
        vx=dx/d*pace;vz=dz/d*pace
        if(!b){
          const angle=Math.atan2(dx,-dz)-a.yaw
          a.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*13)
        }
      }
    }
  }
  for(const other of m.pawns){
    if(other===a||other.hp<=0)continue
    const d=dist(a,other)
    if(d>=.84||d<=.003)continue
    const force=(.84-d)*2.15/d
    vx+=(a.x-other.x)*force;vz+=(a.z-other.z)*force
  }
  for(const q of m.shells){
    const d=dist(a,q)
    if(q.life<1.7&&d<5&&d>.01&&q.y<a.y+2.5){
      vx=(a.x-q.x)*3.45/d;vz=(a.z-q.z)*3.45/d;a.repath=0;a.goal=-1
    }
  }
  const x=a.x,z=a.z
  move(m.map,a,vx,vz,dt)
  const d=Math.hypot(a.x-x,a.z-z)
  a.step+=d*3.2
  a.speed=dt>0?d/dt:0
  a.moving=a.speed
  if(d<dt*.1&&a.path.length){a.stuck+=dt;if(a.stuck>.5)a.repath=0}else a.stuck=0
}
