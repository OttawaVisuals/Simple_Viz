import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {generateRound,normalizeDataset,seededRandom} from '../lib/game.ts';
import {encodeChallenge,challengeUrl,readChallenge,runPrint,seedText,newSeed,sum} from '../lib/challenge.ts';
const marks=['full','part','miss','full','full','miss','part','full','full','miss'];
const base={kind:'classic',seed:'a1b2c3d4',difficulty:'hard',timed:true,scores:[250,93,0,200,260,0,7,200,300,0],marks,print:'1abc9z'};
const daily={...base,kind:'daily',seed:'2026-12-27',difficulty:'medium',timed:false};
for(const c of [base,daily])assert.deepEqual(readChallenge('#challenge='+encodeChallenge(c)),c,'Round trip');
assert.ok(challengeUrl('https://madeclear.ca/visualizations/atlas-play',base).length<130,'Link stays short');
assert.equal(sum(base.scores),1310);
assert.equal(readChallenge(''),null);assert.equal(readChallenge('#page-feedback'),null);
const code=encodeChallenge(base);
for(const bad of ['',code.slice(0,-12),code+'<b>',code.replace('1.c','2.c'),code.replace('a1b2c3d4','A1B2C3D4'),code.replace('00m','01m'),code.replace('8cf','zzf'),encodeChallenge({...daily,timed:true})])assert.equal(readChallenge('#challenge='+bad),'broken',bad);
for(let i=0;i<200;i++)assert.match(newSeed(),/^[a-z0-9]{8}$/);
assert.equal(seedText(daily),'atlas-daily-2026-12-27','Daily trails keep their original seed');
// The same seed gives the same questions, also after other rounds were generated; other seeds give others.
const load=async()=>normalizeDataset(JSON.parse(await readFile(new URL('../public/data/countries.json',import.meta.url),'utf8')));
const make=(data,seed,difficulty)=>{const rng=seededRandom(seed);let previous;return Array.from({length:10},()=>{const r=generateRound(data,'all',previous,false,undefined,{difficulty,rng,mixed:true});previous=r.type;return r})};
const [one,two]=await Promise.all([load(),load()]);
make(two,'warm-up','easy');
const prints=new Set();
for(const difficulty of ['easy','medium','hard'])for(let i=0;i<8;i++){const seed='atlas-classic-check'+i,a=runPrint(make(one,seed,difficulty));assert.equal(a,runPrint(make(two,seed,difficulty)),'Two players get the same questions');assert.match(a,/^[a-z0-9]{1,7}$/);prints.add(a)}
assert.equal(prints.size,24,'Different runs have different fingerprints');
// The live site redirects .html addresses. If the page calls one its official address, link readers can loop and show no picture.
const built=readFileSync(new URL('../../../visualizations/atlas-play.html',import.meta.url),'utf8');
assert.ok(built.includes('<meta property="og:url" content="https://madeclear.ca/visualizations/atlas-play">')&&built.includes('<link rel="canonical" href="https://madeclear.ca/visualizations/atlas-play">'),'Official address must be the one without .html');
assert.ok(!built.includes('https://madeclear.ca/visualizations/atlas-play.html'),'Shared links must not use the redirecting address');
console.log('PASS challenge links: round trip, damaged links refused, same questions for both players, fingerprints.');
