import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {formatEstimate,generateRound,normalizeDataset,seededRandom} from '../lib/game.ts';
import {runPrint} from '../lib/challenge.ts';
import {FIRST_STYLES,PLANS,planRun} from '../lib/plan.ts';
const load=()=>normalizeDataset(JSON.parse(readFileSync(new URL('../public/data/countries.json',import.meta.url),'utf8'))),data=load(),other=load();
// A first game: ten familiar questions, no statistics beyond population and land area, no country twice.
const counts={};
for(let i=0;i<400;i++){const r={kind:'classic',seed:'first'+String(i).padStart(3,'0'),difficulty:'easy',timed:false},run=planRun(data,r,'first'),used=run.flatMap(q=>q.target?[q.target.id]:q.countries.map(c=>c.id));
 assert.equal(run.length,10);assert.equal(run[0].type,'compare');assert.equal(new Set(used).size,used.length,`${r.seed} repeats a country`);
 run.forEach((q,n)=>{assert.ok(FIRST_STYLES.includes(q.type),q.type);if(q.type==='compare')assert.ok(['population','area'].includes(q.metric),q.metric);if(n)assert.notEqual(q.type,run[n-1].type);counts[q.type]=(counts[q.type]??0)+1});
 // A friend's link holds only the seed, and must find its way back to these questions.
 if(i<40){const print=runPrint(run);assert.equal(PLANS.find(p=>runPrint(planRun(other,r,p))===print),'first')}}
for(const t of FIRST_STYLES)assert.ok(counts[t]>=400*2,`${t}: ${counts[t]}`);
// Slider numbers: no finer than the slider's steps, and plain ends.
const shown=(v,m,end)=>formatEstimate(v,m,end);
assert.deepEqual([shown(5,'happiness'),shown(5.3,'happiness'),shown(0,'happiness',true),shown(10,'happiness',true)],['5.0 / 10','5.3 / 10','0 / 10','10 / 10']);
assert.deepEqual([shown(.5,'hdi'),shown(0,'hdi',true),shown(1,'hdi',true),shown(50,'forest'),shown(100,'internet',true)],['0.50','0','1','50%','100%']);
assert.deepEqual([shown(65.5,'life'),shown(40,'life',true),shown(2750,'calories'),shown(4500,'calories',true),shown(170.5,'heightMale')],['65.5 yrs','40 yrs','2,750 kcal / day','4,500 kcal / day','170.5 cm']);
for(let i=0;i<300;i++){const r=generateRound(data,'all',undefined,false,'estimate',{difficulty:'easy',rng:seededRandom('slider'+i)}),{min,max,step}=r.estimateRange;
 for(const end of [min,max])assert.equal(parseFloat(shown(end,r.metric,true).replace(',','')),end,r.metric);
 for(const v of [min+step,min+7*step])assert.ok(Math.abs(parseFloat(shown(v,r.metric).replace(',',''))-v)<1e-9,`${r.metric} hides a step`)}
console.log(`PASS first game: 400 runs of familiar questions, no country twice, links replay them. Slider numbers match their steps. ${JSON.stringify(counts)}`);
