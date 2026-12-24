import {setColumn} from './soil.js'
import {makeField,clamp} from './field.js'
import {Player} from './player.js'
import {PROTOCOL,SNAPSHOT_RATE,TICK_RATE,pawnFields} from './protocol.js'

// A display copy. The browser never steps an online Match or resolves a hit.
export class NetworkView{
  constructor(state,send){
    const match={map:makeField(state.mapId),players:new Map(),pawns:state.pawns.map((_,id)=>({id}))}
    const p=match.pawns[state.id]
    this.player=new Player(match,p)
    match.players.set(p.id,this.player)
    this.send=send
    this.next={}
    this.turns=[]
    this.sequence=0
    this.lastSend=-Infinity
    this.apply(state)
  }
  apply(state){
    const {match,p}=this.player
    const {map,pawns}=match
    const initial=!!state.terrain
    if(initial){
      for(const [i,blocks] of state.terrain)setColumn(map,i,blocks)
      map.version=state.version
    }
    for(const e of state.events){
      if(e.type==='earth'&&e.version===map.version+1){
        setColumn(map,e.cell,e.blocks)
        map.version=e.version
      }
    }
    if(map.version!==state.version)throw Error('Terrain out of sync. Rejoin the room.')
    this.motion=[]
    this.received=performance.now()
    for(const pawn of pawns){
      const {x,y,z,step,hp,human}=pawn
      const values=state.pawns[pawn.id]
      pawnFields.forEach((key,i)=>{pawn[key]=values[i]})
      // Blend adjacent frames, never a spawn or a change of controller.
      if(!initial&&hp>0&&pawn.hp>0&&human===pawn.human&&Math.hypot(pawn.x-x,pawn.z-z)<2){
        // Keep footfalls in sync with the interpolated distance travelled.
        this.motion.push({pawn,x,y,z,step,dx:pawn.x-x,dy:pawn.y-y,dz:pawn.z-z,dStep:pawn.step-step})
      }
    }
    const {time,ended,scores,overtime,notice,blasts}=state
    Object.assign(match,{time,ended,scores,overtime,notice,blasts})
    match.flags=state.flags.map(f=>({...f,carrier:pawns[f.carrier]??null}))
    match.feed=state.feed.map(e=>({...e,killer:pawns[e.killer],victim:pawns[e.victim]}))
    match.shells=state.shells.map(q=>({...q,owner:pawns[q.owner]}))
    if(initial)this.player.respawn()
    Object.assign(this.player,state.personal)
    state.slots.forEach((slot,i)=>Object.assign(this.player.slots[i],slot))
    this.eye=this.player.eye
    // Preserve immediate mouse look while the corresponding inputs are in flight.
    this.turns=this.turns.filter(turn=>turn.seq>state.ack)
    if(p.hp<=0){this.turns=[];this.next={}}
    for(const turn of this.turns)this.player.turn(turn.turnX,turn.turnY)
    this.player.turn(this.next.turnX||0,this.next.turnY||0)
  }
  turn(x,y){
    if(this.player.p.hp<=0)return
    this.next.turnX=clamp((this.next.turnX||0)+x,-2*Math.PI,2*Math.PI)
    this.next.turnY=clamp((this.next.turnY||0)+y,-2*Math.PI,2*Math.PI)
    this.player.turn(x,y)
  }
  equip(slot){this.next.equip=slot}
  switchTool(on){this.equip(on?2:+this.player.pistol)}
  prime(){this.next.prime=true}
  release(){this.next.release=true}
  reloadGun(){this.next.reload=true}
  toggleBipod(){this.next.bipod=true}
  idle(){
    this.next={}
    this.turns=[]
    if(!this.player.match.ended)this.send({type:'idle'})
  }
  frame(input){
    const now=performance.now()
    const t=clamp((now-this.received)*SNAPSHOT_RATE/1000,0,1)
    for(const {pawn,x,y,z,step,dx,dy,dz,dStep} of this.motion){
      pawn.x=x+dx*t
      pawn.y=y+dy*t
      pawn.z=z+dz*t
      pawn.step=step+dStep*t
      if(pawn===this.player.p)this.player.eye=this.eye-dy*(1-t)
    }
    if(input.tap)this.next.tap=true
    if(input.altTap)this.next.altTap=true
    if(now-this.lastSend<1000/TICK_RATE-1||this.player.match.ended)return
    this.lastSend=now
    const seq=++this.sequence
    const {turnX=0,turnY=0}=this.next
    if(turnX||turnY)this.turns.push({seq,turnX,turnY})
    this.send({type:'input',seq,input:{...input,...this.next}})
    this.next={}
  }
}

export class PrivateRoom{
  constructor(code,team,role,onLobby,onClose,mapId){
    const url=new URL('/match',location.href)
    url.protocol=location.protocol==='https:'?'wss:':'ws:'
    const socket=this.socket=new WebSocket(url)
    this.onClose=onClose
    this.watch()
    socket.onopen=()=>this.send({type:code?'join':'create',version:PROTOCOL,code,team,role,mapId:code?undefined:mapId})
    socket.onclose=()=>this.fail('Connection lost. Check that the multiplayer server is running.')
    socket.onmessage=event=>{
      if(this.closed)return
      const msg=JSON.parse(event.data)
      if(msg.type==='error'){this.fail(msg.reason);return}
      if(msg.type==='lobby'){
        if(!this.pending)clearTimeout(this.timeout)
        const first=!this.code
        this.code=msg.code
        this.mapId=msg.mapId
        this.canChooseMap=msg.canChooseMap
        this.inviteCode=msg.other?null:msg.code
        this.link=new URL(location.pathname+'#join='+msg.code,msg.inviteOrigin||location.origin).href
        onLobby(msg,first)
      }else if(msg.type==='state'){
        if(msg.ended)clearTimeout(this.timeout)
        else this.watch()
        try{
          if(msg.terrain){
            this.view=new NetworkView(msg,message=>this.send(message))
            this.pending.resolve(this.view)
            this.pending=null
          }else{
            this.view.apply(msg)
            for(const effect of msg.events)this.effect(effect)
          }
        }catch(error){
          console.error(error)
          this.fail('Match out of sync. Rejoin the room.')
        }
      }
    }
  }
  watch(){
    clearTimeout(this.timeout)
    this.timeout=setTimeout(()=>this.fail('Room connection timed out.'),10000)
  }
  deploy(team,role,effect){
    this.effect=effect
    this.watch()
    return new Promise((resolve,reject)=>{
      this.pending={resolve,reject}
      this.send({type:'deploy',team,role})
    })
  }
  send(message){
    if(this.socket.readyState===WebSocket.OPEN)this.socket.send(JSON.stringify(message))
  }
  fail(reason){
    if(this.closed)return
    this.close()
    this.onClose(reason)
  }
  close(){
    this.closed=true
    clearTimeout(this.timeout)
    this.pending?.reject(Error('Room closed.'))
    this.socket.close()
  }
}
