import {buildEvents} from './events-build.mjs';
import fs from 'node:fs/promises';
import {enrichIntroductions} from './award-introductions.mjs';
import {createWomenCalendar} from './women-calendar.mjs';
import {createCompanyCalendar} from './company-calendar.mjs';
import {applyRecordedDeadlines} from './keyword-search.mjs';
import {buildProjects} from './project-build.mjs';
import {applyReviewedCatalogue} from './reviewed-catalogue.mjs';
let seed=JSON.parse(await fs.readFile('seed.json','utf8'));
let staticState=null;try{staticState=JSON.parse(await fs.readFile('calendar-state.json','utf8'));seed=staticState.data;}catch(e){if(e.code!=='ENOENT')throw e;}
enrichIntroductions(seed);
seed.femaleCalendar=createWomenCalendar(seed);
seed.companyCalendar=createCompanyCalendar(seed);
applyReviewedCatalogue(staticState||{data:seed});
if(staticState)applyRecordedDeadlines(staticState);
const fragment=(await fs.readFile('calendar.html','utf8')).replace('__CALENDAR_DATA__',()=>JSON.stringify(staticState?null:seed).replaceAll('<','\\u003c')).replace('__SERVER_STATE__',()=>JSON.stringify(staticState).replaceAll('<','\\u003c'));
const shell=await fs.readFile('shell.html','utf8');
const html=shell.replace('__CALENDAR_FRAGMENT__',()=>fragment);
let worker=await fs.readFile('worker.mjs','utf8');
worker=worker.replace('__EMBEDDED_HTML__',()=>JSON.stringify(html)).replace('__EMBEDDED_SEED__',()=>JSON.stringify(seed));
await fs.mkdir('dist/server',{recursive:true});await fs.mkdir('dist/.openai',{recursive:true});
await fs.writeFile('dist/server/index.js',worker);
await fs.copyFile('.openai/hosting.json','dist/.openai/hosting.json');
await fs.mkdir('public',{recursive:true});
await fs.writeFile('public/index.html',html);
for(const file of ['keywords.html','keywords.css','keywords.mjs','calendar-refresh.mjs','keyword-config.mjs','search-config.json','research.css','research.mjs','research-config.mjs','research-sources.json','worker-source-utils.mjs'])await fs.copyFile(file,'public/'+file);
try{await fs.copyFile('research-results.json','public/research-results.json');}catch(e){if(e.code!=='ENOENT')throw e;await fs.writeFile('public/research-results.json',JSON.stringify({configRevision:0,completedAt:null,sources:[]}));}
try{await fs.copyFile('keyword-results.json','public/keyword-results.json');}catch(e){if(e.code!=='ENOENT')throw e;await fs.writeFile('public/keyword-results.json',JSON.stringify({configRevision:0,completedAt:null,keywords:[],calendarUpdates:[]}));}
if(staticState)await fs.writeFile('public/calendar-state.json',JSON.stringify(staticState));
await fs.writeFile('public/.nojekyll','');
await buildProjects(staticState||{data:seed,updatedAt:new Date().toISOString()});
console.log(JSON.stringify({records:seed.awards.length,candidates:seed.awards.filter(a=>!a.history).length,bytes:Buffer.byteLength(worker)}));

await buildEvents();
