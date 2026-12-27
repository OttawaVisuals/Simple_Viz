import {useEffect,useMemo,useRef} from "react";
import {CountryFlag} from "./country-flag";
import {countryFacts} from "../lib/facts";
import type {Country,Dataset} from "../lib/game";
/** Facts about a stamped country. */
export function CountryPage({data,country,stamped,onClose}:{data:Dataset;country:Country;stamped:string;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),f=useMemo(()=>countryFacts(data,country),[data,country]);
 useEffect(()=>{const d=dialog.current!;if(!d.open)d.showModal();d.scrollTop=0;return()=>d.close()},[]);
 return <dialog ref={dialog} className="quit-dialog country-page" aria-labelledby="country-title" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
  <div>
   <div className="country-head"><CountryFlag code={country.id}/><div><h2 id="country-title">{country.name}</h2><p>{country.region} · stamped {stamped}</p></div><svg viewBox="0 0 300 230" aria-hidden="true"><path d={country.shape}/></svg></div>
   {(f.capital||f.largestCity)&&<p className="country-cities">{f.capital&&f.capital===f.largestCity?<>Capital and largest city: <strong>{f.capital}</strong></>:<>{f.capital&&<>Capital: <strong>{f.capital}</strong>. </>}{f.largestCity&&<>Largest city: <strong>{f.largestCity}</strong></>}</>}</p>}
   {f.standouts.length>0&&<><h3>Stands out for</h3><ul>{f.standouts.map(s=><li key={s}>{s}</li>)}</ul></>}
   <table><caption>Place counts from the highest value, among the quiz countries with data.</caption><thead><tr><th scope="col">Measure</th><th scope="col">Value</th><th scope="col">Place</th></tr></thead><tbody>{f.facts.map(x=><tr key={x.metric}><th scope="row">{x.label}</th><td>{x.value}</td><td>{x.rank} of {x.of}</td></tr>)}</tbody></table>
   <p className="save-note">Sources: {f.sources.join(", ")}. Years are listed under “The data”.</p>
   <div className="quit-actions"><button type="button" className="primary" onClick={onClose}>Close</button></div>
  </div>
 </dialog>
}
