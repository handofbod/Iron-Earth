import {W,D,rng,cell,inside,clamp} from './field.js'
const channel=(v)=>Math.min(255,Math.round(v))
const sx=.75,sz=1.23
// A small moving shadow layer keeps footsteps and weapon silhouettes
// independent of the much larger terrain atlas, which only changes on edits.
export const shadowScale=6
export function soldierShadows(match,pixels){
  const scale=shadowScale,width=W*scale
  pixels.fill(0)
  for(const a of match.pawns){
    if(a.hp<=0)continue
    const floor=match.map.surface[cell(a.x,a.z)]
    if(floor>a.y+.1)continue
    const sin=Math.sin(a.yaw),cos=Math.cos(a.yaw)
    const height=a.crouch?1.24:1.8
    const stride=a.moving?Math.sin(a.step)*(a.crouch?.19:.34):-.1
    function cast(x,y,forward,radius){
      const rise=a.y-floor+y
      const u=(a.x+x*cos+forward*sin+sx*rise)*scale-.5
      const v=(a.z+x*sin-forward*cos+sz*rise)*scale-.5
      const r=radius*scale+.6
      for(let j=Math.ceil(v-r);j<=v+r;j++)for(let i=Math.ceil(u-r);i<=u+r;i++){
        if(i<0||i>=width||j<0||j>=D*scale||match.map.surface[cell(i/scale,j/scale)]!==floor)continue
        const weight=clamp((r*r-(i-u)**2-(j-v)**2)/r,0,1)
        const k=j*width+i
        pixels[k]=Math.max(pixels[k],weight*230)
      }
    }
    for(let n=0;n<=5;n++){
      const t=n/5,y=height*.5*t
      cast(.12,y,stride*(1-t),.117)
      cast(-.12,y,-stride*(1-t),.117)
    }
    for(let n=0;n<6;n++)cast(0,(.49+.063*n)*height,0,.274)
    cast(0,height*.925,.07,.205)
    for(let n=1;n<=(a.pistol?5:9);n++)cast(.1,height*.78,.124*n,n<=4?.129:.054)
  }
}
// Sample broad breaks in the cloud along the sunlight direction. The
// same patch of sky shades the ground, soldiers and static scenery.
function cloud(x,z){
  const band=Math.sin(.082*x+.113*z)+.62*Math.sin(.187*x-.073*z)
  return clamp(.83+.18*band,.57,1)
}
const skyLight=new Uint8Array(1024*D*8)
for(let z=0;z<D*8;z++)for(let x=0;x<W*8;x++){
  skyLight[(z<<10)+x]=Math.round(65+80*cloud(x/8,z/8))
}
// A sun shadow atlas at 8 texels/m. The occluders are cached until soil changes.
export function sunlight(m,light){
  light.set(skyLight)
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
    if(h<0)shadow(u,v,8,8,106+h*10)
    if(h<=0)continue
    const thin=poles.has(i)||trees.has(i)
    if(thin){
      const w=trees.has(i)?3:1.8
      for(let t=0;t<h;t+=.135)shadow(u+4+sx*8*t,v+4+sz*8*t,w,w,65)
      shadow(u-1,v-1,10,10,77)
      shadow(u+1,v+1,6,6,49)
    }else{
      for(let t=0;t<h;t+=.32)shadow(u+sx*8*t,v+sz*8*t,8.42,8.6,65)
      // Two falloff bands give the bottom of cover a contact shadow.
      shadow(u-3,v-3,14,14,102)
      shadow(u-1,v-1,10,10,56)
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
    const bounce=.79+.21*clamp(y/1.25,0,1)
    const direct=visible*cloud(x+y*sx,z+y*sz)*(.12+.88*sun)
    const ambient=(.62+.09*Math.max(0,-ny*norm))*bounce
    const red=rgb>>16,green=(rgb>>8)&255,blue=rgb&255
    const grey=(red*.25+green*.62+blue*.13)*.14
    const r=channel((red*.86+grey)*(ambient+.69*direct))
    const g=channel((green*.86+grey)*(ambient*1.055+.55*direct))
    const b=channel((blue*.86+grey)*(ambient*1.21+.32*direct))
    const result=r<<16|g<<8|b
    data[i+5]=data[i+12]=data[i+19]=result
  }
  return data
}
