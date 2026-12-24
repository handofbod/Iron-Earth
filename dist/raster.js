import {Graphics} from './graphics.js'
import {rng,W,D,cell} from './field.js'
import {sunlight} from './lighting.js'
const M=1024*1024, start=20*M
const sky=new Image()
sky.src='assets/sky.webp'
export async function createRenderer(canvas){
 const overlay=document.createElement('canvas')
 const gl=overlay.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'high-performance'})
 if(gl){
   try{
     const engine=new Graphics(overlay,gl)
     overlay.style.cssText='width:100%;height:100%;position:absolute;inset:0;pointer-events:none'
     canvas.after(overlay)
     return new Raster(canvas,engine)
   }catch(e){overlay.remove();console.warn('Using the software renderer',e)}
 }
 const bytes=await fetch('./raster.wasm').then(r=>r.arrayBuffer())
 const {instance}=await WebAssembly.instantiate(bytes,{env:{abort(){throw Error('Renderer stopped')}}})
 return new Raster(canvas,instance.exports)
}
function tileData(){
  const data=new Uint8Array(16*128*128),random=rng(66)
  const noise=Float32Array.from({length:128*128},()=>random()-.5)
  function layer(x,y,n){
    const a=(x/n)|0,b=(y/n)|0,fx=x/n-a,fy=y/n-b,m=128/n-1
    const at=(a,b)=>noise[(b&m)*128+(a&m)]
    return ((1-fx)*at(a,b)+fx*at(a+1,b))*(1-fy)+((1-fx)*at(a,b+1)+fx*at(a+1,b+1))*fy
  }
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    let i=y*128+x,t=noise[i],a=layer(x,y,4),b=layer(x,y,16),d=layer(x,y,32)
    const q=(id,l)=>data[id*16384+i]=Math.min(225,Math.max(25,l))
    const grass=128+t*45+a*32+b*36+d*19
    const dirt=129+t*34+a*24+b*17+d*21
    q(1,grass);q(2,grass*.59+dirt*.41)
    q(3,dirt+(t<-.4?-13:0));q(4,dirt+(t<-.41?-27:0));q(5,dirt*.94)
    q(6,127+t*20+a*12+b*20+d*10)
    const wood=Math.sin(y*.86+4*layer(x,y*4,16)+b*3)
    q(7,y%16===0?63:124+t*27+wood*16+12*d)
    const block=((x+((y>>4)%2)*16)%32),course=y%16
    const stone=noise[207+(y>>4)*8+((x+((y>>4)%2)*16)>>5)]
    q(8,block<1||course<1?94+t*25:course<2?146:126+t*24+a*24+stone*39)
    q(9,course<2||block<1?78:128-course*.8+t*18+stone*28)
    q(10,126+t*17+a*16+d*14+(y%47===0?9:0))
    q(11,125+t*28+a*10+d*4+(x%2===0?6:0))
    q(12,129+t*19+wood*15+16*b+15*d)
    q(13,120+t*50+a*36+b*22+Math.sin(y*.5+b*5)*5)
    q(14,125+t*36+a*17+Math.sin(y*.75+d*2)*10)
    const dist=Math.hypot(x-64,y-64)
    if(dist+18*a+10*b+t*7<57)q(15,146+t*38+a*64+b*39-y*.36)
  }
  return data
}
// Distant smoke behind the hedgerows in the direction of the front.
function smokeCloud(){
 const a=document.createElement('canvas')
 a.width=384;a.height=768
 const c=a.getContext('2d'),roll=rng(915)
 for(let j=0;j<340;j++){
  const t=roll(),size=(24+79*t)*(.5+roll()*.54)
  const x=93+t*158+Math.sin(14*t)*31+(roll()-.5)*size*1.58
  const y=770-t*741
  const cloud=c.createRadialGradient(x,y,0,x,y,size)
  const colour=Math.floor(29+roll()*43+t*35)
  const alpha=.44*(1-t**2)*(.45+roll())
  cloud.addColorStop(0,'rgba('+colour+','+colour+','+(colour-4)+','+alpha+')')
  cloud.addColorStop(.62,'rgba('+colour+','+colour+','+(colour-4)+','+alpha*.54+')')
  cloud.addColorStop(1,'rgba('+colour+','+colour+','+(colour-4)+',0)')
  c.fillStyle=cloud;c.fillRect(x-size,y-size,size*2,size*2)
 }
 return a
}
export class Raster{
  constructor(canvas,r){
    this.canvas=canvas;this.layer=document.createElement('canvas')
    if(!r.hardware){
      this.layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
      canvas.before(this.layer)
    }
    this.ctx=(r.hardware?canvas:this.layer).getContext('2d',{alpha:false})
    this.r=r;this.ptr=start;this.smoke=smokeCloud()
    if(r.hardware){
      r.texture(0,128,2048,tileData())
      this.shade=new Uint8Array(1024*2048)
      this.res=1;this.resize();return
    }
    const memory=r.memory
    if(memory.buffer.byteLength<64*M)memory.grow((64*M-memory.buffer.byteLength)/65536)
    this.memory=memory.buffer
    new Uint8Array(this.memory,16842752,16*16384).set(tileData())
    this.shade=new Uint8Array(this.memory,17367040,1024*2048)
    this.res=1
    this.resize()
  }
  resize(){
    this.lastSky=null
    const k=Math.min(1.35,Math.sqrt((this.r.hardware?2700000:765000)/(innerWidth*innerHeight)))*this.res
    this.w=this.layer.width=this.canvas.width=Math.ceil(innerWidth*k)
    this.h=this.layer.height=this.canvas.height=Math.ceil(innerHeight*k)
    if(this.r.hardware){this.r.resize(this.w,this.h);return}
    this.buf=new ImageData(new Uint8ClampedArray(this.memory,65536,this.w*this.h*4),this.w,this.h)
    this.surface=this.canvas.getContext('2d')
  }
  reset(){this.ptr=start}
  mesh(mesh){
    const data=mesh instanceof Float32Array?mesh:mesh.finish()
    if(this.ptr+data.byteLength>(this.r.hardware?start+24*M:42*M))throw Error('Scene geometry exceeds buffer')
    const out={offset:this.ptr,count:data.length/7}
    if(this.r.hardware)this.r.upload(this.ptr,data)
    else new Float32Array(this.memory,this.ptr,data.length).set(data)
    this.ptr+=data.byteLength
    return out
  }
  draw(m,x=0,y=0,z=0,yaw=0,pitch=0){if(m?.count)this.r.draw(m.offset,m.count,x,y,z,yaw,pitch)}
  begin(m){
    const p=m.p
    const fov=(71-(m.scoped?52:m.pistol?18:23)*m.aim)*Math.PI/180
    const focal=this.h/(2*Math.tan(fov/2))
    const bob=p.hp>0?p.moving*(1-m.aim)*Math.sin(2*m.bob)*.019:0
    const pitch=p.pitch+(p.hp>0?m.kick*.009:0)
    this.cam={x:p.x,y:m.eye+bob,z:p.z,yaw:p.yaw,pitch,f:focal,s:Math.sin(p.yaw),c:Math.cos(p.yaw),sp:Math.sin(pitch),cp:Math.cos(pitch)}
    this.r.frame(this.w,this.h)
    this.r.lighting(1,1,1)
    if(this.r.hardware)this.r.lights(m.match)
    this.r.view(p.x,this.cam.y,p.z,p.yaw,pitch,focal,0)
  }
  illuminate(x,z,flash=0){
    const shade=this.shade[(Math.floor(z*8)<<10)+Math.floor(x*8)]||90
    const lit=Math.max(0,(shade-65)/80)
    this.r.lighting(.65+.55*lit+flash,.73+.36*lit+flash*.57,.85+.1*lit+flash*.23)
  }
  firstPerson(){this.r.view(0,0,0,0,0,this.h*.84,1)}
  project(x,y,z){
    const c=this.cam,rx=x-c.x,ry=y-c.y,rz=z-c.z,flat=rx*c.s-rz*c.c,d=flat*c.cp+ry*c.sp
    if(d<=.04)return null
    const s=c.f/d
    return {x:this.w*.5+(rx*c.c+rz*c.s)*s,y:this.h*.5-(ry*c.cp-flat*c.sp)*s,d,s}
  }
  backdrop(){
    const ctx=this.ctx,c=this.cam,w=this.w,h=this.h,f=c.f
    if(this.lastSky&&this.lastSky.x===c.x&&this.lastSky.z===c.z&&this.lastSky.yaw===c.yaw&&this.lastSky.pitch===c.pitch&&this.lastSky.f===f)return
    if(sky.naturalWidth)this.lastSky=c
    const iw=f*2.85,ih=iw*.5,top=h*.5+f*Math.tan(c.pitch)-ih*.903
    ctx.fillStyle='#264456';ctx.fillRect(0,0,w,h)
    if(sky.naturalWidth){
      const x0=w*.5-iw*(.45+c.yaw/Math.PI)
      for(let j=Math.floor(-x0/iw);x0+j*iw<w;j++){
        const x=x0+j*iw
        ctx.save()
        ctx.translate(x+(j%2?iw:0),top)
        if(j%2)ctx.scale(-1,1)
        ctx.drawImage(sky,0,0,iw+1,ih+1)
        if(top>0){
          const fade=ctx.createLinearGradient(0,0,0,ih*.26)
          fade.addColorStop(0,'#264456');fade.addColorStop(1,'#26445600')
          ctx.fillStyle=fade;ctx.fillRect(0,-1,iw+1,ih*.27)
        }
        ctx.restore()
      }
    }
    const air=ctx.createLinearGradient(0,top+ih*.44,0,top+ih*.94)
    air.addColorStop(0,'#15233129');air.addColorStop(.65,'#675c4612');air.addColorStop(1,'#c2ba9e6e')
    ctx.fillStyle=air;ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#bbb6a1';ctx.fillRect(0,top+ih,w,h*3)
    for(const [x,z,sz] of [[34,-15,76],[62,168,71],[124,54,48],[-27,92,44],[85,2,39]]){
      const k=this.project(x,0,z)
      if(!k||k.d<12||Math.abs(k.x-w*.5)>w)continue
      ctx.globalAlpha=.79
      ctx.drawImage(this.smoke,k.x-k.s*sz*.11,k.y-k.s*sz,k.s*sz*.5,k.s*sz)
      ctx.globalAlpha=1
    }
  }
  finish(){
    this.backdrop()
    if(this.r.hardware)return
    this.surface.putImageData(this.buf,0,0)

  }
  lightMap(m){
    sunlight(m,this.shade)
    if(this.r.hardware)this.r.texture(1,1024,2048,this.shade)
  }
}
