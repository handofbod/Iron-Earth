import {bases,cell,D,trace} from './field.js'
import {sides} from './arsenal.js'
const adjective=['Allied','Axis']
export const GOAL=3, LIMIT=720, RETURN=25
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function standard(team){return {team,...bases[team],carrier:null,home:true,backAt:0}}
export function spawnPoint(m,a){
  let best=-Infinity,spot
  for(let n=0;n<26;n++){
    const x=31.5+Math.floor(34*m.r()),z=a.team?5.5+Math.floor(10*m.r()):D-5.5-Math.floor(10*m.r())
    if(m.map.surface[cell(x,z)]!==0)continue
    let value=m.r()*4
    for(const b of m.pawns){
      if(a===b||b.hp<=0||b.x===undefined)continue
      const d=Math.hypot(b.x-x,b.z-z)
      if(d<2.6)value-=100*(2.6-d)
      if(b.team!==a.team&&d<28)value-=(28-d)*1.2
    }
    if(value>best){spot={x,z};best=value}
  }
  return spot||{x:47.5,z:a.team?7.5:D-7.5}
}
function report(m,kind,team,actor){
  m.notice={kind,team,actorId:actor?.id,until:m.time+2.6}
  for(const b of m.bots)b.repath=m.r()*.18
  m.emit({type:'flag',...m.notice})
}
function reset(flag){Object.assign(flag,standard(flag.team))}
export function drop(m,a){
  const f=m.flags[1-a.team]
  if(f.carrier!==a)return
  f.carrier=null;f.x=a.x;f.z=a.z;f.backAt=m.time+RETURN
  report(m,'drop',f.team,a)
}
function canReach(m,a,f,range){
  if(a.hp<=0||near(a,f)>range)return false
  const y=m.map.surface[cell(f.x,f.z)]
  if(Math.abs(y-a.y)>1.58)return false
  return !trace(m.map,a.x,a.y+1.22,a.z,f.x-a.x,y-a.y-.38,f.z-a.z,.99)
}
export function flagsTick(m){
  if(m.time>=LIMIT&&!m.overtime){
    if(m.scores[0]!==m.scores[1]){m.ended=true;return}
    m.overtime=true;report(m,'extra')
  }
  for(const f of m.flags){
    if(f.carrier){
      f.x=f.carrier.x;f.z=f.carrier.z
      continue
    }
    if(!f.home){
      const owner=m.pawns.find(a=>a.team===f.team&&canReach(m,a,f,2.07))
      if(owner||m.time>=f.backAt){
        if(owner)owner.returns++
        reset(f)
        report(m,'return',f.team,owner)
        continue
      }
    }
    const grab=m.pawns.find(a=>a.team!==f.team&&canReach(m,a,f,1.95))
    if(grab){
      f.home=false;f.carrier=grab;f.x=grab.x;f.z=grab.z;f.backAt=0
      grab.guard=0;grab.lane=0;grab.repath=0
      report(m,'take',f.team,grab)
    }
  }
  for(const f of m.flags){
    const a=f.carrier
    if(!a||!m.flags[a.team].home||!canReach(m,a,bases[a.team],2.45))continue
    a.captures++;m.scores[a.team]++
    reset(f)
    report(m,'score',a.team,a)
    if(m.scores[a.team]>=GOAL||m.overtime)m.ended=true
  }
}
// Each wave mixes raiders, escorts and defenders. Reassign them as flags move.
export function orders(m,a){
  const home=m.flags[a.team],flag=m.flags[1-a.team],base=bases[a.team],s=a.team?1:-1
  if(flag.carrier===a)return base
  if(!home.home&&(a.slot===6||a.slot===7||a.slot===2||near(home,a)<16))return home
  if(!flag.home&&!flag.carrier&&near(flag,a)<39)return flag
  if(a.slot===7)return {x:base.x+6*s,z:base.z+6*s}
  if(a.slot===6&&home.home&&m.time-a.spawned<12)return {x:base.x-9*s,z:base.z+22*s}
  if(flag.carrier)return flag.carrier
  if(a.lane){
    const progress=a.team?a.z:D-a.z
    if(progress<64)return {x:a.lane,z:a.team?66:86}
    if(progress<86)return {x:a.lane,z:a.team?88:64}
    a.lane=0
  }
  return flag
}
// Only the viewing player can decide which soldier is "You".
export function noticeText(player){
  const {kind,team,actorId}=player.match.notice
  const actor=player.match.pawns[actorId]
  switch(kind){
    case 'extra':return 'Sudden death  /  Next capture wins'
    case 'return':return adjective[team]+' flag returned'
    case 'drop':return adjective[team]+' flag dropped'
    case 'take':return actor===player.p?'You have the flag  /  Return to base':adjective[team]+' flag taken by '+actor.name
    case 'score':return sides[team]+' capture  /  '+(actor===player.p?'You':actor.name)
  }
}
export function flagStatus(player,t){
  const f=player.match.flags[t]
  return f.home?'HOME':f.carrier?f.carrier===player.p?'CARRYING':'TAKEN':'DROP '+Math.max(1,Math.ceil(f.backAt-player.match.time))+'s'
}
export function mission(m){
  const home=m.match.flags[m.side],target=m.match.flags[1-m.side]
  if(target.carrier===m.p)return !home.home&&near(m.p,bases[m.side])<4?'HOLD  /  Your flag must be home':'BRING THE FLAG HOME'
  if(!home.home)return home.carrier?'STOP THE ENEMY CARRIER':'RECOVER YOUR FLAG'
  if(target.carrier)return 'ESCORT '+target.carrier.name.toUpperCase()
  return target.home?'CAPTURE THE '+adjective[target.team].toUpperCase()+' FLAG':'COLLECT THE DROPPED FLAG'
}
