import {generateRound,modeNames,normalizeDataset,roundAbout,shuffle} from './game.ts';
import {questionKey} from './skills.ts';
import type {Dataset,Difficulty,Kind,Metric,Random,Round} from './game';
import type {Passport} from './passport';
const views=new WeakMap<Dataset,Map<string,Dataset>>();
/** The same data with only one region's quiz countries and their cities, so every question, wrong answers included, stays in that region. */
export function regionData(data:Dataset,region:string):Dataset{
 normalizeDataset(data);let cache=views.get(data);if(!cache){cache=new Map();views.set(data,cache)}const found=cache.get(region);if(found)return found;
 const countries=data.countries.filter(c=>c.region===region),ids=new Set(countries.map(c=>c.id)),here=(c:{country:string})=>ids.has(c.country);
 const metrics=Object.fromEntries(Object.entries(data.metrics).map(([k,m])=>[k,{...m,coverage:countries.filter(c=>c[k as Metric]!=null).length}])) as Dataset['metrics'];
 const view={...data,countries,metrics,cities:data.cities.filter(here),globalCities:data.globalCities.filter(here)};cache.set(region,view);return view
}
/** "Closest value" is left out: five comparable countries from one region take too long to find on a phone.
 * Oceania has four quiz countries, too few to compare, rank or find neighbours. */
export function regionStyles(data:Dataset,region:string):Kind[]{
 const all=(Object.keys(modeNames) as Kind[]).filter(k=>k!=='insert');
 return regionData(data,region).countries.length>=10?all:all.filter(k=>['gap','pin','estimate','history','flag','capital','whereis','find','clues'].includes(k))
}
/** `count` different questions about one region. Every second one is about a country without a stamp, while there are any, so a run helps to finish the badge. */
export function regionRounds(data:Dataset,region:string,passport:Passport,difficulty:Difficulty,count=10,rng:Random=Math.random):Round[]{
 const here=regionData(data,region),styles=regionStyles(data,region),missing=shuffle(here.countries.filter(c=>!passport[c.id]),rng).slice(0,Math.floor(count/2)),rounds:Round[]=[],seen=new Set<string>();
 let queue:Kind[]=[];
 for(let tries=0;tries<400&&rounds.length<count;tries++){
  const previous=rounds.at(-1)?.type,about=rounds.length%2===1?missing[0]:undefined;let r:Round;
  // Some measures have too few values in a region. Another try picks another measure.
  try{
   if(about)r=roundAbout(here,about.id,previous,{difficulty,rng});
   else if(!rounds.length&&styles.includes('compare'))r=generateRound(here,rng()<.5?'population':'area',undefined,false,'compare',{difficulty,rng});
   else{if(!queue.length)queue=shuffle(styles,rng);r=generateRound(here,'all',previous,false,queue.shift()!,{difficulty,rng})}
  }catch{continue}
  if(r.type===previous||seen.has(questionKey(r)))continue;
  if(about)missing.shift();seen.add(questionKey(r));rounds.push(r)
 }
 return rounds
}
