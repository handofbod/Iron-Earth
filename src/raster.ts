// Perspective-correct, depth-tested software rasteriser. No object allocation in
// the draw loop. Geometry is an interleaved stream of xyz, uv, colour and texture.
const COLOR:usize=65536, DEPTH:usize=8454144, TEX:usize=16842752, LIGHT:usize=17367040
const INP:usize=16384, OUT:usize=17408
const NEAR:f32=.038
let w:i32=0,h:i32=0
let cx:f32=0,cy:f32=0,cz:f32=0,sy:f32=0,ay:f32=1,sp:f32=0,ap:f32=1
let focal:f32=0,halfX:f32=0,halfY:f32=0
let weapon:bool=false
let lr:f32=1,lg:f32=1,lb:f32=1
export function lighting(r:f32,g:f32,b:f32):void{lr=r;lg=g;lb=b}
export function frame(width:i32,height:i32):void{
  w=width;h=height;halfX=<f32>w*.5;halfY=<f32>h*.5
  memory.fill(COLOR,0,w*h*4)
  memory.fill(DEPTH,0,w*h*4)
}
export function view(x:f32,y:f32,z:f32,yaw:f32,pitch:f32,f:f32,overlay:bool):void{
  cx=x;cy=y;cz=z;sy=Mathf.sin(yaw);ay=Mathf.cos(yaw);sp=Mathf.sin(pitch);ap=Mathf.cos(pitch);focal=f
  weapon=overlay
}
@inline function get(a:usize,field:usize):f32{return load<f32>(a+field)}
@inline function set(a:usize,field:usize,v:f32):void{store<f32>(a+field,v)}
@inline function project(a:usize):void{
  let k:f32=1/get(a,8)
  set(a,0,halfX+get(a,0)*focal*k)
  set(a,4,halfY-get(a,4)*focal*k)
  set(a,8,k);set(a,12,get(a,12)*k);set(a,16,get(a,16)*k)
}
function clip():i32{
  let n:i32=0,a=INP+40
  for(let b=INP;b<INP+60;b+=20){
    let za=get(a,8),zb=get(b,8)
    if((za>=NEAR)!=(zb>=NEAR)){
      let t=(NEAR-za)/(zb-za),dest=OUT+n*20
      for(let j:usize=0;j<20;j+=4)set(dest,j,get(a,j)+(get(b,j)-get(a,j))*t)
      set(dest,8,NEAR);n++
    }
    if(zb>=NEAR){memory.copy(OUT+n*20,b,20);n++}
    a=b
  }
  return n
}
@inline function channel(a:i32):i32{return min(a,255)}
function triangle(a:usize,b:usize,c:usize,rgb:i32,id:i32):void{
  let t:usize
  if(get(b,4)<get(a,4)){t=a;a=b;b=t}
  if(get(c,4)<get(a,4)){t=c;c=a;a=t}
  if(get(c,4)<get(b,4)){t=b;b=c;c=t}
  let x0=get(a,0),y0=get(a,4),z0=get(a,8),u0=get(a,12),v0=get(a,16)
  let x1=get(b,0),y1=get(b,4),x2=get(c,0),y2=get(c,4)
  if(y0>=<f32>h||y2<=0||min(x0,min(x1,x2))>=<f32>w||max(x0,max(x1,x2))<=0)return
  let first=max(0,<i32>Mathf.ceil(y0-.5)),last=min(h,<i32>Mathf.ceil(y2-.5))
  if(first>=last)return
  let ax=x1-x0,ay=y1-y0,bx=x2-x0,by=y2-y0
  let area=ax*by-bx*ay
  if(abs(area)<.0001)return
  let k:f32=1/area
  let az=get(b,8)-z0,bz=get(c,8)-z0
  let au=get(b,12)-u0,bu=get(c,12)-u0
  let av=get(b,16)-v0,bv=get(c,16)-v0
  let zx=(az*by-bz*ay)*k,zy=(bz*ax-az*bx)*k
  let ux=(au*by-bu*ay)*k,uy=(bu*ax-au*bx)*k
  let vx=(av*by-bv*ay)*k,vy=(bv*ax-av*bx)*k
  let long=bx/by,top=ax/max(ay,.00001),bottom=(x2-x1)/max(y2-y1,.00001)
  let baseR=<i32>(<f32>((rgb>>16)&255)*lr),baseG=<i32>(<f32>((rgb>>8)&255)*lg),baseB=<i32>(<f32>(rgb&255)*lb)
  let tile= TEX+<usize>(id*16384),ground=id>=1&&id<=5
  let bias:f32=weapon?64:0
  for(let py=first;py<last;py++){
    let scan=<f32>py+.5,dy=scan-y0
    let l=x0+dy*long,r=scan<y1?x0+dy*top:x1+(scan-y1)*bottom
    let left=max(0,<i32>Mathf.ceil(min(l,r)-.5)),right=min(w,<i32>Mathf.ceil(max(l,r)-.5))
    if(right<=left)continue
    let dx=<f32>left+.5-x0,iz=z0+zy*dy+zx*dx,iu=u0+uy*dy+ux*dx,iv=v0+vy*dy+vx*dx
    let offset:usize=(py*w+left)*4
    for(let x=left;x<right;x++,offset+=4,iz+=zx,iu+=ux,iv+=vx){
      if(iz+bias<=load<f32>(DEPTH+offset)||iz<.005)continue
      let d:f32=1/iz
      let u=<i32>(iu*d),v=<i32>(iv*d)
      let lum:i32=128, warmth:i32=0
      if(id!=0){
        lum=load<u8>(tile+<usize>(((v&127)<<7)|(u&127)))
        if(id==15&&lum==0)continue
        if(ground){
          let shade=load<u8>(LIGHT+<usize>(((v>>2&2047)<<10)|(u>>2&1023)))
          lum=(lum*shade)>>7;warmth=(<i32>shade-119)>>2
        }
      }
      let fog=weapon?0:min(246,max(0,<i32>((d-5)*1.9968)))
      let g=(256-fog)*lum
      let red=channel((baseR*(g+warmth*171)+fog*25216)>>15)
      let green=channel((baseG*g+fog*26240)>>15)
      let blue=channel((baseB*(g-warmth*324)+fog*26496)>>15)
      store<i32>(COLOR+offset,red|(green<<8)|(blue<<16)|<i32>0xff000000)
      store<f32>(DEPTH+offset,iz+bias)
    }
  }
}
// Local transforms rotate about the model's pitch axis first, then yaw.
export function draw(start:usize,count:i32,ox:f32,oy:f32,oz:f32,yaw:f32,pitch:f32):void{
  let s=Mathf.sin(yaw),c=Mathf.cos(yaw),v=Mathf.sin(pitch),u=Mathf.cos(pitch)
  ox-=cx;oy-=cy;oz-=cz
  let end=start+count*28
  let left=halfX/focal,up=halfY/focal
  for(let p=start;p<end;p+=84){
    let mask:i32=31,any:i32=0
    for(let j:usize=0;j<3;j++){
      let q=p+j*28,out=INP+j*20
      let rx=get(q,0),ry=get(q,4),rz=get(q,8)
      let fz=ry*v+rz*u
      let x=ox+rx*c-fz*s,y=oy+ry*u-rz*v,z=oz+rx*s+fz*c
      let rx2=x*ay+z*sy,flat=x*sy-z*ay,ry2=y*ap-flat*sp,rz2=flat*ap+y*sp
      let flags=(rz2<NEAR?1:0)|(rx2< -rz2*left?2:0)|(rx2>rz2*left?4:0)|(ry2< -rz2*up?8:0)|(ry2>rz2*up?16:0)
      mask&=flags;any|=flags
      set(out,0,rx2);set(out,4,ry2);set(out,8,rz2)
      set(out,12,get(q,12));set(out,16,get(q,16))
    }
    if(mask!=0)continue
    let data=INP,n=3
    if(any&1){n=clip();data=OUT}
    if(n<3)continue
    for(let j=0;j<n;j++)project(data+j*20)
    let rgb=<i32>get(p,20),id=<i32>get(p,24)
    triangle(data,data+20,data+40,rgb,id)
    if(n==4)triangle(data,data+40,data+60,rgb,id)
  }
}

// Reuse an unchanged landscape when the player is standing still. Soldiers,
// flashes, the held weapon, the reticle and impact effects stay fully animated.
export function cache(save:bool):void{
  const buffer:usize=44040192
  if(save){
    memory.copy(buffer,COLOR,w*h*4)
    memory.copy(buffer+8388608,DEPTH,w*h*4)
  }else{
    memory.copy(COLOR,buffer,w*h*4)
    memory.copy(DEPTH,buffer+8388608,w*h*4)
  }
}
