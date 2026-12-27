import assert from 'node:assert/strict';
import {parseDays,addDay,dayStreak,lastWeek} from '../lib/streak.ts';
const streak=(days,today)=>dayStreak(days,today);
const states=(days,today)=>lastWeek(days,today).map(d=>d.state).join(' ');

assert.deepEqual(streak([],'2026-12-27'),{current:0,longest:0,playedToday:false,missedYesterday:false});
assert.equal(streak(['2026-12-27'],'2026-12-27').current,1);
assert.equal(streak(['2026-12-25','2026-12-26','2026-12-27'],'2026-12-27').current,3);
// Yesterday played, today still open: the streak stands.
assert.deepEqual(streak(['2026-12-25','2026-12-26'],'2026-12-27'),{current:2,longest:2,playedToday:false,missedYesterday:false});
// One missed day is forgiven, before and after playing again, and does not add to the count.
assert.deepEqual(streak(['2026-12-24','2026-12-25'],'2026-12-27'),{current:2,longest:2,playedToday:false,missedYesterday:true});
assert.equal(streak(['2026-12-24','2026-12-25','2026-12-27'],'2026-12-27').current,3);
// Two missed days in a row end it; the longest streak is kept.
assert.deepEqual(streak(['2026-12-23','2026-12-24'],'2026-12-27'),{current:0,longest:2,playedToday:false,missedYesterday:false});
assert.deepEqual(streak(['2026-12-23','2026-12-24','2026-12-27'],'2026-12-27'),{current:1,longest:2,playedToday:true,missedYesterday:false});
// Year ends, leap days and clock changes.
assert.equal(streak(['2026-12-31','2027-01-01'],'2027-01-01').current,2);
assert.equal(streak(['2028-02-28','2028-02-29','2028-03-01'],'2028-03-01').current,3);
assert.equal(streak(['2026-03-07','2026-03-08','2026-03-09'],'2026-03-09').current,3);
// A date after today (device clock moved back) is ignored.
assert.equal(streak(['2026-12-27','2026-12-29'],'2026-12-27').current,1);

assert.equal(states(['2026-12-22','2026-12-24','2026-12-25'],'2026-12-27'),'empty played forgiven played played forgiven open');
assert.equal(states(['2026-12-21','2026-12-24','2026-12-27'],'2026-12-27'),'played empty empty played empty empty played');
assert.equal(lastWeek([],'2026-12-27').map(d=>d.weekday).join(''),'MTWTFSS');

assert.deepEqual(parseDays(null,'2026-12-26'),['2026-12-26'],'An existing daily result seeds the list');
assert.deepEqual(parseDays('not json',null),[]);
assert.deepEqual(parseDays('{"a":1}',undefined),[]);
assert.deepEqual(parseDays('["2026-12-27",5,"x","2026-12-26"]','2026-12-27'),['2026-12-26','2026-12-27']);
assert.deepEqual(addDay(['2026-12-26'],'2026-12-26'),['2026-12-26'],'Replays do not count twice');
console.log('Day streak checks passed.');
