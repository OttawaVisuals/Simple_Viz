import {distanceKm,shuffle} from './game.ts';
import type {Country,Dataset,Difficulty,Random,Round} from './game';
/** "Find the country": tap where a country is on the world map (720 × 360, two units per degree). */
type Ring=[number,number][];
const rings=new WeakMap<Country,Ring[]>();
export function countryRings(c:Country):Ring[]{
 let found=rings.get(c);if(!found){found=c.worldPath.split('M').filter(Boolean).map(part=>{const n=part.match(/-?[\d.]+/g)!.map(Number);return Array.from({length:n.length/2},(_,i)=>[n[2*i],n[2*i+1]] as [number,number])});rings.set(c,found)}return found
}
function inside(list:Ring[],[x,y]:[number,number]){let hit=false;for(const ring of list)for(let i=0,j=ring.length-1;i<ring.length;j=i++){const[a,b]=ring[i],[c,d]=ring[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit}return hit}
/** Kilometres from a tap to the country, 0 when it is inside. The map's left and right edges meet, so both ways round are measured. */
export function countryDistance(c:Country,pin:[number,number]):number{
 const list=countryRings(c);if(inside(list,pin))return 0;
 const lat=90-pin[1]/2,cos=Math.max(.05,Math.cos(lat*Math.PI/180));let best=Infinity;
 for(const x of [pin[0]-720,pin[0],pin[0]+720])for(const ring of list)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  // Nearest point of this stretch of border, with east-west shrunk to match the latitude.
  const ax=(ring[j][0]-x)*cos,ay=ring[j][1]-pin[1],dx=(ring[i][0]-ring[j][0])*cos,dy=ring[i][1]-ring[j][1],len=dx*dx+dy*dy,t=len?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/len)):0;
  best=Math.min(best,distanceKm(x/2,lat,(x+(ax+t*dx)/cos)/2,lat-(ay+t*dy)/2))}
 return best
}
/** Countries under this many square kilometres are a few pixels wide on a phone, so they get more room. */
export const SMALL=120_000,NEAR=1000;
export const findTolerance=(c:Country)=>c.area<SMALL?150:50;
/** Full marks inside the accepted range. Outside it, half at first, falling to nothing 1,000 km further out. */
export function findFraction(c:Country,tolerance:number,pin:[number,number]){const off=countryDistance(c,pin)-tolerance;return off<=0?1:Math.max(0,.5*(1-off/NEAR))}
/** Easy asks about the larger countries, hard about the smaller ones. */
export function findRound(data:Dataset,difficulty:Difficulty,rng:Random,about?:string):Round{
 const bySize=[...data.countries].sort((a,b)=>b.area-a.area),n=bySize.length,pool=difficulty==='easy'?bySize.slice(0,Math.ceil(n*.45)):difficulty==='hard'?bySize.slice(Math.floor(n*.4)):bySize;
 const target=data.countries.find(c=>c.id===about)??shuffle(pool,rng)[0];return{type:'find',metric:'population',countries:[],target,difficulty,mapWorld:true,tolerance:findTolerance(target)}
}
/** The box around a country and a tap, for zooming the map. Parts far from the mainland, such as French Guiana, or across the map's edge are left out. */
export function findBounds(c:Country,pin?:[number,number]){
 const boxes=countryRings(c).map(points=>{const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);return{points,l:Math.min(...xs),r:Math.max(...xs),t:Math.min(...ys),b:Math.max(...ys)}}),main=boxes.reduce((a,b)=>(b.r-b.l)*(b.b-b.t)>(a.r-a.l)*(a.b-a.t)?b:a);
 const points=boxes.filter(b=>b.l-main.r<40&&main.l-b.r<40&&b.t-main.b<40&&main.t-b.b<40).flatMap(b=>b.points);if(pin)points.push(pin);
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys);return{x,y,width:Math.max(...xs)-x,height:Math.max(...ys)-y}
}
