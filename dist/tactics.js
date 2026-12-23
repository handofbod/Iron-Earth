import {W,D,bases,cell,clamp,visible} from './field.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function squad(){return {next:0,reports:[]}}

// Share a recent sighting or the site of a casualty, never a live enemy reference.
export function reportContact(m,team,point){
  const group=m.squads[team],reports=group.reports
  const i=reports.findIndex(p=>distance(p,point)<7)
  if(i>=0)reports.splice(i,1)
  else if(distance(point,bases[team])<29){
    group.next=0
    for(const b of m.bots)if(b.team===team&&(b.job==='patrol'||b.job==='reinforce')){
      b.waypoint=null;b.repath=0
    }
  }
  reports.unshift({x:point.x,z:point.z,time:m.time})
  if(reports.length>8)reports.pop()
}

// Assign duties by proximity. Keep an assignment long enough to act on it,
// then give the sentry a turn advancing with the rest of the squad.
export function coordinate(m,team){
  const group=m.squads[team]
  if(m.time<group.next)return
  group.next=m.time+1.2+m.r()*.6
  group.reports=group.reports.filter(p=>m.time-p.time<9)
  const home=m.flags[team],enemy=m.flags[1-team],base=bases[team]
  const available=m.bots.filter(a=>a.team===team&&a.hp>0&&a!==enemy.carrier)
  function assign(a,job){
    if(a.job===job)return
    a.job=job;a.waypoint=null;a.repath=0
    if(job==='patrol')a.relief=m.time+13+m.r()*9
  }
  function recruit(job,point,count){
    for(let n=0;n<count&&available.length;n++){
      let score=Infinity,index=0
      for(const [i,a] of available.entries()){
        const current=a.job===job
        const rotate=job==='patrol'&&current&&m.time>=a.relief
        const cost=distance(a,point)+m.r()*9+(rotate?100:current?-14:0)
        if(cost<score){score=cost;index=i}
      }
      assign(available.splice(index,1)[0],job)
    }
  }
  if(enemy.carrier&&!enemy.carrier.human)assign(enemy.carrier,'carry')
  if(!home.home)recruit('recover',home,home.carrier?3:2)
  else{
    const threat=group.reports.find(p=>distance(p,base)<29&&m.time-p.time<5)
    recruit('patrol',base,1)
    if(threat)recruit('reinforce',threat,1)
  }
  if(enemy.carrier)recruit('escort',enemy.carrier,home.home?2:1)
  else if(!enemy.home)recruit('collect',enemy,2)
  // With both flags away, send spare soldiers to recover ours. Otherwise
  // screen the carrier's route rather than piling up directly behind them.
  for(const a of available)assign(a,enemy.carrier?(home.home?'screen':'recover'):'advance')
}

function open(map,x,z){
  x=Math.floor(x)+.5;z=Math.floor(z)+.5
  if(x<3||x>W-3||z<3||z>D-3)return null
  const i=cell(x,z)
  if(map.fixed[i]||Math.abs(map.surface[i])>1)return null
  return {x,z,y:map.surface[i]}
}

// Choose a succession of short legs. Prefer cover and spread out across the
// field, avoiding approaches where teammates have recently come under fire.
function advance(m,a,flag){
  const direction=a.team?1:-1,remaining=(flag.z-a.z)*direction
  if(remaining<27)return flag
  let best=Infinity,point=flag
  const reports=m.squads[a.team].reports
  for(let i=0;i<16;i++){
    const width=remaining>65?33:20
    const x=a.x+clamp(flag.x-a.x,-12,12)*.6+(m.r()*2-1)*width
    const p=open(m.map,x,a.z+direction*Math.min(remaining-10,21+m.r()*14))
    if(!p)continue
    const j=cell(p.x,p.z),s=m.map.surface
    const cover=p.y<0||s[j-1]>0||s[j+1]>0||s[j-W]>0||s[j+W]>0
    let cost=m.r()*9+Math.abs(p.x-flag.x)*(remaining>65?.07:.35)+(cover?-3:0)
    for(const b of m.bots){
      if(b===a||b.hp<=0||b.team!==a.team||!b.waypoint)continue
      cost+=Math.max(0,15-distance(p,b.waypoint))
    }
    for(const q of reports)cost+=Math.max(0,21-distance(p,q))*(1-(m.time-q.time)/10)
    if(cost<best){best=cost;point=p}
  }
  return point
}

function patrol(m,a,base){
  const contact=m.squads[a.team].reports.find(p=>distance(p,base)<29&&m.time-p.time<5)
  const centre=contact||base
  for(let i=0;i<12;i++){
    const dx=(m.r()-.5)*(contact?10:34)
    const dz=contact?m.r()*10-5:(a.team?1:-1)*(3+m.r()*17)
    const point=open(m.map,centre.x+dx,centre.z+dz)
    if(point&&distance(point,a)>4)return point
  }
  return centre
}

// A wounded bot can break contact, but won't abandon a flag run to hide.
function cover(m,a){
  let best=Infinity,point
  for(let i=0;i<20;i++){
    const p=open(m.map,a.x+m.r()*14-7,a.z+m.r()*14-7)
    if(!p||visible(m.map,a.target,p))continue
    const d=distance(a,p)
    if(d<best){point=p;best=d}
  }
  return point
}

export function orders(m,a){
  const home=m.flags[a.team],flag=m.flags[1-a.team],base=bases[a.team]
  if(flag.carrier===a)return base
  if(!home.home&&(a.job==='recover'||distance(home,a)<16))return home
  if(!flag.home&&!flag.carrier&&(a.job==='collect'||distance(flag,a)<39))return flag
  if(flag.carrier&&(a.job==='escort'||a.job==='screen')){
    const carrier=flag.carrier,escort=a.job==='escort'
    const side=escort?5:13,lead=escort?5:14
    const arrived=a.waypoint&&distance(a,a.waypoint)<2
    if(!a.waypoint||m.time>=a.until||arrived||!a.path.length||
       distance(a.waypoint,carrier)>side+lead+4){
      if(arrived)a.flank*=-1
      const dx=a.flank*side,dz=(a.team?-1:1)*lead
      const z=clamp(carrier.z+dz,bases[1].z,bases[0].z)
      a.waypoint=open(m.map,carrier.x+dx,z)||open(m.map,carrier.x-dx,z)||carrier
      a.until=m.time+(escort?1.6:3)
    }
    return a.waypoint
  }
  if(a.target&&m.time-a.lastHit<1&&m.time>=a.nextCover&&distance(a,flag)>12){
    a.nextCover=m.time+4
    const shelter=cover(m,a)
    if(shelter){a.waypoint=shelter;a.until=m.time+1.8;return shelter}
  }
  if(!a.waypoint||m.time>=a.until||a.stuck>.38||distance(a,a.waypoint)<2||!a.path.length){
    const defending=a.job==='patrol'||a.job==='reinforce'
    a.waypoint=defending?patrol(m,a,base):advance(m,a,flag)
    a.until=m.time+(defending?4:9)+m.r()*2
  }
  return a.waypoint
}
