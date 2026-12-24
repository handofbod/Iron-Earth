import {singlePlayer} from './match.js'
import {createRenderer} from './raster.js'
import {Scene} from './scene.js'
import {sound} from './sound.js'
import {HUD,board} from './hud.js'
import {roles,sides} from './arsenal.js'
import {Thumbstick} from './thumbstick.js'
const $=id=>document.getElementById(id)
const canvas=$('world'),game=$('game')
const coarse=()=>matchMedia('(pointer:coarse)').matches
const clamp=(n,l,h)=>Math.max(l,Math.min(n,h))
export class Battle{
 constructor(settings,toast){
  this.settings=settings;this.toast=toast;this.status='off'
  this.ready=createRenderer(canvas).then(r=>{this.renderer=r;this.scene=new Scene(r);this.hud=new HUD(r)})
  this.bind()
 }
 async start(side,role,room,mapId){
  this.status='loading';$('loading').hidden=false
  this.touch=coarse()
  $('pause').hidden=$('result').hidden=$('scores').hidden=true
  $('touch').hidden=!this.touch
  const labels=$('touch').querySelectorAll('[data-act]')
  labels.forEach(b=>{if(b.dataset.act==='aim')b.textContent='Aim';if(b.dataset.act==='fire')b.textContent='Fire'})
  this.capture()
  this.room=room
  this.network=room?await room.deploy(side,role,event=>{
    if(this.status==='play')this.effect(event)
  }):null
  this.m=this.network?.player??singlePlayer(side,role,event=>this.effect(event),undefined,mapId)
  this.controls=this.network??this.m
  await this.ready
  if(this.status!=='loading')return
  this.hud.reset()
  this.scene.load(this.m)
  this.renderer.resize();this.hud.resize()
  this.slow=0;this.mean=24
  $('loading').hidden=true;this.resume(true)
 }
 effect(message){
  const m=this.m,p=m.p
  const {type:event,recipientId,actorId}=message
  if(recipientId!==undefined&&recipientId!==p.id)return
  if(event==='shot'||event==='ping'){
    const a=m.match.pawns[actorId]
    const dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz)
    const pan=(dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))/(d||1)
    if(event==='ping'){
      if(a===p)this.scene.clipAt=m.match.time
      return sound.ping(d,pan)
    }
    sound.shot(a.team,message.weapon,d,pan)
    this.hud.shot(m,a,message.impact)
  }else if(event==='earth'){sound.dig(message.build);this.hud.debris(m,message.cell,message.layer)}
  else if(event==='hit')sound.hit(message.lethal)
  else if(event==='wound')sound.hurt()
  else if(event==='step')sound.step(message.running)
  else if(event==='bipod')sound.action()
  else if(event==='flag')sound.signal(message.kind)
  else if(event==='reload'||event==='seat'||event==='attach')sound.action()
  else if(event==='round'||event==='pin'||event==='returnBolt'||event==='cover'||event==='feed')sound.metal(event)
  else if(event==='bolt')sound.bolt(m.cycleTime)
  else if(event==='toss'&&actorId===p.id)sound.throw()
  else if(event==='explosion'||event==='bounce'){
    const x=message.x-p.x,z=message.z-p.z,d=Math.hypot(x,z),pan=(x*Math.cos(p.yaw)+z*Math.sin(p.yaw))/(d||1)
    if(event==='explosion')sound.blast(d,pan)
    else if(d<19)sound.bounce(d,pan)
  }
  else if(event==='switch'){
    sound.action();this.fire=false;this.right=false
    if(this.touch){
      $('touch').querySelector('[data-act=aim]').textContent=m.tool?'Build':'Aim'
      $('touch').querySelector('[data-act=fire]').textContent=m.tool?'Dig':'Fire'
    }
  }
 }
 clear(){
   if(this.network)this.network.idle()
   else if(this.m)this.m.priming=false
   this.keys={};this.tap=false;this.altTap=false;this.fire=false;this.right=false;this.jump=false;this.aimId=null
   this.moveStick.reset();this.lookStick.reset()
   $('scores').hidden=true
 }
 capture(){
   canvas.focus({preventScroll:true})
   if(this.touch||document.pointerLockElement===canvas||!canvas.requestPointerLock)return
   try{const promise=canvas.requestPointerLock();promise?.catch(()=>{})}catch{}
 }
 stop(){
   sound.battlefield(false)
   this.status='off';$('loading').hidden=true;this.clear();game.className='';cancelAnimationFrame(this.frame)
   if(document.pointerLockElement===canvas)document.exitPointerLock()
 }
 pause(){
   if(this.status!=='play')return
   sound.battlefield(false)
   this.status='pause';game.className='';this.clear()
   if(document.pointerLockElement===canvas)document.exitPointerLock()
   $('pauseTitle').textContent=this.network?'Match in progress':'Match paused'
   $('pauseLabel').textContent=sides[this.m.side]+'  /  '+roles[this.m.p.role]
   $('pause').hidden=false;cancelAnimationFrame(this.frame)
 }
 resume(start=false){
   if(this.status==='off')return
   this.status='play';this.clear();$('pause').hidden=true;this.hovered=false
   game.className='playing';sound.start();sound.battlefield(true)
   if(!start)this.capture()
   this.last=performance.now()
   this.frame=requestAnimationFrame(t=>this.loop(t))
 }
 end(){
   this.stop()
   const m=this.m,won=m.match.scores[m.side]>m.match.scores[1-m.side]
   $('result').hidden=false;$('victory').textContent=m.match.scores[0]===m.match.scores[1]?'Draw':won?'Victory':'Defeat'
   $('results').innerHTML=board(m)+`<p style="margin-top:18px">${m.p.captures} captures &nbsp; / &nbsp; ${m.p.returns} returns &nbsp; / &nbsp; ${m.mined} blocks dug &nbsp; / &nbsp; ${m.placed} placed</p>`
   sound.end(won)
 }
 loop(t){
   if(this.status!=='play')return
   const elapsed=Math.max(0,t-this.last),dt=Math.min(.18,elapsed/1000);this.last=t
   const m=this.m,k=this.keys,r=this.renderer,move=this.moveStick,look=this.lookStick
   const input={
     forward:clamp((k.KeyW?1:0)-(k.KeyS?1:0)-move.y,-1,1),
     rightward:clamp((k.KeyD?1:0)-(k.KeyA?1:0)+move.x,-1,1),
     sprint:!!(k.ShiftLeft||k.ShiftRight||move.y<-.93),
     jump:!!(k.Space||this.jump),crouch:!!(k.KeyC||k.ControlLeft),
     right:this.right,fire:this.fire,tap:this.tap,altTap:this.altTap
   }
   // A held look stick controls angular speed. Ease in for small corrections.
   const turn=dt*this.settings.sensitivity*(.85+1.9*Math.hypot(look.x,look.y))
   this.controls.turn(((k.ArrowRight?1:0)-(k.ArrowLeft?1:0))*dt*1.78+look.x*turn,
     ((k.ArrowDown?1:0)-(k.ArrowUp?1:0))*dt*1.39+look.y*turn)
   if(this.network)this.network.frame(input)
   else{
     const n=Math.max(1,Math.ceil(dt*60)),inputs={[m.p.id]:input}
     for(let i=0;i<n;i++){
       m.match.tick(dt/n,inputs);input.tap=input.altTap=false
     }
   }
   if(this.touch){
     const mount=$('touch').querySelector('[data-act=bipod]')
     const aim=$('touch').querySelector('[data-act=aim]')
     if(aim.getAttribute('aria-pressed')!==String(this.right))aim.setAttribute('aria-pressed',this.right)
     mount.hidden=!m.gun.bipod||m.tool
     const action=m.p.bipod?'Fold':'Bipod'
     if(mount.textContent!==action)mount.textContent=action
     const sidearm=$('touch').querySelector('[data-act=sidearm]'),name=m.pistol&&!m.tool?'Primary':'Pistol'
     if(sidearm.textContent!==name)sidearm.textContent=name
     if(!m.tool&&aim.textContent!=='Aim'){
       aim.textContent='Aim'
       $('touch').querySelector('[data-act=fire]').textContent='Fire'
     }
   }
   this.tap=false;this.altTap=false
   this.scene.render(m);this.hud.render(m,this.touch,document.pointerLockElement===canvas,this.room?.inviteCode)
   if(k.Tab)this.showBoard()
   if(this.info)this.hud.text((r.r.hardware?'WebGL':'Software')+'   '+Math.round(1000/this.mean)+' FPS   '+r.w+' × '+r.h,16,this.hud.h-116,14,'#fff','left','DM')
   if(m.match.ended){this.end();return}
   this.mean=this.mean*.956+Math.min(elapsed,500)*.044
   if(this.mean>32&&r.res>.58&&++this.slow>17){r.res=Math.max(.58,r.res-.14);r.resize();this.slow=0}
   this.frame=requestAnimationFrame(t=>this.loop(t))
 }
 showBoard(){
   const html=board(this.m,true)
   if(html!==this.table){$('board').innerHTML=html;this.table=html}
   this.hud.tactical(this.m)
 }
 bind(){
   this.moveStick=new Thumbstick($('stick'))
   this.lookStick=new Thumbstick($('lookStick'))
   window.addEventListener('resize',()=>{
     this.moveStick.reset();this.lookStick.reset()
     if(this.status==='off'||!this.renderer)return
     this.renderer.resize();this.hud.resize()
     if(this.status==='pause'){this.scene.render(this.m);this.hud.render(this.m,this.touch,false)}
   })
   document.addEventListener('pointerlockchange',()=>{
     const active=document.pointerLockElement===canvas
     game.classList.toggle('locked',active)
     if(!active&&this.locked)this.pause()
     this.locked=active
   })
   window.addEventListener('blur',()=>this.pause())
   document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause()})
   window.addEventListener('keydown',e=>{
     if(!$('book').hidden||$('shareDialog').open)return
     if(e.code==='Escape'&&this.status==='pause'&&!e.repeat){this.resume();return}
     if(this.status!=='play'||e.altKey||e.metaKey)return
     if(e.code==='Tab'||e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
     this.keys[e.code]=true
     if(e.repeat)return
     const m=this.m
     switch(e.code){
       case 'KeyB':this.controls.toggleBipod();break
       case 'KeyR':this.controls.reloadGun();break
       case 'KeyQ':this.controls.switchTool(!m.tool);break
       case 'Digit1':this.controls.equip(0);break
       case 'Digit3':this.controls.equip(1);break
       case 'KeyG':this.controls.prime();break
       case 'Digit2':this.controls.switchTool(true);break
       case 'KeyV':this.info=!this.info;break
       case 'KeyP':case 'Escape':this.pause();break
       case 'Tab':$('scores').hidden=false;this.showBoard();break
     }
   })
   window.addEventListener('keyup',e=>{if(this.keys)delete this.keys[e.code];if(e.code==='KeyG'&&this.status==='play')this.controls.release();if(e.code==='Tab')$('scores').hidden=true})
   canvas.addEventListener('contextmenu',e=>e.preventDefault())
   canvas.addEventListener('wheel',e=>{if(this.status==='play'){e.preventDefault();if(this.m.swap<=0)this.controls.equip(((this.m.tool?2:+this.m.pistol)+(e.deltaY>0?1:2))%3)}},{passive:false})
   document.addEventListener('mousemove',e=>{
     if(this.status!=='play'||this.touch)return
     if(!document.pointerLockElement&&(e.target!==canvas||!this.hovered))return
     const factor=.0024*this.settings.sensitivity
     if(Math.abs(e.movementX)>480||Math.abs(e.movementY)>480)return
     this.controls.turn(e.movementX*factor,e.movementY*factor)
   })
   canvas.addEventListener('mousedown',e=>{
     if(this.status!=='play'||this.touch)return
     this.hovered=true
     this.capture()
     if(e.button===0)this.tap=this.fire=true
     if(e.button===2)this.altTap=this.right=true
   })
   document.addEventListener('mouseup',e=>{if(e.button===0)this.fire=false;if(e.button===2)this.right=false})
   const startSwipe=e=>{
     if(this.aimId!==null)return
     this.aimId=e.pointerId;this.tx=e.clientX;this.ty=e.clientY
   }
   canvas.addEventListener('pointerdown',e=>{
     if(e.pointerType!=='touch'||this.status!=='play')return
     if(!this.touch){this.touch=true;$('touch').hidden=false;this.hud.resize()}
     startSwipe(e)
     canvas.setPointerCapture(e.pointerId)
   })
   window.addEventListener('pointermove',e=>{
     if(!this.touch||this.status!=='play')return
     if(this.aimId===e.pointerId){
       this.controls.turn((e.clientX-this.tx)*.005*this.settings.sensitivity,(e.clientY-this.ty)*.005*this.settings.sensitivity)
       this.tx=e.clientX;this.ty=e.clientY
     }
   })
   const release=e=>{
     if(this.aimId===e.pointerId)this.aimId=null
   }
   window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
   window.addEventListener('lostpointercapture',release)
   $('touch').querySelectorAll('button').forEach(b=>{
     const cmd=b.dataset.act
     b.onpointerdown=e=>{
       e.preventDefault();b.setPointerCapture(e.pointerId)
       if(this.status!=='play')return
       if(cmd==='bipod')this.controls.toggleBipod()
       if(cmd==='pause')this.pause()
       if(cmd==='sidearm')this.controls.equip(this.m.pistol&&!this.m.tool?0:1)
       if(cmd==='grenade')this.controls.prime()
       if(cmd==='swap')this.controls.switchTool(!this.m.tool)
       if(cmd==='reload')this.controls.reloadGun()
       if(cmd==='fire'){this.tap=this.fire=true;startSwipe(e)}
       if(cmd==='jump')this.jump=true
       if(cmd==='aim'){if(this.m.tool)this.altTap=this.right=true;else this.right=!this.right}
     }
     b.onpointerup=b.onpointercancel=()=>{
       if(cmd==='grenade'&&this.status==='play')this.controls.release()
       if(cmd==='fire')this.fire=false
       if(cmd==='aim'&&this.m.tool)this.right=false
       if(cmd==='jump')this.jump=false
     }
   })
 }
}
