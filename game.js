import * as T from './three.js'
import {city,chart} from './land.js'
import {drone,engine,startSound,toggleAudio,beep,sound} from './kite.js'
import {$,ic,btn,dialog,storage,displayRecord,time,clamp,touch,help,compass,radar} from './ui.js'
const PI=Math.PI, V=T.Vector3, ease=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt))
let renderer,world,map,scene,player,rivals,fx,mode='menu',free=false,prior='menu',last=0
const cam=new T.PerspectiveCamera(64,1,.12,2350)
const pos=new V(),vel=new V(),forward=new V(),right=new V(),tmp=new V(),projected=new V()
let yaw,pitch,bank,tilt,view,elapsed,found,scan,nearest,charge,alert,alertEnd,finish,clickScan,assist
let frameId=0,fpsTime=0,frames=0,res=1
const keys={},joy={x:0,y:0},low=touch||navigator.hardwareConcurrency<=4
const active=()=>mode==='flight'
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const loadImage=src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src})
const draw=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
function resize(){
 cam.aspect=innerWidth/Math.max(1,innerHeight);cam.updateProjectionMatrix()
 if(renderer){
  renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt((low?1250000:2650000)/(innerWidth*innerHeight)))*res)
  renderer.setSize(innerWidth,innerHeight)
 }
}
addEventListener('resize',resize)
async function init(){
 const [facades,sky,tree]=await Promise.all([loadImage('@facades.jpg'),loadImage('@sky.jpg'),loadImage('@tree.png')])
 renderer=new T.WebGLRenderer({antialias:!low,powerPreference:'high-performance'})
 $('game').replaceChildren(renderer.domElement)
 resize()
 scene=new T.Scene()
 world=city(renderer,scene,{facades,sky,tree},low)
 map=chart()
 player=drone();scene.add(player)
 rivals=[[288,43,201],[207,56,-106],[-140,61,-213]].map(([x,y,z],i)=>{
  const model=drone(true);scene.add(model)
  return {model,x,y,z,i}
 })
 fx=new T.Mesh(new T.SphereGeometry(1,24,18),new T.MeshBasicMaterial({color:0x78ffe1,transparent:true,wireframe:true,opacity:.25,depthWrite:false,blending:T.AdditiveBlending}))
 fx.visible=false;scene.add(fx)
}
function resetInputs(){
 for(const k in keys)keys[k]=false
 joy.x=joy.y=0;drag=stick=null;clickScan=false
 $('stick').firstElementChild.style.transform=''
 document.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'))
}
function notice(msg,duration=2){alert=msg;alertEnd=elapsed+duration}
function showSounds(){
 for(let el of document.querySelectorAll('.sound')){
  el.innerHTML='<i>'+ic(sound?'volume':'mute')+'</i>'
  el.title=el.ariaLabel=sound?'Mute sound':'Enable sound'
 }
}
function setCamera(v){
 view=v
 $('camname').textContent=['FPV','Chase','Survey'][view]
 player.visible=view===1
 cam.fov=view===2?76:innerWidth<innerHeight?78:65;cam.updateProjectionMatrix()
}
async function launch(sandbox){
 if(mode==='loading')return
 mode='loading';free=sandbox
 resetInputs();$('veil').hidden=$('hud').hidden=true
 $('loading').hidden=false
 try{
  startSound();beep(340,.3,710)
  await draw()
  if(!world)await init()
  else resize()
  elapsed=found=scan=charge=alertEnd=finish=assist=0
  pos.set(248,70,305);vel.set(0,0,0);yaw=.345;pitch=-.207;bank=tilt=0;nearest=null
  setCamera(0)
  rivals.forEach(d=>{d.model.visible=!free;d.done=false;d.model.userData.reset()})
  fx.visible=false
  $('mission').textContent=free?'Free flight':'Ghost signal'
  $('counts').hidden=$('focus').hidden=document.querySelector('[data-hold=Space]').hidden=free
  $('cue').hidden=free
  $('n').textContent='0 / 3'
  $('tips').lastElementChild.hidden=free
  $('home').hidden=true
  if(free)notice(touch?'Drag to look · Camera changes view':'Drag to look around   /   C changes view',5)
  $('hud').hidden=false
  simulate(0);world.paint(cam,0)
  $('loading').hidden=true;mode='flight'
  last=performance.now();frames=fpsTime=0;frameId=requestAnimationFrame(loop)
 }catch(e){
  console.error(e);mode='error';$('loading').hidden=true;$('home').hidden=false
  dialog('Kite-01','Launch failed','<p>The 3D scene could not start. Open this file in a WebGL 2 browser with hardware acceleration enabled.</p>'+btn('home','Main menu',null,'go'),false)
 }
}
function freeze(){
 cancelAnimationFrame(frameId)
 resetInputs();engine(0,0,0,false)
}
function pause(){
 freeze();mode='paused'
 dialog(free?'Free flight':'Ghost signal','Paused',btn('resume','Resume flight','play','go')+'<div class="actions">'+btn('keys','Controls','keys')+'<button class="square ghost sound" data-click="sound"></button></div>'+btn('retry','Restart','restart')+btn('home','Main menu','home'))
 showSounds()
}
function resume(){
 if(mode==='flight')return
 mode='flight';$('veil').hidden=true;startSound();last=performance.now();frameId=requestAnimationFrame(loop)
}
function back(){
 if(mode==='help'){
  if(prior==='flight')resume()
  else if(prior==='paused')pause()
  else home()
 }else if(mode==='paused')resume()
 else if(mode==='won'||mode==='error')home()
}
function home(){
 freeze();mode='menu';$('home').hidden=false;$('hud').hidden=$('veil').hidden=true;displayRecord()
}
function won(){
 mode='won';freeze()
 const best=Number(storage('time')),record=!best||finish<best
 if(record)storage('time',finish)
 dialog('Ghost Signal  /  01','Link restored','<p>All three rogue signals are silent. Gulshan is back online.</p><div class="row">Signals cut<b>3 / 3</b></div><div class="row">Flight time<b>'+time(finish)+'</b></div><div class="row">'+(record?'New personal best':'Personal best')+'<b>'+time(record?finish:best)+'</b></div>'+btn('retry','Fly again','restart','go')+btn('free','Free flight','drone')+btn('home','Main menu','home'),false)
 beep(530,.4,1050)
}
const fullscreen=()=>document.fullscreenElement||document.webkitFullscreenElement
function updateFull(){
 const b=document.querySelector('.full')
 b.hidden=!(document.fullscreenEnabled||document.webkitFullscreenEnabled)
 b.title=b.ariaLabel=fullscreen()?'Exit fullscreen':'Enter fullscreen'
 b.innerHTML='<i>'+ic(fullscreen()?'exit':'full')+'</i>'
}
addEventListener('fullscreenchange',updateFull)
addEventListener('webkitfullscreenchange',updateFull)
function focusDrone(){
 if(!nearest||free)return
 if(view===2)setCamera(0)
 assist=1.5
}
async function action(id){
 switch(id){
 case 'launch':return launch(false)
 case 'free':return launch(true)
 case 'retry':return launch(free)
 case 'sound':toggleAudio();showSounds();beep();return
 case 'full':
  try{
   if(fullscreen())await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
   else await (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement)
  }catch{document.querySelector('.full').hidden=true}
  return
 case 'keys':
  prior=mode;freeze();mode='help';dialog('Kite-01','Flight controls',help());return
 case 'pause':if(active())pause();return
 case 'resume':resume();return
 case 'back':back();return
 case 'camera':setCamera((view+1)%3);assist=0;beep(360,.08,520);return
 case 'home':home();return
 }
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-click]')
 if(button){button.blur();action(button.dataset.click)}
 else if(e.target===$('veil'))back()
})
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(e.code==='Escape'){if(!e.repeat)active()?pause():back();return}
 if(!active()){
  if(mode==='menu'&&e.code==='Enter'&&!e.repeat&&!e.target.closest('button,a'))launch(false)
  if(!$('veil').hidden&&e.code==='Tab'){
   const tabs=[...$('panel').querySelectorAll('button,a')],i=tabs.indexOf(document.activeElement)
   e.preventDefault();tabs[(i+(e.shiftKey?-1:1)+tabs.length)%tabs.length].focus()
  }
  return
 }
 if(['Space','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 keys[e.code]=true
 if(e.repeat)return
 if(e.code==='KeyC')action('camera')
 if(e.code==='KeyF')focusDrone()
 if(e.code==='KeyM')action('sound')
 if(e.code==='KeyP')pause()
})
window.addEventListener('keyup',e=>keys[e.code]=false)
window.addEventListener('blur',()=>{if(active())pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active())pause()})
let drag=null,stick=null
const surface=$('game')
surface.onpointerdown=e=>{
 if(!active()||drag||e.button!==0)return
 surface.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0}
 if(e.pointerType==='mouse')clickScan=true
}
surface.onpointermove=e=>{
 if(e.pointerId!==drag?.id)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 drag.x=e.clientX;drag.y=e.clientY;drag.moved+=Math.abs(dx)+Math.abs(dy)
 if(drag.moved>4){clickScan=false;assist=0}
 yaw+=dx*.0044
 if(view!==2)pitch=clamp(pitch-dy*.0044,-1.53,1.25)
}
surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=e=>{if(e.pointerId===drag?.id){drag=null;clickScan=false}}
const pad=$('stick')
function movePad(e){
 if(e.pointerId!==stick)return
 const rect=pad.getBoundingClientRect(),x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
 const r=rect.width*.35,l=Math.max(r,Math.hypot(x,y))
 joy.x=x/l;joy.y=y/l
 pad.firstElementChild.style.transform='translate('+joy.x*r+'px,'+joy.y*r+'px)'
}
pad.onpointerdown=e=>{stick=e.pointerId;pad.setPointerCapture(stick);movePad(e)}
pad.onpointermove=movePad
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(stick===e.pointerId){stick=null;joy.x=joy.y=0;pad.firstElementChild.style.transform=''}}
$('focus').onclick=focusDrone
for(const b of document.querySelectorAll('[data-hold]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.hold]=true;b.classList.add('pressed')}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{keys[b.dataset.hold]=false;b.classList.remove('pressed')}
}
showSounds();updateFull();displayRecord()
function moveRivals(){
 nearest=null
 let best=Infinity
 for(const d of rivals){
  const m=d.model
  if(d.done){
   const age=elapsed-d.at
   m.visible=age<1.35
   if(m.visible){m.position.y-=age*.045;m.userData.spin(elapsed*.4)}
   continue
  }
  const phase=elapsed*(.29+.08*d.i)+d.i*4
  const x=d.x+Math.sin(phase)*(12+d.i*7),z=d.z+Math.sin(phase*1.75)*10
  m.position.set(x,Math.max(world.roof(x,z)+4,d.y+Math.sin(phase*1.43)*4),z)
  m.rotation.set(.1*Math.sin(phase),-phase*1.4,.18*Math.cos(phase),'YXZ')
  m.userData.spin(elapsed)
  const distance=m.position.distanceTo(pos)
  if(distance<best){nearest=d;best=distance}
 }
}
const axis=(a,b)=>Number(!!keys[a])-Number(!!keys[b])
function fly(dt){
 const turn=axis('ArrowRight','ArrowLeft'),aim=axis('ArrowUp','ArrowDown')
 if(turn||aim)assist=0
 if(assist>0&&nearest&&view!==2){
  tmp.copy(nearest.model.position).sub(pos)
  yaw+=wrap(Math.atan2(tmp.x,-tmp.z)-yaw)*(1-Math.exp(-dt*9))
  pitch=ease(pitch,Math.atan2(tmp.y,Math.hypot(tmp.x,tmp.z)),9,dt)
  assist-=dt
 }
 yaw=wrap(yaw+turn*dt*1.44)
 if(view!==2)pitch=clamp(pitch+aim*dt*1.05,-1.53,1.25)
 forward.set(Math.sin(yaw),0,-Math.cos(yaw));right.set(-forward.z,0,forward.x)
 const drive=axis('KeyW','KeyS')-joy.y,side=axis('KeyD','KeyA')+joy.x,lift=axis('KeyE','KeyQ')
 const maxSpeed=(keys.ShiftLeft||keys.ShiftRight?40:21)/Math.max(1,Math.hypot(drive,side))
 tmp.copy(forward).multiplyScalar(drive*maxSpeed).addScaledVector(right,side*maxSpeed)
 tmp.y=lift*13
 vel.lerp(tmp,1-Math.exp(-dt*(drive||side||lift?3.6:5.7)))
 const x=clamp(pos.x+dt*vel.x,-495,420),z=clamp(pos.z+dt*vel.z,-463,444)
 if((x===-495||x===420||z===-463||z===444)&&(drive||side))notice('Edge of flight area   /   Turn back',.65)
 pos.y=clamp(pos.y+dt*vel.y,Math.max(9,world.roof(pos.x,pos.z)+1),162)
 if(world.roof(x,pos.z)+.75<pos.y)pos.x=x
 else{vel.x=0;notice(touch?'Roof ahead   /   Climb ↑':'Roof ahead   /   E to climb',.45)}
 if(world.roof(pos.x,z)+.75<pos.y)pos.z=z
 else{vel.z=0;notice(touch?'Roof ahead   /   Climb ↑':'Roof ahead   /   E to climb',.45)}
 bank=ease(bank,(-vel.dot(right)*.004-turn*.048),6,dt)
 tilt=ease(tilt,-vel.dot(forward)*.0017,6,dt)
 const bob=Math.sin(elapsed*2.7)*.055
 cam.position.copy(pos);cam.position.y+=bob
 if(view===1){
  player.position.copy(cam.position);player.rotation.set(tilt*3,PI-yaw,bank*2,'YXZ');player.userData.spin(elapsed)
  tmp.set(0,0,1).applyEuler(new T.Euler(pitch,-yaw,0,'YXZ'))
  cam.position.addScaledVector(tmp,4.35);cam.position.y+=.99
  cam.position.y=Math.max(cam.position.y,world.roof(cam.position.x,cam.position.z)+.5)
 }
 cam.rotation.set(view===2?-PI/2:pitch+tilt,-yaw,view===2?0:bank,'YXZ')
 cam.updateMatrixWorld()
}
let scanning=null,readyPrev=false
function objective(dt){
 const cue=$('cue'),ring=$('loadingRing')
 let tip=''
 if(fx.visible){
  const age=elapsed-charge
  fx.scale.setScalar(.8+age*18)
  fx.material.opacity=.31*(1-age/1.2)
  if(age>1.2)fx.visible=false
 }
 if(nearest){
  const target=nearest.model.position
  const distance=pos.distanceTo(target)
  projected.copy(target).project(cam)
  const xs=innerWidth*.5,ys=innerHeight*.5
  let dx=projected.x*xs,dy=-projected.y*ys
  let outside=projected.z>1||projected.z<0||Math.abs(dx)>xs*.84||Math.abs(dy)>ys*.72
  if(outside){
   tmp.copy(target).sub(pos).applyQuaternion(cam.quaternion.clone().invert())
   dx=tmp.x;dy=-tmp.y
   if(tmp.z>0&&view!==2){dx=(Math.sign(dx)||1)*Math.max(Math.abs(dx),tmp.z);dy*=.52}
   const k=Math.max(Math.abs(dx)/(xs*.83),Math.abs(dy)/(ys*.69),.001)
   dx/=k;dy/=k
  }
  const centered=!outside&&Math.hypot(dx,dy)<Math.max(44,Math.min(xs,ys)*.34)
  let clear=true
  if(distance<=80){
   for(let i=1;i<16;i++){
    tmp.lerpVectors(pos,target,i/16)
    if(world.roof(tmp.x,tmp.z)>tmp.y){clear=false;break}
   }
  }
  const ready=distance<=80&&centered&&clear
  cue.hidden=false;cue.className=outside?'out':ready?'lock':''
  cue.style.left=xs+dx+'px';cue.style.top=ys+dy+'px'
  if(!cue.firstElementChild)cue.innerHTML='<b></b><span></span>'
  cue.firstElementChild.style.transform=outside?'rotate('+(Math.atan2(dy,dx)+PI/2)+'rad)':''
  cue.lastElementChild.textContent=Math.ceil(distance)+' m'
  if(ready&&!readyPrev)beep(740,.11,805)
  readyPrev=ready
  if(scanning!==nearest){scan=0;scanning=nearest}
  if((keys.Space||clickScan)&&ready)scan+=dt/1.28
  else scan=Math.max(0,scan-dt*1.3)
  if(ready)tip=scan>0?'Scanning   /   '+Math.min(100,Math.round(scan*100))+'%':touch?'Hold Scan to cut signal':'Hold SPACE to cut signal'
  else if(!clear)tip=touch?'Signal blocked · Climb ↑':'Signal blocked   /   E to climb'
  else if(!centered)tip=view===2?'Fly over the orange diamond':touch?'Swipe to aim or tap the crosshair':'Center the diamond   /   F to focus'
  else if(distance>80)tip=pos.y-target.y>75&&Math.hypot(target.x-pos.x,target.z-pos.z)<65?(touch?'Descend to scan ↓':'Q to descend into range'):(touch?'Fly within 80 m':'Fly within 80 m   /   W forward')
  if(scan>=1){
   scan=0;nearest.done=true;nearest.at=charge=elapsed;nearest.model.userData.clear()
   found++;$('n').textContent=found+' / 3'
   fx.position.copy(target);fx.visible=true;fx.scale.setScalar(.9);fx.material.opacity=.27
   cue.hidden=true;beep(950,.45,116);notice('Signal cut   /   '+found+' of 3',1.6)
   if(found===3)finish=elapsed
   nearest=null
  }
 }else cue.hidden=true
 ring.style.strokeDasharray=Math.min(scan,1)+' 1'
 $('hint').textContent=elapsed<alertEnd?alert:tip
}
function simulate(dt){
 elapsed+=dt
 if(!free)moveRivals()
 fly(dt)
 objective(dt)
 const speed=vel.length()
 engine(speed,vel.y,scan)
 $('alt').textContent=Math.round(pos.y)
 $('spd').textContent=Math.round(speed*3.6)
 $('timer').textContent=time(finish||elapsed)
 compass(yaw)
 radar(map,pos,yaw,free?[]:rivals,elapsed)
}
function loop(now){
 if(!active())return
 const interval=Math.max(0,(now-last)/1000);last=now
 fpsTime+=interval;frames++
 if(fpsTime>3){
  if(frames/fpsTime<29&&res>.57){res*=.84;resize()}
  frames=fpsTime=0
 }
 const dt=Math.min(interval,.115)
 simulate(dt);world.paint(cam,elapsed)
 if(finish&&elapsed-finish>1.28){won();return}
 frameId=requestAnimationFrame(loop)
}
