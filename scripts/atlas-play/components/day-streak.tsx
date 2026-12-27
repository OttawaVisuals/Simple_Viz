import {dayStreak,lastWeek} from "../lib/streak";
const stateText={played:"played",forgiven:"missed, forgiven",open:"not played yet",empty:"not played"};
/** Day count, a seven-day strip and what happens next. Hidden until the first daily trail is finished. */
export function DayStreak({days,today}:{days:string[];today:string}){
 const s=dayStreak(days,today);
 if(!s.longest)return null;
 const week=lastWeek(days,today);
 const note=!s.current?"Play today’s trail to start a new streak.":s.playedToday?"Today is done. Come back tomorrow for the next one.":s.missedYesterday?"You missed yesterday. Play today to keep your streak.":`Play today’s trail to reach day ${s.current+1}.`;
 return <section className={`day-streak ${s.missedYesterday?"at-risk":""}`} aria-label="Daily trail streak">
  <strong>{s.current?`Day ${s.current}`:"No streak yet"}</strong>
  <ol className="day-strip" aria-label="Last seven days">{week.map((d,i)=><li key={i} className={d.state}><i aria-hidden="true"/><span aria-hidden="true">{d.weekday}</span><span className="day-text">{i===6?"Today":i===5?"Yesterday":`${6-i} days ago`}: {stateText[d.state]}</span></li>)}</ol>
  <p>{note}<small>{s.longest>s.current?`Longest: ${s.longest} day${s.longest===1?"":"s"}. `:""}One missed day is forgiven. Two in a row start over.</small></p>
 </section>
}
