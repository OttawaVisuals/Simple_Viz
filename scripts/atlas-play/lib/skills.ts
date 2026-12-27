import {generateRound,modeNames} from './game.ts';
import type {Dataset,Difficulty,Kind,Random,Round} from './game';
/** How the last answers in each question style went, newest last: "1101" is three right out of four. Only recent answers count, so practice shows. */
export type Skills=Partial<Record<Kind,string>>;
export const RECENT=20,ENOUGH=3;
const kinds=Object.keys(modeNames) as Kind[];
export function parseSkills(saved:string|null):Skills{
 let value:unknown=null;try{value=JSON.parse(saved||'null')}catch{}
 if(!value||typeof value!=='object')return{};return Object.fromEntries(kinds.filter(k=>/^[01]{1,20}$/.test(String((value as Skills)[k]))).map(k=>[k,(value as Skills)[k]]))
}
export const addAnswer=(s:Skills,kind:Kind,correct:boolean):Skills=>({...s,[kind]:((s[kind]??'')+(correct?'1':'0')).slice(-RECENT)});
export type Rating={kind:Kind;name:string;correct:number;total:number};
/** Styles with enough answers to judge, best first. */
export function ratings(s:Skills):Rating[]{
 return kinds.map(kind=>{const a=s[kind]??'';return{kind,name:modeNames[kind],correct:[...a].filter(x=>x==='1').length,total:a.length}}).filter(r=>r.total>=ENOUGH).sort((a,b)=>b.correct/b.total-a.correct/a.total||b.total-a.total)
}
export const unrated=(s:Skills)=>kinds.filter(k=>(s[k]?.length??0)<ENOUGH).map(k=>modeNames[k]);
const everything=(r:Round)=>[r.metric,r.language?.code,r.target?.id,r.city?.id,...r.countries.map(c=>c.id).sort(),...(r.cities??[]).map(c=>c.id).sort()].join();
/** The same for any two questions that ask the same thing, whatever the order of the answers. */
export const questionKey=(r:Round)=>r.type+','+everything(r);
const subject=(r:Round)=>r.language?.code??r.target?.id??r.city?.id??everything(r);
/** `count` questions in one style. Each is about something new where possible; hard language questions cover only five languages, so there a language can return with other countries. */
export function drillRounds(data:Dataset,kind:Kind,difficulty:Difficulty,count=10,rng:Random=Math.random):Round[]{
 const rounds:Round[]=[],seen=new Set<string>();
 for(const key of [subject,everything]){for(let i=0;i<200&&rounds.length<count;i++){const r=generateRound(data,'all',undefined,false,kind,{difficulty,rng});if(seen.has(key(r))||seen.has(everything(r)))continue;seen.add(key(r)).add(everything(r));rounds.push(r)}}
 return rounds
}
