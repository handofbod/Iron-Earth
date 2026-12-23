import {defaultMap,mapInfo} from './maps.js'
import {MIN,MAX,ground,ceiling} from './soil.js'
export {MIN,MAX}
// Each horizontal cell is one metre square. Its soil surface can move independently
// of the fixed scenery. Sight, movement and weapon traces all use the same heights.
export const W=96,D=152
export const bases=[{x:47.5,z:D-22.5},{x:48.5,z:22.5}]
export const inSpawn=(team,x,z)=>x>=31&&x<65&&(team?z>=5&&z<15:z>=D-15&&z<D-5)
export const protectedCell=(x,z)=>inSpawn(0,x,z)||inSpawn(1,x,z)||bases.some(b=>Math.hypot(x-b.x,z-b.z)<3.1)
export const cell=(x,z)=>Math.floor(z)*W+Math.floor(x)
export const clamp=(n,lo,hi)=>Math.min(Math.max(lo,n),hi)
export function rng(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export const inside=(x,z)=>x>=0&&z>=0&&x<W&&z<D
function oldVillage(){
  const W=56,D=72,cell=(x,z)=>(z|0)*W+(x|0)
  const soil=new Int8Array(W*D),fixed=new Float32Array(W*D),surface=new Float32Array(W*D)
  const altered=new Uint8Array(W*D),road=new Uint8Array(W*D),objects=[]
  const dice=rng(194406)
  for(let z=0;z<D;z++)for(let x=0;x<W;x++){
    const i=cell(x,z),dx=Math.abs(x-27.5-1.15*Math.sin((z-35)*.145)),dz=Math.abs(z-35.5-.7*Math.sin(x*.2))
    road[i]=dx<2.45||dz<2.3?2:dx<3.4||dz<3.1?1:0
    if(x<2||z<2||x>=W-2||z>=D-2)soil[i]=1+(dice()<.35?1:0)
    if(x===0||z===0||x===W-1||z===D-1)soil[i]=3
  }
  function add(type,x,z,w,d,h,style=0){
    const o={type,x,z,w,d,h,style,seed:dice()*100}
    objects.push(o)
    for(let a=x;a<x+w;a++)for(let b=z;b<z+d;b++){
      const i=cell(a,b)
      fixed[i]=h;soil[i]=0
    }
  }
  // Village, belfry and the outlying farmsteads.
  add('church',36,27,8,13,7.1)
  add('tower',35,31,5,5,13.4)
  add('house',11,24,8,7,5.9,0)
  add('house',14,40,8,7,5.6,1)
  add('house',5,40,6,8,3.65,3)
  add('house',36,46,8,6,5.8,2)
  add('house',37,15,7,6,5.3,1)
  add('house',12,10,8,6,4.5,2)
  add('house',8,54,7,6,5.2,0)
  add('house',39,57,7,6,4.4,3)
  add('house',47,23,6,7,3.9,0)
  add('house',47,42,6,6,5.1,1)
  // Barricades are deliberately offset to leave open lanes.
  add('tank',23,33,4,6,1.8,1)
  add('wall',19,29,3,1,1.18)
  add('wall',16,31,1,2,1.7)
  add('wall',35,39,1,4,1.16)
  add('wall',36,42,6,1,1.16)
  add('wall',44,33,3,1,1.12)
  add('wall',46,36,1,3,1.3)
  add('bags',29,39,4,1,.98)
  add('bags',32,37,1,2,.96)
  add('bags',26,30,4,1,.94)
  add('boxes',31,31,2,2,1.65)
  add('boxes',10,36,2,2,1.64)
  add('bags',6,34,4,1,.94)
  add('rubble',19,37,2,2,1.1)
  add('rubble',50,33,2,2,1.25)
  for(let s=0;s<2;s++){
    const item=(t,x,z,w,d,h,k)=>add(t,s?W-x-w:x,s?D-z-d:z,w,d,h,k)
    item('bags',20,11,5,1,.96);item('bags',24,12,1,2,.96)
    item('boxes',32,9,2,2,1.5);item('bags',34,10,3,1,.96)
    item('hedgehog',25,17,1,1,1.34)
    item('hedgehog',31,19,1,1,1.34)
    item('bags',27,23,4,1,.97);item('bags',30,21,1,2,.97)
    item('boxes',23,22,2,2,1.65)
    item('wall',15,19,5,1,1.15);item('wall',19,20,1,2,1.15)
    item('bags',7,22,5,1,.97)
    item('hay',6,14,2,2,1.55)
    item('hay',8,15,2,2,1.55)
    item('hay',49,14,2,2,1.55)
    item('rubble',34,25,2,1,1.35)
    item('pole',32,14,1,1,6.3)
    item('pole',32,27,1,1,6.3)
    item('pole',25,3,1,1,6.3)
    for(const [x,z,n] of [[5,6,8],[10,17,7],[19,8,7],[34,6,8],[45,9,9],[49,17,6],[21,26,7],[14,33,8],[6,30,8],[45,26,7],[50,6,7],[3,20,9],[34,21,6]]){
      const xx=s?W-x-1:x,zz=s?D-z-1:z
      if(!fixed[cell(xx,zz)])item('tree',x,z,1,1,n)
    }
    for(let x=7;x<50;x++)for(let z=13;z<32;z++){
      const a=s?W-x-1:x,b=s?D-z-1:z,i=cell(a,b)
      if(fixed[i]||road[i])continue
      if((x>11&&x<23&&z===17+(x>>2)%2)||(x>=35&&x<47&&z===24+(x>>2)%2))soil[i]=-1
      if((x>11&&x<23&&z===18+(x>>2)%2)||(x>=35&&x<47&&z===25+(x>>2)%2))soil[i]=1
      if(Math.hypot(x-22,z-15)<2.15||Math.hypot(x-34,z-18)<2.3)soil[i]=-1
    }
  }
  for(let i=0;i<surface.length;i++)surface[i]=fixed[i]||soil[i]
  return {soil,fixed,surface,altered,road,objects,version:0}
}
export function makeField(id=defaultMap){
  const layout=mapInfo(id)
  if(!layout)throw new RangeError('Unknown battlefield')
  const soil=new Int8Array(W*D),fixed=new Float32Array(W*D),surface=new Float32Array(W*D)
  const altered=new Uint8Array(W*D),road=new Uint8Array(W*D),objects=[],dice=rng(417)
  const field={id,soil,fixed,surface,altered,road,objects,version:0,gaps:new Uint8Array(W*D),hollows:0}
  const central=layout.land?null:oldVillage()
  function add(type,x,z,w,d,h,style=0){
    const o={type,x,z,w,d,h,style,seed:dice()*100}
    objects.push(o)
    for(let a=x;a<x+w;a++)for(let b=z;b<z+d;b++){
      const i=cell(a,b)
      fixed[i]=h;soil[i]=0
    }
  }
  for(let z=0;z<D;z++)for(let x=0;x<W;x++){
    const i=cell(x,z)
    if(!central&&z>=D/2){
      const opposite=W*D-1-i
      road[i]=road[opposite];soil[i]=soil[opposite]
      continue
    }
    if(central){
      const u=x-20,v=z-40
      const lane=Math.min(Math.abs(u-27.5-1.15*Math.sin((v-35)*.145)),Math.abs(v-35.5-.7*Math.sin(u*.2)))
      const track=Math.min(Math.abs(x-14-Math.sin(z/18)*2),Math.abs(x-81-Math.cos(z*.085)*1.7),Math.abs(Math.min(z,151-z)-30-.9*Math.sin(x*.15)))
      road[i]=lane<2.45||track<1.6?2:lane<3.35||track<2.5?1:0
      if(u>=3&&u<53&&v>=3&&v<69)soil[i]=central.soil[u+v*56]
    }else{
      const [track,h]=layout.land(x,z)
      road[i]=track;soil[i]=h
    }
    if(x<2||z<2||x>=W-2||z>=D-2)soil[i]=1+(dice()<.25?1:0)
    if(x===0||z===0||x===W-1||z===D-1)soil[i]=3
    if(protectedCell(x+.5,z+.5)&&!road[i])road[i]=1
  }
  if(central)for(const o of central.objects)add(o.type,o.x+20,o.z+40,o.w,o.d,o.h,o.style)
  for(let s=0;s<2;s++){
   const item=(t,x,z,w,d,h,k=0)=>add(t,s?W-x-w:x,s?D-z-d:z,w,d,h,k)
   const idx=(x,z)=>cell(s?W-1-x:x,s?D-1-z:z)
   // Rear camps, shielded flag courts and the road up to the village.
   item('tent',24,7,6,7,3);item('tent',67,6,6,7,3)
   item('boxes',38,16,2,2,1.52);item('boxes',55,17,2,2,1.48)
   item('bags',42,18,4,1,.98);item('bags',50,18,4,1,.98)
   if(layout.place){layout.place(item,s);continue}
   item('bags',44,25,3,1,.96);item('bags',50,25,3,1,.96)
   item('bags',44,23,1,2,.96);item('bags',52,23,1,2,.96)
   item('wall',34,22,5,1,1.28);item('wall',59,22,5,1,1.28)
   item('hedgehog',43,31,1,1,1.34);item('hedgehog',54,29,1,1,1.34)
   item('house',31,32,7,6,3.61,2);item('house',59,35,7,6,5.1,0)
   item('wall',37,38,5,1,1.19);item('boxes',53,36,2,2,1.53)
   item('bags',47,39,4,1,.95)
   item('house',18,17,7,8,4.5,3);item('house',74,21,6,6,4.8,1)
   item('pole',30,9,1,1,6.3);item('pole',43,24,1,1,6.3)
   item('pole',43,39,1,1,6.3)
   // Long flank routes, with breaks in the hedgerows for crossing.
   item('house',6,47,6,7,4.3,1);item('hay',18,42,2,2,1.55)
   item('hay',20,43,2,2,1.55);item('hay',18,46,2,2,1.55)
   item('house',78,51,6,7,4.4,2);item('boxes',75,54,2,2,1.62)
   item('wall',6,62,5,1,1.32);item('bags',14,65,5,1,.93)
   item('rubble',82,64,2,2,1.17);item('tank',75,67,4,6,1.8)
   item('wall',12,77,5,1,1.08)
   for(const [x,z,n] of [[6,35,7],[17,36,10],[61,31,6],[68,31,5],[71,41,8],[83,43,6],[16,56,8],[4,69,5],[19,71,6],[84,58,7],[21,20,7],[29,26,6],[58,26,5]]){
     item('hedge',x,z,n,1,1.65)
   }
   for(let x=7;x<89;x++)for(let z=17;z<69;z++){
     const i=idx(x,z)
     if(fixed[i]||road[i]||soil[i])continue
     if(z<42&&((x>18&&x<31)||(x>37&&x<45)||(x>54&&x<72))){
       const t=32+((x>>2)%2)
       if(z===t)soil[i]=-1
       if(z===t+1)soil[i]=1
     }
     if(Math.hypot(x-40,z-28)<2.4||Math.hypot(x-56,z-40)<2.5||Math.hypot(x-24,z-61)<2.8||Math.hypot(x-80,z-49)<1.93)soil[i]=-1
   }
   for(const [x,z,h] of [[27,17,8],[32,18,10],[62,17,8],[68,16,8],[56,24,7],[39,25,7],[21,31,8],[30,39,9],[55,33,9],[42,37,7],[68,39,8],[71,31,7],[25,41,7],[80,37,7],[86,26,9],[18,72,8],[79,62,8],[9,57,8],[86,69,8],[22,64,8],[31,3,8],[52,3,9],[72,12,8],[16,24,8]]){
      if(!fixed[idx(x,z)])item('tree',x,z,1,1,h)
   }
   for(let x=6;x<=22;x+=5)for(let z=8;z<26;z+=6){
     if(!fixed[idx(x,z)]&&!road[idx(x,z)])item('tree',x,z,1,1,5.8)
   }
  }
  for(let i=0;i<surface.length;i++)surface[i]=fixed[i]||soil[i]
  return field
}
// Traverse horizontal cells and test the solid layer, floor and ceiling
// within each span. The entry normal selects the adjacent placement space.
export function trace(map,x,y,z,dx,dy,dz,range=90){
  const sx=dx<0?-1:1,sz=dz<0?-1:1,ix=1/Math.max(1e-10,Math.abs(dx)),iz=1/Math.max(1e-10,Math.abs(dz))
  let a=Math.floor(x),b=Math.floor(z),tx=(dx<0?x-a:a+1-x)*ix,tz=(dz<0?z-b:b+1-z)*iz
  let t=0,nx=0,nz=0
  while(t<range&&inside(a,b)){
    const i=b*W+a,end=Math.min(tx,tz,range),entry=y+t*dy
    const floor=ground(map,i,entry)
    if(entry<floor-1e-7||entry<=MIN){
      const layer=Math.max(MIN-1,Math.floor(entry))
      return {i,t,x:a,z:b,nx,ny:0,nz,h:layer+1,layer}
    }
    if(dy<0&&y+end*dy<=floor){
      return {i,t:(floor-y)/dy,x:a,z:b,nx:0,ny:1,nz:0,h:floor,layer:Math.ceil(floor)-1}
    }
    if(dy>0&&map.gaps[i]){
      const roof=ceiling(map,i,entry)
      if(y+end*dy>=roof)return {i,t:(roof-y)/dy,x:a,z:b,nx:0,ny:-1,nz:0,h:roof+1,layer:roof}
    }
    if(tx<tz){t=tx;tx+=ix;a+=sx;nx=-sx;nz=0}
    else{t=tz;tz+=iz;b+=sz;nz=-sz;nx=0}
  }
  return null
}
export function visible(map,a,b){
  const dx=b.x-a.x,dz=b.z-a.z,dy=b.y+(b.crouch?.79:1.24)-(a.y+1.46)
  return !trace(map,a.x,a.y+1.46,a.z,dx,dy,dz,.998)
}
export function floorAt(map,x,z,r=.25,y=Infinity){
  let max=MIN
  for(let a=Math.floor(x-r);a<=x+r;a++)for(let b=Math.floor(z-r);b<=z+r;b++){
    if(!inside(a,b))return 99
    max=Math.max(max,ground(map,b*W+a,y))
  }
  return max
}
function roofAt(map,x,z,r,y){
  if(!map.hollows)return Infinity
  let roof=Infinity
  for(let a=Math.floor(x-r);a<=x+r;a++)for(let b=Math.floor(z-r);b<=z+r;b++){
    roof=Math.min(roof,ceiling(map,b*W+a,y))
  }
  return roof
}
export function move(map,p,vx,vz,dt,climb=false){
  const radius=p.human?.25:.22,height=p.crouch?1.24:1.85
  const go=(x,z)=>{
    if(x<1.4||z<1.4||x>W-1.4||z>D-1.4)return
    const fy=floorAt(map,x,z,radius,p.y)
    const step=p.human?(climb?1.06:.4):1.04
    const feet=Math.max(fy,p.y)
    if(fy<=p.y+step&&feet+height<=roofAt(map,x,z,radius,feet)){
      if(fy>p.y){p.y=fy;p.vy=Math.max(0,p.vy)}
      p.x=x;p.z=z
    }
  }
  if(vx)go(p.x+vx*dt,p.z)
  if(vz)go(p.x,p.z+vz*dt)
  const floor=floorAt(map,p.x,p.z,radius,p.y),limit=roofAt(map,p.x,p.z,radius,p.y)-height
  p.vy-=21*dt;p.y+=p.vy*dt
  if(p.y>limit){p.y=limit;p.vy=Math.min(p.vy,0)}
  p.grounded=p.y<=floor+.0001
  if(p.grounded){p.vy=0;p.y=floor}
}
const steps=[[-W,-1,1,W],[W,1,-1,-W],[-1,-W,W,1],[1,W,-W,-1]]
const area=W*D,capacity=area*(MAX-MIN+1)
const queue=new Uint32Array(capacity),prev=new Int32Array(capacity)
// When a roof exists, visits above and below it are separate search nodes.
// Keep the small, single-level search for unbroken terrain.
export function pathTo(map,start,goal,side=0,variation=0,startY=map.surface[start],goalY=map.surface[goal]){
  const layered=map.hollows>0
  const node=(i,y)=>layered?i+area*(clamp(Math.round(y),MIN,MAX)-MIN):i
  const source=node(start,startY),target=node(goal,goalY)
  let head=0,tail=1,nearest=source,best=Infinity
  const gx=goal%W,gz=Math.floor(goal/W)
  queue[0]=source;prev.fill(-1,0,layered?capacity:area);prev[source]=source
  while(head<tail){
    const current=queue[head++],i=layered?current%area:current
    const y=map.gaps[i]?Math.floor(current/area)+MIN:map.surface[i]
    const x=i%W,z=Math.floor(i/W),distance=(gx-x)**2+(gz-z)**2+(layered?(goalY-y)**2:0)
    if(distance<best){nearest=current;best=distance}
    if(current===target){nearest=current;break}
    // Vary tie breaks between equally short paths without changing reachability.
    const band=(Math.abs(gx-x)+Math.abs(gz-z)+variation)>>(2+(variation&1))
    const order=steps[variation?(variation+band)&3:side]
    for(let k=0;k<4;k++){
      const j=i+order[k]
      if(!layered&&prev[j]!==-1)continue
      if(j%W<2||j%W>=W-2||j<2*W||j>=(D-2)*W||map.fixed[j]>1.02)continue
      const h=ground(map,j,y)
      if(Math.abs(h-y)>1.01)continue
      const next=node(j,h)
      if(layered&&(prev[next]!==-1||Math.min(ceiling(map,i,y),ceiling(map,j,h))<Math.max(y,h)+1.85))continue
      prev[next]=current;queue[tail++]=next
    }
  }
  const path=[]
  for(let i=nearest;i!==source;i=prev[i])path.push(i%area)
  return path
}
