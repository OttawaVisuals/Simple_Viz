import {languageMetadata,languageEntries} from "../lib/languages";
import {PageFeedback,type FeedbackHandle} from "../components/page-feedback";
import {QuizHelp} from "../components/quiz-help";import {DayStreak} from "../components/day-streak";import {parseDays,addDay,dayStreak} from "../lib/streak";import {HomeMap,LitMap,PassportView,NewStamps} from "../components/passport";import {stampsFor,parsePassport,addStamps,type Passport} from "../lib/passport";import {SaveProgress,ProgressInvite} from "../components/progress-link";import {isEmpty,mergeProgress,progressUrl,readProgress,type Progress} from "../lib/progress";import {LIVES,WIN_BACK,livesAfter,winBackCount} from "../lib/survival";import {Strengths} from "../components/strengths";import {addAnswer,drillRounds,parseSkills,type Skills} from "../lib/skills";import {addMiss,addReview,dueReviews,isWaiting,loadRound,parseReviews,reorder,type Review} from "../lib/review";import {PLANS,mixedRound,nextType,planRun,type Plan} from "../lib/plan";import {ReviewRow} from "../components/review";import {regionRounds} from "../lib/regions";import {RegionPicker} from "../components/region-picker";import {QuitDialog} from "../components/quit-dialog";import {badges,newBadges} from "../lib/badges";import {BadgeNews} from "../components/badges";import {YesterdayResult} from "../components/week-board";import {Leaderboard,savedPosts,type LeaderboardEntry} from "../components/leaderboard";import {RUN_LENGTH,challengeUrl,readChallenge,runPrint,seedText,newSeed,sum,markOf,type Challenge,type Mark,type Run} from "../lib/challenge";
import {MiniCard,Picture,Postmark} from "../components/postcard";
import {questionReport} from "../lib/feedback-context";
import {CountryRanking} from "../components/city-ranking";
import {questionTitle} from "../lib/presentation";
import {dataUrl,borderLicenseUrl,visualDataUrl,referenceDataUrl,languageDataUrl} from "../assets";
"use client";
import {useEffect,useMemo,useState,useRef,type MouseEvent} from "react";
import {AnimatedNumber,useQuizMotion} from "../components/quiz-motion";
import {ExtraRound,RevealDetails,RevealFigure,extraHelp,isExtra} from "../components/extra-rounds";
import {Globe2,ArrowRight,ArrowDown,X,Check,GripVertical,MoveVertical,Layers3,BarChart3,ExternalLink,Activity,MapPin,ListOrdered,TrendingUp,SlidersHorizontal,Ratio,ScanSearch,Languages,Flag,Landmark,Building2,Crosshair,CalendarDays,Heart,Flame,Timer,Share2,Swords,RotateCcw,Home as HomeIcon,Minus,FileQuestion} from "lucide-react";
import {closestIndex,generateRound,roundAbout,formatValue,scoreAnswer,awardPoints,canAnswer,roundSource,explanation,answerSummary,shuffle,availableTypes,trailTypes,modeNames,seededRandom,normalizeDataset,type Difficulty,type Kind,type ExtraAnswer,type Country,type Metric,type Round,type Dataset,type Result,type Award,type Random} from "../lib/game";
const icons={compare:BarChart3,insert:MoveVertical,rank:Layers3,topfive:ListOrdered,gap:Ratio,exception:ScanSearch,pin:MapPin,estimate:SlidersHorizontal,history:TrendingUp,languages:Languages,flag:Flag,capital:Landmark,whereis:Building2,find:Crosshair,clues:FileQuestion};
const labels:Record<Kind,string>={compare:"Head to head",insert:"Closest value",rank:"Podium",topfive:"City podium",gap:"Guess the gap",exception:"Odd one out",pin:"Pin the city",estimate:"Estimate",history:"Then vs now",languages:"Languages",flag:"Name the flag",capital:"Capital city",whereis:"City to country",find:"Find the country",clues:"Mystery country"};
type Mode="daily"|"classic"|"survival"|"practice"|"challenge"|"hunt"|"retry"|"drill"|"review"|"region";
type Screen="start"|"play"|"done"|"passport";
type LogEntry={round:Round;level:Difficulty;title:string;summary:string;kind:Kind;result:Result;award:Award};
type DailyRecord={date:string;points:number;correct:number;marks:string;scores?:number[]};
const SITE="https://madeclear.ca/visualizations/atlas-play";
/** Pins and sliders can be adjusted, so they wait for a button. Every other answer counts as soon as it is chosen. */
const needsCheck=(r:Round)=>r.type==="pin"||r.type==="estimate"||r.type==="find";
const helpFor=(r:Round)=>isExtra(r)?extraHelp(r):"";
const modeLabels:Record<Mode,string>={daily:"Daily trail",classic:"Classic",survival:"Survival",practice:"Custom game",challenge:"Challenge",hunt:"Missing countries",retry:"Second try",drill:"Practice",review:"Review",region:"One region"};
const read=(key:string)=>{try{return localStorage.getItem(key)}catch{return null}};
const write=(key:string,value:string)=>{try{localStorage.setItem(key,value)}catch{}};
function today(){const d=new Date(),pad=(n:number)=>String(n).padStart(2,"0");return{key:`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`,label:dateLabel(d)}}
const dateLabel=(d:Date)=>d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}),labelOf=(key:string)=>dateLabel(new Date(key+"T12:00"));
/** The stored first run of a day, in the form the leaderboard takes. Runs saved before the leaderboard existed have no per-question scores. */
function boardEntry(r:DailyRecord|null):LeaderboardEntry|null{return r?.scores?.length===RUN_LENGTH?{points:r.points,scores:r.scores,marks:r.marks.split(",") as Mark[]}:null}
function Shape({country,small=false}:{country:Country;small?:boolean}){return <svg className={small?"shape small":"shape"} data-region={country.region} viewBox="0 0 300 230" role="img" aria-label={`${country.name} outline`}><path d={country.shape}/></svg>}

export default function Home(){
 const [dark,setDark]=useState(()=>window.matchMedia("(prefers-color-scheme: dark)").matches);
 useEffect(()=>{document.documentElement.dataset.theme=dark?"dark":"light"},[dark]);
 const root=useRef<HTMLDivElement>(null),feedback=useRef<FeedbackHandle>(null);
 const queue=useRef<Kind[]>([]),plan=useRef<Round[]>([]),startedAt=useRef(0),trailDay=useRef("");
 // A run that others can replay: its seed and settings, and a fingerprint of its questions.
 const run=useRef<(Run&{print:string})|null>(null);
 const[invite,setInvite]=useState<Challenge|"broken"|"outdated"|null>(()=>readChallenge(location.hash)),[rival,setRival]=useState<Challenge|null>(null),[boardOpen,setBoardOpen]=useState(false);
 useEffect(()=>{const update=()=>{const c=readChallenge(location.hash),p=readProgress(location.hash);if(c)setInvite(c);if(p){setMoved(p);setMoveKey(k=>k+1)}if(c||p)leave(()=>setScreen("start"))};window.addEventListener("hashchange",update);return()=>window.removeEventListener("hashchange",update)},[]);
 // Progress brought from another device by a link, and the dialog that makes such a link.
 const[moved,setMoved]=useState<Progress|"broken"|null>(()=>readProgress(location.hash)),[moveKey,setMoveKey]=useState(0),[saving,setSaving]=useState(false);
 function closeMoved(){setMoved(null);if(location.hash.startsWith("#progress="))history.replaceState(null,"",location.pathname+location.search)}
 // Recent results per question style, and the style a practice run is on.
 const[skills,setSkills]=useState<Skills>(()=>parseSkills(read("atlas-skills"))),drillKind=useRef<Kind>("compare"),regionName=useRef("Africa");
 // Missed questions waiting to come back.
 const[reviews,setReviews]=useState<Review[]>([]);
 // A second try or a review: the difficulty each question had. After a second try, also the mode it came from.
 const pastLevels=useRef<Difficulty[]>([]),retryFrom=useRef<Mode>("classic");
 // Leaving a run that has answers in it asks first. The ref lets the address listener see the current state.
 const busy=useRef(false),[leaving,setLeaving]=useState<{go:()=>void}|null>(null);
 function leave(go:()=>void){if(busy.current)setLeaving({go});else go()}
 function closeInvite(){setInvite(null);if(location.hash.startsWith("#challenge="))history.replaceState(null,"",location.pathname+location.search)}
 const[motion,setMotion]=useState(false);
 useEffect(()=>{const media=window.matchMedia("(prefers-reduced-motion: reduce)");setMotion(!media.matches&&read("atlas-motion")!=="off");const update=()=>{if(media.matches)setMotion(false)};media.addEventListener("change",update);return()=>media.removeEventListener("change",update)},[]);
 function toggleMotion(){setMotion(v=>{write("atlas-motion",v?"off":"on");return !v})}
 const[data,setData]=useState<Dataset|null>(null),[error,setError]=useState(false),[sources,setSources]=useState(false);
 // Settings chosen on the start screen.
 const[screen,setScreen]=useState<Screen>("start"),[mode,setMode]=useState<Mode>("classic"),[difficulty,setDifficulty]=useState<Difficulty>(()=>(read("atlas-difficulty") as Difficulty)||"medium"),[timed,setTimed]=useState(()=>read("atlas-timed")==="on");
 const[filter,setFilter]=useState<Metric|"all">("all"),[style,setStyle]=useState<Kind|"mixed">("mixed"),[cityMinimum,setCityMinimum]=useState(1000000);
 // The run in progress.
 const[round,setRound]=useState<Round|null>(null),[number,setNumber]=useState(1),[points,setPoints]=useState(0),[streak,setStreak]=useState(0),[bestStreak,setBestStreak]=useState(0),[lives,setLives]=useState(LIVES),[wonLife,setWonLife]=useState(false),[log,setLog]=useState<LogEntry[]>([]);
 const[selection,setSelection]=useState<number|null>(null),[order,setOrder]=useState<Country[]>([]),[extraAnswer,setExtraAnswer]=useState<ExtraAnswer>({}),[answered,setAnswered]=useState(false),[last,setLast]=useState<{result:Result;award:Award}|null>(null);
 const[records,setRecords]=useState<{daily:DailyRecord|null;classic:Record<Difficulty,number>;survival:number}>({daily:null,classic:{easy:0,medium:0,hard:0},survival:0}),[days,setDays]=useState<string[]>([]),[newBest,setNewBest]=useState(false),[copied,setCopied]=useState(false);
 const day=today();
 // Someone who has never played sees one Play button. Everything else appears after their first run, or when they ask for it.
 const[newcomer,setNewcomer]=useState(()=>!["atlas-met","atlas-passport","atlas-days","atlas-daily","atlas-best-classic-easy","atlas-best-classic-medium","atlas-best-classic-hard","atlas-best-survival"].some(read)),[firstRun,setFirstRun]=useState(false);
 function meet(){write("atlas-met","1");setNewcomer(false)}
 // Passport stamps, the ones earned in this run, and the screen to return to from the passport.
 const[passport,setPassport]=useState<Passport>({}),[fresh,setFresh]=useState<string[]>([]),[justStamped,setJustStamped]=useState<string[]>([]),[backTo,setBackTo]=useState<Screen>("start");
 const quizIds=useMemo(()=>new Set(data?.countries.map(c=>c.id)),[data]);
 function openPassport(){setBackTo(screen);setScreen("passport")}
 const latest=data?Object.keys(passport).map(id=>data.countries.find(c=>c.id===id)).filter(c=>!!c).slice(0,3):[];
 const due=dueReviews(reviews,day.key);
 // A first visit opens on question one of an easy Classic run, unless a link brought a challenge or progress. Nothing is saved until an answer is given.
 const waitingForFirst=newcomer&&!data&&!error&&!invite&&!moved;
 useEffect(()=>{if(data&&newcomer&&!invite&&!moved){setDifficulty("easy");start("classic",null,"easy")}},[data]);
 const welcome=newcomer&&screen==="play"&&mode==="classic"&&number===1&&!rival;
 function seeAll(){setDifficulty((read("atlas-difficulty") as Difficulty)||"medium");meet();setScreen("start")}
 busy.current=screen==="play"&&log.length>0;
 const played=records.daily?.scores?.length===RUN_LENGTH?{date:records.daily.date,scores:records.daily.scores,marks:records.daily.marks.split(",") as Mark[]}:null;
 const progress:Progress={stamps:passport,days,bests:{...records.classic,survival:records.survival},daily:played};
 /** Adds the progress in an opened link to this browser. False when the browser refuses to store it. */
 function addMoved(){
  if(!moved||moved==="broken")return false;
  const all=mergeProgress(progress,moved),stamps=JSON.stringify(all.stamps);write("atlas-passport",stamps);if(read("atlas-passport")!==stamps)return false;
  write("atlas-days",JSON.stringify(all.days));for(const d of ["easy","medium","hard"] as const)if(all.bests[d])write("atlas-best-classic-"+d,String(all.bests[d]));if(all.bests.survival)write("atlas-best-survival",String(all.bests.survival));
  // A run already on this device stays, including older ones saved without per-question scores.
  const d=all.daily,keep=!d||d===played||(records.daily&&records.daily.date>=d.date),daily:DailyRecord|null=keep?records.daily:{date:d.date,points:sum(d.scores),correct:d.marks.filter(m=>m==="full").length,marks:d.marks.join(","),scores:d.scores};
  if(!keep)write("atlas-daily",JSON.stringify(daily));
  const{survival,...classic}=all.bests;meet();setPassport(all.stamps);setDays(all.days);setRecords({daily,classic,survival});
  history.replaceState(null,"",location.pathname+location.search);return true
 }

 useEffect(()=>{fetch(dataUrl).then(r=>{if(!r.ok)throw new Error();return r.json() as Promise<Dataset>}).then(d=>{const all=normalizeDataset(d);setReviews(parseReviews(read("atlas-review"),all));setData(all)}).catch(()=>setError(true));
  let daily:DailyRecord|null=null;try{daily=JSON.parse(read("atlas-daily")||"null")}catch{}setDays(parseDays(read("atlas-days"),daily?.date));setPassport(parsePassport(read("atlas-passport")));
  setRecords({daily,classic:{easy:Number(read("atlas-best-classic-easy"))||0,medium:Number(read("atlas-best-classic-medium"))||0,hard:Number(read("atlas-best-classic-hard"))||0},survival:Number(read("atlas-best-survival"))||0})},[]);
 useEffect(()=>{if(!sources)return;const close=(e:KeyboardEvent)=>{if(e.key==="Escape")setSources(false)};document.addEventListener("keydown",close);return()=>document.removeEventListener("keydown",close)},[sources]);

 const playedToday=records.daily?.date===day.key?records.daily:null;
 /** Difficulty of question n. The daily trail is always medium; Survival climbs. */
 function levelFor(m:Mode,n:number):Difficulty{return m==="retry"||m==="review"?pastLevels.current[n-1]??"medium":m==="daily"?"medium":m==="survival"?(n<=4?"easy":n<=9?"medium":"hard"):run.current?.difficulty??difficulty}
 function makeRound(m:Mode,n:number,previous:Kind|undefined,rng:Random=Math.random):Round{
  const level=levelFor(m,n);
  if(m==="practice"){const type=style!=="mixed"?style:nextType(queue.current,trailTypes(filter),previous,rng);return generateRound(data!,filter,previous,false,type,{difficulty:level,cityMinimum,rng,mixed:style==="mixed"})}
  return mixedRound(data!,queue.current,n,previous,level,rng)
 }
 function show(r:Round){setRound(r);setOrder(r.countries);setExtraAnswer({});setSelection(null);setAnswered(false);setLast(null);startedAt.current=performance.now()}
 function planSeeded(r:Run,how:Plan="now"){run.current={...r,print:""};plan.current=planRun(data!,r,how);run.current.print=runPrint(plan.current)}
 function accept(c:Challenge){
  if(!data)return;const m:Mode=c.kind==="daily"&&c.seed===day.key?"daily":"challenge";const how=PLANS.find(p=>{planSeeded(c,p);return run.current!.print===c.print});
  if(!how){setInvite("outdated");return}start(m,c,difficulty,how)
 }
 function start(m:Mode,against:Challenge|null=null,level:Difficulty=difficulty,how:Plan=m==="classic"&&newcomer?"first":"now"){
  if(!data)return;const missed=log.filter(e=>!e.result.correct);if((m==="retry"&&!missed.length)||(m==="review"&&!due.length))return;
  queue.current=[];plan.current=[];run.current=null;setRival(against);setMode(m);setNumber(1);setPoints(0);setStreak(0);setBestStreak(0);setLives(LIVES);setWonLife(false);setLog([]);setNewBest(false);setCopied(false);setFirstRun(false);setFresh([]);setJustStamped([]);setMoved(null);
  if(m==="daily")trailDay.current=day.key;
  const seeded:Run|null=against??(m==="daily"?{kind:"daily",seed:day.key,difficulty:"medium",timed:false}:m==="classic"?{kind:"classic",seed:newSeed(),difficulty:level,timed}:null);
  if(seeded){planSeeded({kind:seeded.kind,seed:seeded.seed,difficulty:seeded.difficulty,timed:seeded.timed},how);show(plan.current[0])}
  else if(m==="hunt"){
   // One question for each of up to ten countries that have no stamp yet.
   let previous:Kind|undefined;plan.current=shuffle(data.countries.filter(c=>!passport[c.id])).slice(0,RUN_LENGTH).map(c=>{const r=roundAbout(data,c.id,previous,{difficulty});previous=r.type;return r});
   if(!plan.current.length)return;show(plan.current[0])
  }
  else if(m==="region"){plan.current=regionRounds(data,regionName.current,passport,difficulty,RUN_LENGTH);show(plan.current[0])}
  else if(m==="drill"){plan.current=drillRounds(data,drillKind.current,difficulty,RUN_LENGTH);show(plan.current[0])}
  else if(m==="retry"){if(mode!=="retry")retryFrom.current=mode;plan.current=missed.map(e=>e.round);pastLevels.current=missed.map(e=>e.level);show(plan.current[0])}
  else if(m==="review"){const set=due.slice(0,RUN_LENGTH);plan.current=set.map(x=>reorder(loadRound(data,x.round)!));pastLevels.current=set.map(x=>x.level);show(plan.current[0])}
  else show(makeRound(m,1,undefined));
  setScreen("play")
 }
 const ready=round?canAnswer(round,selection,extraAnswer):false,level=levelFor(mode,number),clock=mode==="retry"||mode==="drill"||mode==="review"?false:run.current?run.current.timed:timed;
 function submit(){
  if(!round||answered||!ready)return;
  const result=scoreAnswer(round,selection,order,extraAnswer),award=awardPoints(result,level,streak,clock?(performance.now()-startedAt.current)/1000:undefined);
  setLast({result,award});setAnswered(true);setPoints(p=>p+award.total);const run=result.correct?streak+1:0;setStreak(run);setBestStreak(b=>Math.max(b,run));
  if(mode==="survival"){const left=livesAfter(lives,result.correct,run);setWonLife(left>lives);setLives(left)}
  const stamps=result.correct?stampsFor(round,quizIds).filter(id=>!passport[id]):[];setJustStamped(stamps);
  if(stamps.length){const kept=addStamps(passport,stamps,day.key);write("atlas-passport",JSON.stringify(kept));setPassport(kept);setFresh(f=>[...f,...stamps])}
  const waiting=mode==="review"?addReview(reviews,round,result.correct,day.key):result.correct||mode==="retry"?reviews:addMiss(reviews,round,level,day.key);
  if(waiting!==reviews){write("atlas-review",JSON.stringify(waiting));setReviews(waiting)}
  if(mode!=="retry"&&mode!=="review"){const kept=addAnswer(skills,round.type,result.correct);write("atlas-skills",JSON.stringify(kept));setSkills(kept)}
  setLog(l=>[...l,{round,level,title:questionTitle(round),summary:answerSummary(round),kind:round.type,result,award}])
 }
 // Reveal as soon as the answer is complete: a tap, or the last item dropped. Pin and estimate keep the Check button because they can be adjusted.
 useEffect(()=>{if(round&&ready&&!answered&&!needsCheck(round))submit()},[round,ready,answered,selection,extraAnswer]);
 const length=plan.current.length||RUN_LENGTH,over=mode==="survival"?lives<=0:number>=length;
 function finish(){
  const correct=log.filter(e=>e.result.correct).length;let best=false;
  if(mode==="daily"){const kept=addDay(days,trailDay.current);write("atlas-days",JSON.stringify(kept));setDays(kept)}
  // A trail finished after midnight belongs to the day it was started.
  if(mode==="daily"&&records.daily?.date!==trailDay.current){const record={date:trailDay.current,points,correct,marks:log.map(e=>markOf(e.result)).join(","),scores:log.map(e=>e.award.total)};write("atlas-daily",JSON.stringify(record));setRecords(r=>({...r,daily:record}))}
  if(mode==="classic"&&points>records.classic[difficulty]){best=true;write("atlas-best-classic-"+difficulty,String(points));setRecords(r=>({...r,classic:{...r.classic,[difficulty]:points}}))}
  if(mode==="survival"&&points>records.survival){best=true;write("atlas-best-survival",String(points));setRecords(r=>({...r,survival:points}))}
  setNewBest(best);setFirstRun(newcomer);meet();if(rival)closeInvite();setScreen("done")
 }
 function next(){if(!answered)return;if(over){finish();return}const n=number+1;setNumber(n);show(plan.current[n-1]??makeRound(mode,n,round?.type))}
 // Enter checks the answer, then moves on. Ignored while a control that uses Enter has focus.
 useEffect(()=>{if(screen!=="play"||sources||leaving)return;const key=(e:KeyboardEvent)=>{if(e.key!=="Enter"||e.repeat)return;const t=e.target as HTMLElement;if(t.closest("button,a,input,select,textarea,summary,[role=application]"))return;if(answered)next();else submit()};document.addEventListener("keydown",key);return()=>document.removeEventListener("keydown",key)});
 useEffect(()=>{window.scrollTo({top:0,behavior:"instant"})},[round,screen]);
 // Bring the verdict into view above the sticky action bar.
 useEffect(()=>{if(!answered)return;const timer=setTimeout(()=>{const v=root.current?.querySelector<HTMLElement>(".verdict");if(!v)return;const box=v.getBoundingClientRect(),limit=window.innerHeight-90;if(box.bottom>limit||box.top<80)window.scrollBy({top:Math.min(box.top-90,box.bottom-limit),behavior:"instant"})},60);return()=>clearTimeout(timer)},[answered]);
 useQuizMotion(root,screen==="play"?round:null,answered,!!last?.result.correct,selection,order,screen==="done",motion);

 /** The Atlas logo opens the start screen without reloading. Ctrl, Shift and middle clicks keep their usual meaning. */
 function goToStart(e:MouseEvent){if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();leave(()=>{setScreen("start");window.scrollTo({top:0,behavior:"instant"})})}
 function goToSite(e:MouseEvent<HTMLAnchorElement>){if(!busy.current||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();const url=e.currentTarget.href;leave(()=>{location.href=url})}
 const meta=round&&data?roundSource(data,round):null,sorted=round?[...round.countries,...(round.target?[round.target]:[])].sort((a,b)=>Number(b[round.metric])-Number(a[round.metric])):[];
 const Icon=round?icons[round.type]:Globe2,correctIndex=round?.target&&round.type==="insert"?closestIndex(round):0;
 const modeName=mode==="region"?regionName.current:modeLabels[mode],regionTitle=regionName.current==="Americas"?"the Americas":regionName.current;
 /** How much of the region just played is stamped. */
 const regionBadge=mode==="region"&&data?badges(data.countries,passport).find(b=>b.name===regionName.current):undefined;
 function playRegion(name:string){regionName.current=name;start("region")}
 /** What the main button on the results screen starts. */
 const source=mode==="retry"?retryFrom.current:mode;
 const again:Mode=source==="review"?(due.length?"review":playedToday?"classic":"daily"):firstRun&&source==="classic"&&data?.countries.some(c=>!passport[c.id])?"hunt":source==="daily"||source==="challenge"||(source==="hunt"&&!!data?.countries.every(c=>passport[c.id]))?"classic":source;
 const againLabel=again==="review"?`Review ${Math.min(due.length,RUN_LENGTH)} more`:again==="daily"?"Play today’s trail":again==="hunt"?(mode==="hunt"?"Find more":"Light up more"):again===mode||again==="practice"||again==="drill"||again==="region"?"Play again":`Play ${modeLabels[again]}`,missedCount=log.filter(e=>!e.result.correct).length;
 /** Reviewed questions that have now been answered right three times. */
 const clearedCount=mode==="review"?log.filter(e=>!isWaiting(reviews,e.round)).length:0;
 /** In Survival, correct answers so far towards winning back a life. */
 const winBack=mode==="survival"?winBackCount(lives,streak):null;
 const correctCount=log.filter(e=>e.result.correct).length;
 const headline=!last?"":last.result.correct?(last.result.fraction>.999?["Spot on.","Right on the map.","Nailed it.","Exactly right."][number%4]:round?.type==="clues"?"Got it.":"Within range."):last.result.fraction>0?"Close.":"Not this time.";
 /** Daily, Classic and challenge runs can be replayed from a link, so sharing one is also a challenge. */
 const canReplay=!!run.current&&mode!=="retry";
 const marksLine=()=>log.map(e=>({full:"🟩",part:"🟨",miss:"🟥"})[markOf(e.result)]).join(""),scoreLine=()=>`${points.toLocaleString("en-US")} pts on Atlas Play`;
 const shareText=()=>`I scored ${scoreLine()} (${modeName}), ${correctCount} of ${log.length} correct.\n${marksLine()}\n${SITE}`;
 const challengeText=()=>{const r=run.current!,inARow=mode==="daily"?dayStreak(days,day.key).current:0;
  return`I scored ${scoreLine()} (${r.kind==="daily"?`${labelOf(r.seed)} trail`:`Classic, ${r.difficulty}`})${inARow>1?`, day ${inARow} in a row`:""}.\n${marksLine()}\nSame ten questions: can you beat me?\n${challengeUrl(SITE,{...r,scores:log.map(e=>e.award.total),marks:log.map(e=>markOf(e.result))})}`};
 // How the friend was doing after the same number of answers, so nothing is given away early.
 const rivalPoints=rival?sum(rival.scores.slice(0,log.length)):0,lead=points-rivalPoints;
 async function share(){const text=canReplay?challengeText():shareText();
  // Phones get the share sheet; elsewhere the text is copied.
  if(navigator.share&&window.matchMedia("(pointer:coarse)").matches){try{await navigator.share({text});return}catch(e){if((e as Error).name==="AbortError")return}}
  try{await navigator.clipboard.writeText(text)}catch{const box=document.createElement("textarea");box.value=text;document.body.appendChild(box);box.select();try{document.execCommand("copy")}catch{}box.remove()}setCopied(true)}

 /** Above the games when something is due, so it is seen on a phone; otherwise further down. */
 const reviewRow=<ReviewRow list={reviews} today={day.key} dateLabel={labelOf} length={RUN_LENGTH} onStart={()=>start("review")}/>;
 return <div className={`app screen-${screen}${welcome?" welcome":""}`} ref={root} data-motion={motion?"on":"off"}>
 <div className="site-bar"><a href="../index.html" className="site-mark" aria-label="Made clear — home" onClick={goToSite}><svg viewBox="0 0 58 28" aria-hidden="true"><text x="22" y="16">mc</text><path d="M1 22 C3 22 3 16 5 16 S7 26 9 26 S11 13 13 13 S15 23 17 23 S19 18 21 18 L57 18"/></svg><span aria-hidden="true">m<small>ade</small>c<small>lear</small></span></a></div>
 <header className="header"><a href="atlas-play.html" className="brand" aria-label="Atlas Play start page" title="Atlas Play start page" onClick={goToStart}><span className="brand-icon"><Globe2 size={25}/></span>atlas<span className="brand-light">play</span><span className="beta">BETA</span></a><div className="header-actions"><button className="text-button theme-toggle" onClick={()=>setDark(v=>!v)} aria-label="Toggle color theme">{dark?"Light":"Dark"}</button><button className="motion-toggle" aria-pressed={motion} onClick={toggleMotion}><Activity size={14}/><span>Motion {motion?"on":"off"}</span><i/></button><button className="text-button" onClick={()=>setSources(true)}>The data <ExternalLink size={14}/></button></div></header>
 <main>
 {screen==="start"&&!waitingForFirst&&<section className={`start ${newcomer?"":"returning"}`} aria-label="Choose a game">
  {newcomer&&<><p className="start-kicker">A geography game</p>
  <h1>How well do you know <em>the world?</em></h1>
  <p className="start-sub">Flags, capitals, borders, cities and real statistics for {data?.countries.length??89} countries. Ten questions a run. The closer your answer, the more you score.</p></>}
  {error&&<p className="loading">The game data couldn’t load. <button className="text-button" onClick={()=>location.reload()}>Try again</button></p>}
  {invite&&<section className="invite" aria-label="Challenge from a friend">{typeof invite==="string"?<><strong>This challenge can’t be played.</strong><p>{invite==="broken"?"The link is incomplete. Ask your friend to copy it again.":"It was made with an earlier set of questions, so the scores wouldn’t compare. Play a new run and send one back."}</p></>
   :<><strong>A friend challenged you: beat {sum(invite.scores).toLocaleString("en-US")} pts.</strong><p>{invite.kind==="daily"?`The ten questions from the ${labelOf(invite.seed)} daily trail.`:`The same ten questions your friend had, on ${invite.difficulty}${invite.timed?" with the speed bonus":""}.`}{invite.kind==="daily"&&invite.seed===day.key&&!playedToday?" It counts as your daily trail too.":""}</p></>}
   <div className="invite-actions">{typeof invite!=="string"&&<button type="button" className="primary" disabled={!data} onClick={()=>accept(invite)}>Accept challenge <ArrowRight size={17}/></button>}<button type="button" className="pill" onClick={closeInvite}>{typeof invite==="string"?"Close":"Not now"}</button></div></section>}
  {moved&&<ProgressInvite key={moveKey} here={progress} link={moved} onAdd={addMoved} onClose={closeMoved}/>}
  {newcomer&&<div className="first-start">
   {!invite&&<><button type="button" className="primary" disabled={!data} onClick={()=>{setDifficulty("easy");start("classic",null,"easy")}}>Play <ArrowRight size={20}/></button><p>Ten questions to start with, on easy. No account needed.</p></>}
   <button type="button" className="text-button" onClick={meet}>See all game modes</button>
  </div>}
  {!newcomer&&<>
  <div className="home">
  {data&&<HomeMap countries={data.countries} passport={passport} onOpen={openPassport}/>}
  <div className="mode-cards">
   <button type="button" className="mode-card featured" disabled={!data} onClick={()=>start("classic")}><Globe2 size={22} aria-hidden="true"/><strong>Play</strong><span>Ten mixed questions.</span><em>{records.classic[difficulty]?`Best ${records.classic[difficulty].toLocaleString("en-US")} pts`:"Classic"} <ArrowRight size={15}/></em></button>
   <details className="game-settings"><summary>{difficulty[0].toUpperCase()+difficulty.slice(1)} · {timed?"speed bonus":"no timer"} · <span className="when-closed">Change</span><span className="when-open">Close</span></summary>
    <div className="pill-group" role="group" aria-label="Difficulty"><span>Difficulty</span>{(["easy","medium","hard"] as Difficulty[]).map(d=><button type="button" key={d} className="pill" aria-pressed={difficulty===d} onClick={()=>{setDifficulty(d);write("atlas-difficulty",d)}}>{d[0].toUpperCase()+d.slice(1)}<small>×{({easy:"1",medium:"1.5",hard:"2"})[d]}</small></button>)}</div>
    <div className="pill-group" role="group" aria-label="Speed bonus"><span>Speed bonus</span><button type="button" className="pill" aria-pressed={timed} onClick={()=>{setTimed(v=>{write("atlas-timed",v?"off":"on");return !v})}}><Timer size={14} aria-hidden="true"/>{timed?"On":"Off"}</button></div>
    <p className="start-note">Difficulty also sets region runs, custom games, practice and country hunts. The daily trail is always medium, with no timer.</p>
   </details>
   <button type="button" className="mode-card" disabled={!data} onClick={()=>start("daily")}><CalendarDays size={22} aria-hidden="true"/><strong>Daily trail</strong><span>{day.label}. Same for everyone.</span><em>{playedToday?`${playedToday.points.toLocaleString("en-US")} pts today · Replay`:"Play today’s trail"} <ArrowRight size={15}/></em></button>
   <details className="board-line" onToggle={e=>setBoardOpen(e.currentTarget.open)}><summary>Today’s leaderboard</summary>{boardOpen&&<Leaderboard key={day.key} day={day.key} label={day.label} entry={boardEntry(playedToday)}/>}</details>
   <button type="button" className="mode-card" disabled={!data} onClick={()=>start("survival")}><Heart size={22} aria-hidden="true"/><strong>Survival</strong><span>Three lives. It gets harder.</span><em>{records.survival?`Best ${records.survival.toLocaleString("en-US")} pts`:"Play"} <ArrowRight size={15}/></em></button>
  </div>
  {data&&latest.length>0&&<section className="latest-cards" aria-label="Latest postcards"><h2>Latest postcards</h2><ul className="card-wall">{latest.map(c=><MiniCard key={c.id} country={c}/>)}</ul></section>}
  </div>
  {due.length>0&&reviewRow}
  <DayStreak days={days} today={day.key}/>
  <YesterdayResult today={day.key} posts={savedPosts()}/>
  {!due.length&&reviewRow}
  <details className="custom-game more-ways"><summary>More ways to play<small>One region, practice, custom game</small></summary>
   {data&&<RegionPicker countries={data.countries} passport={passport} onPlay={playRegion}/>}
   <Strengths skills={skills} onPractise={kind=>{drillKind.current=kind;start("drill")}}/>
   <section className="custom-section" aria-label="Custom game"><h2>Custom game</h2>
   <div className="custom-grid">
    <label>Measure<select aria-label="Measure" value={filter} onChange={e=>{const value=e.target.value as Metric|"all";setFilter(value);if(style!=="mixed"&&value!=="all"&&!availableTypes(value).includes(style))setStyle("mixed")}}><option value="all">All measures</option>{data&&Array.from(new Set(Object.values(data.metrics).map(m=>m.group??"World"))).map(group=><optgroup key={group} label={group}>{Object.entries(data.metrics).filter(([,m])=>(m.group??"World")===group).map(([key,m])=><option key={key} value={key}>{m.label}{m.coverage!==data.countries.length?` · ${m.coverage} countries`:""}</option>)}</optgroup>)}</select></label>
    <label>Question style<select aria-label="Question style" value={style} onChange={e=>{const value=e.target.value as Kind|"mixed";setStyle(value);if(value!=="mixed"&&filter!=="all"&&!availableTypes(filter).includes(value))setFilter("all")}}><option value="mixed">Mixed</option>{Object.entries(modeNames).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
    <label>City pool<select aria-label="City population pool" value={cityMinimum} onChange={e=>setCityMinimum(Number(e.target.value))}><option value="1000000">1 million+ people</option><option value="100000">100,000+ people</option></select></label>
   </div>
   <button type="button" className="primary" disabled={!data} onClick={()=>start("practice")}>Start custom game <ArrowRight size={17}/></button>
   </section>
  </details>
  </>}
  <QuizHelp/>
 </section>}

 {screen==="play"&&round&&meta&&<div className="play-screen">
  {welcome&&<h1 className="welcome-title">How well do you know <em>the world?</em></h1>}
  <div className="hud" role="group" aria-label="Game status">
   {!welcome&&<button type="button" className="hud-quit" aria-label="Quit to menu" title="Quit to menu" onClick={()=>leave(()=>setScreen("start"))}><X size={18}/></button>}
   <div className="hud-mode"><strong>{welcome?"Question 1":modeName}</strong><span>{welcome?`of ${length}`:mode==="survival"?`Question ${number}`:`${number} of ${length}`} · {level[0].toUpperCase()+level.slice(1)}</span></div>
   {mode==="survival"?<div className="hud-lives" role="img" aria-label={`${lives} of ${LIVES} lives left${winBack===null?"":`. ${winBack} of ${WIN_BACK} correct in a row to win one back`}`}>{Array.from({length:LIVES},(_,i)=><Heart key={i} size={18} className={`${i<lives?"alive":"lost"}${wonLife&&i===lives-1?" won":""}`}/>)}{winBack!==null&&<span>{winBack} of {WIN_BACK} to win back a life</span>}</div>
    :<div className="hud-dots" role="img" aria-label={`Question ${number} of ${length}. ${correctCount} correct so far.`}>{Array.from({length},(_,i)=><span key={i} className={log[i]?markOf(log[i].result):i===number-1?"current":""}/>)}</div>}
   <div className={`hud-streak ${streak>1?"on":""}`} aria-label={`Streak ${streak}`}><Flame size={16} aria-hidden="true"/>{streak}</div>
   <div className="hud-points" aria-label={`${points} points`}><AnimatedNumber value={points} motion={motion}/><small>pts</small></div>
   {rival&&<p className="hud-rival">Friend {rivalPoints.toLocaleString("en-US")} pts{log.length>0&&<> · <strong>{lead>0?`you lead by ${lead}`:lead<0?`you trail by ${-lead}`:"level"}</strong></>}</p>}
   {clock&&<div className={`hud-timer ${answered?"stopped":""}`} key={number} aria-hidden="true"><i/></div>}
  </div>
  <section className={`game-card ${answered?(last?.result.correct?"is-correct":"is-revealed"):""}`} aria-label="Question">
  <div className="question-head"><div className="metric-label"><span className="kind-chip"><Icon size={15} aria-hidden="true"/>{labels[round.type]}</span>{meta.unit&&!isExtra(round)&&<span>{meta.unit}</span>}</div><h2>{questionTitle(round)}</h2>{helpFor(round)&&<p>{helpFor(round)}</p>}</div>
  <div className={`play-area round-${round.type}`}>
  {isExtra(round)&&<ExtraRound round={round} answer={extraAnswer} onChange={setExtraAnswer} answered={answered} motion={motion}/>}
  {round.type==="compare"&&<div className="compare-grid">{round.countries.map((c,i)=>{const right=c.id===sorted[0].id,mine=selection===i;return <button key={c.id} className={`country-choice postcard ${mine?"selected":""} ${answered?(right?"correct":mine?"incorrect":"muted"):""}`} disabled={answered} onClick={()=>setSelection(i)}>
   <Picture country={c}/>{answered&&right&&mine&&<Postmark country={c} date={day.label}/>}
   {answered&&(right||mine)&&<span className={`card-tag ${right?"verdict-right":"verdict-wrong"}`} role={mine?"status":undefined}>{right?<Check size={16}/>:<X size={16}/>}{right?(mine?"Correct":"Correct answer"):"Your choice"}</span>}
   <span className="card-bar"><span className="country-name">{c.name}</span>{answered&&<strong className="value-reveal">{formatValue(Number(c[round.metric]),round.metric)}</strong>}</span></button>})}<span className="versus">or</span></div>}
  {round.type==="insert"&&<div className="closest-game"><div className="closest-target"><Shape country={round.target!}/><div><span className="eyebrow">HIDDEN COUNTRY</span><strong>{round.target!.name}</strong><span className="closest-value">{answered?formatValue(Number(round.target![round.metric]),round.metric):"?"}</span></div></div><div className="closest-grid">{round.countries.map((c,i)=><button key={c.id} className={`country-choice closest-option ${selection===i?"selected":""} ${answered?(i===correctIndex?"correct":selection===i?"incorrect":"muted"):""}`} disabled={answered} aria-pressed={selection===i} onClick={()=>setSelection(i)}><Shape country={c}/><span className="country-name">{c.name}</span><strong className="closest-value">{formatValue(Number(c[round.metric]),round.metric)}</strong>{answered&&i===correctIndex&&<span className="tile-verdict verdict-right"><Check size={17}/>Closest</span>}{answered&&selection===i&&i!==correctIndex&&<span className="tile-verdict verdict-wrong"><X size={17}/>Your choice</span>}</button>)}</div></div>}
  {round.type==="rank"&&<CountryRanking key={round.countries.map(c=>c.id).join('|')+round.metric} round={round} answer={extraAnswer} onChange={setExtraAnswer} answered={answered} motion={motion}/>}
  </div>
  {answered&&last&&last.result.correct&&motion&&<div className="celebration" aria-hidden="true">{Array.from({length:16},(_,i)=><i className="confetti-piece" key={i} style={{background:["#d77c48","#b3cb7d","#42664d","#e9c47a"][i%4]}}/>)}</div>}
  {answered&&last&&<div className={`verdict ${markOf(last.result)}`} role="status">
   <div className="verdict-main"><span className="verdict-icon" aria-hidden="true">{last.result.correct?<Check size={20}/>:last.result.fraction>0?<Minus size={20}/>:<X size={20}/>}</span><strong>{headline}</strong><span className="verdict-points">+{last.award.total}<small>pts</small></span></div>
   {(!!last.award.streak||!!last.award.speed||(mode==="survival"&&!last.result.correct)||wonLife)&&<p className="verdict-breakdown">{last.award.base} for the answer{last.award.streak?` · +${last.award.streak} streak`:""}{last.award.speed?` · +${last.award.speed} speed`:""}{mode==="survival"&&!last.result.correct?` · one life lost, ${lives} left`:""}{wonLife&&<strong className="life-won"> · {WIN_BACK} in a row: you won back a life</strong>}</p>}
   {justStamped.length>0&&<p className="verdict-stamp">New postcard{justStamped.length>1?"s":""}: <strong>{justStamped.map(id=>data!.countries.find(c=>c.id===id)!.name).join(", ")}</strong></p>}
   {data&&justStamped.length>0&&<BadgeNews list={newBadges(data.countries,passport,justStamped)}/>}
   {round.type!=="compare"&&<p className="verdict-fact">{round.type==="insert"?`${round.target!.name} is closest to ${round.countries[correctIndex].name}. `:""}{explanation(round,extraAnswer)}</p>}
   <RevealFigure round={round} answer={extraAnswer}/>
   <details className="see-data"><summary>See the data</summary><RevealDetails round={round} answer={extraAnswer} motion={motion} source={meta} onSources={()=>setSources(true)}/></details>
  </div>}
  <div className={`game-actions ${answered||needsCheck(round)?"":"quiet"}`}><span>{answered&&over?(mode==="survival"?"Out of lives.":"That was the last question."):`${meta.source} · ${meta.year}`}</span>{answered?<button className="primary" onClick={next}>{over?"See results":"Next question"}<ArrowRight size={17}/></button>:needsCheck(round)&&<button className="primary" onClick={submit} disabled={!ready}>Check answer <ArrowRight size={17}/></button>}</div>
  {welcome&&!answered&&<div className="welcome-foot"><p>Ten easy questions. No account needed.</p><button type="button" className="text-button" onClick={seeAll}>See all game modes</button></div>}
  {(!welcome||answered)&&<div className="question-report-action"><button type="button" className="text-button" onClick={()=>feedback.current?.report(questionReport(round,questionTitle(round),[`Game: ${modeName}`,`Difficulty: ${level}`,`City pool: ${mode==="practice"?cityMinimum:1000000}`,`Measure filter: ${mode==="practice"?filter:"all"}`,`Style: ${mode==="practice"?style:"mixed"}`],number,answered,selection,extraAnswer,`${meta.source} · ${meta.year}`))}>Report this question</button></div>}
  </section>
 </div>}

 {screen==="passport"&&data&&<PassportView data={data} countries={data.countries} passport={passport} onBack={()=>setScreen(backTo)} onHunt={()=>start("hunt")} onRegion={playRegion} onSave={isEmpty(progress)?null:()=>setSaving(true)}/>}

 {screen==="done"&&<section className="done" aria-label="Results">
  <p className="start-kicker">{mode==="daily"?`Daily trail · ${labelOf(trailDay.current)}`:modeName+(mode==="classic"||mode==="challenge"?` · ${run.current?.difficulty}`:mode==="hunt"||mode==="region"?` · ${difficulty}`:"")}</p>
  <h2>{rival?lead>0?`You win by ${lead.toLocaleString("en-US")}.`:lead<0?`Your friend wins by ${(-lead).toLocaleString("en-US")}.`:"A dead heat.":mode==="retry"?missedCount?`${correctCount} of ${log.length} this time.`:"You got them all this time.":mode==="review"?missedCount?`You remembered ${correctCount} of ${log.length}.`:"You remembered them all.":mode==="region"?`${correctCount} of ${log.length} in ${regionTitle}.`:mode==="drill"?`${correctCount} of ${log.length} on ${modeNames[drillKind.current]}.`:mode==="hunt"?`You found ${fresh.length} of ${log.length}.`:mode==="survival"?`You lasted ${log.length} question${log.length===1?"":"s"}.`:correctCount>=9?"A worldly performance.":correctCount>=6?"Solid ground.":correctCount>=3?"Your world just got bigger.":"So much left to discover."}</h2>
  <div className="big-score"><AnimatedNumber value={points} motion={motion}/><span> pts</span></div>
  <p className="done-line">{correctCount} of {log.length} correct · best streak {bestStreak}{newBest?" · new personal best":mode==="classic"&&records.classic[difficulty]?` · best ${records.classic[difficulty].toLocaleString("en-US")}`:mode==="survival"&&records.survival?` · best ${records.survival.toLocaleString("en-US")}`:""}</p>
  {rival?<div className="duel">{([["You",points,log.map(e=>markOf(e.result))],["Friend",sum(rival.scores),rival.marks]] as [string,number,Mark[]][]).map(([who,total,marks])=><div key={who}><strong>{who}</strong><div className="done-marks" role="img" aria-label={`${who}: ${marks.filter(m=>m==="full").length} of ${marks.length} correct`}>{marks.map((m,i)=><span key={i} className={m}/>)}</div><b>{total.toLocaleString("en-US")}</b></div>)}</div>
   :<div className="done-marks" role="img" aria-label="Result of each question">{log.map((e,i)=><span key={i} className={markOf(e.result)}/>)}</div>}
  {mode==="daily"&&playedToday&&playedToday.points!==points&&<p className="start-note">Your first run today counts: {playedToday.points.toLocaleString("en-US")} pts. This one was practice.</p>}
  {mode==="retry"&&<p className="start-note">A second try stamps your passport, but doesn’t count towards best scores or the leaderboard.</p>}
  {regionBadge&&<p className="start-note">{regionBadge.earned?`Every country in ${regionTitle} is stamped.`:`${regionBadge.have} of ${regionBadge.total} countries in ${regionTitle} stamped.`}</p>}
  {mode==="review"?<p className="start-note">{[clearedCount&&`${clearedCount} cleared`,correctCount>clearedCount&&`${correctCount-clearedCount} back in a few days`,missedCount&&`${missedCount} back tomorrow`].filter(Boolean).join(" · ")}<br/>Reviews don’t count towards best scores or the leaderboard.</p>
   :mode!=="retry"&&missedCount>0&&<p className="start-note">{missedCount===1?"The one you missed comes":`The ${missedCount} you missed come`} back in Review tomorrow.</p>}
  {mode==="daily"&&<DayStreak days={days} today={day.key}/>}
  {data&&fresh.length>0&&<LitMap countries={data.countries} passport={passport} ids={fresh} onOpen={openPassport}/>}
  <div className="done-actions"><button type="button" className="primary" onClick={()=>start(again)}>{again==="hunt"?<Globe2 size={16}/>:<RotateCcw size={16}/>}{againLabel}</button>{missedCount>0&&<button type="button" className="pill" onClick={()=>start("retry")}><RotateCcw size={15}/>{missedCount===1?"Try the one you missed":`Try the ${missedCount} you missed`}</button>}<button type="button" className="pill" onClick={()=>void share()}>{canReplay?<Swords size={15}/>:<Share2 size={15}/>}<span role="status">{copied?"Copied to clipboard":rival?"Challenge them back":canReplay?"Challenge a friend":"Share result"}</span></button><button type="button" className="pill" onClick={()=>setScreen("start")}><HomeIcon size={15}/>Menu</button></div>
  {data&&<NewStamps countries={data.countries} passport={passport} ids={fresh} count={data.countries.filter(c=>passport[c.id]).length} onOpen={openPassport}/>}
  {mode==="daily"&&<Leaderboard key={trailDay.current} day={trailDay.current} label={labelOf(trailDay.current)} entry={boardEntry(records.daily?.date===trailDay.current?records.daily:null)}/>}
  <h3>Question by question</h3>
  <ol className="review">{log.map((e,i)=>{const I=icons[e.kind];return <li key={i} className={markOf(e.result)}><span className="review-mark" aria-label={e.result.correct?"Correct":e.result.fraction>0?"Partly right":"Missed"}>{e.result.correct?<Check size={16}/>:e.result.fraction>0?<Minus size={16}/>:<X size={16}/>}</span><div><strong>{e.title}</strong><span><I size={13} aria-hidden="true"/>{e.summary}</span></div><b>+{e.award.total}</b></li>})}</ol>
 </section>}

 <PageFeedback ref={feedback} playing={screen==="play"} turn={number}/>
 <footer><span><Globe2 size={14}/> Made for the curious.</span><nav aria-label="Page links"><a href="../about.html">About</a><a href="mailto:hello@madeclear.ca">Contact</a>{screen!=="play"&&<a href="#page-feedback">Feedback</a>}<a href="../about.html#feedback-privacy">Privacy</a></nav><span>Real places. Real data.</span></footer></main>
 {saving&&<SaveProgress progress={progress} url={progressUrl(SITE,progress)} onClose={()=>setSaving(false)}/>}
 {leaving&&<QuitDialog review={mode==="review"} answered={log.length} total={mode==="survival"?null:length} onStay={()=>setLeaving(null)} onQuit={()=>{const{go}=leaving;setLeaving(null);go()}}/>}
 {sources&&<div className="modal-backdrop" onClick={()=>setSources(false)}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="source-title" onClick={e=>e.stopPropagation()}><button autoFocus className="close" aria-label="Close sources" onClick={()=>setSources(false)}><X size={22}/></button><div className="eyebrow">BEHIND THE ATLAS</div><h2 id="source-title">Good questions need good data.</h2><p>Fixed snapshots; numerical questions use matched years, cohorts or periods. Language estimates use CLDR’s mixed underlying dates, labelled in the question. Missing values are excluded.</p><div className="difficulty-method"><h3>How scoring works</h3><p>Each answer earns 100 points × difficulty (easy ×1, medium ×1.5, hard ×2) × how close it was. Pins and estimates score more the closer they are, and still earn something up to three times the accepted range. Podiums earn credit for each pair in the right order; an insertion one place off earns 40%. Each correct answer in a row adds 10 points, up to 50. With the speed bonus on, a correct answer adds up to 50 more: full within 5 seconds, none after 25. The daily trail is always medium and untimed.</p><h3>How difficulty works</h3><p>Relative gap = |A − B| ÷ max(|A|, |B|). Wider gaps tend to be easier.</p><p>For population, area and other wide-range measures, two-country comparisons use hard at 25% gap or less, medium between 25% and 65%, and easy at 65% or more. For bounded measures and multi-item questions, we use the widest, middle and closest thirds of eligible sampled questions for that measure and style. Rankings use the closest adjacent pair; insertion uses the closest target–anchor pair. Historical growth rounds score the gap between population indices (2000 = 100), while answers compare percentage growth. Thresholds are reproducible for the same data, rather than calibrated from player results.</p><p>City questions use familiarity as well: easy keeps each country’s largest city plus capitals and megacities among its top three; medium uses the four largest per country; hard the ten largest. City rankings exclude gaps below 3% to avoid near ties in modelled populations. Estimates adjust their stated tolerance. Pins accept 700 / 350 / 150 km for easy / medium / hard. In border questions the exception is a nearby country that does not touch the target; harder questions use closer ones. Flag, capital and city-to-country questions draw wrong options from other regions on easy and from the same region on hard.</p><p>“Which country is this?” starts with population, GDP per person and the country’s most unusual figure among six neutral measures. Easy asks about countries with at least 30 million people, medium at least 5 million, hard any. The other five options differ clearly from the answer in population or GDP per person, less so on hard. Each hint lowers the points: 80%, 60%, then 40%.</p><p>Language questions compare estimated functional users, including first and second languages, from CLDR 49. Underlying dates vary. The leader needs at least one million users. Winner–runner-up gaps below 15% are excluded; hard is 15–25%, medium above 25% and below 65%, easy at least 65%. These are gameplay guards, not confidence intervals.</p><p>Uncertain happiness comparisons, overlapping approximate doctorate intervals, and values tied after rounding are excluded. Height comparisons require a 2 cm gap; the exported data has no confidence intervals, so that rule does not establish statistical significance.</p><p>When no measure is chosen, familiar measures such as population, land area, life expectancy and GDP per person come up more often than specialised ones.</p></div>{data&&<div className="source-item"><a href={data.citySource.url} target="_blank" rel="noreferrer">{data.citySource.label} <ExternalLink size={13}/></a><small>{data.citySource.source} · {data.citySource.year}</small><p>{data.citySource.definition}</p><p>6,172 urban areas across 180 countries/areas; 511 above one million. Licensed CC BY 3.0 IGO. Each ranking uses three different UN country/area entries. City and country names are shown in their common English form; the UN spellings are in the data download. Capitals follow the UN file; countries with split or contested capitals are not asked.</p></div>}{data&&data.sources.map(m=><div className="source-item" key={m.label}><a href={m.url} target="_blank" rel="noreferrer">{m.label} <ExternalLink size={13}/></a><small>{m.source} · {m.year}</small><p>{m.definition}</p></div>)}{data&&Object.entries(data.metrics).map(([k,m])=><div className="source-item" key={k}><a href={m.url} target="_blank" rel="noreferrer">{m.label} <ExternalLink size={13}/></a><small>{m.source} · {m.year} · {m.coverage} countries</small><p>{m.definition}</p></div>)}{data&&Object.values(data.clueSources??{}).map(m=><div className="source-item" key={m.label}><a href={m.url} target="_blank" rel="noreferrer">{m.label} <ExternalLink size={13}/></a><small>{m.source} · {m.year} · {data.countries.length} countries</small><p>{m.definition}</p></div>)}<div className="source-item"><a href={languageMetadata.url} target="_blank" rel="noreferrer">Language-use estimates · Unicode CLDR 49 <ExternalLink size={13}/></a><small>{languageEntries.length} languages · mixed source years</small><p>{languageMetadata.definition}</p><details><summary>Unicode data licence</summary><pre className="language-license">{languageMetadata.licenseText}</pre></details></div><div className="source-item"><a href="https://github.com/lipis/flag-icons" target="_blank" rel="noreferrer">National flags · flag-icons <ExternalLink size={13}/></a><p>Open flag drawings under the MIT licence, matched by ISO 3166 code.</p></div><div className="source-item"><a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noreferrer">Country outlines · Natural Earth <ExternalLink size={13}/></a><p>Public-domain, simplified 1:110m shapes. Main landmass shown, independently fitted to each frame; outlines do not show relative sizes or all territories. Crimea is not highlighted as part of either Russia or Ukraine.</p></div><p className="method-note">{data?.countries.length??89} countries for numerical comparisons, plus a worldwide UN city pool. Height uses the 1996 birth cohort, estimated at age 18 in 2014; it is not a current whole-population average. Time-use topics are excluded because the accessible table mixes national survey years. Snapshots refresh manually.</p><p className="data-downloads"><a href={dataUrl} download="atlas-play-data.json">Download data &amp; derived border lists</a> · <a href={visualDataUrl} download="atlas-play-visual-context.json">Visual context data &amp; sources</a> · <a href={referenceDataUrl} download="atlas-play-reference-scales.json">Reference scale data</a> · <a href={languageDataUrl} download="atlas-play-language-estimates.json">Language estimates &amp; licence</a> · <a href={borderLicenseUrl} download="border-license.txt">Border-data license</a></p></section></div>}
 </div>
}
