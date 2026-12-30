import type {ReactNode} from "react";
import type {Country} from "../lib/game";
/** A simple poster landscape for each region, drawn here in flat colours: sky, light, distance, foreground. */
const cloud=(x:number,y:number,s=1)=><path fill="#f6eacb" transform={`translate(${x} ${y}) scale(${s})`} d="M0 26Q6 10 26 13 34-4 58 1 78-8 92 9 118 6 124 26Z"/>;
const scenery:Record<string,ReactNode>={
 Europe:<><path fill="#86b9d0" d="M0 0H720V365H0Z"/>{cloud(60,46,1.2)}{cloud(520,70)}<path fill="#587d94" d="M0 215 90 130 150 175 250 85 330 170 400 120 490 190 590 110 720 205V365H0Z"/><path fill="#e9ddbb" d="M250 85 218 113 240 108 252 122 266 106 284 121ZM590 110 566 130 586 126 598 138 622 133Z"/><path fill="#7d9a4f" d="M0 235Q160 180 330 235T720 215V365H0Z"/><path fill="#4d7340" d="M0 300Q190 240 400 295T720 275V365H0Z"/></>,
 Africa:<><path fill="#edb04f" d="M0 0H720V365H0Z"/><circle cx="560" cy="120" r="62" fill="#f8e6b4"/><path fill="#d17d33" d="M0 205H120L150 170H300L330 205H430L455 180H560L590 210H720V365H0Z"/><path fill="#ae5429" d="M0 262Q200 200 390 262T720 236V365H0Z"/><path fill="#74351f" d="M0 318Q240 270 470 318T720 300V365H0Z"/></>,
 Americas:<><path fill="#9ccbd0" d="M0 0H720V365H0Z"/><circle cx="130" cy="92" r="44" fill="#f8e6b4"/>{cloud(430,48,1.1)}<path fill="#61738f" d="M0 230 110 160 200 215 330 70 430 185 520 110 640 215 720 175V365H0Z"/><path fill="#f2e8cd" d="M330 70 292 112 316 104 332 124 350 102 370 116ZM520 110 494 132 514 128 526 142 546 128Z"/><path fill="#41704f" d="M0 262 40 236 80 262 125 232 170 262 215 238 262 266 310 236 355 264 400 238 446 266 490 236 540 264 588 236 634 262 680 238 720 258V365H0Z"/><path fill="#264a39" d="M0 316Q200 282 400 314T720 300V365H0Z"/></>,
 Asia:<><path fill="#f0c48f" d="M0 0H720V365H0Z"/><circle cx="360" cy="110" r="70" fill="#d8593b"/><path fill="#c98a72" d="M0 210Q70 90 140 190 200 120 270 205 350 150 420 200 500 80 580 190 650 130 720 200V365H0Z"/><path fill="#8f4a3e" d="M0 262Q120 170 240 250T480 236 720 248V365H0Z"/><path fill="#6c8748" d="M0 292Q180 256 360 290T720 278V365H0Z"/><path fill="#48663a" d="M0 328Q180 296 360 326T720 314V365H0Z"/></>,
 Oceania:<><path fill="#a5d8da" d="M0 0H720V365H0Z"/>{cloud(80,52,1.1)}{cloud(500,40,1.2)}<path fill="#4d8a61" d="M60 222Q140 130 220 170 290 110 360 222ZM500 222Q570 160 650 222Z"/><path fill="#2a8794" d="M0 220H720V365H0Z"/><path fill="#54aeb3" d="M0 258Q90 246 180 258T360 258 540 258 720 258V268Q630 280 540 268T360 268 180 268 0 268Z"/><path fill="#efd9a4" d="M0 330Q220 286 460 328T720 322V365H0Z"/></>,
};
/** The picture side of a country's postcard: its outline over the landscape of its region. The name is always written next to it. */
export function Picture({country:c}:{country:Country}){
 return <svg className="card-picture" viewBox="0 0 720 365" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{scenery[c.region]}<svg x="150" y="30" width="420" height="305" viewBox="0 0 300 230"><path className="card-outline" d={c.shape}/></svg></svg>
}
/** A postmark names the country, or gives its code when the name is too long to read at that size. */
export function Postmark({country:c,date}:{country:Country;date:string}){
 const text=c.name.length<=9?c.name:c.id;
 return <svg className="postmark" viewBox="0 0 150 90" aria-hidden="true"><g className="ring"><circle cx="45" cy="45" r="39"/><circle cx="45" cy="45" r="31"/><path d="M87 26q8-7 16 0t16 0 16 0 13 0M89 39q8-7 16 0t16 0 16 0 11 0M89 52q8-7 16 0t16 0 16 0 11 0M87 65q8-7 16 0t16 0 16 0 13 0"/></g><text x="45" y="44" fontSize={Math.min(14,68/text.length)}>{text}</text><text x="45" y="58" fontSize="7.5">{date}</text></svg>
}
/** A small finished postcard, for the results and the start screen. */
export function MiniCard({country:c}:{country:Country}){return <li className="mini-card"><Picture country={c}/><b>{c.name}</b></li>}
