import {randomInt} from 'node:crypto'
import {WebSocketServer,WebSocket} from 'ws'
import {CODE_LENGTH,PROTOCOL,TICK_RATE} from '../dist/protocol.js'
import {Room} from './room.mjs'
import {mapInfo} from '../dist/maps.js'

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const newCode=()=>Array.from({length:CODE_LENGTH},()=>alphabet[randomInt(alphabet.length)]).join('')

export function attachMultiplayer(server,{lanOrigin}={}){
  const sockets=new WebSocketServer({noServer:true,maxPayload:2048,perMessageDeflate:false})
  const rooms=new Map()
  function upgrade(req,socket,head){
    const host=req.headers.host
    const origin=req.headers.origin
    if(req.url!=='/match'||!host||![`http://${host}`,`https://${host}`].includes(origin)||sockets.clients.size>=64){
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
      return
    }
    sockets.handleUpgrade(req,socket,head,ws=>sockets.emit('connection',ws,req))
  }
  server.on('upgrade',upgrade)

  sockets.on('connection',(ws,req)=>{
    const local=/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host)
    const peer={
      send(message){
        if(ws.readyState!==WebSocket.OPEN)return
        if(ws.bufferedAmount>512*1024){ws.terminate();return}
        if(message.type==='lobby'&&local&&lanOrigin)message.inviteOrigin=lanOrigin
        ws.send(JSON.stringify(message))
      }
    }
    const reject=reason=>{
      peer.send({type:'error',reason})
      ws.close(1008)
    }
    const timeout=setTimeout(()=>ws.terminate(),10000)
    ws.alive=true
    ws.on('pong',()=>{ws.alive=true})
    ws.on('error',()=>ws.terminate())
    ws.on('close',()=>{
      clearTimeout(timeout)
      const room=peer.room
      if(!room)return
      room.leave(peer)
      if(!room.members.size)rooms.delete(room.code)
    })
    let remaining=150,windowStart=performance.now()
    ws.on('message',(data,binary)=>{
      if(ws.readyState!==WebSocket.OPEN)return
      const now=performance.now()
      if(now-windowStart>=1000){windowStart=now;remaining=150}
      if(binary||--remaining<0)return reject('Unsupported message or input rate.')
      let message
      try{message=JSON.parse(data)}catch{return reject('Invalid message.')}
      if(!message||typeof message.type!=='string')return reject('Invalid message.')
      if(peer.room){
        const error=peer.room.receive(peer,message)
        if(error)peer.send({type:'error',reason:error})
        return
      }
      const {type,version,code,team,role}=message
      if(version!==PROTOCOL)return reject('Different game version. Refresh the page.')
      let room
      if(type==='create'){
        if(!mapInfo(message.mapId))return reject('Unknown battlefield.')
        if(rooms.size>=16)return reject('Server is full. Try again later.')
        let key
        do{key=newCode()}while(rooms.has(key))
        room=new Room(key,message.mapId)
      }else if(type==='join')room=rooms.get(code)
      if(!room)return reject('Room not found. Check the code or ask for a new invite.')
      const error=room.join(peer,team,role)
      if(error)return reject(error)
      clearTimeout(timeout)
      rooms.set(room.code,room)
    })
  })

  const heartbeat=setInterval(()=>{
    for(const ws of sockets.clients){
      if(!ws.alive){ws.terminate();continue}
      ws.alive=false
      ws.ping()
    }
  },5000)
  // Carry fractional steps across timer calls. Bound catch-up after a process stall.
  const interval=1000/TICK_RATE
  let last=performance.now(),elapsed=0
  const clock=setInterval(()=>{
    const now=performance.now()
    elapsed=Math.min(interval*5,elapsed+now-last)
    last=now
    while(elapsed>=interval){
      for(const room of rooms.values())room.step()
      elapsed-=interval
    }
  },8)
  function close(){
    clearInterval(clock)
    clearInterval(heartbeat)
    server.off('upgrade',upgrade)
    for(const ws of sockets.clients)ws.terminate()
    sockets.close()
  }
  server.once('close',close)
  return {rooms,close}
}
