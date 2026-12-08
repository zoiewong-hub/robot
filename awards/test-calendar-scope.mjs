import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createWomenCalendar} from './women-calendar.mjs';
import {createCompanyCalendar} from './company-calendar.mjs';
import {applyReviewedCatalogue} from './reviewed-catalogue.mjs';
import {isExcludedAward} from './research-policy.mjs';
import {searchKeywords} from './keyword-search.mjs';
const data=JSON.parse(await fs.readFile('seed.json','utf8'));
data.femaleCalendar=createWomenCalendar(data);data.companyCalendar=createCompanyCalendar(data);
const state={data};applyReviewedCatalogue(state);
const removed=['women-mdpi-robotics','women-mdpi-jimaging','women-mdpi-designs','women-mdpi-electronics','women-acmw','tsinghuapresident','women-tsinghua-doctor','women-cartier'];
for(const [name,d]of [['founder',data],['women',data.femaleCalendar],['company',data.companyCalendar]]){
 for(const id of removed){assert(!d.awards.some(a=>a.id===id),name+' retains '+id);assert(!d.phases.some(p=>p.award===id),name+' retains phase '+id);}
 const ids=new Set(d.awards.map(a=>a.id));assert.equal(ids.size,d.awards.length,'Unique award IDs');assert(d.phases.every(p=>ids.has(p.award)),'No orphan schedule phases');
}
for(const d of [data,data.femaleCalendar])for(const id of ['gbai','tsinghuakc','inai','ifstudent'])assert(!d.awards.some(a=>a.id===id),'Project award in personal calendar: '+id);
for(const id of ['gbai','tsinghuakc','inai'])assert(data.companyCalendar.awards.some(a=>a.id===id),'Company program lost: '+id);
for(const id of ['women-forbes-u30','women-wie','u30','gsea'])for(const d of [data,data.femaleCalendar])assert(d.awards.some(a=>a.id===id),'Gender-neutral program missing: '+id);
assert(data.femaleCalendar.awards.some(a=>a.id==='women-apea-top100'));assert(!data.awards.some(a=>a.id==='women-apea-top100'));
assert(data.femaleCalendar.phases.some(p=>p.award==='women-apea-top100'&&p.stage==='award'&&p.start==='2026-11-22'));
assert(!data.femaleCalendar.phases.some(p=>p.award==='women-apea-top100'&&p.stage==='submit'),'Publication date is not an application date');
assert(!data.femaleCalendar.awards.some(a=>a.id==='pastchina'),'Do not share male historical awards');
assert(data.awards.filter(a=>a.history).every(a=>['pastchina','pastasia','pastcyzone'].includes(a.id)));
assert(data.awards.find(a=>a.id==='capek').subcategories.every(s=>/个人|人物|企业家/.test(s)));
assert.match(data.awards.find(a=>a.id==='women-forbes-u30').eligibility,/2025.*入选/);
assert.match(data.awards.find(a=>a.id==='gsea').eligibility,/一位/);
const first=JSON.stringify(state);applyReviewedCatalogue(state);assert.equal(JSON.stringify(state),first,'Repeated application must not grow records or notes');
const rebuilt=createCompanyCalendar(data);for(const id of ['gbai','tsinghuakc','inai'])assert(rebuilt.awards.some(a=>a.id===id),'Company base must survive personal filtering: '+id);
assert(rebuilt.awards.find(a=>a.id==='capek').subcategories.some(s=>/品牌|产品/.test(s)),'Company subcategories must survive personal filtering');
for(let i=0;i<3;i++){data.femaleCalendar=createWomenCalendar(data);data.companyCalendar=createCompanyCalendar(data);applyReviewedCatalogue(state);}
assert.equal(new Set(data.femaleCalendar.awards.map(a=>a.id)).size,data.femaleCalendar.awards.length,'No duplicate neutral records after regeneration');
for(const name of ['Robotics Travel Award','Journal of Imaging差旅奖','ACM-W计算机研究会议奖学金','清华大学“校长杯”创新挑战赛','清华大学博士博士后科技创新创业大赛','Cartier Women’s Initiative'])assert(isExcludedAward({name,selfApplication:true}),'An explicit application flag must not bypass user exclusions');
const searchState={project:{id:'women'},data:{awards:[data.femaleCalendar.awards.find(a=>a.id==='women-apea-top100')],phases:[]}};
const report=await searchKeywords(searchState,{revision:1,keywords:[]},{fetcher:async()=>new Response('<rss><channel></channel></rss>'),now:new Date('2026-12-08T00:00:00Z')});
assert(report.keywords.some(k=>k.award==='women-apea-top100'),'APEA must be searched by recurring updates without altering user configuration');
const peer=structuredClone(data.femaleCalendar),single={project:{id:'founder'},data:{awards:[],phases:[],history:[]}};applyReviewedCatalogue(single,{peerData:peer});assert(single.data.awards.some(a=>a.id==='women-wie'),'Standalone scope must reconcile neutral programs');assert.equal(single.data.awards.filter(a=>a.id==='women-wie').length,1);
console.log(JSON.stringify({removedAcrossAll:true,noReappearance:true,recipientRouting:true,genderNeutralShared:true,profileRestrictions:true,historyOwnership:true,apeaWomenOnly:true,noFabricatedDeadline:true,idempotent:true}));
