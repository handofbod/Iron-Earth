// Fractions of a full reload. The simulation, HUD and first-person model
// share the instant the feed is seated and the action closes.
export const feed={
  slide:{seat:.69,close:.84},
  mag:{seat:.69,close:.89},
  clip:{seat:.63,close:.79},
  stripper:{seat:.61,close:.89},
  belt:{open:.2,attach:.52,feed:.68,seat:.81,close:.93}
}

// Select once from the planned round count. The ammo count changes mid-reload.
export function reloadAction(action,gun,count){
  return action==='stripper'&&count<gun.mag?'single':action
}
// Loose rounds have fixed opening and closing strokes, even for one round.
export const openSeconds=.4,closeSeconds=.5
export function roundAt(gun,count){
  const delay=gun.roundDelay??(gun.reload-openSeconds-closeSeconds)/gun.mag
  return openSeconds+delay*count
}
export function reloadDuration(gun,action,count){
  return reloadAction(action,gun,count)==='single'?roundAt(gun,count)+closeSeconds:gun.reload
}
export function boltReturn(m){
  if(m.action==='single')return 1-.16/m.reloadTime
  if(!m.empty&&(m.action==='slide'||m.action==='mag'))return 0
  return feed[m.action].close
}
