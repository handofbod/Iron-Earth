import {art} from './art.js'
import {weapons,roles,icons,profile,pistols,grenades} from './arsenal.js'
import {sound} from './sound.js'
const $=id=>document.getElementById(id)
const menu=$('menu'),game=$('game'),book=$('book')
let side=0, role=0, match=null, previous, loading=false, toastTimer
const settings={sensitivity:1,volume:.65,muted:false}
try{Object.assign(settings,JSON.parse(localStorage.getItem('iron-earth-audio-v1')||'{}'))}catch{}
function store(){try{localStorage.setItem('iron-earth-audio-v1',JSON.stringify(settings))}catch{}}
function sync(){
  $('sound').title=settings.muted?'Unmute (M)':'Mute (M)'
  $('sound').setAttribute('aria-label',settings.muted?'Unmute':'Mute')
  $('sound').querySelector('use').setAttribute('href',settings.muted?'#muted':'#volume')
  $('sensitivity').value=Math.round(settings.sensitivity*100)
  $('sensOut').value=$('sensitivity').value+'%'
  $('level').value=settings.muted?0:Math.round(settings.volume*100)
  $('levelOut').value=$('level').value+'%'
  sound.volume(settings.muted?0:settings.volume)
}
function mute(){settings.muted=!settings.muted;if(!settings.muted&&!settings.volume)settings.volume=.65;sync();store();sound.click()}
$('level').oninput=()=>{settings.volume=Number($('level').value)/100;settings.muted=!settings.volume;sync();store()}
$('level').onchange=()=>sound.click()
$('sensitivity').oninput=()=>{settings.sensitivity=Number($('sensitivity').value)/100;sync();store()}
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
 $('pistolName').textContent=pistols[side].name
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
 if(!book.hidden){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeGuide()}return}
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.code==='KeyM')mute()
 if(e.code==='KeyF')full()
 if(!menu.hidden&&e.code==='Enter'&&document.activeElement===document.body)deploy()
})
function leave(){
 match?.stop()
 game.hidden=true;menu.hidden=false;$('pause').hidden=$('result').hidden=$('scores').hidden=true
}
async function deploy(){
 if(loading)return
 loading=true
 $('deploy').disabled=true
 $('deploy').firstElementChild.textContent='Deploying'
 sound.start();sound.click()
 try{
  if(!match){
   const {Battle}=await import('./battle.js')
   match=new Battle(settings,toast)
  }
  menu.hidden=true;game.hidden=false
  await match.start(side,role)
 }catch(e){
  console.error(e)
  leave();toast('Couldn’t start the battlefield. '+(e.message||'Please reload and try again.'))
 }finally{loading=false;$('deploy').disabled=false;$('deploy').firstElementChild.textContent='Deploy'}
}
$('deploy').onclick=$('restart').onclick=deploy
$('return').onclick=$('leave').onclick=leave
$('resume').onclick=()=>match.resume()
art();update();sync()
