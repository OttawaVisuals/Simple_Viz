import {useCallback,useEffect,useRef,useState,type FormEvent} from "react";
import {randomName,isName,isInitials,cleanInitials,nameText,type PlayerName} from "../lib/player-names";
import type {Mark} from "../lib/challenge";
type Row={rank:number;name:PlayerName;points:number;marks:string};
type Board={day:string;total:number;top:Row[];rank?:number;you?:{name:PlayerName;points:number}};
type Posted={day:string;name:PlayerName;points:number};
export type LeaderboardEntry={points:number;scores:number[];marks:Mark[]};
const API="/api/atlas-scores",MARK_CLASS:Record<string,Mark>={f:"full",p:"part",m:"miss"};
const read=(key:string)=>{try{return JSON.parse(localStorage.getItem(key)||"null")}catch{return null}};
const write=(key:string,value:unknown)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const ordinal=(n:number)=>{const t=n%100;return n.toLocaleString("en-US")+(t>10&&t<14?"th":["th","st","nd","rd"][n%10]??"th")};
/** A random id kept in this browser, so a second run on the same day cannot replace the first. The server only keeps a daily one-way key made from it. */
function playerId():string{
 const saved=read("atlas-player");if(typeof saved==="string"&&/^[a-z0-9-]{16,64}$/.test(saved))return saved;
 const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");write("atlas-player",id);return id
}

/** The day's public board. Loading it sends the score to get a rank; it is only saved when the player presses Post. */
export function Leaderboard({day,label,entry}:{day:string;label:string;entry:LeaderboardEntry|null}){
 const[board,setBoard]=useState<Board|null>(null),[status,setStatus]=useState<"loading"|"ready"|"failed"|"offline">("loading"),[sending,setSending]=useState(false),[problem,setProblem]=useState("");
 // The last name used is offered again. Picked names are the default.
 const[name,setName]=useState<PlayerName>(()=>{const n=read("atlas-name");return isName(n)&&!isInitials(n)?n:randomName()}),[initials,setInitials]=useState(()=>{const n=read("atlas-name");return isInitials(n)?n:""}),[typing,setTyping]=useState(initials!=="");
 const field=useRef<HTMLInputElement>(null),chosen=typing?initials:name,ready=isName(chosen);
 function switchTo(next:boolean){setTyping(next);setProblem("");if(next)setTimeout(()=>field.current?.focus(),0)}
 const[posted,setPosted]=useState<Posted|null>(()=>{const p=read("atlas-posted");return p&&p.day===day&&isName(p.name)&&Number.isInteger(p.points)?p:null});
 const points=posted?.points??entry?.points;
 const load=useCallback(async(alive:()=>boolean=()=>true)=>{
  if(location.protocol==="file:"){setStatus("offline");return}
  setStatus("loading");
  try{const r=await fetch(`${API}?day=${day}${points===undefined?"":`&points=${points}`}`);if(!r.ok)throw new Error();const b=await r.json() as Board;if(alive()){setBoard(b);setStatus("ready")}}
  catch{if(alive())setStatus("failed")}
 },[day,points]);
 useEffect(()=>{let live=true;if(board&&posted)return;void load(()=>live);return()=>{live=false}},[load]);
 async function post(event:FormEvent){
  event.preventDefault();if(!entry||sending||!ready)return;setSending(true);setProblem("");
  try{
   const r=await fetch(API,{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({day,player:playerId(),name:chosen,scores:entry.scores,marks:entry.marks.map(m=>m[0]).join("")})});
   const b=await r.json().catch(()=>null) as (Board&{error?:string})|null;
   if(r.status===422&&b?.error){setProblem(b.error);field.current?.select();return}
   if(!r.ok||!b?.you)throw new Error(b?.error);
   const mine={day,...b.you};write("atlas-name",b.you.name);write("atlas-posted",mine);setBoard(b);setPosted(mine);setStatus("ready");
  }catch(e){setProblem((e instanceof Error&&e.message.endsWith(".")?e.message:"Could not post your score.")+" Please try again later.")}
  finally{setSending(false)}
 }
 const mineAt=posted&&board?board.top.findIndex(r=>r.points===posted.points&&r.name===posted.name):-1;
 return <section className="leaderboard" aria-label={`Leaderboard for ${label}`}>
  <h3>Leaderboard <span>{label}</span></h3>
  {status==="offline"&&<p>The leaderboard works on madeclear.ca, not in a saved copy of this page.</p>}
  {status==="loading"&&!board&&<p role="status">Loading the leaderboard…</p>}
  {status==="failed"&&<p role="status">The leaderboard isn’t available right now. <button type="button" className="text-button" onClick={()=>void load()}>Try again</button></p>}
  {status==="ready"&&board&&<>
   {posted&&board.rank?<p className="board-you" role="status">You are <strong>{ordinal(board.rank)}</strong> of {board.total.toLocaleString("en-US")} as {nameText(posted.name)}.</p>
    :entry?<div className="board-post">
     <p>{board.total?<>Your {entry.points.toLocaleString("en-US")} pts would be <strong>{ordinal(board.rank??1)}</strong> of {(board.total+1).toLocaleString("en-US")}.</>:"Nobody has posted a score for this trail yet. Be the first."}</p>
     <form className="board-actions" onSubmit={e=>void post(e)}>
      {typing?<label>Post as <input ref={field} className="board-initials" aria-label="Three initials" aria-describedby="board-note" value={initials} placeholder="ABC" disabled={sending} autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={e=>{setInitials(cleanInitials(e.target.value));setProblem("")}}/></label>:<span>Post as <strong>{nameText(name)}</strong></span>}
      <button type="submit" className="primary" disabled={sending||!ready}>{sending?"Posting…":"Post score"}</button>
      {!typing&&<button type="button" className="pill" disabled={sending} onClick={()=>setName(randomName())}>Another name</button>}
      <button type="button" className="pill" disabled={sending} onClick={()=>switchTo(!typing)}>{typing?"Use a picked name":"Use initials"}</button>
     </form>
     <p className="board-note" id="board-note">{typing?"Three letters. They will be public, and don’t have to be yours.":"Posting is optional and public. This name is picked for you, so nothing personal is shown."} <a href="../about.html#atlas-leaderboard-privacy">What is stored</a>.</p>
     {problem&&<p role="alert">{problem}</p>}
    </div>
    :<p>{board.total?"Finish today’s trail to post your score.":"Nobody has posted a score for this trail yet. Finish it to be the first."}</p>}
   {board.top.length>0&&<ol className="board-rows">{board.top.map((r,i)=><li key={i} className={i===mineAt?"mine":""}><span className="board-rank">{r.rank}</span><span className="board-name">{nameText(r.name)}{i===mineAt&&<em>You</em>}</span><span className="board-marks" aria-hidden="true">{[...r.marks].map((m,j)=><i key={j} className={MARK_CLASS[m]}/>)}</span><b>{r.points.toLocaleString("en-US")}</b></li>)}</ol>}
   {board.total>board.top.length&&<p className="board-note">Showing the top {board.top.length} of {board.total.toLocaleString("en-US")}.</p>}
  </>}
 </section>
}
