import {formatValue,relativeGap} from './game.ts';
import type {Country,Dataset,Difficulty,Metric} from './game';
/** The quiz measures, and average years of schooling, which only this question uses. */
export type ClueMetric=Metric|'schooling';
/** One statistic about the mystery country, with its place from the highest among the quiz countries that have it. */
export type Clue={metric:ClueMetric;rank:number;of:number};
/** What a right answer is worth after 0, 1, 2 or 3 hints. */
export const HINT_WORTH=[1,.8,.6,.4];
export const HINTS=['two more numbers','its region and borders','its outline'];
/** Shown from the start: how many statistics. The other two are the first hint. */
export const OPEN_CLUES=3;
export const hintsUsed=(a:{hints?:number})=>Math.max(0,Math.min(HINTS.length,Math.floor(Number(a.hints)||0)));
/** Measures it is neutral to be highest or lowest in. The country's most unusual one is the third clue. */
const TELLING:Metric[]=['density','forest','renewable','cattle','co2','calories'];
function clue(data:Dataset,c:Country,metric:ClueMetric):Clue|null{
 if(c[metric]==null)return null;const v=Number(c[metric]),values=data.countries.map(x=>x[metric]).filter(x=>x!=null).map(Number);
 return{metric,rank:values.filter(x=>x>v).length+1,of:values.length}
}
/** Population, income and the country's most unusual figure, then land area and years of schooling. */
export function cluesFor(data:Dataset,c:Country):Clue[]{
 const get=(m:ClueMetric)=>clue(data,c,m),telling=TELLING.map(get).filter(x=>x!==null).sort((a,b)=>Math.min(a.rank,a.of-a.rank+1)/a.of-Math.min(b.rank,b.of-b.rank+1)/b.of)[0];
 return[get('population'),get('gdp')??get('hdi'),telling,get('area'),get('schooling')].filter(x=>x!=null)
}
/** Countries it is fair to ask about: well-populated ones on easy, all of them on hard. */
export const askable=(c:Country,difficulty:Difficulty)=>c.population>=(difficulty==='easy'?3e7:difficulty==='medium'?5e6:0);
/** False when two countries look the same in the first two clues, so the numbers could not tell them apart. */
export function tellsApart(a:Country,b:Country,difficulty:Difficulty){
 const need=difficulty==='easy'?.4:difficulty==='medium'?.25:.12;
 return relativeGap(a.population,b.population)>=need||(a.gdp!=null&&b.gdp!=null&&relativeGap(a.gdp,b.gdp)>=need)
}
export const place=(n:number)=>`${n}${n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]??'th'}`;
export const clueText=(c:Country,x:Clue)=>x.metric==='schooling'?`${c.schooling.toFixed(1)} years`:formatValue(Number(c[x.metric]),x.metric);
export const bordersText=(c:Country)=>c.borders.length?`Land borders: ${c.borders.length}`:'No land borders';
