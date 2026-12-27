import {REGIONS} from './passport.ts';
import type {Passport} from './passport';
import type {Country} from './game';
/** A badge is earned when every quiz country in a region has a stamp. Worked out from the passport, so nothing extra is saved. */
export type Badge={name:string;have:number;total:number;earned:boolean};
export const WORLD='World';
export function badges(countries:Country[],passport:Passport):Badge[]{
 return[WORLD,...REGIONS].map(name=>{const all=countries.filter(c=>name===WORLD||c.region===name),have=all.filter(c=>passport[c.id]).length;return{name,have,total:all.length,earned:all.length>0&&have===all.length}})
}
/** Badges completed by the given new stamps. The passport already includes them. */
export function newBadges(countries:Country[],passport:Passport,fresh:string[]):Badge[]{
 const regions=new Set(countries.filter(c=>fresh.includes(c.id)).map(c=>c.region));
 return badges(countries,passport).filter(b=>b.earned&&(regions.has(b.name)||(b.name===WORLD&&regions.size>0)))
}
