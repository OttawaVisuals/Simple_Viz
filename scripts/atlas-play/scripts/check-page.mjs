// Opens the built page in a real, hidden browser and plays it, because the other checks never render anything.
// Runs at the end of `npm run build`. Another file can be tested with: node scripts/check-page.mjs path/to/page.html
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {brotliCompressSync,constants} from 'node:zlib';
import {browser} from './browser.mjs';
const page=path.resolve(process.argv[2]??fileURLToPath(new URL('../../../visualizations/atlas-play.html',import.meta.url))),url=pathToFileURL(page).href;
// A new visitor's download. Raise the limit only on purpose: once the country data was bundled twice without anyone noticing.
const download=brotliCompressSync(readFileSync(page),{params:{[constants.BROTLI_PARAM_QUALITY]:4}}).length;assert.ok(download<700_000,`The page grew to ${Math.round(download/1000)} KB compressed`);
// Phone and laptop, and the first visit, the main games and everything else, don't depend on each other. Each of the six gets its own browser at the same time.
const SIZES=[[375,812,'a phone'],[1280,800,'a laptop']],JOBS=[[0,'first'],[0,'games'],[0,'extras'],[1,'first'],[1,'games'],[1,'extras']],job=JOBS[process.env.PAGE_TEST_JOB],only=job?.[0],part=job?.[1];
if(only===undefined){
 const codes=await Promise.all(JOBS.map((_,i)=>new Promise(done=>spawn(process.execPath,[fileURLToPath(import.meta.url),page],{stdio:'inherit',env:{...process.env,PAGE_TEST_JOB:String(i)}}).once('exit',done))));
 if(codes.some(c=>c!==0))process.exit(1);
 console.log(`Download about ${Math.round(download/1000)} KB.`);console.log('PASS page: opens, plays all modes, first visit, second tries, hunt, passport, country pages, practice, one region, find the country, mystery country with hints, review, progress link and quit on phone and laptop sizes in both themes, with no script errors or sideways scrolling.');process.exit(0)
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),profile=mkdtempSync(path.join(tmpdir(),'atlas-page-'));
const child=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore'});
// On Windows, closing the browser's first process can leave its helpers running, so the whole family is ended.
const tidy=async()=>{if(process.platform==='win32'&&child.exitCode===null)spawnSync('taskkill',['/pid',String(child.pid),'/T','/F'],{stdio:'ignore'});else child.kill();await Promise.race([new Promise(r=>child.once('exit',r)),sleep(3000)]);try{rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}};
const deadline=setTimeout(async()=>{console.error(`FAIL page test (${job[1]}) on ${SIZES[only][2]}: no result after 60 seconds.`);await Promise.race([send?.('Browser.close').catch(()=>{}),sleep(2000)]);await tidy();process.exit(1)},60000);
let socket,send;
try{
 const portFile=path.join(profile,'DevToolsActivePort');for(let i=0;i<100&&!existsSync(portFile);i++)await sleep(100);
 const port=readFileSync(portFile,'utf8').split('\n')[0].trim();let tab;for(let i=0;i<30&&!tab;i++){tab=(await fetch(`http://127.0.0.1:${port}/json`).then(r=>r.json())).find(t=>t.type==='page');if(!tab)await sleep(100)}
 socket=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((ok,no)=>{socket.onopen=ok;socket.onerror=no});
 let id=0;const waiting=new Map(),errors=[];
 socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const w=waiting.get(m.id);waiting.delete(m.id);m.error?w.no(new Error(m.error.message)):w.ok(m.result)}else if(m.method==='Runtime.exceptionThrown'){const d=m.params.exceptionDetails;errors.push(d.exception?.description?.split('\n')[0]??d.text)}};
 send=(method,params={})=>new Promise((ok,no)=>{waiting.set(++id,{ok,no});socket.send(JSON.stringify({id,method,params}))});
 const run=async code=>{const r=await send('Runtime.evaluate',{expression:`(async()=>{${code}})()`,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value};
 const clean=where=>assert.deepEqual(errors,[],`Script error ${where}`);
 const open=async(hash='')=>{await send('Page.navigate',{url:'about:blank'});await send('Page.navigate',{url:url+hash});for(let i=0;i<80;i++){if(errors.length||await run(`return !!document.querySelector('.mode-card:not(:disabled),.welcome .country-choice,.first-start .primary:not(:disabled),.invite button:not(:disabled)')`))break;await sleep(100)}clean('while opening the page');assert.ok(await run(`return !!document.querySelector('.mode-card:not(:disabled),.welcome .country-choice,.first-start .primary:not(:disabled),.invite button:not(:disabled)')`),'The start screen did not appear: the page is blank or its data did not load.')};
 const fits=async where=>assert.ok(await run('return document.documentElement.scrollWidth<=innerWidth'),`Sideways scrolling on ${where}`);
 await send('Runtime.enable');await send('Page.enable');
 // Everything the player does, run inside the page. Answers are arbitrary; only a finished run matters.
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`
  window.pause=ms=>new Promise(r=>setTimeout(r,ms));window.one=s=>document.querySelector(s);
  window.until=async(test,what)=>{for(let i=0;i<60;i++){if(test())return;await pause(50)}throw new Error('Never happened: '+what)};
  window.press=text=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.includes(text));if(!b)throw new Error('No button: '+text);b.click()};
  window.reach=()=>{if(innerWidth>=700)return;const title=one('.question-head h2')?.textContent,b=one('.game-actions .primary')?.getBoundingClientRect(),slider=one('.estimate-game input[type=range]')?.getBoundingClientRect();
   if(b&&(b.bottom>innerHeight+1||b.top<0))throw new Error('Button off screen: '+title);if(slider&&!one('.verdict')&&slider.bottom>b.top)throw new Error('Slider under the button: '+title);
   if(document.querySelector('.site-bar').offsetHeight)throw new Error('Top bars still showing while playing')};
  window.answerAll=async()=>{let turn=0;const next=n=>(turn++*3+1)%n;
   for(let i=0;i<120&&!one('.done');i++){reach();const go=one('.game-actions .primary'),slider=one('.estimate-game input[type=range]'),map=one('.play-area [role=application]');
    if(one('.verdict')||(go&&!go.disabled))go.click();
    else if(map){map.focus();map.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}
    else if(slider){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(slider,(Number(slider.min)*6+Number(slider.max)*4)/10);slider.dispatchEvent(new Event('input',{bubbles:true}))}
    else if(one('.podium-bank-city')){one('.podium-bank-city').click();await pause(20);[...document.querySelectorAll('.podium-city')].find(b=>b.querySelector('.podium-empty')).click()}
    else{const b=[...document.querySelectorAll('.play-area button:not(:disabled)')];if(!b.length)throw new Error('No way to answer: '+one('.question-head h2')?.textContent);b[next(b.length)].click()}
    await pause(25)}
   if(!one('.done'))throw new Error('The run never finished. Stuck on: '+one('.question-head h2')?.textContent)}`});
 // The second try must ask exactly the missed questions and leave every saved score alone.
 const retry=async name=>{const r=await run(`const button=()=>[...document.querySelectorAll('.done-actions button')].find(b=>b.textContent.includes('you missed')),titles=s=>[...document.querySelectorAll(s)].map(e=>e.textContent),scores=()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>/best|daily|days|skills/.test(k)).sort());
   const missed=titles('.review li:not(.full) strong'),before=scores(),label=button()?.textContent??'';if(!missed.length)return{missed,label,asked:[],same:!label};
   button().click();await until(()=>one('.question-head h2'),'second try');await answerAll();return{missed,label,asked:titles('.review strong'),same:before===scores()}`);
  assert.deepEqual(r.asked,r.missed,'Second try asks the missed questions');if(r.missed.length)assert.ok(r.label.includes(r.missed.length===1?'the one':`the ${r.missed.length} `),r.label);assert.ok(r.same,'Second try changed a saved score');await fits(`the second try on ${name}`)};
 for(const [width,height,name] of [SIZES[Number(only)]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700});
  if(part==='first'){
  await open();await run('localStorage.clear()');await open();await fits(`the first visit on ${name}`);
  // A first visit opens on question one, on easy, with both countries and the way to the other games on the first screen. Nothing is saved before an answer.
  for(const[w,h]of width<700?[[375,667],[320,568],[width,height]]:[[width,height]]){await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,screenWidth:w,screenHeight:h,deviceScaleFactor:1,mobile:w<700});await open();
   const seen=await run(`await pause(400);return{end:Math.round(Math.max(...[...document.querySelectorAll('.country-choice,.welcome-foot .text-button')].map(e=>e.getBoundingClientRect().bottom))),choices:document.querySelectorAll('.country-choice').length,saved:localStorage.length}`);
   assert.deepEqual([seen.choices,seen.saved],[2,0]);assert.ok(seen.end<=h,`The first question ends at ${seen.end} of ${h} at ${w} wide`);await fits(`the first question at ${w} × ${h}`);if(process.env.PAGE_TEST_SHOW)console.log(`${w} × ${h}: first question ends at ${seen.end}`)}
  // The feedback form stays away while playing, until a question is reported. The first results light up the map and lead on to more countries.
  // The answers are arbitrary, so a run without a single right one is played again.
  let first;for(let i=0;i<5&&!first?.stamps;i++){await run('localStorage.clear()');await open();first=await run(`const form=()=>one('#page-feedback').offsetHeight>0,seen={hud:one('.hud-mode').textContent,quit:!!one('.hud-quit'),form:form()};one('.country-choice').click();await until(()=>one('.verdict'),'first answer');press('Report this question');await until(form,'report form');press('Cancel question report');await until(()=>!form(),'report closed');
   await answerAll();seen.after=form();seen.next=one('.done-actions .primary').textContent;seen.lit=document.querySelectorAll('.lit-map path.fresh').length;seen.text=one('.lit-map h3')?.textContent??'';seen.stamps=Object.keys(JSON.parse(localStorage.getItem('atlas-passport')||'{}')).length;
   seen.kinds=[...document.querySelectorAll('.review strong')].map(e=>e.textContent);seen.asked=seen.kinds[0];Object.defineProperty(navigator,'share',{value:undefined,configurable:true});Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.copied=t}},configurable:true});press('Challenge a friend');await until(()=>window.copied,'challenge link');seen.link=window.copied;
   press('Menu');await until(()=>one('.mode-card'),'menu');seen.cards=[...document.querySelectorAll('.mode-card strong')].map(e=>e.textContent);seen.map=document.querySelectorAll('.home-map path.stamped').length;return seen`)}
  assert.match(first.hud,/Question 1.*Easy/);assert.deepEqual([first.quit,first.form,first.after],[false,false,true]);assert.deepEqual(first.cards,['Play','Daily trail','Survival']);assert.equal(first.lit,first.stamps);assert.equal(first.map,first.stamps);assert.ok(first.stamps>0);assert.match(first.text,new RegExp('You lit up '+first.stamps));assert.match(first.next,/Light up more/);
  // Only familiar questions in a first game, and a friend who opens its link gets the same ones.
  for(const title of first.kinds)assert.match(title,/^Which country (has more (people|land)|flies this flag)\?$|^What is the capital of |^Where is [^,]+\?$/);
  await open(first.link.slice(first.link.indexOf('#')));const friend=await run(`press('Accept challenge');await until(()=>one('.question-head h2'),'challenge');const hud=one('.hud-mode').textContent;await answerAll();return{hud,kinds:[...document.querySelectorAll('.review strong')].map(e=>e.textContent)}`);assert.match(friend.hud,/Challenge/);assert.deepEqual(friend.kinds,first.kinds);
  }else if(part==='games'){
  await open();await run('localStorage.clear()');await open();await run(`press('See all game modes');await until(()=>one('.mode-card'),'game modes')`);await open();await fits(`the start screen on ${name}`);
  // With a streak and a review waiting, a returning player still sees all three games without scrolling.
  await run(`const now=new Date(),day=n=>new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()-n)).toISOString().slice(0,10);localStorage.setItem('atlas-days',JSON.stringify([day(2),day(1)]));localStorage.setItem('atlas-review',JSON.stringify([{key:'x',round:{type:'flag',metric:'population',countries:[],target:'FRA',choices:[{id:'FRA',label:'France'},{id:'DEU',label:'Germany'}],answer:0},level:'easy',step:0,due:day(1)}]))`);await open();
  const screen=(w,h)=>send('Emulation.setDeviceMetricsOverride',{width:w,height:h,screenWidth:w,screenHeight:h,deviceScaleFactor:1,mobile:w<700});
  // Small phones are checked too, narrow and short, with the longest streak note and a daily trail already played.
  for(const[w,h]of width<700?[[width,height],[375,667],[320,568]]:[[width,height]]){await screen(w,h);for(const risky of [false,true]){
   await run(`const now=new Date(),day=n=>new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()-n)).toISOString().slice(0,10);localStorage.setItem('atlas-days',JSON.stringify(${risky}?[day(3),day(2)]:[day(2),day(1),day(0)]));${risky}?localStorage.removeItem('atlas-daily'):localStorage.setItem('atlas-daily',JSON.stringify({date:day(0),points:1061,correct:5,marks:'full'}))`);await open();
   const end=await run(`if(!one('.day-streak')||!one('.review-row.due'))throw new Error('Streak or review missing');const strip=one('.day-strip li:last-child').getBoundingClientRect();if(strip.right>one('.mode-cards').getBoundingClientRect().right+1)throw new Error('Week dots stick out');return Math.round([...document.querySelectorAll('.mode-card')].at(-1).getBoundingClientRect().bottom+scrollY)`);assert.ok(end<=h,`The last game ends at ${end} of ${h} at ${w} wide`);await fits(`the start screen at ${w} × ${h}`);if(process.env.PAGE_TEST_SHOW)console.log(`${w} × ${h}${risky?', missed yesterday':''}: last game ends at ${end}`)}}
  await screen(width,height);await run(`localStorage.removeItem('atlas-daily')`);await run(`localStorage.removeItem('atlas-days');localStorage.removeItem('atlas-review')`);await open();
  for(const theme of ['light','dark'])await run(`if(document.documentElement.dataset.theme!=='${theme}')one('.theme-toggle').click();await until(()=>document.documentElement.dataset.theme==='${theme}','${theme} theme')`);
  for(const mode of [0,1,2]){await run(`document.querySelectorAll('.mode-card')[${mode}].click();await until(()=>one('.question-head h2'),'first question')`);await fits(`a question on ${name}`);await run(`await answerAll()`);await fits(`the results on ${name}`);await retry(name);await run(`press('Menu');await until(()=>one('.start'),'menu')`);clean(`in mode ${mode} on ${name}`)}
  await run(`press('Open passport');await until(()=>document.querySelectorAll('.passport-map path').length===89,'passport map')`);await fits(`the passport on ${name}`);
  // A stamped country opens its page of facts, and every region has a badge ring.
  const facts=await run(`const rings=document.querySelectorAll('.badge-rings button').length;one('.passport-region button.stamped').click();await until(()=>one('.country-page[open]'),'country page');const d=one('.country-page'),seen={rings,rows:d.querySelectorAll('tbody tr').length,wide:d.scrollWidth>d.clientWidth+1};[...d.querySelectorAll('button')].find(b=>b.textContent==='Close').click();await until(()=>!one('.country-page'),'country page closed');return seen`);
  assert.equal(facts.rings,6);assert.ok(facts.rows>=8&&!facts.wide,JSON.stringify(facts));
  assert.ok(await run(`const before=parseInt(one('.passport-count strong').textContent);press('Hunt for missing');await until(()=>one('.question-head h2'),'hunt question');await answerAll();return before>0`),'Correct answers stamped the passport');
  await run(`press('Menu');await until(()=>one('.start'),'menu');document.querySelectorAll('.mode-card')[1].click();await until(()=>one('.country-choice'),'question');one('.country-choice').click();await until(()=>one('.verdict'),'answer');one('.hud-quit').click();await until(()=>one('dialog'),'quit question');press('Quit run');await until(()=>one('.start'),'menu after quitting')`);
  }else{
  // The rest starts from a finished daily trail and Classic run, which leave stamps, a played day and a best score.
  await open();await run(`localStorage.clear();localStorage.setItem('atlas-met','1')`);await open();for(const mode of [0,1])await run(`document.querySelectorAll('.mode-card')[${mode}].click();await until(()=>one('.question-head h2'),'first question');await answerAll();press('Menu');await until(()=>one('.start'),'menu')`);
  // A region run, from the start screen and from the passport. No best score changes.
  const region=await run(`const best=()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>/best|daily|days/.test(k)).sort()),before=best();one('.more-ways summary').click();if(document.documentElement.scrollWidth>innerWidth)throw new Error('Region buttons too wide');const pills=document.querySelectorAll('.region-pills button').length;
   press('Oceania');await until(()=>one('.question-head h2'),'region question');const hud=one('.hud-mode').textContent;await answerAll();const asked=document.querySelectorAll('.review li').length,text=one('.done').textContent;press('Menu');await until(()=>one('.start'),'menu');
   press('Open passport');await until(()=>one('.badge-rings'),'passport');[...document.querySelectorAll('.badge-rings button')].find(b=>b.textContent.includes('Americas')).click();await pause(50);press('about the Americas');await until(()=>one('.question-head h2'),'Americas question');await answerAll();const second=one('.done h2').textContent;press('Menu');await until(()=>one('.start'),'menu');return{pills,hud,asked,text,second,same:before===best()}`);
  assert.deepEqual([region.pills,region.asked,region.same],[5,10,true]);assert.match(region.hud,/Oceania/);assert.match(region.text,/of 4 countries in Oceania stamped|Every country in Oceania/);assert.match(region.second,/of 10 in the Americas/);clean(`in region runs on ${name}`);
  // Find the country: borders are drawn, a pin can be placed and checked, and the answer lights up on the map.
  const found=await run(`one('.more-ways summary').click();const s=one('select[aria-label="Question style"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,'find');s.dispatchEvent(new Event('change',{bubbles:true}));await pause(50);press('Start custom game');await until(()=>one('.find-game [role=application]'),'map question');
   const map=one('.find-game [role=application]'),title=one('.question-head h2').textContent,borders=!!one('.find-borders'),early=!!one('.find-target');map.focus();map.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await pause(50);if(!one('.find-pin'))throw new Error('No pin');reach();one('.game-actions .primary').click();await until(()=>one('.verdict'),'answer');const seen={title,borders,early,shown:!!one('.find-target'),text:one('.verdict').textContent};await answerAll();press('Menu');await until(()=>one('.start'),'menu');return seen`);
  assert.match(found.title,/^Where is .+\?$/);assert.deepEqual([found.borders,found.early,found.shown],[true,false,true]);assert.match(found.text,/Your pin (was|is in)/);clean(`in the map question on ${name}`);
  // Which country is this? Three numbers at first. Each hint shows more and lowers the points, and the outline stays hidden until the last one.
  const mystery=await run(`one('.more-ways summary').click();const s=one('select[aria-label="Question style"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,'clues');s.dispatchEvent(new Event('change',{bubbles:true}));await pause(50);press('Start custom game');await until(()=>one('.clue-list'),'clues');
   const look=()=>({open:document.querySelectorAll('.clue-list li:not(.locked)').length,outline:!!one('.clue-outline'),worth:one('.clue-hint p').textContent.match(/\\d+%/)[0],end:Math.round(Math.max(...[...document.querySelectorAll('.choice-option')].map(e=>e.getBoundingClientRect().bottom+scrollY)))}),seen={title:one('.question-head h2').textContent,names:new Set([...document.querySelectorAll('.choice-label')].map(e=>e.textContent)).size,steps:[look()]};
   for(let i=0;i<3;i++){one('.clue-hint button').click();await pause(60);seen.steps.push(look())}seen.more=!!one('.clue-hint button');if(document.documentElement.scrollWidth>innerWidth)throw new Error('Clues too wide');
   one('.choice-option').click();await until(()=>one('.verdict'),'answer');seen.text=one('.verdict').textContent;seen.right=one('.verdict').classList.contains('full');seen.points=parseInt(one('.verdict-points').textContent.slice(1));await answerAll();press('Menu');await until(()=>one('.start'),'menu');return seen`);
  assert.equal(mystery.title,'Which country is this?');assert.equal(mystery.names,6);assert.deepEqual(mystery.steps.map(s=>[s.open,s.outline,s.worth]),[[3,false,'100%'],[5,false,'80%'],[6,false,'60%'],[6,true,'40%']]);assert.equal(mystery.more,false);assert.match(mystery.text,/This is /);assert.equal(mystery.points,mystery.right?60:0);assert.ok(mystery.steps[0].end<=height,`Six countries end at ${mystery.steps[0].end} of ${height}`);if(process.env.PAGE_TEST_SHOW)console.log(`${width} × ${height}: countries end at ${mystery.steps.map(s=>s.end).join(', ')} with 0 to 3 hints`);clean(`in the mystery country on ${name}`);
  // Practice asks ten questions in the weakest style.
  await run(`localStorage.setItem('atlas-skills','{"flag":"111","capital":"0100"}')`);await open();
  const drill=await run(`one('.more-ways summary').click();const text=one('.strengths').textContent;press('Practise Capitals');await until(()=>one('.question-head h2'),'practice question');await answerAll();const asked=document.querySelectorAll('.review li').length,kept=JSON.parse(localStorage.getItem('atlas-skills')).capital.length;press('Menu');await until(()=>one('.start'),'menu');return{text,asked,kept}`);
  assert.match(drill.text,/Hardest for you: Capitals/);assert.deepEqual([drill.asked,drill.kept],[10,14]);
  // Missed questions wait for a day, then come back. Reviewing them changes no score, and quitting keeps what was answered.
  const review=await run(`const list=()=>JSON.parse(localStorage.getItem('atlas-review')),scores=()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>/best|daily|days|skills/.test(k)).sort());
   const waiting=list(),text=one('.review-row').textContent,button=!!one('.review-row button');localStorage.setItem('atlas-review',JSON.stringify(waiting.slice(0,12).map((x,i)=>({...x,step:i?0:2,due:'2020-01-01'}))));return{count:waiting.length,text,button,scores:scores()}`);
  assert.ok(review.count>=12,`Only ${review.count} missed questions`);assert.match(review.text,/Nothing to review today.*tomorrow/);assert.ok(!review.button);
  await open();await fits(`the review row on ${name}`);
  const reviewed=await run(`const list=()=>JSON.parse(localStorage.getItem('atlas-review')),scores=()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>/best|daily|days|skills/.test(k)).sort());
   const text=one('.review-row').textContent,cards=one('.passport-row').textContent;press('Start review');await until(()=>one('.question-head h2'),'review question');await answerAll();
   const right=document.querySelectorAll('.review li.full').length,asked=document.querySelectorAll('.review li').length,first=one('.review li').classList.contains('full'),after=list(),again=one('.done-actions .primary').textContent;
   press('Review 2 more');await until(()=>one('.question-head h2'),'second review');const hud=one('.hud-mode').textContent;one('.hud-quit').click();await until(()=>one('.start'),'menu');return{text,right,asked,first,after:after.length,due:after.filter(x=>x.due==='2020-01-01').length,again,hud,scores:scores()}`);
  assert.match(reviewed.text,/12 to review today.*10 at a time/);assert.deepEqual([reviewed.asked,reviewed.due,reviewed.after],[10,2,reviewed.first?11:12]);assert.match(reviewed.hud,/Review/);assert.equal(reviewed.scores,review.scores,'A review changed a saved score');clean(`in the review on ${name}`);
  // Move the progress to an empty browser with a link, then open the same link again.
  const saved=await run(`press('Open passport');await until(()=>one('.passport-count'),'passport');press('Save or move');await until(()=>one('.save-dialog[open]'),'save dialog');if(one('.save-dialog').scrollWidth>innerWidth)throw new Error('Save dialog too wide');return{link:one('.save-link').value,stamps:one('.passport-count').textContent,kept:JSON.stringify(Object.entries(localStorage).filter(([k])=>/passport|days|best|daily/.test(k)).sort())}`);
  await run('localStorage.clear()');const hash=saved.link.slice(saved.link.indexOf('#'));
  await open(hash);await fits(`a progress link on ${name}`);
  const moved=await run(`press('Add my progress');await until(()=>one('.invite').textContent.includes('Your progress is here'),'progress added');const kept=JSON.stringify(Object.entries(localStorage).filter(([k])=>/passport|days|best|daily/.test(k)).sort());press('Open passport');await until(()=>one('.passport-count'),'passport');return{kept,stamps:one('.passport-count').textContent,hash:location.hash}`);
  const same=text=>JSON.parse(text).map(([k,v])=>[k,JSON.parse(v)]);assert.deepEqual(same(moved.kept),same(saved.kept),'Progress changed on the way');assert.equal(moved.stamps,saved.stamps);assert.equal(moved.hash,'','The link is cleared from the address');
  await open(hash);assert.ok(await run(`return one('.invite').textContent.includes('already have')`));
  await open(hash.slice(0,-3));assert.ok(await run(`return one('.invite').textContent.includes('can’t be read')`));
  await open('#challenge=damaged');assert.ok(await run(`return one('.invite').textContent.includes('incomplete')`));
  }
  clean(`on ${name}`)
 }
}catch(e){console.error(`FAIL page test (${job[1]}) on ${SIZES[only][2]}:`,e.message);process.exitCode=1}
finally{clearTimeout(deadline);await Promise.race([send?.('Browser.close').catch(()=>{}),sleep(2000)]);socket?.close();await tidy()}
