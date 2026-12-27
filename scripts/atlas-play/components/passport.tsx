import {useMemo,useRef,useState} from "react";
import {ArrowLeft,ArrowRight,Check} from "lucide-react";
import {CountryFlag} from "./country-flag";
import {worldUrl} from "../assets";
import {REGIONS,mapPoint,mapWindows,type Passport} from "../lib/passport";
import type {Country,Dataset} from "../lib/game";
import {CountryPage} from "./country-page";
import {badges,newBadges} from "../lib/badges";
import {BadgeNews,BadgeRings} from "./badges";
const dateText=(day:string)=>new Date(day+"T12:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});

/** The row on the start screen. */
export function PassportRow({countries,passport,onOpen}:{countries:Country[];passport:Passport;onOpen:()=>void}){
 const total=countries.length,count=countries.filter(c=>passport[c.id]).length;
 return <section className="passport-row" aria-label="Passport">
  <strong>Passport</strong>
  <div><p>{count?`${count} of ${total} countries stamped.`:`Correct answers stamp countries. Can you collect all ${total}?`}</p><div className="passport-bar" aria-hidden="true"><i style={{width:`${count/total*100}%`}}/></div></div>
  <button type="button" className="pill" onClick={onOpen}>Open passport <ArrowRight size={15}/></button>
 </section>
}
/** Countries stamped for the first time in the run just finished. */
export function NewStamps({countries,passport,ids,count,onOpen}:{countries:Country[];passport:Passport;ids:string[];count:number;onOpen:()=>void}){
 return <section className="new-stamps" aria-label="New passport stamps">
  <h3>{ids.length?`${ids.length} new passport stamp${ids.length===1?"":"s"}`:"No new passport stamps"}</h3>
  <BadgeNews list={newBadges(countries,passport,ids)}/>
  {ids.length>0&&<ul>{ids.map(id=><li key={id}><CountryFlag code={id}/>{countries.find(c=>c.id===id)?.name}</li>)}</ul>}
  <button type="button" className="pill" onClick={onOpen}>Open passport · {count} of {countries.length} <ArrowRight size={15}/></button>
 </section>
}

export function PassportView({data,countries,passport,onBack,onHunt,onRegion,onSave}:{data:Dataset;countries:Country[];passport:Passport;onBack:()=>void;onHunt:()=>void;onRegion:(region:string)=>void;onSave:(()=>void)|null}){
 const[region,setRegion]=useState("World"),[missing,setMissing]=useState(false),[picked,setPicked]=useState<Country|null>(null),[open,setOpen]=useState<Country|null>(null);
 const sorted=useMemo(()=>[...countries].sort((a,b)=>a.name.localeCompare(b.name)),[countries]);
 const total=countries.length,count=countries.filter(c=>passport[c.id]).length,view=mapWindows[region],unit=view[2]/720;
 const inRegion=(name:string)=>sorted.filter(c=>c.region===name),shown=region==="World"?REGIONS:[region];
 function choose(name:string){setRegion(name);if(picked&&name!=="World"&&picked.region!==name)setPicked(null)}
 const map=useRef<HTMLDivElement>(null),point=picked&&mapPoint(picked);
 /** From a list: a stamped country opens its page. A missing one is shown on the map, bringing the map back if it has scrolled away. */
 function find(c:Country){setPicked(c);if(passport[c.id]){setOpen(c);return}map.current?.scrollIntoView({block:"nearest",behavior:"instant"})}
 return <section className="passport" aria-label="Passport">
  <button type="button" className="text-button passport-back" onClick={onBack}><ArrowLeft size={16}/> Back</button>
  <h1>Your passport</h1>
  <p className="passport-count"><strong>{count}</strong> of {total} countries stamped{count===total?". You have collected the whole world.":""}</p>
  {count<total&&<div className="passport-hunt"><button type="button" className="primary" onClick={onHunt}>Hunt for missing countries <ArrowRight size={17}/></button><p>{total-count>=10?"Ten questions, each about a country you haven’t stamped.":total-count===1?"One question about the last country you need.":`${total-count} questions, one for each country you still need.`}</p></div>}
  {onSave&&<div className="passport-save"><button type="button" className="pill" onClick={onSave}>Save or move my progress</button></div>}
  <BadgeRings list={badges(countries,passport)} chosen={region} onChoose={choose}/>
  {region!=="World"&&<div className="passport-region-play"><button type="button" className="pill" onClick={()=>onRegion(region)}>Play ten questions about {region==="Americas"?"the Americas":region} <ArrowRight size={15}/></button></div>}
  <div className="passport-map" ref={map}>
   <svg viewBox={view.join(" ")} role="img" aria-label={`Map of ${region==="World"?"the world":region}. Stamped countries are filled in. The lists below hold the same information.`}>
    <image href={worldUrl} width="720" height="360"/>
    {countries.map(c=><path key={c.id} d={c.worldPath} className={passport[c.id]?"stamped":"open"} strokeWidth={.5*unit} onClick={()=>setPicked(c)}/>)}
    {point&&<circle cx={point[0]} cy={point[1]} r={13*unit} strokeWidth={2.5*unit}/>}
   </svg>
   <p role="status">{picked?<><CountryFlag code={picked.id}/><strong>{picked.name}</strong> {passport[picked.id]?`stamped ${dateText(passport[picked.id])}`:"not stamped yet"}{passport[picked.id]&&<button type="button" className="text-button" onClick={()=>setOpen(picked)}>See facts</button>}</>:"Pick a country on the map or in the lists. Stamped ones open a page of facts."}</p>
  </div>
  <button type="button" className="pill passport-filter" aria-pressed={missing} onClick={()=>setMissing(v=>!v)}>Show only missing countries</button>
  {shown.map(name=>{const all=inRegion(name),have=all.filter(c=>passport[c.id]).length,list=missing?all.filter(c=>!passport[c.id]):all;return <section key={name} className="passport-region">
   <h2>{name} <span>{have} of {all.length}</span></h2>
   {list.length?<ul>{list.map(c=><li key={c.id}><button type="button" className={passport[c.id]?"stamped":"open"} aria-pressed={picked?.id===c.id} onClick={()=>find(c)}><CountryFlag code={c.id}/><span>{c.name}</span>{passport[c.id]?<Check size={16} role="img" aria-label="stamped"/>:<span className="day-text">not stamped</span>}</button></li>)}</ul>:<p>Nothing missing here.</p>}
  </section>})}
  {open&&<CountryPage data={data} country={open} stamped={dateText(passport[open.id])} onClose={()=>setOpen(null)}/>}
  <p className="start-note">A correct answer in any mode stamps the country it was about. Podium and city questions can stamp up to three at once. The passport is saved in this browser only, unless you make a link with “Save or move my progress”.</p>
 </section>
}
