const canonicalId = 'discovered-5f84d00f';
const call = 'https://www.iyiou.com/analysis/202608031136978';
const analysis = 'https://www.iyiou.com/analysis/202609081139197';
const result = 'https://www.astralldynamics.com/news-detail/22.html';
export const iyiouRankingName = /(?:全球)?具身智能(?:标杆企业|商业化)TOP\s*100/i;

export function applyIyiouRanking(data) {
 const same = data.awards.filter(a => a.id === canonicalId || iyiouRankingName.test(a.name));
 const existing = same.find(a => a.id === canonicalId) || same[0];
 const id = existing?.id || canonicalId;
 for (const other of same.filter(a => a.id !== id)) {
  (data.aliases ||= {})[other.id] = id;
  data.awards = data.awards.filter(a => a.id !== other.id);
  data.phases = data.phases.map(p => p.award === other.id ? {...p, award: id} : p);
 }
 const award = {
  id, programKey: 'iyiou-embodied-top100', name: '全球具身智能标杆企业TOP100',
  short: '亿欧·具身智能标杆企业TOP100', dateIdentity: '具身智能商业化TOP100榜单',
  organizer: '亿欧智库（榜单发起方）', subject: '企业／机构／公开申报',
  category: '企业榜单', catalogueCategory: '企业榜单',
  history: false, researchCandidate: false, selfApplication: true, noticeTracking: true, discoveryTracking: true,
  overview: ['榜单在世界机器人大会期间的亿欧具身智能商业落地论坛发布，按商业化表现比较产业链企业。适合用可核验订单、收入、交付规模与客户现场案例展示实际落地，入选价值主要是行业曝光及商业化案例展示。'],
  eligibility: '2026年公告面向具身智能产业链中具有代表性实践的企业和机构，具体评价覆盖商业化、工程化、场景落地和资本及市场认可。',
  window: '2026年8月3日亿欧公告已开放榜单申报，公开资料未找到截止日。8月21日论坛现场发布榜单。2027届安排尚未核实。',
  subcategories: ['具身智能大脑', '核心部件', '数据采集', '本体制造'],
  materials: '正式清单以当届表单为准。建议准备可核验的商业订单、营收、量产和交付数据，以及真实客户应用证明。',
  fee: '已查的2026年公开资料未披露参评费用。',
  participation: ['2026年亿欧公告通过榜单申报二维码或原文入口提交。论坛观众报名与企业榜单申报是两个入口。'],
  sources: [['官方征集及报名说明', call], ['官方榜单解读', analysis], ['世界机器人大会官方议程', 'https://www.worldrobotconference.com/expo/event/267.html'], ['入选企业确认8月21日实际发布', result]],
  planMonths: [], reference: {}, evidenceDate: '2026-12-09'
 };
 if (existing) Object.assign(existing, award);
 else data.awards.push(award);
 const dates = [
  {stage:'submit', dateRole:'opening', start:'2026-08-03', source:call, label:'亿欧8月3日公告确认申报已开放；截止日未披露'},
  {stage:'award', start:'2026-08-21', source:result, label:'2026届实际发布'}
 ];
 for (const date of dates) {
  const phaseId = 'iyiou-top100-' + date.stage + '-2026';
  if (!data.phases.some(p => p.id === phaseId)) data.phases.push({...date,id:phaseId,award:id,precision:'day',end:date.start});
 }
 if(data.catalogueCategories&&!data.catalogueCategories.some(c=>c.name==='企业榜单'))data.catalogueCategories.push({name:'企业榜单',short:'企业榜单',count:0});
}
