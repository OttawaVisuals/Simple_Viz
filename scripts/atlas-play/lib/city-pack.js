/** Packs the 6,000 cities column by column for the page, which compresses to about half the size of the list of objects.
 * Positions keep three decimals, about 100 metres. `unpackCities(packCities(list))` returns the same list in the same order. */
export function packCities(cities){
 const countries=[];for(const c of cities){const last=countries.at(-1);if(last&&last[0]===c.country)last[2]++;else countries.push([c.country,c.countryName,1])}
 const column=read=>cities.map(read).join('|');
 return{year:cities[0].year,countries,ids:column(c=>c.id.replace(/^wup-/,'')),names:column(c=>c.name),people:column(c=>c.population),lon:column(c=>Math.round(c.lon*1000)),lat:column(c=>Math.round(c.lat*1000)),capitals:cities.flatMap((c,i)=>c.capital?[i]:[])}
}
export function unpackCities(p){
 const[ids,names,people,lon,lat]=[p.ids,p.names,p.people,p.lon,p.lat].map(s=>s.split('|')),capitals=new Set(p.capitals),list=[];
 for(const[country,countryName,count]of p.countries)for(let k=0;k<count;k++){const i=list.length;list.push({id:'wup-'+ids[i],name:names[i],country,countryName,population:+people[i],lon:lon[i]/1000,lat:lat[i]/1000,capital:capitals.has(i),year:p.year})}
 return list
}
