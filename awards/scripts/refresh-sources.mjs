import fs from 'node:fs/promises';
import {enrichIntroductions} from '../award-introductions.mjs';
import {createWomenCalendar} from '../women-calendar.mjs';
import worker,{scan,initial} from '../dist/server/index.js';
let initialState;try{initialState=JSON.parse(await fs.readFile('calendar-state.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;initialState=initial();}
initialState.data.femaleCalendar=createWomenCalendar(initialState.data);
let record={etag:crypto.randomUUID(),body:JSON.stringify(initialState)};
const env={BUCKET:{async get(){return {etag:record.etag,json:async()=>JSON.parse(record.body)};},async put(key,body,options){if(options.onlyIf?.etagMatches!==record.etag)return null;record={etag:crypto.randomUUID(),body};return {etag:record.etag};}}};
let offset=0;let checked=0,read=0;
do{const result=await scan(env,{offset,limit:4});offset=result.nextOffset;checked+=result.report.length;read+=result.report.filter(r=>r.status!=='未读取').length;console.log(JSON.stringify({checked,total:result.total,read}));}while(offset!==null);
const state=JSON.parse(record.body);
enrichIntroductions(state.data);
state.settings={...state.settings,provider:'github-actions',cadence:'每周一 09:00',timezone:'Asia/Shanghai',scheduleEnabled:process.env.GITHUB_ACTIONS==='true',searchYears:[new Date().getUTCFullYear(),new Date().getUTCFullYear()+1]};
state.settings.keywords=[...new Map([...state.data.awards,...state.data.femaleCalendar.awards].filter(a=>!a.history).map(a=>[a.id,{award:a.id,terms:[a.name,a.organizer,'报名 征集 截止 费用 评选 颁奖']}])).values()];
if(process.env.GITHUB_REPOSITORY)state.settings.workflowUrl='https://github.com/'+process.env.GITHUB_REPOSITORY+'/actions/workflows/zerith-awards-update.yml';
state.sourceCheckedAt=new Date().toISOString();
await fs.writeFile('calendar-state.json',JSON.stringify(state,null,2)+'\n');
console.log(JSON.stringify({completed:true,checked,read,failed:checked-read,canonicalDatesChanged:0}));
if(read===0)throw new Error('所有来源均未读取；已保存失败记录，本次运行不记为成功。');
