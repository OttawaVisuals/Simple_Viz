import {growth} from './game.ts';
import type {Country,Round} from './game';
/** The passport: a correct answer stamps the countries that question was about. Stamps are kept even if the run is not finished. */
export type Passport=Record<string,string>;
export const REGIONS=['Africa','Americas','Asia','Europe','Oceania'];

/** Countries a correct answer stamps. Most questions stamp one; questions that need several countries stamp each of them.
 * Cities can be in places outside the quiz countries, which have no page in the passport. */
export function stampsFor(r:Round,quiz:ReadonlySet<string>):string[]{
 const most=(value:(c:Country)=>number)=>[...r.countries].sort((a,b)=>value(b)-value(a))[0].id;
 const ids=r.type==='compare'?[most(c=>Number(c[r.metric]))]
  :r.type==='history'?[most(growth)]
  :r.type==='languages'?[r.countries[r.answer!].id]
  :r.type==='topfive'?r.cities!.map(c=>c.country)
  :r.type==='pin'?[r.city!.country]
  :r.type==='rank'||r.type==='gap'||r.type==='estimate'?r.countries.map(c=>c.id)
  :[r.target!.id];
 return[...new Set(ids)].filter(id=>quiz.has(id))
}
/** Reads the saved stamps (country → date first stamped), dropping anything damaged. */
export function parsePassport(saved:string|null):Passport{
 let value:unknown=null;try{value=JSON.parse(saved||'null')}catch{}
 if(!value||typeof value!=='object'||Array.isArray(value))return{};
 return Object.fromEntries(Object.entries(value).filter(([id,day])=>/^[A-Z]{3}$/.test(id)&&typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)))
}
/** Adds stamps without changing the date of ones already there. */
export const addStamps=(p:Passport,ids:string[],day:string):Passport=>({...Object.fromEntries(ids.map(id=>[id,day])),...p});

/** Map windows on the 720 × 360 world map (2 units per degree): left, top, width, height. All share one shape so the page does not jump. */
export type Window=[number,number,number,number];
const box=(x:number,y:number,w:number):Window=>[x,y,w,w*300/720];
export const mapWindows:Record<string,Window>={World:box(0,14,720),Africa:box(217,102,362),Americas:box(0,44,600),Asia:box(372,62,340),Europe:box(278,34,196),Oceania:box(484,176,236)};
export const mapPoint=(c:Country):[number,number]=>[(c.location[0]+180)*2,(90-c.location[1])*2];
