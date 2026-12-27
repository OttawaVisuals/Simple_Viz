import {dayNumber} from './streak.ts';
import {readAnswers,textPrint,writeAnswers} from './challenge.ts';
import type {Mark} from './challenge';
import type {Passport} from './passport';
/** Everything a player would miss if their browser data were cleared, packed into a link they can keep or open on another device.
 * It sits after the # in the address, which browsers never send to the server. It is a copy, not a sync: adding it never removes anything. */
export type Bests={easy:number;medium:number;hard:number;survival:number};
/** The first daily run of a day, so the other device knows today's trail has been played. */
export type DailyRun={date:string;scores:number[];marks:Mark[]};
export type Progress={stamps:Passport;days:string[];bests:Bests;daily:DailyRun|null};
const VERSION='1',EMPTY='-',LONG_GAP=35,MAX_BEST=1e7;
/** Days are written as three base-36 digits, which covers 1973 to 2097. */
const fits=(n:number)=>n>=1296&&n<=46655;
const dayKey=(n:number)=>new Date(n*86400000).toISOString().slice(0,10);
const pack=(n:number)=>n.toString(36);

function packStamps(p:Passport){
 const byDay=new Map<number,string[]>();for(const[id,day]of Object.entries(p)){const n=dayNumber(day);if(fits(n))byDay.set(n,[...byDay.get(n)??[],id])}
 return[...byDay].sort((a,b)=>a[0]-b[0]).map(([n,ids])=>pack(n)+ids.sort().join('')).join('')
}
/** The first day, then the gap to each next one. */
function packDays(days:string[]){
 const list=[...new Set(days.map(dayNumber))].filter(fits).sort((a,b)=>a-b);
 return list.map((n,i)=>{if(!i)return pack(n);const gap=n-list[i-1];return gap<LONG_GAP?pack(gap):'z'+pack(gap).padStart(3,'0')}).join('')
}
export function encodeProgress(p:Progress):string{
 const bests=[p.bests.easy,p.bests.medium,p.bests.hard,p.bests.survival].map(n=>pack(Math.max(0,Math.min(MAX_BEST,Math.round(n)))));
 const daily=p.daily&&fits(dayNumber(p.daily.date))?pack(dayNumber(p.daily.date))+writeAnswers(p.daily.scores,p.daily.marks):'';
 const text=[VERSION,packStamps(p.stamps)||EMPTY,packDays(p.days)||EMPTY,...bests,daily||EMPTY].join('.');
 return`${text}.${textPrint(text)}`
}
export const progressUrl=(site:string,p:Progress)=>`${site}#progress=${encodeProgress(p)}`;
export const isEmpty=(p:Progress)=>!Object.keys(p.stamps).length&&!p.days.length&&!p.daily&&!Object.values(p.bests).some(Boolean);

/** Returns null when the address has no progress, 'broken' when it was cut short or changed. */
export function readProgress(hash:string):Progress|'broken'|null{
 if(!hash.startsWith('#progress='))return null;
 const text=hash.slice(10),m=text.match(/^1\.(-|(?:[0-9a-z]{3}(?:[A-Z]{3})+)+)\.(-|[0-9a-z]{3,})\.([0-9a-z]{1,5})\.([0-9a-z]{1,5})\.([0-9a-z]{1,5})\.([0-9a-z]{1,5})\.(-|[0-9a-z]{33})\.([0-9a-z]{1,7})$/);
 if(!m||textPrint(text.slice(0,text.lastIndexOf('.')))!==m[8])return'broken';
 const stamps:Passport={},days:string[]=[],number=(s:string)=>parseInt(s,36);
 if(m[1]!==EMPTY)for(const[,day,ids]of m[1].matchAll(/([0-9a-z]{3})((?:[A-Z]{3})+)/g)){if(!fits(number(day)))return'broken';for(const id of ids.match(/.{3}/g)!)stamps[id]=dayKey(number(day))}
 if(m[2]!==EMPTY){let n=number(m[2].slice(0,3));if(!fits(n))return'broken';days.push(dayKey(n));
  for(let i=3;i<m[2].length;){const long=m[2][i]==='z',gap=number(long?m[2].slice(i+1,i+4):m[2][i]);if(!(gap>0)||!fits(n+=gap))return'broken';days.push(dayKey(n));i+=long?4:1}}
 let daily:DailyRun|null=null;
 if(m[7]!==EMPTY){const answers=readAnswers(m[7].slice(3)),n=number(m[7].slice(0,3));if(!answers||!fits(n))return'broken';daily={date:dayKey(n),...answers}}
 const[easy,medium,hard,survival]=m.slice(3,7).map(number);
 return{stamps,days,bests:{easy,medium,hard,survival},daily}
}
/** Joins two sets of progress and loses nothing: earliest stamp dates, every day played, the higher best scores.
 * For the daily trail the later day counts, and on the same day the run already on this device. */
export function mergeProgress(here:Progress,link:Progress):Progress{
 const stamps={...link.stamps};for(const[id,day]of Object.entries(here.stamps))if(!stamps[id]||day<stamps[id])stamps[id]=day;
 const best=(k:keyof Bests)=>Math.max(here.bests[k],link.bests[k]);
 return{stamps,days:[...new Set([...here.days,...link.days])].sort(),bests:{easy:best('easy'),medium:best('medium'),hard:best('hard'),survival:best('survival')},
  daily:link.daily&&(!here.daily||link.daily.date>here.daily.date)?link.daily:here.daily}
}
