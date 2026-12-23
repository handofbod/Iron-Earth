import {GUNNER,PISTOL} from './arsenal.js'

// Original mono samples, rendered once per weapon. The first milliseconds
// carry the crack, followed by turbulent gas, reflections and moving metal.
// Each row sets blast colour, pressure duration, crack, tail, action time
// and action weight. Order matches the six loadouts and sidearm per side.
const profiles=[
  [
    [245, .067, .94, .65, .069, .54], // Garand
    [340, .033, .54, .29, .045, .72], // Thompson
    [177, .076, .82, .58, .055, .81], // BAR
    [298, .084, 1.2, .91, .000, 0],   // Springfield
    [480, .039, .86, .38, .062, .38], // Carbine
    [148, .093, .98, .74, .072, 1.0], // M1919
    [395, .032, .63, .23, .036, .51]  // M1911
  ],[
    [211, .095, 1.1, .84, .000, 0],   // Kar98k
    [420, .029, .79, .32, .063, .82], // MP 40
    [314, .052, .87, .46, .052, .57], // StG 44
    [231, .089, 1.19,.89, .000, 0],   // Scoped Kar98k
    [260, .063, 1.04,.63, .081, .65], // Gewehr 43
    [370, .045, 1.21,.48, .029, .98], // MG 42
    [608, .023, .97, .21, .027, .67]  // P38
  ]
]

// Subtract two filtered noise bands. Short attacks keep the report sharp
// without the pitched oscillator sweep of a synthesised drum.
function burst(data,rate,at,duration,level,low,high,attack=.00035){
  const start=Math.floor(at*rate),end=Math.min(data.length,start+Math.ceil(duration*rate))
  const hi=1-Math.exp(-2*Math.PI*high/rate),lo=1-Math.exp(-2*Math.PI*low/rate)
  const decay=Math.exp(-5/(rate*duration)),rise=Math.exp(-3/(rate*attack))
  let fast=0,slow=0,weight=level,fade=1
  for(let i=start;i<end;i++){
    const white=Math.random()*2-1
    fast+=hi*(white-fast);slow+=lo*(white-slow)
    data[i]+=(fast-slow)*weight*(1-fade)
    weight*=decay;fade*=rise
  }
}

export function report(rate,team,index){
  const [colour,body,crack,tail,cycle,metal]=profiles[team][index]
  const data=new Float32Array(Math.ceil(rate*(tail+.22)))
  burst(data,rate,0,.015,crack*1.7,1700,14800,.0001)
  burst(data,rate,.0005,body*1.7,2.6,colour,colour*8)
  burst(data,rate,.001,body*3,8.4,42,colour,.0018)
  burst(data,rate,.004,tail,3.1,63,590,.017)
  // Irregular early reflections followed by a softer outdoor echo.
  for(const delay of [.016,.031,.053,.088,.143,.208]){
    const t=delay*(.8+tail*.45)
    burst(data,rate,t,body+delay*1.4,.92*Math.exp(-8*t),140,3800/(1+18*t),t*.12)
  }
  if(metal){
    burst(data,rate,cycle,.022,metal*.82,2300,10700)
    burst(data,rate,cycle+.006,.042,metal*.57,580,2400)
    burst(data,rate,cycle*1.51,.028,metal*.36,3200,12000)
  }
  if(index===GUNNER){
    // A second, irregular series of clacks follows the belt feed.
    for(const delay of [.008,.018,.031]){
      burst(data,rate,cycle+delay,.017,.53,team?2400:900,team?8500:5100)
    }
  }else if(index===PISTOL){
    burst(data,rate,cycle+.021,.038,.75,1100,4600)
  }else if(index===2){
    // BAR action and StG receiver have different return strokes.
    burst(data,rate,cycle+.031,.061,team?.65:1.02,team?1200:430,team?5400:1900)
  }
  for(let i=0;i<data.length;i++)data[i]=Math.tanh(data[i]*1.55)
  return data
}

export function artillery(rate){
  const data=new Float32Array(rate*4)
  burst(data,rate,0,.48,2.2,65,650,.055)
  burst(data,rate,.05,2.4,7.8,27,124,.16)
  burst(data,rate,.39,3.5,4.2,32,214,.38)
  return data
}
