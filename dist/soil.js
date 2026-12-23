// One bit per metre from bedrock to the build limit. Most columns are solid
// up to soil[i]. Only overhangs need gaps below that cached top surface.
export const MIN=-3,MAX=3
export const bit=y=>1<<(y-MIN)
export const column=(map,i)=>(bit(map.soil[i])-1)^map.gaps[i]
export function setColumn(map,i,blocks){
  const top=MIN+32-Math.clz32(blocks)
  const gaps=(bit(top)-1)^blocks
  map.hollows+=Number(!!gaps)-Number(!!map.gaps[i])
  map.gaps[i]=gaps
  map.soil[i]=map.surface[i]=top
  map.altered[i]=1
}
// The top of the connected solid at or immediately below a given position.
// This also detects a step when the test point is inside that step.
export function ground(map,i,y){
  if(!map.gaps[i]||y>=map.soil[i])return map.surface[i]
  const blocks=column(map,i)
  let layer=Math.max(MIN,Math.floor(y))
  while(blocks&bit(layer))layer++
  return MIN+32-Math.clz32(blocks&(bit(layer)-1))
}
export function ceiling(map,i,y){
  if(!map.gaps[i]||y>=map.soil[i])return Infinity
  const blocks=column(map,i)&~(bit(Math.max(MIN,Math.ceil(y)))-1)
  return blocks?MIN+31-Math.clz32(blocks&-blocks):Infinity
}
