import {maps,mapInfo} from './maps.js'
import {makeField,bases,W,D} from './field.js'

// Draw the actual starting terrain so preview routes stay in sync with play.
function preview(canvas,id){
  const map=makeField(id),c=canvas.getContext('2d')
  canvas.width=W*3;canvas.height=D*3
  c.scale(3,3)
  c.fillStyle=id==='redoubt'?'#998560':id==='orchard'?'#788459':'#88865c'
  c.fillRect(0,0,W,D)
  for(let i=0;i<W*D;i++){
    const h=map.soil[i],track=map.road[i]
    if(!h&&!track)continue
    c.fillStyle=h<0?'#544533':h>0?'#b89765':track===2?'#dbc599':'#b1a479'
    c.fillRect(i%W,Math.floor(i/W),1,1)
  }
  for(const {type,x,z,w,d,h} of map.objects){
    if(type==='tree'){
      c.fillStyle='#35452d';c.beginPath();c.arc(x+.5,z+.5,1.8,0,Math.PI*2);c.fill()
    }else{
      c.fillStyle='#2c281e77';c.fillRect(x+1,z+1,w,d)
      c.fillStyle=type==='hedge'?'#34442b':h>2?'#393832':'#655b44'
      c.fillRect(x,z,w,d)
      if(h>2){c.fillStyle='#928474';c.fillRect(x+.6,z+.6,w-1.2,(d-1.2)/2)}
    }
  }
  c.fillStyle='#f9efc645'
  for(let x=0;x<W;x+=16)c.fillRect(x,0,.4,D)
  for(let z=4;z<D;z+=16)c.fillRect(0,z,W,.4)
  for(const [i,{x,z}] of bases.entries()){
    c.fillStyle='#182121';c.beginPath();c.arc(x,z,6,0,Math.PI*2);c.fill()
    c.fillStyle=i?'#ff9380':'#82c5ff'
    c.fillRect(x-2.5,z-3.5,5.8,4);c.fillRect(x-2.5,z-3.5,1,7.5)
  }
}

export function mapMenu(choose){
  const button=document.getElementById('mapButton'),dialog=document.getElementById('mapDialog')
  const cards=maps.map(({id,name,summary})=>{
    const b=document.createElement('button')
    b.dataset.map=id
    b.innerHTML='<canvas width="0" aria-hidden="true"></canvas><span><strong>'+name+'</strong><small>'+summary+'</small></span><svg><use href="#check"/></svg>'
    b.onclick=()=>{dialog.close();choose(id)}
    document.getElementById('maps').append(b)
    return b
  })
  function canvas(card){
    const c=card.querySelector('canvas')
    if(!c.width)preview(c,card.dataset.map)
    return c
  }
  button.onclick=()=>{
    cards.forEach(canvas)
    dialog.showModal()
    dialog.querySelector('[aria-pressed=true]').focus()
  }
  dialog.querySelector('.close').onclick=()=>dialog.close()
  return (id,enabled)=>{
    if(!enabled)dialog.close()
    button.disabled=!enabled
    document.getElementById('mapAction').textContent=enabled?'Select map  ›':'Room map'
    if(button.dataset.map===id)return
    button.dataset.map=id
    const {name}=mapInfo(id)
    document.getElementById('mapName').textContent=name
    document.querySelector('#loading .kicker').textContent='Deploying to '+name+'…'
    const thumb=document.getElementById('mapThumb')
    for(const card of cards){
      const selected=card.dataset.map===id
      card.setAttribute('aria-pressed',selected)
      if(selected)thumb.getContext('2d').drawImage(canvas(card),0,0,thumb.width,thumb.height)
    }
  }
}
