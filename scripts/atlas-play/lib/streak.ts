/** Day streak for the daily trail. Days are local dates written YYYY-MM-DD.
 * One missed day between two played days is forgiven; two missed days in a row end the streak.
 * A forgiven day never adds to the count: the streak is the number of days actually played. */
const MAX_GAP=2;
const isDay=(d:unknown):d is string=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d);
/** Whole days since 1970, via UTC so clock changes cannot shift a date. */
export function dayNumber(key:string){const[y,m,d]=key.split('-').map(Number);return Math.round(Date.UTC(y,m-1,d)/86400000)}

/** Reads the saved list. Players from before streaks only have their latest daily result, so that day seeds it. */
export function parseDays(saved:string|null,latest?:string|null):string[]{
 let days:unknown=[];try{days=JSON.parse(saved||'[]')}catch{}
 return[...new Set([...(Array.isArray(days)?days:[]),latest].filter(isDay))].sort();
}
export const addDay=(days:string[],key:string):string[]=>[...new Set([...days,key])].sort();

export type Streak={current:number;longest:number;playedToday:boolean;missedYesterday:boolean};
export function dayStreak(days:string[],today:string):Streak{
 const now=dayNumber(today),played=days.map(dayNumber).filter(n=>n<=now);
 let run=0,longest=0;
 played.forEach((n,i)=>{run=i&&n-played[i-1]<=MAX_GAP?run+1:1;longest=Math.max(longest,run)});
 const since=played.length?now-played[played.length-1]:Infinity,current=since<=MAX_GAP?run:0;
 return{current,longest,playedToday:since===0,missedYesterday:since===MAX_GAP};
}

export type StripDay={weekday:string;state:'played'|'forgiven'|'open'|'empty'};
/** The last seven days, ending today. 'open' is today before it is played. */
export function lastWeek(days:string[],today:string):StripDay[]{
 const now=dayNumber(today),played=new Set(days.map(dayNumber));
 return Array.from({length:7},(_,i)=>{const n=now-6+i;
  const state=played.has(n)?'played':n===now?'open':played.has(n-1)&&(played.has(n+1)||n+1===now)?'forgiven':'empty';
  return{weekday:'SMTWTFS'[new Date(n*86400000).getUTCDay()],state}});
}
