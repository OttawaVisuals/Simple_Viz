import {LanguageRound,LanguageReveal} from "./language-round";
import {ChoiceRound} from "./choice-round";
import {HeightScale,MetricVisualContext} from "./metric-visuals";
import {isHeightMetric} from "../lib/visual-context";
import {CityRanking} from "./city-ranking";
import {CountryFlag} from "./country-flag";
import {ZoomMap} from "./zoom-map";
import {clampView,fitMapBounds,type MapView} from "../lib/presentation";
import {worldBorders,worldUrl} from "../assets";
import {findBounds} from "../lib/find-country";
"use client";
import {useRef,useState,useEffect,useLayoutEffect} from "react";
import {MapPin,Check,X,ArrowRight} from "lucide-react";
import {ClueRound} from "./clue-round";
import {formatEstimate,formatValue,growth,cityPoint,estimateTolerance,choiceKinds,type Round,type City,type Country,type ExtraAnswer,type Source} from "../lib/game";
export const isExtra=(r:Round)=>!["compare","insert","rank"].includes(r.type);
/** One line of help, only for styles whose title does not already say what to do. */
export function extraHelp(r:Round){switch(r.type){case"languages":return "Count everyone who can use the language, as a first or second language. The largest number of people wins, not the highest share.";case"exception":return "The other three share a land border with it.";case"pin":return `Tap the map. Within ${r.tolerance} km counts as correct, and closer scores more.`;case"find":return `Tap the map. ${r.tolerance===150?"It’s small, so within":"Within"} ${r.tolerance} km counts as correct, and a near miss earns up to half.`;case"estimate":return `Move the slider. Within ${estimateTolerance(r)} counts as correct, and closer scores more.`;case"history":return "Choose the higher percentage growth from 2000 to 2023, not the larger number of people.";default:return""}}
function Outline({c}:{c:Country}){return <svg className="shape" data-region={c.region} viewBox="0 0 300 230" aria-label={`${c.name} outline`} role="img"><path d={c.shape}/></svg>}
export function ExtraRound({round:r,answer:a,onChange,answered,motion=true}:{round:Round;answer:ExtraAnswer;onChange:(a:ExtraAnswer)=>void;answered:boolean;motion?:boolean}){
 const[view,setView]=useState<MapView>([0,0,720,360]);
 useEffect(()=>{setView([0,0,720,360])},[r]);
 useEffect(()=>{if(r.type==='pin'&&answered&&a.pin){const p=cityPoint(r.city!),q=a.pin;setView(fitMapBounds({x:Math.min(p[0],q[0]),y:Math.min(p[1],q[1]),width:Math.abs(p[0]-q[0]),height:Math.abs(p[1]-q[1])}))}},[r,answered]);

 useEffect(()=>{if(r.type==="find"&&answered&&a.pin){const b=findBounds(r.target!,a.pin),room=Math.max(b.width,b.height*2,24)*.25;setView(fitMapBounds({x:b.x-room,y:b.y-room/2,width:b.width+2*room,height:b.height+room}))}},[r,answered]);
 if(r.type==='clues')return <ClueRound round={r} answer={a} onChange={onChange} answered={answered}/>;
 if(choiceKinds.includes(r.type))return <ChoiceRound round={r} answer={a} onChange={onChange} answered={answered}/>;
 if(r.type==="languages")return <LanguageRound round={r} answer={a} onChange={onChange} answered={answered}/>;
 if(r.type==="topfive")return <CityRanking key={r.cities!.map(c=>c.id).join("|")} round={r} answer={a} onChange={onChange} answered={answered} motion={motion}/>;
 if(r.type==="gap"){const[big,small]=r.countries;return <div className="gap-game"><div className="ratio-countries">{[big,small].map((c,k)=><div key={c.id}><Outline c={c}/><strong>{c.name}</strong><span className="ratio-value">{k===1||answered?formatValue(Number(c[r.metric]),r.metric):"?"}</span></div>)}</div><p className="ratio-prompt">{big.name} has <b>?</b>× as much as {small.name}. Which is closest?</p><div className="ratio-options">{r.options!.map((n,i)=><button key={n} className={`extra-option ${a.choice===i?'selected':''} ${answered&&r.answer===i?'correct':''}`} disabled={answered} aria-pressed={a.choice===i} onClick={()=>onChange({choice:i})}>{n}<span>×</span></button>)}</div></div>}
 if(r.type==="exception"||r.type==="history")return <div className={`extra-country-grid ${r.type}`}>{r.countries.map((c,i)=><button className={`country-choice extra-option ${a.choice===i?'selected':''} ${answered&&(r.type==='exception'?r.answer===i:growth(c)===Math.max(...r.countries.map(growth)))?'correct':''}`} key={c.id} disabled={answered} aria-pressed={a.choice===i} onClick={()=>onChange({choice:i})}><span className="choice-number">0{i+1}<span>{c.id}</span></span><Outline c={c}/><span className="country-name">{c.name}</span></button>)}</div>;
 if(r.type==="estimate"){const {min,max,step}=r.estimateRange!,value=a.estimate??Math.round((min+max)/2/step)*step;return <div className="estimate-game">{isHeightMetric(r.metric)?<HeightScale value={value} actual={answered?Number(r.countries[0][r.metric]):undefined} metric={r.metric} motion={motion}/>:<div className="estimate-country"><Outline c={r.countries[0]}/><span>{r.countries[0].name}</span></div>}<output className="estimate-value">{formatEstimate(value,r.metric)}</output><label htmlFor="estimate-slider">Your estimate</label><input id="estimate-slider" type="range" min={min} max={max} step={step} value={value} disabled={answered} aria-valuetext={formatEstimate(value,r.metric)} onChange={e=>onChange({estimate:Number(e.target.value)})}/><div className="range-labels"><span>{formatEstimate(min,r.metric,true)}</span><span>{formatEstimate(max,r.metric,true)}</span></div><p>{a.estimate===undefined?'Move the slider to set your answer.':`Your answer is set. Tolerance: ${estimateTolerance(r)}.`}</p></div>}

 if(r.type==="find"){const c=r.target!,b=findBounds(c);return <div className="pin-game find-game"><ZoomMap view={view} onView={setView} pin={a.pin} onPlace={pin=>{onChange({pin});/* From the whole world, the first tap also zooms in, so the pin can be fine-tuned. */if(view[2]>360)setView(clampView(pin[0]-90,pin[1]-45,180))}} disabled={answered} label={`Place a pin in ${c.name}`}>
  <image href={worldUrl} width="720" height="360"/>
  {/* Hard shows only the faint borders of the picture until the answer. */}
  {(r.difficulty!=="hard"||answered)&&<path d={worldBorders} className="find-borders"/>}
  {answered&&<><path d={c.worldPath} className="find-target"/><text x={Math.max(view[0]+view[2]*.15,Math.min(view[0]+view[2]*.85,b.x+b.width/2))} y={Math.max(view[1]+view[2]/22,b.y-view[2]/80)} textAnchor="middle" fontSize={view[2]/24} strokeWidth={view[2]/160} className="find-name">{c.name}</text></>}
  {a.pin&&<g className="find-pin"><circle cx={a.pin[0]} cy={a.pin[1]} r={view[2]/40} opacity=".25"/><circle cx={a.pin[0]} cy={a.pin[1]} r={view[2]/110} strokeWidth={view[2]/360}/></g>}
 </ZoomMap><p>{answered?"Your pin, and the country highlighted.":a.pin?"Tap again to move your pin.":r.difficulty==="hard"?"The first tap zooms in. On hard, borders are faint.":"The first tap zooms in. Tap again to fine-tune."}</p></div>}
 if(r.type==="pin"){const point=cityPoint(r.city!);return <div className="pin-game"><div className="pin-map-label"><MapPin size={14}/><span><CountryFlag code={r.city!.country}/>{r.city!.countryName}</span></div><ZoomMap view={view} onView={setView} pin={a.pin} onPlace={pin=>onChange({pin})} disabled={answered} label={`Place ${r.city!.name}, ${r.city!.countryName} on the map`} ><defs><pattern id="pin-grid" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M60 0H0V60" fill="none" stroke="#a7b88f" strokeWidth=".5"/></pattern></defs><rect width="720" height="360" fill="url(#pin-grid)" opacity=".5"/><image href={worldUrl} width="720" height="360"/><line x1="0" y1="180" x2="720" y2="180" stroke="#8a9d72" strokeDasharray="4 5" opacity=".5"/>{a.pin&&<g><circle cx={a.pin[0]} cy={a.pin[1]} r={view[2]/72} fill="#d27e46" opacity=".2"/><circle cx={a.pin[0]} cy={a.pin[1]} r={view[2]/180} fill="#ba632e" stroke="#fffdf1" strokeWidth={view[2]/360}/></g>}{answered&&<g><line x1={a.pin![0]} y1={a.pin![1]} x2={point[0]} y2={point[1]} stroke="#486d35" vectorEffect="non-scaling-stroke" strokeDasharray="4 4"/><circle cx={point[0]} cy={point[1]} r={view[2]/144} fill="#355a2a" stroke="#fffdf1" strokeWidth={view[2]/360}/><text x={Math.max(60,Math.min(660,point[0]))} y={point[1]-view[2]/60} textAnchor="middle" fontSize={view[2]/60} fill="#2e5126">{r.city!.name}</text></g>}</ZoomMap><p>{answered?'Orange: your pin · Green: UN urban centroid':a.pin?'Pin placed. Adjust it before checking.':'Use Zoom in, then drag the map to explore. Tap where you think the city is.'}</p><small className="pin-tolerance">{r.difficulty} · accepted within {r.tolerance} km</small></div>}

 return null
}
export function LocatorMap({countries,cities=[],targetId,exceptionId}:{countries:Country[];cities?:City[];targetId?:string;exceptionId?:string}){
 const unique=Array.from(new Map(countries.map(c=>[c.id,c])).values()),colors=['#628946','#cc7b42','#748fb3','#9a7e9d','#8f9c4f'];
 const marks=useRef<SVGGElement>(null),[view,setView]=useState<MapView>([0,0,720,360]);
 const key=unique.map(c=>c.id).join(',')+'|'+cities.map(c=>c.id).join(',');
 useLayoutEffect(()=>{if(marks.current){const box=marks.current.getBBox();if(box.width||box.height)setView(fitMapBounds(box))}},[key]);
 const radius=view[2]/100;
 return <div className="locator"><div className="eyebrow">PLACES IN THIS QUESTION · FIT TO VIEW</div><svg viewBox={view.join(' ')} role="img" aria-label={`Map fitted to: ${[...unique.map(c=>c.name),...cities.map(c=>c.name)].join(', ')}`}><image href={worldUrl} width="720" height="360"/>
 <g ref={marks}>{unique.map((c,i)=><path key={c.id} d={c.worldPath} fill={c.id===exceptionId?'#b5503e':c.id===targetId?'#31553a':colors[i%colors.length]} stroke="#fffdf4" strokeWidth="1.2" vectorEffect="non-scaling-stroke" opacity=".9"><title>{c.name}</title></path>)}{cities.map(c=><circle key={c.id} cx={cityPoint(c)[0]} cy={cityPoint(c)[1]} r="0.01" fill="none"/>)}</g>
 {unique.map((c,i)=><g key={c.id}><circle cx={(c.location[0]+180)*2} cy={(90-c.location[1])*2} r={radius} fill={c.id===exceptionId?'#b5503e':c.id===targetId?'#31553a':colors[i%colors.length]} stroke="#fffdf4" strokeWidth={radius/6}/><text x={(c.location[0]+180)*2} y={(90-c.location[1])*2} textAnchor="middle" dominantBaseline="central" fontSize={radius*1.25} fontWeight="700" fill="#fffdf4">{i+1}</text></g>)}
 {cities.map((c,i)=><g key={c.id}><title>{c.name}, {c.countryName}</title><circle cx={cityPoint(c)[0]} cy={cityPoint(c)[1]} r={radius} fill={colors[i%colors.length]} stroke="#fffdf4" strokeWidth={radius/6}/><text x={cityPoint(c)[0]} y={cityPoint(c)[1]} textAnchor="middle" dominantBaseline="central" fontSize={radius*1.25} fontWeight="700" fill="#fffdf4">{i+1}</text></g>)}</svg>
 <div className="map-legend">{unique.map((c,i)=><span key={c.id}><i style={{background:c.id===exceptionId?'#b5503e':c.id===targetId?'#31553a':colors[i%colors.length]}}/>{i+1}. {c.name}{c.id===targetId?' · target':c.id===exceptionId?' · does not border target':''}</span>)}{cities.map((c,i)=><span key={c.id}><i style={{background:colors[i%colors.length]}}/>{i+1}. {c.name}, <CountryFlag code={c.country}/>{c.countryName}</span>)}</div></div>
}
export function GrowthChart({countries}:{countries:Country[]}){const values=countries.flatMap(c=>c.history.map(p=>p[1]/c.history[0][1]*100)),min=Math.max(0,Math.floor(Math.min(...values,100)/10)*10-10),max=Math.ceil(Math.max(...values)/10)*10+10;const y=(n:number)=>180-(n-min)/(max-min)*140;return <div className="growth-chart"><svg viewBox="0 0 380 225" role="img" aria-label="Actual annual population growth indexed to 2000 equals 100"><text x="40" y="15" fontSize="8" fill="#71895b">POPULATION INDEX · 2000 = 100</text>{[min,100,max].filter((n,i,a)=>a.indexOf(n)===i).map(n=><g key={n}><line x1="40" x2="330" y1={y(n)} y2={y(n)} stroke="#cbd9b9" strokeDasharray="3 4"/><text x="32" y={y(n)+3} textAnchor="end" fontSize="8" fill="#7d9168">{n}</text></g>)}{countries.map((c,i)=><path className="growth-line" key={c.id} d={c.history.map(([year,value],j)=>`${j?'L':'M'}${40+(year-2000)/23*290},${y(value/c.history[0][1]*100)}`).join(' ')} fill="none" stroke={i?'#c47b44':'#638d43'} strokeWidth="2.5" strokeLinecap="round"/>)}<text x="40" y="201" fontSize="9" fill="#7d9168">2000</text><text x="330" y="201" textAnchor="end" fontSize="9" fill="#7d9168">2023</text></svg><div className="growth-legend">{countries.map((c,i)=><span key={c.id}><i style={{background:i?'#c47b44':'#638d43'}}/>{c.name}: {growth(c).toFixed(1)}%</span>)}</div></div>}
/** Everything behind the answer: charts, map, method and source. Shown folded under "See the data". */
export function RevealDetails({round:r,answer:a,motion=true,source,onSources}:{round:Round;answer:ExtraAnswer;motion?:boolean;source:Source;onSources:()=>void}){
 const all=[...r.countries,...(r.target?[r.target]:[])],sorted=[...all].sort((x,y)=>Number(y[r.metric])-Number(x[r.metric])),bars=["compare","insert","rank"].includes(r.type);
 return <div className="reveal-details">
  {r.type==='languages'&&<LanguageReveal round={r}/>}
  {bars&&<><div className="reveal-chart" aria-label="Values, highest first">{sorted.map(c=><div className="chart-row" key={c.id}><span>{c.name}</span><div className="bar-track"><div style={{width:`${Number(c[r.metric])/Number(sorted[0][r.metric])*100}%`}}/></div><b>{formatValue(Number(c[r.metric]),r.metric)}</b></div>)}</div><small className="chart-note">Bars start at zero.{r.metric==="happiness"?" Survey estimates; gaps can be uncertain.":""}</small></>}
  {r.type==='history'&&<GrowthChart countries={r.countries}/>}
  <MetricVisualContext round={r} motion={motion}/>
  {r.gapScore!==undefined&&<p className="gap-explainer">{r.type==="languages"?"Winner–runner-up relative gap":r.type==="history"?"Relative gap in population indices":"Smallest relative gap"}: {(r.gapScore*100).toFixed(1)}% · {r.difficulty} for this measure and style.</p>}
  <LocatorMap targetId={r.target?.id} exceptionId={r.type==="exception"?r.countries[r.answer!].id:undefined} countries={all} cities={r.type==="topfive"?r.cities:r.city?[r.city]:[]}/>
  <div className="reveal-source"><strong>{source.source}</strong><span>{source.year}</span><p>{source.definition.split(/(?<=(?<!\b[A-Z])\.)\s/)[0]}</p><button type="button" className="text-button" onClick={onSources}>Sources and method <ArrowRight size={14}/></button></div>
 </div>
}
/** The one number worth seeing straight away for estimate and ratio questions. */
export function RevealFigure({round:r,answer:a}:{round:Round;answer:ExtraAnswer}){
 if(r.type==='estimate')return <div className="estimate-reveal"><span>Your estimate <b>{formatEstimate(a.estimate!,r.metric)}</b></span><ArrowRight size={17}/><span>Source value <b>{formatValue(Number(r.countries[0][r.metric]),r.metric)}</b></span></div>;
 if(r.type==='gap')return <div className="ratio-reveal">{(Number(r.countries[0][r.metric])/Number(r.countries[1][r.metric])).toFixed(2)}<small>× the value</small></div>;
 return null
}
