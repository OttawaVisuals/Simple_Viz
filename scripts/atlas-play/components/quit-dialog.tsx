import {useEffect,useRef} from "react";
/** Asks before a run in progress is thrown away. Escape, or "Keep playing", returns to the question. */
export function QuitDialog({answered,total,review,onStay,onQuit}:{answered:number;review:boolean;total:number|null;onStay:()=>void;onQuit:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const d=dialog.current!;if(!d.open)d.showModal();return()=>d.close()},[]);
 return <dialog ref={dialog} className="quit-dialog" aria-labelledby="quit-title" onCancel={e=>{e.preventDefault();onStay()}} onClick={e=>{if(e.target===e.currentTarget)onStay()}}>
  <div><h2 id="quit-title">Quit this run?</h2>
  <p>You have answered {total?`${answered} of ${total}`:`${answered} question${answered===1?"":"s"}`}. {review?"Those answers are saved. The rest stay in Review.":"Your score will be lost. Passport stamps are kept."}</p>
  <div className="quit-actions"><button type="button" className="primary" autoFocus onClick={onStay}>Keep playing</button><button type="button" className="pill" onClick={onQuit}>Quit run</button></div></div>
 </dialog>
}
