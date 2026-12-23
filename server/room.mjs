import {Match,validLoadout} from '../dist/match.js'
import {SNAPSHOT_RATE,TICK_RATE} from '../dist/protocol.js'
import {playerFrame,worldFrame} from './snapshot.mjs'
import {defaultMap,mapInfo} from '../dist/maps.js'

const held=['sprint','crouch','jump','right','fire']
const edges=['tap','altTap','reload','prime','release','bipod']
const axes=['forward','rightward']
const look=['turnX','turnY']
const allowed=new Set([...held,...edges,...axes,...look,'equip'])
const validNumber=(n,bound)=>Number.isFinite(n)&&Math.abs(n)<=bound

// Only intentions cross this boundary. An input never chooses a soldier or advances time.
function validInput(input){
  if(!input||typeof input!=='object'||Array.isArray(input))return false
  for(const [key,value] of Object.entries(input)){
    if(!allowed.has(key))return false
    if(axes.includes(key)){if(!validNumber(value,1))return false}
    else if(look.includes(key)){if(!validNumber(value,Math.PI*2))return false}
    else if(key==='equip'){if(![0,1,2].includes(value))return false}
    else if(typeof value!=='boolean')return false
  }
  return true
}

export class Room{
  constructor(code,mapId=defaultMap){
    this.code=code
    this.mapId=mapId
    this.members=new Set()
    this.match=null
    this.events=[]
    this.tick=0
  }
  canChooseMap(peer){
    return !this.match&&this.members.values().next().value===peer
  }
  lobby(){
    for(const peer of this.members){
      const other=[...this.members].find(p=>p!==peer)
      peer.send({type:'lobby',code:this.code,mapId:this.mapId,canChooseMap:this.canChooseMap(peer),other:other?{
        team:other.team,role:other.role,deployed:!!other.player
      }:null})
    }
  }
  join(peer,team,role){
    if(this.members.size>=2)return 'Room is full.'
    if(!validLoadout(team,role))return 'Invalid loadout.'
    Object.assign(peer,{room:this,team,role})
    this.members.add(peer)
    this.lobby()
  }
  leave(peer){
    if(!this.members.delete(peer))return
    if(peer.player)this.match.releaseHuman(peer.player.p.id)
    peer.player=null
    peer.room=null
    this.lobby()
  }
  deploy(peer,team,role){
    if(peer.player||!validLoadout(team,role))return 'Invalid deployment.'
    if(!this.match){
      this.match=new Match({humans:[],mapId:this.mapId,emit:event=>this.events.push(event)})
      this.tick=0
    }
    const player=this.match.addHuman(team,role)
    if(!player)return 'No free soldier yet. Try deploying again.'
    Object.assign(peer,{team,role,player,held:{},pending:{},sequence:0,ack:0,lastInput:this.tick,
      eventStart:this.events.length})
    peer.send(playerFrame(worldFrame(this.match,this.tick),player,0,[],true))
    this.lobby()
  }
  receive(peer,message){
    const {type,team,role,seq,input}=message
    if(type==='map'){
      if(this.canChooseMap(peer)&&mapInfo(message.mapId)){
        this.mapId=message.mapId
        this.lobby()
      }
      return
    }
    if(type==='deploy')return this.deploy(peer,team,role)
    if(type==='loadout'&&!peer.player&&validLoadout(team,role)){
      peer.team=team
      peer.role=role
      this.lobby()
      return
    }
    // A few in-flight inputs may arrive after the final frame.
    if(!peer.player)return
    if(type==='idle'){
      peer.held={}
      peer.pending={}
      peer.player.priming=false
      return
    }
    if(type!=='input'||!Number.isSafeInteger(seq)||seq<=0||!validInput(input))return 'Invalid controls.'
    if(seq<=peer.sequence)return
    peer.sequence=seq
    peer.lastInput=this.tick
    for(const key of axes)peer.held[key]=input[key]??0
    for(const key of held)peer.held[key]=!!input[key]
    // A quick click or mouse delta must survive a newer held-state packet before the tick.
    for(const key of edges)if(input[key])peer.pending[key]=true
    for(const key of look)peer.pending[key]=(peer.pending[key]??0)+(input[key]??0)
    if(input.equip!==undefined)peer.pending.equip=input.equip
  }
  step(){
    const match=this.match
    if(!match)return
    const inputs={}
    for(const peer of this.members){
      if(!peer.player)continue
      if(this.tick-peer.lastInput>=TICK_RATE/4)peer.held={}
      inputs[peer.player.p.id]={...peer.held,...peer.pending}
      peer.pending={}
      peer.ack=peer.sequence
    }
    match.tick(1/TICK_RATE,inputs)
    this.tick++
    if(!match.ended&&this.tick%(TICK_RATE/SNAPSHOT_RATE))return
    const world=worldFrame(match,this.tick)
    for(const peer of this.members){
      if(!peer.player)continue
      peer.send(playerFrame(world,peer.player,peer.ack,this.events.slice(peer.eventStart)))
      peer.eventStart=0
      if(match.ended)peer.player=null
    }
    this.events.length=0
    if(match.ended){
      this.match=null
      this.lobby()
    }
  }
}
