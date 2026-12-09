import {normalizeKeywords} from './keyword-config.mjs';
export const PROJECTS={
 founder:{slug:'awards-founder',title:'创始人奖项榜单日历',description:'汇总创始人可关注的人物奖项与榜单，提供申报日程、参选条件、费用和官方公告。'},
 women:{slug:'awards-women',title:'女性创始人奖项榜单日历',description:'汇总适合女性创始人关注的人物奖项与榜单，提供申报日程、参选条件、费用和官方公告。'},
 company:{slug:'awards-company',title:'公司奖项榜单日历',description:'汇总具身智能与机器人企业可关注的奖项、榜单和产品评选，提供申报日程、参选条件、费用和官方公告。'}
};
export function projectId(value){if(!Object.hasOwn(PROJECTS,value))throw Error('项目编号不正确');return value;}
export function projectSnapshot(state,id){projectId(id);const original=id==='founder'?state.data:id==='women'?state.data.femaleCalendar:state.data.companyCalendar;if(!original)throw Error('缺少项目资料：'+id);const data=structuredClone(original);delete data.femaleCalendar;delete data.companyCalendar;delete data.companyResearch;if(id==='company'&&state.data.companyResearch)data.companyResearch=structuredClone(state.data.companyResearch);return {schemaVersion:1,project:{id,...PROJECTS[id]},revision:1,updatedAt:state.updatedAt,sourceCheckedAt:state.sourceCheckedAt||null,data,keywordCalendarUpdates:(state.keywordCalendarUpdates||[]).filter(x=>x.calendar===id),settings:{provider:'github-actions',cadence:'每周一 09:00',timezone:'Asia/Shanghai',scheduleEnabled:true},sourceStates:{},changes:[],runs:[],audit:[]};}
export function initialProjectKeywords(config,id,data){projectId(id);const seen=new Set(),ids=new Set(data.awards.map(a=>a.id));let keywords=(config.keywords||[]).filter(k=>[id,'both'].includes(k.calendar)).map(k=>({...k,calendar:id,award:ids.has(k.award)?k.award:''})).filter(k=>{const q=k.query.toLowerCase();if(seen.has(q))return false;seen.add(q);return true;});if(!keywords.length)keywords=[{id:'project-default',query:id==='women'?'女性 科技':id==='company'?'机器人 奖项':'青年创业者',calendar:id,award:'',enabled:true}];return {schemaVersion:1,project:id,revision:1,updatedAt:new Date().toISOString(),lastRequestId:null,keywords:normalizeKeywords(keywords)};}
export function renderProjectHTML(fragment,shell,state){
 const id=projectId(state.project.id);
 const {title,description}=PROJECTS[id];
 const pageFragment=fragment
  .replace(/<div class="zc-calendar-tabs"[\s\S]*?<\/div>/,'')
  .replace('__CALENDAR_DATA__','null')
  .replace('__SERVER_STATE__',()=>JSON.stringify(state).replaceAll('<','\\u003c'));
 return shell
  .replace(/<title>[\s\S]*?<\/title>/,()=>'<title>'+title+'</title>')
  .replace(/<meta name="description" content="[^"]*">/,()=>'<meta name="description" content="'+description+'">')
  .replace('</head>',()=>'<meta property="og:title" content="'+title+'">\n<meta property="og:description" content="'+description+'">\n<meta name="award-project" content="'+id+'">\n</head>')
  .replace('__CALENDAR_FRAGMENT__',()=>pageFragment);
}
