import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {modeNames,normalizeDataset,seededRandom} from '../lib/game.ts';
import {countryFacts,FACTS} from '../lib/facts.ts';
import {addAnswer,drillRounds,parseSkills,ratings,unrated} from '../lib/skills.ts';
const data=normalizeDataset(JSON.parse(readFileSync(new URL('../public/data/countries.json',import.meta.url),'utf8'))),facts=id=>countryFacts(data,data.countries.find(c=>c.id===id));
for(const c of data.countries){const f=countryFacts(data,c);assert.ok(f.largestCity&&f.capital,c.id);assert.equal(f.facts.length,FACTS.filter(m=>c[m]!=null).length);
 for(const x of f.facts){assert.ok(x.rank>=1&&x.rank<=x.of&&x.of<=89&&x.value&&!/NaN|undefined|null/.test(x.value),c.id+x.metric);assert.equal(x.of,data.metrics[x.metric].coverage)}
 for(const s of f.standouts)assert.match(s,/^(\d+(st|nd|rd|th) )?(highest|lowest) .+ of \d+ countries$/i)}
assert.equal(facts('RUS').facts.find(x=>x.metric==='area').rank,1);assert.ok(facts('RUS').standouts.some(s=>s==='Highest land area of 89 countries'),String(facts('RUS').standouts));
assert.equal(facts('IND').facts.find(x=>x.metric==='population').rank,1);assert.equal(facts('FRA').capital,'Paris');
assert.equal(facts('AUS').capital,'Canberra');assert.match(facts('ZAF').capital,/Pretoria.*Cape Town.*Bloemfontein/);
// Strengths.
let s={};for(const a of [1,1,0,1])s=addAnswer(s,'flag',!!a);for(const a of [0,0,1])s=addAnswer(s,'pin',!!a);s=addAnswer(s,'rank',true);
assert.deepEqual(ratings(s).map(r=>[r.kind,r.correct,r.total]),[['flag',3,4],['pin',1,3]]);assert.ok(unrated(s).includes(modeNames.rank)&&unrated(s).length===11);
let long={};for(let i=0;i<30;i++)long=addAnswer(long,'flag',i>=10);assert.deepEqual([long.flag.length,ratings(long)[0].correct],[20,20],'Old answers drop away');
assert.deepEqual(parseSkills(JSON.stringify(s)),s);for(const bad of [null,'{','[]','5','{"flag":"12"}','{"flag":5,"nope":"1"}'])assert.deepEqual(parseSkills(bad),{});
// Practice: ten different questions in every style at every difficulty.
for(const kind of Object.keys(modeNames))for(const difficulty of ['easy','medium','hard']){const rounds=drillRounds(data,kind,difficulty,10,seededRandom(kind+difficulty));assert.equal(rounds.length,10,`${kind} ${difficulty}: ${rounds.length}`);assert.ok(rounds.every(r=>r.type===kind));assert.equal(new Set(rounds.map(r=>JSON.stringify([r.metric,r.language?.code,r.target?.id,r.city?.id,r.countries.map(c=>c.id).sort(),r.cities?.map(c=>c.id).sort()]))).size,10,`${kind} repeats`)}
console.log('PASS learning: facts for 89 countries, strengths from recent answers, ten different practice questions in all 13 styles.');
