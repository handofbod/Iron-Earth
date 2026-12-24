import {MIN,bit,column} from './soil.js'
import {W,D,cell,rng} from './field.js'
import {Mesh,tint,tau} from './mesh.js'
const choose=(r,arr)=>arr[Math.floor(r()*arr.length)]
const WALL=[0xc8b598,0xcdc1a8,0xb8aa95,0x998c79]
const TRIM=[0x536c69,0x775545,0x4c5c57,0x6b6350]
const SLATE=[0x5d6466,0x865440,0x626266,0x57534a]
const palette=[0x68794a,0x53653f,0x748254,0x596946,0x7f8a5b]
export function terrain(m,x0=0,z0=0,x1=W,z1=D){
 const geo=new Mesh(),r=rng(843)
 const grass=m.id==='redoubt'?0x907e61:m.id==='orchard'?0x788752:0x888958
 for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++){
   const i=cell(x,z),a=m.altered[i],road=m.road[i],y=m.soil[i],v=r()
   let c=road===2?0xab987e:road?0x978965:grass,tex=road===2?3:road?2:1
   if(a||y!==0){tex=y>0?5:4;c=y>0?0x886644:y<0?0x785639:0x92714b}
   const biome=1+.066*Math.sin(x*.43+z*.2)+.042*Math.sin(.81*z-x*.2)
   const colour=tint(c,(.955+v*.09)*(road?1:biome))
   geo.quad([x,y,z],[x+1,y,z],[x+1,y,z+1],[x,y,z+1],colour,tex,x*32,z*32,32,32)
   if(m.gaps[i]){
     const blocks=column(m,i)
     for(let h=MIN;h<y;h++){
       const below=h===MIN||!!(blocks&bit(h-1)),above=!!(blocks&bit(h))
       if(below&&!above)geo.quad([x,h,z],[x+1,h,z],[x+1,h,z+1],[x,h,z+1],0x785639,4,x*32,z*32,32,32)
       if(above&&!below)geo.quad([x,h,z+1],[x+1,h,z+1],[x+1,h,z],[x,h,z],0x503821,13)
     }
   }
   const edge=(xx,zz,x2,z2,j,scale)=>{
     const bot=m.gaps[j]?MIN:m.soil[j]
     for(let top=y;top>bot;top--){
       const layer=bit(top-1)
       if(m.gaps[i]&layer||top<=m.soil[j]&&!(m.gaps[j]&layer))continue
       const mid=Math.max(top-1,bot),c=tint(0x866043,scale*(top<0?.8:1))
       geo.quad([xx,top,zz],[x2,top,z2],[x2,mid,z2],[xx,mid,zz],c,13,(x+z)*52,top*47,53,(top-mid)*47)
       if(top===y&&top>=0&&!a)geo.quad([xx-.001*(z2-zz),top,zz+.001*(x2-xx)],[x2-.001*(z2-zz),top,z2+.001*(x2-xx)],[x2-.001*(z2-zz),top-.09,z2+.001*(x2-xx)],[xx-.001*(z2-zz),top-.09,zz+.001*(x2-xx)],0x777439,14)
     }
   }
   if(x>0)edge(x,z,x,z+1,i-1,1.1)
   if(x<W-1)edge(x+1,z+1,x+1,z,i+1,.72)
   if(z>0)edge(x+1,z,x,z,i-W,1.03)
   if(z<D-1)edge(x,z+1,x+1,z+1,i+W,.86)
 }
 return geo
}
// A separate mesh for ground details keeps excavations free of floating foliage.
export function verge(m,x0=0,z0=0,x1=W,z1=D){
 const mesh=new Mesh(),r=rng(854+x0*731+z0*315)
 for(let i=0;i<(x1-x0)*(z1-z0)*1.13;i++){
   const x=x0+r()*(x1-x0),z=z0+r()*(z1-z0),j=cell(x,z)
   const v=r(),t=r(),a=r(),q=r()
   if(x<x0||x>=x1||z<z0||z>=z1||m.altered[j]||m.fixed[j]||m.soil[j]!==0)continue
   if(m.road[j]===2){
     const k=.015+.068*v
     mesh.triangle([x-k,.012,z],[x+k,.009,z-.02],[x,.009,z+k],tint(0x837662,.75+a*.55))
     if(a<.78)continue
   }
   const size=(.07+q*.27)*(m.road[j]?.41:m.id==='redoubt'?.45:1)
   const col=tint(t<.45?0xa19a5e:0x82874e,.78+v*.47)
   for(let b=0;b<3;b++){
     const dx=Math.sin(a*6+b)*.056,dz=Math.cos(a*6+b)*.065
     const tipX=x+.07-dz*1.9,tipZ=z+dx*2
     mesh.triangle([x+dx,.003,z+dz],[x-dx,.002,z-dz],[tipX,size*(1-b*.16),tipZ],
       tint(col,.85+b*.114),1,(x+dx)*32,(z+dz)*32,(x-dx)*32,(z-dz)*32,tipX*32,tipZ*32)
   }
   if(!m.road[j]&&t<.059){
     mesh.quad([x-.04,size,z],[x+.04,size+.03,z-.01],[x+.05,size+.08,z-.025],[x-.022,size+.06,z],v>.36?0xbd4329:0xf4e1a3)
   }
 }
 return mesh
}
function house(g,o,r){
 const {x,z,w,d,h,style:k,type}=o,c=WALL[k],trim=TRIM[k],roof=SLATE[k],px=x+w*.5,pz=z+d*.5
 const church=type==='church'||type==='tower'
 const stone=church||k===3?8:6
 g.box(px,h*.5-.04,pz,w,h+.08,d,church?0xa49782:c,stone)
 g.box(px,.23,pz,w+.12,.49,d+.12,0x776e5b,8)
 g.box(px,h-.13,pz,w+.15,.25,d+.15,0x605846,7)
 const b=h>5?2:1
 if(type==='tower'){
   g.box(px,h-.1,pz,w+.4,.46,d+.4,0xa89981,8)
   g.box(px,h+.26,pz,w+.2,.23,d+.2,0x514e45)
   const top=[px,h+8.7,pz]
   for(const f of [-1,1]){
     g.triangle([x-.24,h+.3,pz+f*2.7],[x+w+.24,h+.3,pz+f*2.7],top,f===1?0x42474a:0x54595a,9)
     g.triangle([px+f*2.7,h+.3,z-.24],[px+f*2.7,h+.3,z+d+.24],top,f===1?0x393f40:0x62645b,9)
     for(let j=-1;j<=1;j+=2){
       g.box(px+j*.83,h-1.98,pz+f*(d*.5+.02),.84,2.37,.08,0x302f2c)
       g.box(px+f*(w*.5+.02),h-1.98,pz+j*.83,.08,2.37,.84,0x302f2c)
       for(let l=0;l<6;l++){
         g.box(px+j*.83,h-3+l*.33,pz+f*(d*.5+.065),.84,.09,.09,0x60594c)
         g.box(px+f*(w*.5+.065),h-3+l*.33,pz+j*.83,.09,.09,.84,0x60594c)
       }
     }
   }
   g.box(px,h+9,pz,.14,2,.15,0x50473b);g.box(px,h+9.26,pz,1.1,.15,.14,0x50473b)
   return
 }
 const rise=church?3.75:2.5
 for(const sign of [-1,1]){
   const ax=px+sign*(w/2+.32),y=h+rise
   g.quad([px,y,z-.32],[px,y,z+d+.32],[ax,h,z+d+.32],[ax,h,z-.32],tint(roof,sign<0?1.12:.76),9)
   g.box(ax,h-.04,pz,.17,.18,d+.7,0x373936)
   const side=pz+sign*d*.5
   // Pocked plaster on the roadside facades.
   if(!church){
     const xx=x+w*(sign===1?.215:.78),yy=1.72+(.22*k)
     for(let j=0;j<19;j++){
       const a=xx+Math.sin(j*71.7)*1.33,b=yy+Math.cos(j*62.13)*1.15,rad=.025+((j*31)%11)*.007
       const z0=side+sign*.009
       g.triangle([a-rad,b,z0],[a,b+rad*1.38,z0],[a+rad*1.22,b-rad,z0],0x88715b)
       g.triangle([a-rad*.6,b,z0+sign*.004],[a,b+rad*.65,z0+sign*.004],[a+rad*.64,b-rad*.5,z0+sign*.004],0x473d2e)
     }
   }
   g.triangle([x,h,side],[x+w,h,side],[px,h+rise,side],tint(c,sign>0?.89:1),stone)
   g.box(px,h+.68,side+sign*.011,.65,.85,.05,0x363837)
   g.box(px,h+.68,side+sign*.045,.09,.85,.04,trim)
   for(let j=0;j<2;j++){
    const end=j===0,width=end?w:d,across=end?d:w
    const slab=(off,cy,depth,width2,height,thick,col,tex=0)=>{
      const mx=end?x+off:px+sign*(across*.5+depth),mz=end?pz+sign*(across*.5+depth):z+off
      g.box(mx,cy,mz,end?width2:thick,height,end?thick:width2,col,tex)
    }
    const count=Math.max(2,Math.floor(width/2.38))
    for(let n=0;n<count;n++){
      const pos=(n+.5)*width/count
      for(let storey=0;storey<(church?1:b);storey++){
        const height=church?4.05:1.56,level=church?3.8:storey?4.15:1.62
        if(n===Math.floor(count/2)&&storey===0&&!church&&end){
          slab(pos,1.24,.035,1.35,2.56,.14,0x706455,8)
          slab(pos,1.19,.13,1.09,2.34,.07,0x48392a,7)
          slab(pos,2.57,.19,1.58,.16,.38,0x928776)
          slab(pos,.09,.19,1.6,.2,.62,0x867963,8)
          slab(pos+.35,1.19,.19,.085,.09,.09,0xd0a364)
          continue
        }
        slab(pos,level,.024,1.06,height,.085,0x283032)
        if(r()<.72)slab(pos,level+.26,.068,.92,height*.41,.018,0x4d5553)
        slab(pos,level,.09,.064,height,.034,0xb2a78d)
        slab(pos,level+.12,.09,1.05,.07,.045,0xb6a888)
        slab(pos,level-height/2,.08,1.35,.12,.25,0xb6a98f,8)
        if(!church){
          for(const side of [-1,1])slab(pos+.72*side,level,.05,.41,height,.08,trim,7)
        }else{
          slab(pos,level+height/2,.045,.62,.44,.06,0x2e3434)
          slab(pos+1.2,3.1,.14,.38,6.2,.38,0x93836c,8)
        }
      }
    }
   }
 }
 g.box(px,h+rise,pz,.21,.22,d+.6,0x5c564a,8)
 if(!church){
  const xx=x+w*.26,zz=z+1.4
  g.box(xx,h+1.26,zz,.85,3.38,.84,0x8b5c44,8)
  g.box(xx,h+3.07,zz,1,.21,.99,0x5a4b41,8)
  g.box(xx,h+3.24,zz,.66,.19,.61,0x343430)
 }
}
function tree(g,x,z,h,r,simple=false){
 const colour=choose(r,palette),radius=h*.29
 g.rod([x,-.4,z],[x+.25,h*.78,z-.2],h*.052,h*.022,0x52422e,6,7)
 const n=simple?3:5
 for(let a=0;a<n;a++){
  const t=a*2.52,dist=a<1?0:radius*(.41+.53*r())
  const u=x+Math.cos(t)*dist,v=z+Math.sin(t)*dist,y=h*(a?.66+r()*.3:.91)
  const sz=radius*(.75+r()*.45)
  if(!simple&&a)g.rod([x,h*.34,z],[u,y,v],.14,.065,0x534431,5,7)
  const c=tint(colour,.78+r()*.39)
  if(!simple)g.oval(u,y,v,sz*.68,sz*.71,sz*.68,tint(c,.82),5,4,11)
  else {
    for(let j=0;j<3;j++){
      const wx=Math.cos(j*1.05)*sz*1.44,wz=Math.sin(j*1.05)*sz*1.44
      g.quad([u-wx,y+sz*1.4,v-wz],[u+wx,y+sz*1.4,v+wz],[u+wx,y-sz*1.4,v+wz],[u-wx,y-sz*1.4,v-wz],c,15,0,0,128,128)
    }
  }
  if(!simple)for(let i=0;i<8;i++){
    const t=i*tau/8+r()*.34,xx=u+Math.sin(t)*sz*.65,zz=v+Math.cos(t)*sz*.65,yy=y+(r()-.49)*sz*1.27
    const s=sz*(.89+r()*.36),w=Math.cos(t)*s,d=-Math.sin(t)*s
    g.quad([xx-w,yy+s,zz-d],[xx+w,yy+s,zz+d],[xx+w,yy-s,zz+d],[xx-w,yy-s,zz-d],tint(c,.81+r()*.24),15,0,0,128,128)
  }
 }
}
function tank(g,x,z){
 const body=0x596044,steel=0x393d33,tyre=0x262827
 for(const s of [-1,1]){
  const a=x+1.42*s
  g.box(a,.52,z,.7,.98,5.51,tyre,10)
  for(let i=0;i<6;i++){
    let b=z-2.17+.87*i
    g.rod([a,.53,b],[a+s*.39,.53,b],.43,.43,steel,9)
    g.rod([a+s*.39,.53,b],[a+s*.45,.53,b],.25,.25,body,8)
  }
  g.box(a,1.05,z,1,.16,5.88,body,10)
 }
 g.box(x,1.23,z,3.1,.64,4.83,body,10)
 g.box(x,1.3,z+2.42,3.06,.21,1.04,body,10,0,.62)
 g.rod([x,1.44,z],[x,2.16,z],1.39,1.18,0x50573d,8,10)
 g.rod([x,2.1,z],[x,2.33,z],.62,.62,steel,9,10)
 g.rod([x+.27,1.88,z+.22],[x+1.88,2.22,z+3.66],.148,.11,body,10,10)
 g.rod([x+1.86,2.22,z+3.6],[x+2,2.24,z+3.94],.15,.15,steel,9,10)
 g.box(x-.85,2.55,z+.4,.03,1.46,.035,tyre)
 for(const s of [-1,1]){
   g.box(x+s*.68,1.271,z-2.43,.39,.17,.04,tyre)
   g.box(x+s*1.08,1.506,z-2.38,.24,.12,.16,0x776e50)
   for(let i=0;i<6;i++){
    g.box(x+s*1.413,.171+i*.157,z-2.76,.701,.053,.063,steel,10)
    g.box(x+s*1.413,.171+i*.157,z+2.76,.701,.053,.063,steel,10)
   }
 }
 g.box(x,1.72,z-1.372,.08,.21,.06,0xaca78d)
 g.box(x,1.72,z-1.374,.26,.071,.06,0xaca78d)
}
function mill(g,x,z,h,side){
 const f=side?-1:1
 g.box(x,h/2,z,6,h,6,0xd2bc98,8)
 g.box(x,.34,z,6.15,.72,6.15,0x82735e,8)
 g.box(x,h-.22,z,6.32,.44,6.32,0x554334,7)
 for(const s of [-1,1]){
   g.triangle([x-3.4,h,z+s*3.4],[x+3.4,h,z+s*3.4],[x,h+3.7,z],0x615a52,9)
   g.triangle([x+s*3.4,h,z-3.4],[x+s*3.4,h,z+3.4],[x,h+3.7,z],0x4a4741,9)
   g.box(x,1.24,z+s*3.02,1.55,2.48,.1,0x483529,7)
   for(const y of [4.2,7.4]){
     g.box(x+s*3.02,y,z,.1,1.56,.94,0x302b22)
     g.box(x+s*3.09,y-.79,z,.21,.14,1.25,0x7c6950)
   }
 }
 const ax=z+3.74*f
 g.rod([x,h-1,z+2.98*f],[x,h-1,ax+.34*f],.41,.31,0x413831,10,7)
 for(let i=0;i<4;i++){
   const angle=.54+i*Math.PI/2,dx=Math.cos(angle),dy=Math.sin(angle)
   const at=(u,v)=>[x+u*dx-v*dy,h-1+u*dy+v*dx,ax]
   g.rod(at(0,0),at(7.1,0),.14,.09,0x483628,5,7)
   g.quad(at(2,0),at(7,0),at(7,1.24),at(2,1.24),0xd9c6a1,11)
   g.rod(at(2,1.24),at(7,1.24),.065,.065,0x61472e,4)
   for(let j=2;j<=7;j++)g.rod(at(j,0),at(j,1.24),.047,.047,0x715538,4)
 }
}
function bunker(g,x,z,w,d,h){
 g.box(x,h/2,z,w,h,d,0x8a8679,6)
 g.box(x,h-.39,z,w+.34,.78,d+.34,0x67675d,6)
 g.box(x,h-.07,z,w+.48,.17,d+.48,0x979179,6)
 for(const s of [-1,1]){
   const face=z+s*d/2
   g.box(x,h-1.21,face,w*.67,.55,.08,0x302d25)
   g.box(x,h-1.21,face+s*.05,w*.59,.31,.06,0x151917)
   g.box(x,h-1.21,face+s*.1,.25,.57,.14,0x666558)
   for(const t of [-1,1])g.box(x+t*(w/2-.4),1,face,.78,2,.3,0x746f5d,6)
   g.box(x+s*w/2,1.1,z,.12,2.2,1.48,0x46483c,10)
   for(const y of [.36,1.74])g.box(x+s*(w/2+.06),y,z,.11,.14,1.48,0x262b27,10)
 }
}
function prop(g,o,r){
 const {type,x,z,w,d,h}=o,px=x+w*.5,pz=z+d*.5
 switch(type){
 case 'mill':mill(g,px,pz,h,o.style);break
 case 'bunker':bunker(g,px,pz,w,d,h);break
 case 'tree':tree(g,px,pz,h,r);break
 case 'hedge':
   g.box(px,.65,pz,w,1.26,.82,0x46512e,11)
   for(let j=0;j<w;j++){
     const xx=x+j+.5,cy=.84+.29*r(),c=choose(r,palette)
     for(const k of [0,1,2]){
       const u=Math.cos(k*1.26)*1.04,v=Math.sin(k*1.26)*.92,off=k===0?-.45:.25
       g.quad([xx-u,cy+1.12,pz+off-v],[xx+u,cy+1.12,pz+off+v],[xx+u,cy-.92,pz+off+v],[xx-u,cy-.92,pz+off-v],c,15,0,0,128,128)
     }
   }
   break
 case 'tent':
   g.box(px,.75,pz,w,1.5,d,0x6e7049,11)
   for(const s of [-1,1]){
     const u=px+s*(w*.5+.12),v=pz+s*(d*.5+.006)
     g.quad([px,h,z-.28],[px,h,z+d+.28],[u,1.42,z+d+.28],[u,1.42,z-.28],s===1?0x777850:0x898957,11)
     g.triangle([x,1.5,v],[px,h,v],[x+w,1.5,v],0x64653c,11)
     g.box(px,1,v,1.21,2,.055,0x2e3328,11)
     for(const t of [-1,1])g.rod([px+t*w*.5,1.5,v],[px+t*(w*.5+1.3),.07,v+s*.5],.022,.018,0x735433,4)
     for(let l=0;l<4;l++)g.box(px+s*w*.5,.94,z+.81+l*1.73,.058,.57,.91,0x373c2e,11)
   }
   break
 case 'house':case 'tower':case 'church':house(g,o,r);break
 case 'tank':tank(g,px,pz);break
 case 'bags':{
   const along=w>d,len=Math.max(w,d)
   for(let j=0;j<4;j++)for(let i=0;i<len;i++){
     const shift=i+.5+(j%2?-.17:.08)
     const a=along?x+shift:px,b=along?pz:z+shift
     const c=tint(0xa8996f,.85+r()*.23)
     g.oval(a,(j+.5)*h*.25,b,along?.603:.45,.176,along?.45:.603,c,7,4,14)
   }
 }break
 case 'boxes':
   for(let j=0;j<2;j++)for(let k=0;k<2;k++)for(let l=0;l<(j===k||j===0?2:1);l++){
    let a=x+.5+j,b=z+.5+k,cy=h/2*(l+.5)
    g.box(a,cy,b,.96,h/2,.95,0x846442,7)
    for(const v of [-1,1]){
     g.box(a+v*.36,cy,b,.107,h/2+.02,1,0x584f39,7)
     g.box(a,cy,b+v*.36,1.01,h/2+.02,.102,0x594f39,7)
    }
    g.box(a,cy,b+.48,.28,.13,.016,0xd5c89b)
   }
   break
 case 'wall':
   g.box(px,h/2,pz,w,h,d,0x9c907b,8)
   g.box(px,h,pz,w+.11,.113,d+.112,0xb1a790,8)
   break
 case 'rubble':
   for(let i=0;i<25;i++){
     const a=.25+r()*.44
     g.box(x+r()*w,r()*.7,z+r()*d,a,a*.74,a*.82,choose(r,[0x736955,0x938674,0x835338]),8,r()*3,r())
   }
   break
 case 'hay':
   g.rod([px-.83,.81,pz],[px+.83,.81,pz],.84,.84,0xb49053,12,14)
   for(const s of [-1,1]){
     g.rod([px+s*.56,.81,pz],[px+s*.56+.05,.81,pz],.85,.85,0x715636,12,0,false)
   }
   break
 case 'pole':
   g.rod([px,0,pz],[px,h,pz],.138,.1,0x554331,8,7)
   g.box(px,h-.45,pz,1.97,.14,.19,0x423324)
   for(const s of [-1,1]){
     g.box(px+s*.82,h-.28,pz,.11,.29,.11,0x757968)
     const end=({54:67,84:97,24:39,112:127})[z]
     if(end){
       let point
       for(let i=0;i<=12;i++){
         const q=i/12,next=[px+s*.82,h-.18-Math.sin(q*Math.PI)*.95,pz+(end-z)*q]
         if(point)g.rod(point,next,.018,.018,0x282622,3,0,false)
         point=next
       }
     }
   }
   break
 case 'hedgehog':
   for(const q of [[-.7,-.7,0],[0,-.7,-.72],[-.54,.65,-.54]]){
     const [a,b,c]=q
     g.rod([px+a,.73+b,pz+c],[px-a,.73-b,pz-c],.13,.13,0x4a443a,4,10)
   }
   g.box(px,.72,pz,.41,.38,.44,0x594c3c,10,.54)
 }
}
export function scenery(map){
 const g=new Mesh(),r=rng(926)
 for(const o of map.objects)prop(g,o,r)
 // Beyond the playable bocage, a belt of trees and rolling hills encloses the map.
 for(let i=0;i<54;i++){
   const angle=i/54*tau,x=W/2+Math.cos(angle)*(99+r()*26),z=D/2+Math.sin(angle)*(131+r()*29)
   g.oval(x,-4,z,18+r()*18,9+r()*13,20+r()*16,choose(r,palette),7,4)
 }
 for(let i=0;i<172;i++){
   const x=i%4===0?-r()*9:i%4===1?W+r()*9:r()*W
   const z=i%4===2?-r()*7:i%4===3?D+r()*8:r()*D
   tree(g,x,z,5+r()*9,r,true)
 }
 for(let s=0;s<2;s++)for(let i=0;i<23;i++){
   const x=s?W-2.75:2.75,z=6+i*6
   g.box(x,.66,z,.15,1.34,.17,0x625038,7)
   for(const h of [.58,1.05])g.box(x,h,z+3,.09,.126,6,0x735c43,7)
 }
 return g
}
