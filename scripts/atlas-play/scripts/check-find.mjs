import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generateRound,grade,normalizeDataset,roundAbout,scoreAnswer,seededRandom,explanation,trailTypes} from '../lib/game.ts';
import {runPrint} from '../lib/challenge.ts';
import {countryDistance,countryRings,findBounds,findFraction,findTolerance} from '../lib/find-country.ts';
import {FIND_FROM,planRun} from '../lib/plan.ts';
import {questionTitle} from '../lib/presentation.ts';
const data=normalizeDataset(JSON.parse(readFileSync(new URL('../public/data/countries.json',import.meta.url),'utf8'))),get=id=>data.countries.find(c=>c.id===id),at=(lon,lat)=>[(lon+180)*2,(90-lat)*2];
// Real places. Distances are to the simplified map, so they are checked loosely.
for(const[id,lon,lat]of [['KEN',37,0],['FRA',2.5,47],['RUS',90,60],['RUS',-175,66],['SVN',14.8,46.1],['USA',-150,65],['USA',-98,39],['IDN',113,-1],['NZL',171,-43],['NZL',176,-39],['AUS',134,-25],['FJI',178,-17.8],['CHL',-70.5,-33],['BEL',4.6,50.7],['ZAF',24,-30]])assert.equal(countryDistance(get(id),at(lon,lat)),0,`${id} at ${lon}, ${lat}`);
for(const[id,lon,lat,low,high]of [['FRA',-0.13,51.5,90,190],['ESP',-7.6,33.6,230,360],['BEL',7.6,51.96,80,190],['FJI',-178,-17.8,40,260],['RUS',-168.5,65.6,0,120],['KEN',-60,-10,9000,12000],['ISL',-22,60,300,480]]){const km=countryDistance(get(id),at(lon,lat));assert.ok(km>=low&&km<=high,`${id}: ${Math.round(km)} km`)}
assert.ok(countryDistance(get('ZAF'),at(28.2,-29.5))>0,'Lesotho is not South Africa');
for(const c of data.countries){const tolerance=findTolerance(c),r=roundAbout(data,c.id,undefined,{});assert.equal(tolerance,c.area<120000?150:50);assert.ok(countryRings(c).length&&r.target?.id===c.id||r.countries[0]?.id===c.id);
 assert.ok(countryDistance(c,at(...c.location))<=tolerance+400,c.id);const b=findBounds(c);assert.ok(b.width<360&&b.height<200&&b.width>0,c.id);
 // Scores: full inside, never rising with distance, at most half once outside the range, nothing far away.
 let last=1;const[x,y]=countryRings(c).sort((a,b)=>b.length-a.length)[0][0];assert.equal(findFraction(c,tolerance,[x,y]),1,c.id);
 assert.equal(findFraction(c,tolerance,[(x+360)%720,y>180?y-150:y+150]),0,c.id)}
const kenya=get('KEN');let last=1;for(let lon=37;lon<70;lon+=.5){const f=findFraction(kenya,50,at(lon,1));assert.ok(f<=last+1e-9&&(f===1||f<=.5));last=f}assert.equal(last,0);
assert.ok(findBounds(get('FRA')).width<40&&findBounds(get('USA')).width>180&&findBounds(get('FJI')).width<10,'Zoom fits the mainland');
const seen={easy:new Set(),medium:new Set(),hard:new Set()};
for(const difficulty of Object.keys(seen))for(let i=0;i<1500;i++){const r=generateRound(data,'all',undefined,false,'find',{difficulty,rng:seededRandom(difficulty+i)});seen[difficulty].add(r.target.id);const pin=at(...r.target.location),far=[pin[0],pin[1]>180?20:340];
 assert.equal(grade(r,null,[],{pin}),scoreAnswer(r,null,[],{pin}).fraction===1);assert.ok(!grade(r,null,[],{pin:far}));assert.ok(questionTitle(r).startsWith('Where is ')&&!/undefined|NaN/.test(explanation(r,{pin})+explanation(r,{pin:far})))}
assert.equal(seen.medium.size,89);assert.ok(seen.easy.has('BRA')&&!seen.easy.has('SVN')&&seen.hard.has('SVN')&&!seen.hard.has('BRA'));
assert.equal(questionTitle({type:'find',target:get('USA'),countries:[]}),'Where is the United States?');
// Runs from before the map question keep their ten questions, recorded on 28 December 2026 from the version without it.
const gold={"2026-12-20":"ldmhbm","2026-12-27":"3wlke7","2026-12-28":"1o9h8dm","a1b2c3d4 easy":"1yn5k7a","zz90kk12 easy":"11au1h","00000000 easy":"1lykehk","a1b2c3d4 medium":"myotkb","zz90kk12 medium":"102iefw","00000000 medium":"1uuuvn9","a1b2c3d4 hard":"ioogwd","zz90kk12 hard":"6rfb47","00000000 hard":"1ccp93q"};
for(const[key,print]of Object.entries(gold)){const[seed,difficulty]=key.split(' '),r=difficulty?{kind:'classic',seed,difficulty,timed:false}:{kind:'daily',seed,difficulty:'medium',timed:false};assert.equal(runPrint(planRun(data,r,difficulty?'before-map':'now')),print,key);if(difficulty)assert.notEqual(runPrint(planRun(data,r)),print)}
assert.ok(trailTypes('all').includes('find'));let days=0,asked=0;const start=Date.parse(FIND_FROM);for(let i=0;i<60;i++){const seed=new Date(start+i*864e5).toISOString().slice(0,10),types=planRun(data,{kind:'daily',seed,difficulty:'medium',timed:false}).map(r=>r.type);assert.equal(types.length,10);types.forEach((t,n)=>n&&assert.notEqual(t,types[n-1]));days++;if(types.includes('find'))asked++}
assert.ok(asked>days*.45,`Asked on ${asked} of ${days} days`);
console.log(`PASS find the country: 89 countries, scores, both map edges, old links unchanged. Asked on ${asked} of the first ${days} daily trails.`);
