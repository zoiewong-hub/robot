import {filterApplicationCalendar} from './research-policy.mjs';
import {reconcilePersonalCalendar,addApeaWomen} from './calendar-scope.mjs';
import {applyEventPrograms} from './event-programs.mjs';
import {applyIyiouRanking} from './iyiou-ranking.mjs';
import {applyCompanyGrowthRankings} from './company-growth-rankings.mjs';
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
 const matching=data?.awards?.filter(a=>/^(?:中国)?AI出海未来独角兽企业TOP100$/.test(a.name.replace(/20\d{2}年?|[“”"\s]/g,'')))||[];
 const a=matching.find(a=>a.id==='discovered-88de1605')||matching[0];if(!a)return;
 for(const other of matching.filter(x=>x!==a)){(data.aliases||={})[other.id]=a.id;for(const p of data.phases)if(p.award===other.id)p.award=a.id;}
 data.awards=data.awards.filter(x=>!matching.includes(x)||x===a);a.programKey='welian-ai-global';a.name='中国AI出海未来独角兽企业TOP100';a.short='AI出海未来独角兽企业TOP100';a.discoveryTracking=true;
 (data.aliases||={})['discovered-38c5789f']=a.id;
 const original='https://www.163.com/dy/article/L1T9L7EP05118VIB.html';
 a.organizer='微链联合多家合作单位（2026征集通知未列合作单位名单）';a.subject='企业／公开报名';a.selfApplication=true;a.researchCandidate=false;
 a.catalogueCategory='企业榜单';a.category='企业榜单';
 a.overview=['微链联合合作单位发起的中国AI出海企业榜单，围绕东盟产业需求，寻找具备独角兽潜力的AI企业。征集覆盖智能交互、工业AI与智能制造、跨境商贸、智慧农业、公共服务、金融科技、文旅、AIGC和AI基础设施等方向。其价值主要为东盟市场的企业展示与产业合作对接；具身智能业务需同时满足技术、东盟布局、投资和估值条件。网易号是微链发布通知的平台，网易不因此成为主办方。'];
 a.window='2026年7月15日—7月31日申报；2026年9月19日已在第23届中国—东盟博览会期间于南宁发布。9月19日微链发布稿及东博会官方后续报道确认实际日期，取代征集通知中的9月中下旬计划。2027届尚未公布。';
 a.eligibility='中国境内注册并持续正常运营的独立法人企业；核心业务属于AI赛道，具备自主核心技术或差异化场景方案；已在东盟落地商业化业务，或已有明确的东盟落地计划及可适配方案；获得过专业投资机构投资，最新估值经评估达1亿美元及以上（原文同时列7亿元人民币及以上）；成立年限须符合原文口径。存在危害国家安全、行贿受贿、重大负面舆情、濒临破产清算或属于国有企业的，原则上不予上榜。';
 a.materials='微链公开报名表包括企业全称、成立日期、注册地、简介、估值与融资轮次、创始团队、对接人、Logo、估值证明及其他材料；完整征集原文还提供咨询方式。';
 a.participation=['通过微链公开报名平台选择“2026中国AI出海未来独角兽企业TOP100”，填写资料并上传附件。','原文咨询对接：微信 welian-02；联系电话 13157121973。'];
 a.subcategories=['2026中国AI出海未来独角兽企业TOP100'];
 a.fee='已读取的2026征集原文未披露报名、评审或获选后费用，不能据此认定免费。';
 a.reference={submit:'2026年7月15日—7月31日（微链原始征集）',award:'2026年9月19日已发布，南宁，第23届中国—东盟博览会期间'};
 a.selectionFacts=['原文已完整读取，发布时间为2026年7月15日18:30:59，发布账号为微链。申报“即日起”据此归入7月15日，不沿用截图时无法确定的开始日。','原文同时写“成立不超过10年”和“2015年1月1日后成立”，与2026届年份存在口径不一致；保留两项表述，由组织方解释，不擅自改成年份。','专业投资机构投资与至少1亿美元估值是分别列出的条件；融资金额不能替代估值证明。','报名属于自主申请，最终资格和入选仍取决于实际材料与评选。'];a.dateEvidence='已读取主办方微链发布的网易号征集原文';a.evidenceDate='2026-12-07';a.sourcePublishedAt='2026-07-15T18:30:59+08:00';
 const published='https://www.163.com/dy/article/L77CAVKD05118VIB.html',expo='https://www.sina.cn/news/detail/5348413180740704.html';
 a.eventKey='welian';a.eventRelationship='2026届在第23届中国—东盟博览会期间发布；东博会是发布活动平台，网易为发布渠道，不能因此替代榜单组织方。';
 a.selectionFacts.push('7月征集和9月发布均来自微链同一账号及同一届东博会，“中国AI出海…”与“AI出海…”作为同届异名合并。','东博会官方报道确认9月19日实际发布；不把9月29日报道发布时间当成活动日。','微链原榜单介绍/lists/7在本次核对返回404；保留可读取的原始征集、发布报道及官方表单，表单仍存在不代表2026申报仍开放。');a.evidenceDate='2026-12-09';
 const prior=matching.flatMap(a=>a.sources||[]);a.sources=[['微链发布的2026征集原文（网易号，含条件与日程）',original],['微链发布的2026实际榜单发布报道（9月19日）',published],['东博会秘书处认证账号确认活动实际日期',expo],['东博会官方微信公众号活动全文','https://mp.weixin.qq.com/s/VSa8LsiZJTZiYlRIUpxaqQ'],['微链官方2026榜单报名表','https://ecohub.welian.com/apply'],...prior.filter(([,url])=>!url.includes('news.google.com')&&!url.includes('ecohub.welian.com')&&![original,published,expo,'https://mp.weixin.qq.com/s/VSa8LsiZJTZiYlRIUpxaqQ'].includes(url))];
 data.phases=data.phases.filter(p=>!(p.award===a.id&&(p.id?.startsWith('checked-'+a.id+'-')||p.evidenceType==='user-provided-source-screenshot')));
 data.phases=data.phases.filter(p=>!(p.award===a.id&&p.stage==='award'&&p.start?.startsWith('2026-')&&p.precision==='month'));
 for(const p of [{stage:'submit',precision:'day',start:'2026-07-15',end:'2026-07-31',label:'2026申报：原文发布之日起至7月31日',source:original},{stage:'award',precision:'day',start:'2026-09-19',end:'2026-09-19',label:'2026实际发布（活动日，非报道发布时间）',source:published}])data.phases.push({...p,id:'checked-'+a.id+'-'+p.stage+'-2026',award:a.id,evidenceType:'organizer-announcement'});
}
export function applyReviewedCatalogue(state,{peerData}={}){
 const personalPeers=state.project?[peerData].filter(Boolean):[structuredClone(state.data),structuredClone(state.data.femaleCalendar)].filter(Boolean);
 const scopes=state.project?[[state.project.id,state.data]]:[['founder',state.data],['women',state.data.femaleCalendar],['company',state.data.companyCalendar]];
 for(const [scope,data]of scopes){if(!data)continue;applyEventPrograms(data,scope);if(scope==='company'){add(data,'fortune-tech50');applyIyiouRanking(data);updateGoGlobal(data);applyCompanyGrowthRankings(data);}else {add(data,'fortune');if(scope==='women'){add(data,'fortune-mpw');addApeaWomen(data);}reconcilePersonalCalendar(data,scope,personalPeers);}filterApplicationCalendar(data);}
 return state;
}
