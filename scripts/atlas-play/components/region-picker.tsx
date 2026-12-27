import {Check} from "lucide-react";
import {WORLD,badges} from "../lib/badges";
import type {Passport} from "../lib/passport";
import type {Country} from "../lib/game";
/** On the start screen: ten questions about one region. */
export function RegionPicker({countries,passport,onPlay}:{countries:Country[];passport:Passport;onPlay:(region:string)=>void}){
 return <details className="custom-game region-picker"><summary>Play one region</summary>
  <p>Ten questions that stay in one region. Every second one is about a country you haven’t stamped, while there are any. The numbers show how many you have stamped.</p>
  <div className="region-pills">{badges(countries,passport).filter(b=>b.name!==WORLD).map(b=><button type="button" key={b.name} className="pill" onClick={()=>onPlay(b.name)}>{b.earned&&<Check size={15} aria-hidden="true"/>}{b.name}<small>{b.have} of {b.total}</small></button>)}</div>
 </details>
}
