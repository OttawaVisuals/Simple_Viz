import {capitalOf,formatValue,normalizeDataset} from './game.ts';
import type {Country,Dataset,Metric} from './game';
/** The facts on a country's page, all from the data the questions use. */
export const FACTS:Metric[]=['population','area','density','life','gdp','happiness','internet','forest','renewable','co2'];
/** "Stands out for" uses only measures that are neutral to be highest or lowest in. */
const STANDOUT:Metric[]=['population','area','density','forest','renewable','cattle','co2'];
/** Countries the quiz never asks for a capital, because one name would not be a fair answer. Their page can explain. */
const CAPITALS:Record<string,string>={AUS:'Canberra',ZAF:'Pretoria (government), Cape Town (parliament) and Bloemfontein (appeal court)',LKA:'Sri Jayawardenepura Kotte, next to Colombo',TZA:'Dodoma',CIV:'Yamoussoukro',BOL:'Sucre (constitutional), with the government in La Paz'};
export type Fact={metric:Metric;label:string;value:string;year:string;rank:number;of:number};
/** Place from the highest value, shared by equal values, among quiz countries with data. */
function factFor(data:Dataset,c:Country,metric:Metric):Fact|null{
 const value=c[metric];if(value==null)return null;const values=data.countries.map(x=>x[metric]).filter(v=>v!=null).map(Number),source=data.metrics[metric];
 return{metric,label:source.label,value:formatValue(Number(value),metric),year:source.year,rank:values.filter(v=>v>Number(value)).length+1,of:values.length}
}
const place=(n:number)=>n===1?'':`${n}${n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]??'th'} `;
export function countryFacts(data:Dataset,c:Country){
 normalizeDataset(data);const cities=data.globalCities.filter(x=>x.country===c.id).sort((a,b)=>b.population-a.population);
 const standouts=STANDOUT.map(m=>factFor(data,c,m)).filter(f=>f!==null).map(f=>{const last=data.countries.filter(x=>x[f.metric]!=null&&Number(x[f.metric])<Number(c[f.metric])).length+1;return{f,high:f.rank<=last,edge:Math.min(f.rank,last)}}).filter(x=>x.edge<=12).sort((a,b)=>a.edge-b.edge).slice(0,2)
  .map(({f,high,edge})=>{const text=`${place(edge)}${high?'highest':'lowest'} ${f.label.replace(/^[A-Z](?![A-Z]|O₂)/,x=>x.toLowerCase())}`;return`${text[0].toUpperCase()+text.slice(1)} of ${f.of} countries`});
 return{capital:capitalOf(data,c.id)?.name??CAPITALS[c.id]??null,largestCity:cities[0]?.name??null,facts:FACTS.map(m=>factFor(data,c,m)).filter(f=>f!==null),standouts,sources:[...new Set(FACTS.map(m=>data.metrics[m].source.replace(/ · derived$/,'')))]}
}
