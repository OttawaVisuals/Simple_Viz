import {ArrowRight} from "lucide-react";
import {daysAfter,dueReviews,nextReview,type Review} from "../lib/review";
/** How many missed questions are waiting, on the start screen. Not shown while there are none. */
export function ReviewRow({list,today,dateLabel,length,onStart}:{list:Review[];today:string;dateLabel:(day:string)=>string;length:number;onStart:()=>void}){
 if(!list.length)return null;
 const due=dueReviews(list,today).length,next=nextReview(list,today);
 return <section className={`passport-row review-row ${due?"due":""}`} aria-label="Review">
  <strong>Review</strong>
  <div><p>{due?<><b>{due} to review today.</b> <span>Questions you missed before{due>length?`, ${length} at a time`:""}.</span></>:<>Nothing to review today. {next!.count===1?"1 missed question comes":`${next!.count} missed questions come`} back {next!.day===daysAfter(today,1)?"tomorrow":`on ${dateLabel(next!.day)}`}.</>}</p></div>
  {due>0&&<button type="button" className="pill" onClick={onStart}>Start review <ArrowRight size={15}/></button>}
 </section>
}
