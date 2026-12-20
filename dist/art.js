const $=s=>document.querySelector(s)
function rand(seed=33){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
const noise=rand()
function grit(c,contrast,wear) {
  const ctx=c.getContext('2d'),w=c.width,h=c.height
  const pix=ctx.getImageData(0,0,w,h),d=pix.data
  const grid=Array.from({length:5},(_,n)=>Float32Array.from({length:Math.ceil(w/(1<<n)+2)*Math.ceil(h/(1<<n)+2)},noise))
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue
    const x=i/4%w,y=(i/4/w)|0
    let v=0
    for(let n=0;n<grid.length;n++){
      const scale=1<<n,g=grid[n],cols=Math.ceil(w/scale+2),a=x/scale,b=y/scale,ix=a|0,iy=b|0,idx=iy*cols+ix,u=a-ix,t=b-iy
      v+=((1-u)*g[idx]+g[idx+1]*u)*(1-t)+((1-u)*g[idx+cols]+g[idx+cols+1]*u)*t
    }
    const light=1+(v-2.6)*contrast
    for(let j=0;j<3;j++)d[i+j]*=light
    if(v<1.66 && wear)d[i+3]*=Math.max(0,(v-1.45)*4)
  }
  ctx.putImageData(pix,0,0)
}
function drawTitle(){
  const c=$('#title'),ctx=c.getContext('2d'),w=c.width,h=c.height
  ctx.clearRect(0,0,w,h)
  ctx.save()
  ctx.font='400px Anton, sans-serif'
  const t='IRON EARTH',m=ctx.measureText(t)
  ctx.scale((w-8)/(m.actualBoundingBoxRight+m.actualBoundingBoxLeft),(h-8)/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))
  ctx.fillStyle='#f4f1e7'
  ctx.fillText(t,m.actualBoundingBoxLeft+4,m.actualBoundingBoxAscent+4)
  ctx.restore()
  ctx.globalCompositeOperation='destination-out'
  for(let i=0;i<2490;i++){
    const x=noise()*w,y=noise()*h,a=noise()**3*4.2+.15
    ctx.fillStyle='rgba(0,0,0,'+noise()**.45+')'
    ctx.beginPath()
    if(i%8===0)ctx.ellipse(x,y,a*3,.75,noise()*2,0,2*Math.PI)
    else ctx.ellipse(x,y,a,a*.65,noise()*6,0,2*Math.PI)
    ctx.fill()
  }
  ctx.globalCompositeOperation='source-over'
  grit(c,.09,true)
}
function flag(c,german){
  const w=c.width,h=c.height,ctx=c.getContext('2d')
  ctx.save();ctx.translate(-2,8);ctx.rotate(-.14)
  if(!german){
    for(let i=0;i<15;i++){ctx.fillStyle=i%2?'#e5dbc1':'#a04339';ctx.fillRect(0,i*17,w,18)}
    ctx.fillStyle='#2c445f';ctx.fillRect(0,0,155,119)
    ctx.fillStyle='#e6dcc3'
    for(let j=0;j<6;j++)for(let i=0;i<8;i++){
      const x=11+i*18.6,y=10+j*19.4
      ctx.beginPath()
      for(let k=0;k<10;k++){
        const angle=Math.PI*k/5-Math.PI/2,r=k%2?2.9:7.1
        ctx.lineTo(x+r*Math.cos(angle),y+r*Math.sin(angle))
      }
      ctx.fill()
    }
  }else{
    ctx.fillStyle='#626764';ctx.fillRect(0,0,w,h*2)
    for(const [line,size] of [['#181a19',1.08],['#e6e1d1',1],['#131616',.78]]){
      ctx.fillStyle=line
      ctx.save();ctx.translate(125,109);ctx.scale(size,size)
      ctx.fillRect(-85,-29,170,58);ctx.fillRect(-29,-85,58,170)
      ctx.restore()
    }
  }
  ctx.restore()
  const im=ctx.getImageData(0,0,w,h),d=im.data.slice()
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=i+j*.18, f=.72+.18*Math.cos(x/31)+.07*Math.sin(x/11)+.08*Math.cos(x/58)+.05*noise()
    const idx=(j*w+i)*4, ii=(Math.min(h-1,Math.max(0,j+Math.floor(8*Math.sin(x/44))))*w+i)*4
    for(let k=0;k<3;k++)im.data[idx+k]=d[ii+k]*f
    im.data[idx+3]=255*Math.max(0,Math.min(.98,(330-i)/165))
  }
  ctx.putImageData(im,0,0)
  grit(c,.34,true)
}
export function art(){
  document.fonts.load('400px Anton').then(drawTitle,drawTitle)
  document.querySelectorAll('.factions canvas').forEach((c,i)=>flag(c,i))
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const canvas=$('#embers'),ctx=canvas.getContext('2d')
  const sparks=Array.from({length:68},()=>({x:noise(),y:noise(),s:noise()*1.55+.3,v:noise()*.8+.2}))
  let last=0
  function frame(t){
    requestAnimationFrame(frame)
    if($('#menu').hidden||t-last<33)return
    const dt=Math.min(.06,(t-last)/1000);last=t
    const w=innerWidth,h=innerHeight
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    ctx.clearRect(0,0,w,h);ctx.fillStyle='#ffb65e';ctx.shadowColor='#ff6a18';ctx.shadowBlur=6
    for(const s of sparks){
      s.y-=s.v*dt*.083;s.x+=dt*(s.v*.03+.01*Math.cos(t*.001+s.x*20))
      if(s.y<.38||s.x>1){s.y=1.01;s.x=noise()}
      ctx.globalAlpha=Math.max(0,(s.y-.38)*(.9+.48*Math.cos(t*.003+s.x*100)))
      ctx.beginPath();ctx.ellipse(s.x*w,s.y*h,s.s*.62,s.s*1.7,.52,0,2*Math.PI);ctx.fill()
    }
  }
  requestAnimationFrame(frame)
}
