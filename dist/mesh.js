export const tau=Math.PI*2
const ch=x=>Math.max(0,Math.min(255,x|0))
export function tint(c,f){return ch((c>>16)*f)<<16|ch(((c>>8)&255)*f)<<8|ch((c&255)*f)}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const norm=a=>{const n=Math.hypot(...a)||1;return a.map(x=>x/n)}
const scale=t=>[1,32,32,32,32,32,29,71,43,45,180,124,270,51,57,1][t]||32
// Coordinates are metres, positive Y is up, north is negative Z.
export class Mesh{
  constructor(){this.data=[]}
  triangle(a,b,c,col,tex=0,ua=0,va=0,ub=128,vb=0,uc=128,vc=128){
    this.data.push(a[0],a[1],a[2],ua,va,col,tex,b[0],b[1],b[2],ub,vb,col,tex,c[0],c[1],c[2],uc,vc,col,tex)
  }
  quad(a,b,c,d,col,tex=0,u=0,v=0,w=0,h=0){
    if(!w)w=tex?Math.hypot(...sub(a,b))*scale(tex):1
    if(!h)h=tex?Math.hypot(...sub(b,c))*scale(tex):1
    this.triangle(a,b,c,col,tex,u,v,u+w,v,u+w,v+h)
    this.triangle(a,c,d,col,tex,u,v,u+w,v+h,u,v+h)
  }
  box(x,y,z,w,h,d,col,tex=0,angle=0,tilt=0){
    const cs=Math.cos(angle),sn=Math.sin(angle),co=Math.cos(tilt),si=Math.sin(tilt)
    const p=(a,b,c)=>{
      const u=a*w*.5,v=b*h*.5,l=c*d*.5,q=l*co+v*si
      return [x+u*cs-q*sn,y+v*co-l*si,z+u*sn+q*cs]
    }
    const a=p(-1,1,1),b=p(1,1,1),c=p(1,-1,1),e=p(-1,-1,1),f=p(-1,1,-1),g=p(1,1,-1),k=p(1,-1,-1),l=p(-1,-1,-1)
    const lit=tint(col,1.13),dark=tint(col,.61)
    this.quad(a,b,c,e,tint(col,.86),tex)
    this.quad(g,f,l,k,col,tex)
    this.quad(f,a,e,l,tint(col,1.03),tex)
    this.quad(b,g,k,c,tint(col,.7),tex)
    this.quad(f,g,b,a,lit,tex)
    this.quad(e,c,k,l,dark,tex)
  }
  // Tapered cylinders also make the helmet rim, stocks, branches and sleeves.
  rod(a,b,r,R,col,n=7,tex=0,caps=true){
    const axis=norm(sub(b,a)),u=norm(cross(axis,Math.abs(axis[1])<.9?[0,1,0]:[0,0,1])),v=cross(axis,u)
    let p,q
    for(let i=0;i<=n;i++){
      const ang=tau*i/n,s=Math.sin(ang),c=Math.cos(ang)
      const off=[0,1,2].map(k=>u[k]*c+v[k]*s)
      const next=a.map((x,k)=>x+r*off[k]),end=b.map((x,k)=>x+R*off[k])
      if(i){
        let l=1+off[1]*.19-off[0]*.16-off[2]*.072
        this.quad(p,q,end,next,tint(col,l*.94),tex)
        if(caps){this.triangle(a,p,next,tint(col,.79));this.triangle(b,q,end,tint(col,1.07))}
      }
      p=next;q=end
    }
  }
  oval(x,y,z,w,h,d,col,n=7,rings=4,tex=0){
    let prev
    for(let j=0;j<=rings;j++){
      const a=Math.PI*(j/rings-.5),k=Math.cos(a),l=Math.sin(a),row=[]
      for(let i=0;i<=n;i++){
        const b=tau*(i+.5)/n,s=Math.sin(b),c=Math.cos(b)
        row.push([x+w*k*c,y+h*l,z+d*k*s])
        if(i&&j){
          const light=.91+.23*Math.sin(a-1.5/rings)-.17*c-.055*s
          const fill=tint(col,light)
          if(j===1)this.triangle(prev[i],row[i],row[i-1],fill,tex,0,0,88,0,88,75)
          else if(j===rings)this.triangle(prev[i-1],prev[i],row[i],fill,tex,0,0,88,0,88,75)
          else this.quad(prev[i-1],prev[i],row[i],row[i-1],fill,tex)
        }
      }
      prev=row
    }
  }
  finish(){return new Float32Array(this.data)}
}
