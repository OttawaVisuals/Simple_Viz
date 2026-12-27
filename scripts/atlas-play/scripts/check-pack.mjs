import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {packCities,unpackCities} from '../lib/city-pack.js';
import {generateRound,normalizeDataset,seededRandom} from '../lib/game.ts';
import {runPrint} from '../lib/challenge.ts';
const load=()=>JSON.parse(readFileSync(new URL('../public/data/countries.json',import.meta.url),'utf8')),raw=load(),cities=unpackCities(JSON.parse(JSON.stringify(packCities(raw.globalCities))));
assert.equal(cities.length,raw.globalCities.length);
cities.forEach((c,i)=>{const o=raw.globalCities[i];assert.ok(Math.abs(c.lon-o.lon)<=.00051&&Math.abs(c.lat-o.lat)<=.00051,o.name);assert.deepEqual({...c,lon:0,lat:0},{...o,lon:0,lat:0})});
// Shared links and daily trails must ask the same questions with the packed cities.
const run=(data,difficulty,seed)=>{const rng=seededRandom(seed);let previous;return runPrint(Array.from({length:10},()=>{const r=generateRound(data,'all',previous,false,undefined,{difficulty,rng,mixed:true});previous=r.type;return r}))};
const a=normalizeDataset(load()),b=normalizeDataset({...load(),globalCities:cities});
for(const difficulty of ['easy','medium','hard'])for(let i=0;i<60;i++)assert.equal(run(a,difficulty,'pack'+i),run(b,difficulty,'pack'+i));
const flags=JSON.parse(readFileSync(new URL('../public/data/flags.json',import.meta.url),'utf8'));
for(const code of new Set(cities.map(c=>c.country)))assert.match(flags[code]??'',/^(<svg .*<\/svg>|data:image\/webp;base64,[\w+/=]+)$/s,code);
console.log(`PASS packed data: ${cities.length} cities unchanged, same questions in 180 runs, a flag for every country.`);
