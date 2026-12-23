import {scenery,terrain,verge} from './scenery.js'
import {lightScene} from './lighting.js'
import {soldier,weapon,shovel,pistol,grenade,standardMesh} from './models.js'
import {Mesh} from './mesh.js'
import {cell,bases,clamp,W,D} from './field.js'
export class Scene{
 constructor(r){
   this.r=r
   r.reset()
   this.person=[]
   for(let s=0;s<2;s++)for(let k=0;k<5;k++){
     const {body,leg,gun,sidearm}=soldier(s,k)
     this.person.push({body:r.mesh(body),leg:r.mesh(leg),gun:r.mesh(gun),sidearm:r.mesh(sidearm)})
   }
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
   r.ptr=this.base
   if(this.mapId!==m.match.map.id||!this.objects){
     const src=lightScene(scenery(m.match.map).finish(),m.match.map)
     this.objects=partition(src,r)
     this.mapId=m.match.map.id
     this.objectsEnd=r.ptr
   }else r.ptr=this.objectsEnd
   this.weapons=[weapon(m.side,m.p.role),pistol(m.side)].map(g=>{
     const out={size:g.size}
     for(const key of ['mesh','hand','bolt','trigger','handle','mag','clip'])if(g[key])out[key]=r.mesh(g[key])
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
     for(let i=0;i<W*D;i++)if(this.savedSoil[i]!==map.soil[i]||this.savedAltered[i]!==map.altered[i]){
       const x=i%W,z=Math.floor(i/W)
       flag(x,z);flag(x+1,z);flag(x-1,z);flag(x,z-1);flag(x,z+1)
     }
   }
   this.savedSoil=map.soil.slice()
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
     const above=f.home?4.7:2.25,y=f.carrier?f.carrier.y+1:match.map.surface[cell(f.x,f.z)]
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
     const model=this.person[a.team*5+a.role]
     const stride=dead?0:Math.min(1,a.moving*(a.human?1:.35))
     const phase=Math.sin(a.step),yaw=a.yaw
     const fall=dead?Math.min(1,(a.spawnIn-a.dead)*3.6):0
     const roll=fall*1.53,cy=a.y-(a.crouch&&!dead?.6:0)+.018*Math.abs(phase)*stride+fall*.18
     r.illuminate(a.x,a.z,a.flash>0?.6:0)
     r.draw(this.blob,a.x,a.y+.003,a.z,yaw)
     r.draw(model.body,a.x,cy,a.z,yaw,roll)
     r.draw(a.pistol?model.sidearm:model.gun,a.x,cy,a.z,yaw,roll)
     const sn=Math.sin(yaw),cs=Math.cos(yaw)
     for(const s of [-1,1]){
       const x=a.x+s*cs*.118-Math.sin(roll)*.9*sn,z=a.z+s*sn*.118+Math.sin(roll)*.9*cs
       r.draw(model.leg,x,cy+.91*Math.cos(roll),z,yaw,roll+phase*.61*stride*s)
     }
     if(!dead&&a.flash>0)r.draw(this.burst,a.x+sn*(a.pistol?.65:.99),cy+1.405,a.z-cs*(a.pistol?.65:.99),yaw)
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
   const ease=(v,a,b)=>{let k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
   const hold=(v,a,b,c,d)=>ease(v,a,b)*(1-ease(v,c,d))
   const reload=hold(u,0,.21,.79,1),lift=m.bolt?hold(t,.1,.26,.72,.92):0
   const top=m.bolt||mode==='clip',belt=mode==='belt'
   const angle=(side?-.18:-.165)*(1-aim)-reload*(top?.36:.65)-lift*.135
   const pitch=(side?.03:.065)*(1-aim)+m.kick*(side?.13:.054)+reload*(top?-.12:.18)-lift*.083
   const x=(side?.179:.221)*(1-aim)+sway+.068*reload-.048*lift
   const y=(side?-.191+aim*.096:-.209+aim*.121)+bob+.002*Math.sin(m.match.time*2.3)*(1-aim)-dip-(m.running?.051:0)+m.kick*.014+reload*(top?.017:.145)+lift*.058
   const z=(side?-.422-aim*.047:-.284-.069*aim)+m.kick*.038-reload*(side?.108:.235)-lift*.075
   const sn=Math.sin(angle),cs=Math.cos(angle),sp=Math.sin(pitch),cp=Math.cos(pitch)
   function part(mesh,dx=0,dy=0,dz=0,roll=0){
     const dist=dz*cp+dy*sp
     r.draw(mesh,x+dx*cs-dist*sn,y+dy*cp-dz*sp,z+dx*sn+dist*cs,angle,pitch+roll)
   }
   part(gun.mesh)
   const open=m.bolt?hold(t,.21,.45,.57,.82):Math.sin(Math.PI*t)
   const locked=(mode==='slide'||mode==='clip')&&(!m.ammo||m.reload&&m.empty&&u<.84)
   const pull=Math.max(open,locked?1:top?hold(u,.07,.21,.8,.91):0)
   const up=Math.max(lift,m.bolt?hold(u,.02,.13,.88,.96):0)
   part(gun.bolt,0,0,pull*(m.bolt?.118:side?.051:.082))
   if(m.bolt){
     // The right hand leaves the stock to lift the handle, draw it back
     // and push it home. The left hand stays on the fore-end between shots.
     const reach=Math.max(hold(t,.045,.22,.79,.96),hold(u,.015,.11,.19,.31),hold(u,.72,.81,.9,.988))
     part(gun.handle,0,up*.037,pull*.118)
     part(gun.trigger,reach*.105,reach*(.068+up*.04),reach*(pull*.118-.022))
   }else part(gun.trigger)
   if(t>.05&&(!m.bolt||t>.31)){
     const e=m.bolt?(t-.31)/.69:t
     part(this.brass,.04+.34*e,.06+.29*e-.25*e*e,-.118+.08*e,e*9)
   }
   if(top){
     const grasp=hold(u,.12,.29,.72,.96)
     const single=mode==='single'
     let enter=hold(u,.21,.38,.68,.79),seat=hold(u,.33,.42,.54,.7)
     if(single){
       const remaining=.62+.48*m.loaded-(m.reloadTime-m.reload)
       enter=m.loaded<m.loading&&remaining<.46?1:0
       seat=clamp(remaining/.36,0,1)
     }
     if(enter>0)part(gun.clip,-(1-enter)*.22-seat*(single?.125:.035),seat*.137-(1-enter)*.16,0)
     part(gun.hand,-.076*grasp,grasp*(.164+.115*seat),grasp*.26)
   }else{
     const out=hold(u,.18,.32,.55,.697),away=hold(u,.27,.395,.465,.605),reach=hold(u,.02,.19,.69,.935)
     const dx=-(belt?.18*out:0)-away*.21,dy=-(belt?.079:side?.16:.206)*out-away*.24
     part(gun.mag,dx,dy,away*.064)
     part(gun.hand,dx-reach*(belt?.142:.027),dy-reach*(side?.104:.064),reach*(side?.061:belt?.239:m.p.role===1?.076:.2)+away*.064)
   }
   if(p.flash>0&&aim<.66)part(this.burst,0,side?.042:.014,-gun.size-.034)
 }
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
