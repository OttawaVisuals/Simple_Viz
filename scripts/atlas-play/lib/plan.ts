import {generateRound,seededRandom,shuffle,trailTypes} from './game.ts';
import {RUN_LENGTH,seedText} from './challenge.ts';
import type {Dataset,Difficulty,Kind,Random,Round} from './game';
import type {Run} from './challenge';
/** "Find the country" joined the mix on this day. Earlier daily trails, and Classic links sent before it, keep their original questions. */
export const FIND_FROM='2026-12-31';
/** "Which country is this?" joins on this day. Publish it earlier, or move this date. */
export const CLUES_FROM='2027-01-04';
const without=(...left:Kind[])=>trailTypes('all').filter(t=>!left.includes(t));
/** The styles a run chose from when it was made. */
const stylesFor=(r:Run,plan:Plan)=>plan==='before-map'||(r.kind==='daily'&&r.seed<FIND_FROM)?without('find','clues'):plan==='before-clues'||(r.kind==='daily'&&r.seed<CLUES_FROM)?without('clues'):trailTypes('all');
/** Each style once before any repeats, and never the same style twice in a row. */
export function nextType(queue:Kind[],types:Kind[],previous:Kind|undefined,rng:Random):Kind{
 if(!queue.length)queue.push(...shuffle(types,rng));
 if(queue[0]===previous&&queue.length>1)[queue[0],queue[1]]=[queue[1],queue[0]];
 return queue.shift()!
}
/** Question n of a mixed run. Every run opens with a familiar head-to-head, so the first question is never an obscure one. */
export function mixedRound(data:Dataset,queue:Kind[],n:number,previous:Kind|undefined,difficulty:Difficulty,rng:Random=Math.random,styles:Kind[]=trailTypes('all')):Round{
 if(n===1)return generateRound(data,rng()<.5?'population':'area',undefined,false,'compare',{difficulty,rng});
 return generateRound(data,'all',previous,false,nextType(queue,styles,previous,rng),{difficulty,rng,mixed:true})
}
/** How a seed becomes questions. A link doesn't say which was used, so an opened one is tried with each until its fingerprint matches. */
export type Plan='now'|'before-clues'|'before-map'|'first';
/** 'first' leads because it is quick to work out: the others prepare every statistics question, which can take a second or more. */
export const PLANS:Plan[]=['first','now','before-clues','before-map'];
/** What a new player already knows something about. The statistics come from their second game on. */
export const FIRST_STYLES:Kind[]=['compare','flag','capital','find'];
/** Someone's first game: familiar styles, only population and land area to compare, and no country twice. */
function firstRun(data:Dataset,r:Run):Round[]{
 const rng=seededRandom(seedText(r)),queue:Kind[]=[],rounds:Round[]=[],used=new Set<string>();
 const about=(q:Round)=>q.target?[q.target.id]:q.countries.map(c=>c.id);
 while(rounds.length<RUN_LENGTH){
  const type=rounds.length?nextType(queue,FIRST_STYLES,rounds.at(-1)!.type,rng):'compare';let q:Round,tries=0;
  do q=generateRound(data,type!=='compare'?'all':rng()<.5?'population':'area',undefined,false,type,{difficulty:r.difficulty,rng});while(about(q).some(id=>used.has(id))&&++tries<40);
  about(q).forEach(id=>used.add(id));rounds.push(q)
 }
 return rounds
}
/** Daily, Classic and challenge runs come from a seed, so the same ten questions can be replayed from a link. 'before-clues' and 'before-map' rebuild Classic runs from before the statistics clues and the map question. */
export function planRun(data:Dataset,r:Run,plan:Plan='now'):Round[]{
 if(plan==='first')return firstRun(data,r);
 const rng=seededRandom(seedText(r)),styles=stylesFor(r,plan),queue:Kind[]=[],rounds:Round[]=[];
 for(let n=1;n<=RUN_LENGTH;n++)rounds.push(mixedRound(data,queue,n,rounds.at(-1)?.type,r.difficulty,rng,styles));return rounds
}
