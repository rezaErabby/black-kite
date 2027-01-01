import * as T from './three.js'
import blocks from './assets/gulshan.json'
const {buildings,roads,water,parks}=blocks
const PI=Math.PI,vec=(x,y,z)=>new T.Vector3(x,y,z)
let seed=14233
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const pick=arr=>arr[Math.floor(rand()*arr.length)]
function canvas(w,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
function tex(c){
 const m=new T.CanvasTexture(c.canvas)
 m.colorSpace=T.SRGBColorSpace;m.anisotropy=4
 m.wrapS=m.wrapT=T.RepeatWrapping
 return m
}
function path(c,p,closed=true){
 c.beginPath()
 p.forEach((a,i)=>c[i?'lineTo':'moveTo'](...a))
 if(closed)c.closePath()
}
export function chart(){
 const c=canvas(1300)
 c.translate(650,650);c.fillStyle='#0d1f23';c.fillRect(-650,-650,1300,1300)
 c.fillStyle='#285763'
 for(const p of water){path(c,p);c.fill()}
 c.fillStyle='#24383b'
 for(const [,,,p] of buildings){path(c,p);c.fill()}
 c.strokeStyle='#81918b'
 for(const [w,p] of roads){if(w<4)continue;c.lineWidth=w*.52;path(c,p,false);c.stroke()}
 return c.canvas
}
function inside(x,z,p){
 let ok=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[i],[c,d]=p[j]
  if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)ok=!ok
 }
 return ok
}
class Geometry{
 constructor(){this.p=[];this.u=[];this.c=[];this.i=[]}
 vert(x,y,z,u,v,col){this.p.push(x,y,z);this.u.push(u,v);this.c.push(col,col,col)}
 wall(x,z,u,v,y,h,l,f,c){
  const n=this.p.length/3
  this.vert(x,y,z,0,0,c*.61);this.vert(u,y,v,l,0,c*.61)
  this.vert(u,h,v,l,f,c);this.vert(x,h,z,0,f,c)
  this.i.push(n,n+1,n+2,n,n+2,n+3)
 }
 flat(p,y,c){
  const n=this.p.length/3
  const tr=T.ShapeUtils.triangulateShape(p.map(a=>new T.Vector2(...a)),[])
  for(let [x,z] of p)this.vert(x,y,z,x/13,z/13,c)
  for(let [a,b,d] of tr)this.i.push(n+d,n+b,n+a)
 }
 build(scene,mat,casts=true){
  if(!this.i.length)return
  const g=new T.BufferGeometry()
  for(let [name,a,k] of [['position',this.p,3],['color',this.c,3],['uv',this.u,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,k))
  g.setIndex(this.i);g.computeVertexNormals()
  const m=new T.Mesh(g,mat)
  m.castShadow=casts;m.receiveShadow=true;scene.add(m)
  this.p=this.c=this.i=this.u=null
  return m
 }
}
function instances(scene,geo,mat,items,cast=false){
 const m=new T.InstancedMesh(geo,mat,items.length),o=new T.Object3D()
 items.forEach(([x,y,z,w,h,d,angle,col,tilt=0],i)=>{
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(tilt,angle,0,'YXZ');o.updateMatrix()
  m.setMatrixAt(i,o.matrix)
  if(col!=null)m.setColorAt(i,new T.Color(col))
 })
 m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m
}
const lam=props=>new T.MeshLambertMaterial(props)
function roofMap(){
 const c=canvas(512)
 c.fillStyle='#9a9386';c.fillRect(0,0,512,512)
 for(let i=0;i<18000;i++){
  c.fillStyle=i%2?'#1d1f2411':'#ffeed611'
  const s=rand()**7*44+1;c.fillRect(rand()*512,rand()*512,s,s*.7)
 }
 for(let i=0;i<512;i+=128){c.fillStyle='#36363646';c.fillRect(i,0,1,512);c.fillRect(0,i,512,1)}
 return tex(c)
}
function surface(size,boxes,trees){
 const c=canvas(size),sc=size/1680
 c.translate(size/2,size/2);c.scale(sc,sc)
 c.fillStyle='#777564';c.fillRect(-900,-900,1800,1800)
 for(let i=0;i<44000;i++){
  c.fillStyle=pick(['#d2c3ab24','#3d4b402b','#29372c44'])
  c.fillRect(rand()*1680-840,rand()*1680-840,rand()*14,rand()*12)
 }
 function tree(x,z,s){trees.push([x,z,s]);c.fillStyle='#18261784';c.beginPath();c.arc(x,z,s*.39,0,PI*2);c.fill()}
 for(const p of parks){
  path(c,p);c.fillStyle='#586237';c.fill()
  const xs=p.map(a=>a[0]),zs=p.map(a=>a[1]),l=Math.min(...xs),u=Math.min(...zs)
  for(let j=0;j<65;j++){
   const x=l+rand()*(Math.max(...xs)-l),z=u+rand()*(Math.max(...zs)-u)
   if(inside(x,z,p))tree(x,z,8+rand()*11)
  }
 }
 for(const p of water){
  path(c,p);c.strokeStyle='#415636';c.lineWidth=13;c.stroke()
  for(let i=0;i<p.length-1;i++){
   let [x,z]=p[i],[u,v]=p[i+1],len=Math.hypot(x-u,z-v)
   for(let j=0;j<len;j+=6+rand()*6){
    let a=x+(u-x)*j/len,b=z+(v-z)*j/len
    if(Math.abs(a)<680&&Math.abs(b)<690&&rand()>.14)tree(a+rand()*7-3,b+rand()*6-3,9+rand()*12)
   }
  }
 }
 c.lineCap='round';c.lineJoin='round'
 for(let border of [true,false])for(const [w,p] of roads){
  path(c,p,false);c.lineWidth=w+(border?3:0);c.strokeStyle=border?'#9f9685':w<3?'#938f7d':'#484a47';c.stroke()
 }
 for(const [w,p] of roads){
  if(w<4)continue
  if(w>6){c.setLineDash([3,4]);c.strokeStyle='#d9d1b580';c.lineWidth=.28;path(c,p,false);c.stroke();c.setLineDash([])}
  for(let i=1;i<p.length;i++){
   const [x,z]=p[i-1],[u,v]=p[i],a=Math.atan2(v-z,u-x),dx=Math.cos(a),dz=Math.sin(a)
   for(let j=4;j<Math.hypot(x-u,z-v);j+=7+rand()*8){
    const tx=x+dx*j,tz=z+dz*j
    if(Math.abs(tx)>630||Math.abs(tz)>650)continue
    let s=(w*.5+2)*(rand()>.5?1:-1)
    if(rand()<.72)tree(tx-dz*s,tz+dx*s,6+rand()*11)
    if(rand()<(w>6?.63:.2)){
     s=rand()>.5?1.65:-1.65
     let car=pick([0xd9d9cd,0x3d4042,0xbab5ad,0x9a4740,0x457667,0xdad6c5,0x656e80])
     boxes.push([tx-dz*s,.72,tz+dx*s,4.1,1.14,1.82,-a,car],[tx-dz*s,1.41,tz+dx*s,2.6,.45,1.68,-a,0x384649],[tx-dz*s,1.7,tz+dx*s,1.9,.14,1.65,-a,car])
    }
   }
  }
 }
 return tex(c)
}
function atmosphere(scene,img){
 const map=new T.Texture(img);map.needsUpdate=true;map.colorSpace=T.SRGBColorSpace
 const sky=new T.Mesh(new T.SphereGeometry(1800,48,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{pan:{value:map}},
  vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D pan;varying vec3 dir;
  void main(){
   vec3 v=normalize(dir);
   float u=fract(.557+atan(v.x,-v.z)/6.2831853);
   float y=clamp(.094+asin(v.y)*.865,0.,1.);
   vec3 c=mix(texture2D(pan,vec2(1.-u,y)).rgb,texture2D(pan,vec2(u,y)).rgb,smoothstep(0.,.06,u));
   c=mix(vec3(.56,.365,.235),c,smoothstep(-.05,.115,v.y));
   c+=vec3(1.,.54,.18)*.27*pow(max(0.,dot(v,normalize(vec3(.35,.235,-1.)))),52.);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 }))
 sky.renderOrder=-5;scene.add(sky)
 scene.fog=new T.FogExp2(0xc59878,.00184)
 const sun=new T.DirectionalLight(0xffce85,3.52)
 sun.position.set(.32,.41,-.95).normalize().multiplyScalar(970)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-605,right:605,top:580,bottom:-580,near:40,far:1900})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00016;sun.shadow.normalBias=.46;sun.shadow.radius=2
 scene.add(sun,new T.HemisphereLight(0xbeddf8,0xd3b9a0,1.08))
 return sky
}
function lake(scene,low){
 const rt=new T.WebGLRenderTarget(low?384:768,low?220:432)
 const mirror=new T.PerspectiveCamera(),mp=new T.Matrix4()
 const geo=new Geometry()
 for(let p of water)geo.flat(p,.22,1)
 const material=new T.ShaderMaterial({
  uniforms:{viewTex:{value:rt.texture},vp:{value:mp},clock:{value:0}},
  side:T.DoubleSide,
  vertexShader:`uniform mat4 vp;varying vec4 p;varying vec3 w;
  void main(){w=position;p=vp*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec4 p;varying vec3 w;uniform sampler2D viewTex;uniform float clock;
  float hash(vec2 v){return fract(sin(dot(v,vec2(27.13,57.37)))*43758.54);}
  float noise(vec2 v){
   vec2 a=floor(v),f=fract(v);f=f*f*(3.-2.*f);
   return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
  }
  void main(){
   vec2 v=w.xz*vec2(1.,4.);
   float a=noise(v*.32+clock*.35)+.42*noise(v*.97-clock*.55)-.71;
   float b=noise(v*.66-clock*.42)-.5;
   vec2 uv=p.xy/p.w*.5+.5+vec2(a*.007,b*.018);
   vec3 r=texture2D(viewTex,clamp(uv,.001,.999)).rgb;
   vec3 eye=normalize(cameraPosition-w);
   float f=.24+.64*pow(1.-max(0.,eye.y),3.);
   vec3 col=mix(vec3(.021,.067,.066),r,f)+a*.022;
   vec3 l=normalize(vec3(.32,.225,-.95));
   float sun=max(0.,dot(normalize(eye+l),normalize(vec3(.135*a,1.,.36*b))));
   col+=vec3(1.,.62,.24)*(pow(sun,70.)*.41+pow(sun,830.)*2.7);
   col=mix(col,vec3(.56,.365,.235),smoothstep(110.,960.,distance(w,cameraPosition)));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`
 })
 const m=geo.build(scene,material,false)
 const forward=vec(),up=vec()
 return (renderer,cam,ground,sky,sec,reflect)=>{
  material.uniforms.clock.value=sec
  if(!reflect)return
  mirror.position.copy(cam.position);mirror.position.y=.44-cam.position.y
  cam.getWorldDirection(forward);forward.y*=-1
  up.set(0,1,0).applyQuaternion(cam.quaternion);up.y*=-1
  mirror.up.copy(up);mirror.lookAt(forward.add(mirror.position));mirror.projectionMatrix.copy(cam.projectionMatrix)
  mirror.updateMatrixWorld();mp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  m.visible=ground.visible=false;sky.position.copy(mirror.position)
  renderer.setRenderTarget(rt);renderer.render(scene,mirror);renderer.setRenderTarget(null)
  ground.visible=m.visible=true
 }
}
export function city(renderer,scene,images,low){
 const sky=atmosphere(scene,images.sky)
 const walls=Array.from({length:8},()=>new Geometry()),roofs=new Geometry()
 const boxes=[],tanks=[],trees=[],leaves=[],grid=new Map()
 const asphalt=surface(low?2048:4096,boxes,trees)
 const ground=new T.Mesh(new T.PlaneGeometry(1680,1680),lam({map:asphalt}))
 ground.rotation.x=-PI/2;ground.receiveShadow=true;scene.add(ground)
 const key=(x,z)=>Math.floor(x/32)+Math.floor(z/32)*100
 for(const [levels,commercial,area,p] of buildings){
  const xs=p.map(a=>a[0]),zs=p.map(a=>a[1])
  const x=xs.reduce((a,b)=>a+b)/p.length,z=zs.reduce((a,b)=>a+b)/p.length
  const dist=Math.hypot(x,z)
  const main=Math.abs(x+377-.19*z)<49||Math.abs(z+574+.34*x)<42
  const office=commercial||main&&area>250&&rand()<.85||area>440&&rand()<.115
  let f=levels||Math.round(area<75?1+rand()*3:office?8+rand()*11:area<185?2+rand()*4:4+rand()*6)
  let h=Math.min(74,3.24*f)
  const tile=office?pick([4,4,5,6]):pick([0,0,1,2,2,3,7,6])
  const color=.72+rand()*.58
  const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
  for(let i=Math.floor((x0-2)/32);i<=Math.floor((x1+2)/32);i++)for(let j=Math.floor((z0-2)/32);j<=Math.floor((z1+2)/32);j++){
   const k=i+100*j
   if(!grid.has(k))grid.set(k,[])
   grid.get(k).push([p,h+5,x0,x1,z0,z1])
  }
  const detail=dist<540&&area>92
  for(let j=0;j<p.length;j++){
   const [a,b]=p[j],[u,v]=p[(j+1)%p.length],len=Math.hypot(a-u,b-v)
   if(len<.01)continue
   walls[tile].wall(a,b,u,v,-.3,h,Math.max(.25,Math.round(len/3.6)/4),f/4,color)
   if(detail&&len>2){
    boxes.push([(a+u)*.5,h+.29,(b+v)*.5,len+.12,.73,.21,-Math.atan2(v-b,u-a),0xbcb6a8])
   }
  }
  roofs.flat(p,h,.66+rand()*.48)
  if(detail&&inside(x,z,p)){
   const theta=-Math.atan2(p[0][1]-p[1][1],p[0][0]-p[1][0])
   const w=Math.min(Math.sqrt(area)*.26,6)
   boxes.push([x,h+1.46,z,w,2.92,w*.83,theta,pick([0xb5ab98,0x9b9787,0xaaa193,0xc7beb1])],[x,h+2.96,z,w+.28,.15,w*.83+.21,theta,0x918677])
   if(rand()<.8){
    const tx=x+Math.cos(theta)*(w*.5+1.4),tz=z-Math.sin(theta)*(w*.5+1.4)
    if(inside(tx,tz,p)){
     const col=pick([0x242825,0x262622,0x36444a,0x41677a,0x373936])
     tanks.push([tx,h+1.1,tz,1.04,2.18,1.04,0,col],[tx,h+2.26,tz,.8,.18,.8,0,col])
     for(let h1 of [0.38,1.02,1.78])tanks.push([tx,h+h1,tz,1.077,.08,1.077,0,0x343937])
    }
   }
   if(rand()<.31)boxes.push([x+.7,h+4.83,z,.09,3.8,.09,0,0x353939])
   if(office)for(let k=-2;k<=2;k++){
    const a=x+k*2,b=z-5
    if(inside(a,b,p))boxes.push([a,h+.78,b,1.73,1.56,1.73,0,0xb9bbb1],[a,h+1.58,b,1.23,.07,1.23,0,0x494947])
   }
  }
 }
 const src=images.facades,w=src.width/4,h=src.height/2
 walls.forEach((g,i)=>{
  const c=canvas(512)
  c.drawImage(src,(i%4)*w+2,Math.floor(i/4)*h+1,w-4,h-2,0,0,512,512)
  const mat=new T.MeshPhongMaterial({map:tex(c),vertexColors:true,side:T.DoubleSide,shininess:i>3&&i<7?19:3,specular:i>3&&i<7?0x656461:0x101010})
  g.build(scene,mat)
 })
 roofs.build(scene,lam({vertexColors:true,side:T.DoubleSide,map:roofMap()}))
 instances(scene,new T.BoxGeometry(),lam({}),boxes,true)
 instances(scene,new T.CylinderGeometry(1,1,1,12),lam({}),tanks,true)
 const tile=new T.Texture(images.tree);tile.colorSpace=T.SRGBColorSpace;tile.needsUpdate=true
 for(const [x,z,s] of trees){
  const hue=pick([0x99a498,0x849383,0xb9ac86,0xb0bf96,0x849080]),angle=rand()*PI
  for(let k=0;k<3;k++)leaves.push([x,s*.48,z,s,s,1,angle+PI*k/3,hue,-.24])
  leaves.push([x,s*.7,z,s*.88,s*.92,1,angle,hue,-PI/2])
 }
 const treeMat=new T.MeshBasicMaterial({map:tile,side:T.DoubleSide,alphaTest:.48})
 instances(scene,new T.PlaneGeometry(),treeMat,leaves,true)
 const reflect=lake(scene,low)
 const models=[]
 for(let i=0;i<1800;i++){
  const a=rand()*2*PI,k=770/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)))+rand()*580
  const tall=6+rand()**3*57
  models.push([Math.sin(a)*k,tall/2,Math.cos(a)*k,14+rand()*28,tall,14+rand()*29,rand()*.5,pick([0x746d64,0x5e6567,0x9a978e])])
 }
 instances(scene,new T.BoxGeometry(),lam({}),models)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 let frame=0
 return {
  roof(x,z){
   let top=5
   for(const [p,y,a,b,c,d] of grid.get(key(x,z))||[]){
    if(x<a-1||x>b+1||z<c-1||z>d+1)continue
    if(y>top&&(inside(x,z,p)||inside(x-1,z,p)||inside(x+1,z,p)||inside(x,z-1,p)||inside(x,z+1,p)))top=y
   }
   return top
  },
  paint(cam,t){
   reflect(renderer,cam,ground,sky,t,frame++%(low?4:2)===0)
   sky.position.copy(cam.position)
   renderer.render(scene,cam)
  }
 }
}
