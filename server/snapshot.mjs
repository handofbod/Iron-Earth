import {column} from '../dist/soil.js'
import {pawnFields,personalFields} from '../dist/protocol.js'

// Build a public frame once. Never walk the simulation object graph or send AI state.
export function worldFrame(match,tick){
  const {time,ended,scores,overtime,notice,blasts}=match
  return {
    type:'state',tick,time,ended,scores,overtime,notice,blasts,version:match.map.version,
    pawns:match.pawns.map(p=>pawnFields.map(key=>p[key])),
    flags:match.flags.map(({carrier,...flag})=>({...flag,carrier:carrier?.id??null})),
    shells:match.shells.map(({owner,x,y,z,rest,life})=>({owner:owner.id,x,y,z,rest,life})),
    feed:match.feed.map(({killer,victim,...entry})=>({...entry,killer:killer.id,victim:victim.id}))
  }
}

export function playerFrame(world,player,ack,events,initial=false){
  const id=player.p.id
  const message={
    ...world,id,ack,
    personal:Object.fromEntries(personalFields.map(key=>[key,player[key]])),
    slots:player.slots.map(({ammo,reserve})=>({ammo,reserve})),
    events:events.filter(e=>e.recipientId===undefined||e.recipientId===id)
  }
  if(initial){
    const {altered}=player.match.map
    message.mapId=player.match.map.id
    message.terrain=[]
    for(let i=0;i<altered.length;i++)if(altered[i])message.terrain.push([i,column(player.match.map,i)])
  }
  return message
}
