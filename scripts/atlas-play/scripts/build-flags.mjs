// Writes public/data/flags.json: the flags the game uses, as drawings, or as small WebP pictures where a detailed crest makes
// the drawing much heavier. Run after updating flag-icons: node scripts/build-flags.mjs   (needs Edge or Chrome, see browser.mjs)
// Pictures are 640 × 480, twice the largest size a flag is shown at, so they stay sharp on phone screens.
import {spawn} from 'node:child_process';
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {brotliCompressSync,constants} from 'node:zlib';
import countryCodes from 'i18n-iso-countries';
import {browser} from './browser.mjs';
const dir=path.dirname(path.dirname(fileURLToPath(import.meta.url))),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const cities=JSON.parse(readFileSync(path.join(dir,'public/data/countries.json'),'utf8')).globalCities,source={};
for(const code of [...new Set(cities.map(c=>c.country))].sort()){const two=code==='XKX'?'XK':countryCodes.alpha3ToAlpha2(code);if(!two)throw new Error(`Missing ISO mapping for ${code}`);source[code]=readFileSync(path.join(dir,'node_modules/flag-icons/flags/4x3',two.toLowerCase()+'.svg'),'utf8')}

const tidy=s=>s.replace(/<!--[\s\S]*?-->/g,'').replace(/\s*\n\s*/g,' ').replace(/> </g,'><').replace(/ id="flag-icons-[^"]*"/,'').trim();

const profile=mkdtempSync(path.join(tmpdir(),'atlas-flags-')),child=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore'});
try{
 const portFile=path.join(profile,'DevToolsActivePort');for(let i=0;i<100&&!existsSync(portFile);i++)await sleep(100);
 const port=readFileSync(portFile,'utf8').split('\n')[0].trim();let tab;for(let i=0;i<30&&!tab;i++){tab=(await fetch(`http://127.0.0.1:${port}/json`).then(r=>r.json())).find(t=>t.type==='page');if(!tab)await sleep(100)}
 const socket=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>{socket.onopen=r});let id=0;const waiting=new Map();socket.onmessage=e=>{const m=JSON.parse(e.data);waiting.get(m.id)?.(m)};
 const run=expression=>new Promise(r=>{waiting.set(++id,m=>r(m.result.exceptionDetails?Promise.reject(new Error(m.result.exceptionDetails.exception?.description)):m.result.result.value));socket.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression,awaitPromise:true,returnByValue:true}}))});
 await run(`window.picture=async svg=>{const i=new Image();i.src='data:image/svg+xml,'+encodeURIComponent(svg);await i.decode();const c=new OffscreenCanvas(640,480);c.getContext('2d').drawImage(i,0,0,640,480);const b=await c.convertToBlob({type:'image/webp',quality:.8});if(b.type!=='image/webp')throw new Error('No WebP support');return new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})};1`);
 const packed=text=>brotliCompressSync(text,{params:{[constants.BROTLI_PARAM_QUALITY]:5}}).length,flags={},pictures=[];
 for(const[code,svg]of Object.entries(source)){flags[code]=tidy(svg);if(flags[code].length<6000)continue;
  const picture=await run(`picture(${JSON.stringify(flags[code])})`);if(packed(picture)<packed(flags[code])*.75){flags[code]=picture;pictures.push(code)}}
 socket.close();writeFileSync(path.join(dir,'public/data/flags.json'),JSON.stringify(flags).replace(/","/g,'",\n"')+'\n');
 const size=o=>Math.round(packed(Object.values(o).join(''))/1024);
 console.log(`Wrote ${Object.keys(flags).length} flags, ${size(source)} KB → ${size(flags)} KB compressed. ${pictures.length} as pictures: ${pictures.join(' ')}.`);
}finally{child.kill();await Promise.race([new Promise(r=>child.once('exit',r)),sleep(3000)]);try{rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}}
