import {W,D,cell,move,pathTo,visible,clamp} from './field.js'
import {orders} from './flags.js'
import {launch} from './ordnance.js'
import {weapons,pistols} from './arsenal.js'
const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
function fire(m,a,b,d){
  const r=m.r,rapid=!a.pistol&&(a.role===1||a.role===2)
  if(a.rounds<=0){
    if(!a.pistol&&d<12){
      a.pistol=true;a.rounds=pistols[a.team].mag;a.cool=.38
    }else{
      a.pistol=false;a.rounds=weapons[a.team][a.role].mag;a.cool=weapons[a.team][a.role].reload
    }
    return
  }
  if(a.frag&&d>10&&d<22&&m.time-a.spawned>7&&r()<.064&&!m.shells.some(q=>dist(q,b)<10)){
    a.frag=false;a.cool=1.65
    m.shells.push(launch(m,a,b));m.emit({type:'toss',actorId:a.id})
    return
  }
  a.rounds--
  if(rapid&&a.burst<2){a.burst++;a.cool=.13}
  else {a.burst=0;a.cool=a.pistol?.5+r()*.32:(rapid?1.43:1.02)+r()*.71}
  a.flash=.085
  const accuracy=(b.human?.205:.325)*(rapid?.69:1)*clamp(1.25-d*.021,.47,1)*(b.crouch?.68:1)*(a.moving>2.5?.77:1)
  const hit=r()<accuracy*(b.human?1:b.moving>4.9?.48:b.moving>3?.83:1)
  const shot={x:b.x+(hit?0:(r()-.5)*4),y:b.y+(b.crouch?.78:1.23)+(hit?0:(r()-.5)*3),z:b.z+(hit?0:(r()-.5)*4)}
  m.emit({type:'shot',actorId:a.id,impact:shot})
  if(hit)m.damage(b,a,b.human?10+r()*6:rapid||a.pistol?17+r()*8:25+r()*12,false,a.pistol?5:a.role)
}
export function botTick(m,a,dt){
  if(m.time-a.lastHit>6)a.hp=Math.min(65,a.hp+dt*7)
  const r=m.r,flag=m.flags[1-a.team],home=m.flags[a.team],carrying=flag.carrier===a
  a.think-=dt;a.repath-=dt
  if(a.target?.hp<=0)a.target=null
  if(a.think<=0){
    a.think=.14+r()*.19
    let best=40,chosen=null
    for(const b of m.pawns){
      if(b.team===a.team||b.hp<=0||b.guard>0)continue
      const d=dist(a,b)
      if(d>(b.human?34:26))continue
      const priority=d*(home.carrier===b?.45:1)
      if(priority<best&&visible(m.map,a,b)){chosen=b;best=priority}
    }
    if(a.target!==chosen){a.cool=Math.max(a.cool,.46+r()*.49);a.burst=0}
    a.target=chosen
  }
  const b=a.target
  const chase=a.slot===2||a.slot===6||a.slot===7
  const moving=carrying||!b||a.slot===1||a.slot===3||a.slot===4||a.slot===6||(!home.home&&chase)||dist(a,flag)<12
  let vx=0,vz=0
  if(b){
    const d=dist(a,b)
    a.yaw=Math.atan2(b.x-a.x,a.z-b.z)
    if(a.cool<=0&&visible(m.map,a,b))fire(m,a,b,d)
    if(!moving){
      const strafe=Math.sin(m.time*1.35+a.id*18)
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
        a.path=pathTo(m.map,cell(a.x,a.z),goal,a.team);a.goal=goal;a.version=m.map.version
      }
      a.repath=(point.carrier||point.hp? .5:1.02)+r()*.42
    }
    if(a.path.length){
      let next=a.path.at(-1)
      const dx=next%W+.5-a.x,dz=Math.floor(next/W)+.5-a.z,d=Math.hypot(dx,dz)
      if(d<.13)a.path.pop()
      const speed=carrying?5.95:b?4.36:5.15
      if(d>.01){
        vx=dx/d*speed;vz=dz/d*speed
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
  a.step+=d*3.2;a.moving=d/dt
  if(d<dt*.1&&a.path.length){a.stuck+=dt;if(a.stuck>.5)a.repath=0}else a.stuck=0
}
