import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeDataset,seededRandom} from '../lib/game.ts';
import {REGIONS,stampsFor} from '../lib/passport.ts';
import {questionTitle} from '../lib/presentation.ts';
import {regionData,regionRounds,regionStyles} from '../lib/regions.ts';
import {loadRound,saveRound} from '../lib/review.ts';
import {questionKey} from '../lib/skills.ts';
const data=normalizeDataset(JSON.parse(readFileSync(new URL('../public/data/countries.json',import.meta.url),'utf8'))),before=JSON.stringify(data),quiz=new Set(data.countries.map(c=>c.id)),names=new Map(data.countries.map(c=>[c.name,c.region]));
let runs=0,slowest=0;
for(const region of REGIONS){
 const home=data.countries.filter(c=>c.region===region),inside=new Set(home.map(c=>c.id)),styles=new Set(),stamped=new Set();
 for(const difficulty of ['easy','medium','hard'])for(let i=0;i<12;i++){
  // Passports from empty to full.
  const passport=Object.fromEntries(home.slice(0,Math.round(home.length*i/11)).map(c=>[c.id,'2026-12-27'])),missing=home.filter(c=>!passport[c.id]).map(c=>c.id);
  const t=performance.now(),rounds=regionRounds(data,region,passport,difficulty,10,seededRandom(region+difficulty+i));slowest=Math.max(slowest,performance.now()-t);runs++;
  assert.equal(rounds.length,10,`${region} ${difficulty} ${i}: ${rounds.length}`);assert.equal(new Set(rounds.map(questionKey)).size,10,'No question twice');
  rounds.forEach((r,n)=>{styles.add(r.type);if(n)assert.notEqual(r.type,rounds[n-1].type,'Styles alternate');assert.ok(questionTitle(r)&&loadRound(data,saveRound(r)));
   for(const c of [...r.countries,r.target].filter(Boolean))assert.ok(inside.has(c.id),`${c.name} in ${region}`);
   for(const c of [...(r.cities??[]),r.city].filter(Boolean))assert.ok(inside.has(c.country),`${c.name} in ${region}`);
   if(['flag','whereis','clues'].includes(r.type))for(const c of r.choices)assert.equal(names.get(c.label),region,'Wrong answers stay in the region');
   if(r.type==='exception')for(const c of r.countries)assert.equal(r.target.borders.includes(c.id),c.id!==r.countries[r.answer].id);
   for(const id of stampsFor(r,quiz)){assert.ok(inside.has(id));stamped.add(id)}});
  // A run can stamp up to five missing countries by design, more by luck.
  const aimed=new Set(rounds.filter((_,n)=>n%2).flatMap(r=>stampsFor(r,quiz)));assert.ok(missing.filter(id=>aimed.has(id)).length>=Math.min(5,missing.length),`${region} asks about missing countries`)}
 assert.deepEqual([...styles].sort(),[...regionStyles(data,region)].sort(),region+' uses every style');assert.equal(stamped.size,home.length,region+' can be finished');
 assert.equal(regionData(data,region),regionData(data,region))}
assert.equal(JSON.stringify(data),before,'The full data is untouched');assert.ok(slowest<2500,`Slowest run took ${Math.round(slowest)} ms`);
console.log(`PASS regions: ${runs} runs of ten different questions that stay in their region and ask about missing countries. Slowest took ${Math.round(slowest)} ms.`);
