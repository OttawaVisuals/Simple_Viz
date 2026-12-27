import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {badges,newBadges} from '../lib/badges.ts';
import {REGIONS} from '../lib/passport.ts';
const {countries}=JSON.parse(readFileSync(new URL('../public/data/countries.json',import.meta.url),'utf8')),stamp=list=>Object.fromEntries(list.map(c=>[c.id,'2026-12-27'])),inside=name=>countries.filter(c=>c.region===name);
const none=badges(countries,{});assert.deepEqual(none.map(b=>b.name),['World',...REGIONS]);assert.ok(none.every(b=>!b.earned&&b.have===0&&b.total>0));
assert.equal(none[0].total,89);assert.equal(none.slice(1).reduce((n,b)=>n+b.total,0),89,'Every country belongs to one region');
for(const name of REGIONS){const all=inside(name),ids=all.map(c=>c.id),names=list=>list.map(b=>b.name);
 assert.equal(badges(countries,stamp(all)).find(b=>b.name===name).earned,true);assert.equal(badges(countries,stamp(all.slice(1))).find(b=>b.name===name).earned,false);
 assert.deepEqual(names(newBadges(countries,stamp(all),[ids[0]])),[name],'The last stamp earns the badge');assert.deepEqual(names(newBadges(countries,stamp(all.slice(1)),[ids[1]])),[]);
 assert.deepEqual(names(newBadges(countries,stamp(all),[])),[],'An old badge is not announced again');const other=countries.find(c=>c.region!==name);assert.deepEqual(names(newBadges(countries,stamp([...all,other]),[other.id])),[])}
const last=countries[0];assert.deepEqual(newBadges(countries,stamp(countries),[last.id]).map(b=>b.name),['World',last.region]);
assert.equal(badges(countries,{XXX:'2026-01-01'})[0].have,0,'Unknown stamps do not count');
console.log('PASS badges: five regions and the world, earned by the last stamp and announced once.');
