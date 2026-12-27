/** Leaderboard names are short codes: three numbers for a picked name ("4.11.42" is Brisk Heron 42), or three initials ("SIM").
 * Picked names are the default. The word lists must match NAME_LIMITS in functions/api/atlas-scores.js; keep their order, because stored codes point into them.
 * The server also refuses rude initials. That list stays on the server so it is not part of the page. */
export type PlayerName=string;
export const firstWords=['Amber','Bold','Breezy','Bright','Brisk','Calm','Clever','Coastal','Copper','Curious','Daring','Drifting','Eager','Early','Gentle','Golden','Hardy','Hidden','Humble','Island','Jolly','Keen','Lively','Lucky','Mellow','Misty','Nimble','Northern','Patient','Polar','Quick','Quiet','Roaming','Silver','Southern','Steady','Sunny','Swift','Wandering','Wise'];
export const secondWords=['Albatross','Badger','Bison','Camel','Condor','Crane','Dolphin','Eagle','Falcon','Fox','Gecko','Heron','Ibex','Ibis','Jaguar','Kestrel','Kiwi','Koala','Lemur','Llama','Lynx','Macaw','Marmot','Moose','Narwhal','Ocelot','Orca','Otter','Owl','Panda','Pelican','Penguin','Puffin','Quokka','Raven','Seal','Tapir','Tern','Toucan','Yak'];
const pick=(n:number)=>Math.floor(Math.random()*n);
export const randomName=():PlayerName=>`${pick(firstWords.length)}.${pick(secondWords.length)}.${10+pick(90)}`;
export const isInitials=(n:unknown):n is PlayerName=>typeof n==='string'&&/^[A-Z]{3}$/.test(n);
function words(n:string){const m=n.match(/^(\d{1,2})\.(\d{1,2})\.([1-9]\d)$/),a=m&&firstWords[+m[1]],b=m&&secondWords[+m[2]];return a&&b?`${a} ${b} ${m[3]}`:null}
export const isName=(n:unknown):n is PlayerName=>typeof n==='string'&&(isInitials(n)||words(n)!==null);
export const nameText=(n:PlayerName)=>isInitials(n)?n:words(n)??'Mystery Traveller';
/** What a player types, reduced to at most three plain capitals: "é1ab" gives "EAB". */
export const cleanInitials=(text:string)=>text.normalize('NFD').toUpperCase().replace(/[^A-Z]/g,'').slice(0,3);
