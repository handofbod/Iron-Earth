import {Mesh,tau,tint} from './mesh.js'
import {GUNNER,roles,lengths,weapons} from './arsenal.js'
import {clamp} from './field.js'

// World models use the same metre scale and -Z forward direction as the map.
// Olive drab with canvas webbing, field grey with dark leather equipment.
const uniforms=[
 {coat:0x827a4f,pants:0x605d40,trim:0x585634,web:0xb19b6b,pack:0x82734d,steel:0x616644,boot:0x533627},
 {coat:0x586b69,pants:0x485754,trim:0x344442,web:0x443831,pack:0x66694e,steel:0x424e50,boot:0x342c28}
]
const leather=0x66412c,buckle=0x958d70,iron=0x333b3d,edge=0x50595a
const signs=[-1,1]

// Each horizontal section gives height, half width, depth radius, centre Z,
// shading and optional drop around the sides and nape of a helmet.
function shape(g,rows,color,tex=11,n=8){
 let last
 for(const [y,w,d,z=0,shade=1,drop=0] of rows){
   const ring=[]
   for(let i=0;i<n;i++){
     const a=(i+.5)*tau/n,c=Math.cos(a)
     ring.push([w*Math.sin(a),y-drop*clamp(1.05-c*1.65,0,1),z-d*c])
   }
   for(let i=0;i<n;i++){
     const j=(i+1)%n,a=(i+1)*tau/n
     if(last)g.quad(last[i],last[j],ring[j],ring[i],tint(color,shade*(.91-.17*Math.sin(a)+.09*Math.cos(a))),tex)
     else if(i>0&&j)g.triangle(ring[0],ring[i],ring[j],tint(color,.55))
   }
   last=ring
 }
 for(let i=2;i<n;i++)g.triangle(last[0],last[i-1],last[i],tint(color,1.14))
}

function head(side,skin,variant){
 const g=new Mesh(),{steel,trim}=uniforms[side],strap=side?0x493932:0x756445
 const jaw=variant===1?.085:.078
 shape(g,[[-.064,.067,.07],[.08,.075,.077]],tint(skin,.7),0)
 shape(g,[[.008,.052,.061,-.053],[.035,jaw,.088,-.03,.77],
   [.067,.09,.099,-.023,variant===2?.8:.96],[.104,.099,.109,-.017],
   [.12,.101,.107,-.017,1.04],[.145,.097,.105,-.017,.85],
   [.171,.1,.111,-.017,.94],[.233,.092,.102,-.012,.72]],skin,0,10)
 // Recessed eyes, brow planes and cheekbones beneath the rim.
 for(const s of signs){
   g.oval(s*.098,.107,-.003,.018,.035,.021,tint(skin,.86),5,3)
   const face=(x,y,depth=0)=>[s*x,y,-.121+Math.max(0,x-.031)*.8-depth]
   const brow=variant===2?0x70462c:0x493329
   g.quad(face(.011,.153),face(.034,.16),face(.034,.149),face(.014,.143),brow)
   g.quad(face(.034,.16),face(.063,.156),face(.06,.151),face(.034,.149),brow)
   g.quad(face(.015,.133),face(.052,.137),face(.047,.128),face(.023,.126),0xc19d80)
   g.quad(face(.013,.136),face(.057,.14),face(.051,.135),face(.015,.132),0x392722)
   g.quad(face(.027,.136,.001),face(.04,.137,.001),face(.039,.126,.001),face(.027,.126,.001),0x302721)
   g.triangle([0,.147,-.116],[s*.018,.087,-.116],[0,.092,-.145],tint(skin,s===1?.84:1.1))
   g.triangle([s*.018,.087,-.116],[0,.081,-.114],[0,.092,-.145],tint(skin,.65))
   g.triangle([s*.028,.054,-.117],[0,.062,-.122],[0,.054,-.123],tint(skin,.52))
   g.triangle([s*.028,.054,-.117],[0,.054,-.123],[0,.047,-.117],tint(skin,.76))
   // Chinstrap passes ahead of the ear and wraps under the jaw.
   g.quad([s*.109,.186,-.025],[s*.107,.182,-.049],[s*(jaw+.004),.032,-.066],[s*(jaw+.003),.034,-.04],strap,11)
   g.quad([s*(jaw+.004),.032,-.066],[s*(jaw+.003),.034,-.04],[0,.001,-.07],[0,.005,-.098],strap,11)
   g.box(s*.104,.116,-.042,.009,.017,.024,buckle,10)
 }
 g.oval(0,.136,.045,.102,.107,.079,variant===2?0x41332c:0x513b2b,8,4)
 const drop=side?.074:.036
 shape(g,[[.183,.156,.186,-.018,1,drop],[.193,.157,.186,-.018,.76,drop],
   [.209,.14,.161,-.013,1.13,drop*.62],[.264,.132,.148,-.007,.99],
   [.304,.104,.116,-.006,1.1],[.327,.057,.068,0,1.18]],steel,10,12)
 if(side){
   for(const s of signs)g.rod([s*.128,.227,-.038],[s*.14,.227,-.038],.013,.009,trim,6,10)
 }else{
   shape(g,[[.202,.146,.168,-.013,1,.022],[.224,.141,.161,-.01,1,.014]],0x92835a,11,12)
 }
 if(variant===1){
   // Cloth tabs tucked over the helmet rim.
   for(const z of [-.055,.027])g.box(-.135,.214,z,.013,.067,.028,trim,11,z*5,.24)
 }
 return g
}

// Mesh origin at the hips. The jacket flares below the web belt.
function jacket(side){
 const g=new Mesh(),{coat,trim,web,pack}=uniforms[side]
 shape(g,[[-.096,.239,.16,.006],[.034,.215,.143,0,.93],[.125,.211,.142],
   [.155,.224,.151,0,1.12],[.182,.215,.147,0,.84],[.365,.254,.166,-.008],
   [.455,.25,.153,-.011,1.04],[.507,.201,.133,-.015,1.12],[.535,.119,.1,-.027,1.14]],coat,11,10)
 shape(g,[[.49,.129,.124,-.026],[.555,.115,.115,-.04]],trim)
 shape(g,[[.045,.23,.157],[.115,.223,.155]],web,11,10)
 g.box(0,.081,-.153,.086,.061,.012,buckle,10)
 g.box(0,.081,-.161,.057,.036,.006,trim)
 g.box(0,.302,-.161,.024,.274,.023,trim,11,0,-.076)
 for(const s of signs){
   // Folded lapels and diagonal braces continuing over the shoulders.
   g.triangle([s*.015,.415,-.178],[s*.128,.488,-.139],[s*.077,.545,-.145],tint(coat,1.21),11)
   g.box(s*.099,.336,-.158,.115,.131,.035,tint(coat,.93),11,-s*.2)
   g.box(s*.099,.379,-.178,.122,.043,.018,tint(coat,1.13),11,-s*.2)
   g.box(s*.099,.369,-.188,.013,.012,.008,buckle)
   const belt=[[.113,.09,-.146],[.173,.391,-.139],[.165,.489,-.106],
     [.157,.526,-.025],[.142,.498,.097],[.105,.298,.159]]
   for(let i=1;i<belt.length;i++){
     const [a,b,c]=belt[i-1],[x,y,z]=belt[i]
     g.quad([s*a-.025,b,c],[s*a+.025,b,c],[s*x+.025,y,z],[s*x-.025,y,z],tint(web,i===3?1.26:1),11)
   }
   g.box(s*.162,.328,-.142,.064,.036,.018,buckle,10)
   g.box(s*.162,.328,-.153,.043,.016,.009,trim)
 }
 // Field pack with a canvas flap and leather tie-downs.
 g.box(0,.317,.194,.329,.294,.158,pack,11)
 g.box(0,.422,.257,.339,.108,.069,tint(pack,1.16),11,0,-.11)
 for(const s of signs){
   g.box(s*.098,.307,.292,.034,.263,.016,web,11)
   g.box(s*.098,.341,.302,.044,.035,.011,buckle,10)
 }
 g.oval(.222,.074,.058,.065,.114,.09,pack,7,4,11)
 g.rod([.222,.059,.058],[.222,.09,.058],.079,.079,web,8,11,false)
 g.rod([.222,.158,.058],[.222,.201,.058],.027,.023,iron,6,10)
 return g
}

const legLength=.435,ankle=.1,soleRadius=.166,soleOffset=.061
const toeReach=soleOffset+soleRadius*Math.cos(Math.PI/8)
function legs(side){
 const thigh=new Mesh(),shin=new Mesh(),boot=new Mesh(),{pants,boot:hide}=uniforms[side]
 shape(thigh,[[-legLength-.071,.036,.038,-.007],[-legLength-.044,.079,.084,-.01,.92],[-.387,.093,.109,-.012,.9],
   [-.335,.097,.097,0,1.12],[-.312,.091,.094,0,.85],[-.243,.112,.115],
   [-.056,.117,.141],[.047,.096,.115,0,1.08]],pants)
 shape(shin,[[-.306,.068,.07],[-.237,.092,.09,0,1.06],[-.208,.089,.092,0,.83],
   [-.153,.102,.104,.009],[-.076,.084,.093,0,.92],[-.045,.093,.107,-.014,1.1],[.055,.084,.08]],pants)
 const gaiter=side?hide:0x948361
 shape(shin,[[-legLength+.019,.057,.063],[-.371,.079,.087,0,.95],[-.337,.07,.08,0,1.11],
   [-.242,.086,.085],[-.221,.09,.093,0,.83],[-.206,.091,.091,0,1.14]],gaiter,side?10:11)
 shape(boot,[[-ankle,.089,soleRadius,-soleOffset],[-.074,.089,soleRadius,-soleOffset]],0x282522,0)
 shape(boot,[[-.075,.088,.165,-.061],[-.034,.084,.16,-.059],[-.014,.078,.147,-.053,1.13],
   [.035,.077,.092,-.003,1.05],[.061,.077,.081]],hide,10)
 return {thigh,shin,boot}
}

function equipment(side,role){
 const g=new Mesh(),{pack,web,trim}=uniforms[side]
 const assault=role===1,engineer=role===4,gunner=role===GUNNER
 const count=assault?3:role===2||gunner?1:2
 const h=assault?.181:role===2?.143:.107,w=.143/count
 for(const s of signs)for(let i=0;i<count;i++){
   const x=s*(.052+w*(i+.5)),z=-.194+.03*i
   g.box(x,.104,z,w-.003,h,.067,web,11,-s*.32)
   g.box(x,.088+h*.5,z-.018,w,.043,.063,tint(web,1.18),11,-s*.32)
   g.box(x,.077+h*.5,z-.051,.014,.025,.009,buckle)
 }
 if(engineer){
   g.box(-.217,.092,.057,.127,.211,.195,pack,11)
   g.box(-.271,.155,.056,.04,.084,.2,web,11)
   // Entrenching spade secured diagonally across the pack.
   g.rod([-.162,.555,.304],[.126,.077,.304],.019,.022,0x96623e,7,12)
   g.rod([-.212,.525,.304],[-.115,.584,.304],.027,.027,0x674529,6,12)
   g.box(-.05,.37,.297,.096,.031,.066,web,11)
   g.quad([.008,.124,.308],[.17,.222,.308],[.239,.104,.308],[.077,.006,.308],edge,10)
   g.triangle([.077,.006,.308],[.214,-.027,.308],[.239,.104,.308],iron,10)
   g.rod([.075,.163,.318],[.176,.007,.318],.02,.007,iron,6)
 }else if(gunner){
   g.box(0,.1,.235,.375,.145,.158,trim,10)
   g.box(0,.151,.239,.39,.042,.17,pack,10)
   g.box(0,.269,.291,.334,.064,.045,web,11)
   for(let i=0;i<12;i++){
     const x=-.177+i*.031
     g.rod([x,.234,.317],[x,.347,.317],.014,.011,0xb38c4b,5,10)
     g.rod([x,.347,.317],[x,.372,.317],.011,.003,0x996039,5,10,false)
   }
   g.box(0,.269,.326,.373,.034,.02,iron,10)
 }else{
   const y=role===3?.488:.098,r=role===3?.091:.074
   g.rod([-.22,y,.226],[.22,y,.226],r,r,role===3?trim:pack,8,11)
   for(const s of signs)g.rod([s*.115,y,.226],[s*.15,y,.226],r+.006,r+.006,web,8,11,false)
   if(assault){
     for(const z of [-.034,.058]){
       g.oval(-.222,.075,z,.055,.073,.047,trim,6,4,10)
       g.box(-.226,.145,z,.032,.051,.035,iron,10)
     }
   }
   if(role===2){
     g.box(-.221,.084,.035,.126,.184,.146,web,11)
     g.box(-.276,.142,.035,.03,.063,.151,pack,11)
   }
 }
 return g
}

// Hold both wrists and the weapon in one shoulder frame as aim changes.
// The support hand reaches farther along the shroud to clear an ammo box.
const gunX=.108,bore=.049,pistolX=.024,pistolLength=.769
function arms(side,pistol,heavy){
 const g=new Mesh(),{coat,trim}=uniforms[side]
 for(const s of signs){
   const left=s<0
   const shoulder=[s*.215,-.039,0]
   const elbow=pistol?[s*.237,-.177,-.249]:
     left?[-.194,-.215,heavy?-.354:-.283]:[.337,-.232,-.104]
   const x=pistol?s*.042+.023:left?gunX-.048:gunX+.046
   const z=pistol?-.577:left?(heavy?-.677:-.557):-.293
   const y=(pistol||heavy&&left)?-.055:-.025
   const wrist=[x+(left?-.042:.03),y-.031,z+.054]
   const cuff=wrist.map((v,i)=>v*.78+elbow[i]*.22)
   g.oval(...shoulder,.094,.093,.11,coat,7,4,11)
   g.rod(shoulder,elbow,.103,.08,coat,8,11,false)
   if(left){
     const x=shoulder[0]+(elbow[0]-shoulder[0])*.36-.094
     const y=shoulder[1]+(elbow[1]-shoulder[1])*.36,z=elbow[2]*.36
     const tilt=Math.atan2(-elbow[2],shoulder[1]-elbow[1])
     g.box(x,y,z,.016,.088,.088,trim,11,0,tilt)
     // Subdued, faction-coloured shoulder insignia.
     const patch=(u,v)=>[x-.009,y+v*Math.cos(tilt)-u*Math.sin(tilt),z+u*Math.cos(tilt)+v*Math.sin(tilt)]
     for(const sign of signs)for(const h of side?[.011]:[.022,-.006]){
       g.quad(patch(0,h),patch(.034*sign,h-.017),patch(.034*sign,h-.005),patch(0,h+.012),side?0x9ca89c:0xc2aa72)
     }
   }
   const seam=shoulder.map((v,i)=>v*.38+elbow[i]*.62)
   g.rod(seam,seam.map((v,i)=>v*.78+elbow[i]*.22),.093,.085,tint(coat,.85),8,11,false)
   g.oval(...elbow,.084,.083,.086,tint(coat,.85),7,4,11)
   g.rod(elbow,cuff,.088,.061,tint(coat,.96),8,11,false)
   g.rod(cuff,wrist,.067,.053,trim,8,11)
   g.oval(...wrist,.051,.052,.059,leather,6,3,11)
   g.oval(x,y,z,.048,.061,.071,leather,7,4,11)
   g.rod([x,y+.035,z+.039],[x-s*.018,y+.057,z-.033],.021,.016,0x845638,6,11)
   for(let k=0;k<3;k++){
     const h=y-.036+k*.023
     g.rod([x,h,z-.04],[x-s*.048,h,z-.054],.014,.013,tint(leather,1.16),5,11,false)
   }
 }
 return g
}

function longGun(side,role){
 const g=new Mesh(),wood=side?0x814e32:role===4?0x885738:0x69422c
 const end=lengths[side][role],smg=role===1,support=role===2,scope=role===3,gunner=role===GUNNER
 const garand=role===0&&!side,bar=support&&!side
 const rifle=!smg&&!support&&!gunner
 const metal=side?0x30383e:0x414844
 // Distances along the stock and barrel measured forwards from the shoulder.
 const block=(z,y,w,h,d,c=metal,tilt=0)=>g.box(gunX,bore+y,-z,w,h,d,c,c===wood?12:10,0,tilt)
 const barrel=(a,b,h,r,R,c=metal)=>g.rod([gunX,bore+h,-a],[gunX,bore+h,-b],r,R,c,7,10)
 if(smg&&side){
   for(const h of [-.106,-.021])g.rod([gunX,bore+h,-.104],[gunX,bore-.021,-.327],.009,.009,metal,6)
   block(.099,-.064,.043,.114,.021)
 }else if(gunner&&!side){
   block(.205,-.022,.045,.046,.274,metal,.13)
   block(.077,-.047,.057,.113,.019,iron)
 }else if(side&&(gunner||support)){
   block(.156,-.018,.068,.091,.193,wood,.09)
   block(.281,-.008,.059,.058,.108,wood)
   block(.058,-.028,.069,.102,.013,iron)
 }else{
   block(.173,-.045,.066,.094,.186,wood,.16)
   block(.083,-.06,.072,.101,.017,iron,.1)
   block(.299,-.031,.057,.064,.148,wood,.13)
 }
 if(!rifle&&!bar)block(.315,-.088,.055,.143,.062,smg&&!side||side&&support?wood:iron,-.23)
 block(.372,-.065,.016,.012,.095,iron)
 block(.415,-.043,.016,.052,.012,iron)
 if(gunner){
   block(.47,-.026,.111,.135,.361)
   block(.47,.048,.128,.03,.349,edge)
   if(side){
     g.rod([-.111,-.019,-.485],[.053,-.019,-.485],.104,.104,0x535744,10,10)
     g.rod([-.118,-.019,-.485],[-.107,-.019,-.485],.083,.083,iron,10,10)
   }else{
     g.box(-.019,-.062,-.49,.148,.207,.211,0x62663e,10)
     g.box(-.02,.027,-.49,.16,.031,.218,0x74744b,10)
   }
   if(side)block(.88,0,.081,.076,.52)
   else barrel(.62,end-.073,0,.047,.047)
   const vents=side?8:12
   for(let i=0;i<vents;i++){
     const distance=.683+i*(end-.786)/vents
     block(distance,0,side?.084:.095,.021,side?.032:.019,0x171c1b)
   }
   for(let i=0;i<6;i++)g.box(.055-i*.022,.1,-.485,.018,.018,.104,0xb68f55,10)
   barrel(end-.084,end,0,.031,side?.052:.035,iron)
 }else{
   if(rifle){
     const tip=end-(role===4?.195:garand?.112:.156)
     block(.464,-.029,.064,.053,.29,wood)
     barrel(.525,tip,-.014,.045,.032,wood)
     barrel(.604,.627,-.014,.046,.046,iron)
     barrel(tip-.027,tip-.004,-.014,.035,.035,iron)
     if(scope||side&&role===0)g.rod([gunX,.056,-.377],[.196,.006,-.367],.013,.018,edge,6)
     if(role===4)block(.463,-.084,.055,side?.105:.13,side?.11:.084,iron,.07)
     if(garand)barrel(tip-.02,end-.019,-.027,.014,.014,metal)
     if(side&&role===4)block(.678,.02,.058,.045,.259,wood)
   }else{
     block(.462,-.101,.057,smg?.238:.163,smg?.061:.106,iron,smg?0:.08)
     if(support&&side){
       block(.498,-.205,.057,.113,.101,iron,.43)
       barrel(.519,.827,.027,.024,.017,iron)
       for(let i=0;i<4;i++)block(.55+i*.049,.003,.073,.016,.025,0x171c1b)
     }
     block(.619,-.021,.07,.07,smg?.171:.239,side?metal:wood)
     if(bar)barrel(.609,1.042,-.041,.019,.016,iron)
     if(smg&&side){
       barrel(.312,.648,.006,.039,.035,metal)
       block(.745,-.023,.014,.012,.108,iron)
     }
   }
   barrel(.503,end,0,.022,.015,iron)
   if(!(smg&&side))block(.415,0,.076,rifle?.052:.091,.225)
   block(.438,.023,.078,.018,.118,edge)
   barrel(end-.031,end,0,.022,.022,metal)
 }
 barrel(end,end+.001,0,gunner?.023:.012,gunner?.023:.012,0x14191c)
 if(!scope){
   block(end-(gunner?.138:.05),.04,.013,gunner?.096:.061,.022,iron)
   block(side&&!smg?.618:.349,.042,.041,gunner?.085:.049,.043,iron)
 }
 if(scope){
   for(const z of [.416,.564])block(z,.062,.032,.068,.025)
   barrel(.333,.681,.094,.029,.03,iron)
   barrel(.571,.699,.094,.031,side?.047:.032,iron)
   barrel(.692,.703,.094,side?.037:.028,side?.037:.028,0x182b2b)
 }
 return g
}

function sidearm(side){
 const g=arms(side,true,false)
 g.box(pistolX,-.032,-.587,.054,.14,.071,side?0x492e26:leather,12,0,-.23)
 const center=side?-.622:-.655
 g.box(pistolX,.043,center,.062,.062,side?.158:.223,iron,10)
 g.box(pistolX,.073,center,.037,.011,side?.156:.22,edge,10)
 g.box(pistolX,.086,-.56,.04,.013,.02,iron)
 g.rod([pistolX,bore,-.69],[pistolX,bore,-pistolLength],.018,.017,iron,7)
 g.box(pistolX,.077,-.748,.011,.018,.012,iron)
 return g
}

// Upload the uniform, limbs and different faces once per faction. Only
// the belt/pack contents and primary weapon vary from role to role.
export function soldierModels(r){
 const models=[]
 for(const side of [0,1]){
   const {thigh,shin,boot}=legs(side)
   const common={
     body:r.mesh(jacket(side)),thigh:r.mesh(thigh),shin:r.mesh(shin),boot:r.mesh(boot),
     heads:[0xc78e67,0x966343,0xd5a47f].map((skin,i)=>r.mesh(head(side,skin,i))),
     sidearm:r.mesh(sidearm(side))
   }
   const normal=r.mesh(arms(side,false,false)),heavy=r.mesh(arms(side,false,true))
   for(let role=0;role<roles.length;role++){
     models.push({...common,arms:role===GUNNER?heavy:normal,
       gear:r.mesh(equipment(side,role)),gun:r.mesh(longGun(side,role)),
       length:lengths[side][role],hasBipod:!!weapons[side][role].bipod})
   }
 }
 return models
}

// Animate from public pawn fields only, for both local bots and remote players.
export function drawSoldier(r,model,a,time,burst,bipod,foldedBipod){
 const dead=a.hp<=0,crouch=a.crouch,braced=!dead&&!a.pistol&&!!a.bipod
 const fall=dead?clamp((a.spawnIn-a.dead)*2.8,0,1):0,up=1-fall
 const stride=dead||braced?0:Math.min(1,a.moving*(a.human?1:.35))
 const phase=Math.sin(a.step),swing=Math.cos(a.step)
 const breath=dead||braced?0:.005*Math.sin(time*2.7+a.id*1.7)
 const hip=braced?.9-clamp(.52*a.pitch,0,.085):
   (crouch?.389:.93)+stride*(.006-.052*phase*phase)*(crouch?.45:1)
 const height=hip*up+.246*fall,back=crouch?.113*up:0
 const yaw=a.yaw,sn=Math.sin(yaw),cs=Math.cos(yaw)
 function draw(mesh,x,y,z,pitch=0,turn=0){
   r.draw(mesh,a.x+x*cs-(z+back)*sn,a.y+y,a.z+x*sn+(z+back)*cs,yaw+turn,pitch)
 }
 // Solve two equal segments from each hip to a planted or swinging foot.
 // The knee bends forwards even as the pelvis drops into a crouch.
 for(const s of signs){
   const x=(.128-.016*stride)*s
   const dz=crouch?-.16+s*(.242*(1-stride)-.199*phase*stride):s*(.103*(1-stride)-.347*phase*stride)
   const lift=Math.max(0,s*swing)*stride*(crouch?.074:.153)
   // Roll the rear boot onto its toe when kneeling. Raise the ankle by
   // the rotated sole's depth so the knee can fold without sinking.
   const toe=crouch?1.23*clamp((dz+.14)/.22,0,1):0
   const down=hip-ankle*Math.cos(toe)-toeReach*Math.sin(toe)-lift
   const center=Math.atan2(-dz,down)
   const bend=Math.acos(Math.min(1,Math.hypot(down,dz)/(2*legLength)))
   const thigh=(center+bend)*up+(1.54+s*.11)*fall
   const shin=(center-bend)*up+(1.31-s*.08)*fall
   const knee=height-legLength*Math.cos(thigh),front=-legLength*Math.sin(thigh)
   draw(model.thigh,x,height,0,thigh)
   draw(model.shin,x,knee,front,shin)
   draw(model.boot,x,knee-legLength*Math.cos(shin),front-legLength*Math.sin(shin),
     fall*1.32-(toe+lift*1.32)*up,s*.13*(1-stride))
 }
 const lean=-(.07+(crouch?.211:0)+stride*.105)*up+fall*1.6
 const c=Math.cos(lean),s=Math.sin(lean)
 const twist=(a.pistol?0:.11*up)+stride*phase*.085
 draw(model.body,0,height,0,lean,twist)
 draw(model.gear,0,height,0,lean,twist)
 const look=clamp(a.pitch,-.79,.88)
 draw(model.heads[a.id%model.heads.length],a.pistol?0:.026,height+.549*c+.063*s+breath,.549*s-.063*c,
   (look*.65-.036)*up+fall*1.38)
 // Arms, gun and flash share a shoulder pivot. Recoil also moves the elbows.
 const recoil=dead?0:Math.min(1,a.flash/.07)
 const aim=braced?clamp(look+.009*recoil,-.17,.15):
   (look+.038*recoil-stride*(1-recoil)*(.135+.035*swing))*up+fall*.33
 const cos=Math.cos(aim),sin=Math.sin(aim)
 const z=.487*s-.021*c+(braced?.008:.035)*recoil
 let y=height+.487*c+.021*s+breath
 if(braced){
   // The first-person weapon origin is .32 m forward of the shoulder.
   const hinge=.32+.752
   const rest=a.bipod.height-a.y+.375
   y=rest-bore*cos-hinge*sin
   draw(bipod,gunX,rest,z+bore*sin+.752-hinge*cos)
 }
 if(a.pistol)draw(model.sidearm,0,y,z,aim)
 else{
   draw(model.arms,0,y,z,aim)
   draw(model.gun,0,y,z,aim)
   if(!braced&&model.hasBipod){
     draw(foldedBipod,gunX,y+bore*cos+.32*sin,z+bore*sin-.32*cos,aim)
   }
 }
 if(recoil){
   const length=a.pistol?pistolLength:model.length
   draw(burst,a.pistol?pistolX:gunX,y+bore*cos+length*sin,z+bore*sin-length*cos,aim)
 }
}
