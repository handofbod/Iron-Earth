import {scenery,terrain,verge} from './scenery.js'
import {lightScene} from './lighting.js'
import {weapon,shovel,pistol,grenade,standardMesh,bipod} from './models.js'
import {soldierModels,drawSoldier} from './soldiers.js'
import {Mesh} from './mesh.js'
import {roles} from './arsenal.js'
import {feed,openSeconds,closeSeconds,roundAt,boltReturn} from './reload.js'
import {bases,clamp,W,D} from './field.js'
const ease=(v,a,b)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
const hold=(v,a,b,c,d)=>ease(v,a,b)*(1-ease(v,c,d))
export class Scene{
 constructor(r){
   this.r=r
   r.reset()
   this.person=soldierModels(r)
   this.bipod=r.mesh(bipod())
   this.foldedBipod=r.mesh(bipod(true))
   const burst=new Mesh()
   burst.oval(0,0,0,.093,.097,.112,0xffc451,6,3)
   burst.oval(0,0,-.087,.06,.059,.136,0xfff6b8,5,3)
   this.burst=r.mesh(burst)
   const shadow=new Mesh()
   shadow.oval(0,.009,0,.38,.003,.262,0x534832,7,2)
   this.blob=r.mesh(shadow)
   this.flags=[0,1].map(t=>Array.from({length:6},(_,i)=>r.mesh(standardMesh(t,i*1.047))))
   const stand=new Mesh(),post=new Mesh(),short=new Mesh()
   stand.rod([0,0,0],[0,.12,0],.59,.48,0x5d6052,10,8)
   stand.rod([0,.12,0],[0,.26,0],.27,.22,0x837c5c,10,10)
   for(const [mesh,len] of [[post,4.7],[short,2.25]]){
     mesh.rod([0,0,0],[0,len+.09,0],.047,.032,0x7f6745,8,12)
     mesh.oval(0,len+.13,0,.08,.084,.08,0xd8a344)
   }
   this.post=r.mesh(post);this.short=r.mesh(short);this.stand=r.mesh(stand)
   this.frags=[0,1].map(t=>r.mesh(grenade(t)))
   const shell=new Mesh()
   shell.rod([0,0,0],[0,.042,0],.007,.006,0xe8b950,9,10)
   this.brass=r.mesh(shell)
   this.base=r.ptr
 }
 load(m){
   const r=this.r
   this.clipAt=-Infinity
   r.ptr=this.base
   if(this.mapId!==m.match.map.id||!this.objects){
     const src=lightScene(scenery(m.match.map).finish(),m.match.map)
     this.objects=partition(src,r)
     this.mapId=m.match.map.id
     this.objectsEnd=r.ptr
   }else r.ptr=this.objectsEnd
   this.weapons=[weapon(m.side,m.p.role),pistol(m.side)].map(g=>{
     const out={size:g.size}
     for(const [key,part] of Object.entries(g))if(part instanceof Mesh)out[key]=r.mesh(part)
     return out
   })
   this.held=r.mesh(grenade(m.side,true));this.tool=r.mesh(shovel(m.side))
   this.groundBegin=r.ptr;this.version=-1;this.cache=null;this.chunks=new Map();this.savedSoil=null
   this.ground(m.match)
 }
 ground(m){
   const r=this.r
   r.ptr=this.groundBegin
   r.lightMap(m.map)
   const changed=new Set(),map=m.map
   const flag=(x,z)=>changed.add((x>>3)*32+(z>>3))
   if(this.savedSoil){
     // Digging and refilling in one frame also changes the ground texture and foliage.
     for(let i=0;i<W*D;i++)if(this.savedSoil[i]!==map.soil[i]||this.savedAltered[i]!==map.altered[i]||this.savedGaps[i]!==map.gaps[i]){
       const x=i%W,z=Math.floor(i/W)
       flag(x,z);flag(x+1,z);flag(x-1,z);flag(x,z-1);flag(x,z+1)
     }
   }
   this.savedSoil=map.soil.slice()
   this.savedGaps=map.gaps.slice()
   this.savedAltered=map.altered.slice()
   this.earth=[];this.details=[]
   for(let x=0;x<W;x+=8)for(let z=0;z<D;z+=8){
     const key=(x>>3)*32+(z>>3)
     let q=this.chunks.get(key)
     if(!q||changed.has(key)){
       q={earth:terrain(map,x,z,x+8,z+8).finish(),details:verge(map,x,z,x+8,z+8).finish()}
       this.chunks.set(key,q)
     }
     this.earth.push({x:x+4,z:z+4,radius:6,mesh:r.mesh(q.earth)})
     this.details.push({x:x+4,z:z+4,radius:6,mesh:r.mesh(q.details)})
   }
   this.version=m.map.version
 }
 render(m){
   const r=this.r,{p,match}=m
   if(match.map.version!==this.version)this.ground(match)
   r.begin(m)
   const c=r.cam
   const drawCells=(cells,far)=>{
     for(const q of cells){
       const dx=q.x-c.x,dz=q.z-c.z,d=dx*c.s-dz*c.c
       const dist2=dx*dx+dz*dz
       if(dist2>(far+q.radius)**2)continue
       if(d< -q.radius&&Math.abs(c.pitch)<.8)continue
       if(Math.abs(c.pitch)<.6&&Math.abs(dx*c.c+dz*c.s)>Math.max(0,d+q.radius)*r.w/(2*c.f)+q.radius+6)continue
       if(q.low&&dist2>(r.r.hardware?67:m.aim>.5?52:28)**2)r.draw(q.low)
       else r.draw(q.mesh)
     }
   }
   const prev=this.cache
   const same=!r.r.hardware&&prev&&prev.w===r.w&&prev.h===r.h&&prev.version===match.map.version&&prev.x===c.x&&Math.abs(prev.y-c.y)<.00032&&prev.z===c.z&&Math.abs(prev.yaw-c.yaw)<.00006&&Math.abs(prev.pitch-c.pitch)<.00006&&Math.abs(prev.f-c.f)<.1
   if(same)r.r.cache(0)
   else{
     const range=r.r.hardware?132:m.aim>.5?110:74
     drawCells(this.earth,range);drawCells(this.objects,range);drawCells(this.details,m.aim>.6?47:r.r.hardware?30:17)
     if(!r.r.hardware){
       this.cache={...c,w:r.w,h:r.h,version:match.map.version}
       r.r.cache(1)
     }
   }
   for(const f of match.flags){
     const b=bases[f.team]
     r.draw(this.stand,b.x,0,b.z)
     if(f.carrier===p)continue
     const above=f.home?4.7:2.25,y=f.carrier?f.carrier.y+1:f.y
     r.draw(f.home?this.post:this.short,f.x,y,f.z)
     r.draw(this.flags[f.team][Math.floor(match.time*11)%6],f.x,y+above,f.z,.2*Math.sin(match.time*3)+.32)
   }
   for(const q of match.shells)r.draw(this.frags[q.owner.team],q.x,q.y,q.z,q.life*4,q.rest?1.5:q.life*12)
   for(const a of match.pawns){
     if(a===p)continue
     const dead=a.hp<=0
     if(dead&&a.spawnIn-a.dead>2.15)continue
     const k=r.project(a.x,a.y+1,a.z)
     if(!k||k.x< -k.s*1.2||k.x>r.w+k.s*1.2)continue
     const model=this.person[a.team*roles.length+a.role]
     r.illuminate(a.x,a.z,a.flash>0?.6:0)
     if(!r.r.hardware||dead)r.draw(this.blob,a.x,a.y+.003,a.z,a.yaw)
     drawSoldier(r,model,a,match.time,this.burst,this.bipod,this.foldedBipod)
   }
   r.r.lighting(1,1,1)
   if(p.hp>0&&!(m.scoped&&m.aim>.79)){
     r.firstPerson()
     r.illuminate(p.x,p.z,p.flash>0?.8:0)
     const walk=p.moving*(1-m.aim),sway=Math.sin(m.bob)*.014*walk,bob=Math.cos(m.bob*2)*.009*walk
     const dip=Math.max(0,m.swap)*.68
     if(m.priming||m.throwTime>0){
       const t=m.priming?0:(.62-m.throwTime)/.26
       if(t<1)r.draw(this.held,.275+sway-.17*t,-.14+.096*t+bob,-.52+.08*Math.sin(t*4)-t*t*.2,-.14,-.31+.68*t)
       else this.firstPerson(m,sway,bob,.66*m.throwTime/.36)
     }else if(!m.tool)this.firstPerson(m,sway,bob,dip)
     else{
       const swing=Math.sin(Math.PI*m.swing)
       r.draw(this.tool,.308+sway-swing*.165,-.235+bob-dip-swing*.085,-.39,-.103-swing*.15,-.13-swing*.64)
     }
   }
   r.finish()
 }
 firstPerson(m,sway,bob,dip){
   const r=this.r,p=m.p,gun=this.weapons[+m.pistol],aim=m.aim,side=m.pistol,mode=m.action
   const u=m.reload?1-m.reload/m.reloadTime:0,t=m.cycle?1-m.cycle/m.cycleTime:0
   const top=m.bolt||mode==='clip',belt=mode==='belt',single=mode==='single'
   const elapsed=m.reload?m.reloadTime-m.reload:0
   const reload=belt?hold(u,0,.12,.9,1):single&&m.reload?
     hold(elapsed,0,openSeconds,m.reloadTime-closeSeconds,m.reloadTime):hold(u,0,.2,.81,1)
   const lift=m.bolt?hold(t,.1,.26,.72,.92):0
   const angle=(side?-.18:-.165)*(1-aim)-reload*(p.bipod?.15:top?.45:belt?.38:.65)-lift*.135
   const pitch=(side?.03:.065)*(1-aim)+m.kick*(side?.13:.054)+reload*(top||belt?-.12:.18)-lift*.083
   const x=(side?.179:.221)*(1-aim)+sway+(p.bipod?0:.068)*reload-.048*lift
   const sight=side?.095:belt?.128:.088
   const y=(side?-.191:-.209)*(1-aim)-sight*aim+bob+.002*Math.sin(m.match.time*2.3)*(1-aim)-dip-(m.running?.051:0)+m.kick*.014+reload*(top?.048:belt?.099:.16)+lift*.058
   const z=(side?-.422-aim*.047:-.284-.069*aim)+m.kick*.038-reload*(side?.126:.235)-lift*.075
   const sn=Math.sin(angle),cs=Math.cos(angle),sp=Math.sin(pitch),cp=Math.cos(pitch)
   function part(mesh,dx=0,dy=0,dz=0,roll=0,twist=0){
     const dist=dz*cp+dy*sp
     r.draw(mesh,x+dx*cs-dist*sn,y+dy*cp-dz*sp,z+dx*sn+dist*cs,angle+twist,pitch+roll)
   }
   // Attach sleeves at the wrist, aiming each forearm down and out towards
   // its elbow. The glove itself stays in the weapon's local coordinates.
   function wrist(right,hx,hy,hz,tilt,twist=0){
     const sign=right?1:-1,depth=hz*cp+hy*sp
     const a=angle+twist,b=pitch+tilt
     const offset=.075*Math.cos(b)-.035*Math.sin(b)
     const wx=x+hx*cs-depth*sn+sign*.059*Math.cos(a)-offset*Math.sin(a)
     const wy=y+hy*cp-hz*sp-.035*Math.cos(b)-.075*Math.sin(b)
     const wz=z+hx*sn+depth*cs+sign*.059*Math.sin(a)+offset*Math.cos(a)
     const ey=Math.max(.18,wy+.46),ez=Math.max(.17,-wz*.66)
     // The stock swings out to the right during magazine changes. Keep
     // the firing elbow outside it even at maximum cant.
     const ex=right?Math.max(.16,.32-wx,.07-ez*Math.tan(angle)):-Math.max(.16,(belt?.42:.31)+wx)
     r.draw(gun.sleeve,wx,wy,wz,Math.atan2(-ex,ez),Math.atan2(ey,Math.hypot(ex,ez)))
   }
   function left(reach,hx,hy,hz,fingers,tilt=0){
     // Pull the fingers off the fore-end before passing the receiver.
     const restX=side?-.062:belt?(m.side?-.041:-.046):-.047
     const restY=side?-.073:belt?-.002:-.015
     const restZ=side?-.032:belt?-.568:p.role===1?-.371:-.43
     const arc=Math.sin(Math.PI*reach)
     const twist=reach*(fingers===gun.pinch?.98:belt?.58:.36)
     const pivot=fingers===gun.pinch?.062:.036
     const dx=restX+(hx-restX)*reach-arc*(belt?.135:.086)-pivot*Math.sin(twist)
     const dy=restY+(hy-restY)*reach+arc*(belt?-.061+.208*ease(reach,.21,.44):-.052)
     const dz=restZ+(hz-restZ)*reach-pivot*(1-Math.cos(twist))
     const turn=tilt*reach-.22*arc
     part(gun.hand,dx,dy,dz,turn,twist)
     part(reach<.24&&!side?gun.cradle:reach<.24?gun.grasp:fingers,dx,dy,dz,turn,twist)
     wrist(false,dx,dy,dz,turn,twist)
   }
   part(gun.mesh)
   if(m.gun.bipod)part(p.bipod?this.bipod:this.foldedBipod)
   const open=m.bolt?hold(t,.21,.45,.57,.82):Math.sin(Math.PI*t)
   const close=m.reload?boltReturn(m):0
   let pull=open,up=lift,reach=m.bolt?hold(t,.045,.22,.79,.96):0
   if(m.bolt&&m.reload){
     // Keep the opening and closing strokes the same length for a one-round top-up.
     const end=m.reloadTime,shut=close*end
     pull=hold(elapsed,.14,openSeconds,shut-.22,shut)
     up=hold(elapsed,.04,.18,shut-.04,end-.04)
     reach=Math.max(hold(elapsed,0,.12,.4,.56),hold(elapsed,shut-.39,shut-.22,end-.09,end))
   }else if(mode==='slide'||mode==='clip'){
     if(close)pull=(m.empty?1:ease(u,.06,.2))*(1-ease(u,close-.065,close))
     else if(!m.ammo&&(!t||t>.5))pull=1
   }else if(close){
     pull=hold(u,close-.16,close-.065,close-.04,close)
     reach=hold(u,close-.23,close-.16,close,1)
   }
   part(gun.bolt,0,0,pull*(m.bolt?.118:side?.051:.082))
   if(m.bolt)part(gun.handle,0,up*.037,pull*.118)
   const chargeLeft=mode==='mag'&&(p.role===2||m.side&&[1,4].includes(p.role))
   if(chargeLeft)reach=0
   const grip=!!gun.wrap
   const home=side?.039:grip?.036:.053
   const rx=home+reach*((m.bolt?.108:belt?.116:.086)-home)+.046*Math.sin(Math.PI*reach)
   const ry=-.082+reach*(m.bolt?.081+up*.037:.104)-(grip?.011:0)*(1-reach)
   const rz=-.017+reach*(m.bolt?pull*.118-.012:pull*.082-.105)-(grip?.029:0)*(1-reach)
   part(gun.trigger,rx,ry,rz)
   if(grip&&reach<.16)part(gun.wrap,rx,ry,rz)
   wrist(true,rx,ry,rz,0)
   if(t>.05&&(!m.bolt||t>.31)){
     const e=m.bolt?(t-.31)/.69:t
     part(this.brass,.04+.34*e,.06+.29*e-.25*e*e,-.118+.08*e,e*9)
   }
   const flight=m.match.time-this.clipAt-.063
   if(mode==='clip'&&flight>=0&&flight<.35){
     // Keep the clip's centre on the arc as it rotates out of the breech.
     const spin=flight*17
     const height=3.45*flight-4.9*flight*flight
     part(gun.strip,-flight*.89,height+.055-.054*Math.cos(spin)-.105*Math.sin(spin),
       -.105+.105*Math.cos(spin)-.054*Math.sin(spin),spin)
   }
   if(belt)beltReload(part,left,gun,m,u)
   else if(single)roundReload(part,left,gun,m,elapsed)
   else if(top)clipReload(part,left,gun,m,u)
   else magReload(part,left,gun,m,u,chargeLeft&&close,pull)
   if(p.flash>0&&aim<.66)part(this.burst,0,side?.042:.014,-gun.size-.034)
 }
}
function magReload(part,left,gun,m,u,charge,pull){
 const seat=feed[m.action].seat
 const out=hold(u,.18,.32,.54,seat),away=hold(u,.29,.415,.44,.575)
 const reach=hold(u,.02,.18,seat,.94)
 const dz=away*.058+(m.pistol?.042:0)*out
 const dx=-away*.18,dy=-(m.pistol?.16:.192)*out-away*.22
 part(gun.mag,dx,dy,dz)
 if(out&&(!m.empty||u>.415))part(gun.cartridge,dx,dy,dz)
 const grip=m.pistol?-.032:-.034
 const slide=charge?hold(u,seat,charge-.09,charge,.98):0
 const handY=dy-(m.pistol?.177:m.p.role===1?.142:.119)
 left(Math.max(reach,slide),dx+grip-.058*slide,handY+(.024-handY)*slide,
   dz+(m.pistol?.039:-.176)+pull*.082*slide,gun.grasp,-.18)
}

function clipReload(part,left,gun,m,u){
 const stripper=m.action==='stripper',seat=feed[m.action].seat
 const reach=hold(u,.055,.205,.82,.978)
 // Lift clear of the stock first, then move across to the open action.
 const align=ease(u,.29,.425),rise=ease(u,.19,.35)
 const press=ease(u,.45,seat),back=ease(u,seat+.03,.82)
 const x=-.189*(1-align)-.212*ease(back,.18,.69)
 const y=.043-.392*(1-rise)+.083*hold(u,.22,.32,.37,.45)+.082*Math.sin(Math.PI*back)-.41*ease(back,.56,1)
 const depth=(stripper?.115:.093)*press
 if(u>.19&&u<seat){
   const count=stripper?5:m.ammo+m.loading
   if(!stripper)part(gun.strip,x,y-depth)
   for(let i=0;i<count;i++){
     const dx=stripper?0:i%2?.011:-.011
     const dy=(stripper?i:Math.floor(i/2))*.022
     part(gun.cartridge,x+dx,y+dy-depth)
   }
 }
 if(stripper&&u>.19&&u<.82)part(gun.strip,x,y)
 const grasp=stripper?.036:.047
 left(reach,Math.min(x-grasp,-.077*press),y+.092-.036*press,-.078,gun.pinch,.19)
}

function roundReload(part,left,gun,m,elapsed){
 if(!m.reload){left(0,0,0,0,gun.pinch);return}
 const reach=hold(elapsed,.05,openSeconds,m.reloadTime-.32,m.reloadTime-.03)
 const start=roundAt(m.gun,m.loaded),end=roundAt(m.gun,m.loaded+1)
 const t=clamp((elapsed-start)/(end-start),0,1)
 // Curl the hand out, collect one cartridge between thumb and index
 // finger, and bring it to the breech. Scoped rifles feed from the side.
 const away=m.loaded?ease(t,0,.30):1
 const insert=m.loaded===m.loading?0:ease(t,.33,.94)
 const lift=hold(t,.25,.54,.79,.99)
 const dx=-.186*(away-insert)
 const height=.034+(m.scoped?.035:.088)*lift-.047*(away-insert)
 if(m.loaded<m.loading&&t>.27)part(gun.cartridge,dx,height-.022,0)
 const clearance=m.scoped?.078:.078*(1-ease(lift,.59,.95))
 left(reach,Math.min(dx-.016,-clearance),height-.019,-.071,gun.pinch,.12+.1*lift)
}

function beltReload(part,left,gun,m,u){
 const {open,attach,feed:fed,seat}=feed.belt
 const angle=1.32*hold(u,.09,open,fed+.04,seat)
 part(gun.lid,0,.071,-.305,-angle)
 const out=hold(u,.285,.385,.415,attach)
 const dx=-.247*out,dy=-.305*out
 part(gun.mag,dx,dy,0)
 // An empty box has no belt sticking out. On a partial reload withdraw
 // the remaining links before lifting the old ammunition away.
 const loose=hold(u,open,.285,attach+.04,fed)
 const lift=.058*Math.sin(Math.PI*loose)
 const linksShown=m.side?8:10,rounds=m.reload&&u>.415&&!m.loaded?m.ammo+m.loading:m.ammo
 for(let i=0;i<Math.min(linksShown,rounds);i++){
   // The last link stays anchored at the box as the first crosses the tray.
   const weight=1-i/(linksShown-1)
   const x=.009-i*.021-.095*loose*weight
   const y=.06-Math.max(0,i-4)*(m.side?.005:.009)+lift*weight
   part(gun.belt,dx+x,dy+y,0)
 }
 // Pass above the box when going to and from the cover. The carrying
 // hand stays against the outside face of the drum or ammunition box.
 const coverY=.106+.196*Math.sin(angle)
 const coverZ=-.25+.223*Math.cos(angle)
 const rim=m.side?.058:.071
 const boxX=dx-(m.side?.164:.229),boxY=dy-(m.side?.051:.077)
 const grab=ease(u,open,.285),release=ease(u,attach,attach+.052)
 const feedGrip=ease(u,fed,fed+.045)
 const pass=hold(u,.018,.048,.051,.088)+hold(u,.812,.847,.852,.9)
 const reach=hold(u,0,.06,.84,.94)
 const box=grab*(1-release),links=release*(1-feedGrip),cover=1-box-links
 const around=Math.sin(Math.PI*grab)+Math.sin(Math.PI*release)
 const handX=-rim*cover+boxX*box-(.071+.048*loose)*links-.115*around
 const handY=coverY*cover+boxY*box+(.13+lift)*links+.085*around+.073*pass
 left(reach,handX,handY,coverZ*cover-.152*box-.092*links,gun.grasp,.23*cover)
}

// Cluster triangles to avoid processing the entire valley when looking down a street.
function partition(src,r){
 const chunks=new Map()
 for(let i=0;i<src.length;i+=21){
   const x=(src[i]+src[i+7]+src[i+14])/3,z=(src[i+2]+src[i+9]+src[i+16])/3
   const px=Math.floor(x/10)*10+5,pz=Math.floor(z/10)*10+5,key=px*1000+pz
   let group=chunks.get(key)
   if(!group){group={x:px,z:pz,radius:8,data:[],detail:[]};chunks.set(key,group)}
   // Keep tiny trim in the tail of the same vertex buffer. At a distance
   // the projected detail is often under one pixel, so skip that tail.
   const dx=src[i+7]-src[i],dy=src[i+8]-src[i+1],dz=src[i+9]-src[i+2]
   const ex=src[i+14]-src[i],ey=src[i+15]-src[i+1],ez=src[i+16]-src[i+2]
   const area2=(dy*ez-dz*ey)**2+(dz*ex-dx*ez)**2+(dx*ey-dy*ex)**2
   const dest=area2<.059?group.detail:group.data
   for(let j=i;j<i+21;j++)dest.push(src[j])
   for(let j=0;j<3;j++)group.radius=Math.max(group.radius,Math.hypot(src[i+j*7]-px,src[i+j*7+2]-pz))
 }
 return [...chunks.values()].map(g=>{
   const mesh=r.mesh(new Float32Array(g.data.concat(g.detail)))
   return {x:g.x,z:g.z,radius:g.radius,mesh,low:{offset:mesh.offset,count:g.data.length/7}}
 })
}
