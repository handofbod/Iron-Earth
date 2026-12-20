import {W,D,MIN,MAX,rng,cell,inSpawn,protectedCell,clamp,trace,move,makeField} from './field.js'
import {weapons,pistols,mechanism,shortName} from './arsenal.js'
import {flagsTick,standard,spawnPoint,drop} from './flags.js'
import {botTick} from './squad.js'
import {launch,ordnance} from './ordnance.js'
const names=[['Walker','Jones','Brooks','Clark','Harris','Davis','Murphy','Turner'],['Weber','Vogel','Krause','Becker','Klein','Fuchs','Fischer','Wolf']]
const lanes=[47,16,40,79,50,62,32,48]
const dir=(yaw,pitch)=>[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)]
export class Match{
  constructor(side,role,emit=()=>{},seed=Date.now()){
    this.r=rng(seed);this.emit=emit;this.time=0;this.map=makeField();this.scores=[0,0];this.ended=false
    this.flags=[standard(0),standard(1)];this.shells=[];this.blasts=[];this.overtime=false
    this.pawns=[];this.bots=[];this.feed=[];this.side=side;this.gun=weapons[side][role]
    for(let team=0;team<2;team++)for(let i=0;i<8;i++){
      const human=team===side&&i===0
      const a={team,id:i+team*8,slot:i,role:human?role:[0,2,1,0,1,3,4,0][i],human,name:human?'You':names[team][i],kills:0,deaths:0,captures:0,returns:0}
      this.pawns.push(a)
      if(human)this.p=a
      else this.bots.push(a)
      this.spawn(a)
    }
    this.soil=role===4?8:2;this.mined=0;this.placed=0
  }
  spawn(a){
    const {x,z}=spawnPoint(this,a)
    const primary=weapons[a.team][a.role]
    Object.assign(a,{x,y:0,z,vy:0,grounded:true,hp:a.human?100:65,
      yaw:(a.team?Math.PI:0)+(a.human?Math.atan2((48-x)*(a.team?-1:1),29):0),pitch:-.025,crouch:false,cool:0,step:0,moving:0,flash:0,
      target:null,path:[],repath:0,think:this.r()*.23,dead:0,spawned:this.time,guard:a.human?3.2:1.9,burst:0,
      lane:(a.team?W-1-lanes[a.slot]:lanes[a.slot])+Math.floor(this.r()*7)-3,lastHit:-10,stuck:0,goal:-1,frag:true,pistol:false,rounds:primary.mag})
    if(a.human){
      this.gun=primary
      this.slots=[primary,pistols[a.team]].map(g=>({gun:g,ammo:g.mag,reserve:g.mag*6}))
      Object.assign(this,{pistol:false,grenades:2,throwTime:0,priming:false,requestReload:false,cycle:0,cycleTime:0,recover:0,reloadTime:0,ammo:this.gun.mag,reserve:this.gun.mag*6,reload:0,tool:false,swing:0,aim:0,kick:0,bob:0,eye:a.y+1.61,hurt:0,hit:0,frag:0,swap:0,warning:0,charging:false,stepTime:0,interact:0,inspect:null,healWait:0})
    }
  }
  damage(victim,killer,damage,head=false,index=killer.pistol?5:killer.role){
    if(victim.hp<=0||victim.guard>0||(victim.team===killer.team&&!(killer===victim&&index===6))||this.ended)return false
    victim.hp=Math.max(0,victim.hp-damage);victim.lastHit=this.time
    if(victim.human){
      this.hurt=.52;this.source=Math.atan2(killer.x-victim.x,victim.z-killer.z)
      this.emit('wound',victim)
    }
    if(killer.human&&victim!==killer){this.hit=.22;this.lethal=victim.hp===0;this.emit('hit',this.lethal)}
    if(victim.hp>0)return true
    victim.deaths++
    if(killer!==victim)killer.kills++
    drop(this,victim)
    victim.dead=victim.human?3.4:6.4+this.r()*2.2;victim.target=null;victim.flash=0;victim.spawnIn=victim.dead
    if(victim.human){this.killer=killer===victim?'your own grenade':killer.name;this.aim=0;this.reload=0;this.priming=false;this.throwTime=0}
    if(killer.human&&victim!==killer){this.frag=1.6;this.lastKill=victim.name;this.headshot=head}
    this.feed.unshift({killer,victim,time:this.time,head,weapon:shortName(killer.team,index)});this.feed.length=Math.min(this.feed.length,4)
    return true
  }
  get action(){return mechanism(this.side,this.p.role,this.pistol)}
  get scoped(){return !this.pistol&&!this.tool&&this.p.role===3}
  get bolt(){return this.action==='single'||this.action==='stripper'}
  reloadGun(){
    if(this.tool||this.reload>0||this.ammo===this.gun.mag||this.reserve===0||this.p.hp<=0||this.priming||this.throwTime>0)return
    if(this.cycle>0){this.requestReload=true;return}
    this.loading=Math.min(this.gun.mag-this.ammo,this.reserve)
    this.reloadTime=this.action==='single'?.84+.48*this.loading:this.gun.reload
    this.reload=this.reloadTime;this.loaded=0;this.empty=this.ammo===0
    this.emit('reload')
  }
  equip(slot){
    if(this.p.hp<=0||this.throwTime>0||this.priming)return
    if(slot===2?this.tool:(!this.tool&&this.pistol===(slot===1)))return
    Object.assign(this.slots[+this.pistol],{ammo:this.ammo,reserve:this.reserve})
    this.tool=slot===2
    if(!this.tool){
      this.pistol=slot===1
      this.p.pistol=this.pistol;Object.assign(this,this.slots[slot])
    }
    this.aim=0;this.reload=0;this.cycle=0;this.requestReload=false;this.kick=0;this.swing=0
    this.swap=.27;this.emit('switch')
  }
  switchTool(on){this.equip(on?2:+this.pistol)}
  prime(){
    if(this.p.hp<=0||this.throwTime>0||this.priming||this.cycle>0)return
    if(!this.grenades){this.warning=1.3;this.reason='No grenades left';return}
    this.priming=true;this.reload=0;this.aim=0;this.requestReload=false;this.emit('pin')
  }
  release(){
    if(!this.priming)return
    this.priming=false;this.throwTime=.62
  }
  turn(dx,dy){
    if(this.p.hp<=0)return
    const factor=1-this.aim*(this.scoped?.78:.38)
    this.p.yaw+=dx*factor;this.p.pitch=clamp(this.p.pitch-dy*factor,-1.54,1.51)
  }
  // A closest-hit query with a small amount of forgiveness at long range.
  sight(spread=0){
    const p=this.p
    const [dx,dy,dz]=dir(p.yaw+spread*(this.r()-.5),p.pitch+spread*(this.r()-.5))
    const wall=trace(this.map,p.x,this.eye,p.z,dx,dy,dz,94)
    let len=wall?.t??94,victim=null,head=false
    for(const a of this.bots){
      if(a.hp<=0||a.team===p.team)continue
      const d2=dx*dx+dz*dz,rx=a.x-p.x,rz=a.z-p.z
      const t=(rx*dx+rz*dz)/d2
      if(t<.02||t>len+.26)continue
      const distance=Math.hypot(rx-dx*t,rz-dz*t)
      const y=this.eye+dy*t-a.y
      if(y<0||y>1.96||distance>(y>1.5?.29:.415)+Math.min(.1,t*.002))continue
      const entry=Math.max(.01,t-Math.sqrt(Math.max(0,.145-distance*distance)))
      if(entry>=len)continue
      len=entry;victim=a;head=y>=1.48
    }
    return {victim,head,len,wall,dx,dy,dz,x:p.x+dx*len,y:this.eye+dy*len,z:p.z+dz*len}
  }
  fire(){
    const p=this.p,g=this.gun
    if(this.ammo<1){this.reloadGun();return}
    const s=this.sight(g.spread*(1-this.aim*.98)*(p.moving?1.5:.86)*(p.crouch?.65:1))
    this.ammo--;p.cool=g.delay;p.flash=.07
    this.kick=1;p.guard=0
    this.cycleTime=this.bolt?g.delay:Math.min(.132,g.delay)
    this.cycle=this.cycleTime
    p.pitch=clamp(p.pitch+g.kick*(1-this.aim*.52)*(p.crouch?.7:1),-1.54,1.51)
    this.recover=g.kick*.47*(1-this.aim*.52)*(p.crouch?.7:1)
    this.emit('shot',p,s)
    if(s.victim)this.damage(s.victim,p,g.damage*(s.head?2:1),s.head)
    if(!this.ammo&&this.action==='clip')this.emit('ping')
  }
  toolTarget(){
    const p=this.p,[dx,dy,dz]=dir(p.yaw,p.pitch)
    const q=trace(this.map,p.x,this.eye,p.z,dx,dy,dz,5.3)
    if(!q)return null
    const i=q.i
    let build=i
    if(q.nx||q.nz){
      const adj=cell(q.x+q.nx,q.z+q.nz)
      if(this.map.surface[adj]<q.h-.1)build=adj
    }
    const bx=build%W,bz=Math.floor(build/W),by=this.map.soil[build]
    const canDig=!protectedCell(q.x+.5,q.z+.5)&&!this.map.fixed[i]&&q.h>MIN&&q.x>=2&&q.x<W-2&&q.z>=2&&q.z<D-2
    const occupied=this.pawns.some(a=>a.hp>0&&a.y<by+1&&a.y+1.7>by&&Math.abs(a.x-bx-.5)<.76&&Math.abs(a.z-bz-.5)<.76)
    return {...q,build,bx,bz,by,canDig,canBuild:!occupied&&!protectedCell(bx+.5,bz+.5)&&!this.flags.some(f=>!f.carrier&&Math.hypot(f.x-bx-.5,f.z-bz-.5)<1.4)&&!this.map.fixed[build]&&bx>=2&&bx<W-2&&bz>=2&&bz<D-2&&by<MAX&&this.soil>0}
  }
  dig(build=false){
    const p=this.p,t=this.toolTarget(),m=this.map
    if(!t||!(build?t.canBuild:t.canDig)){
      this.warning=.75;this.reason=!t?'Aim at nearby ground':build?(this.soil?'No room for a block':'Dig to collect soil'):(t.h<=MIN?'Bedrock':'Cannot dig here')
      this.interact=.13;return
    }
    this.warning=0
    const i=build?t.build:t.i
    this.swing=1;this.interact=p.role===4?.24:.45
    this.soil+=build?-1:1
    this[build?'placed':'mined']++
    m.soil[i]+=build?1:-1;m.altered[i]=1;m.surface[i]=m.soil[i];m.version++
    this.emit('earth',i,build)
    for(const a of this.bots)a.repath=this.r()*.25
  }
  player(dt,input){
    const p=this.p
    p.crouch=!!input.crouch
    this.hit-=dt;this.frag-=dt;this.hurt-=dt;this.warning-=dt
    this.kick=Math.max(0,this.kick-dt*6)
    this.swing=Math.max(0,this.swing-dt*(p.role===4?4.4:2.85))
    this.interact-=dt;this.swap-=dt
    if(this.recover>0){const d=this.recover*(1-Math.exp(-11*dt));this.recover-=d;p.pitch=Math.max(-1.54,p.pitch-d)}
    if(this.time-p.lastHit>5)p.hp=Math.min(100,p.hp+dt*9)
    if(inSpawn(p.team,p.x,p.z)&&this.reserve<this.gun.mag&&this.time-p.spawned>2){
      this.reserve=this.gun.mag*6;this.warning=1.2;this.reason='Ammunition replenished'
    }
    if(this.throwTime>0){
      const before=this.throwTime
      this.throwTime=Math.max(0,before-dt)
      if(before>.36&&this.throwTime<=.36){
        this.shells.push(launch(this,p));this.grenades--;p.guard=0;this.emit('toss',p)
      }
    }
    if(this.cycle>0){
      const before=this.cycle
      this.cycle=Math.max(0,this.cycle-dt)
      if(this.bolt&&before>this.cycleTime*.69&&this.cycle<=this.cycleTime*.69)this.emit('bolt')
      if(this.cycle===0&&this.requestReload){this.requestReload=false;this.reloadGun()}
    }
    if(this.reload>0){
      const before=this.reload
      this.reload=Math.max(this.reload-dt,0)
      if(this.action==='single'){
        while(this.loaded<this.loading&&this.reloadTime-this.reload>=.62+.48*this.loaded){
          this.loaded++;this.ammo++;this.reserve--;this.emit('round')
        }
      }else if(before>this.reloadTime*.31&&this.reload<=this.reloadTime*.31){
        this.ammo+=this.loading;this.reserve-=this.loading;this.emit('seat')
      }
      if(before>this.reloadTime*.13&&this.reload<=this.reloadTime*.13)this.emit('returnBolt')
    }
    const ready=!this.priming&&this.throwTime<=0
    const aim=!!(input.right&&ready&&(!this.bolt||this.cycle<.05)&&!this.tool&&!this.reload&&this.swap<=0)
    this.aim+=(+aim-this.aim)*(1-Math.exp(-dt*17))
    let f=input.forward||0,r=input.rightward||0
    const l=Math.max(1,Math.hypot(r,f))
    this.running=!!(input.sprint&&f>0&&!aim&&!p.crouch&&!input.fire)
    const speed=(this.running?7:aim?2.35:p.crouch?1.85:4.55)/l
    const sx=Math.sin(p.yaw),cz=Math.cos(p.yaw)
    if(input.jump&&p.grounded){p.vy=7.45;p.grounded=false}
    if(input.jump&&p.y<0&&!p.grounded&&p.vy<.5&&(f||r)){
      const ahead=cell(p.x+(sx*f+cz*r)*.55,p.z+(-cz*f+sx*r)*.55)
      if(!this.map.fixed[ahead]&&this.map.soil[ahead]>p.y+.3)p.vy=4.75
    }
    const ox=p.x,oz=p.z
    move(this.map,p,(sx*f+cz*r)*speed,(sx*r-cz*f)*speed,dt,input.jump&&p.vy<=0)
    const d=Math.hypot(p.x-ox,p.z-oz)
    p.moving=d>dt*.1?1:0
    if(p.grounded){
      this.bob+=d*2.35;this.stepTime-=d
      if(this.stepTime<0){this.emit('step',this.running);this.stepTime=1.65}
    }
    this.eye+=(p.y+(p.crouch?1.01:1.61)-this.eye)*(1-Math.exp(-dt*22))
    this.eye=Math.max(p.y+.82,this.eye)
    if(this.swap<=0&&ready){
      if(this.tool){
        if((input.fire||input.tap||input.right||input.altTap)&&this.interact<=0)this.dig(input.right||input.altTap)
      }else if(!this.reload&&p.cool<=0&&(input.tap||input.fire&&this.gun.auto))this.fire()
    }
  }
  tick(dt,input={}){
    if(this.ended)return
    this.time+=dt
    while(this.blasts.length&&this.time-this.blasts[0].time>.87)this.blasts.shift()
    ordnance(this,dt)
    for(const a of this.pawns){
      if(a.hp<=0){
        a.dead-=dt
        if(a.human)this.eye+=(a.y+.5-this.eye)*(1-Math.exp(-5*dt))
        if(a.dead<=0)this.spawn(a)
        continue
      }
      a.flash=Math.max(0,a.flash-dt);a.cool-=dt;a.guard=Math.max(0,a.guard-dt)
      if(a.human)this.player(dt,input)
      else botTick(this,a,dt)
    }
    flagsTick(this)
  }
}
