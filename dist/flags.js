import {ground} from './soil.js'
import {bases,cell,D,trace,visible,pathTo} from './field.js'
import {sides} from './arsenal.js'
const adjective=['Allied','Axis']
export const GOAL=3, LIMIT=720, RETURN=25
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function standard(team){return {team,...bases[team],y:0,carrier:null,home:true,backAt:0}}
export function spawnPoint(m,a){
  const rear=z=>a.team?z:D-z
  const living=m.pawns.filter(b=>b!==a&&b.hp>0&&rear(b.z)<68)
  const enemies=living.filter(b=>b.team!==a.team)
  const loss=m.squads[a.team].spawnLoss
  const recent=loss&&loss.until>m.time&&rear(loss.z)<26
  const overrun=recent||enemies.some(b=>rear(b.z)<24&&b.x>22&&b.x<74)
  const candidates=[]
  // The tents shield two scatter areas behind the flag. Sample both when
  // the camp is occupied or a distant shooter can see into it.
  function sample(start,width,count,flank){
    for(let i=0;i<count;i++){
      const x=start+.5+Math.floor(width*m.r()),z=rear(5.5+Math.floor(10*m.r()))
      const index=cell(x,z)
      if(m.map.surface[index]!==0||m.map.gaps[index])continue
      const point={x,y:0,z}
      let risk=m.r()*8+(flank?0:overrun?40:-5)
      for(const b of living){
        const d=near(b,point)
        if(d<2.6)risk+=1000*(2.6-d)
        if(b.team===a.team)continue
        risk+=Math.max(0,26-d)*2
        if(d<12)risk+=150
        if(d<52&&visible(m.map,b,point))risk+=68-d
      }
      if(recent)risk+=Math.max(0,26-near(loss,point))*3
      for(const shell of m.shells)if(near(shell,point)<9)risk+=220
      candidates.push({point,risk,index,flank})
    }
  }
  sample(31,34,40,false)
  if(overrun||enemies.length||candidates.every(c=>c.risk>=8)){
    sample(6,16,20,true)
    sample(74,16,20,true)
  }
  candidates.sort((a,b)=>a.risk-b.risk)
  const base=bases[a.team],goal=cell(base.x,base.z)
  for(const c of candidates){
    // Player-built walls can cut off a flank. A partial path stops short.
    if(!c.flank||pathTo(m.map,c.index,goal,a.team)[0]===goal)return c.point
  }
  return {x:47.5,z:rear(7.5)}
}
function report(m,kind,team,actor){
  m.notice={kind,team,actorId:actor?.id,until:m.time+2.6}
  for(const group of m.squads)group.next=0
  for(const b of m.bots){b.waypoint=null;b.repath=m.r()*.18}
  m.emit({type:'flag',...m.notice})
}
function reset(flag){Object.assign(flag,standard(flag.team))}
export function drop(m,a){
  const f=m.flags[1-a.team]
  if(f.carrier!==a)return
  f.carrier=null;f.y=ground(m.map,cell(a.x,a.z),a.y);f.x=a.x;f.z=a.z;f.backAt=m.time+RETURN
  report(m,'drop',f.team,a)
}
function canReach(m,a,f,range){
  if(a.hp<=0||near(a,f)>range)return false
  const y=f.y??0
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
      f.y=f.carrier.y;f.x=f.carrier.x;f.z=f.carrier.z
      continue
    }
    if(!f.home){
      f.y=ground(m.map,cell(f.x,f.z),f.y)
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
      f.home=false;f.carrier=grab;f.y=grab.y;f.x=grab.x;f.z=grab.z;f.backAt=0
      grab.guard=0;grab.repath=0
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
