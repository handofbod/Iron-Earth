import {art} from './art.js'
import {weapons,roles,sides,icons,pistols,PISTOL,grenades} from './arsenal.js'
import {profile} from './weapon-profiles.js'
import {sound} from './sound.js'
import {PrivateRoom} from './network.js'
import {defaultMap} from './maps.js'
import {mapMenu} from './map-menu.js'
const $=id=>document.getElementById(id)
const menu=$('menu'),game=$('game'),book=$('book')
// The static playtest has no /match service. Keep room invites off as well.
const multiplayerEnabled=false
let side=0, role=0, match=null, room=null, previous, loading=false, toastTimer
let selectedMap=defaultMap
const showMap=mapMenu(id=>{
  sound.click()
  if(room)room.send({type:'map',mapId:id})
  else {selectedMap=id;roomUI()}
})
const settings={sensitivity:1,volume:.65,muted:false,swapSticks:false}
try{Object.assign(settings,JSON.parse(localStorage.getItem('iron-earth-audio-v1')||'{}'))}catch{}
function store(){try{localStorage.setItem('iron-earth-audio-v1',JSON.stringify(settings))}catch{}}
function sync(){
  $('sound').title=settings.muted?'Unmute (M)':'Mute (M)'
  $('sound').setAttribute('aria-label',settings.muted?'Unmute':'Mute')
  $('sound').querySelector('use').setAttribute('href',settings.muted?'#muted':'#volume')
  $('sensitivity').value=Math.round(settings.sensitivity*100)
  $('sensOut').value=$('sensitivity').value+'%'
  $('swapSticks').checked=settings.swapSticks
  $('stickOrder').textContent=settings.swapSticks?'Look left · Move right':'Move left · Look right'
  $('touch').classList.toggle('swapped',settings.swapSticks)
  $('level').value=settings.muted?0:Math.round(settings.volume*100)
  $('levelOut').value=$('level').value+'%'
  sound.volume(settings.muted?0:settings.volume)
}
function mute(){settings.muted=!settings.muted;if(!settings.muted&&!settings.volume)settings.volume=.65;sync();store();sound.click()}
$('level').oninput=()=>{settings.volume=Number($('level').value)/100;settings.muted=!settings.volume;sync();store()}
$('level').onchange=()=>sound.click()
$('sensitivity').oninput=()=>{settings.sensitivity=Number($('sensitivity').value)/100;sync();store()}
$('swapSticks').onchange=()=>{settings.swapSticks=$('swapSticks').checked;sync();store()}
$('sound').onclick=mute
function toast(msg){clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,4300)}
function full(){
 try{
 const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 p?.catch(()=>toast('Full screen is unavailable in this window. Open the game in its own tab.'))
 }catch{toast('Use your browser’s full screen command.')}
}
$('fullscreen').onclick=full
document.addEventListener('fullscreenchange',()=>{
 $('fullscreen').title=document.fullscreenElement?'Exit full screen (F)':'Full screen (F)'
 $('fullscreen').querySelector('use').setAttribute('href',document.fullscreenElement?'#contract':'#expand')
})
const choices=Array.from(menu.querySelectorAll('.factions button'))
const rows=roles.map((name,i)=>{
 const b=document.createElement('button')
 b.innerHTML=`<svg class="insignia"><use href="#${icons[i]}"/></svg><span><strong>${name}</strong><small></small></span>`
 b.onclick=()=>{role=i;sound.click();update()}
 $('roles').append(b)
 return b
})
function update(){
 if(room?.code)room.send({type:'loadout',team:side,role})
 $('pistolName').textContent=pistols[side].name
 $('pistolProfile').innerHTML=profile(side,PISTOL)
 $('grenadeName').textContent='2 × '+grenades[side]+(side?'s':' grenades')
 menu.classList.toggle('german',!!side)
 choices.forEach((b,i)=>b.setAttribute('aria-pressed',i===side))
 rows.forEach((b,i)=>{
  b.setAttribute('aria-pressed',i===role)
  b.querySelector('small').textContent=weapons[side][i].name
  b.querySelector('.gun')?.remove()
  b.insertAdjacentHTML('beforeend',profile(side,i))
 })
}
choices.forEach((b,i)=>b.onclick=()=>{side=i;sound.click();update()})
function guide(){
 sound.click();previous=document.activeElement;book.hidden=false;game.inert=menu.inert=true;book.querySelector('button').focus()
}
function closeGuide(){book.hidden=true;game.inert=menu.inert=false;previous?.focus();sound.click()}
$('controls').onclick=$('controls2').onclick=guide
book.querySelector('button').onclick=closeGuide
book.onclick=e=>{if(e.target===book)closeGuide()}
document.addEventListener('keydown',e=>{
 if($('joinDialog').open||$('shareDialog').open||$('mapDialog').open)return
 if(!book.hidden){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeGuide()}return}
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.code==='KeyM')mute()
 if(e.code==='KeyF')full()
 if(!menu.hidden&&e.code==='Enter'&&document.activeElement===document.body)deploy()
})
function roomUI(){
 const connecting=room&&!room.code
 showMap(room?.mapId??selectedMap,!loading&&(!room||room.canChooseMap))
 $('multiplayerSoon').hidden=multiplayerEnabled
 $('multiplayer').hidden=!multiplayerEnabled||!!room?.code
 $('lobby').hidden=$('pauseRoom').hidden=!room?.code
 $('host').disabled=$('join').disabled=!multiplayerEnabled||!!connecting||loading
 $('deploy').disabled=!!connecting||loading
 $('deploy').firstElementChild.textContent=loading?'Deploying':connecting?'Connecting':room?'Deploy':'Deploy solo'
}
function exitRoom(){
 room?.close()
 room=null
 roomUI()
}
function connect(code){
 if(!multiplayerEnabled||room||loading)return
 let partner
 function lobby({code,other},first){
   if(room.canChooseMap)selectedMap=room.mapId
   if(first){
     if(other)side=1-other.team
     update()
   }
   $('roomCode').textContent=$('pauseCode').textContent=code
   $('occupancy').textContent=other?'2/2':'1/2'
   $('pausePlayers').textContent=other?'2 players':'1 player'
   const local=['localhost','127.0.0.1','[::1]'].includes(new URL(room.link).hostname)
   if(other){
     $('partner').textContent='Friend · '+sides[other.team]+' / '+roles[other.role]+' · '+(other.deployed?'Deployed':'Choosing kit')
   }else if(local){
     const invite=document.createElement('a')
     invite.href=room.link
     invite.target='_blank'
     invite.rel='noopener'
     invite.textContent='Open a second tab ↗'
     $('partner').replaceChildren('This device only · ',invite)
   }else $('partner').textContent='Invite a friend or deploy now with 23 bots.'
   if(!first&&!!partner!==!!other)toast(other?'A friend joined the room.':'Your friend left the room.')
   if(other?.deployed&&!partner?.deployed&&!first)toast('Friend deployed · '+sides[other.team])
   partner=other
   roomUI()
 }
 try{
   room=new PrivateRoom(code,side,role,lobby,reason=>{leave();toast(reason)},selectedMap)
   roomUI()
 }catch{toast('Multiplayer is unavailable. You can still deploy solo.')}
}
$('host').onclick=()=>connect()
$('join').onclick=()=>{
 $('codeEntry').value=''
 $('joinDialog').showModal()
}
$('joinDialog').querySelector('.close').onclick=()=>$('joinDialog').close()
$('joinForm').onsubmit=e=>{
 e.preventDefault()
 const code=$('codeEntry').value.trim().toUpperCase()
 $('joinDialog').close()
 connect(code)
}
$('exitRoom').onclick=exitRoom
$('copyInvite').onclick=$('pauseInvite').onclick=async()=>{
 const link=room.link
 try{
   await navigator.clipboard.writeText(link)
   toast('Invite link copied.')
 }catch{
   // HTTP on a private LAN can lack the clipboard API.
   $('inviteLink').value=link
   $('shareDialog').showModal()
   $('inviteLink').select()
 }
}
$('shareDialog').querySelector('.close').onclick=()=>$('shareDialog').close()
function acceptInvite(){
 const code=location.hash.match(/^#join=([a-z0-9]{6})$/i)?.[1]
 if(!code||room||loading||menu.hidden)return
 history.replaceState(null,'',location.pathname+location.search)
 connect(code.toUpperCase())
}
window.addEventListener('pagehide',()=>{if(room)leave()})
function leave(){
 match?.stop()
 $('shareDialog').close()
 exitRoom()
 game.hidden=true;menu.hidden=false;$('pause').hidden=$('result').hidden=$('scores').hidden=true
}
async function deploy(){
 if(loading||(room&&!room.code))return
 const session=room
 loading=true
 roomUI()
 sound.start();sound.click()
 try{
  if(!match){
   const {Battle}=await import('./battle.js')
   match=new Battle(settings,toast)
  }
  if(session!==room)return
  menu.hidden=true;game.hidden=false
  await match.start(side,role,session,selectedMap)
 }catch(e){
  if(session!==room)return
  console.error(e)
  leave();toast('Couldn’t start the battlefield. '+(e.message||'Please reload and try again.'))
 }finally{loading=false;roomUI()}
}
$('deploy').onclick=$('restart').onclick=deploy
$('return').onclick=$('leave').onclick=leave
$('resume').onclick=()=>match.resume()
art();update();sync();roomUI()
if(multiplayerEnabled){
 window.addEventListener('hashchange',acceptInvite)
 acceptInvite()
}
