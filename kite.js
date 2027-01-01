import * as T from './three.js'
import {storage} from './ui.js'
const data=Uint8Array.from(atob('@kite.glb'),c=>c.charCodeAt(0)).buffer
const size=new DataView(data).getUint32(12,true)
const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,size)))
function array(id){
 const a=gltf.accessors[id],b=gltf.bufferViews[a.bufferView]
 const Type=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[a.componentType]
 return new Type(data,28+size+(b.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1))
}
const parts=gltf.meshes.map(m=>{
 const p=m.primitives[0],g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(array(p.attributes.POSITION),3))
 g.setAttribute('normal',new T.BufferAttribute(array(p.attributes.NORMAL),3))
 g.setIndex(new T.BufferAttribute(array(p.indices),1))
 return [m.name,g]
})
export function drone(enemy=false){
 const obj=new T.Group()
 const led=new T.MeshBasicMaterial({color:enemy?0xff3a17:0xff781b})
 const dark=new T.MeshPhongMaterial({color:0x202329,shininess:40,specular:0x888888})
 const shell=new T.MeshPhongMaterial({color:enemy?0x922412:0x444a4d,shininess:30,specular:0x999999})
 for(const [name,g] of parts){
  const mat=/rims|band|lens|tail/.test(name)?led:/cowl/.test(name)?shell:dark
  obj.add(new T.Mesh(g,mat))
 }
 const rotors=[]
 const prop=new T.BoxGeometry(.69,.01,.047)
 const disk=new T.CylinderGeometry(.347,.347,.009,32)
 const blur=new T.MeshBasicMaterial({transparent:true,opacity:.18,color:0x26292c,depthWrite:false})
 for(let x of [-.66,.66])for(let z of [-.447,.447]){
  const r=new T.Mesh(prop,dark)
  r.add(new T.Mesh(disk,blur));r.position.set(x,.139,z);obj.add(r);rotors.push(r)
 }
 const c=document.createElement('canvas');c.width=c.height=64
 const pen=c.getContext('2d'),grad=pen.createRadialGradient(32,32,0,32,32,32)
 grad.addColorStop(0,'white');grad.addColorStop(.2,'#ffffffad');grad.addColorStop(1,'#ffffff00')
 pen.fillStyle=grad;pen.fillRect(0,0,64,64)
 const light=new T.SpriteMaterial({map:new T.CanvasTexture(c),color:led.color,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
 for(const z of [-.54,.54]){
  const flare=new T.Sprite(light);flare.position.set(0,.02,z);flare.scale.setScalar(enemy?1.3:.43);obj.add(flare)
 }
 obj.userData.spin=t=>{rotors.forEach((r,i)=>r.rotation.y=t*121*(i%2?1:-1));light.opacity=.72+.28*Math.sin(t*9)}
 obj.userData.clear=()=>{led.color.setHex(0x3cffe1);light.color.copy(led.color)}
 obj.userData.reset=()=>{led.color.setHex(0xff3a17);light.color.copy(led.color)}
 obj.scale.setScalar(enemy?2.15:1)
 return obj
}
let ac,master,motor,rotor,wind
export let sound=storage('sound')!=='off'
export function startSound(){
 if(!sound||!window.AudioContext)return
 if(ac){ac.resume().catch(()=>{});return}
 ac=new AudioContext()
 master=ac.createGain();master.connect(ac.destination);master.gain.value=.55
 motor=ac.createGain();motor.gain.value=0;motor.connect(master)
 const filter=ac.createBiquadFilter();filter.frequency.value=440;filter.connect(motor)
 rotor=[0,1,2,3].map(i=>{
  const osc=ac.createOscillator();osc.type=i<2?'sawtooth':'triangle';osc.frequency.value=137+i*1.8
  osc.connect(filter);osc.start();return osc
 })
 const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
 const a=buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 const noise=ac.createBufferSource();noise.buffer=buf;noise.loop=true
 wind=ac.createBiquadFilter();wind.type='lowpass';wind.frequency.value=1000
 const gain=ac.createGain();gain.gain.value=1.9;noise.connect(wind);wind.connect(gain);gain.connect(motor);noise.start()
}
export function toggleAudio(){
 sound=!sound;storage('sound',sound?'on':'off')
 startSound();if(ac)master.gain.setTargetAtTime(sound?.55:0,ac.currentTime,.03)
}
export function engine(speed,climb,scan,active=true){
 if(!ac)return
 const t=ac.currentTime
 motor.gain.setTargetAtTime(active?.026+speed*.00033:0,t,.09)
 rotor.forEach((osc,i)=>osc.frequency.setTargetAtTime(122+i*2.7+speed*1.15+climb*1.3+Math.sin(t*2+i)*3+(i===3?scan*290:0),t,.085))
 wind.frequency.setTargetAtTime(520+speed*54,t,.11)
}
export function beep(f=520,len=.09,end=f){
 if(!ac||!sound)return
 const osc=ac.createOscillator(),vol=ac.createGain(),t=ac.currentTime
 osc.frequency.value=f;osc.frequency.exponentialRampToValueAtTime(end,t+len)
 vol.gain.value=.0001;vol.gain.exponentialRampToValueAtTime(.135,t+.012);vol.gain.exponentialRampToValueAtTime(.0001,t+len)
 osc.connect(vol);vol.connect(master);osc.start();osc.stop(t+len)
}
