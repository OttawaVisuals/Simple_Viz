import {generateRound,seededRandom,shuffle,trailTypes} from './game.ts';
import {RUN_LENGTH,seedText} from './challenge.ts';
import type {Dataset,Difficulty,Kind,Random,Round} from './game';
import type {Run} from './challenge';
/** "Find the country" joined the mix on this day. Earlier daily trails, and Classic links sent before it, keep their original questions. */
export const FIND_FROM='2026-12-31';
export const stylesBefore=()=>trailTypes('all').filter(t=>t!=='find');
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
/** Daily, Classic and challenge runs come from a seed, so the same ten questions can be replayed from a link. `old` rebuilds a Classic run from before the map question. */
export function planRun(data:Dataset,r:Run,old=false):Round[]{
 const rng=seededRandom(seedText(r)),styles=old||(r.kind==='daily'&&r.seed<FIND_FROM)?stylesBefore():trailTypes('all'),queue:Kind[]=[],rounds:Round[]=[];
 for(let n=1;n<=RUN_LENGTH;n++)rounds.push(mixedRound(data,queue,n,rounds.at(-1)?.type,r.difficulty,rng,styles));return rounds
}
