import {W,D,rng,cell,inside,clamp} from './field.js'
const channel=(v)=>Math.min(255,Math.round(v))
const sx=.75,sz=1.23
// A sun shadow atlas at 8 texels/m. The occluders are cached until soil changes.
export function sunlight(m,light){
  light.fill(143)
  const random=rng(91232)
  const shadow=(x,z,w,h,val)=>{
   const top=Math.max(0,z|0),left=Math.max(0,x|0)
   const bottom=Math.min(D*8,Math.ceil(z+h)),right=Math.min(W*8,Math.ceil(x+w))
   for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
     const k=(j<<10)+i
     light[k]=Math.min(light[k],val)
   }
  }
  const trees=new Set(),poles=new Set()
  for(const o of m.objects){
    if(o.type==='tree')trees.add(cell(o.x,o.z))
    if(o.type==='pole')poles.add(cell(o.x,o.z))
  }
  for(let i=0;i<W*D;i++){
    const x=i%W,z=Math.floor(i/W),h=m.surface[i],u=x*8,v=z*8
    if(h<0)shadow(u,v,8,8,96+h*9)
    if(h<=0)continue
    const thin=poles.has(i)||trees.has(i)
    if(thin){
      const w=trees.has(i)?3:1.8
      for(let t=0;t<h;t+=.135)shadow(u+4+sx*8*t,v+4+sz*8*t,w,w,66)
      shadow(u+1,v+1,7,7,86)
    }else{
      for(let t=0;t<h;t+=.32)shadow(u+sx*8*t,v+sz*8*t,8.42,8.6,69)
      shadow(u-1,v-1,10,10,93)
    }
  }
  for(const o of m.objects){
    if(o.type!=='tree')continue
    for(let j=0;j<162;j++){
      const a=random()*6.28,d=random()**.55*o.h*3.8
      const x=o.x+.5+o.h*.73*sx,z=o.z+.5+o.h*.73*sz
      const size=2+random()*7
      shadow(x*8+Math.cos(a)*d,z*8+Math.sin(a)*d*1.22,size,size*1.1,67+Math.floor(random()*46))
    }
  }
  const copy=light.slice()
  for(let j=0;j<2;j++){
    const from=j?copy:light,into=j?light:copy
    for(let i=1025;i<D*8*1024;i++)into[i]=(from[i]*2+from[i-1]+from[i+1]+from[i-1024]+from[i+1024])/6
  }
}
// Warm direct light, cooler ambient sky and occlusion under eaves and foliage.
// Evaluate once at the centroid of each static triangle for both renderers.
export function lightScene(data,map){
  const occluders=map.surface.slice()
  for(const o of map.objects)if(o.type==='tree'||o.type==='pole')occluders[cell(o.x,o.z)]=0
  for(let i=0;i<data.length;i+=21){
    const x=(data[i]+data[i+7]+data[i+14])/3,y=(data[i+1]+data[i+8]+data[i+15])/3,z=(data[i+2]+data[i+9]+data[i+16])/3
    const tex=data[i+6],rgb=data[i+5]|0
    const ax=data[i+7]-data[i],ay=data[i+8]-data[i+1],az=data[i+9]-data[i+2]
    const bx=data[i+14]-data[i],by=data[i+15]-data[i+1],bz=data[i+16]-data[i+2]
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx
    const norm=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1)
    let sun=clamp((nx*sx-ny+nz*sz)*norm*.61,0,1)
    if(tex===15)sun=.32+Math.min(.4,y*.047)
    let visible=1
    for(let t=.33;t<14-y;t+=.53){
      const a=x-t*sx,b=z-t*sz
      if(!inside(a,b))break
      if(occluders[cell(a,b)]>y+t+.02){visible=0;break}
    }
    const bounce=.88+Math.min(.12,Math.max(0,y*.18))
    const diffuse=(.73+.38*sun*visible+.11*visible)*bounce
    const warm=sun*visible
    const r=channel((rgb>>16)*(diffuse+.087*warm))
    const g=channel((rgb>>8&255)*(diffuse+.015))
    const b=channel((rgb&255)*(diffuse+.114-.197*warm))
    const result=r<<16|g<<8|b
    data[i+5]=data[i+12]=data[i+19]=result
  }
  return data
}
