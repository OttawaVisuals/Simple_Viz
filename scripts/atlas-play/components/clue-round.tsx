import {Check,Lightbulb,Lock,X} from 'lucide-react';
import {CountryFlag} from './country-flag';
import {Picture,Postmark} from './postcard';
import {HINTS,HINT_WORTH,OPEN_CLUES,bordersText,clueText,hintsUsed,place} from '../lib/clues';
import {clueLabels,type Round,type ExtraAnswer} from '../lib/game';
/** "Which country is this?": statistics first, then up to three hints that each lower what a right answer is worth. */
export function ClueRound({round:r,answer:a,onChange,answered}:{round:Round;answer:ExtraAnswer;onChange:(a:ExtraAnswer)=>void;answered:boolean}){
 const c=r.target!,used=hintsUsed(a),shown=answered?HINTS.length:used,percent=(n:number)=>`${Math.round(HINT_WORTH[n]*100)}%`;
 return <div className="clue-game">
  <ul className="clue-list">
   {r.clues!.map((x,i)=>{const open=i<OPEN_CLUES||shown>0;return <li key={x.metric} className={open?'':'locked'}><span>{clueLabels[x.metric]}</span>{open?<><strong>{clueText(c,x)}</strong><small>{place(x.rank)} of {x.of}</small></>:<strong><Lock size={18} role="img" aria-label="Hidden until the first hint"/></strong>}</li>})}
   <li className={shown>1?'':'locked'}><span>Region</span>{shown>1?<><strong>{c.region}</strong><small>{bordersText(c)}</small></>:<strong><Lock size={18} role="img" aria-label="Hidden until the second hint"/></strong>}</li>
  </ul>
  {shown>2&&<div className="clue-outline" role="img" aria-label={answered?`${c.name} outline`:'Outline of the mystery country'}><Picture country={c}/>{answered&&a.choice===r.answer&&<Postmark country={c} date={new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}/>}</div>}
  {!answered&&<div className="clue-hint">
   <p aria-live="polite">A right answer earns <b>{percent(used)}</b> of the points.</p>
   {used<HINTS.length&&<button type="button" className="pill" onClick={()=>onChange({...a,hints:used+1})}><Lightbulb size={17} aria-hidden="true"/><span>Hint: {HINTS[used]}<small>lowers it to {percent(used+1)}</small></span></button>}
  </div>}
  <div className="choice-options clue-options">{r.choices!.map((x,i)=>{const correct=i===r.answer,chosen=a.choice===i;
   return <button type="button" key={x.id} className={`choice-option ${chosen?'selected':''} ${answered?(correct?'correct':chosen?'incorrect':'muted'):''}`} disabled={answered} aria-pressed={chosen} onClick={()=>onChange({...a,choice:i})}>
    {answered&&<CountryFlag code={x.id}/>}<span className="choice-label">{x.label}</span>{answered&&(correct?<Check size={18} role="img" aria-label={chosen?'Correct':'Answer'}/>:chosen?<X size={18} role="img" aria-label="Your pick"/>:null)}
   </button>})}</div>
  <p className="clue-note">1st of {r.clues![0].of} means the highest of the {r.clues![0].of} quiz countries.</p>
 </div>
}
