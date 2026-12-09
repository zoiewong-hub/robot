import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createWomenCalendar} from './women-calendar.mjs';
import {createCompanyCalendar} from './company-calendar.mjs';
import {syncCompanyResearch} from './company-sync.mjs';
const base=JSON.parse(await fs.readFile('seed.json','utf8'));base.femaleCalendar=createWomenCalendar(base);
const before=JSON.stringify(base.awards),calendar=createCompanyCalendar(base);
const stable={data:structuredClone(base)};stable.data.companyCalendar=createCompanyCalendar(stable.data);
const stableId=stable.data.companyCalendar.awards.find(a=>a.name==='财富中国科技50强').id;
await syncCompanyResearch(stable,{sources:[{id:'fortune',name:'财富',kind:'media',url:'https://www.fortunechina.com/',results:[{title:'2027财富中国科技50强企业评选申报启动',url:'https://www.fortunechina.com/application'}]}]});
assert.equal(stable.data.companyCalendar.awards.find(a=>a.name==='财富中国科技50强').id,stableId,'Repeated discovery must preserve program IDs and saved links');
for(const id of ['c114','ofweek','leaderobot','netease','qbit','wipo','reddot','ces','ifprofessional','sail','venture50','cyzone100','ggrobot','forbesintelligent','chinaai100'])assert(calendar.awards.some(a=>a.id===id),'Missing company program '+id);
assert(calendar.awards.filter(a=>!a.history).length>=20);
assert(!calendar.awards.find(a=>a.id==='c114').subcategories.some(x=>/人物/.test(x)));
assert(calendar.awards.find(a=>a.id==='reddot').fee.includes('4900'));
assert(calendar.phases.some(p=>p.award==='venture50'&&p.stage==='submit'&&p.precision==='month'&&p.display.includes('仅到月份')),'Monthly reference windows must retain their precision');
assert.equal(JSON.stringify(base.awards),before);
const state={data:base},report={completedAt:'2026-12-07T00:00:00Z',sources:[{id:'c114',kind:'media',name:'C114',url:'https://www.c114.com.cn/',results:[{title:'2026年度AI+硬核榜单征集开启',url:'https://www.c114.com.cn/website/award2026/',read:true},{title:'2027中国具身智能创新企业评选申报开启',url:'https://www.c114.com.cn/new-awards',read:true},{title:'2027具身智能新锐人物Under30评选',url:'https://www.c114.com.cn/people'},{title:'具身模型RoboDojo评测榜单第一',url:'https://www.c114.com.cn/model'},{title:'2026中国企业500强',url:'https://www.c114.com.cn/500'}]}]};
const verify=async({url})=>({finalUrl:url,text:url.endsWith('new-awards')?'2027中国具身智能创新企业评选报名截止2027年4月20日。':'C114年度AI+硬核榜单2026年度征集。'});
const synced=await syncCompanyResearch(state,report,{verify,fetcher:async()=>new Response('<rss><channel></channel></rss>')});
assert(synced.added>=1);assert.equal(report.sources[0].results[0].calendarSync.award,'c114');
const found=state.data.companyCalendar.awards.find(a=>a.name.includes('中国具身智能创新企业评选'));
assert(found?.researchCandidate);assert(!base.awards.some(a=>a.id===found.id));
const phase=state.data.companyCalendar.phases.find(p=>p.award===found.id);assert.equal(phase.start,'2027-04-20');assert.equal(phase.end,'2027-04-20');
assert(!state.data.companyCalendar.awards.some(a=>/RoboDojo|500强|Under30/.test(a.name)));
const rebuilt=createCompanyCalendar(state.data);assert(rebuilt.awards.some(a=>a.id===found.id),'Rebuild must preserve synchronized records');assert(rebuilt.phases.some(p=>p.award===found.id&&p.end==='2027-04-20'));
const count=rebuilt.awards.length;await syncCompanyResearch(state,report,{verify});assert.equal(state.data.companyCalendar.awards.length,count,'Repeated sync must not duplicate programs');
for(const a of state.data.companyCalendar.awards.filter(a=>!a.history)){for(const key of ['overview','organizer','window','subcategories','fee','sources','eligibility','materials'])assert(a[key]!==undefined,a.id+' lacks '+key);}
assert.equal(JSON.stringify(base.awards),before,'Company sync must not rewrite founder awards');
const keywordReport={keywords:[{id:'newquery',query:'人工智能企业奖',calendar:'company',results:[{title:'2027中国人工智能应用创新企业奖申报开启',url:'https://www.c114.com.cn/query-award'}]}]};
await syncCompanyResearch(state,{sources:[]},{keywordReport});assert.equal(keywordReport.keywords[0].results[0].calendarSync?.status,'待核日程','Undated keyword findings remain research leads');
const peer={sources:[{id:'deep',kind:'peer',name:'云深处',url:'https://www.deeprobotics.cn/',results:[{title:'云深处科技获2026世界互联网大会杰出贡献奖 - 云深处',url:'https://news.google.com/rss/articles/example',publisherUrl:'https://www.deeprobotics.cn/'}]}]};await syncCompanyResearch(state,peer);assert(state.data.companyCalendar.awards.some(a=>a.name==='世界互联网大会杰出贡献奖'),'A peer company honor must identify its award without requiring 企业 in the title');
const names={sources:[{id:'fortune',kind:'media',name:'财富',url:'https://www.fortunechina.com/',results:[{title:'2025《财富》中国科技50强榜单新晋企业——某企业的工业AI答卷',url:'https://www.fortunechina.com/story'}]},{id:'caai',kind:'other',name:'中国人工智能学会',url:'https://www.caai.cn/',results:[{title:'吴文俊人工智能科学技术奖各奖项提名书模板',url:'https://www.caai.cn/templates'}]}]};await syncCompanyResearch(state,names);assert(state.data.companyCalendar.awards.some(a=>a.name==='财富中国科技50强'));assert(!state.data.companyCalendar.awards.some(a=>/吴文俊/.test(a.name)),'Nomination-only awards must not re-enter from search results');assert(!state.data.companyCalendar.awards.some(a=>/提名书模板|新晋企业/.test(a.name)),'Article and template suffixes are not award names');
const edges={sources:[{id:'robotchina',kind:'media',name:'中国机器人网',url:'https://www.robot-china.com/',results:[{title:'2027中国机器人恰佩克奖企业评选申报开启',url:'https://www.robot-china.com/capek'}]},{id:'gaogong',kind:'media',name:'高工',url:'https://www.gg-robot.com/',results:[{title:'2026高工储能金球奖榜单揭晓',url:'https://www.gg-robot.com/storage'}]},{id:'unitree',kind:'peer',name:'宇树',url:'https://www.unitree.com/',results:[{title:'宇树创始人荣膺2026全球青年创新奖',url:'https://www.unitree.com/person'}]}]};await syncCompanyResearch(state,edges);assert.equal(edges.sources[0].results[0].calendarSync?.award,'capek','Existing base programs must not duplicate into discoveries');assert(!edges.sources[1].results[0].calendarSync,'Storage-sector awards must not merge into robot awards');assert(!edges.sources[2].results[0].calendarSync,'A peer founder honor is not a corporate honor');
state.keywordCalendarUpdates=[{calendar:'company',award:'wipo',date:'2028-03-15',url:'https://www.wipo.int/en/web/awards/global/how-to-apply',at:'2026-12-07T00:00:00Z'}];state.data.companyCalendar.phases.push({id:'keyword-existing',award:'wipo',stage:'submit',precision:'day',start:'2028-03-15',end:'2028-03-15'});await syncCompanyResearch(state,{sources:[]});assert(state.data.companyCalendar.phases.some(p=>p.award==='wipo'&&p.end==='2028-03-15'),'Source sync must preserve the independently verified keyword overlay');
const junk=['今年最火的AI产品,不止龙虾|榜单','江苏人形机器人企业拿下全球具身智能榜单','具身智能企业估值50强'];for(let i=0;i<junk.length;i++){const a={...state.data.companyResearch.programs[0],id:'old-junk-'+i,name:junk[i]};state.data.companyResearch.programs.push(a);state.data.companyCalendar.awards.push(a);}await syncCompanyResearch(state,{sources:[]});assert(!state.data.companyCalendar.awards.some(a=>junk.includes(a.name)),'Previously saved ranking noise must also be removed on rebuild');assert(!state.data.companyResearch.programs.some(a=>junk.includes(a.name)));
const fullName='中国机器人商业应用企业评选';
const followupReport={sources:[{id:'sample',kind:'media',name:'示例主办方',url:'https://publisher.example.org/',results:[{title:'2027'+fullName+'征集启动',url:'https://publisher.example.org/news'}]}]};
let secondQuery='';
await syncCompanyResearch(state,followupReport,{
 now:new Date('2026-12-09T00:00:00Z'),
 fetcher:async url=>{
  secondQuery=new URL(url).searchParams.get('q');
  return new Response('<rss><channel><item><title>2027'+fullName+'申报通知</title><link>https://publisher.example.org/rules</link></item></channel></rss>');
 },
 verify:async({url})=>({finalUrl:url,text:url.endsWith('/rules')?'本届评选面向机器人企业。'+fullName+'申报截止2027年3月12日。':fullName+'开始征集。'})
});
assert(secondQuery.includes('"'+fullName+'"'));
const followed=followupReport.sources[0].results[0];
assert.equal(followed.followUp.confirmed.date,'2027-03-12');
assert(state.data.companyCalendar.phases.some(p=>p.award===followed.calendarSync.award&&p.end==='2027-03-12'&&p.source.endsWith('/rules')));
console.log(JSON.stringify({companyCandidates:calendar.awards.filter(a=>!a.history).length,companyRecords:calendar.awards.length,knownPrograms:true,companyOnly:true,newProgramAdmission:true,exactDeadline:true,noiseExcluded:true,rebuildPersistence:true,idempotent:true,secondSearch:true}));
