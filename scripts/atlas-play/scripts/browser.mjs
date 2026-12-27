import {existsSync} from 'node:fs';
/** An installed Edge or Chrome, used by the page test and the social card. BROWSER=path overrides. */
export const browser=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&existsSync(p));
if(!browser)throw new Error('No Edge or Chrome found. Set BROWSER to its path.');
