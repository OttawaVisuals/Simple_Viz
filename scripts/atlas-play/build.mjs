import {build} from 'esbuild';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {packCities} from './lib/city-pack.js';
const dir=path.dirname(fileURLToPath(import.meta.url));
const dataset=JSON.parse(await readFile(path.join(dir,'public/data/countries.json'),'utf8'));
const flags=JSON.parse(await readFile(path.join(dir,'public/data/flags.json'),'utf8'));
for(const code of new Set(dataset.globalCities.map(c=>c.country)))if(!flags[code])throw new Error(`No flag for ${code}: run node scripts/build-flags.mjs`);
const{globalCities,...countryData}=dataset,packed={...countryData,packedCities:packCities(globalCities)};
const flagLicense=await readFile(path.join(dir,'node_modules/flag-icons/LICENSE'),'utf8');
const result=await build({absWorkingDir:dir,entryPoints:['entry.tsx'],plugins:[{name:'inline-data',setup(b){const inline={'atlas-flags':flags,'atlas-data':packed};b.onResolve({filter:/^atlas-(flags|data)$/},a=>({path:a.path,namespace:'inline'}));b.onLoad({filter:/.*/,namespace:'inline'},a=>({contents:JSON.stringify(inline[a.path]),loader:'json'}));}}],bundle:true,minify:true,write:false,format:'iife',platform:'browser',target:['es2022'],jsx:'automatic',loader:{'.svg':'text','.txt':'text'},define:{'process.env.NODE_ENV':'"production"'},legalComments:'inline'});
let css=await readFile(path.join(dir,'app/globals.css'),'utf8')+'\n'+await readFile(path.join(dir,'app/atlas-theme.css'),'utf8')+'\n'+await readFile(path.join(dir,'app/game-ui.css'),'utf8');
css=css.split('\n').filter(line=>!line.startsWith('@import')).join('\n').replaceAll("'DM Sans',Arial,sans-serif","system-ui,Arial,sans-serif").replaceAll("'Libre Caslon Display',Georgia,serif","Cinzel,Georgia,serif").replace(/Georgia,(?:'Iowan Old Style',)?serif/g,'Georgia,serif').replace(/(?<!Cinzel,)Georgia,serif/g,'Cinzel,Georgia,serif');
// Preserve the light palette, and transform literal colours for a dark blue theme.
const colors=[...new Set(css.match(/#[0-9a-fA-F]{3,8}\b/g)||[])];
function dark(hex){let v=hex.slice(1);if(v.length===3||v.length===4)v=[...v].map(c=>c+c).join('');const rgb=[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255);const max=Math.max(...rgb),min=Math.min(...rgb),light=(max+min)/2;let h=0,s=0;if(max!==min){const d=max-min;s=d/(1-Math.abs(2*light-1));h=max===rgb[0]?((rgb[1]-rgb[2])/d+6)%6:max===rgb[1]?(rgb[2]-rgb[0])/d+2:(rgb[0]-rgb[1])/d+4;h*=60;}if(light>.8){h=220;s=.2;}const l=(.90-.78*light)*100;return `hsl(${h.toFixed(1)} ${(s*100).toFixed(1)}% ${l.toFixed(1)}%${v.length===8?' / '+(parseInt(v.slice(6),16)/255).toFixed(3):''})`;}
const ids=new Map(colors.map((c,i)=>[c,`--atlas-color-${i}`]));
css=css.replace(/#[0-9a-fA-F]{3,8}\b/g,c=>`var(${ids.get(c)})`);
const light=`:root{${colors.map(c=>`${ids.get(c)}:${c}`).join(';')}}`;
const night=`:root[data-theme="dark"]{color-scheme:dark;${colors.map(c=>`${ids.get(c)}:${dark(c)}`).join(';')}}`;
css=css.replaceAll("url('/world.svg')",'var(--atlas-world)');
// Explicit night-atlas tokens keep paper, ink and feedback contrast predictable.
css+=`:root[data-theme="dark"]{--paper:#192638;--ink:#eee3cd;--muted:#c4b99f;--line:#596271;--green:#e3ad84;--orange:#efa277;--atlas-sheet:#213044;--atlas-wash:#2c3c50;--atlas-selected:#493f3a;--atlas-map:#a99370;--atlas-map-ink:#dfca9f;--atlas-success:#b6cf9d;--atlas-success-wash:#293d39;--atlas-error:#efb09b;--atlas-error-wash:#483637}:root[data-theme="dark"] .primary{color:#192638}:root[data-theme="dark"] .primary:hover:not(:disabled){color:#192638}`;
// The postcard look comes last, with its colours as written: it sets both themes itself.
css+=(await readFile(path.join(dir,'app/postcard.css'),'utf8')).replaceAll('\r','');
const code=result.outputFiles[0].text.replaceAll('</script','<\\/script');
const html=`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Atlas Play — Made clear</title>
<meta name="description" content="A geography game: flags, capitals, borders, cities and real statistics for 89 countries. Daily trail, Classic and Survival modes, scored on how close you get.">
<link rel="canonical" href="https://madeclear.ca/visualizations/atlas-play">
<meta property="og:title" content="Atlas Play — Made clear">
<meta property="og:description" content="How well do you know the world? A geography game with a daily trail and fifteen question styles.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://madeclear.ca/visualizations/atlas-play">
<meta property="og:site_name" content="Made clear">
<meta property="og:image" content="https://madeclear.ca/assets/brand/atlas-play-social-1200x630.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Atlas Play: which country has more land, Brazil or Australia?">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://madeclear.ca/assets/brand/atlas-play-social-1200x630.png">
<meta name="twitter:image:alt" content="Atlas Play: which country has more land, Brazil or Australia?">
<link rel="preload" href="../assets/atlas/cinzel-bold.woff" as="font" type="font/woff" crossorigin>
<link rel="icon" href="../assets/brand/favicon.svg">
<style>${light}${night}${css}</style>
<div id="root"></div>
<noscript>Atlas Play needs JavaScript to run its interactive questions.</noscript>
<script>/*! Flag icons: ${flagLicense.replaceAll("*/","* /")} */
${code}</script>
</html>`;
const output=path.resolve(dir,'../../visualizations/atlas-play.html');await mkdir(path.dirname(output),{recursive:true});await writeFile(output,html);
console.log(`Built ${output} (${(Buffer.byteLength(html)/1024/1024).toFixed(2)} MB). Self-contained quiz; optional feedback uses /api/feedback.`);
