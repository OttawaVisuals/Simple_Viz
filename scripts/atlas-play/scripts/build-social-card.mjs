// Draws assets/brand/atlas-play-social-1200x630.png, the picture chat apps show for Atlas Play links.
// Run: node scripts/build-social-card.mjs   (needs Edge or Chrome installed; BROWSER=path overrides)
import {execFileSync} from 'node:child_process';
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const dir=path.dirname(path.dirname(fileURLToPath(import.meta.url))),out=path.resolve(dir,'../../assets/brand/atlas-play-social-1200x630.png');
const browser=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&existsSync(p));
if(!browser)throw new Error('No Edge or Chrome found. Set BROWSER to its path.');
const map=readFileSync(path.join(dir,'public/world.svg'),'utf8').replaceAll('#487562','#82683e').replace('opacity=".14"','opacity=".2"');
const flag=code=>`<img src="data:image/svg+xml;base64,${readFileSync(path.join(dir,`node_modules/flag-icons/flags/4x3/${code}.svg`)).toString('base64')}">`;
const html=`<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;position:relative;background:#f5ecd9;color:#3f3528;font-family:Georgia,serif}
.map{position:absolute;left:40px;top:58px;width:1120px;height:462px;overflow:hidden}.map svg{width:100%;display:block}
.frame{position:absolute;inset:26px;border:1px solid #cdbd9e;outline:1px solid #cdbd9e;outline-offset:5px}
main{position:absolute;inset:0;padding:74px 84px}
.logo{display:flex;align-items:center;gap:16px;font-size:44px;letter-spacing:-1px}.logo svg{width:58px;height:58px;fill:none;stroke:#82683e;stroke-width:1.5}
h1{font-weight:400;font-size:98px;line-height:1.04;letter-spacing:-2px;margin-top:64px}h1 em{font-style:normal;color:#885039}
.row{position:absolute;left:84px;right:84px;bottom:76px;display:flex;align-items:center;justify-content:space-between;font:400 31px system-ui,Arial,sans-serif;color:#5f503b}
.flags{display:flex;gap:14px}.flags img{width:72px;height:54px;box-shadow:0 0 0 1px #cdbd9e}
</style><div class="map">${map}</div><div class="frame"></div><main>
<div class="logo"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/></svg>atlasplay</div>
<h1>How well do you<br>know <em>the world?</em></h1>
<div class="row"><span>Ten questions. Can you beat your friends?</span><span class="flags">${['ca','br','ke','jp'].map(flag).join('')}</span></div></main>`;
const tmp=mkdtempSync(path.join(tmpdir(),'atlas-card-'));
try{const page=path.join(tmp,'card.html');writeFileSync(page,html);
 execFileSync(browser,['--headless=new','--disable-gpu','--hide-scrollbars','--no-first-run','--force-device-scale-factor=1','--window-size=1200,630',`--user-data-dir=${path.join(tmp,'profile')}`,`--screenshot=${out}`,pathToFileURL(page).href],{timeout:45000,stdio:'ignore'});
}finally{try{rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}}
const png=readFileSync(out);if(png.readUInt32BE(16)!==1200||png.readUInt32BE(20)!==630)throw new Error('Wrong picture size');
console.log(`Built ${out} (${Math.round(statSync(out).size/1024)} KB)`);
