import {filterApplicationCalendar} from './research-policy.mjs';

// Recipient classification is independent of who may submit the application.
const projectIds=new Set(['gbai','tsinghuakc','inai','ifstudent']);
const personalHistory=new Set(['pastchina','pastasia','pastcyzone']);
const neutralExceptions=new Set(['women-forbes-u30','women-wie']);
export function isPersonalCandidate(a){
 if(a.history)return false;
 if(projectIds.has(a.id))return false;
 if(a.id.startsWith('women-')&&!neutralExceptions.has(a.id)||a.id==='fortune-mpw')return false;
 return !/^(?:企业|团队|品牌|产品|作品|机构)/.test(a.subject||'');
}
function tidy(data){
 const ids=new Set(data.awards.map(a=>a.id));
 data.phases=[...new Map((data.phases||[]).filter(p=>ids.has(p.award)).map(p=>[p.id,p])).values()];
 if(data.history)data.history=data.history.filter(h=>ids.has(typeof h==='string'?h:h.award||h.id));
 if(data.catalogueCategories)for(const c of data.catalogueCategories)c.count=data.awards.filter(a=>a.catalogueCategory===c.name).length;
}
function profile(a,scope){
 if(a.id==='capek'){
  a.subject='个人／人物奖类别';
  a.subcategories=(a.subcategories||[]).filter(s=>/个人|人物|企业家/.test(s));
  a.eligibility='仅选择个人奖，如年度新锐企业家等；提交本人在机器人技术、经营或产业发展中的贡献。品牌、产品及应用场景类别归公司日历，不作为个人荣誉。';
  a.fit='以本人在机器人行业的实际贡献匹配个人奖类别；企业成果可作贡献证明。';
 }
 if(a.id==='women-forbes-u30'){
  a.subject='个人／不限性别';a.genderRestriction='any';
  a.eligibility='2026届要求1996年1月1日及以后出生，企业总部、主要团队或核心业务在中国内地；可自荐。两位创始人按2000年出生，年龄符合。'+(scope==='founder'?'闵宇恒2025年已入选；后续重复参评资格须按当届规则核对，不能直接认定可再次入选。':'未将另一位创始人2025年的入选记录视为本人的历史荣誉；其他条件按本人实际资料审核。');
 }
 if(a.id==='women-wie'){
  a.subject='个人／不限性别／会员条件';a.genderRestriction='any';
  a.eligibility='IEEE学生或研究生会员，连续WIE会员满2年，未获过此奖；重点为志愿服务与社群贡献，不限性别。'+(scope==='founder'?'当前在读状态及IEEE、WIE会员年限未核实。':'博士在读背景不自动证明IEEE、WIE会员资格及年限。')+'满足这些条件后才能安排申报。';
 }
 if(a.id==='gsea')a.eligibility='18—30岁，在校学生企业家；同一家公司同届只允许一位所有者或联合创始人参选。企业经营至少6个月，须达官方收入或投资标准；研究生还须满足连续就学要求。'+(scope==='founder'?'当前在读状态需核实。':'在读身份仍须符合连续学习及企业经营等条件。');
}
export function reconcilePersonalCalendar(data,scope,peers=[]){
 if(!data?.awards||scope==='company')return;
 const current=new Map(data.awards.map(a=>[a.id,a]));
 for(const peer of peers)for(const a of peer?.awards||[])if(isPersonalCandidate(a)&&!current.has(a.id))current.set(a.id,structuredClone(a));
 data.awards=[...current.values()].filter(a=>a.history?scope==='founder'&&personalHistory.has(a.id):!projectIds.has(a.id)&&!(scope==='founder'&&!isPersonalCandidate(a))&&!/^(?:企业|团队|品牌|产品|作品|机构)/.test(a.subject||''));
 const ids=new Set(data.awards.map(a=>a.id));
 const phases=new Map((data.phases||[]).map(p=>[p.id,p]));
 for(const peer of peers)for(const p of peer?.phases||[])if(ids.has(p.award)&&!phases.has(p.id))phases.set(p.id,structuredClone(p));
 data.phases=[...phases.values()];
 for(const a of data.awards)profile(a,scope);
 filterApplicationCalendar(data);tidy(data);
}

export function addApeaWomen(data){
 const id='women-apea-top100',source='https://www.sina.cn/news/detail/5368107680140316.html';
 if(!data?.awards)return;
 if(!data.awards.some(a=>a.id===id))data.awards.push({id,name:'亚太最具影响力青年女性TOP100',short:'亚太青年女性TOP100',organizer:'APEA亚太青年企业家论坛旗下亚太青年领袖计划',subject:'女性个人／报名渠道尚未公开',genderRestriction:'women',history:false,researchCandidate:true,category:'创业与商业人物类',catalogueCategory:'创业与商业人物类',overview:['亚太青年领袖计划发布的跨领域青年女性人物榜单，覆盖商业、科技、文化、体育和学术。2026届100位入选者中，商业科技领域13位；主要价值为区域人物传播与跨领域交流。它不是Enterprise Asia的同名APEA企业奖，也不能据此称为APEC官方奖。'],eligibility:'主办方介绍面向APEC经济体45岁以下女性，关注个人成就、社会贡献与国际影响力。2000年出生满足已公开的年龄范围；完整申报办法及公开自荐渠道尚未披露，不能认定已开放申请。',window:'2026年11月22日已发布结果；2027届报名起止日、报名表和评审安排尚未公布。',fee:'已读取的发布资料没有披露申请或入选后的费用，不据此认定免费。',materials:'主办方尚未公开本项目的完整申报表和材料清单。',participation:['用户指定关注项目，保留在女性日历中跟踪。正式公开报名入口公布前，不列为已开放自主申报。'],subcategories:['亚太最具影响力青年女性TOP100（跨领域人物榜）'],selectionFacts:['已核实2026届榜单和主办账号；结果公布日期不是申报日期。','报名渠道未公开，既不虚构申报窗口，也不擅自认定仅限外部提名。'],reference:{award:'2026年11月22日发布榜单'},planMonths:[],sources:[['主办方认证账号发布2026榜单',source],['主办方介绍评选范围','https://www.sina.cn/news/detail/5368375528133717.html']],evidenceDate:'2026-12-08'});
 data.awards.find(a=>a.id===id).discoveryTracking=true;
 if(!(data.phases||=[]).some(p=>p.id===id+'-2026-published'))data.phases.push({id:id+'-2026-published',award:id,stage:'award',precision:'day',start:'2026-11-22',end:'2026-11-22',label:'2026榜单发布，非申报日期',source});
 tidy(data);
}
