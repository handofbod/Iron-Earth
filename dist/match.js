import {rng,makeField} from './field.js'
import {weapons,shortName,PISTOL,FRAG,GUNNER} from './arsenal.js'
import {flagsTick,standard,spawnPoint,drop} from './flags.js'
import {botTick} from './squad.js'
import {squad,coordinate,reportContact} from './tactics.js'
import {ordnance} from './ordnance.js'
import {Player} from './player.js'

const names=[
  ['Walker','Jones','Brooks','Clark','Harris','Davis','Murphy','Turner','Miller','Hayes','Baker','Reed'],
  ['Weber','Vogel','Krause','Becker','Klein','Fuchs','Fischer','Wolf','Meyer','Roth','Bauer','Hahn']
]
const botRoles=[0,2,1,GUNNER,1,3,4,0,2,4,0,3]
const teamSize=botRoles.length

export function validLoadout(team,role){
  return (team===0||team===1)&&Number.isInteger(role)&&!!weapons[team][role]
}

// Slot numbers and pawn IDs remain fixed for the entire round, including respawns.
function roster(humans){
  const roles=new Map()
  for(const {team,slot=0,role} of humans){
    if(!validLoadout(team,role)||!Number.isInteger(slot)||slot<0||slot>=teamSize)
      throw new RangeError('Invalid team, slot or role')
    const id=team*teamSize+slot
    if(roles.has(id))throw new Error('Duplicate human slot')
    roles.set(id,role)
  }
  return roles
}

export class Match{
  constructor({humans,emit=()=>{},seed=Date.now(),mapId}){
    const roles=roster(humans)
    this.r=rng(seed);this.emit=emit;this.time=0;this.map=makeField(mapId);this.scores=[0,0];this.ended=false
    this.flags=[standard(0),standard(1)];this.shells=[];this.blasts=[];this.overtime=false
    this.pawns=[];this.players=new Map();this.bots=[];this.feed=[];this.squads=[squad(),squad()]
    for(let team=0;team<2;team++)for(let slot=0;slot<teamSize;slot++){
      const id=team*teamSize+slot,human=roles.has(id)
      const a={team,id,slot,role:roles.get(id)??botRoles[slot],human,name:names[team][slot],
        kills:0,deaths:0,captures:0,returns:0}
      this.pawns.push(a)
      if(human)this.players.set(id,new Player(this,a))
      else this.bots.push(a)
      this.spawn(a)
    }
  }
  // Change controllers in place. Flags, feed entries and projectiles refer to pawns.
  addHuman(team,role){
    if(this.ended||!validLoadout(team,role))return null
    const a=this.bots.find(b=>b.team===team&&this.flags[1-team].carrier!==b&&
      !this.shells.some(q=>q.owner===b))
    if(!a)return null
    this.bots.splice(this.bots.indexOf(a),1)
    a.human=true
    a.role=role
    const player=new Player(this,a)
    this.players.set(a.id,player)
    this.spawn(a)
    return player
  }
  releaseHuman(id){
    const player=this.players.get(id)
    if(!player)return
    const a=player.p
    // The soldier continues under AI control, even while carrying a flag or dead.
    this.players.delete(id)
    a.human=false
    a.hp=Math.min(65,a.hp)
    a.crouch=false
    a.bipod=null
    a.rounds=player.ammo
    a.frag=player.grenades>0
    a.repath=0
    this.bots.push(a)
    this.squads[a.team].next=0
  }
  spawn(a){
    const {x,z}=spawnPoint(this,a)
    Object.assign(a,{x,y:0,z,vy:0,speed:0,grounded:true,hp:a.human?100:65,
      yaw:(a.team?Math.PI:0)+(a.human?Math.atan2((48-x)*(a.team?-1:1),29):0),pitch:-.025,crouch:false,cool:0,step:0,moving:0,flash:0,
      target:null,path:[],repath:0,think:this.r()*.23,dead:0,spawned:this.time,guard:a.human?3.2:1.9,burst:0,
      job:null,waypoint:null,flank:this.r()<.5?-1:1,nextCover:0,holdUntil:-3,lastHit:-10,stuck:0,goal:-1,pistol:false,bipod:null})
    this.squads[a.team].next=0
    if(a.human)this.players.get(a.id).respawn()
    else {a.frag=true;a.rounds=weapons[a.team][a.role].mag}
  }
  damage(victim,killer,damage,head=false,index=killer.pistol?PISTOL:killer.role,origin=killer){
    if(victim.hp<=0||victim.guard>0||(victim.team===killer.team&&!(killer===victim&&index===FRAG))||this.ended)return false
    victim.hp=Math.max(0,victim.hp-damage);victim.lastHit=this.time
    if(!victim.human&&this.time>=victim.nextCover)victim.repath=0
    this.players.get(victim.id)?.wounded(killer,origin)
    if(killer!==victim)this.players.get(killer.id)?.hitTarget(victim,head)
    if(victim.hp>0)return true
    victim.deaths++
    if(this.time-victim.spawned<10&&killer!==victim){
      this.squads[victim.team].spawnLoss={x:victim.x,z:victim.z,until:this.time+15}
    }
    reportContact(this,victim.team,victim)
    this.squads[victim.team].next=0
    if(killer!==victim)killer.kills++
    drop(this,victim)
    victim.dead=victim.human?3.4:6.4+this.r()*2.2;victim.target=null;victim.flash=0;victim.spawnIn=victim.dead
    this.feed.unshift({killer,victim,time:this.time,head,weapon:shortName(killer.team,index)});this.feed.length=Math.min(this.feed.length,4)
    return true
  }
  // Resolve inputs in stable pawn order. An absent frame means neutral controls.
  tick(dt,inputs={}){
    if(this.ended)return
    this.time+=dt
    while(this.blasts.length&&this.time-this.blasts[0].time>.87)this.blasts.shift()
    ordnance(this,dt)
    coordinate(this,0);coordinate(this,1)
    for(const a of this.pawns){
      const player=this.players.get(a.id)
      if(a.hp<=0){
        a.dead-=dt
        if(player)player.eye+=(a.y+.5-player.eye)*(1-Math.exp(-5*dt))
        if(a.dead<=0)this.spawn(a)
        continue
      }
      a.flash=Math.max(0,a.flash-dt);a.cool-=dt;a.guard=Math.max(0,a.guard-dt)
      if(player)player.update(dt,inputs[a.id])
      else botTick(this,a,dt)
    }
    flagsTick(this)
  }
}

// The offline game chooses one perspective. Match itself has no local player.
export function singlePlayer(team,role,emit,seed,mapId){
  const match=new Match({humans:[{team,role}],emit,seed,mapId})
  return match.players.get(team*teamSize)
}
