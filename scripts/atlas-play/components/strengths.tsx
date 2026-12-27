import {ArrowRight} from "lucide-react";
import {ENOUGH,RECENT,ratings,unrated,type Skills} from "../lib/skills";
import type {Kind} from "../lib/game";
/** How each question style has been going, and a practice run on the weakest. */
export function Strengths({skills,onPractise}:{skills:Skills;onPractise:(kind:Kind)=>void}){
 const list=ratings(skills),missing=unrated(skills),weakest=list.at(-1);
 if(!Object.keys(skills).length)return null;
 return <section className="strengths" aria-label="Your strengths"><h2>Your strengths</h2>
  {weakest?<>
   <p>{list.length>1?<>Best at <strong>{list[0].name}</strong>. Hardest for you: <strong>{weakest.name}</strong>.</>:<>So far: <strong>{weakest.name}</strong>.</>}</p>
   <details><summary>See every style</summary><ol>{list.map(r=><li key={r.kind}><span>{r.name}</span><i aria-hidden="true"><b style={{width:`${r.correct/r.total*100}%`}}/></i><span>{r.correct} of {r.total}</span></li>)}</ol>
   <p className="start-note">Counts your last {RECENT} answers in each style, once you have {ENOUGH}. Second tries don’t count.{missing.length>0?` Not rated yet: ${missing.join(", ")}.`:""}</p></details>
   <button type="button" className="primary" onClick={()=>onPractise(weakest.kind)}>Practise {weakest.name} <ArrowRight size={17}/></button>
  </>:<p>Answer a few more questions to see what you’re best at.</p>}
 </section>
}
