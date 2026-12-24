import {bipodLimit} from './player.js'
import {mission,noticeText,flagStatus,GOAL,LIMIT} from './flags.js'
import {launch,advance} from './ordnance.js'
import {roles,sides,shortName,FRAG} from './arsenal.js'
import {feed} from './reload.js'
import {W,D,clamp,cell,visible,bases,trace} from './field.js'
const gold='#ffcd74',white='#f7f5e9',sky='#91d7ff',red='#ff9679',shade='#0b1015b8'
function reloadLabel(m,u){
 if(m.action==='belt'){
   const belt=feed.belt
   if(u<belt.open)return 'OPENING COVER'
   if(u<belt.attach)return m.side?'CHANGING DRUM':'CHANGING BOX'
   if(u<belt.feed)return 'FEEDING BELT'
   if(u<belt.seat)return 'CLOSING COVER'
   return 'CHARGING'
 }
 if(m.action==='single')return m.loaded<m.loading?'LOADING  '+m.loaded+' / '+m.loading:'CLOSING BOLT'
 return m.action==='clip'||m.action==='stripper'?'LOADING CLIP':'CHANGING MAG'
}
export function board(m,live=false){
 const team=t=>`<section class="team" style="--team:${t===m.side?sky:red}"><h4>${sides[t]}<span>${m.match.scores[t]}</span></h4><div>Soldier<span>CAP</span><span>K</span><span>D</span></div>`+
  m.match.pawns.filter(a=>a.team===t).sort((a,b)=>b.captures-a.captures||b.kills-a.kills).map(a=>`<div class="${a===m.p?'me':a.human?'human':''}">${a===m.p?'You':a.human?'★ '+a.name:a.name}<span>${a.captures}</span><span>${a.kills}</span><span>${a.deaths}</span></div>`).join('')+'</section>'
 return (live?'<div class="kicker">Capture the flag &nbsp; / &nbsp; First to '+GOAL+' captures</div>':'')+'<div class="columns'+(live?' live':'')+'">'+team(0)+(live?'<canvas id="plan" width="384" height="608" aria-label="Battlefield map showing both flags, teammates and your position"></canvas>':'')+team(1)+'</div>'
}
export class HUD{
 constructor(r){
   this.r=r;this.canvas=document.getElementById('hud');this.ctx=this.canvas.getContext('2d')
   this.map=document.createElement('canvas');this.map.width=W*3;this.map.height=D*3
   this.resize()
 }
 reset(){this.streaks=[];this.chips=[];this.lastMap=-1}
 resize(){
   const ratio=Math.min(this.r.r.hardware?1.6:1,devicePixelRatio)
   this.canvas.width=innerWidth*ratio;this.canvas.height=innerHeight*ratio
   this.ui=clamp(Math.min(innerWidth/1090,innerHeight/715),.68,1.5)
   this.w=innerWidth/this.ui;this.h=innerHeight/this.ui
   this.ctx.setTransform(ratio*this.ui,0,0,ratio*this.ui,0,0)
   // Measure the safe area and the space between the controls only on resize.
   const touch=document.getElementById('touch')
   this.safeTop=this.safeBottom=this.padGap=0
   if(!touch.hidden){
     const area=touch.getBoundingClientRect()
     this.safeTop=area.top/this.ui
     this.safeBottom=(innerHeight-area.bottom)/this.ui
     const [left,right]=Array.from(touch.querySelectorAll('.pad'),p=>p.getBoundingClientRect()).sort((a,b)=>a.left-b.left)
     this.padGap=Math.min(innerWidth/2-left.right,right.left-innerWidth/2)/this.ui
   }
 }
 shot(m,a,b){
   const shot={x:a.x+Math.sin(a.yaw),y:a.y+1.42,z:a.z-Math.cos(a.yaw),b,t:m.match.time,player:a===m.p}
   if(a===m.p||Math.random()<.72)this.streaks.push(shot)
   const hit=b.victimId!==undefined
   if(a===m.p&&(b.wall||hit)&&b.len<60)this.chip(m,b.x,b.y,b.z,6,hit?'#f9d397':'#bc9a69')
 }
 debris(m,i,layer){this.chip(m,i%W+.5,layer+.5,Math.floor(i/W)+.5,14,'#91613a')}
 chip(m,x,y,z,n,c){
  for(let j=0;j<n;j++)this.chips.push({x,y,z,vx:Math.random()*3-1.5,vy:Math.random()*2.8,vz:Math.random()*3-1.5,t:m.match.time,c})
 }
 text(s,x,y,size=16,col=white,align='center',font='Barlow'){
   const g=this.ctx;g.font=size+'px '+font;g.textAlign=align;g.textBaseline='middle';g.fillStyle=col
   g.shadowColor='#070707dd';g.shadowBlur=this.r.r.hardware?3:0;g.shadowOffsetY=1;g.fillText(s,x,y);g.shadowBlur=0;g.shadowOffsetY=0
 }
 rect(x,y,w,h,c){this.ctx.fillStyle=c;this.ctx.fillRect(x,y,w,h)}
 line(a,b,x,y,col,w=1){
   const c=this.ctx;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 circle(x,y,rad,col,stroke){
   const c=this.ctx;c.beginPath();c.arc(x,y,rad,0,Math.PI*2)
   if(stroke){c.lineWidth=stroke;c.strokeStyle=col;c.stroke()}else {c.fillStyle=col;c.fill()}
 }
 project(x,y,z){
   const k=this.r.project(x,y,z)
   if(k){k.x*=this.w/this.r.w;k.y*=this.h/this.r.h;k.s*=this.h/this.r.h}
   return k
 }
 updateMap(m){
   const {match}=m
   const k=3
   if(this.lastMap!==match.map.version){
     const c=this.map.getContext('2d')
     c.fillStyle='#55604a';c.fillRect(0,0,W*k,D*k)
     for(let i=0;i<W*D;i++){
       const x=i%W,z=(i/W)|0,h=match.map.surface[i]
       c.fillStyle=match.map.fixed[i]?h>2?'#272e2c':'#454538':h<0?'#392e25':h>0?'#806e4a':match.map.road[i]?'#928366':'#5f694f'
       c.fillRect(x*k,z*k,k,k)
     }
     for(let i=0;i<2;i++){
       c.fillStyle=i===m.side?'#57acff70':'#d36a5070'
       c.fillRect(31*k,(i?5:D-15)*k,34*k,10*k)
     }
     this.lastMap=match.map.version
   }
 }
 tactical(m){
   const {match}=m
   const plan=document.getElementById('plan')
   if(!plan)return
   this.updateMap(m)
   const c=plan.getContext('2d'),p=m.p,k=4
   c.save()
   c.drawImage(this.map,0,0,W*k,D*k)
   c.fillStyle='#0b171937';c.fillRect(0,0,W*k,D*k)
   c.fillStyle='#fff4'
   for(let i=0;i<D;i+=16)c.fillRect(0,i*k,W*k,1)
   for(let i=0;i<W;i+=16)c.fillRect(i*k,0,1,D*k)
   const dot=(x,z,r,col)=>{
     c.beginPath();c.arc(x*k,z*k,r,0,Math.PI*2)
     c.fillStyle=col;c.fill();c.strokeStyle='#12202a';c.lineWidth=2;c.stroke()
   }
   for(const a of match.pawns)if(a!==p&&a.team===m.side&&a.hp>0)dot(a.x,a.z,6,sky)
   c.textAlign='center';c.font='17px DM'
   for(const f of match.flags){
     const col=f.team===m.side?sky:red,b=bases[f.team]
     c.strokeStyle=col;c.lineWidth=3
     c.strokeRect((b.x-3)*k,(b.z-3)*k,24,24)
     const x=f.x*k,y=f.z*k
     c.fillStyle='#10181f';c.fillRect(x-4,y-30,27,20)
     c.fillStyle=col;c.fillRect(x-1,y-27,21,14);c.fillRect(x-2,y-27,4,29)
     c.fillStyle='#10181f';c.fillRect(b.x*k-55,b.z*k+18,110,23)
     c.fillStyle=col;c.fillText(sides[f.team].toUpperCase(),b.x*k,b.z*k+36)
   }
   c.fillStyle=white;c.fillText('N ↑',28,30)
   if(p.hp>0){
     c.translate(p.x*k,p.z*k);c.rotate(p.yaw)
     c.fillStyle=gold;c.strokeStyle='#141717';c.lineWidth=3
     c.beginPath();c.moveTo(0,-17);c.lineTo(10,11);c.lineTo(0,6);c.lineTo(-10,11);c.closePath();c.fill();c.stroke()
   }
   c.restore()
 }
 radar(m){
   const {match}=m
   const ctx=this.ctx,p=m.p,x=94,y=94,R=67,k=3
   this.updateMap(m)
   ctx.save();this.circle(x,y,R+3,'#0d1111bf');this.circle(x,y,R,'#171f1b');ctx.clip()
   ctx.translate(x,y);ctx.rotate(-p.yaw)
   ctx.globalAlpha=.71
   ctx.drawImage(this.map,-p.x*k,-p.z*k)
   ctx.globalAlpha=1
   for(let i=-70;i<=70;i+=21){
     this.line(-70,i,70,i,'#ede2b319');this.line(i,-70,i,70,'#ede2b319')
   }
   for(const b of match.pawns){
     if(b===p||b.hp<=0)continue
     const friend=b.team===p.team,dx=(b.x-p.x)*k,dz=(b.z-p.z)*k
     if(!friend&&(b.cool<.24&&b.flash<=0||Math.hypot(dx,dz)>R))continue
     this.circle(dx,dz,3.8,'#0b1115');this.circle(dx,dz,2.85,friend?sky:'#ff7c56')
   }
   for(const f of match.flags){
     const dx=(f.x-p.x)*k,dz=(f.z-p.z)*k,sc=Math.min(1,(R-6)/(Math.hypot(dx,dz)||1))
     const col=f.team===m.side?sky:red
     this.circle(dx*sc,dz*sc,5.2,'#171d24')
     this.circle(dx*sc,dz*sc,4.2,col,f.home?1.9:0)
   }
   ctx.restore()
   this.circle(x,y,R,'#ede6ce80',1.2)
   ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,R,-2.25,-.89);ctx.closePath();ctx.fillStyle='#ffedb827';ctx.fill()
   ctx.fillStyle=white;ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x-6,y+6);ctx.lineTo(x,y+3);ctx.lineTo(x+6,y+6);ctx.closePath();ctx.fill()
   this.text('N',x-Math.sin(p.yaw)*R,y-Math.cos(p.yaw)*R,15,gold)
 }
 effects(m){
   const {match}=m
   const g=this.ctx,p=m.p
   this.streaks=this.streaks.filter(s=>match.time-s.t<.087)
   for(const q of this.streaks){
     const end=this.project(q.b.x,q.b.y,q.b.z),start=q.player?{x:this.w*.592,y:this.h*.593}:this.project(q.x,q.y,q.z)
     if(!end||!start||q.player&&m.aim>.32)continue
     const a=.15+(match.time-q.t)*6.7,b=a+.22
     this.line(start.x+(end.x-start.x)*a,start.y+(end.y-start.y)*a,start.x+(end.x-start.x)*b,start.y+(end.y-start.y)*b,'#ffdc8c99',1.3)
     if(!q.player&&start.d<50){
       const radius=clamp(start.s*.6,5,60)
       const glow=g.createRadialGradient(start.x,start.y,0,start.x,start.y,radius)
       glow.addColorStop(0,'#fffbc3');glow.addColorStop(.22,'#ffb550b9');glow.addColorStop(1,'#ff802500')
       this.circle(start.x,start.y,radius,glow)
     }
   }
   for(const b of match.blasts){
     const age=match.time-b.time,k=this.project(b.x,b.y+.78,b.z)
     if(!k||k.d>100||trace(match.map,p.x,m.eye,p.z,b.x-p.x,b.y+.65-m.eye,b.z-p.z,.97))continue
     const size=clamp(k.s*4.1,12,this.h*1.6)
     g.save()
     if(age<.31){
       g.globalAlpha=1-age/.31
       const glow=g.createRadialGradient(k.x,k.y,0,k.x,k.y,size)
       glow.addColorStop(0,'#fff8be');glow.addColorStop(.18,'#ffac37de');glow.addColorStop(.6,'#ef74184e');glow.addColorStop(1,'#d6460000')
       this.circle(k.x,k.y,size,glow)
     }
     for(let i=0;i<14;i++){
       const dx=Math.cos(i*23)*(.3+i/19),dy=Math.sin(i*8)*.68-.66
       const x=k.x+size*age*dx,y=k.y+size*age*dy
       const radius=(.06+age*.36)*size
       const cloud=g.createRadialGradient(x,y,0,x,y,radius)
       g.globalAlpha=Math.max(0,1-age/.87)
       cloud.addColorStop(0,age<.125?'#ffd576':'#423831')
       cloud.addColorStop(.48,age<.19?'#ff811dbb':'#54483cbd')
       cloud.addColorStop(1,'#4c423300')
       this.circle(x,y,radius,cloud)
       if(age<.6)this.line(x,y,k.x+size*age*dx*1.17,k.y+size*age*dy*1.2+age*age*size*.32,age<.26?gold:'#46392a',2)
     }
     g.restore()
   }
   this.chips=this.chips.filter(c=>match.time-c.t<.39)
   for(const c of this.chips){
     const t=match.time-c.t,k=this.project(c.x+c.vx*t,c.y+c.vy*t-5*t*t,c.z+c.vz*t)
     if(k){const size=clamp(k.s*.039,1.5,10);this.rect(k.x,k.y,size,size,c.c)}
   }
   if(p.flash>0&&m.aim<.75){
     const x=this.w*.5+this.h*.054,y=this.h*.59
     const glow=g.createRadialGradient(x,y,0,x,y,98)
     glow.addColorStop(0,'#fff8be8c');glow.addColorStop(.35,'#ffad444d');glow.addColorStop(1,'#ffb04100')
     this.circle(x,y,98,glow)
   }
 }
 highlight(m){
   const q=m.toolTarget()
   if(!q)return
   const cube=(x,y,z,col,width)=>{
     const pts=[]
     for(let i=0;i<8;i++)pts.push(this.project(x+(i&1),y+((i>>1)&1),z+(i>>2)))
     for(let i=0;i<8;i++)for(const offset of [1,2,4]){
       if(i&offset)continue
       const a=pts[i],b=pts[i+offset]
       if(a&&b)this.line(a.x,a.y,b.x,b.y,col,width)
     }
   }
   if(q.canBuild)cube(q.bx,q.by,q.bz,'#96eabdcc',1.3)
   cube(q.x,q.layer,q.z,q.canDig?'#ffda8df2':'#ff9679',2)
 }
 score(m,small,scope){
   const {match}=m
   const X=this.w/2,y=this.safeTop+(small?9:22),hw=small?147:207,h=small?34:46,mid=small?31:41
   this.rect(X-hw,y,hw*2,h,shade)
   this.rect(X-mid,y,mid*2,h,'#10171ddd')
   for(let i=0;i<2;i++){
     const a=i?1:-1,col=i===m.side?sky:red
     const x=X+a*(hw-(small?34:58))
     this.text(sides[i].toUpperCase(),x,y+h*.32,small?15:19,col)
     this.text(flagStatus(m,i),x,y+h*.76,small?10:12,white,'center','DM')
     this.text(match.scores[i],X+a*(mid+(small?20:25)),y+h/2,small?22:30,white)
     for(let j=0;j<GOAL;j++){
       const step=(hw-mid)/GOAL
       this.rect(X+a*(mid+j*step),y+h,a*(step-2),3,j<match.scores[i]?col:col+'68')
     }
   }
   const secs=Math.max(0,Math.ceil(LIMIT-match.time))
   this.text(match.overtime?'OT':Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0'),X,y+h*.375,small?16:20,match.overtime?gold:white,'center','DM')
   this.text(match.overtime?'NEXT FLAG':'FIRST TO '+GOAL,X,y+h*.785,small?10:12,gold)
   if(!scope){
     const hasNotice=match.notice?.until>match.time
     const msg=hasNotice?noticeText(m).toUpperCase():mission(m)
     const length=Math.min(this.w-16,msg.length*(small?6.5:7.85)+32)
     this.rect(X-length*.5,y+h+7,length,small?22:26,'#0a1015b0')
     this.text(msg,X,y+h+(small?18:20),small?14:17,hasNotice||match.flags[1-m.side].carrier===m.p?gold:white)
   }
 }
 objectives(m,small,top=0){
   const {match}=m
   const c=this.ctx,p=m.p,w=this.w,h=this.h,centre=w/2
   const taken=match.flags[1-m.side].carrier===p
   const marks=[]
   const draw=(f,home)=>{
     const friend=f.team===m.side||home
     const point=home?bases[p.team]:f,dx=point.x-p.x,dz=point.z-p.z,dist=Math.hypot(dx,dz)
     if(dist<1.4)return
     const y=f.carrier&&!home?f.carrier.y+4.13:(home||f.home?5.44:f.y+3.22)
     const q=this.project(point.x,y,point.z)
     const dir=Math.sin(Math.atan2(dx,-dz)-p.yaw)>0?1:-1
     const edge=!q||q.x<36||q.x>w-36
     if(m.aim>.55&&(!f.carrier||edge))return
     const x=edge?dir===1?w-38:38:q.x
     let v=Math.max(top,edge?h*.39:clamp(q.y,small?99:143,h*.5-62))
     for(const other of marks)if(Math.abs(other.x-x)<61&&Math.abs(other.y-v)<55)v-=60
     if(v<Math.max(top,small?92:125))v=marks.length?marks[0].y+60:105
     if(m.aim>.55&&Math.abs(centre-x)<62)v=Math.max(top,Math.min(v,h*.5-99))
     marks.push({x,y:v})
     const colour=friend?sky:red
     c.save();c.globalAlpha=m.aim>.5?.63:.94
     c.translate(x,v);c.rotate(Math.PI*.25)
     this.rect(-11,-11,22,22,'#10161de8')
     c.lineWidth=1.6;c.strokeStyle=colour;c.strokeRect(-11,-11,22,22)
     c.rotate(-Math.PI*.25)
     this.line(-4,6,-4,-6,colour,1.8);this.rect(-3,-5,8,6,colour)
     if(edge){
       this.line(dir*19,-4,dir*24,0,colour,2)
       this.line(dir*19,4,dir*24,0,colour,2)
     }
     const value=Math.round(dist)+'m'
     this.rect(-21,18,42,18,'#0912199e')
     this.text(value,0,27,13,white,'center','DM')
     c.restore()
   }
   if(taken)draw(match.flags[m.side],true)
   for(const f of match.flags)if(f.carrier!==p&&(!taken||!f.home))draw(f,false)
 }
 trajectory(m){
   const {match}=m
   const p=m.p
   if(m.priming){
     const q=launch(match,p)
     for(let i=0;i<185;i++){
       const hit=advance(match.map,q,1/60)
       if(i%4&&!hit)continue
       const pos=this.project(q.x,q.y,q.z)
       if(!pos||pos.d<1.6)continue
       if(trace(match.map,p.x,m.eye,p.z,q.x-p.x,q.y-m.eye,q.z-p.z,.98))break
       const radius=hit?5:2
       this.circle(pos.x,pos.y,radius+1,'#20190b99')
       this.circle(pos.x,pos.y,radius,hit?gold:white)
       if(q.rest)break
     }
   }
   for(const q of match.shells){
     if(q.owner.team===p.team&&q.owner!==p)continue
     const dist=Math.hypot(q.x-p.x,q.z-p.z)
     if(dist>10)continue
     const pos=this.project(q.x,q.y+.3,q.z)
     const x=pos?clamp(pos.x,39,this.w-39):this.w/2,y=pos?clamp(pos.y,112,this.h-110):this.h-115
     this.circle(x,y,14,'#6f210fd9')
     this.circle(x,y,14,red,1.4)
     this.text('!',x,y,21,white)
     this.text('GRENADE',x,y+25,15,red)
   }
 }
 render(m,touch,locked,inviteCode){
   const {match}=m
   const c=this.ctx,p=m.p,w=this.w,h=this.h,X=w*.5,Y=h*.5
   const small=h<560||w<800||touch&&(innerHeight<560||innerWidth<900)
   const bar=small?130:185,narrow=touch&&this.padGap<bar+26
   c.clearRect(0,0,w,h)
   if(this.r.r.hardware){
   const vignette=c.createRadialGradient(X,Y,h*.18,X,Y,Math.hypot(X,Y))
   vignette.addColorStop(0,'#0c0f0b00');vignette.addColorStop(.77,'#0a101323');vignette.addColorStop(1,'#05080ab8')
   this.rect(0,0,w,h,vignette)
   }
   this.effects(m)
   const scope=m.aim>.79&&m.scoped
   for(const a of match.pawns){
    if(a===p||a.hp<=0)continue
    const k=this.project(a.x,a.y+2.095,a.z)
    if(!k||k.d<.45||k.d>47||k.x<0||k.x>w)continue
    const friend=a.team===m.side
    if(!friend&&(k.d>26&&m.aim<.5||!visible(match.map,{...p,y:m.eye-1.46},a)))continue
    const x=k.x,y=k.y
    if(friend){
     this.circle(x,y,5.4,'#0c283aaa')
     this.circle(x,y,3.6,sky)
     if(k.d<11&&m.aim<.6)this.text(a.name,x,y-17,14,sky)
    }else{
      this.line(x-5,y-3,x,y+1,'#461f16',4);this.line(x,y+1,x+5,y-3,'#461f16',4)
      this.line(x-5,y-3,x,y+1,red,2);this.line(x,y+1,x+5,y-3,red,2)
    }
   }
   if(!scope&&p.hp>0){
     if(m.tool&&!m.priming)this.highlight(m)
     this.objectives(m,small,this.safeTop+(narrow?(inviteCode?265:222):0))
     this.trajectory(m)
   }
   if(scope){
     const R=Math.min(h*.447,w*.455)
     c.beginPath();c.rect(0,0,w,h);c.arc(X,Y,R,0,Math.PI*2,true);c.fillStyle='#070808';c.fill('evenodd')
     this.circle(X,Y,R-6,'#161914cc',13)
     this.line(X-R,Y,X+R,Y,'#10120f',1);this.line(X,Y-R,X,Y+R,'#10120f',1)
     for(const s of [-1,1]){
       this.line(X+R*s,Y,X+R*.23*s,Y,'#12140f',5)
       for(let i=1;i<7;i++)this.line(X-4,Y+s*i*21,X+4,Y+s*i*21,'#11130f')
     }
   }
   if(m.hurt>0||p.hp<35){
      const v=c.createRadialGradient(X,Y,h*.25,X,Y,Math.hypot(X,Y))
      v.addColorStop(0,'#6a190500');v.addColorStop(1,'rgba(186,32,12,'+Math.max(.26,Math.min(.94,m.hurt*2))+')')
      this.rect(0,0,w,h,v)
      if(m.hurt>0){
       const t=m.source-p.yaw-Math.PI*.5
       c.beginPath();c.arc(X,Y,64,t-.4,t+.4);c.lineWidth=5;c.strokeStyle='#ff683e';c.stroke()
      }
   }
   if(p.hp>0){
     if(!scope&&!m.reload){
      const gap=m.tool?4:m.aim>.6?0:6+(p.moving?4:0)+m.kick*10
      if(gap>0)for(let i=0;i<4;i++){
       const dx=Math.cos(i*Math.PI/2),dy=Math.sin(i*Math.PI/2)
       const v=[X+gap*dx,Y+gap*dy,X+(gap+7)*dx,Y+(gap+7)*dy]
       this.line(...v,'#16191099',3.6);this.line(...v,white,1.6)
      }
      this.circle(X,Y,2,'#0009');this.circle(X,Y,1.3,m.tool?gold:white)
     }
     if(m.hit>0)for(let i=0;i<4;i++){
       const dx=i%2?1:-1,dy=i>1?1:-1
       this.line(X+dx*5,Y+dy*5,X+dx*12,Y+dy*12,m.lethal?red:white,2.3)
     }
     if(m.frag>0)this.text((m.headshot?'HEADSHOT':'ELIMINATED')+'   '+m.lastKill.toUpperCase(),X,Y+78,20,gold)
     if(m.warning>0)this.text(m.reason.toUpperCase(),X,Y+42,17,gold)
     if(m.reload>0){
       const u=1-m.reload/m.reloadTime
       this.text(reloadLabel(m,u),X,Y+42,16);this.rect(X-52,Y+57,104,3,'#181b18');this.rect(X-52,Y+57,104*u,3,gold)
     }else if(m.priming){
       const cue=Math.min(Y+h*.235,h-104)
       this.rect(X-73,cue-13,146,26,shade)
       this.text('RELEASE TO THROW',X,cue,17,gold)
     }
     else if(m.bolt&&m.cycle>.07&&!m.tool)this.text('CYCLING BOLT',X,Y+42,15)
     else if(!m.ammo&&!m.tool&&!m.throwTime)this.text(m.reserve?(touch?'RELOAD':'R    RELOAD'):'RETURN TO SPAWN FOR AMMO',X,Y+45,18,gold)
   }
   if(!small&&!scope)this.radar(m)
   if(inviteCode){
     const x=small?13:14,y=this.safeTop+(narrow?208:small?82:178)
     this.rect(x,y,160,32,'#0b1015d9')
     this.rect(x,y,2,32,gold)
     this.text('ROOM CODE',x+11,y+16,15,white,'left')
     this.text(inviteCode,x+150,y+16,19,gold,'right','DM')
   }
   this.score(m,small,scope)
   if(!small&&!scope)for(let i=0;i<match.feed.length;i++){
     const e=match.feed[i]
     if(match.time-e.time>5)continue
     const y=38+i*28
     this.rect(w-247,y-12,222,25,'#0e141987')
     this.text(e.killer===p?'You':e.killer.name,w-234,y,16,e.killer===p?gold:e.killer.team===m.side?sky:red,'left')
     this.text(e.weapon,w-131,y,12,'#eee7d7','center','DM')
     this.text(e.victim===p?'You':e.victim.name,w-36,y,16,e.victim===p?gold:e.victim.team===m.side?sky:red,'right')
   }
   if(p.hp>0){
    // Leave both lower corners free for thumbs. Stack the readouts below
    // the score when the middle of the screen is too narrow for them.
    const inset=touch?X-bar-24:small?13:31
    const base=narrow?this.safeTop+198:h-this.safeBottom-(touch?22:inset)
    this.rect(inset,base-59,bar+20,60,'#0b1115a6')
    this.rect(inset+12,base-38,18,6,white);this.rect(inset+18,base-44,6,18,white)
    this.text(Math.ceil(p.hp),inset+39,base-36,25,white,'left')
    this.text(p.crouch?'CROUCHED':roles[p.role].toUpperCase(),inset+bar+9,base-35,small?11:16,'#e7ded0','right')
    this.rect(inset+10,base-16,bar,5,'#dddddd55');this.rect(inset+10,base-16,bar*p.hp/100,5,p.hp<35?red:white)
    const right=w-inset
     if(m.gun.bipod&&!m.tool&&!m.priming&&(p.bipod||m.support())){
       const y=base-104
       this.rect(right-bar-20,y-15,bar+20,28,shade)
       this.text((touch?'':'B   ')+(p.bipod?'FOLD BIPOD':'DEPLOY BIPOD'),right-11,y,14,gold,'right')
       if(p.bipod){
         const x=right-bar+16
         this.line(x-24,y,x+24,y,white,2)
         this.circle(x+24*(p.yaw-p.bipod.yaw)/bipodLimit,y,4,gold)
       }
     }
    this.rect(right-bar-20,base-59,bar+20,60,'#0b1115a6')
    const frag=shortName(m.side,FRAG).toUpperCase()
    this.rect(right-bar-20,base-85,bar+20,24,'#0b1115a6')
    this.text((touch?'':'G   ')+frag+'  × '+m.grenades,right-11,base-73,14,m.grenades?gold:'#c2bcae','right')
    if(!touch&&!small)this.text(m.tool?'2   SHOVEL':m.pistol?'1   PRIMARY':'3   SIDEARM',right-bar-9,base-73,14,white,'left')
    if(!m.tool){
      this.text(String(m.ammo).padStart(2,'0'),right-67,base-38,32,m.ammo<3?gold:white,'right')
      this.text('/ '+m.reserve,right-12,base-36,14,'#c6c3bc','right','DM')
      this.text(m.gun.name.toUpperCase(),right-12,base-13,16,white,'right')
      this.text(m.gun.auto?'AUTO':m.bolt?'BOLT':'SEMI',right-bar-9,base-36,13,gold,'left','DM')
    }else{
      this.text(m.soil+'   SOIL',right-13,base-38,25,gold,'right')
      this.text('ENTRENCHING TOOL',right-13,base-14,16,white,'right')
    }
    if(!touch&&!small&&(match.time<14||m.tool||!locked&&match.time<25)){
      const txt=m.tool?'LMB  Dig gold block     /     RMB  Build in green space     /     Q  Weapon':!locked?'Click for mouse look    /    Arrows to turn    /    P  Pause':'WASD  Move    /    RMB  Aim    /    2  Shovel    /    Hold G  Grenade    /    Esc  Pause'
      this.text(txt,X,base-15,14,white,'center','Inter')
    }
   }else{
     this.rect(0,0,w,h,'#161b1c60')
     this.text('KILLED BY  '+m.killer.toUpperCase(),X,Y-20,34)
     this.text('Redeploying in '+Math.ceil(p.dead)+'s',X,Y+23,18,gold,'center','DM')
   }
 }
}
