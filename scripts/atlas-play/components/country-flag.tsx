import flags from 'atlas-flags';
const urls:Record<string,string>={};
/** Drawings are turned into image addresses the first time they are needed; heavy ones are already small pictures. */
function flagUrl(code:string):string|undefined{const flag:string|undefined=flags[code];return flag&&(urls[code]??=flag.startsWith('data:')?flag:URL.createObjectURL(new Blob([flag],{type:'image/svg+xml'})))}
export function CountryFlag({code}:{code:string}){
 const src=flagUrl(code);
 return src?<img className="country-flag" src={src} alt="" aria-hidden="true" width="24" height="18"/>:null;
}
