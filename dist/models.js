import {hands,heldGrip} from './arms.js'
import {Mesh,tint,tau} from './mesh.js'
import {GUNNER} from './arsenal.js'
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
 if(role===GUNNER){
   g.box(.064,1.39,-.46,.163,.14,.46,0x333b3a,10)
   g.rod([.07,1.41,-.62],[.07,1.41,-1.16],.058,.04,0x333939,8,10)
   if(side)g.rod([-.13,1.35,-.5],[.03,1.35,-.5],.12,.12,0x505743,10)
   else g.box(-.077,1.3,-.488,.14,.22,.22,0x495237,10)
 }
 if(role===3)g.rod([.087,1.46,-.372],[.087,1.46,-.645],.041,.041,0x21211f,7)
 const sidearm=new Mesh()
 sidearm.box(.093,1.328,-.385,.066,.15,.093,leather,12,0,.22)
 sidearm.box(.093,1.416,-.46,.075,.074,.254,0x343b40,10)
 sidearm.rod([.093,1.416,-.52],[.093,1.416,-.625],.032,.023,0x292e34,7)
 return {body,leg,gun:g,sidearm}
}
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
export function weapon(side,role){
 const frame=new Mesh(),handle=new Mesh(),bolt=new Mesh(),mag=new Mesh(),cartridge=new Mesh()
 const lid=new Mesh(),belt=new Mesh(),strip=new Mesh()
 let g=frame
 const smg=role===1,mg=role===GUNNER,bar=role===2&&!side,stg=role===2&&side,scope=role===3,carbine=role===4
 const steel=0x414749,edge=0x737978,blued=0x22292c,wood=side?0x794328:0x895434,dark=0x4b2e1b
 const size=smg?.54:mg||bar?.92:stg?.68:carbine?.735:.869
 const cyl=(z1,z2,y,r1,r2,col=steel,x=0,n=12,tex=10)=>g.rod([x,y,z1],[x,y,z2],r1,r2,col,n,tex)
 const block=(x,y,z,w,h,d,c=steel,tex=10,angle=0)=>g.box(x,y,z,w,h,d,c,tex,0,angle)
 const screw=(x,y,z,r=.005)=>{
  g.rod([x,y,z],[x,y+.003,z],r,r,edge,9)
  block(x,y+.003,z,.001,.001,r*1.35,0x202328)
 }
 const auto=smg||mg||bar||stg
 const metalStock=side&&smg||mg&&!side
 if(metalStock){
   for(const v of [-1,1]){
     g.rod([v*.039,-.046,-.048],[v*.046,-.107,.32],.012,.015,steel,8,10)
     block(v*.039,-.044,-.01,.017,.041,.051,blued)
   }
 }else{
   contour(frame,[[-.084,-.031,.036,.036],[-.026,-.035,.052,.042],[.023,-.048,.044,.043],
     [.073,-.069,.038,.04],[.127,-.068,.043,.062],[.192,-.062,.052,.086],
     [.333,-.061,.058,.096],[.361,-.062,.054,.094]],wood,12)
   contour(frame,[[.351,-.061,.059,.099],[.368,-.061,.059,.098]],blued)
   if(auto)contour(frame,[[-.019,-.032,.053,.051],[.006,-.034,.051,.05]],steel)
 }
 if(auto){
   block(0,-.101,-.067,.047,.131,.057,blued,10,.21)
   for(const v of [-1,1])block(v*.024,-.11,-.065,.008,.1,.049,side?dark:wood,12,.21)
 }
 block(0,-.101,-.129,.018,.011,.088,blued)
 block(0,-.076,-.171,.018,.058,.014,blued)
 block(0,-.076,-.087,.018,.058,.014,blued)
 block(0,-.072,-.123,.009,.037,.012,edge,10,.26)
 // The long guns share sight height and grip points, with separate
 // furniture, barrel jackets and receiver profiles.
 cyl(-.17,-size,.012,.026,mg||bar?.022:.013,steel)
 cyl(-size+.042,-size-.008,.012,.021,.019,blued)
 cyl(-size-.008,-size-.013,.012,.014,.014,0x111619)
 contour(g,[[.033,-.012,.037,.033],[-.013,-.016,.047,.044],[-.265,-.016,.047,.044],
   [-.307,-.013,.042,.039]],auto?steel:wood,auto?10:12)
 if(!auto||bar||smg&&!side){
   const end=smg?-.44:bar?-.598:-size+(side?.165:.148)
   contour(g,[[-.281,-.015,.044,.043],[-.35,-.015,.046,.045],
     [end+.048,-.012,.036,.035],[end,-.009,.033,.029]],wood,12)
   if(!bar&&!smg)contour(g,[[-.254,.023,.032,.022],[-.32,.022,.035,.026],
     [end+.03,.018,.029,.021],[end,.016,.023,.017]],tint(wood,.84),12)
   for(const sign of [-1,1]){
     block(sign*.045,-.006,-.354,.002,.009,.099,dark,12)
     block(sign*.045,-.012,-.355,.002,.002,.094,tint(wood,1.38),12)
   }
   contour(g,[[end+.033,.001,.038,.046],[end+.011,.001,.037,.045]],blued)
   if(!bar&&!smg){
     cyl(end+.156,end+.139,0,.046,.046,steel)
     block(0,.044,-.381,.042,.01,.129,blued)
     block(0,.052,-.388,.035,.008,.107,edge)
     for(let k=0;k<7;k++)block(-.009,.057,-.346-k*.013,.015,.002,.003,blued)
   }
 }
 if(smg&&!side){
   for(let k=0;k<8;k++)cyl(-.438-k*.008,-.442-k*.008,.012,.023,.023,blued)
   cyl(-.504,-.55,.012,.027,.026,steel)
 }else if(bar){
   cyl(-.55,-.737,-.023,.017,.016,blued)
   cyl(-.809,-.893,.012,.023,.023,steel)
   for(let k=0;k<4;k++)cyl(-.857-k*.01,-.863-k*.01,.012,.024,.024,blued)
 }
 cyl(-.31,-.332,.002,.049,.049,blued)
 if(!smg)cyl(-size+.22,-size+.193,.001,.04,.04,steel)
 if(smg||bar||carbine){
   g=mag
   block(0,-.096,-.225,.058,smg?.226:.14,smg?.072:.104,blued,10,-.1)
   for(const sign of [-1,1])for(const z of [-.246,-.209])
     block(sign*.029,-.115,z,.004,smg?.155:.084,.008,steel,10,-.1)
   block(0,smg?-.205:-.164,-.217,.065,.009,smg?.079:.11,steel,10,-.1)
 }
 g=frame
 if(stg){
   cyl(-.29,-.54,.027,.026,.019,blued)
   block(0,-.012,-.413,.085,.071,.205,steel)
   for(const sign of [-1,1])for(let i=0;i<5;i++)
     block(sign*.042,.008,-.355-i*.032,.005,.013,.021,0x15191c)
   g=mag
   for(let i=0;i<6;i++){
     const z=-.219-.0018*i*i
     block(0,-.063-i*.036,z,.059,.046,.096,blued,10,-.1*i)
     for(const sign of [-1,1])block(sign*.03,-.063-i*.036,z+.012,.003,.042,.008,edge,10,-.1*i)
   }
 }
 if(mg&&side){
   cyl(-.303,-size+.102,.01,.041,.029,steel,0,8)
   for(let i=0;i<8;i++)block(0,.051-i*.001,-.39-i*.046,.02,.002,.027,0x171b1d)
   for(const v of [-1,1])for(let i=0;i<8;i++)
     block(v*(.0405-i*.001),.008,-.39-i*.046,.005,.022,.028,0x13191b)
   g=mag
   g.rod([-.138,-.064,-.18],[-.04,-.064,-.18],.103,.103,0x454f42,16,10)
   for(const [x,r,c] of [[-.139,.098,blued],[-.142,.093,0x59604a],[-.145,.073,0x363d32],[-.148,.068,0x535a43],[-.151,.023,steel]])
     g.rod([x,-.064,-.18],[x-.004,-.064,-.18],r,r,c,16,10)
   block(-.158,-.064,-.18,.009,.019,.085,edge)
 }
 if(mg&&!side){
   block(0,-.006,-.171,.128,.108,.388,steel)
   cyl(-.345,-size+.053,.01,.045,.039,steel)
   for(let i=0;i<11;i++){
     const z=-.381-i*.045
     block(0,.052-i*.0005,z,.017,.004,.022,0x101416)
     for(const sign of [-1,1])block(sign*(.042-i*.0005),.012,z,.006,.019,.022,0x12171a)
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
 if(smg&&side){
   cyl(-.016,-.409,.008,.043,.035,0x313735)
   cyl(-.386,-.418,.009,.043,.044,steel)
   cyl(-.466,-.49,.012,.029,.029,blued)
   block(0,-.025,-.362,.054,.044,.109,0x352e28)
 }
 // Side plates, pin heads, stock screws and narrow worn edges.
 for(const v of [-1,1]){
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
 }else{
   contour(g,[[.023,.023,.034,.021],[-.025,.025,.041,.024],[-.241,.025,.041,.024],
     [-.272,.021,.031,.019]],blued)
   block(0,.049,-.144,.053,.004,.108,0x111719)
   for(const v of [-1,1]){
     block(v*.041,.033,-.135,.01,.032,.218,edge)
     block(v*.043,.037,-.084,.013,.025,.08,steel)
     screw(v*.029,.054,-.064)
     screw(v*.029,.054,-.197)
   }
   g=bolt
   cyl(-.056,-.185,.049,.022,.021,edge)
   cyl(-.026,-.058,.049,.023,.023,steel)
   cyl(-.056,-.064,.049,.023,.023,blued)
   block(0,.056,-.141,.042,.007,.058,blued)
 }
 g=bolt
 if((side&&role===0)||scope){
   g=handle
   g.rod([.025,.036,-.077],[.084,.007,-.061],.01,.009,edge,9,10)
   g.oval(.088,.001,-.057,.019,.018,.018,steel,9,5)
 }else{
   block(.05,.014,-.136,.017,.029,.195,steel)
   block(mg?.086:.066,.023,-.161,mg?.058:.038,.016,.026,edge)
 }
 g=frame
 if(!role||scope){
   g=strip
   if(!scope)block(0,side?.069:.054,-.091,side?.026:.056,side?.121:.094,.012,side?edge:blued)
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
   cyl(.063,.062,.112,.024,.024,0x18252a)
   g.oval(-.014,.125,.064,.01,.004,.001,0x628485)
   for(const z of [-.224,-.07]){
     cyl(z+.018,z-.018,.112,.043,.043,blued)
     for(const v of [-1,1])block(v*.039,.106,z,.014,.026,.028,steel)
   }
   for(const z of [.041,.05,.059])cyl(z,z-.004,.112,.045,.045,steel)
   cyl(-.279,-.37,.112,.044,.054,blued)
   g.rod([0,.134,-.15],[0,.172,-.15],.024,.024,steel,12,10)
   g.rod([0,.166,-.15],[0,.179,-.15],.03,.03,blued,12,10)
   g.rod([-.027,.112,-.15],[-.061,.112,-.15],.021,.021,steel,10,10)
 }
 if(mg||bar)frame.box(0,-.027,-.752,.096,.049,.048,blued,10)
 return {mesh:frame,size,bolt,handle,mag,cartridge,strip,lid,belt,...hands(side)}
}
export function bipod(){
 const legs=new Mesh()
 for(const sign of [-1,1]){
   legs.rod([sign*.035,-.025,-.752],[sign*.203,-.365,-.792],.014,.01,0x383d40,7,10)
   legs.box(sign*.203,-.366,-.792,.064,.018,.092,0x252c30,10)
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
 g.box(0,.003,-.096,.06,.047,.245,steel,10)
 g.box(0,-.078,-.026,.049,.155,.086,dark,10,0,-.25)
 for(const s of [-1,1]){
   g.box(s*.027,-.079,-.026,.009,.133,.065,side?0x492e26:0x78482a,12,0,-.25)
   for(let i=0;i<10;i++)g.box(s*.033,-.025-i*.011,-.041+i*.003,.006,.003,.059,0x453123,10)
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
 bolt.box(0,.076,-.096,.041,.006,.067,dark,10)
 bolt.rod([0,.059,-.073],[0,.059,-.128],.022,.022,side?steel:edge,10,10)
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
