import {Mesh,tint,tau} from './mesh.js'
// All meshes face north, so the same poses can be used on either side.
const olive=0x686641,grey=0x48565a,leather=0x4b3425,web=0x89754d,boot=0x382e26
export function soldier(side,role){
 let g=new Mesh()
 const leg=new Mesh(),tunic=side?grey:olive,belt=side?0x443831:web,helmet=side?0x3d4a4c:0x575938,skin=0xb8835f
 leg.rod([0,-.01,0],[0,-.47,.02],.128,.101,tint(tunic,.81),6,11)
 leg.rod([0,-.42,.02],[0,-.78,0],.107,.072,tint(tunic,.7),6,11)
 leg.rod([0,-.57,0],[0,-.83,0],.1,.088,side?boot:0x766546,6,11)
 leg.box(0,-.834,-.057,.188,.143,.31,boot,10)
 leg.box(0,-.9,-.055,.195,.035,.32,0x211e1b)
 g.box(0,.93,0,.44,.32,.335,tint(tunic,.78),11)
 g.box(0,1.22,0,.48,.47,.338,tunic,11)
 g.box(0,1.015,0,.508,.089,.37,belt,11)
 for(const i of [-1,1]){
   g.box(.15*i,1.22,-.174,.13,.16,.034,tint(tunic,1.14),11)
   g.box(.138*i,1.064,-.211,.165,.134,.081,belt,11)
   g.rod([.12*i,1.016,-.202],[.187*i,1.467,-.134],.037,.044,belt,5,11)
   g.box(.183*i,1.425,.02,.072,.073,.34,belt,11)
 }
 g.box(0,1.27,.235,.398,.396,.24,tint(tunic,.72),11)
 g.box(0,1.365,.35,.37,.15,.047,belt,11)
 g.rod([-.252,1.049,.271],[.252,1.049,.271],.093,.093,0x726546,6,11)
 for(const i of [-1,1])g.box(.12*i,1.236,.376,.037,.325,.02,leather)
 g.rod([0,1.38,-.02],[0,1.57,-.06],.125,.1,skin,6)
 g.box(0,1.597,-.071,.262,.266,.25,skin,11)
 g.box(0,1.607,-.2,.183,.036,.017,0x503c2c)
 g.box(0,1.57,-.203,.055,.081,.061,skin)
 g.box(0,1.589,.04,.265,.208,.092,0x48382a)
 g.rod([0,1.651,-.054],[0,1.695,-.06],side?.215:.206,.206,helmet,11,10)
 g.rod([0,1.69,-.062],[0,1.79,-.064],.193,.16,helmet,10,10)
 g.rod([0,1.79,-.064],[0,1.842,-.068],.16,.09,tint(helmet,1.08),10)
 if(side)g.box(0,1.626,.044,.334,.112,.186,helmet)
 else g.rod([0,1.692,-.062],[0,1.721,-.064],.195,.19,0x71643f,10)
 for(const [shoulder,elbow,hand] of [
  [[-.247,1.37,-.011],[-.308,1.109,-.28],[-.065,1.327,-.561]],
  [[.245,1.387,-.016],[.363,1.132,-.151],[.119,1.306,-.31]]]){
   g.rod(shoulder,elbow,.127,.094,tunic,6,11)
   g.rod(elbow,hand,.092,.068,tint(tunic,.93),6,11)
   g.box(...hand,.132,.144,.13,leather)
 }
 g.box(-.346,1.302,-.091,.031,.102,.116,side?0x243038:0x8b8058)
 const body=g
 g=new Mesh()
 g.box(.111,1.361,-.274,.102,.116,.471,0x59402a,12)
 g.box(.072,1.387,-.512,.094,.102,.438,0x373732,10)
 g.rod([.072,1.408,-.535],[.072,1.408,role===1?-.777:-.957],.04,.026,0x34342e,7)
 if(role===2||role===1)g.box(.076,1.28,-.443,.071,.19,.104,0x303333)
 if(role===3)g.rod([.087,1.46,-.372],[.087,1.46,-.645],.041,.041,0x21211f,7)
 const sidearm=new Mesh()
 sidearm.box(.093,1.328,-.385,.066,.15,.093,leather,12,0,.22)
 sidearm.box(.093,1.416,-.46,.075,.074,.254,0x343b40,10)
 sidearm.rod([.093,1.416,-.52],[.093,1.416,-.625],.032,.023,0x292e34,7)
 return {body,leg,gun:g,sidearm}
}
function sleeve(g,from,to,hand,uniform){
 g.rod(from,to,.091,.059,uniform,10,11)
 const mid=from.map((v,i)=>v*.15+to[i]*.85)
 g.rod(mid,to,.067,.064,tint(uniform,.84),10,11)
 g.rod(to,hand,.061,.049,0x493626,9,12)
 g.oval(...hand,.062,.061,.071,0x553f2e,9,5,11)
 for(let i=0;i<4;i++){
  const z=hand[2]+(i-1.5)*.027
  g.rod([hand[0]-.013,hand[1]-.03,z],[hand[0]+.073,hand[1]-.018,z],.016,.015,tint(0x604a37,1-i*.07),7,11)
  g.rod([hand[0]+.073,hand[1]-.018,z],[hand[0]+.069,hand[1]+.036,z-.004],.016,.013,0x483424,6,11)
 }
 g.rod([hand[0]-.045,hand[1]+.015,hand[2]+.028],[hand[0]-.02,hand[1]+.089,hand[2]-.053],.028,.018,0x614930,8,11)
}
export function weapon(side,role){
 const frame=new Mesh(),trigger=new Mesh(),handle=new Mesh(),bolt=new Mesh(),mag=new Mesh(),hand=new Mesh(),clip=new Mesh(),uniform=side?grey:olive
 let g=frame
 const smg=role===1,mg=role===2,scope=role===3,carbine=role===4
 const steel=0x383d40,edge=0x5a6062,blued=0x252c30,wood=side?0x72432b:0x845233,dark=0x4b2e1b
 const size=smg?.54:mg?.92:carbine?.735:.869
 const cyl=(z1,z2,y,r1,r2,col=steel,x=0,n=12,tex=10)=>g.rod([x,y,z1],[x,y,z2],r1,r2,col,n,tex)
 const block=(x,y,z,w,h,d,c=steel,tex=10,angle=0)=>g.box(x,y,z,w,h,d,c,tex,0,angle)
 const screw=(x,y,z,r=.005)=>{
  g.rod([x,y,z],[x,y+.003,z],r,r,edge,9)
  block(x,y+.003,z,.001,.001,r*1.35,0x202328)
 }
 const grip=smg?-.285:mg?-.44:-.423
 sleeve(hand,[-.29,-.32,-.025],[-.105,-.109,grip+.071],[-.027,-.064,grip],uniform)
 sleeve(trigger,[.221,-.29,.229],[.064,-.128,.022],[.012,-.079,-.04],uniform)
 // Wooden butt, trigger group and guard.
 cyl(.365,-.062,-.054,.077,.042,smg&&side?blued:wood,0,10,12)
 block(0,-.066,.118,.103,.093,.322,smg&&side?steel:wood,12,.13)
 block(0,-.097,-.072,.043,.129,.05,dark,12,.28)
 block(0,-.092,-.133,.026,.02,.096,steel)
 block(0,-.073,-.173,.022,.062,.016,steel)
 // Receiver, operating rod, bolt and barrel.
 const auto=smg||mg
 cyl(-.17,-size,.012,.026,mg?.022:.013,steel)
 cyl(-size+.042,-size-.008,.012,.021,.019,blued)
 cyl(-size-.008,-size-.013,.012,.014,.014,0x111619)
 block(0,-.018,-.136,.094,.087,.35,auto?steel:wood,auto?10:12)
 if(!auto||!side){
   cyl(-.218,-size+.172,-.012,.046,.033,wood,0,10,12)
   block(0,-.012,-.37,.071,.054,.29,wood,12)
   if(!smg)cyl(-.268,-size+.205,.019,.032,.024,tint(wood,.87),0,10,12)
 }
 cyl(-.31,-.332,.002,.049,.049,blued)
 if(!smg)cyl(-size+.22,-size+.193,.001,.04,.04,steel)
 if(smg||mg&&!side||carbine){
   g=mag
   block(0,-.096,-.225,.058,smg?.226:.14,smg?.072:.104,blued,10,-.1)
   block(0,-.107,-.216,.063,.13,.008,edge)
 }
 g=frame
 if(mg&&side){
   cyl(-.303,-size+.102,.01,.041,.029,steel,0,8)
   for(let i=0;i<8;i++)block(0,.051-i*.001,-.39-i*.046,.02,.002,.027,0x171b1d)
   g=mag
   g.rod([-.138,-.064,-.18],[-.04,-.064,-.18],.103,.103,0x454f42,16,10)
   for(let i=0;i<5;i++)cyl(-.128,-.225,.025,.011,.011,0x997338,-.06-i*.021,8)
 }
 g=frame
 if(smg&&side)cyl(-.06,-.394,.008,.042,.035,0x313735)
 block(0,.027,-.112,.08,.044,.282,blued)
 block(0,.048,-.134,.071,.012,.207,steel)
 for(const v of [-1,1]){
   block(v*.041,.033,-.135,.01,.032,.218,edge)
   block(v*.043,.037,-.084,.013,.025,.08,steel)
   screw(v*.029,.054,-.064)
   screw(v*.029,.054,-.197)
 }
 g=bolt
 cyl(-.056,-.185,.049,.022,.021,edge)
 block(0,.056,-.141,.042,.007,.058,blued)
 if((side&&role===0)||scope){
   g=handle
   g.rod([.025,.036,-.077],[.084,.007,-.061],.01,.009,edge,9,10)
   g.oval(.088,.001,-.057,.019,.018,.018,steel,9,5)
 }else{
   block(.05,.014,-.136,.017,.029,.195,steel)
   block(.066,.023,-.161,.038,.016,.026,edge)
 }
 g=frame
 if(!role||scope){
   g=clip
   const count=scope?1:side?5:8
   if(!scope)block(0,.069,-.098,side?.026:.056,.121,.012,blued)
   for(let i=0;i<count;i++){
     const x=side||scope?0:i%2?.011:-.011,h=.022+(side?i:Math.floor(i/2))*.022
     cyl(-.09,-.166,h,.011,.009,0xc69842,x,8)
     cyl(-.166,-.191,h,.008,.001,0xb5734d,x,7)
   }
   g=frame
 }
 // The rear sight of a bolt rifle sits ahead of the breech.
 const shift=(side&&role===0)||scope?-.23:0
 g=new Mesh()
 // Aperture and post are aligned at the same elevation when aiming.
 block(0,.061,-.027,.066,.019,.049,steel)
 for(const i of [-1,1]){
   block(i*.022,.075,-.034,.012,.029,.037,blued)
   g.rod([i*.027,.076,-.03],[i*.038,.076,-.03],.011,.011,edge,12,10)
 }
 block(0,.068,-.036,.042,.008,.021,edge)
 for(let i=0;i<g.data.length;i+=7)g.data[i+2]+=shift
 frame.data.push(...g.data);g=frame
 const post=-size+.079
 block(0,.039,post,.031,.055,.032,blued)
 block(0,.071,post,.007,.024,.012,blued)
 block(0,.082,post,.007,.003,.011,0xd9d6bf)
 for(const v of [-1,1])block(v*.015,.074,post,.004,.039,.015,steel)
 if(scope){
   for(const z of [-.224,-.07])block(0,.083,z,.048,.067,.037,blued)
   cyl(.039,-.344,.112,.037,.033,steel)
   cyl(.06,-.025,.112,.044,.043,blued)
   cyl(.062,.059,.112,.033,.033,0x263939)
   cyl(-.279,-.37,.112,.044,.054,blued)
   g.rod([0,.134,-.15],[0,.172,-.15],.024,.024,steel,12,10)
 }
 return {mesh:frame,size,bolt,handle,trigger,mag,hand,clip}
}
export function shovel(side){
 const g=new Mesh(),wood=0x805435,metal=0x4d5453
 sleeve(g,[.224,-.31,.18],[.09,-.16,-.012],[.036,-.074,-.114],side?grey:olive)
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
 const g=new Mesh(),bolt=new Mesh(),mag=new Mesh(),hand=new Mesh(),steel=0x3f484d,dark=0x232b30,edge=0x697073
 const size=side?.282:.254,uniform=side?grey:olive
 sleeve(g,[.212,-.33,.34],[.043,-.155,.077],[.009,-.08,-.019],uniform)
 sleeve(hand,[-.31,-.305,.322],[-.105,-.14,.035],[-.051,-.079,-.062],uniform)
 g.box(0,.003,-.096,.06,.047,.245,steel,10)
 g.box(0,-.078,-.026,.049,.155,.086,dark,10,0,.25)
 for(const s of [-1,1]){
   g.box(s*.027,-.079,-.026,.009,.133,.065,side?0x492e26:0x78482a,12,0,.25)
   for(let i=0;i<10;i++)g.box(s*.033,-.025-i*.011,-.041+i*.003,.006,.003,.059,0x453123,10)
   g.rod([s*.028,-.027,-.042],[s*.038,-.027,-.042],.007,.007,edge,9)
 }
 g.box(0,-.059,-.095,.023,.009,.085,dark)
 g.box(0,-.033,-.132,.023,.055,.009,dark)
 g.box(0,-.024,-.093,.013,.036,.009,steel,10,0,.27)
 g.rod([0,.042,-.061],[0,.042,-size],.022,.019,steel,11,10)
 g.rod([0,.042,-size],[0,.042,-size-.002],.012,.012,0x111313,11)
 const front=side?.165:.252
 bolt.box(0,.042,-front*.5+.014,.061,.046,front+.025,dark,10)
 bolt.rod([0,.051,.025],[0,.051,-front],.03,.024,steel,12,10)
 bolt.box(0,.075,-.096,.052,.007,.077,side?0x20282b:0x777d80,10)
 for(const s of [-1,1]){
   bolt.box(.019*s,.087,.006,.021,.024,.018,dark,10)
   bolt.box(.014*s,.091,.016,.005,.005,.002,0xe6dfb0)
   for(let i=0;i<8;i++)bolt.box(s*.031,.044,.019-i*.008,.003,.036,.003,edge,10,0,.23)
 }
 g.box(0,.042,.033,.016,.041,.022,steel,10,0,-.54)
 g.box(0,.067,-size+.018,.009,.053,.019,dark,10)
 g.box(0,.09,-size+.009,.006,.007,.003,0xf4ebc8)
 mag.box(0,-.096,-.018,.038,.151,.061,edge,10,0,.25)
 mag.box(0,-.164,0,.056,.017,.087,dark,10,0,.25)
 mag.rod([0,-.022,-.003],[0,-.022,-.073],.01,.009,0xc99445,8)
 return {mesh:g,hand,bolt,mag,size}
}
export function grenade(side,held=false){
 const g=new Mesh(),green=0x50553a,metal=0x353d39
 if(held)sleeve(g,[.217,-.35,.21],[.115,-.15,.046],[.014,-.076,.011],side?grey:olive)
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
