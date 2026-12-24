import {W,D} from './field.js'
import {soldierShadows,shadowScale} from './lighting.js'

// Hardware path. The world and the fallback rasteriser share the same vertex
// stream, projection, textures, light map and camera. The sky is behind this layer.
export const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec2 uv;
layout(location=2) in float packedRGB;
layout(location=3) in float material;
uniform vec3 cameraPos;
uniform vec3 offset;
uniform vec4 cameraAngle;
uniform vec4 modelAngle;
uniform vec2 focal;
uniform vec3 illumination;
out vec3 worldPos;
out vec2 uv0;
out float depth;
flat out int tile;
flat out vec3 colour;
void main(){
 vec3 p=position;
 p.yz=mat2(modelAngle.w,modelAngle.z,-modelAngle.z,modelAngle.w)*p.yz;
 p.xz=mat2(modelAngle.y,modelAngle.x,-modelAngle.x,modelAngle.y)*p.xz;
 worldPos=p+offset;
 p=worldPos-cameraPos;
 float x=dot(cameraAngle.yx,p.xz);
 float forwardZ=dot(vec2(cameraAngle.x,-cameraAngle.y),p.xz);
 float y=cameraAngle.w*p.y-cameraAngle.z*forwardZ;
 float z=cameraAngle.w*forwardZ+cameraAngle.z*p.y;
 gl_Position=vec4(focal*vec2(x,y),z*1.00038-.0760144,z);
 depth=z;uv0=uv;tile=int(material);
 int rgb=int(packedRGB);
 colour=vec3((rgb>>16)&255,(rgb>>8)&255,rgb&255)*illumination/255.;
}`
export const fragment=`#version 300 es
precision highp float;
precision highp int;
in vec2 uv0;
in float depth;
flat in int tile;
flat in vec3 colour;
uniform sampler2D atlas;
uniform sampler2D lightMap;
uniform sampler2D shadows;
uniform vec4 flares[4];
in vec3 worldPos;
out vec4 frag;
void main(){
 float light=1.; vec3 sky=vec3(1.);
 if(tile!=0){
   vec2 repeatUV=fract(uv0/128.);
   vec2 texuv=vec2(repeatUV.x,(float(tile)+repeatUV.y)/16.);
   light=texture(atlas,texuv).r*1.9921875;
   if(tile==15&&light<.46)discard;
   if(tile>0&&tile<=5){
     float shade=texture(lightMap,uv0/vec2(4096.,8192.)).r*1.9921875;
     float shadow=texture(shadows,worldPos.xz/vec2(${W}.,${D}.)).r;
     shade=mix(shade,min(shade,.49),shadow);
     sky=mix(vec3(.86,.98,1.19),vec3(1.076,1.012,.89),smoothstep(.5,1.12,shade));
     light*=shade;
   }
 }
 vec3 surface=colour*light*sky;
 for(int i=0;i<4;i++){
   vec3 diff=worldPos-flares[i].xyz;
   surface+=vec3(1.,.55,.18)*colour*flares[i].w/(1.+dot(diff,diff));
 }
 // Low dust hangs in the lanes. Let high roofs retain more contrast.
 float lowAir=1.-smoothstep(1.,11.,worldPos.y);
 float distanceThroughAir=max(0.,depth-4.)*(.0066+.0026*lowAir);
 float fog=1.-exp(-distanceThroughAir*(.78+.49*distanceThroughAir));
 vec3 haze=mix(vec3(.62,.69,.73),vec3(.775,.756,.694),lowAir);
 frag=vec4(mix(surface,haze,fog),1.);
}`
const start=20*1024*1024
export class Graphics{
 constructor(canvas,gl){
  this.canvas=canvas;this.gl=gl;this.hardware=true
  const program=gl.createProgram()
  for(const [type,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,text);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
  gl.clearColor(0,0,0,0)
  this.uniform={}
  for(const name of ['cameraPos','cameraAngle','offset','modelAngle','focal','atlas','lightMap','illumination','flares[0]']){
    this.uniform[name]=gl.getUniformLocation(program,name)
  }
  const buffer=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,24*1024*1024,gl.DYNAMIC_DRAW)
  for(const [index,size,offset] of [[0,3,0],[1,2,12],[2,1,20],[3,1,24]]){
    gl.enableVertexAttribArray(index)
    gl.vertexAttribPointer(index,size,gl.FLOAT,false,28,offset)
  }
  this.textures=[gl.createTexture(),gl.createTexture(),gl.createTexture()]
  gl.uniform1i(this.uniform.atlas,0);gl.uniform1i(this.uniform.lightMap,1)
  gl.uniform1i(gl.getUniformLocation(program,'shadows'),2)
  this.shadows=new Uint8Array(W*D*shadowScale*shadowScale)
  this.texture(2,W*shadowScale,D*shadowScale,this.shadows)
 }
 texture(i,w,h,data){
   const g=this.gl
   g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,this.textures[i])
   g.texImage2D(g.TEXTURE_2D,0,g.R8,w,h,0,g.RED,g.UNSIGNED_BYTE,data)
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR)
 }
 upload(ptr,data){this.gl.bufferSubData(this.gl.ARRAY_BUFFER,ptr-start,data)}
 resize(w,h){this.canvas.width=w;this.canvas.height=h;this.gl.viewport(0,0,w,h)}
 lighting(r,g,b){this.gl.uniform3f(this.uniform.illumination,r,g,b)}
 lights(m){
   soldierShadows(m,this.shadows)
   const gl=this.gl
   gl.activeTexture(gl.TEXTURE2)
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,W*shadowScale,D*shadowScale,gl.RED,gl.UNSIGNED_BYTE,this.shadows)
   const list=new Float32Array(16)
   let i=0
   for(const q of m.blasts)if(i<16&&m.time-q.time<.32){
     list.set([q.x,q.y+.5,q.z,38*(1-(m.time-q.time)/.32)],i);i+=4
   }
   for(const b of m.pawns)if(i<16&&b.flash>0){
     list.set([b.x+Math.sin(b.yaw),b.y+1.45,b.z-Math.cos(b.yaw),b.flash*31],i);i+=4
   }
   this.gl.uniform4fv(this.uniform['flares[0]'],list)
 }
 frame(){const g=this.gl;g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)}
 view(x,y,z,yaw,pitch,f,hand){
   const g=this.gl,u=this.uniform
   if(hand){g.clear(g.DEPTH_BUFFER_BIT);g.uniform4fv(u['flares[0]'],new Float32Array(16))}
   g.uniform3f(u.cameraPos,x,y,z)
   g.uniform4f(u.cameraAngle,Math.sin(yaw),Math.cos(yaw),Math.sin(pitch),Math.cos(pitch))
   g.uniform2f(u.focal,f*2/this.canvas.width,f*2/this.canvas.height)
 }
 draw(ptr,n,x,y,z,yaw,pitch){
   const g=this.gl,u=this.uniform
   g.uniform3f(u.offset,x,y,z)
   g.uniform4f(u.modelAngle,Math.sin(yaw),Math.cos(yaw),Math.sin(pitch),Math.cos(pitch))
   g.drawArrays(g.TRIANGLES,(ptr-start)/28,n)
 }
}
