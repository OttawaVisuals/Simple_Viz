import {useEffect,useRef,useState} from "react";
import {ArrowRight,Check,Copy,Share2} from "lucide-react";
import {isEmpty,mergeProgress,type Progress} from "../lib/progress";
const count=(n:number,one:string,many=one+"s")=>`${n.toLocaleString("en-US")} ${n===1?one:many}`;
const stampCount=(p:Progress)=>Object.keys(p.stamps).length;
/** What a link holds, in words: "23 passport stamps, 12 days of daily trails and best scores". */
function contents(p:Progress){
 const parts=[stampCount(p)&&count(stampCount(p),"passport stamp"),p.days.length&&`${count(p.days.length,"day")} of daily trails`,Object.values(p.bests).some(Boolean)&&"best scores"].filter(Boolean) as string[];
 return parts.length>1?`${parts.slice(0,-1).join(", ")} and ${parts.at(-1)}`:parts[0]??"no progress yet"
}

/** Shows the private link that holds this browser's progress. */
export function SaveProgress({progress,url,onClose}:{progress:Progress;url:string;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),field=useRef<HTMLInputElement>(null),[copied,setCopied]=useState(false);
 const canShare=!!navigator.share&&window.matchMedia("(pointer:coarse)").matches;
 useEffect(()=>{const d=dialog.current!;if(!d.open)d.showModal();d.querySelector<HTMLElement>(".primary")!.focus();field.current!.scrollLeft=0;return()=>d.close()},[]);
 async function copy(){try{await navigator.clipboard.writeText(url)}catch{field.current?.select();if(!document.execCommand("copy"))return}setCopied(true)}
 async function send(){try{await navigator.share({title:"My Atlas Play progress",url})}catch(e){if((e as Error).name!=="AbortError")void copy()}}
 return <dialog ref={dialog} className="quit-dialog save-dialog" aria-labelledby="save-title" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
  <div><h2 id="save-title">Save or move my progress</h2>
  <p>This private link holds {contents(progress)}. Keep it as a backup, or open it on another device in the browser you play in.</p>
  <input ref={field} className="save-link" readOnly value={url} aria-label="Your progress link" onFocus={e=>e.currentTarget.select()}/>
  <div className="quit-actions"><button type="button" className="primary" onClick={()=>void copy()}>{copied?<Check size={16}/>:<Copy size={16}/>}<span role="status">{copied?"Link copied":"Copy link"}</span></button>{canShare&&<button type="button" className="pill" onClick={()=>void send()}><Share2 size={15}/>Send</button>}<button type="button" className="pill" onClick={onClose}>Close</button></div>
  <p className="save-note">It is a copy from today, so make a new one after you play more. Anyone with the link can add your progress to their own game, but can’t change yours.</p></div>
 </dialog>
}

/** Offers to add the progress in an opened link. Nothing is added until the player agrees. */
export function ProgressInvite({here,link,onAdd,onClose}:{here:Progress;link:Progress|"broken";onAdd:()=>boolean;onClose:()=>void}){
 const[state,setState]=useState<"ask"|"added"|"failed">("ask");
 const close=(label:string)=><button type="button" className="pill" onClick={onClose}>{label}</button>;
 if(link==="broken")return <section className="invite" aria-label="Saved progress"><strong>This progress link can’t be read.</strong><p>Part of it is missing or changed. Copy the whole link again from the other device. Nothing here was changed.</p><div className="invite-actions">{close("Close")}</div></section>;
 if(state!=="ask")return <section className="invite" aria-label="Saved progress" role="status"><strong>{state==="added"?"Your progress is here.":"Your progress couldn’t be saved."}</strong><p>{state==="added"?`This browser now has ${contents(here)}.`:"This browser is blocking saved data, for example in a private window. Open the link in your usual browser."}</p><div className="invite-actions">{close("Close")}</div></section>;
 const merged=mergeProgress(here,link),fresh=stampCount(merged)-stampCount(here),same=JSON.stringify(mergeProgress(here,here))===JSON.stringify(mergeProgress(merged,here));
 if(same)return <section className="invite" aria-label="Saved progress"><strong>You already have this progress.</strong><p>Everything in the link is in this browser.</p><div className="invite-actions">{close("Close")}</div></section>;
 return <section className="invite" aria-label="Saved progress"><strong>Add saved progress to this browser?</strong>
  <p>The link holds {contents(link)}.{isEmpty(here)?"":` It is added to what you have here${fresh?`, with ${count(fresh,"new stamp")}`:""}, and nothing is removed.`} Only add it if it’s yours, because it can’t be undone.</p>
  <div className="invite-actions"><button type="button" className="primary" onClick={()=>setState(onAdd()?"added":"failed")}>Add my progress <ArrowRight size={17}/></button>{close("Not now")}</div></section>
}
