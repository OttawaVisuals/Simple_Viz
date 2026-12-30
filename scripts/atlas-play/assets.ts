import languageData from './public/data/languages.json';
import referenceScaleData from './public/data/reference-scales.json';
import visualContextData from './public/data/visual-context.json';
import packed from 'atlas-data';
import {unpackCities} from './lib/city-pack.js';
import worldFile from './public/world.svg';
import borderLicense from './public/data/border-license.txt';
/** Land is drawn in the postcard cream; the sea is the background of whatever holds the map. */
const world=worldFile.replace(/fill="#487562" opacity="[^"]*"/,'fill="#f6eacb" opacity=".5"');
/** One copy of the world map serves the page background, through a CSS variable, and every map. */
/** Every country's border on the world map as one path, including countries that are not in the quiz. */
export const worldBorders=[...world.matchAll(/ d="([^"]+)"/g)].map(m=>m[1]).join('');
export const worldUrl=URL.createObjectURL(new Blob([world],{type:'image/svg+xml'}));
document.documentElement.style.setProperty('--atlas-world',`url("${worldUrl}")`);
const{packedCities,...data}=packed;
/** The quiz data as published. Import it from here: a second import of countries.json would double the download. */
export const dataset={...data,globalCities:unpackCities(packedCities)};
export const dataUrl=URL.createObjectURL(new Blob([JSON.stringify(dataset)],{type:'application/json'}));
export const borderLicenseUrl=URL.createObjectURL(new Blob([borderLicense],{type:'text/plain'}));

export const visualDataUrl=URL.createObjectURL(new Blob([JSON.stringify(visualContextData)],{type:'application/json'}));

export const referenceDataUrl=URL.createObjectURL(new Blob([JSON.stringify(referenceScaleData)],{type:'application/json'}));

export const languageDataUrl=URL.createObjectURL(new Blob([JSON.stringify(languageData)],{type:'application/json'}));
