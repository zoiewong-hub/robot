// Reuse researched company/project records; do not convert personal honors into company awards.
export function createCompanyCalendar(founder){
 const candidates=['capek','gbai','inai','tsinghuakc','tsinghuapresident'];
 const historical=['pastventure','pastfamily','pastgei','pastbda','pastcyzone','pasttop50','pasttop100','pastcup'];
 const selected=new Set([...candidates,...historical]);
 const awards=founder.awards.filter(a=>selected.has(a.id)).map(a=>structuredClone(a));
 const doctoral=founder.femaleCalendar?.awards.find(a=>a.id==='women-tsinghua-doctor');
 if(doctoral)awards.push({...structuredClone(doctoral),subject:'团队／企业项目'});
 for(const a of awards){
  a.catalogueCategory=a.history?'公司历史记录':a.id.startsWith('tsinghua')||a.id==='women-tsinghua-doctor'?'创新创业赛事':a.id==='gbai'?'企业榜单':'机器人与科技项目奖';
  if(a.id==='capek'){
   a.subject='企业／品牌／产品／应用场景';
   a.subcategories=(a.subcategories||[]).filter(s=>!/^个人奖/.test(s));
   a.eligibility='从事机器人相关业务的企业或项目团队；按品牌、产品或应用场景类别填写对应表格，产品及项目须满足当届销售、落地或验收要求。';
   a.materials='企业介绍、产品或项目成果及应用证明；使用官网对应类别的申报表。';
   a.overview=['恰佩克奖创办于2014年，围绕机器人产业设置品牌、产品和应用场景等评选类别，关注产业创新与落地成果。对企业的主要价值是展示机器人产品、品牌及商业化案例，并参与行业传播和产业交流；可结合所选类别的资格、材料和费用评估申报价值。'];
   a.sources=a.sources.map(([label,url])=>[label.replace('个人申报表','分类申报入口'),url]);
   a.selectionFacts=['品牌、产品与应用场景在同一奖项内选择对应类别，不重复拆成多个奖项。','费用与推荐材料按所选类别的官方规则执行。'];
  }else if(['tsinghuakc','tsinghuapresident'].includes(a.id))a.subject='团队／企业项目';
  else if(a.id==='inai')a.subject='企业／团队项目';
 }
 const ids=new Set(awards.map(a=>a.id));
 const allPhases=[...founder.phases,...(founder.femaleCalendar?.phases||[])];
 const phases=[...new Map(allPhases.filter(p=>ids.has(p.award)).map(p=>[p.id,structuredClone(p)])).values()];
 const categories=['机器人与科技项目奖','企业榜单','创新创业赛事','公司历史记录'];
 return {awards,phases,history:awards.filter(a=>a.history).map(a=>a.id),aliases:{},catalogueCategories:categories.map(name=>({name,short:name,count:awards.filter(a=>a.catalogueCategory===name).length})),scope:'零次方企业、品牌、产品、应用项目和创业赛事；保留当届团队资格与历史证据状态，不把创始人个人荣誉改为公司获奖。'};
}
