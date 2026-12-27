import {modeNames,shuffle} from './game.ts';
import {languageEntries} from './languages.ts';
import {questionTitle} from './presentation.ts';
import {questionKey} from './skills.ts';
import type {City,Country,Dataset,Difficulty,Random,Round} from './game';
/** Missed questions come back 1, 3 and 7 days later. Three right answers in a row clear one; a miss starts it over. */
export const GAPS=[1,3,7],MOST=60;
/** A question with ids in place of countries, cities and language figures, which are looked up again from the current data. */
type SavedRound=Omit<Round,'countries'|'target'|'city'|'cities'|'language'>&{countries:string[];target?:string;city?:string;cities?:string[];language?:string};
export type Review={key:string;round:SavedRound;level:Difficulty;step:number;due:string};
const levels=['easy','medium','hard'];

export const daysAfter=(day:string,n:number)=>{const[y,m,d]=day.split('-').map(Number);return new Date(Date.UTC(y,m-1,d+n)).toISOString().slice(0,10)};
export function saveRound(r:Round):SavedRound{return{...r,countries:r.countries.map(c=>c.id),target:r.target?.id,city:r.city?.id,cities:r.cities?.map(c=>c.id),language:r.language?.code}}
/** Null when the saved question no longer fits the data, for example because a country or city was removed. */
export function loadRound(data:Dataset,s:SavedRound):Round|null{
 try{
  const find=<T extends{id:string}>(list:T[],id:string)=>{const x=list.find(c=>c.id===id);if(!x)throw new Error(id);return x};
  const country=(id:string)=>find<Country>(data.countries,id),city=(id:string)=>find<City>(data.globalCities.some(c=>c.id===id)?data.globalCities:data.cities,id);
  if(!Object.hasOwn(modeNames,s.type)||!data.metrics[s.metric])return null;
  const{target,city:one,cities,language,...rest}=s,r:Round={...rest,countries:s.countries.map(country)};
  if(target)r.target=country(target);if(one)r.city=city(one);if(cities)r.cities=cities.map(city);
  if(language){const l=languageEntries.find(l=>l.code===language)!;r.language={code:l.code,name:l.name,values:Object.fromEntries(s.countries.map(id=>{const{speakers,share,population}=find(l.countries,id);return[id,{speakers,share,population}]}))}}
  const answers=r.choices??r.options??r.countries;if(r.answer!==undefined&&!answers[r.answer])return null;
  return questionTitle(r)?r:null
 }catch{return null}
}
/** The same question with its answers in another order, so a remembered position doesn't help. */
export function reorder(r:Round,rng:Random=Math.random):Round{
 const swap=<T,>(list:T[])=>{const order=shuffle(list.map((_,i)=>i),rng);return{list:order.map(i=>list[i]),answer:r.answer===undefined?undefined:order.indexOf(r.answer)}};
 if(r.choices){const s=swap(r.choices);return{...r,choices:s.list,answer:s.answer}}
 if(r.type==='gap'){const s=swap(r.options!);return{...r,options:s.list,answer:s.answer}}
 if(['compare','history','exception','languages'].includes(r.type)){const s=swap(r.countries),next:Round={...r,countries:s.list};if(s.answer!==undefined)next.answer=s.answer;return next}
 return r
}
export function parseReviews(saved:string|null,data:Dataset):Review[]{
 let value:unknown=null;try{value=JSON.parse(saved||'null')}catch{}if(!Array.isArray(value))return[];
 return (value as Review[]).filter(x=>x&&typeof x.key==='string'&&levels.includes(x.level)&&Number.isInteger(x.step)&&x.step>=0&&x.step<GAPS.length&&/^\d{4}-\d{2}-\d{2}$/.test(x.due)&&x.round&&loadRound(data,x.round)).slice(-MOST)
}
/** Adds a missed question, or starts it over if it is already waiting. A full list lets go of the oldest question. */
export const addMiss=(list:Review[],r:Round,level:Difficulty,today:string):Review[]=>{const key=questionKey(r);return[...list.filter(x=>x.key!==key),{key,round:saveRound(r),level,step:0,due:daysAfter(today,GAPS[0])}].slice(-MOST)};
export function addReview(list:Review[],r:Round,correct:boolean,today:string):Review[]{
 const key=questionKey(r);return list.flatMap(x=>{if(x.key!==key)return[x];const step=correct?x.step+1:0;return step>=GAPS.length?[]:[{...x,step,due:daysAfter(today,GAPS[step])}]})
}
export const isWaiting=(list:Review[],r:Round)=>{const key=questionKey(r);return list.some(x=>x.key===key)};
/** Questions whose day has come, longest waiting first. */
export const dueReviews=(list:Review[],today:string)=>list.filter(x=>x.due<=today).sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:0);
/** The next day something comes back, and how many do. */
export function nextReview(list:Review[],today:string):{day:string;count:number}|null{const later=list.filter(x=>x.due>today).map(x=>x.due).sort();return later.length?{day:later[0],count:later.filter(d=>d===later[0]).length}:null}
