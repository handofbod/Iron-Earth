// Coordinates describe the north half of a 96 × 152 field. The two new
// layouts rotate through 180° so each faction gets the same approaches.
export const maps=[
  {id:'village',name:'Sainte-Mère-Église',summary:'Fight through village streets or flank the church along the back roads.'},
  {id:'orchard',name:'Les Vergers',summary:'Slip through hedgerows and orchards. Watch the long lanes between the mills.',land:orchard,place:farms},
  {id:'redoubt',name:'La Redoute',summary:'Cross the crater field from trench to trench. Use the bunkers to break sightlines.',land:trenches,place:forts}
]
export const defaultMap=maps[0].id
export const mapInfo=id=>maps.find(map=>map.id===id)

const road=d=>d<1.7?2:d<2.7?1:0
function orchard(x,z){
  const bend=8*Math.sin((z-24)*Math.PI/52)
  const track=road(Math.min(Math.abs(x-47.5-bend),Math.abs(z-35-.05*(x-48)),
    Math.abs(x-24+.11*(z-44)),Math.abs(x-76+z*.055),Math.abs(z-75.5)))
  const ditch=z>38&&z<69&&(Math.abs(x-29)<1.5||Math.abs(x-67)<1.5)
  const bank=(z===47||z===62)&&x>31&&x<66
  return [track,track?0:ditch?-1:bank?1:0]
}
function farms(add,side){
  add('house',22,18,8,7,4.2,3)
  add('house',68,21,7,6,4.7,1)
  add('hay',34,23,2,2,1.55)
  add('wall',39,26,6,1,1.25)
  add('bags',51,26,5,1,.96)
  add('hedge',6,29,14,1,1.65)
  add('hedge',30,30,9,1,1.65)
  add('hedge',56,31,11,1,1.65)
  add('hedge',79,33,11,1,1.65)
  for(const [x,z,n] of [[4,46,10],[16,46,6],[29,51,12],[44,51,7],[61,45,9],[78,48,13],
    [7,64,12],[26,66,9],[42,69,6],[56,62,9],[76,65,9]])add('hedge',x,z,n,1,1.65)
  // Staggered rows leave crossfire gaps and a ditch on the inside of each orchard.
  for(const x of [7,13,19,79,85,91])for(const z of [39,52,58,70])
    add('tree',x,z+(x%4),1,1,5.4+(z+x)%3)
  for(const x of [8,15,84,90])for(const z of [10,18,25])add('tree',x,z,1,1,7)
  add('house',34,38,8,7,4.4,2)
  add('house',60,51,6,8,3.9,3)
  add('mill',34,56,6,6,10,side)
  add('wall',40,60,5,1,1.24)
  add('wall',44,57,1,3,1.24)
  add('boxes',47,43,2,2,1.6)
  add('bags',56,47,4,1,.96)
  add('hay',30,39,2,2,1.55)
  add('hay',46,54,2,2,1.55)
  add('hay',50,59,2,2,1.55)
  add('hay',58,66,2,2,1.55)
  add('hay',60,67,2,2,1.55)
  add('bags',31,71,5,1,.97)
  add('tank',50,68,4,6,1.8)
  add('tree',45,32,1,1,8)
  add('tree',63,39,1,1,9)
  add('tree',40,72,1,1,8)
}
const craters=[[14,40,4],[36,44,3],[55,36,3],[70,46,4],[82,31,3],[24,60,3],
  [8,69,3],[37,68,4],[47,72,3],[58,62,4],[73,72,3],[87,65,4]]
function trenches(x,z){
  const track=road(Math.min(Math.abs(x-20-z*.12),Math.abs(x-77+z*.12),Math.abs(z-23)))
  if(track)return [track,0]
  for(const [cx,cz,r] of craters){
    const d=(x-cx)**2+(z-cz)**2
    if(d<=r*r)return [0,d<=(r-2)**2?-2:-1]
  }
  // Stepped firing trenches, with open traverses through the front bank.
  const bend=2*((x>>3)%2)
  for(const row of [30,52,64]){
    const t=z-row-bend
    if(x>5&&x<90&&(t===0||t===1))return [0,-1]
    if(t===2&&x%13<8&&x>6&&x<89)return [0,1]
  }
  if(z>30&&z<66&&(Math.abs(x-16)<2||Math.abs(x-47-Math.round(2*Math.sin(z*.35)))<2||Math.abs(x-80)<2))return [0,-1]
  return [0,0]
}
function forts(add){
  add('boxes',36,20,2,2,1.56)
  add('bags',43,26,4,1,.97)
  add('bags',51,26,4,1,.97)
  add('bunker',29,25,9,5,3.4)
  add('bunker',60,24,8,5,3.2)
  add('tank',8,20,4,6,1.8)
  add('wall',79,20,8,1,1.28)
  add('bunker',52,42,10,6,3.55)
  add('bunker',10,56,7,5,3.1)
  add('bunker',77,56,8,5,3.3)
  add('bunker',38,57,7,5,3.1)
  add('tank',26,43,4,6,1.8)
  add('tank',61,68,4,6,1.8)
  for(const [x,z] of [[7,33],[22,39],[42,37],[52,50],[67,40],[84,48],
    [20,68],[31,71],[41,73],[52,68],[74,63],[84,73]])add('hedgehog',x,z,1,1,1.34)
  for(const [x,z] of [[19,28],[34,36],[39,49],[68,58],[28,68],[54,71]])add('bags',x,z,5,1,.96)
  for(const [x,z] of [[41,42],[64,39],[88,54],[19,56],[32,59],[49,66]])add('rubble',x,z,2,2,1.2)
  for(const [x,z] of [[10,12],[15,16],[22,23],[5,44],[88,8],[81,13],[89,35],[7,61],[91,72]])add('tree',x,z,1,1,7.3)
}
