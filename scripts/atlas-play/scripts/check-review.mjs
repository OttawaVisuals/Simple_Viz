import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {closestIndex,explanation,generateRound,modeNames,normalizeDataset,roundSource,scoreAnswer,seededRandom} from '../lib/game.ts';
import {questionTitle} from '../lib/presentation.ts';
import {questionKey} from '../lib/skills.ts';
import {addMiss,addReview,daysAfter,dueReviews,isWaiting,loadRound,MOST,nextReview,parseReviews,reorder,saveRound} from '../lib/review.ts';
const data=normalizeDataset(JSON.parse(readFileSync(new URL('../public/data/countries.json',import.meta.url),'utf8'))),rng=seededRandom('review');
const plain=r=>JSON.parse(JSON.stringify(r)),kinds=Object.keys(modeNames);let size=0,count=0,moved=0;
const right=r=>r.type==='compare'||r.type==='history'?null:r.choices?.[r.answer].id??r.options?.[r.answer]??r.countries[r.answer]?.id;
for(const kind of kinds)for(const difficulty of ['easy','medium','hard'])for(let i=0;i<25;i++){
 const r=generateRound(data,'all',undefined,false,kind,{difficulty,rng}),text=JSON.stringify(saveRound(r)),back=loadRound(data,JSON.parse(text));
 assert.deepEqual(plain(back),plain(r),`${kind} changed when saved`);size+=text.length;count++;
 // Another order of answers is the same question with the same right answer.
 const other=reorder(back,rng);assert.equal(questionKey(other),questionKey(r));assert.equal(questionTitle(other),questionTitle(r));if(r.answer!==undefined)assert.equal(right(other),right(r),kind);
 if(JSON.stringify(plain(other))!==JSON.stringify(plain(back)))moved++;
 assert.ok(explanation(other,{choice:0,estimate:1,pin:[0,0],ranking:[],cities:[]})&&roundSource(data,other).source);
 if(r.answer!==undefined)assert.ok(scoreAnswer(other,null,other.countries,{choice:other.answer}).correct,kind);
 if(kind==='insert')assert.ok(scoreAnswer(other,closestIndex(other),other.countries,{}).correct)}
assert.ok(moved>count*.35,'Answers change places');assert.ok(size/count*MOST<60_000,'A full list stays small');
// The schedule, across a month, a year and a leap day.
assert.deepEqual([daysAfter('2026-12-31',1),daysAfter('2028-02-28',1),daysAfter('2026-03-08',7)],['2027-01-01','2028-02-29','2026-03-15']);
const make=kind=>generateRound(data,'all',undefined,false,kind,{difficulty:'medium',rng}),flag=make('flag'),pin=make('pin');
let list=addMiss([],flag,'medium','2026-12-27');assert.equal(dueReviews(list,'2026-12-27').length,0);assert.deepEqual(nextReview(list,'2026-12-27'),{day:'2026-12-28',count:1});
assert.equal(dueReviews(list,'2026-12-28').length,1);list=addReview(list,flag,true,'2026-12-28');assert.equal(list[0].due,'2026-12-31');
list=addReview(list,flag,true,'2027-01-02');assert.equal(list[0].due,'2027-01-09','Counted from the day it was answered');
const cleared=addReview(list,flag,true,'2027-01-09');assert.ok(!isWaiting(cleared,flag));assert.equal(nextReview(cleared,'2027-01-09'),null);
const missed=addReview(list,flag,false,'2027-01-09');assert.deepEqual([missed[0].step,missed[0].due],[0,'2027-01-10']);
// Missing the same question again starts it over and never lists it twice.
const again=addMiss(list,reorder(flag,rng),'hard','2027-01-05');assert.deepEqual([again.length,again[0].step,again[0].due],[1,0,'2027-01-06']);
const two=addMiss(list,pin,'easy','2027-01-01');assert.deepEqual(dueReviews(two,'2027-01-20').map(x=>x.round.type),['pin','flag'],'Longest waiting first');
let many=[];for(let i=0;i<MOST+15;i++)many=addMiss(many,{...pin,city:data.globalCities[i]},'easy','2026-12-27');assert.equal(many.length,MOST);
// Saved text: unreadable or outdated questions are left out, the rest stay.
assert.deepEqual(parseReviews(JSON.stringify(two),data),plain(two));
for(const bad of [null,'','{','{}','5','[null,5,{}]','[{"key":"a","level":"easy","step":0,"due":"2026-12-28"}]'])assert.deepEqual(parseReviews(bad,data),[]);
const broken=[{...two[0],step:3},{...two[0],due:'soon'},{...two[0],level:'x'},{...two[0],round:{...two[0].round,target:'ZZZ'}},{...two[0],round:{...two[0].round,type:'constructor'}},{...two[0],round:{...two[0].round,answer:9}}];
assert.equal(parseReviews(JSON.stringify([...broken,two[1]]),data).length,1);
console.log(`PASS review: ${count} questions in all 13 styles return unchanged, 1/3/7-day schedule, damaged lists. About ${Math.round(size/count)} characters a question.`);
