export const $=id=>document.getElementById(id)
const icons={
 keys:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h1m2 0h1m2 0h1m2 0h1m2 0h1M5 12h1m2 0h1m2 0h1m2 0h1m2 0h1M8 15h8"/>',
 volume:'<path d="M3 9v6h4l5 4V5L7 9zM16 8a6 6 0 010 8M19 5a10 10 0 010 14"/>',
 mute:'<path d="M3 9v6h4l5 4V5L7 9zM16 9l6 6m0-6-6 6"/>',
 full:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
 exit:'<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>',
 play:'<path d="M4 2l17 10L4 22z" fill="currentColor" stroke="none"/>',
 pause:'<path d="M7 5h3v14H7zm7 0h3v14h-3z" fill="currentColor"/>',
 drone:'<circle cx="5" cy="5" r="3.6"/><circle cx="19" cy="5" r="3.6"/><circle cx="5" cy="19" r="3.6"/><circle cx="19" cy="19" r="3.6"/><path d="M5 5l14 14M5 19 19 5"/><rect x="9.5" y="9.5" width="5" height="5" rx="1.4" fill="currentColor"/>',
 pin:'<path d="M19.5 10c0 5-7.5 12-7.5 12S4.5 15 4.5 10a7.5 7.5 0 1115 0z"/><circle cx="12" cy="10" r="2.6"/>',
 sun:'<path d="M2 16h20M5 20h14M4 7l1.8 1.8M12 2v3m8 2-1.8 1.8M6 16a6 6 0 0112 0"/>',
 camera:'<path d="M3 7h4l1.5-3h7L17 7h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
 up:'<path d="M12 21V3m-8 8 8-8 8 8"/>',down:'<path d="M12 3v18m-8-8 8 8 8-8"/>',
 target:'<circle cx="12" cy="12" r="7"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/>',
 scan:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6M3 12h18"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',restart:'<path d="M4 4v6h6M4 10a8.5 8.5 0 118 11"/>',
 home:'<path d="M3 10l9-8 9 8v11h-6v-7H9v7H3z"/>'
}
export const ic=name=>'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>'
document.querySelectorAll('[data-ic]').forEach(n=>n.innerHTML=ic(n.dataset.ic))
export const btn=(id,txt,icon,cls='ghost')=>'<button class="'+cls+'" data-click="'+id+'">'+(icon?'<i>'+ic(icon)+'</i>':'')+txt+'</button>'
export const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1
export function help(){
 const rows=touch?[
 ['Fly','Left stick'],['Look around','Swipe scene'],['Climb / descend','↑ / ↓'],['Face a drone','Crosshair'],['Cut the signal','Hold Scan'],['Switch view','Camera']
 ]:[['Move / strafe','W A S D'],['Look around','Drag or arrows'],['Descend / climb','Q / E'],['Boost','Shift'],['Face nearest drone','F'],['Cut the signal','Hold Space or click'],['Change camera','C'],['Pause / resume','Esc']]
 return '<p>Fly within 80 m of a rogue drone. Center the orange diamond, then hold the scan until the signal breaks.</p>'+rows.map(([a,b])=>'<div class="row">'+a+'<kbd>'+b+'</kbd></div>').join('')+btn('back','Got it',null,'go')+'<div class="small">Gulshan, Dhaka · Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> (ODbL). Building heights and details are approximate.</div>'
}
export function dialog(kicker,title,html,closable=true){
 $('veil').hidden=false
 $('panel').innerHTML=(closable?'<button class="ghost square close" data-click="back" aria-label="Close"><i>'+ic('close')+'</i></button>':'')+'<div class="eyebrow"><b class="bars"></b>'+kicker+'</div><h2 id="modalTitle">'+title+'</h2>'+html
 $('panel').scrollTop=0
 $('panel').querySelector('.go, button')?.focus({preventScroll:true})
}
export function time(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')}
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export function storage(key,value){
 try{if(value!==undefined)localStorage.setItem('bk-'+key,value);return localStorage.getItem('bk-'+key)}catch{}
}
export function displayRecord(){
 const best=Number(storage('time'))
 $('record').hidden=!best
 $('record').textContent='Personal best   /   '+time(best)
}
export function compass(yaw){
 const el=$('compass'),w=el.clientWidth
 if(w<5)return
 if(el.width!==w*2){el.width=w*2;el.height=104}
 const c=el.getContext('2d')
 c.setTransform(2,0,0,2,w,0);c.clearRect(-w/2,0,w,52)
 c.textAlign='center';c.font='12px Mono';c.shadowColor='#0009';c.shadowBlur=4
 const hd=((yaw*180/Math.PI)%360+360)%360
 const labels=['N','NE','E','SE','S','SW','W','NW']
 for(let i=Math.round(hd/5)-14;i<=Math.round(hd/5)+14;i++){
  let d=i*5,x=(d-hd)*w/128
  c.globalAlpha=clamp(2-4*Math.abs(x)/w,0,1)
  c.fillStyle='#fff'
  if(d%45===0)c.fillText(labels[((d/45)%8+8)%8],x,12)
  c.fillRect(x,19,1,d%15===0?10:5)
 }
 c.globalAlpha=1;c.fillStyle='#ff772e'
 c.beginPath();c.moveTo(-5,37);c.lineTo(0,28);c.lineTo(5,37);c.fill()
 $('heading').textContent=String(Math.round(hd)%360).padStart(3,'0')+'°'
}
export function radar(map,pos,yaw,targets,t){
 const ctx=$('radar').getContext('2d')
 ctx.setTransform(1,0,0,1,160,160);ctx.clearRect(-160,-160,320,320)
 function circle(x,y,r,col,fill=false){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.lineWidth=2;ctx.fillStyle=ctx.strokeStyle=col
  fill?ctx.fill():ctx.stroke()
 }
 ctx.save();circle(0,0,154,'#0b1c22',true);ctx.clip()
 ctx.save();ctx.rotate(-yaw);ctx.scale(.67,.67);ctx.globalAlpha=.88
 ctx.drawImage(map,-650-pos.x,-650-pos.z);ctx.restore()
 circle(0,0,54,'#d4fff540');circle(0,0,109,'#d4fff533');circle(0,0,153,'#fff9')
 ctx.fillStyle='#b1e6f122';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-125,-164);ctx.lineTo(125,-164);ctx.fill()
 ctx.rotate(-yaw)
 ctx.textAlign='center';ctx.font='bold 21px Mono';ctx.fillStyle='#eaf5f0';ctx.fillText('N',0,-126)
 for(const {model,done} of targets){
  const x=model.position.x-pos.x,z=model.position.z-pos.z,k=Math.min(1,139/Math.hypot(x,z))
  circle(x*k,z*k,done?5:8,done?'#8cfbdb':'#ff7930',true)
  if(!done)circle(x*k,z*k,12+4*Math.sin(5*t),'#ff9c5e')
 }
 ctx.restore()
 ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(-12,13);ctx.lineTo(0,8);ctx.lineTo(12,13);ctx.fill()
}
