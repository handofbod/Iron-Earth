import {W,D,MIN,MAX,cell,inSpawn,protectedCell,clamp,trace,move} from './field.js'
import {weapons,pistols,mechanism} from './arsenal.js'
import {launch} from './ordnance.js'

const dir=(yaw,pitch)=>[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)]

// One controller per human. The pawn is shared with the world's collision and AI queries.
export class Player{
  constructor(match,pawn){
    this.match=match
    this.p=pawn
    this.soil=pawn.role===4?8:2
    this.mined=0
    this.placed=0
  }
  get side(){return this.p.team}
  get pistol(){return this.p.pistol}
  get activeSlot(){return this.slots[+this.pistol]}
  get gun(){return this.activeSlot.gun}
  get ammo(){return this.activeSlot.ammo}
  set ammo(value){this.activeSlot.ammo=value}
  get reserve(){return this.activeSlot.reserve}
  set reserve(value){this.activeSlot.reserve=value}
  emit(type,details){
    this.match.emit({type,recipientId:this.p.id,...details})
  }
  respawn(){
    const a=this.p
    this.slots=[weapons[a.team][a.role],pistols[a.team]].map(gun=>({gun,ammo:gun.mag,reserve:gun.mag*6}))
    // Earth inventory and round statistics survive a death, as in offline play.
    Object.assign(this,{
      grenades:2,throwTime:0,priming:false,requestReload:false,
      cycle:0,cycleTime:0,recover:0,reloadTime:0,
      reload:0,loading:0,loaded:0,empty:false,tool:false,swing:0,aim:0,kick:0,bob:0,
      eye:a.y+1.61,hurt:0,hit:0,frag:0,swap:0,warning:0,stepTime:0,interact:0,running:false
    })
  }
  wounded(killer,origin){
    this.hurt=.52
    this.source=Math.atan2(origin.x-this.p.x,this.p.z-origin.z)
    if(this.p.hp===0){
      this.killer=killer===this.p?'your own grenade':killer.name
      this.aim=0;this.reload=0;this.priming=false;this.throwTime=0
    }
    this.emit('wound',{actorId:killer.id})
  }
  hitTarget(victim,head){
    this.hit=.22
    this.lethal=victim.hp===0
    if(this.lethal){
      this.frag=1.6;this.lastKill=victim.name;this.headshot=head
    }
    this.emit('hit',{victimId:victim.id,lethal:this.lethal})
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
    if(slot!==0&&slot!==1&&slot!==2)return
    if(this.p.hp<=0||this.throwTime>0||this.priming)return
    if(slot===2?this.tool:(!this.tool&&this.pistol===(slot===1)))return
    this.tool=slot===2
    if(!this.tool)this.p.pistol=slot===1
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
    const [dx,dy,dz]=dir(p.yaw+spread*(this.match.r()-.5),p.pitch+spread*(this.match.r()-.5))
    const wall=trace(this.match.map,p.x,this.eye,p.z,dx,dy,dz,94)
    let len=wall?.t??94,victim=null,head=false
    for(const a of this.match.pawns){
      if(a.hp<=0||a.team===p.team)continue
      const d2=dx*dx+dz*dz,rx=a.x-p.x,rz=a.z-p.z
      const t=(rx*dx+rz*dz)/d2
      if(t<.02||t>len+.26)continue
      const distance=Math.hypot(rx-dx*t,rz-dz*t)
      const y=this.eye+dy*t-a.y
      const upper=y+(a.crouch?.6:0)
      if(y<0||upper>1.96||distance>(upper>1.5?.29:.415)+Math.min(.1,t*.002))continue
      const entry=Math.max(.01,t-Math.sqrt(Math.max(0,.145-distance*distance)))
      if(entry>=len)continue
      len=entry;victim=a;head=upper>=1.48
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
    const {x,y,z,len,wall,victim}=s
    this.match.emit({type:'shot',actorId:p.id,impact:{x,y,z,len,wall:!!wall,victimId:victim?.id}})
    if(s.victim)this.match.damage(s.victim,p,g.damage*(s.head?2:1),s.head)
    if(!this.ammo&&this.action==='clip')this.emit('ping')
  }
  toolTarget(){
    const p=this.p,[dx,dy,dz]=dir(p.yaw,p.pitch)
    const q=trace(this.match.map,p.x,this.eye,p.z,dx,dy,dz,5.3)
    if(!q)return null
    const i=q.i
    let build=i
    if(q.nx||q.nz){
      const adj=cell(q.x+q.nx,q.z+q.nz)
      if(this.match.map.surface[adj]<q.h-.1)build=adj
    }
    const bx=build%W,bz=Math.floor(build/W),by=this.match.map.soil[build]
    const canDig=!protectedCell(q.x+.5,q.z+.5)&&!this.match.map.fixed[i]&&q.h>MIN&&q.x>=2&&q.x<W-2&&q.z>=2&&q.z<D-2
    const occupied=this.match.pawns.some(a=>a.hp>0&&a.y<by+1&&a.y+1.7>by&&Math.abs(a.x-bx-.5)<.76&&Math.abs(a.z-bz-.5)<.76)
    return {...q,build,bx,bz,by,canDig,canBuild:!occupied&&!protectedCell(bx+.5,bz+.5)&&!this.match.flags.some(f=>!f.carrier&&Math.hypot(f.x-bx-.5,f.z-bz-.5)<1.4)&&!this.match.map.fixed[build]&&bx>=2&&bx<W-2&&bz>=2&&bz<D-2&&by<MAX&&this.soil>0}
  }
  dig(build=false){
    const p=this.p,t=this.toolTarget(),m=this.match.map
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
    this.match.emit({type:'earth',actorId:p.id,cell:i,build,height:m.soil[i],version:m.version})
    for(const a of this.match.bots)a.repath=this.match.r()*.25
  }
  update(dt,input={}){
    // Edge actions belong only to this input frame. Held controls are sampled below.
    if(input.turnX||input.turnY)this.turn(input.turnX||0,input.turnY||0)
    if(input.equip!==undefined)this.equip(input.equip)
    if(input.reload)this.reloadGun()
    if(input.prime)this.prime()
    if(input.release)this.release()
    const p=this.p
    p.crouch=!!input.crouch
    this.hit-=dt;this.frag-=dt;this.hurt-=dt;this.warning-=dt
    this.kick=Math.max(0,this.kick-dt*6)
    this.swing=Math.max(0,this.swing-dt*(p.role===4?4.4:2.85))
    this.interact-=dt;this.swap-=dt
    if(this.recover>0){const d=this.recover*(1-Math.exp(-11*dt));this.recover-=d;p.pitch=Math.max(-1.54,p.pitch-d)}
    if(this.match.time-p.lastHit>5)p.hp=Math.min(100,p.hp+dt*9)
    if(inSpawn(p.team,p.x,p.z)&&this.reserve<this.gun.mag&&this.match.time-p.spawned>2){
      this.reserve=this.gun.mag*6;this.warning=1.2;this.reason='Ammunition replenished'
    }
    if(this.throwTime>0){
      const before=this.throwTime
      this.throwTime=Math.max(0,before-dt)
      if(before>.36&&this.throwTime<=.36){
        this.match.shells.push(launch(this.match,p));this.grenades--;p.guard=0;this.match.emit({type:'toss',actorId:p.id})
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
      if(!this.match.map.fixed[ahead]&&this.match.map.soil[ahead]>p.y+.3)p.vy=4.75
    }
    const ox=p.x,oz=p.z
    move(this.match.map,p,(sx*f+cz*r)*speed,(sx*r-cz*f)*speed,dt,input.jump&&p.vy<=0)
    const d=Math.hypot(p.x-ox,p.z-oz)
    p.moving=d>dt*.1?1:0
    p.step+=d*3.2
    if(p.grounded){
      this.bob+=d*2.35;this.stepTime-=d
      if(this.stepTime<0){this.emit('step',{running:this.running});this.stepTime=1.65}
    }
    this.eye+=(p.y+(p.crouch?1.01:1.61)-this.eye)*(1-Math.exp(-dt*22))
    this.eye=Math.max(p.y+.82,this.eye)
    if(this.swap<=0&&ready){
      if(this.tool){
        if((input.fire||input.tap||input.right||input.altTap)&&this.interact<=0)this.dig(input.right||input.altTap)
      }else if(!this.reload&&p.cool<=0&&(input.tap||input.fire&&this.gun.auto))this.fire()
    }
  }
}
