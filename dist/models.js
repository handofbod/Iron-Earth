import {hands,heldGrip} from './arms.js'
import {Mesh,tint,tau} from './mesh.js'
import {GUNNER,lengths} from './arsenal.js'
// Bevelled sections along the barrel, with continuous grain on wooden parts.
// Each row gives depth, centre height, half width and half height.
function contour(g,sections,color,texture=10){
 const profile=[[-.58,1],[.58,1],[1,.62],[1,-.64],[.59,-1],[-.59,-1],[-1,-.64],[-1,.62]]
 const light=[1.19,1.03,.83,.72,.58,.69,.97,1.26]
 let last
 for(let j=0;j<sections.length;j++){
   const [z,y,w,h]=sections[j]
   const ring=profile.map(([a,b])=>[a*w,y+b*h,z])
   for(let i=0;i<ring.length;i++){
     const k=(i+1)%ring.length
     if(last){
       const scale=texture===12?220:170
       g.quad(last[i],ring[i],ring[k],last[k],tint(color,light[i]),texture,last[i][2]*scale,0,z*scale,40)
     }
     if(j===0||j===sections.length-1)g.triangle([0,y,z],ring[i],ring[k],tint(color,.76),texture)
   }
   last=ring
 }
}
// A hollow, bevelled sight. Keep the opening clear along the line of aim.
function ring(g,z,y,inner,outer,depth,colour){
 const point=(i,r,d)=>[Math.cos(i*tau/20)*r,y+Math.sin(i*tau/20)*r,z+d]
 for(let i=0;i<20;i++){
   const a=point(i,inner,0),b=point(i+1,inner,0)
   const c=point(i+1,outer,0),d=point(i,outer,0)
   const light=1+.28*Math.sin(i*tau/20)
   g.quad(a,b,c,d,tint(colour,light),10)
   g.quad(b,a,point(i,inner,-depth),point(i+1,inner,-depth),0x191e20,10)
   g.quad(d,c,point(i+1,outer,-depth),point(i,outer,-depth),tint(colour,light*1.24),10)
 }
}
export function weapon(side,role){
 const frame=new Mesh(),handle=new Mesh(),bolt=new Mesh(),mag=new Mesh(),cartridge=new Mesh()
 const lid=new Mesh(),belt=new Mesh(),strip=new Mesh()
 let g=frame
 const smg=role===1,mg=role===GUNNER,bar=role===2&&!side,stg=role===2&&side,scope=role===3,carbine=role===4
 const garand=!side&&role===0,mauser=side&&(role===0||scope),boltRifle=mauser||scope
 const thompson=!side&&smg,mp40=side&&smg,g43=side&&carbine
 const steel=side?0x3c4448:0x454b46,edge=0x747975,blued=0x232a2d,dark=0x432c20
 const wood=side?0x814e32:carbine?0x885738:0x69422c
 const size=lengths[side][role]-.32
 const cyl=(z1,z2,y,r1,r2,col=steel,x=0,n=12,tex=10)=>g.rod([x,y,z1],[x,y,z2],r1,r2,col,n,tex)
 const block=(x,y,z,w,h,d,c=steel,tex=10,angle=0)=>g.box(x,y,z,w,h,d,c,tex,0,angle)
 const screw=(x,y,z,r=.005)=>{
  g.rod([x,y,z],[x,y+.003,z],r,r,edge,9)
  block(x,y+.003,z,.001,.001,r*1.35,0x202328)
 }
 const auto=smg||mg||bar||stg
 const metalStock=mp40||mg&&!side
 if(metalStock){
   if(mp40){
     for(const v of [-1,1]){
       g.rod([v*.039,-.046,-.048],[v*.046,-.062,.312],.009,.01,steel,8,10)
       block(v*.039,-.044,-.01,.017,.041,.051,blued)
     }
   }else{
     contour(g,[[.017,-.018,.047,.046],[.134,-.032,.025,.024],[.311,-.046,.029,.068]],steel)
   }
   block(0,-.085,.315,.092,.128,.015,blued)
 }else if(mg||stg){
   contour(g,[[-.025,0,.044,.043],[.041,-.01,.037,.034],[.193,-.025,.046,.057],
     [.28,-.037,.05,.068],[.317,-.035,.05,.065]],mg?dark:wood,12)
   block(0,-.035,.321,.093,.127,.009,steel)
 }else{
   contour(frame,[[-.084,-.031,.036,.036],[-.026,-.035,.052,.042],[.023,-.048,.044,.043],
     [.073,-.069,.038,.04],[.127,-.068,.043,.062],[.192,-.062,.052,.086],
     [.293,-.061,.058,.096],[.317,-.062,.054,.094]],wood,12)
   contour(frame,[[.31,-.061,.059,.099],[.32,-.061,.059,.098]],blued)
   if(auto)contour(frame,[[-.019,-.032,.053,.051],[.006,-.034,.051,.05]],steel)
 }
 if(auto&&!bar){
   block(0,-.101,-.067,.047,.131,.057,blued,10,-.21)
   for(const v of [-1,1])block(v*.024,-.11,-.065,.008,.1,.049,side?dark:wood,12,-.21)
 }
 block(0,-.101,-.129,.018,.011,.088,blued)
 block(0,-.076,-.171,.018,.058,.014,blued)
 block(0,-.076,-.087,.018,.058,.014,blued)
 block(0,-.072,-.123,.009,.037,.012,edge,10,.26)
 // Shared grip points keep the wrists aligned across the different stocks.
 cyl(-.17,-size,.012,.026,mg||bar?.022:.013,steel)
 if(!mg&&!bar){
   cyl(-size+.042,-size+.002,.012,.021,.019,blued)
   cyl(-size+.002,-size,.012,.014,.014,0x111619)
 }
 if(mp40){
   block(0,-.033,-.157,.069,.055,.295,0x45352b)
 }else{
   contour(g,[[.033,-.012,.037,.033],[-.013,-.016,.047,.044],[-.265,-.016,.047,.044],
     [-.307,-.013,.042,.039]],auto?steel:wood,auto?10:12)
 }
 if(!auto||bar||smg&&!side){
   const end=smg?-.428:bar?-.568:-size+(garand?.112:carbine?.158:.155)
   contour(g,[[-.281,-.015,.044,.043],[-.35,-.015,.046,.045],
     [end+.048,-.012,.036,.035],[end,-.009,.033,.029]],wood,12)
   if(!bar&&!smg)contour(g,[[-.254,.023,.032,.022],[-.32,.022,.035,.026],
     [end+.03,.018,.029,.021],[end,.016,.023,.017]],tint(wood,.84),12)
   for(const sign of [-1,1]){
     block(sign*.045,-.006,-.354,.002,.009,.099,dark,12)
     block(sign*.045,-.012,-.355,.002,.002,.094,tint(wood,1.38),12)
   }
   contour(g,[[end+.033,.001,.038,.046],[end+.011,.001,.037,.045]],blued)
   if(garand||boltRifle)cyl(end+.156,end+.139,0,.046,.046,steel)
 }
 if(garand){
   cyl(-.648,-size+.022,-.018,.018,.017,blued)
   cyl(-size+.039,-size+.017,-.018,.02,.02,steel)
   block(0,-.001,-size+.048,.043,.044,.024,steel)
   block(0,-.073,-.184,.063,.027,.106,blued)
   block(-.047,.015,-.151,.008,.033,.037,blued)
   for(let i=0;i<5;i++)block(-.052,.017,-.139-i*.006,.004,.02,.002,edge)
 }else if(thompson){
   cyl(-.304,-size+.018,.015,.021,.018,steel)
   block(0,-.016,-.355,.066,.074,.138,wood,12)
   block(0,.01,-.299,.086,.078,.035,blued)
 }else if(bar){
   cyl(-.55,-.751,-.023,.017,.016,blued)
   cyl(-.809,-size+.002,.012,.023,.029,steel)
   cyl(-size+.002,-size,.012,.02,.02,blued)
   for(let k=0;k<4;k++)cyl(-.842-k*.011,-.847-k*.011,.012,.027,.028,blued)
 }else if(g43){
   contour(g,[[-.287,.032,.037,.022],[-.42,.039,.032,.021],[-.576,.031,.024,.014]],wood,12)
   cyl(-.548,-.573,.011,.049,.046,blued)
 }else if(mauser){
   cyl(-size+.156,-size+.039,-.016,.004,.004,steel)
   block(0,-.012,-size+.133,.022,.019,.081,blued)
 }
 if(!smg&&!mg&&!stg)cyl(-.297,-.311,.002,.049,.049,blued)
 if(smg||bar||carbine){
   g=mag
   const angle=smg?0:bar?.065:.1
   const height=smg?.24:bar?.154:g43?.113:.127
   const depth=smg?.068:bar?.116:g43?.105:.084
   const center=smg?-.101:bar?-.104:-.086
   block(0,center,-.225,.058,height,depth,blued,10,angle)
   for(const sign of [-1,1])for(const z of [-.246,-.209])
     block(sign*.029,center-.012,z,.004,height-.039,.008,steel,10,angle)
   block(0,center-height*.49,-.225-height*.49*angle,.065,.009,depth+.005,steel,10,angle)
 }
 g=frame
 if(stg){
   cyl(-.29,-.545,.045,.019,.014,blued)
   contour(g,[[-.296,.004,.047,.047],[-.349,.006,.046,.047],[-.514,.009,.034,.038]],steel)
   for(const sign of [-1,1])for(let i=0;i<5;i++){
     const x=sign*(.046-i*.002)
     block(x,.016,-.348-i*.034,.005,.014,.023,0x171b1c)
     block(x,-.003,-.348-i*.034,.004,.003,.024,edge)
   }
   block(0,.023,-.531,.036,.073,.026,steel)
   g=mag
   for(let i=0;i<6;i++){
     const z=-.219-.0018*i*i
     block(0,-.063-i*.036,z,.059,.046,.096,blued,10,.1*i)
     for(const sign of [-1,1])for(const offset of [-.026,0,.026])
       block(sign*.03,-.063-i*.036+offset*.1*i,z+offset,.003,.042,.006,steel,10,.1*i)
   }
 }
 if(mg&&side){
   contour(g,[[-.295,.01,.044,.043],[-.39,.01,.042,.041],[-size+.09,.01,.033,.034]],steel)
   for(let i=0;i<8;i++){
     const z=-.386-i*.053
     block(0,.052-i*.00092,z,.024,.003,.034,0x111718)
     block(-.043+i*.0011,.009,z,.004,.025,.035,0x151b1e)
   }
   block(.041,.009,-.512,.009,.042,.3,blued)
   cyl(-size+.103,-size+.055,.012,.035,.025,blued)
   cyl(-size+.055,-size+.002,.012,.024,.042,steel)
   cyl(-size+.002,-size,.012,.035,.035,0x101416)
   g=mag
   g.rod([-.138,-.064,-.18],[-.04,-.064,-.18],.103,.103,0x454f42,16,10)
   for(const [x,r,c] of [[-.139,.098,blued],[-.142,.093,0x59604a],[-.145,.073,0x363d32],[-.148,.068,0x535a43],[-.151,.023,steel]])
     g.rod([x,-.064,-.18],[x-.004,-.064,-.18],r,r,c,16,10)
   block(-.158,-.064,-.18,.009,.019,.085,edge)
 }
 if(mg&&!side){
   block(0,-.006,-.171,.128,.108,.388,steel)
   cyl(-.345,-size+.061,.01,.041,.041,steel)
   cyl(-size+.071,-size+.002,.012,.034,.032,blued)
   cyl(-size+.002,-size,.012,.02,.02,0x101416)
   for(let i=0;i<13;i++){
     const z=-.389-i*.045
     g.rod([0,.048,z],[0,.052,z],.012,.012,0x111517,8)
     for(const sign of [-1,1]){
       g.rod([sign*.038,.01,z-.018],[sign*.042,.01,z-.018],.012,.012,0x131719,8)
     }
   }
   g=mag
   block(-.151,-.105,-.19,.145,.197,.178,0x555941)
   block(-.151,-.006,-.19,.153,.019,.187,0x353a2d)
   block(-.151,-.198,-.19,.15,.012,.184,0x404432)
   for(const z of [-.243,-.135])block(-.225,-.103,z,.005,.14,.009,0x696a50)
   block(-.151,-.031,-.096,.048,.062,.009,0x34392e)
   block(-.151,-.027,-.089,.032,.039,.006,0x909076)
 }
 g=frame
 if(mp40){
   cyl(-.016,-.409,.008,.043,.035,0x313735)
   cyl(-.386,-.418,.009,.043,.044,steel)
   cyl(-.466,-.49,.012,.029,.029,blued)
   block(0,-.025,-.362,.054,.044,.109,0x352e28)
   block(0,-.014,-.448,.015,.014,.095,steel)
   for(let i=0;i<4;i++)cyl(-.012-i*.008,-.016-i*.008,.008,.046,.046,blued)
 }
 // Side plates, pin heads, stock screws and narrow worn edges.
 if(!mp40)for(const v of [-1,1]){
   const w=mg&&!side?.064:.047
   block(v*w,.012,-.149,.003,.004,.229,edge)
   for(const z of [-.034,-.192,-.257]){
     g.rod([v*w,-.009,z],[v*(w+.004),-.009,z],.007,.007,auto?edge:blued,8,10)
     block(v*(w+.004),-.009,z,.001,.002,.009,0x161d1e)
   }
 }
 if(mg){
   // Feed tray and hinge. The cover's local origin is its front pin.
   block(0,.034,-.184,.117,.03,.24,blued)
   block(0,.043,-.184,.162,.013,.147,edge)
   block(0,.055,-.305,.105,.03,.024,steel)
   g.rod([-.064,.071,-.305],[.064,.071,-.305],.008,.008,edge,9,10)
   g=lid
   block(0,.002,.121,side?.106:.132,.012,.242,steel)
   block(0,.009,.113,.071,.004,.196,blued)
   block(0,.001,.231,.093,.019,.02,edge)
   for(let j=0;j<3;j++)block(0,.003,.062+j*.041,.06,.012,.023,0x373e40)
   for(const v of [-1,1])block(v*.044,.009,.145,.003,.003,.146,edge)
   for(const v of [-1,1])screw(v*.042,.008,.035)
   g=belt
   cyl(-.122,-.21,0,.01,.009,0xc19858,0,8)
   cyl(-.21,-.236,0,.008,.001,0xb5734d,0,7)
   block(0,0,-.163,.022,.021,.019,blued)
 }else if(auto){
   if(!mp40){
     const height=bar?.05:stg?.055:.045
     block(0,.023,-.145,.093,height,.31,steel)
     for(const v of [-1,1]){
       block(v*.047,.035,-.155,.003,.004,.273,edge)
       block(v*.047,.003,-.16,.003,.012,.19,blued)
       if(stg)block(v*.048,-.018,-.182,.004,.008,.138,edge)
     }
     if(bar)block(0,.049,-.141,.045,.004,.142,blued)
   }
   g=bolt
   block(0,.025,-.162,.048,.029,.109,blued)
 }else{
   contour(g,[[.023,.023,.034,.021],[-.025,.025,.041,.024],[-.241,.025,.041,.024],
     [-.272,.021,.031,.019]],blued)
   block(0,.049,-.144,.053,.004,.108,0x111719)
   for(const v of [-1,1]){
     block(v*.041,.033,-.135,.01,.032,.218,steel)
     block(v*.043,.037,-.084,.013,.025,.08,steel)
     screw(v*.029,.054,-.064)
     screw(v*.029,.054,-.197)
   }
   g=bolt
   if(boltRifle){
     cyl(-.056,-.185,.049,.022,.021,edge)
     cyl(-.026,-.058,.049,.023,.023,steel)
     cyl(-.056,-.064,.049,.023,.023,blued)
     block(0,.069,-.046,.014,.01,.042,steel)
   }else{
     contour(g,[[-.038,.047,.024,.014],[-.067,.047,.028,.019],
       [-.169,.047,.027,.015],[-.19,.041,.022,.009]],g43?blued:steel)
     block(0,.064,-.087,.021,.003,.059,blued)
     if(garand)block(.028,.048,-.146,.025,.023,.051,edge)
   }
 }
 g=bolt
 if(boltRifle){
   g=handle
   g.rod([.025,.036,-.077],[.084,.007,-.061],.01,.009,edge,9,10)
   g.oval(.088,.001,-.057,.019,.018,.018,steel,9,5)
 }else if(mp40||stg||g43||bar){
   const y=mp40?.021:.035
   g.rod([-.028,y,-.159],[-.079,y,-.159],.009,.01,steel,9,10)
   g.rod([-.064,y,-.159],[-.083,y,-.159],.014,.014,blued,9,10)
 }else{
   block(.05,.014,-.136,.017,.029,.195,steel)
   block(mg?.086:.066,.023,-.161,mg?.058:.038,.016,.026,edge)
 }
 g=frame
 if(!role||scope){
   g=strip
   if(mauser&&!scope)block(0,.069,-.091,.026,.121,.012,edge)
   if(garand){
     block(0,.054,-.091,.056,.094,.005,blued)
     for(const v of [-1,1]){
       block(v*.026,.054,-.108,.005,.077,.036,steel)
       for(const y of [.028,.08])block(v*.029,y,-.107,.003,.006,.035,edge)
     }
   }
   g=cartridge
   cyl(-.094,-.1,.022,.011,.011,0xe7b458,0,9)
   cyl(-.1,-.104,.022,.009,.009,0x855626,0,9)
   cyl(-.104,-.155,.022,.011,.01,0xd79e3c,0,9)
   cyl(-.155,-.163,.022,.01,.007,0xdaa955,0,9)
   cyl(-.163,-.191,.022,.007,.001,0xae6440,0,8)
   cyl(-.093,-.094,.022,.0045,.0045,0x7c5a32,0,8)
   g=frame
 }else if(!mg){
   g=cartridge
   const top=smg?.017:stg?-.039:-.026
   cyl(-.193,-.254,top,.009,.008,0xc69842,0,8)
   if(!smg)cyl(-.254,-.274,top,.007,.001,0xb5734d,0,7)
   g=frame
 }
 // Keep the breech clear for the stripper clip and individual rounds.
 const post=-size+(mg?.132:garand?.065:.042)
 if(!scope){
   if(garand||thompson||bar||!side&&carbine){
     const rear=bar?-.072:-.032
     block(0,.056,rear,.066,.018,.043,steel)
     block(0,.069,rear,.024,.015,.012,blued)
     ring(g,rear+.005,.088,thompson?.012:.015,.021,.008,blued)
     for(const v of [-1,1]){
       if(garand){
         block(v*.03,.069,rear,.011,.039,.046,steel)
         g.rod([v*.034,.066,rear],[v*.047,.066,rear],.019,.019,blued,16,10)
         g.rod([v*.047,.066,rear],[v*.049,.066,rear],.014,.014,steel,16,10)
         for(let k=0;k<12;k++){
           const a=k*tau/12
           block(v*.042,.066+.019*Math.sin(a),rear+.019*Math.cos(a),.013,.003,.003,edge)
         }
       }else if(thompson||bar){
         block(v*.031,.071,rear-.01,.006,.051,bar?.062:.048,blued)
       }else block(v*.026,.068,rear,.007,.028,.034,steel)
     }
   }else if(mg){
     // Raised above the feed cover, including its rear locking tab.
     const rear=side?-.352:-.021
     block(0,.073,rear,.052,.054,.026,steel)
     if(side){
       block(0,.093,-.402,.035,.012,.117,blued)
       block(0,.102,-.398,.049,.009,.023,edge)
       block(0,.102,rear,.057,.014,.018,steel)
       for(const v of [-1,1])block(v*.019,.118,rear,.021,.02,.015,blued)
     }else{
       ring(g,rear+.005,.128,.016,.022,.009,blued)
       block(0,.099,rear,.02,.021,.014,steel)
       for(const v of [-1,1])block(v*.028,.111,rear,.007,.084,.012,steel)
     }
   }else{
     const rear=mp40?-.075:-.303
     const length=mp40?.036:.119
     block(0,.052,rear-length*.5,.043,.015,length,blued)
     block(0,.065,rear-length*.5,.031,.008,length,steel)
     if(!mp40){
       for(let k=1;k<=7;k++)block(-.008,.07,rear-length*k/8,.013,.002,.003,edge)
       block(0,.071,rear-length*.68,.052,.009,.019,blued)
     }
     block(0,.069,rear,.052,.012,.015,steel)
     for(const v of [-1,1])block(v*.017,.081,rear,.019,.014,.014,blued)
   }
   const rise=mg?.04:0
   block(0,.04+rise/2,post,.03,.054+rise,.026,blued)
   block(0,.075+rise,post,.006,.024,.012,blued)
   block(0,.087+rise,post,.006,.002,.01,0xb8b69d)
   if(side&&!mg)ring(g,post+.009,.082,.022,.026,.018,steel)
   else if(!thompson&&!mg){
     for(const v of [-1,1])g.rod([v*.012,.056,post],[v*.021,.099,post],.004,.003,steel,7)
   }
 }
 if(scope){
   for(const z of [-.224,-.07])block(0,.083,z,.048,.067,.037,blued)
   cyl(.039,-.344,.112,.037,.033,steel)
   cyl(.06,-.025,.112,.044,.043,blued)
   cyl(.062,.059,.112,.033,.033,0x263939)
   cyl(.063,.062,.112,.024,.024,0x18252a)
   g.oval(-.014,.125,.064,.01,.004,.001,0x628485)
   for(const z of [-.224,-.07]){
     cyl(z+.018,z-.018,.112,.043,.043,blued)
     for(const v of [-1,1])block(v*.039,.106,z,.014,.026,.028,steel)
   }
   for(const z of [.041,.05,.059])cyl(z,z-.004,.112,.045,.045,steel)
   if(side)cyl(-.279,-.37,.112,.044,.054,blued)
   else cyl(-.279,-.404,.112,.034,.036,blued)
   g.rod([0,.134,-.15],[0,.172,-.15],.024,.024,steel,12,10)
   g.rod([0,.166,-.15],[0,.179,-.15],.03,.03,blued,12,10)
   g.rod([-.027,.112,-.15],[-.061,.112,-.15],.021,.021,steel,10,10)
 }
 if(mg||bar)frame.box(0,-.027,-.752,.096,.049,.048,blued,10)
 return {mesh:frame,size,bolt,handle,mag,cartridge,strip,lid,belt,...hands(side,false,auto&&!bar)}
}
export function bipod(folded=false){
 const legs=new Mesh()
 for(const sign of [-1,1]){
   const x=sign*(folded?.037:.203),y=folded?-.06:-.365,z=folded?-.391:-.792
   legs.rod([sign*.035,-.025,-.752],[x,y,z],.014,.01,0x383d40,7,10)
   legs.box(x,y-.001,z,folded?.032:.064,.018,folded?.057:.092,0x252c30,10)
 }
 return legs
}
export function shovel(side){
 const g=new Mesh(),wood=0x805435,metal=0x4d5453
 heldGrip(g,side,.028,-.077,-.094)
 g.rod([0,-.22,.09],[0,.124,-.42],.023,.023,wood,10,12)
 g.rod([0,.049,-.31],[0,.144,-.469],.028,.034,metal,10,10)
 for(let s of [-1,1]){
   const a=[0,.123,-.415],b=[s*.134,.13,-.415],c=[s*.126,.278,-.64],d=[0,.35,-.709],e=[0,.255,-.571]
   g.quad(a,b,c,e,s<0?0x676d6b:0x454d4f,10)
   g.triangle(c,d,e,s<0?0x8f928a:0x5c6263,10)
   g.rod(b,c,.005,.003,0x939486,5)
   g.rod(c,d,.004,.003,0xb3b2a0,5)
 }
 g.rod([0,.113,-.408],[0,.248,-.556],.03,.012,0x394241,9,10)
 return g
}

export function pistol(side){
 const g=new Mesh(),bolt=new Mesh(),mag=new Mesh(),steel=0x3f484d,dark=0x232b30,edge=0x697073
 const size=side?.282:.254
 g.box(0,.003,side?-.072:-.096,.06,.047,side?.196:.245,steel,10)
 g.box(0,-.078,-.026,.049,.155,.086,dark,10,0,-.25)
 for(const s of [-1,1]){
   g.box(s*.027,-.079,-.026,.009,.133,.065,side?0x492e26:0x78482a,12,0,-.25)
   for(let i=0;i<10;i++)g.box(s*.033,-.025-i*.011,-.041+i*.003,.006,.003,.059,0x453123,10,0,side?0:.42)
   for(const y of [-.027,-.134])g.rod([s*.028,y,-.042-.25*(y+.027)],[s*.038,y,-.042-.25*(y+.027)],.006,.006,edge,9)
   g.rod([s*.029,.002,-.078],[s*.036,.002,-.078],.006,.006,edge,10)
   g.box(s*.033,.009,-.044,.009,.009,.047,dark,10)
   g.box(s*.038,.01,-.034,.004,.006,.022,edge,10)
 }
 g.box(0,-.059,-.095,.023,.009,.085,dark)
 g.box(0,-.033,-.132,.023,.055,.009,dark)
 g.box(0,-.024,-.093,.013,.036,.009,steel,10,0,.27)
 g.rod([0,.042,-.061],[0,.042,-size],.022,.019,steel,11,10)
 g.rod([0,.042,-size],[0,.042,-size-.002],.012,.012,0x111313,11)
 const front=side?.165:.252
 contour(bolt,[[.032,.044,.026,.023],[.017,.047,.032,.03],[-front+.014,.047,.032,.03],[-front,.046,.029,.027]],side?dark:steel)
 if(side){
   bolt.box(0,.077,-.097,.039,.004,.107,dark,10)
   bolt.rod([0,.059,-.068],[0,.059,-.16],.025,.023,steel,10,10)
   bolt.box(-.034,.057,-.007,.009,.012,.053,steel,10,0,-.3)
   g.rod([0,.04,-.169],[0,.04,-.195],.028,.022,dark,12,10)
 }else{
   bolt.box(.014,.076,-.104,.029,.004,.058,dark,10)
   bolt.box(.017,.077,-.104,.021,.003,.046,edge,10)
   bolt.rod([0,.017,-.212],[0,.017,-.248],.016,.016,dark,10,10)
 }
 bolt.box(0,.04,.033,.034,.024,.003,dark,10)
 bolt.rod([0,.043,.034],[0,.043,.036],.006,.006,edge,8)
 for(const s of [-1,1]){
   bolt.box(.019*s,.087,.006,.021,.024,.018,dark,10)
   bolt.box(.014*s,.091,.016,.005,.005,.002,0xe6dfb0)
   bolt.box(s*.032,.06,-front*.49,.002,.002,front*.92,edge,10)
   for(let i=0;i<(side?6:9);i++)bolt.box(s*.032,.044,.011-i*.007,.003,.031,.003,side?steel:dark,10,0,.23)
 }
 g.box(0,.042,.033,.016,.041,.022,steel,10,0,-.54)
 g.box(0,.067,-size+.018,.009,.053,.019,dark,10)
 g.box(0,.09,-size+.009,.006,.007,.003,0xf4ebc8)
 mag.box(0,-.096,-.018,.038,.151,.061,edge,10,0,-.25)
 mag.box(0,-.164,0,.056,.017,.087,dark,10,0,-.25)
 const cartridge=new Mesh()
 cartridge.rod([0,-.022,-.003],[0,-.022,-.073],.01,.009,0xc99445,8)
 return {mesh:g,bolt,mag,cartridge,size,...hands(side,true)}
}
export function grenade(side,held=false){
 const g=new Mesh(),green=0x50553a,metal=0x353d39
 if(held)heldGrip(g,side,side?.028:.065,side?-.093:-.013,.016)
 if(side){
   g.rod([0,-.198,0],[0,.065,0],.026,.02,0xa3774c,12,12)
   g.rod([0,-.202,0],[0,-.177,0],.031,.029,metal,11,10)
   g.rod([0,.037,0],[0,.068,0],.027,.03,metal,11,10)
   g.rod([0,.059,0],[0,.177,0],.063,.064,0x454d45,14,10)
   for(const h of [.065,.172])g.rod([0,h,0],[0,h+.006,0],.067,.067,0x626c60,14,10)
   g.box(0,.13,.064,.045,.005,.002,0xbab69f)
 }else{
   g.oval(0,-.006,0,.062,.086,.062,metal,9,6)
   for(let j=-2;j<=2;j++)for(let k=0;k<10;k++){
     const a=tau*k/10,d=.061-j*j*.0045
     g.box(Math.sin(a)*d,j*.03-.006,Math.cos(a)*d,d*.56,.027,.021,tint(green,1+j*.08),10,-a)
   }
   g.rod([0,.058,0],[0,.072,0],.048,.032,0xe1b74e,10)
   g.rod([0,.07,0],[0,.106,0],.029,.024,metal,9,10)
   g.box(.023,.105,0,.09,.012,.025,0x646b64,10)
   g.box(.072,.031,0,.012,.155,.026,0x5a625c,10,0,.09)
 }
 return g
}
export function standardMesh(side,phase){
 const g=new Mesh(),cream=0xf2ead5
 const point=(u,v)=>[2.25*u,-v*1.3-.12*u+.047*u*Math.cos(phase+u*7),.24*Math.sin(phase-u*8)*u]
 const band=(u,v,w,h,c,n)=>{
   for(let i=0;i<n;i++){
     const x=u+i*w/n,b=x+w/n
     g.quad(point(x,v),point(b,v),point(b,v+h),point(x,v+h),tint(c,.93+.12*Math.cos(phase-x*8)),11)
   }
 }
 if(!side){
   for(let i=0;i<13;i++){
     const u=i<7?.4:0
     band(u,i/13,1-u,1/13,i%2?cream:0xbf423b,i<7?6:10)
   }
   band(0,0,.4,7/13,0x24467c,4)
   for(let i=0;i<6;i++)for(let j=0;j<8;j++){
     const v=(i+.5)*7/78,x=(j+.5)*.05
     g.oval(...point(x,v),.016,.016,.023,cream,4,2)
   }
 }else{
   for(const [x,w,a,b,c] of [[0,.235,0,1,0x894236],[.235,.185,0,1,cream],[.42,.58,0,1,0x894236]]){
     band(x,a,w,b,c,Math.ceil(w*10))
   }
   for(const [y,h,c] of [[.34,.32,cream],[.39,.22,0x222627]]){
     for(let i=0;i<10;i++){
       const x=i*.1,u=x+.1
       const a=point(x,y),b=point(u,y),d=point(x,y+h),e=point(u,y+h)
       for(const v of [a,b,d,e])v[2]+=.009+(c===cream?0:.009)
       g.quad(a,b,e,d,c,11)
       for(const v of [a,b,d,e])v[2]-=c===cream?.018:.036
       g.quad(a,b,e,d,c,11)
     }
   }
   for(const z of [-.026,.026])for(let i=0;i<2;i++){
     const vs=[point(.26+i*.068,0),point(.328+i*.068,0),point(.328+i*.068,1),point(.26+i*.068,1)]
     for(const v of vs)v[2]+=z
     g.quad(...vs,0x222627,11)
   }
 }
 return g
}
