import {dayNumber} from './streak.ts';
import {isName} from './player-names.ts';
import type {PlayerName} from './player-names';
/** Scores this browser has posted to the leaderboard, kept for two weeks to show the week's total and yesterday's result. */
export type Post={day:string;name:PlayerName;points:number};
const KEEP=14,dayKey=(n:number)=>new Date(n*86400000).toISOString().slice(0,10);
const isPost=(p:unknown):p is Post=>{const q=p as Post;return!!q&&typeof q==='object'&&/^\d{4}-\d{2}-\d{2}$/.test(String(q.day))&&isName(q.name)&&Number.isInteger(q.points)&&q.points>=0};
/** `latest` is the single post older versions of the page kept. */
export function parsePosts(saved:string|null,latest:string|null=null):Post[]{
 const parse=(s:string|null):unknown=>{try{return JSON.parse(s||'null')}catch{return null}},list=parse(saved),posts=[...(Array.isArray(list)?list:[]),parse(latest)].filter(isPost);
 return posts.filter((p,i)=>posts.findIndex(q=>q.day===p.day)===i).map(({day,name,points})=>({day,name,points})).sort((a,b)=>a.day<b.day?-1:1)
}
export const addPost=(posts:Post[],post:Post):Post[]=>parsePosts(JSON.stringify([...posts.filter(p=>p.day!==post.day),post])).filter(p=>dayNumber(post.day)-dayNumber(p.day)<KEEP);
/** The Monday of a day's week. The server uses the same rule. */
export const weekStart=(day:string)=>{const n=dayNumber(day);return dayKey(n-(n+3)%7)};
export const dayBefore=(day:string)=>dayKey(dayNumber(day)-1);
export function weekOf(posts:Post[],day:string):{points:number;days:number;name:PlayerName}|null{
 const week=posts.filter(p=>weekStart(p.day)===weekStart(day));return week.length?{points:week.reduce((n,p)=>n+p.points,0),days:week.length,name:week.at(-1)!.name}:null
}
