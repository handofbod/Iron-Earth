import {Mesh,tint,tau} from './mesh.js'

// A succession of elliptical cross-sections. Vary the centre and radius
// along the length of the wrist to keep a continuous, faceted silhouette.
function sections(g,rows,color,tex,n=10){
 let last
 for(const [z,x,y,w,h,shade=1] of rows){
   const ring=[]
   for(let i=0;i<n;i++){
     const a=(i+.5)*tau/n
     ring.push([x+w*Math.cos(a),y+h*Math.sin(a),z])
   }
   if(last)for(let i=0;i<n;i++){
     const j=(i+1)%n,a=(i+1)*tau/n
     g.quad(last[i],last[j],ring[j],ring[i],tint(color,shade*(.91+.195*Math.sin(a)-.105*Math.cos(a))),tex)
   }
   last=ring
 }
}

// Local +Z runs from the wrist towards the elbow. The first-person renderer
// orients each sleeve independently so the cuff follows its glove.
export function sleeve(side){
 const g=new Mesh(),cloth=side?0x586761:0x777046,trim=side?0x434d49:0x575432
 sections(g,[
   [-.017,0,0,.029,.03],[.003,0,0,.04,.04],[.039,0,0,.045,.044,.79],
   [.047,0,0,.049,.048,1.08],[.063,0,0,.049,.048,.92],[.077,.003,0,.06,.061,1.1],
   [.091,.002,-.003,.056,.054,.78],[.118,-.004,0,.066,.065,1.07],
   [.142,-.003,.002,.06,.064,.86],[.176,.003,0,.068,.069,1.04],
   [.23,.002,0,.072,.073],[.283,-.004,0,.077,.076,.92],
   [.307,0,.004,.073,.075,.82],[.337,0,.004,.082,.08,1.05],[.6,0,0,.103,.108,.88]
 ],cloth,11,11)
 // Turned cuff, stitched tab, and a two-piece pressed button.
 sections(g,[[.003,0,0,.041,.04],[.007,0,0,.046,.044,1.12],[.039,0,0,.05,.047],[.043,0,0,.048,.045,.67]],trim,11)
 g.box(0,.044,.024,.045,.006,.033,cloth,11)
 for(const x of [-.019,.019])g.box(x,.047,.024,.0014,.001,.031,tint(cloth,1.35))
 g.rod([.007,.047,.023],[.007,.05,.023],.009,.008,0x36392c,9,10)
 g.rod([.007,.05,.023],[.007,.051,.023],.005,.005,0x797559,8)
 return g
}

const leather=0x68402c,panel=0x8c5b39,welt=0x39251e
function finger(g,points,color){
 for(let i=1;i<points.length;i++){
   const [x,y,z,r]=points[i]
   g.rod(points[i-1].slice(0,3),[x,y,z],points[i-1][3],r,tint(color,1.07-i*.045),7,11,false)
   g.oval(x,y,z,r,r,r,i===points.length-1?tint(color,.9):color,7,3,11)
 }
}

// The left-hand contact surface is X=0. The palm and wrist stay on
// the outside of the weapon. Only the curled fingertips reach underneath.
function palm(){
 const g=new Mesh()
 sections(g,[
   [-.048,-.023,0,.002,.002],[-.039,-.025,-.003,.019,.021],
   [-.022,-.028,-.006,.024,.031],[.014,-.032,-.009,.027,.038],
   [.044,-.043,-.017,.024,.034],[.067,-.055,-.029,.031,.033],
   [.088,-.06,-.041,.034,.035]
 ],leather,11)
 // Reinforced heel, wrist binding and the three raised seams on the back.
 g.oval(-.048,-.005,.023,.015,.034,.036,panel,8,4,11)
 g.rod([-.05,-.022,.055],[-.059,-.037,.077],.036,.039,welt,10,11)
 g.rod([-.052,-.026,.06],[-.058,-.035,.072],.037,.04,leather,10,11)
 for(let j=-1;j<=1;j++){
   const a=[-.054,.016*j-.005,-.013],b=[-.063,.014*j-.006,.021],c=[-.064,.009*j-.014,.044]
   g.rod(a,b,.0014,.002,tint(panel,1.2),5)
   g.rod(b,c,.002,.001,tint(panel,1.09),5)
 }
 return g
}

function fingers(pose){
 const g=new Mesh()
 if(pose==='pinch'){
   finger(g,[[-.037,.012,.02,.02],[-.023,.036,.004,.018],[-.012,.043,-.031,.015],[.002,.027,-.063,.013]],panel)
   g.rod([-.016,.045,-.022],[-.004,.034,-.057],.002,.0015,0xbe8959,5)
 }else{
   finger(g,[[-.037,.009,.024,.02],[-.026,.028,.009,.018],[-.015,.029,-.014,.015],[-.012,.018,-.031,.012]],panel)
 }
 for(let i=0;i<4;i++){
   const z=-.037+i*.022,r=.012-i*.00065,color=tint(leather,1.1-i*.052)
   const base=[-.028,-.012,z,r*1.18]
   if(pose==='cradle'){
     finger(g,[base,[-.023,-.039,z,r],[.003,-.06,z,r],[.034,-.065,z,r],[.059-i*.004,-.064,z,r*.92]],color)
   }else if(i===0&&pose==='pinch'){
     finger(g,[base,[-.025,-.02,-.056,r],[-.016,-.017,-.072,r],[-.002,-.02,-.078,.011]],color)
   }else if(i===0&&pose==='trigger'){
     finger(g,[base,[-.02,-.002,-.056,r],[-.014,.002,-.079,r],[-.01,-.012,-.089,.01]],color)
   }else{
     finger(g,[base,[-.032,-.032,z,r],[-.018,-.044,z-.002,r],[-.011,-.026,z-.005,r*.91]],color)
   }
 }
 return g
}

function firingHand(){
 const trigger=palm()
 trigger.data.push(...fingers('trigger').data)
 for(let i=0;i<trigger.data.length;i+=7)trigger.data[i]*=-1
 return trigger
}

export function hands(side,pistol=false,pistolGrip=false){
 const trigger=firingHand()
 const parts={hand:palm(),trigger,cradle:fingers('cradle'),grasp:fingers('grasp'),pinch:fingers('pinch'),sleeve:sleeve(side)}
 if(pistolGrip){
   const wrap=new Mesh()
   // The separate grip is narrower than a rifle stock. Curl three fingers
   // around its front edge and extend the index finger inside the guard.
   for(let i=0;i<3;i++){
     const y=-.022-i*.021,z=-.061+i*.004,r=.011-i*.0005
     finger(wrap,[[.03,y*.6,-.017,.015],[.009,y,z,r],[-.038,y,z-.003,r],
       [-.066,y,z+.004,r],[-.074,y,z+.029,r]],tint(panel,.98-i*.1))
   }
   finger(wrap,[[.014,.002,-.079,.012],[0,.011,-.087,.011],[-.034,.011,-.083,.01]],panel)
   parts.wrap=wrap
 }
 if(pistol){
   // Wrap the web of the firing hand around the backstrap. The thumb
   // sits above the support hand and below the moving slide.
   trigger.rod([.042,-.021,.072],[-.05,0,.08],.038,.03,leather,10,11)
   trigger.oval(-.028,.006,.082,.049,.032,.027,panel,9,4,11)
   finger(trigger,[[-.042,.018,.077,.025],[-.074,.027,.065,.02],
     [-.088,.039,.032,.017],[-.09,.048,-.012,.014]],leather)
   for(let i=0;i<3;i++){
     const y=-.002-i*.024,z=-.067+i*.006,r=.0125-i*.0005
     finger(trigger,[[.025,y,-.022,.017],[.008,y,z,r],[-.041,y,z-.004,r],
       [-.078,y,z+.002,r],[-.087,y,z+.033,r]],tint(panel,1-i*.13))
   }
 }
 return parts
}

// A fixed right-hand pose for the shovel and grenade.
export function heldGrip(g,side,x,y,z){
 const armMesh=sleeve(side)
 for(const mesh of [firingHand(),armMesh]){
   const arm=mesh===armMesh
   for(let i=0;i<mesh.data.length;i+=7){
     const a=mesh.data[i],b=mesh.data[i+1],c=mesh.data[i+2]
     if(arm){
       const depth=b*.59+c*.807
       mesh.data[i]=x+.059+a*.91+depth*.415
       mesh.data[i+1]=y-.035+b*.807-c*.59
       mesh.data[i+2]=z+.075+depth*.91-a*.415
     }else{
       mesh.data[i]+=x;mesh.data[i+1]+=y;mesh.data[i+2]+=z
     }
   }
   g.data.push(...mesh.data)
 }
}
