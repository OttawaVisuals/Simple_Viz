// Opens the built page in a real, hidden browser and plays it, because the other checks never render anything.
// Runs at the end of `npm run build`. Another file can be tested with: node scripts/check-page.mjs path/to/page.html
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {browser} from './browser.mjs';
const page=path.resolve(process.argv[2]??fileURLToPath(new URL('../../../visualizations/atlas-play.html',import.meta.url))),url=pathToFileURL(page).href;
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),profile=mkdtempSync(path.join(tmpdir(),'atlas-page-'));
const child=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore'});
const deadline=setTimeout(()=>{console.error('FAIL page test: no result after 60 seconds.');child.kill();process.exit(1)},60000);
let socket;
try{
 const portFile=path.join(profile,'DevToolsActivePort');for(let i=0;i<100&&!existsSync(portFile);i++)await sleep(100);
 const port=readFileSync(portFile,'utf8').split('\n')[0].trim();let tab;for(let i=0;i<30&&!tab;i++){tab=(await fetch(`http://127.0.0.1:${port}/json`).then(r=>r.json())).find(t=>t.type==='page');if(!tab)await sleep(100)}
 socket=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((ok,no)=>{socket.onopen=ok;socket.onerror=no});
 let id=0;const waiting=new Map(),errors=[];
 socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const w=waiting.get(m.id);waiting.delete(m.id);m.error?w.no(new Error(m.error.message)):w.ok(m.result)}else if(m.method==='Runtime.exceptionThrown'){const d=m.params.exceptionDetails;errors.push(d.exception?.description?.split('\n')[0]??d.text)}};
 const send=(method,params={})=>new Promise((ok,no)=>{waiting.set(++id,{ok,no});socket.send(JSON.stringify({id,method,params}))});
 const run=async code=>{const r=await send('Runtime.evaluate',{expression:`(async()=>{${code}})()`,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value};
 const clean=where=>assert.deepEqual(errors,[],`Script error ${where}`);
 const open=async(hash='')=>{await send('Page.navigate',{url:'about:blank'});await send('Page.navigate',{url:url+hash});for(let i=0;i<80;i++){if(errors.length||await run(`return !!document.querySelector('.mode-card:not(:disabled)')`))break;await sleep(100)}clean('while opening the page');assert.ok(await run(`return !!document.querySelector('.mode-card:not(:disabled)')`),'The start screen did not appear: the page is blank or its data did not load.')};
 const fits=async where=>assert.ok(await run('return document.documentElement.scrollWidth<=innerWidth'),`Sideways scrolling on ${where}`);
 await send('Runtime.enable');await send('Page.enable');
 // Everything the player does, run inside the page. Answers are arbitrary; only a finished run matters.
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`
  window.pause=ms=>new Promise(r=>setTimeout(r,ms));window.one=s=>document.querySelector(s);
  window.until=async(test,what)=>{for(let i=0;i<60;i++){if(test())return;await pause(50)}throw new Error('Never happened: '+what)};
  window.press=text=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.includes(text));if(!b)throw new Error('No button: '+text);b.click()};
  window.answerAll=async()=>{let turn=0;const next=n=>(turn++*3+1)%n;
   for(let i=0;i<120&&!one('.done');i++){const go=one('.game-actions .primary'),slider=one('.estimate-game input[type=range]'),map=one('.play-area [role=application]');
    if(one('.verdict')||(go&&!go.disabled))go.click();
    else if(map){map.focus();map.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}
    else if(slider){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(slider,(Number(slider.min)*6+Number(slider.max)*4)/10);slider.dispatchEvent(new Event('input',{bubbles:true}))}
    else if(one('.podium-bank-city')){one('.podium-bank-city').click();await pause(20);[...document.querySelectorAll('.podium-city')].find(b=>b.querySelector('.podium-empty')).click()}
    else{const b=[...document.querySelectorAll('.play-area button:not(:disabled)')];if(!b.length)throw new Error('No way to answer: '+one('.question-head h2')?.textContent);b[next(b.length)].click()}
    await pause(25)}
   if(!one('.done'))throw new Error('The run never finished. Stuck on: '+one('.question-head h2')?.textContent)}`});
 for(const [width,height,name] of [[375,812,'a phone'],[1280,800,'a laptop']]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700});
  await open();await run('localStorage.clear()');await open();await fits(`the start screen on ${name}`);
  for(const theme of ['light','dark'])await run(`if(document.documentElement.dataset.theme!=='${theme}')one('.theme-toggle').click();await until(()=>document.documentElement.dataset.theme==='${theme}','${theme} theme')`);
  for(const mode of [0,1,2]){await run(`document.querySelectorAll('.mode-card')[${mode}].click();await until(()=>one('.question-head h2'),'first question')`);await fits(`a question on ${name}`);await run(`await answerAll()`);await fits(`the results on ${name}`);await run(`press('Menu');await until(()=>one('.start'),'menu')`);clean(`in mode ${mode} on ${name}`)}
  await run(`press('Open passport');await until(()=>document.querySelectorAll('.passport-map path').length===89,'passport map')`);await fits(`the passport on ${name}`);
  assert.ok(await run(`const before=parseInt(one('.passport-count strong').textContent);press('Hunt for missing');await until(()=>one('.question-head h2'),'hunt question');await answerAll();return before>0`),'Correct answers stamped the passport');
  await run(`press('Menu');await until(()=>one('.start'),'menu');document.querySelectorAll('.mode-card')[1].click();await until(()=>one('.country-choice'),'question');one('.country-choice').click();await until(()=>one('.verdict'),'answer');one('.hud-quit').click();await until(()=>one('dialog'),'quit question');press('Quit run');await until(()=>one('.start'),'menu after quitting')`);
  // Move the progress to an empty browser with a link, then open the same link again.
  const saved=await run(`press('Open passport');await until(()=>one('.passport-count'),'passport');press('Save or move');await until(()=>one('.save-dialog[open]'),'save dialog');if(one('.save-dialog').scrollWidth>innerWidth)throw new Error('Save dialog too wide');return{link:one('.save-link').value,stamps:one('.passport-count').textContent,kept:JSON.stringify(Object.entries(localStorage).filter(([k])=>/passport|days|best|daily/.test(k)).sort())}`);
  await run('localStorage.clear()');const hash=saved.link.slice(saved.link.indexOf('#'));
  await open(hash);await fits(`a progress link on ${name}`);
  const moved=await run(`press('Add my progress');await until(()=>one('.invite').textContent.includes('Your progress is here'),'progress added');const kept=JSON.stringify(Object.entries(localStorage).filter(([k])=>/passport|days|best|daily/.test(k)).sort());press('Open passport');await until(()=>one('.passport-count'),'passport');return{kept,stamps:one('.passport-count').textContent,hash:location.hash}`);
  const same=text=>JSON.parse(text).map(([k,v])=>[k,JSON.parse(v)]);assert.deepEqual(same(moved.kept),same(saved.kept),'Progress changed on the way');assert.equal(moved.stamps,saved.stamps);assert.equal(moved.hash,'','The link is cleared from the address');
  await open(hash);assert.ok(await run(`return one('.invite').textContent.includes('already have')`));
  await open(hash.slice(0,-3));assert.ok(await run(`return one('.invite').textContent.includes('can’t be read')`));
  clean(`on ${name}`)
 }
 await open('#challenge=damaged');assert.ok(await run(`return one('.invite').textContent.includes('incomplete')`));
 console.log('PASS page: opens, plays all modes, hunt, passport, progress link and quit on phone and laptop sizes in both themes, with no script errors or sideways scrolling.');
}catch(e){console.error('FAIL page test:',e.message);process.exitCode=1}
finally{clearTimeout(deadline);socket?.close();child.kill();await Promise.race([new Promise(r=>child.once('exit',r)),sleep(3000)]);try{rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}}
