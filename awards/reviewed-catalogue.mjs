import {filterApplicationCalendar} from './research-policy.mjs';
const directory='https://www.fortunechina.com/rankings/node_13102.htm';
const root='https://www.fortunechina.com/rankings/c/2026-01/27/';
const common={organizer:'《财富》（中文版）编辑部',history:false,researchCandidate:false,selfApplication:true,evidenceDate:'2026-12-07',planMonths:[],materials:'先填写官方预申报表；收到编辑部邮件后按正式申报表提交完整材料。预申报不等于完成正式申报。',fee:'已读取的官方申报页未列收费标准；无依据认定免费或以付费换取入选。',participation:['通过官方申报页填写预申报意向，收到邮件后提交完整材料。'],selectionFacts:['全年接受申报；年度截止后提交的信息纳入次年候选池，不代表下一届截止日已经公布。','编辑部进行遴选，接受自主申报不等于保证入选。'],reference:{},noticeTracking:true};
const records={
 fortune:{...common,id:'fortune',name:'财富中国40位40岁以下商界精英／最具潜力商界精英',short:'财富·40 Under 40',dateIdentity:'中国40位40岁以下的商界精英',subject:'个人／公开自荐',category:'创业与商业人物类',catalogueCategory:'创业与商业人物类',overview:['《财富》中文版自2011年推出的青年商业人物榜单，包含40人主榜和最具潜力商界精英榜。其价值在综合财经媒体中的创始人品牌展示与商业影响力传播；对早期企业可重点评估潜力榜，以本人创新贡献和可验证的企业进展支撑申请。'],eligibility:'候选人为创始人或联合创始人，榜单发布前未满40岁。官方列B轮及以上融资、产品创新与社会责任等期望特质，并明确“不局限于”；B轮不能写成绝对门槛。两位创始人2000年出生，2026年均为26岁，年龄符合；其他条件按真实成果评估。',subcategories:['中国40位40岁以下的商界精英（主榜40人）','中国40岁以下最具潜力的商界精英'],window:'2026年度申报截止：2026年7月2日；全年接受申报，截止后的材料纳入次年候选池。',sources:[['官方申报条件、截止日期与自荐入口',root+'content_404981.htm'],['官方榜单申报目录',directory]],reference:{submit:'2026年7月2日截止；之后进入次年候选池'},deadline:'2026-07-02'},
 'fortune-mpw':{...common,id:'fortune-mpw',name:'财富中国最具影响力的商界女性',short:'财富·商界女性',dateIdentity:'中国最具影响力的商界女性',subject:'女性个人／公开申报',category:'创业与商业人物类',catalogueCategory:'创业与商业人物类',overview:['《财富》中文版自2010年推出的女性商业领导力榜单，包含主榜与未来榜，关注女性通过核心决策对企业、行业和中国市场产生的影响。对科技女性创始人，未来榜是更值得评估的方向；主要价值为商业媒体曝光与行业影响力展示，仍需以实际经营和核心业务贡献竞争入选。'],eligibility:'女性创始人、联合创始人或管理核心业务的核心管理者；在相关行业具有一定影响力，且影响力主要覆盖中国市场。身份符合可申报范围，不据此认定已具备竞争优势。',subcategories:['中国最具影响力的商界女性（主榜）','中国最具影响力的商界女性未来榜'],window:'2026年度申报截止：2026年8月14日；全年接受申报，截止后的材料纳入次年候选池。',sources:[['官方资格、截止日期与预申报入口',root+'content_406041.htm'],['官方榜单申报目录',directory]],reference:{submit:'2026年8月14日截止；之后进入次年候选池'},deadline:'2026-08-14'},
 'fortune-tech50':{...common,id:'fortune-tech50',name:'财富中国科技50强',short:'财富·中国科技50强',dateIdentity:'中国科技50强',subject:'企业／公开申报',category:'企业榜单',catalogueCategory:'企业榜单',overview:['《财富》中文版面向以技术创新为核心、具有长期潜力与全球视野的中国科技企业开展的年度榜单，重视研发创新、商业价值和社会影响。其价值为企业在综合财经媒体与产业受众中的技术品牌展示；适合具身智能企业用原创技术、实际客户和商业化成果参评。'],eligibility:'企业主营业务在中国（含港澳台），实控人为中国国籍人士或华人；企业具备一定商业价值和社会影响力。未列必须上市或特定融资轮次的条件。',subcategories:['中国科技50强（企业榜单）'],window:'2026年度申报截止：2026年4月30日；全年接受申报，截止后的材料纳入次年候选池。',sources:[['官方企业条件、截止日期与预申报入口',root+'content_446881.htm'],['官方榜单申报目录',directory]],reference:{submit:'2026年4月30日截止；之后进入次年候选池'},deadline:'2026-04-30'}
};
function add(data,key){
 if(!data?.awards)return;
 const template=records[key],existing=data.awards.find(a=>a.id===key||key==='fortune-tech50'&&/财富.*科技50强/.test(a.name));
 const {deadline,...record}=structuredClone(template),id=existing?.id||key;
 // Enrich only the checked fields; preserve later-year discoveries and user-owned settings.
 if(existing)Object.assign(existing,record,{id,programKey:key});else data.awards.push({...record,id,programKey:key});
 const url=record.sources[0][1];
 if(!data.phases.some(p=>p.award===id&&p.stage==='submit'&&p.end===deadline))data.phases.push({id:'checked-'+id+'-2026-submit',award:id,stage:'submit',precision:'day',start:deadline,end:deadline,label:'2026年度申报截止；全年候选池另见规则',source:url});
 if(data.catalogueCategories){const category=record.catalogueCategory;if(!data.catalogueCategories.some(c=>c.name===category))data.catalogueCategories.push({name:category,short:category,count:0});}
}
function updateGoGlobal(data){
 const a=data?.awards?.find(a=>/中国AI出海未来独角兽企业TOP100/.test(a.name));if(!a)return;
 a.organizer='微链（已核对官方报名平台）；联合主办方见当届完整征集通知';a.subject='企业／公开报名';a.selfApplication=true;
 a.catalogueCategory='企业榜单';a.category='企业榜单';
 a.overview=['面向中国AI出海企业的未来独角兽榜单，微链官方平台提供企业自主报名表。可用于出海业务、产业合作与企业成长性的对外展示。网易是发现该评选的媒体来源，不能据此把网易写成主办方；报名价值应结合出海业务与估值等条件评估。'];
 a.window='用户提供的网易原文截图写明：2026年7月31日申报截止，计划于2026年9月中下旬发布。原文“即日起”的开始日未从完整文章核对，不推算起始日。';
 a.eligibility='截图明确列出：获专业投资机构投资，最新估值经评估达到1亿美元及以上（7亿元人民币及以上）；企业成立不超过10年。还需满足完整征集通知中的中国AI出海业务等条件。不能将融资金额当成估值，也不能仅因机器人业务就认定符合。';
 a.materials='官方报名表包括企业全称、成立日期、注册地、简介、估值与融资轮次、创始团队、对接人、Logo、估值证明及其他材料。';
 a.participation=['微链官方报名平台选择“2026中国AI出海未来独角兽企业TOP100”，填写企业资料并上传附件。'];
 a.subcategories=['2026中国AI出海未来独角兽企业TOP100'];
 a.reference={submit:'2026年7月31日截止（用户提供的原文截图）',award:'计划2026年9月中下旬发布（用户提供的原文截图，非实际发布日期确认）'};
 a.selectionFacts=['已核对微链官方自主报名入口；日程与部分条件来自用户提供的网易正文截图，未把截图误标成已读取的官方原文。','估值须有评估或证明；不保证企业达到条件或能够入选。'];a.dateEvidence='用户提供的网易原文截图';
 a.sources=[...new Map([['微链官方2026榜单报名表','https://ecohub.welian.com/apply'],['微链2026榜单介绍','https://ecohub.welian.com/lists/7'],...a.sources].map(s=>[s[1],s])).values()];
 for(const p of [{stage:'submit',precision:'day',start:'2026-07-31',end:'2026-07-31',label:'申报截止（用户提供原文截图）'},{stage:'award',precision:'month',start:'2026-09-01',end:'2026-09-30',display:'2026年9月中下旬（计划，原文截图）',label:'仅确定月份与中下旬，非精确日期'}])if(!data.phases.some(x=>x.award===a.id&&x.stage===p.stage&&x.end===p.end))data.phases.push({...p,id:'checked-'+a.id+'-'+p.stage+'-2026',award:a.id,source:a.sources.find(([label])=>/发现来源/.test(label))?.[1]||a.sources[0][1],evidenceType:'user-provided-source-screenshot'});
}
export function applyReviewedCatalogue(state){
 const scopes=state.project?[[state.project.id,state.data]]:[['founder',state.data],['women',state.data.femaleCalendar],['company',state.data.companyCalendar]];
 for(const [scope,data]of scopes){if(!data)continue;if(scope==='company'){add(data,'fortune-tech50');updateGoGlobal(data);}else {add(data,'fortune');if(scope==='women')add(data,'fortune-mpw');}filterApplicationCalendar(data);}
 return state;
}
