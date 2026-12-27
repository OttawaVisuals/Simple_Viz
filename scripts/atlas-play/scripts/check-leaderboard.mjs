import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {onRequest,trailTotal,checkName,weekStart,NAME_LIMITS} from '../../../functions/api/atlas-scores.js';
import {firstWords,secondWords,randomName,isName,nameText,cleanInitials} from '../lib/player-names.ts';
import {awardPoints} from '../lib/game.ts';
import * as posts from '../lib/posts.ts';

// The word lists and the server's limits must agree.
assert.deepEqual([firstWords.length,secondWords.length],[NAME_LIMITS.first,NAME_LIMITS.second]);
assert.equal(new Set(firstWords).size+new Set(secondWords).size,80);
for(let i=0;i<500;i++){const n=randomName();assert.ok(isName(n)&&checkName(n)==='ok',n)}
assert.equal(nameText('4.11.42'),'Brisk Heron 42');assert.equal(nameText('SIM'),'SIM');assert.equal(nameText('99.99.99'),'Mystery Traveller');
for(const n of ['0.0.10','39.39.99','SIM','ZZQ'])assert.ok(isName(n)&&checkName(n)==='ok',n);
for(const n of ['40.0.10','0.40.10','0.0.9','0.0.100','00.0.10','sim','SI','SIMO','S1M','ÉAB','SIM\n','<b>','',null,5,['SIM']])assert.ok(!isName(n)||n==='00.0.10',String(n));
for(const n of ['40.0.10','0.40.10','0.0.9','0.0.100','00.0.10','sim','SI','SIMO','S1M','ÉAB','SIM\n','<b>','',null,5,['SIM']])assert.equal(checkName(n),'invalid',String(n));
assert.equal(checkName('KKK'),'blocked');
assert.deepEqual(['sim','é1ab','s i m o n','42','ñoß'].map(cleanInitials),['SIM','EAB','SIM','','NOS']);

// Every score the game can award on a daily trail is accepted, and the totals agree.
for(let run=0;run<3000;run++){let streak=0;const scores=[],marks=[];
 for(let i=0;i<10;i++){const kind=Math.random(),correct=kind<.5,fraction=correct?2/3+Math.random()/3:kind<.75?Math.random()*.66:0,a=awardPoints({fraction,correct},'medium',streak);scores.push(a.total);marks.push(correct?'f':fraction>0?'p':'m');streak=correct?streak+1:0}
 assert.equal(trailTotal(scores,marks.join('')),scores.reduce((x,y)=>x+y,0),JSON.stringify([scores,marks]))}
const perfect=[150,160,170,180,190,200,200,200,200,200];
assert.equal(trailTotal(perfect,'ffffffffff'),1850);
for(const [s,m] of [[perfect.map(n=>n+1),'ffffffffff'],[Array(10).fill(200),'ffffffffff'],[[1,...Array(9).fill(0)],'mmmmmmmmmm'],[perfect.slice(1),'ffffffffff'],[perfect,'fffffffff'],[perfect.map(String),'ffffffffff'],['x','ffffffffff'],[Array(10).fill(1.5),'pppppppppp']])assert.equal(trailTotal(s,m),null);

// A stand-in for D1 on real SQLite, using the real migration.
const sql=new DatabaseSync(':memory:');
const FEEDBACK_DB={prepare(text){const s=sql.prepare(text);const bound=args=>({bind:(...a)=>bound(a),first:async()=>s.get(...args)??null,all:async()=>({results:s.all(...args)}),run:async()=>s.run(...args)});return bound([])}};
const env={FEEDBACK_DB,FEEDBACK_HASH_KEY:'test-only'},site='https://example.test',url=site+'/api/atlas-scores';
const quiet=console.error;console.error=()=>{};
const get=async q=>{const r=await onRequest({env,request:new Request(url+q)});return{status:r.status,body:await r.json()}};
assert.equal((await get('?day=2026-12-27')).status,503,'Missing table is reported, not thrown');console.error=quiet;
for(const file of ['0002_atlas_scores','0003_atlas_week'])sql.exec(await readFile(new URL(`../../../migrations/${file}.sql`,import.meta.url),'utf8'));
const today=new Date().toISOString().slice(0,10),shift=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10);
const player=n=>'player-'+String(n).padStart(12,'0');
const post=async(change={},{ip='1.1.1.1',origin=site,type='application/json',raw}={})=>{const r=await onRequest({env,request:new Request(url,{method:'POST',headers:{origin,'content-type':type,'cf-connecting-ip':ip},body:raw??JSON.stringify({day:today,player:player(1),name:'4.11.42',scores:perfect,marks:'ffffffffff',...change})})});return{status:r.status,body:await r.json()}};
const low={scores:[150,...Array(9).fill(0)],marks:'fmmmmmmmmm'};

let r=await post(low);assert.equal(r.status,200);assert.deepEqual([r.body.rank,r.body.total,r.body.you.points],[1,1,150]);
r=await post();assert.deepEqual([r.body.you.points,r.body.total],[150,1],'The first score of the day stands');
r=await post({player:player(2)});assert.deepEqual([r.body.rank,r.body.total],[1,2]);
r=await post({player:player(3),...low});assert.deepEqual([r.body.rank,r.body.top.map(e=>e.rank)],[2,[1,2,2]],'Equal scores share a rank');
r=await get(`?day=${today}&points=100`);assert.deepEqual([r.status,r.body.rank,r.body.total],[200,4,3]);
assert.deepEqual(Object.keys(r.body.top[0]).sort(),['marks','name','points','rank'],'No keys or times are exposed');
assert.equal((await get('')).status,400);assert.equal((await get(`?day=${today}&points=1e9`)).status,400);

for(const change of [{day:shift(-3)},{day:shift(3)},{day:5},{player:'short'},{player:null},{name:'40.0.10'},{name:'0.0.9'},{name:'<b>'},{name:'Simon'},{name:[4,11,42]},{scores:perfect.map(()=>200)},{marks:'xxxxxxxxxx'}])assert.equal((await post({player:player(9),...change})).status,400,JSON.stringify(change));
r=await post({player:player(4),name:'SIM',...low});assert.deepEqual([r.status,r.body.you.name],[200,'SIM'],'Initials are accepted');assert.ok(r.body.top.some(e=>e.name==='SIM')&&r.body.top.some(e=>e.name==='4.11.42'));
r=await post({player:player(5),name:'KKK'});assert.equal(r.status,422);assert.match(r.body.error,/initials/);assert.equal((await get(`?day=${today}`)).body.total,4,'Refused initials are not saved');
assert.equal((await post({},{origin:'https://other.test'})).status,403);
assert.equal((await post({},{type:'text/plain'})).status,415);
assert.equal((await post({},{raw:'{'})).status,400);assert.equal((await post({},{raw:'null'})).status,400);
assert.equal((await post({},{raw:'"'+'x'.repeat(3000)+'"'})).status,413);
assert.equal((await onRequest({env,request:new Request(url,{method:'DELETE'})})).status,405);
assert.equal((await onRequest({env:{},request:new Request(url)})).status,503);

// One connection is capped, others are not, and old days are cleared.
sql.prepare("INSERT INTO atlas_scores (day,points,marks,name,player_key,network_key) VALUES (?,1,'pmmmmmmmmm','0.0.10','old','old')").run(shift(-40));
let limited=0;for(let i=10;i<75;i++)if((await post({player:player(i)},{ip:'2.2.2.2'})).status===429)limited++;
assert.equal(limited,5);assert.equal((await post({player:player(99)},{ip:'3.3.3.3'})).status,200);
r=await get('?day='+today);assert.equal(r.body.top.length,10);assert.equal(r.body.total,65);
assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM atlas_scores WHERE day < ?').get(shift(-30)).n,0,'Old days are deleted');
// Weeks run Monday to Sunday, by the same rule in the page and on the server.
for(let i=0;i<800;i++){const d=new Date(Date.UTC(2025,11,1+i)).toISOString().slice(0,10),w=weekStart(d);assert.equal(w,posts.weekStart(d));assert.equal(new Date(w).getUTCDay(),1);assert.ok(w<=d&&Date.parse(d)-Date.parse(w)<7*864e5)}
{const clock=Date.now;let at=Date.parse('2027-03-01T12:00:00Z');Date.now=()=>at;// a Monday
 const on=async(day,n,change)=>{at=Date.parse(day+'T12:00:00Z');const x=await post({day,player:player(n),...change},{ip:'9.9.9.'+n});assert.equal(x.status,200)};
 await on('2027-03-01',201,{name:'AAA'});await on('2027-03-02',201,{name:'BBB',...low});await on('2027-03-02',202,{name:'ZOE'});await on('2027-03-07',203,{name:'LOW',...low});await on('2027-03-08',201,{name:'NEW'});
 sql.prepare("INSERT INTO atlas_scores (day,points,marks,name,player_key,network_key) VALUES ('2027-03-03',90,'pmmmmmmmmm','OLD','old1','old')").run();
 r=await get('?day=2027-03-04&span=week&points=2000');assert.equal(r.status,200);assert.deepEqual([r.body.week,r.body.total,r.body.rank],['2027-03-01',4,1]);
 assert.deepEqual(r.body.top,[{rank:1,name:'BBB',points:2000,days:2},{rank:2,name:'ZOE',points:1850,days:1},{rank:3,name:'LOW',points:150,days:1},{rank:4,name:'OLD',points:90,days:1}],'Days add up under the latest name');
 r=await get('?day=2027-03-08&span=week');assert.deepEqual([r.body.total,r.body.top[0].points,r.body.rank],[1,1850,undefined],'A new week starts from nothing');
 const keys=sql.prepare("SELECT DISTINCT week_key FROM atlas_scores WHERE name IN ('AAA','BBB','NEW')").all();assert.equal(keys.length,2,'One key within a week, another the week after');
 assert.equal((await get('?day=2027-03-04&span=year')).status,400);assert.equal((await get('?day=2027-99-99')).status,400);Date.now=clock}
// Scores remembered in the browser.
{const {parsePosts,addPost,weekOf,dayBefore}=posts,a={day:'2027-03-01',name:'SIM',points:900},b={day:'2027-03-02',name:'4.11.42',points:100};
 assert.deepEqual(parsePosts(null,JSON.stringify(a)),[a],'The single post older pages kept is read');for(const bad of ['{','5','[null,{"day":"x"}]','[{"day":"2027-03-01","name":"<b>","points":1}]'])assert.deepEqual(parsePosts(bad),[]);
 assert.deepEqual(addPost([a],b),[a,b]);assert.deepEqual(addPost([a],{...a,points:5}),[{...a,points:5}]);assert.deepEqual(addPost([a],{...b,day:'2027-03-15'}).length,1,'Kept for two weeks');
 assert.deepEqual(weekOf([a,b],'2027-03-07'),{points:1000,days:2,name:'4.11.42'});assert.equal(weekOf([a,b],'2027-03-08'),null);assert.equal(dayBefore('2027-03-01'),'2027-02-28')}
const stored=JSON.stringify(sql.prepare('SELECT * FROM atlas_scores').all());assert.ok(!stored.includes('1.1.1.1')&&!stored.includes('player-0'),'No raw address or player id is stored');
console.log('PASS leaderboard: possible scores only, first score stands, shared ranks, weekly totals, limits, clean-up and no raw identifiers.');
