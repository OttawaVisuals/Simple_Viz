// Draws assets/brand/atlas-play-social-1200x630.png, the picture chat apps show for Atlas Play links: a question from the game, unanswered.
// Run: node scripts/build-social-card.mjs   (needs Edge or Chrome installed; BROWSER=path overrides)
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {browser} from './browser.mjs';
const dir=path.dirname(path.dirname(fileURLToPath(import.meta.url))),out=path.resolve(dir,'../../assets/brand/atlas-play-social-1200x630.png');
const countries=JSON.parse(readFileSync(path.join(dir,'public/data/countries.json'),'utf8')).countries,pair=['BRA','AUS'].map(id=>countries.find(c=>c.id===id));
const font=readFileSync(path.resolve(dir,'../../assets/atlas/cinzel-bold.woff')).toString('base64');
const tmp=mkdtempSync(path.join(tmpdir(),'atlas-card-'));
try{
 // The same drawing as in the game, so the two cannot drift apart.
 const drawing=path.join(tmp,'drawing.cjs');
 await build({absWorkingDir:dir,stdin:{contents:`import {renderToStaticMarkup} from 'react-dom/server';import {createElement} from 'react';import {Picture} from './components/postcard';export const picture=country=>renderToStaticMarkup(createElement(Picture,{country}))`,resolveDir:dir,loader:'tsx'},bundle:true,platform:'node',format:'cjs',jsx:'automatic',outfile:drawing,logLevel:'error'});
 const {picture}=(await import(pathToFileURL(drawing).href)).default;
 const html=`<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Cinzel;src:url(data:font/woff;base64,${font}) format("woff");font-display:block}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;background:#9cc9dc;color:#0d2840;font-family:Cinzel,Georgia,serif;display:flex;flex-direction:column}
h1{font-size:62px;line-height:1;text-align:center;padding:36px 0 28px}
main{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:28px;padding:0 48px;flex:1;min-height:0}
article{display:flex;flex-direction:column;border:7px solid #fffaf0;background:#0d2c49;min-height:0}
article:first-child{transform:rotate(-1.2deg)}article:nth-child(2){transform:rotate(1.2deg)}
.card-picture{display:block;width:100%;flex:1;min-height:0;border-bottom:5px solid #f6eacb}
.card-outline{fill:#fffaf0;stroke:#0d2c49;stroke-width:9;stroke-linejoin:round;paint-order:stroke}
h2{font-size:48px;line-height:1;color:#f6eacb;padding:15px 24px 17px;text-align:center}
.or{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);width:92px;height:92px;border-radius:50%;background:#0d2c49;border:7px solid #fffaf0;color:#f2c25f;display:grid;place-items:center;font-size:36px;line-height:1}
footer{display:flex;align-items:center;justify-content:space-between;background:#0d2c49;color:#f6eacb;margin-top:32px;padding:0 48px;height:92px}
.logo{display:flex;align-items:center;gap:16px;font-size:42px}.logo svg{width:50px;height:50px;fill:none;stroke:#f2c25f;stroke-width:1.7}
footer span{font:400 32px system-ui,Arial,sans-serif}
</style><h1>Which country has more land?</h1><main>${pair.map(c=>`<article>${picture(c)}<h2>${c.name}</h2></article>`).join('')}<div class="or">or</div></main>
<footer><div class="logo"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/></svg>atlasplay</div><span>Ten questions. Can you beat your friends?</span></footer>`;
 const page=path.join(tmp,'card.html');writeFileSync(page,html);
 execFileSync(browser,['--headless=new','--disable-gpu','--hide-scrollbars','--no-first-run','--force-device-scale-factor=1','--window-size=1200,630','--virtual-time-budget=2000',`--user-data-dir=${path.join(tmp,'profile')}`,`--screenshot=${out}`,pathToFileURL(page).href],{timeout:45000,stdio:'ignore'});
}finally{try{rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}}
const png=readFileSync(out);if(png.readUInt32BE(16)!==1200||png.readUInt32BE(20)!==630)throw new Error('Wrong picture size');
console.log(`Built ${out} (${Math.round(statSync(out).size/1024)} KB)`);
