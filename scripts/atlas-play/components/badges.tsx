import {Check} from "lucide-react";
import {WORLD,type Badge} from "../lib/badges";
const ROUND=2*Math.PI*21;
/** One ring per region: it fills as countries are stamped and becomes a badge when complete. Choosing one shows that part of the world. */
export function BadgeRings({list,chosen,onChoose}:{list:Badge[];chosen:string;onChoose:(name:string)=>void}){
 return <div className="badge-rings" role="group" aria-label="Region badges. Choose one to see that part of the world">{list.map(b=><button type="button" key={b.name} className={b.earned?"earned":""} aria-pressed={chosen===b.name} onClick={()=>onChoose(b.name)} aria-label={`${b.name}: ${b.have} of ${b.total} stamped${b.earned?", badge earned":""}`}>
  <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" className="ring"/>{b.have>0&&<circle cx="24" cy="24" r="21" className="fill" strokeDasharray={`${ROUND*b.have/b.total} ${ROUND}`} transform="rotate(-90 24 24)"/>}{b.earned?<Check x="13" y="13" width="22" height="22"/>:<text x="24" y="29" textAnchor="middle">{b.have}</text>}</svg>
  <span>{b.name}<small>{b.have} of {b.total}</small></span></button>)}</div>
}
export function BadgeNews({list}:{list:Badge[]}){
 return list.length?<p className="badge-news">{list.map(b=><strong key={b.name}>{b.name===WORLD?`World badge earned: all ${b.total} countries stamped.`:`${b.name} badge earned: all ${b.total} countries stamped.`} </strong>)}</p>:null
}
