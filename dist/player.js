import {W,D,MIN,MAX,cell,inSpawn,protectedCell,clamp,trace,move} from './field.js'
import {weapons,pistols,mechanism,PISTOL} from './arsenal.js'
import {feed,roundAt,reloadAction,reloadDuration,boltReturn} from './reload.js'
import {launch} from './ordnance.js'
import {bit,column,ground,setColumn} from './soil.js'

const dir=(yaw,pitch)=>[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)]
export const bipodLimit=Math.PI/8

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
    a.bipod=null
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
      this.p.bipod=null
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
  get action(){
    const action=mechanism(this.side,this.p.role,this.pistol)
    return this.reload?reloadAction(action,this.gun,this.loading):action
  }
  get scoped(){return !this.pistol&&!this.tool&&this.p.role===3}
  get bolt(){return this.action==='single'||this.action==='stripper'}
  support(){
    const p=this.p,map=this.match.map
    if(!this.gun.bipod||this.tool||p.hp<=0||!p.grounded||p.crouch||p.moving||
       this.swap>0||this.reload||this.throwTime>0||this.priming)return null
    const q=trace(map,p.x,p.y+.65,p.z,Math.sin(p.yaw),0,-Math.cos(p.yaw),1.3)
    if(!q)return null
    const height=ground(map,q.i,p.y+.65)
    if(height-p.y<.75||height-p.y>1.35)return null
    return {i:q.i,height,yaw:p.yaw}
  }
  toggleBipod(){
    const p=this.p
    if(p.hp<=0||!this.gun.bipod||this.tool)return
    if(p.bipod)p.bipod=null
    else{
      p.bipod=this.support()
      if(!p.bipod){
        this.reason='Stand still facing low cover';this.warning=1.25
        return
      }
    }
    this.warning=0;this.emit('bipod')
  }
  reloadGun(){
    if(this.tool||this.reload>0||this.ammo===this.gun.mag||this.reserve===0||this.p.hp<=0||this.priming||this.throwTime>0)return
    if(this.cycle>0){this.requestReload=true;return}
    this.loading=Math.min(this.gun.mag-this.ammo,this.reserve)
    this.reloadTime=reloadDuration(this.gun,this.action,this.loading)
    this.reload=this.reloadTime;this.loaded=0;this.empty=this.ammo===0
    this.emit('reload')
  }
  advanceReload(dt){
    const before=this.reload,action=this.action,close=boltReturn(this)
    this.reload=before-dt<1e-9?0:before-dt
    const elapsed=this.reloadTime-this.reload
    const crossed=f=>before>this.reloadTime*(1-f)&&this.reload<=this.reloadTime*(1-f)
    if(action==='single'){
      while(this.loaded<this.loading&&elapsed+1e-9>=roundAt(this.gun,this.loaded+1)){
        this.loaded++;this.ammo++;this.reserve--;this.emit('round')
      }
    }else{
      if(action==='belt'){
        if(crossed(feed.belt.open))this.emit('cover')
        if(crossed(feed.belt.attach))this.emit('attach')
        if(crossed(feed.belt.feed))this.emit('feed')
      }
      if(crossed(feed[action].seat)){
        this.ammo+=this.loading;this.reserve-=this.loading;this.loaded=this.loading
        // Stowing a seated belt or magazine cannot bypass the last part
        // of its reload. The other weapon is still available immediately.
        this.activeSlot.readyAt=this.match.time+this.reload
        this.emit('seat')
      }
    }
    if(crossed(close))this.emit('returnBolt')
  }
  equip(slot){
    if(slot!==0&&slot!==1&&slot!==2)return
    if(this.p.hp<=0||this.throwTime>0||this.priming)return
    if(slot===2?this.tool:(!this.tool&&this.pistol===(slot===1)))return
    this.p.bipod=null
    this.tool=slot===2
    if(!this.tool)this.p.pistol=slot===1
    this.aim=0;this.reload=0;this.cycle=0;this.requestReload=false;this.kick=0;this.swing=0
    this.swap=.27;this.emit('switch')
  }
  switchTool(on){this.equip(on?2:+this.pistol)}
  prime(){
    if(this.p.hp<=0||this.throwTime>0||this.priming||this.cycle>0)return
    if(!this.grenades){this.warning=1.3;this.reason='No grenades left';return}
    this.p.bipod=null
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
    const mount=this.p.bipod
    if(mount)this.p.yaw=clamp(this.p.yaw,mount.yaw-bipodLimit,mount.yaw+bipodLimit)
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
    if(this.reload||this.activeSlot.readyAt>this.match.time+1e-9)return
    if(this.ammo<1){this.reloadGun();return}
    const s=this.sight(g.spread*(1-this.aim*.98)*(p.moving?1.5:.86)*(p.bipod?.28:p.crouch?.65:1))
    this.ammo--;p.cool=g.delay;p.flash=.07
    this.kick=p.bipod?.28:1;p.guard=0
    this.cycleTime=this.bolt?g.delay:Math.min(.132,g.delay)
    this.cycle=this.cycleTime
    const recoil=g.kick*(1-this.aim*.52)*(p.bipod?.24:p.crouch?.7:1)
    p.pitch=clamp(p.pitch+recoil,-1.54,1.51)
    this.recover=recoil*.47
    const {x,y,z,len,wall,victim}=s
    this.match.emit({type:'shot',actorId:p.id,weapon:this.pistol?PISTOL:p.role,impact:{x,y,z,len,wall:!!wall,victimId:victim?.id}})
    if(s.victim)this.match.damage(s.victim,p,g.damage*(s.head?2:1),s.head)
    if(!this.ammo&&this.action==='clip')this.match.emit({type:'ping',actorId:p.id})
  }
  toolTarget(){
    const p=this.p,[dx,dy,dz]=dir(p.yaw,p.pitch)
    const q=trace(this.match.map,p.x,this.eye,p.z,dx,dy,dz,5.3)
    if(!q)return null
    const {x,z,i,nx,ny,nz,layer}=q,map=this.match.map
    const bx=x+nx,bz=z+nz,by=layer+ny,build=cell(bx,bz)
    const editable=(x,z)=>x>=2&&x<W-2&&z>=2&&z<D-2&&!protectedCell(x+.5,z+.5)&&!map.fixed[cell(x,z)]
    const canDig=editable(x,z)&&layer>=MIN&&layer<MAX&&!!(column(map,i)&bit(layer))
    const occupied=this.match.pawns.some(a=>a.hp>0&&a.y<by+1&&a.y+(a.crouch?1.24:1.85)>by&&Math.abs(a.x-bx-.5)<.76&&Math.abs(a.z-bz-.5)<.76)
    const canBuild=editable(bx,bz)&&by>=MIN&&by<MAX&&!(column(map,build)&bit(by))&&this.soil>0&&!occupied&&
      !this.match.flags.some(f=>!f.carrier&&Math.hypot(f.x-bx-.5,f.z-bz-.5)<1.4)
    return {...q,build,bx,bz,by,canDig,canBuild}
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
    const layer=build?t.by:t.layer
    const blocks=column(m,i)^bit(layer)
    setColumn(m,i,blocks);m.version++
    this.match.emit({type:'earth',actorId:p.id,cell:i,build,layer,blocks,height:m.soil[i],version:m.version})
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
    if(input.bipod)this.toggleBipod()
    const mount=p.bipod
    if(mount&&(input.forward||input.rightward||input.jump||p.crouch||!p.grounded||
        ground(this.match.map,mount.i,p.y+.65)!==mount.height))p.bipod=null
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
    if(this.reload>0)this.advanceReload(dt)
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
      if(!this.match.map.fixed[ahead]&&ground(this.match.map,ahead,p.y)>p.y+.3)p.vy=4.75
    }
    const ox=p.x,oz=p.z
    move(this.match.map,p,(sx*f+cz*r)*speed,(sx*r-cz*f)*speed,dt,input.jump&&p.vy<=0)
    if(!p.grounded)p.bipod=null
    const d=Math.hypot(p.x-ox,p.z-oz)
    p.speed=dt>0?d/dt:0
    p.moving=p.speed>.1?1:0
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
