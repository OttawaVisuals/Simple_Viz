import type {Difficulty,Result,Round} from './game';
/** A finished ten-question run packed into a link, so a friend gets the same questions and a score to beat.
 * Everything sits after the # in the address, which browsers never send to the server. No names, no stored data. */
export type Mark='full'|'part'|'miss';
export type Run={kind:'daily'|'classic';seed:string;difficulty:Difficulty;timed:boolean};
export type Challenge=Run&{scores:number[];marks:Mark[];print:string};
export const RUN_LENGTH=10;
const VERSION='1',LEVELS:Record<string,Difficulty>={e:'easy',m:'medium',h:'hard'},MARKS:Record<string,Mark>={f:'full',p:'part',m:'miss'};
/** Highest possible score for one answer: 100 × 2 for hard, 50 for a streak, 50 for speed. */
const MAX_ANSWER=300;
export const markOf=(r:Result):Mark=>r.correct?'full':r.fraction>0?'part':'miss';
export const sum=(list:number[])=>list.reduce((a,b)=>a+b,0);
/** The text that seeds a run's questions. Daily keeps its original form so past trails replay unchanged. */
export const seedText=(run:Pick<Run,'kind'|'seed'>)=>`atlas-${run.kind}-${run.seed}`;
export const newSeed=()=>Array.from({length:8},()=>Math.floor(Math.random()*36).toString(36)).join('');

/** Short fingerprint of the questions themselves. If the data or generator changes later, an old link no longer matches and is refused rather than compared unfairly. */
export function runPrint(rounds:Round[]):string{
 const text=JSON.stringify(rounds.map(r=>[r.type,r.metric,r.countries.map(c=>c.id),r.target?.id,r.city?.id,r.cities?.map(c=>c.id),r.options,r.choices?.map(c=>c.id),r.answer,r.language?.code,r.tolerance]));
 return textPrint(text)
}
export function textPrint(text:string):string{let h=0x811c9dc5;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);return(h>>>0).toString(36)}
/** Ten answers as text: two digits of points and one letter for right, partly right or missed. */
export const writeAnswers=(scores:number[],marks:Mark[])=>scores.map((n,i)=>n.toString(36).padStart(2,'0')+marks[i][0]).join('');
export function readAnswers(text:string):{scores:number[];marks:Mark[]}|null{
 if(!/^(?:[0-9a-z]{2}[fpm]){10}$/.test(text))return null;
 const answers=text.match(/.{3}/g)!,scores=answers.map(a=>parseInt(a.slice(0,2),36)),marks=answers.map(a=>MARKS[a[2]]);
 return scores.some((n,i)=>n>MAX_ANSWER||(marks[i]==='miss'&&n>0))?null:{scores,marks}
}

export function encodeChallenge(c:Challenge):string{
 return[VERSION,c.kind[0],c.seed,c.difficulty[0],c.timed?'t':'u',writeAnswers(c.scores,c.marks),c.print].join('.')
}
export const challengeUrl=(site:string,c:Challenge)=>`${site}#challenge=${encodeChallenge(c)}`;

/** Returns null when the address has no challenge, 'broken' when it has one that cannot be read. */
export function readChallenge(hash:string):Challenge|'broken'|null{
 if(!hash.startsWith('#challenge='))return null;
 const m=hash.slice(11).match(/^1\.(?:(d)\.(\d{4}-\d{2}-\d{2})|(c)\.([a-z0-9]{8}))\.([emh])\.([tu])\.((?:[0-9a-z]{2}[fpm]){10})\.([a-z0-9]{1,7})$/);
 if(!m)return'broken';
 const answers=readAnswers(m[7]);if(!answers)return'broken';
 const kind=m[1]?'daily':'classic';if(kind==='daily'&&(m[5]!=='m'||m[6]!=='u'))return'broken';
 return{kind,seed:m[2]??m[4],difficulty:LEVELS[m[5]],timed:m[6]==='t',...answers,print:m[8]}
}
