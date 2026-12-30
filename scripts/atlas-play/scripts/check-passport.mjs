import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {generateRound,roundAbout,canAnswer,normalizeDataset,seededRandom,grade,growth} from '../lib/game.ts';
import {stampsFor,parsePassport,addStamps,mapWindows,mapPoint,REGIONS} from '../lib/passport.ts';
const data=normalizeDataset(JSON.parse(await readFile(new URL('../public/data/countries.json',import.meta.url),'utf8'))),quiz=new Set(data.countries.map(c=>c.id));
const expected={compare:1,insert:1,rank:3,gap:2,exception:1,estimate:1,history:1,languages:1,flag:1,capital:1,whereis:1,find:1,clues:1};
const seen=new Set(),kinds=['compare','insert','rank','topfive','gap','exception','pin','estimate','history','languages','flag','capital','whereis','find','clues'];
let outside=0;
for(const difficulty of ['easy','medium','hard'])for(const type of kinds)for(let i=0;i<25;i++){
 const r=generateRound(data,'all',undefined,false,type,{difficulty,rng:seededRandom(`stamp-${difficulty}-${type}-${i}`)}),ids=stampsFor(r,quiz);
 assert.ok(ids.every(id=>quiz.has(id))&&new Set(ids).size===ids.length,type);
 if(type in expected)assert.equal(ids.length,expected[type],type);
 else{const cities=r.type==='pin'?[r.city]:r.cities;assert.deepEqual(ids,[...new Set(cities.map(c=>c.country))].filter(id=>quiz.has(id)));if(ids.length<cities.length)outside++}
 // For questions answered by picking a country, the stamp is the right answer.
 if(type==='compare')assert.ok(grade(r,r.countries.findIndex(c=>c.id===ids[0]),r.countries,{}),'Head-to-head stamps the winner');
 if(type==='history')assert.equal(growth(r.countries.find(c=>c.id===ids[0])),Math.max(...r.countries.map(growth)));
 if(type==='languages')assert.ok(grade(r,null,r.countries,{choice:r.countries.findIndex(c=>c.id===ids[0])}));
 if(['flag','whereis','clues'].includes(type))assert.equal(r.choices[r.answer].id,ids[0]);
 ids.forEach(id=>seen.add(id))}
assert.ok(outside>0,'Cities outside the quiz countries are covered by this test');
for(let i=0;seen.size<89&&i<3000;i++)stampsFor(generateRound(data,'all',undefined,false,'flag',{rng:seededRandom('all'+i)}),quiz).forEach(id=>seen.add(id));
assert.equal(seen.size,89,'Every country can be stamped');

// Hunting: every country gets a playable question that stamps exactly it, at every difficulty, without repeating a style.
const styles=new Set();
for(const difficulty of ['easy','medium','hard']){let previous;for(const c of data.countries)for(let i=0;i<4;i++){
 const r=roundAbout(data,c.id,previous,{difficulty,rng:seededRandom(`hunt-${difficulty}-${c.id}-${i}`)});assert.deepEqual(stampsFor(r,quiz),[c.id],`${c.id} ${r.type}`);assert.notEqual(r.type,previous);
 if(r.type==='estimate'){const v=Number(r.countries[0][r.metric]);assert.ok(r.countries[0][r.metric]!=null&&v>=r.estimateRange.min&&v<=r.estimateRange.max,`${c.id} ${r.metric}`);assert.ok(grade(r,null,r.countries,{estimate:v}))}
 else if(r.type==='find')assert.ok(r.target.id===c.id&&r.tolerance>0);
 else{assert.equal(new Set(r.choices.map(x=>x.id)).size,r.type==='clues'?6:4);assert.ok(canAnswer(r,null,{choice:r.answer})&&grade(r,null,r.countries,{choice:r.answer}))}
 previous=r.type;styles.add(r.type)}}
assert.equal(styles.size,6);

assert.deepEqual(addStamps({KEN:'2026-12-01'},['KEN','FRA'],'2026-12-27'),{KEN:'2026-12-01',FRA:'2026-12-27'},'The first date stays');
for(const bad of [null,'','x','[]','5','"KEN"'])assert.deepEqual(parsePassport(bad),{});
assert.deepEqual(parsePassport('{"KEN":"2026-12-27","ken":"2026-12-27","FRA":5,"USA":"soon"}'),{KEN:'2026-12-27'});

// Every country has a region, an outline on the world map, and a place inside its region's window.
assert.deepEqual([...new Set(data.countries.map(c=>c.region))].sort(),REGIONS);
for(const c of data.countries){assert.match(c.worldPath,/^M/,c.id);
 for(const name of ['World',c.region]){const[x,y,w,h]=mapWindows[name],[px,py]=mapPoint(c);assert.ok(px>x&&px<x+w&&py>y&&py<y+h,`${c.name} is outside the ${name} map`)}}
for(const[x,y,w,h]of Object.values(mapWindows))assert.ok(x>=0&&y>=0&&x+w<=720&&y+h<=360);
console.log('PASS passport: stamps match right answers in all 15 styles, all 89 reachable, damaged saves ignored, every country on its map, and every country can be hunted.');
