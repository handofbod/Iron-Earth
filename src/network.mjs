import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createServer} from 'node:http'
import WebSocket from 'ws'
import {attachMultiplayer} from '../server/multiplayer.mjs'
import {PROTOCOL} from '../dist/protocol.js'
import {GUNNER} from '../dist/arsenal.js'

const server=createServer()
const {rooms}=attachMultiplayer(server)
server.listen(0,'127.0.0.1')
await once(server,'listening')
const host='127.0.0.1:'+server.address().port
const clients=[]

async function connect(origin='http://'+host){
  const socket=new WebSocket('ws://'+host+'/match',{origin})
  clients.push(socket)
  const messages=[]
  socket.on('message',bytes=>messages.push(JSON.parse(bytes)))
  await once(socket,'open')
  return {
    send(data){socket.send(JSON.stringify(data))},
    close(){socket.close()},
    async next(type,condition=()=>true){
      const deadline=Date.now()+4000
      while(Date.now()<deadline){
        const i=messages.findIndex(message=>message.type===type&&condition(message))
        if(i>=0)return messages.splice(0,i+1).at(-1)
        await new Promise(resolve=>setTimeout(resolve,10))
      }
      throw Error('Timed out waiting for '+type)
    }
  }
}

try{
  await assert.rejects(connect('http://invalid.example'),/403/)
  const create={type:'create',team:0,role:4,version:PROTOCOL,mapId:'orchard'}
  const invalid=await connect()
  invalid.send({...create,mapId:'unknown'})
  assert.match((await invalid.next('error')).reason,/battlefield/)
  assert.equal(rooms.size,0)
  const a=await connect()
  a.send(create)
  const {code,mapId,canChooseMap}=await a.next('lobby')
  assert.equal(code.length,6)
  assert.equal(mapId,'orchard')
  assert.equal(canChooseMap,true)
  a.send({type:'map',mapId:'redoubt'})
  assert.equal((await a.next('lobby')).mapId,'redoubt')
  a.send({type:'deploy',team:0,role:4})
  const initial=await a.next('state')
  assert.equal(initial.mapId,'redoubt')
  assert.equal(initial.pawns.length,24)
  assert.equal(initial.terrain.length,0)
  const b=await connect()
  const join={type:'join',team:1,role:0,code,version:PROTOCOL,mapId:'village'}
  b.send(join)
  const lobby=await b.next('lobby',m=>m.other.deployed)
  assert.equal(lobby.mapId,initial.mapId)
  assert.equal(lobby.canChooseMap,false)
  b.send({type:'deploy',team:1,role:GUNNER})
  const guest=await b.next('state')
  assert.equal(guest.mapId,initial.mapId)
  assert.notEqual(initial.id,guest.id)
  const third=await connect()
  third.send(join)
  assert.match((await third.next('error')).reason,/full/)
  const other=await connect()
  other.send(create)
  assert.notEqual((await other.next('lobby')).code,code)
  assert.equal(rooms.size,2)
  b.send({type:'input',seq:1,input:{id:initial.id,x:9}})
  assert.match((await b.next('error')).reason,/controls/)
  b.send({type:'input',seq:2,input:{forward:1,tap:true}})
  const own=await b.next('state',f=>f.ack===2&&f.events.some(e=>e.type==='shot'&&e.actorId===guest.id))
  const remote=await a.next('state',f=>f.tick===own.tick)
  assert.equal(remote.ack,0)
  assert.deepEqual(remote.pawns,own.pawns)
  assert.equal(remote.pawns.filter(p=>p[2]).length,2)
  assert.notEqual(own.pawns[guest.id][6],guest.pawns[guest.id][6])
  assert.ok(remote.events.some(e=>e.type==='shot'&&e.actorId===guest.id&&e.weapon===GUNNER))
  a.close()
  await b.next('lobby',m=>!m.other)
  await b.next('state',f=>f.pawns.filter(p=>p[2]).length===1)
  other.close()
  b.close()
  for(let i=0;i<100&&rooms.size;i++)await new Promise(resolve=>setTimeout(resolve,10))
  assert.equal(rooms.size,0)
  const late=await connect()
  late.send(join)
  assert.match((await late.next('error')).reason,/not found/)
  console.log('WebSocket origins, isolation, capacity, authoritative updates, host departure and cleanup passed')
}finally{
  for(const socket of clients)socket.terminate()
  server.close()
}
