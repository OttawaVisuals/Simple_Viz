import assert from 'node:assert/strict';
import {LIVES,WIN_BACK,livesAfter,winBackCount} from '../lib/survival.ts';
/** Plays a run written as + for correct and - for missed. Returns the lives and the counter after each answer, stopping when lives run out. */
function play(run){let lives=LIVES,row=0;const steps=[];for(const a of run){const ok=a==='+';row=ok?row+1:0;lives=livesAfter(lives,ok,row);steps.push([lives,winBackCount(lives,row)]);if(!lives)break}return steps}
const end=run=>play(run).at(-1);
assert.deepEqual([LIVES,WIN_BACK],[3,5]);assert.equal(winBackCount(LIVES,0),null,'No counter at the start');
assert.deepEqual(play('---'),[[2,0],[1,0],[0,null]],'Three misses still end the run');
assert.deepEqual(play('-+++++'),[[2,0],[2,1],[2,2],[2,3],[2,4],[3,null]],'Five in a row wins one back');
assert.deepEqual(end('-++++-'),[1,0],'A miss at four starts the count again');
assert.deepEqual(end('--+++++'),[2,0]);assert.deepEqual(end('--++++++++++'),[3,null],'Ten in a row wins two back');
assert.deepEqual(end('+'.repeat(50)),[3,null],'Never more than three');
assert.deepEqual(end('++++-+'),[2,1],'Answers before the miss do not count');assert.deepEqual(end('---+++++'),[0,null],'A finished run stays finished');
// Every possible run of twelve answers keeps lives between nought and three.
for(let n=0;n<4096;n++)for(const[lives,count]of play([...n.toString(2).padStart(12,'0')].map(b=>b==='1'?'+':'-'))){assert.ok(lives>=0&&lives<=LIVES);assert.equal(count===null,lives===0||lives===LIVES)}
console.log('PASS survival: five in a row wins back one life, never above three, and a miss restarts the count.');
