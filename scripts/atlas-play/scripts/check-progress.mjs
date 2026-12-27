import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {encodeProgress,isEmpty,mergeProgress,progressUrl,readProgress} from '../lib/progress.ts';
import {parsePassport} from '../lib/passport.ts';
import {dayStreak} from '../lib/streak.ts';
const none={stamps:{},days:[],bests:{easy:0,medium:0,hard:0,survival:0},daily:null};
const some={stamps:{NOR:'2026-12-27',BRA:'2026-12-27',FJI:'2026-02-28'},days:['2025-12-31','2026-01-01','2026-01-03','2026-02-06','2026-02-07','2026-12-26','2026-12-27'],bests:{easy:640,medium:1161,hard:0,survival:4321},daily:{date:'2026-12-27',scores:[150,0,75,150,200,0,0,30,150,150],marks:['full','miss','part','full','full','miss','miss','part','full','full']}};
const back=p=>readProgress('#progress='+encodeProgress(p));
assert.deepEqual(back(some),some);assert.deepEqual(back(none),none);assert.ok(isEmpty(none)&&!isEmpty(some));
for(const part of ['stamps','days','bests','daily'])assert.deepEqual(back({...none,[part]:some[part]}),{...none,[part]:some[part]},part);
assert.equal(dayStreak(back(some).days,'2026-12-27').current,2);
// Gaps of every size survive, including those written the long way.
for(let gap=1;gap<900;gap++){const days=[0,gap,gap+1].map(n=>new Date(Date.UTC(2026,0,1+n)).toISOString().slice(0,10));assert.deepEqual(back({...none,days}).days,days,`gap ${gap}`)}
// A full passport and two years of daily play still make a link that chat apps accept.
const ids=JSON.parse(readFileSync(new URL('../public/data/countries.json',import.meta.url),'utf8')).countries.map(c=>c.id),date=n=>new Date(Date.UTC(2026,0,1+n)).toISOString().slice(0,10);
const full={...some,stamps:Object.fromEntries(ids.map((id,i)=>[id,date(i)])),days:Array.from({length:730},(_,i)=>date(i))};
assert.deepEqual(back(full),full);const length=progressUrl('https://madeclear.ca/visualizations/atlas-play',full).length;assert.ok(length<1600,`Link has ${length} characters`);
assert.deepEqual(parsePassport(JSON.stringify(back(full).stamps)),full.stamps);
// Every cut-short link and every changed character is refused; other addresses are left alone.
const text=encodeProgress(some);
for(let i=0;i<text.length;i++){assert.equal(readProgress('#progress='+text.slice(0,i)),'broken',`cut at ${i}`);for(const c of '0aZ.-')if(c!==text[i])assert.equal(readProgress('#progress='+text.slice(0,i)+c+text.slice(i+1)),'broken',`changed at ${i}`)}
for(const hash of ['','#page-feedback','#challenge=1.c'])assert.equal(readProgress(hash),null);
// Merging keeps the best of both, in either order, and adding the same link twice changes nothing.
const here={stamps:{NOR:'2026-12-01',JPN:'2026-12-02'},days:['2026-12-25','2026-12-27'],bests:{easy:900,medium:10,hard:5,survival:0},daily:{...some.daily,scores:[1,0,1,1,1,0,0,1,1,1]}};
const both=mergeProgress(here,some);
assert.deepEqual(both.stamps,{NOR:'2026-12-01',BRA:'2026-12-27',FJI:'2026-02-28',JPN:'2026-12-02'});assert.deepEqual(both.bests,{easy:900,medium:1161,hard:5,survival:4321});
assert.equal(both.days.length,8);assert.equal(both.daily,here.daily,'A run already on this device stays');assert.equal(mergeProgress(none,some).daily,some.daily);
assert.equal(mergeProgress({...none,daily:{...some.daily,date:'2026-12-26'}},some).daily,some.daily);
assert.deepEqual(mergeProgress(both,some),both);const swapped=mergeProgress(some,here);assert.deepEqual([swapped.stamps,swapped.days,swapped.bests],[both.stamps,both.days,both.bests]);
console.log(`PASS progress links: round trip, cut or changed links refused, merging loses nothing. Longest realistic link: ${length} characters.`);
