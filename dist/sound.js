let context,main,buffer,gain=.65
function start(){
 try{
 if(!context){
  context=new AudioContext()
  main=context.createGain();main.gain.value=gain
  const limit=context.createDynamicsCompressor();limit.threshold.value=-12;limit.knee.value=8;limit.ratio.value=5
  main.connect(limit).connect(context.destination)
  buffer=context.createBuffer(1,context.sampleRate*1.5,context.sampleRate)
  const a=buffer.getChannelData(0)
  for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 }
 if(context.state==='suspended')context.resume().catch(()=>{})
 }catch{}
}
function play(frequency,end,seconds,volume,when=0,noise=false,pan=0){
 if(!context||!gain)return
 const t=context.currentTime+when
 let node,src,f
 if(noise){
  src=context.createBufferSource();src.buffer=buffer
  node=context.createBiquadFilter();node.type='lowpass';node.Q.value=.4
  src.connect(node);f=node.frequency
 }else{src=node=context.createOscillator();f=node.frequency}
 const amp=context.createGain()
 f.setValueAtTime(frequency,t);f.exponentialRampToValueAtTime(end,t+seconds*.8)
 amp.gain.setValueAtTime(.00001,t)
 amp.gain.exponentialRampToValueAtTime(volume,t+.003)
 amp.gain.exponentialRampToValueAtTime(.00001,t+seconds)
 node.connect(amp)
 if(pan&&context.createStereoPanner){const p=context.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));amp.connect(p).connect(main)}
 else amp.connect(main)
 if(noise)src.start(t,Math.random()*.22)
 else src.start(t)
 src.stop(t+seconds+.01)
}
export const sound={
 start,
 volume(v){gain=v;if(main)main.gain.setTargetAtTime(v,context.currentTime,.02)},
 click(){start();play(850,320,.067,.09);play(7000,2100,.084,.21,0,true)},
 shot(role,dist=0,pan=0){
  const vol=dist?.36/(1+dist*.105):1, high=role===1||role===2
  if(role===5){
    play(9700/(1+dist*.056),690,.24,vol,0,true,pan)
    play(245,49,.18,vol*.67,0,false,pan)
    play(1450,170,.49,vol*.54,.045,true,-pan)
    if(!dist)play(5300,820,.08,.35,.091,true)
    return
  }
  play((high?8000:4800)/(1+dist*.065),360,.28,vol*1.3,0,true,pan)
  play(high?164:130,40,.29,vol*.65,0,false,pan)
  play(670,90,high?.62:1.07,vol*.95,.017,true,pan)
  play(1900,90,.7,vol*.21,.11,true,-pan)
  if(!dist)play(7700,680,.09,.23,.08,true)
 },
 dig(build){play(1800,120,.5,.95,0,true);play(130,42,.16,.4);if(!build)play(5400,990,.29,.38,.055,true)},
 step(fast){play(460,90,.21,fast?.3:.19,0,true);play(3600,300,.16,.09,.033,true)},
 hit(kill){play(kill?1100:800,290,.09,.16);if(kill){play(1850,900,.34,.1,.05);play(4000,1300,.2,.28,.045,true)}},
 hurt(){play(190,45,.5,.74);play(1400,70,.36,.8,0,true)},
 action(t=0){play(6400,730,.13,.3,t,true);play(450,100,.071,.15,t);play(4300,330,.16,.34,t+.13,true)},
 bolt(t){play(5200,760,.21,.41,0,true);play(1030,260,.077,.12);play(3700,1450,.17,.54,t*.35,true);play(720,125,.11,.21,t*.47)},
 metal(k){play(k==='pin'?2300:k==='round'?1450:970,520,.083,.14);play(6300,1170,.117,.39,.011,true)},
 throw(){play(1300,160,.43,.36,0,true)},
 bounce(d,p){play(650,100,.168,.26/(1+d*.14),0,true,p);play(1360,480,.067,.11/(1+d*.13),.004,false,p)},
 blast(d,p){
   const k=1/(1+d*.047),t=d/340
   play(8100*k+300,110,.75,2.25*k,t,true,p)
   play(118,24,1.1,1.67*k,t,false,p)
   play(530,72,1.24,2*k,t+.062,true,p)
   play(1340,85,1.04,.86*k,t+.23,true,-p)
 },
 signal(kind){
   const seq=kind==='score'?[392,523,659,784]:kind==='take'||kind==='extra'?[523,659]:[494,392]
   seq.forEach((f,i)=>{play(f,f,.54,.103,.12*i);play(f*2,f*2,.39,.047,.12*i)})
 },
 ping(){play(1990,2120,.79,.24);play(3140,2980,.47,.14)},
 end(won){[196,246,294,392].forEach((f,i)=>play(won?f:f*.65,won?f:f*.6,1.1,.16,i*.14))}
}
