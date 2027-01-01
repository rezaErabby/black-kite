import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
const b=process.env.KITE_BUILD_TOOL||path.resolve('node_modules/.bin/esbuild'+(process.platform==='win32'?'.cmd':''))
const read=f=>fs.readFileSync(f,'utf8')
const files=fs.readdirSync('assets')
let js=execFileSync(b,['game.js','--bundle','--minify','--target=es2020','--format=iife','--legal-comments=none'],{maxBuffer:12000000,encoding:'utf8'})
let css=read('ui.css')
for(const f of files){
 const mime={'.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.glb':'raw'}[path.extname(f)]
 if(!mime)continue
 const src=(mime==='raw'?'':'data:'+mime+';base64,')+fs.readFileSync('assets/'+f).toString('base64')
 css=css.replaceAll('@'+f,src); js=js.replaceAll('@'+f,src)
}
const texture='<svg xmlns="http://www.w3.org/2000/svg" width="180" height="160"><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".46" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".28"/></feComponentTransfer></filter><path d="M0 0H180V160H0Z" filter="url(#grain)"/></svg>'
css=css.replace('@grain','data:image/svg+xml;base64,'+Buffer.from(texture).toString('base64'))
const licenses=files.filter(f=>f.endsWith('LICENSE.txt')).map(f=>f+'\n'+read('assets/'+f)).join('\n\n')
const out=process.argv[2]||'dist'
fs.mkdirSync(out,{recursive:true})
const page=read('shell.html').replace('__CSS__',()=>css).replace('__JS__',()=>js.replaceAll('</script','<\\/script')).replace('</body>',()=>'<script type="text/plain" id="credits">Map data © OpenStreetMap contributors, licensed under the Open Database License (ODbL) 1.0. https://www.openstreetmap.org/copyright\n\n'+licenses+'</script></body>')
fs.writeFileSync(path.join(out,'index.html'),page)
console.log('Built '+path.join(out,'index.html')+' ('+(Buffer.byteLength(page)/1e6).toFixed(2)+' MB)')
