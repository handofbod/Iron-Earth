// Compare runs on the same machine. Wall times are observations, never pass/fail limits.
import {readFile} from 'node:fs/promises'
import {singlePlayer} from '../dist/match.js'
import {makeField} from '../dist/field.js'
import {sunlight,lightScene} from '../dist/lighting.js'
import {terrain,scenery,verge} from '../dist/scenery.js'

function measure(label,warmup,count,fn){
  const samples=[]
  for(let i=-warmup;i<count;i++){
    const start=performance.now()
    fn(i)
    if(i>=0)samples.push(performance.now()-start)
  }
  samples.sort((a,b)=>a-b)
  const pct=p=>samples[Math.ceil(p*count)-1].toFixed(3)
  console.log(label,{samples:count,p50:pct(.5),p95:pct(.95),p99:pct(.99)})
}

console.log(process.version,process.platform,process.arch,'— milliseconds per operation')
for(const editing of [false,true]){
  const m=singlePlayer(0,4,()=>{},452)
  Object.assign(m.p,{x:36.5,z:135.5,yaw:0,pitch:-.65})
  m.switchTool(true)
  const idle={},dig={fire:true},build={right:true}
  measure(editing?'Engineer digging and filling':'Stationary engineer',600,3600,()=>{
    m.match.tick(1/60,{[m.p.id]:editing?(m.match.map.version%2?build:dig):idle})
  })
  console.log('Total terrain edits including warmup',m.match.map.version)
}

// Use the same static geometry, camera and WASM memory layout as the regression suite.
const bytes=await readFile(new URL('../dist/raster.wasm',import.meta.url))
const {instance:{exports:r}}=await WebAssembly.instantiate(bytes,{env:{abort(){throw Error('WASM aborted')}}})
r.memory.grow(1024)
const map=makeField(),shade=new Uint8Array(r.memory.buffer,17367040,1024*2048)
measure('Shadow atlas',5,50,()=>sunlight(map,shade))
let offset=20*1024*1024
const meshes=[terrain(map).finish(),lightScene(scenery(map).finish(),map),verge(map).finish()]
const buffers=meshes.map(data=>{
  const buffer=[offset,data.length/7]
  new Float32Array(r.memory.buffer,offset,data.length).set(data)
  offset+=data.byteLength
  return buffer
})
measure('WASM static frame at 800 × 480',5,50,()=>{
  r.frame(800,480)
  r.view(47.5,1.61,141.5,0,-.038,345,0)
  for(const [start,count] of buffers)r.draw(start,count,0,0,0,0,0)
})
