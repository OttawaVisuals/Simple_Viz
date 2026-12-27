import {useEffect,useState} from "react";
import {nameText,type PlayerName} from "../lib/player-names";
import {dayBefore,weekOf,weekStart,type Post} from "../lib/posts";
type Row={rank:number;name:PlayerName;points:number;days:number};
type Week={week:string;total:number;top:Row[];rank?:number};
const API="/api/atlas-scores",number=(n:number)=>n.toLocaleString("en-US"),dayCount=(n:number)=>`${n} day${n===1?"":"s"}`;
export const ordinal=(n:number)=>{const t=n%100;return number(n)+(t>10&&t<14?"th":["th","st","nd","rd"][n%10]??"th")};
const dateText=(day:string)=>new Date(day+"T12:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"});

/** Posted daily scores added up from Monday to Sunday. */
export function WeekBoard({day,posts}:{day:string;posts:Post[]}){
 const[board,setBoard]=useState<Week|null>(null),[failed,setFailed]=useState(false),[turn,setTurn]=useState(0),mine=weekOf(posts,day),points=mine?.points;
 useEffect(()=>{let live=true;setFailed(false);fetch(`${API}?day=${day}&span=week${points===undefined?"":`&points=${points}`}`).then(r=>{if(!r.ok)throw new Error();return r.json() as Promise<Week>}).then(b=>{if(live)setBoard(b)}).catch(()=>{if(live)setFailed(true)});return()=>{live=false}},[day,points,turn]);
 if(failed)return <p role="status">The weekly board isn’t available right now. <button type="button" className="text-button" onClick={()=>setTurn(t=>t+1)}>Try again</button></p>;
 if(!board)return <p role="status">Loading the week…</p>;
 const sunday=new Date(Date.parse(weekStart(day))+6*864e5).toISOString().slice(0,10),mineAt=mine?board.top.findIndex(r=>r.points===mine.points&&r.name===mine.name):-1;
 return <>
  {mine&&board.rank?<p className="board-you" role="status">You are <strong>{ordinal(board.rank)}</strong> of {number(board.total)} this week, with {number(mine.points)} pts from {dayCount(mine.days)}.</p>
   :<p>{board.total?"Post a daily score to join this week’s board.":"Nobody has posted a score this week yet."}</p>}
  {board.top.length>0&&<ol className="board-rows">{board.top.map((r,i)=><li key={i} className={i===mineAt?"mine":""}><span className="board-rank">{r.rank}</span><span className="board-name">{nameText(r.name)}{i===mineAt&&<em>You</em>}</span><span className="board-days">{dayCount(r.days)}</span><b>{number(r.points)}</b></li>)}</ol>}
  <p className="board-note">Every daily score you post is added up, {dateText(weekStart(day))} to {dateText(sunday)}. A new week starts each Monday.</p>
 </>
}

const finished:Record<string,string>={};
/** Where yesterday's posted score ended up. Shown only to players who posted one, and silent if the board can't be reached. */
export function YesterdayResult({today,posts}:{today:string;posts:Post[]}){
 const post=posts.find(p=>p.day===dayBefore(today)),[text,setText]=useState(post?finished[post.day]??"":"");
 useEffect(()=>{if(!post||text||location.protocol==="file:")return;let live=true;
  fetch(`${API}?day=${post.day}&points=${post.points}`).then(r=>{if(!r.ok)throw new Error();return r.json() as Promise<{total:number;rank:number}>}).then(b=>{if(!b.total||!b.rank)return;finished[post.day]=`${ordinal(b.rank)} of ${number(b.total)}`;if(live)setText(finished[post.day])}).catch(()=>{});return()=>{live=false}},[post?.day]);
 return post&&text?<p className="yesterday" role="status">Yesterday you came <strong>{text}</strong> as {nameText(post.name)}, with {number(post.points)} pts.</p>:null
}
