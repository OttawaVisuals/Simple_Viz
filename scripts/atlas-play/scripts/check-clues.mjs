import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {awardPoints,clueLabels,explanation,generateRound,normalizeDataset,scoreAnswer,seededRandom} from '../lib/game.ts';
import {HINTS,HINT_WORTH,OPEN_CLUES,askable,clueText,cluesFor,hintsUsed,tellsApart} from '../lib/clues.ts';
import {runPrint} from '../lib/challenge.ts';
import {CLUES_FROM,PLANS,planRun} from '../lib/plan.ts';
import {loadRound,saveRound} from '../lib/review.ts';
import {trailTotal} from '../../../functions/api/atlas-scores.js';
const data=normalizeDataset(JSON.parse(readFileSync(new URL('../public/data/countries.json',import.meta.url),'utf8')));
// Every country has five different clues with real values and places.
for(const c of data.countries){const clues=cluesFor(data,c);assert.equal(clues.length,5,c.id);assert.equal(new Set(clues.map(x=>x.metric)).size,5,c.id);assert.equal(clues[0].metric,'population');assert.equal(clues[4].metric,'schooling');assert.ok(c.schooling>0&&c.schooling<16,c.id);
 for(const x of clues){assert.ok(clueLabels[x.metric]&&!/null|NaN|undefined/.test(clueText(c,x)),`${c.id} ${x.metric}`);assert.ok(x.rank>=1&&x.rank<=x.of)}}
// Schooling is a clue only. As a quiz measure it would change every seeded run.
assert.ok(!('schooling' in data.metrics)&&data.clueSources.schooling.url.startsWith('https://ourworldindata.org/'));
let apart=0,all=0;
for(const difficulty of ['easy','medium','hard'])for(let i=0;i<300;i++){
 const r=generateRound(data,'all',undefined,false,'clues',{difficulty,rng:seededRandom(difficulty+i)}),wrong=(r.answer+1)%6;
 assert.equal(new Set(r.choices.map(c=>c.id)).size,6);assert.equal(r.choices[r.answer].id,r.target.id);assert.ok(askable(r.target,difficulty),r.target.id);
 for(const c of r.choices)if(c.id!==r.target.id){all++;if(tellsApart(data.countries.find(x=>x.id===c.id),r.target,difficulty))apart++}
 // Hints lower a right answer and never rescue a wrong one.
 for(let h=0;h<=HINTS.length;h++){const s=scoreAnswer(r,null,[],{choice:r.answer,hints:h});assert.deepEqual([s.fraction,s.correct],[HINT_WORTH[h],true]);assert.equal(scoreAnswer(r,null,[],{choice:wrong,hints:h}).fraction,0);assert.equal(/hint/.test(explanation(r,{choice:r.answer,hints:h})),h>0)}
 assert.deepEqual(loadRound(data,saveRound(r)).clues,r.clues,'Comes back in review with its clues')}
assert.ok(apart/all>.99,`${apart} of ${all} options can be told apart`);
assert.deepEqual([undefined,-1,2.7,9,'x'].map(hints=>hintsUsed({hints})),[0,0,2,3,0]);assert.ok(OPEN_CLUES===3&&HINT_WORTH.length===HINTS.length+1);
// The leaderboard accepts a right answer with every hint used.
const least=awardPoints({fraction:HINT_WORTH.at(-1),correct:true},'medium',0).total;assert.equal(least,60);assert.equal(trailTotal([least,...Array(9).fill(0)],'fmmmmmmmmm'),60);assert.equal(trailTotal([least-1,...Array(9).fill(0)],'fmmmmmmmmm'),null);
// Runs made before this question existed, recorded on 30 December 2026 from the published version.
const gold={"2026-12-30":"vv00lr","2026-12-31":"7nhg9f","2027-01-02":"1oa02xu","a1b2c3d4 easy":"sv3i8s","a1b2c3d4 medium":"1o1qhwn","a1b2c3d4 hard":"r5yz4p","zz90kk12 easy":"jtdhj6","zz90kk12 medium":"125p0nf","zz90kk12 hard":"uz0vjd","a1b2c3d4 first":"vntpwt","zz90kk12 first":"14mx70p"};
for(const[key,print]of Object.entries(gold)){const[seed,level]=key.split(' '),r=level?{kind:'classic',seed,difficulty:level==='first'?'easy':level,timed:false}:{kind:'daily',seed,difficulty:'medium',timed:false};
 if(!level)assert.equal(runPrint(planRun(data,r)),print,key);else assert.equal(PLANS.find(p=>runPrint(planRun(data,r,p))===print),level==='first'?'first':'before-clues',key)}
let asked=0;for(let i=0;i<60;i++){const seed=new Date(Date.parse(CLUES_FROM)+i*864e5).toISOString().slice(0,10);if(planRun(data,{kind:'daily',seed,difficulty:'medium',timed:false}).some(r=>r.type==='clues'))asked++}
assert.ok(asked>25,`Asked on ${asked} of 60 days`);
console.log(`PASS mystery country: clues for ${data.countries.length} countries, all with years of schooling, hints lower the points, old links and daily trails unchanged. Asked on ${asked} of the first 60 daily trails.`);
