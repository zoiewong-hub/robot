const checked='2026-12-14';
const growthURL='https://eu.36kr.com/zh/p/3857980507919622';
const nezhaURL='https://nezha.chinagazelle.cn/cognizance/list';
const nezhaReport='https://zcgs.nwpu.edu.cn/info/1022/26661.htm';
const records=[{
 id:'pasttop100',programKey:'36kr-growth100',name:'36氪最具价值成长企业100',short:'36氪·成长企业100',organizer:'36氪',
 overview:['36氪面向创新成长企业开展的企业榜单，依据成长、技术、资本、产业与影响力遴选，适用于机器人企业的技术及商业化成果展示。','零次方2026年已入选（用户确认）；沿用原“最具价值成长企业TOP100”记录，合并补全主办方与正式榜名。'],
 subcategories:['最具价值成长企业100'],
 eligibility:'创新成长企业可提交申报；以技术、经营增长及产业成果参评。官方发布稿列示的入围企业平均年龄、融资轮次和增速属于群体统计，不作为硬性准入门槛。',
 window:'2026年4月启动评选，仅核到月份；2026年6月18日官方发布稿刊发，具体申报截止日及颁奖日未核实。2027届日程未公布，往届时间仅作跟踪参考。',
 materials:'可预先整理企业简介、核心产品、研发及专利、订单与营收增长、融资和商业化案例；最终清单以当届正式申报表为准。',
 participation:['关注36氪同名榜单的当届征集公告并提交企业资料，2026官方发布稿确认曾收到企业申报。'],
 selectionFacts:['2026年已入选的信息来自用户2026年12月14日确认；本次未将公开发布稿等同于零次方的个人证书或获奖证明。','6月18日为官方文章刊发日，不擅自改写为颁奖日；4月启动仅记录到月份，截止日期未核实。','本榜单与36氪WISE年度企业系列名册分属不同项目，不合并。'],
 sources:[['36氪官方榜单发布稿（含4月启动与企业申报说明）',growthURL]],
 reference:{submit:'2026年4月启动评选（仅到月份；截止日未核）',award:'2026年6月18日官方榜单发布稿刊发（非已核实颁奖日）'},
 phases:[{stage:'submit',precision:'month',month:'2026-04',display:'2026年4月启动（仅到月份）',label:'4月启动评选（仅到月份；非完整申报期）',source:growthURL},{stage:'award',precision:'day',start:'2026-06-18',end:'2026-06-18',label:'官方榜单发布稿刊发（非颁奖日）',source:growthURL}]
},{
 id:'gei-nezha',programKey:'gei-nezha',name:'GEI中国哪吒企业榜单',short:'GEI·中国哪吒企业',organizer:'长城战略咨询（GEI）',
 overview:['长城战略咨询面向早期高成长科技企业开展的哪吒企业研究与榜单，关注技术创新、早期融资与成长潜力。','零次方2026年已入选（用户确认）；与已有“2025 GEI中国科创未来之星企业”分开保存。'],
 subcategories:['中国哪吒企业'],
 eligibility:'往届公开口径为在中国注册、具有独立法人资格、成立不超过3年（含）、A轮（含）前累计私募融资1亿元人民币及以上且未上市的科技创新型企业。年限与融资条件应按当届基准日核对，已入选不代表下一年度仍自动符合条件。',
 window:'2026年9月22日报告与榜单发布，9月23日相关发展大会另设颁证授牌环节。报告标题为2026，统计及部分名单标注2025年度，零次方证书对应年度尚未逐项核对。2027届征集和截止日期未公布。',
 materials:'通过哪吒企业服务平台查看当届表单，准备注册及成立日期、融资轮次与投资证明、主营业务和技术成果等；以平台当届要求为准。',
 participation:['通过哪吒企业服务平台的认定申报入口查看当届开放项目；相关地区2026征集通知允许符合条件的企业线上申请。'],
 selectionFacts:['2026年已入选来自用户确认；不把报告统计年度直接当作零次方证书年度。','《GEI中国哪吒企业研究报告2026》于2026年9月发布，统计2025年哪吒企业情况；两种年度分别保留。','部分地区转载征集通知列2026年3月31日截止，尚未核实为全国统一截止日，因此不作为全国申报日程。','9月22日为报告发布日；9月23日发展大会的颁证授牌不直接等同于本公司领取日期。'],
 sources:[['GEI哪吒企业官方认定申报入口',nezhaURL],['GEI官方企业与榜单目录','https://nezha.chinagazelle.cn/directory/list/1'],['西北工业大学成果转化企业说明报告9月22日发布',nezhaReport],['天津市政府：企业条件、9月23日发展大会及授牌','https://www.tj.gov.cn/sy/tjxw/202609/t20260924_7381647.html'],['常州市政府说明2026报告与2025统计年度','https://www.changzhou.gov.cn/ns_news/905179159283406'],['地区2026征集通知转载（非全国截止依据）','https://www.sohu.com/a/993386190_121117474']],
 reference:{submit:'2027届征集待公布；往届地区通知不作为全国统一截止',award:'2026年9月22日报告与榜单发布（报告2026，统计年度2025）'},
 phases:[{stage:'award',precision:'day',start:'2026-09-22',end:'2026-09-22',label:'报告与榜单发布（2026报告，2025统计口径）',source:nezhaReport}]
}];

export function applyCompanyGrowthRankings(data){
 if(!data?.awards)return;
 const managed=new Set(records.flatMap(record=>record.phases.map((_,index)=>'company-growth-'+record.id+'-'+index+'-2026')));
 data.phases=(data.phases||[]).filter(phase=>!managed.has(phase.id));
 for(const template of records){
  const {phases,...fields}=structuredClone(template);
  let award=data.awards.find(a=>a.id===fields.id||a.programKey===fields.programKey);
  if(!award){award={};data.awards.push(award);}
  Object.assign(award,fields,{subject:'企业／公开申报',category:'企业榜单',catalogueCategory:'企业榜单',history:false,researchCandidate:false,selfApplication:true,noticeTracking:true,evidenceDate:checked,planMonths:[],fee:'已读取资料未列完整费用，不据此认定免费。',fit:'结合真实企业技术及成长成果评估当届申报。',caution:'往届入选记录与下一届报名资格分别核对。',state:'2026年已入选；跟踪新一届',action:'跟踪同名榜单当届申报公告。',achievementEvidence:{origin:'user',year:2026,status:'已入选',confirmedAt:checked}});
  data.phases||=[];
  for(const [index,phase] of phases.entries()){
   const id='company-growth-'+award.id+'-'+index+'-2026';
   const existing=data.phases.find(p=>p.id===id);
   const value={...phase,id,award:award.id,evidenceType:'public-source'};
   if(existing)Object.assign(existing,value);else data.phases.push(value);
  }
  data.history||=[];
  const history={award:award.id,year:2026,status:'已入选',origin:'user',confirmedAt:checked};
  const index=data.history.findIndex(h=>(typeof h==='string'?h:h.award||h.id)===award.id);
  if(index<0)data.history.push(history);else data.history[index]=history;
 }
}
