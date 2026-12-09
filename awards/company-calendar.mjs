import {companyPrograms,companyProgramRecord,validCompanyResearchName} from './company-programs.mjs';
import {applyReviewedCatalogue} from './reviewed-catalogue.mjs';
// Shared program records plus persistent discoveries, independent of personal-award eligibility.
export function createCompanyCalendar(founder){
 const candidates=['capek','gbai','inai','tsinghuakc','tsinghuapresident'];
 const historical=['pastgei','pastbda','pasttop50','pasttop100','pastcup'];
 const selected=new Set([...candidates,...historical]);
 const priorCompany=founder.companyCalendar;
 const base=new Map([...founder.awards.filter(a=>selected.has(a.id)),...(priorCompany?.awards||[])].filter(a=>selected.has(a.id)).map(a=>[a.id,a]));
 const awards=[...base.values()].map(a=>structuredClone(a));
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
   a.fee='企业、产品、品牌及应用类别的完整收费未在已读取规则中核实；请按所选类别向组委会索取报价，不套用个人奖价格。';
  }else if(['tsinghuakc','tsinghuapresident'].includes(a.id))a.subject='团队／企业项目';
  else if(a.id==='inai')a.subject='企业／团队项目';
 }
 const merged=new Map(awards.map(a=>[a.id,a]));
 const programPhases=[];
 for(const p of companyPrograms){const a=companyProgramRecord(p);programPhases.push(...a.phases);delete a.phases;merged.set(a.id,a);}
 for(const entry of founder.companyResearch?.programs||[]){if(validCompanyResearchName(entry.name)&&!merged.has(entry.id))merged.set(entry.id,structuredClone(entry));}
 for(const a of founder.companyCalendar?.awards||[]){if((a.researchCandidate||a.programKey?.startsWith('wic-'))&&validCompanyResearchName(a.name)&&!merged.has(a.id))merged.set(a.id,structuredClone(a));}
 for(const [current,prior] of [['venture50','pastventure'],['forbesintelligent','pastfamily']]){const history=founder.awards.find(a=>a.id===prior),record=merged.get(current),old=priorCompany?.awards.find(a=>a.id===current);if(history&&record){record.selectionFacts.push('已有历史荣誉：'+history.name);record.sources=[...new Map([...record.sources,...history.sources].map(s=>[s[1],s])).values()];}else if(old&&record){record.selectionFacts=[...new Set([...record.selectionFacts,...(old.selectionFacts||[]).filter(s=>s.startsWith('已有历史荣誉：'))])];record.sources=[...new Map([...record.sources,...old.sources].map(s=>[s[1],s])).values()];}}
 const finalAwards=[...merged.values()];
 for(const a of finalAwards)if(!a.subcategories?.length)a.subcategories=[a.name];
 const ids=new Set(finalAwards.map(a=>a.id));
 const allPhases=[...(priorCompany?.phases||[]),...founder.phases,...(founder.femaleCalendar?.phases||[])];
 const managedIds=new Set(companyPrograms.map(p=>p.id));
 const phases=[...new Map([...allPhases.filter(p=>ids.has(p.award)&&!managedIds.has(p.award)),...programPhases,...(founder.companyResearch?.phases||[])].map(p=>[p.id,structuredClone(p)])).values()];
 for(const evidence of founder.companyResearch?.evidence||[]){const a=merged.get(evidence.award);if(a&&!a.sources.some(s=>s[1]===evidence.url))a.sources.push(['检索资料（'+evidence.publisher+'）',evidence.url]);}
 const categories=['机器人与科技项目奖','企业榜单','国际与设计产品奖','创新创业赛事','企业评选资料线索','公司历史记录'];
 const calendar={awards:finalAwards,phases,history:finalAwards.filter(a=>a.history).map(a=>a.id),aliases:structuredClone(priorCompany?.aliases||{}),catalogueCategories:categories.map(name=>({name,short:name,count:finalAwards.filter(a=>a.catalogueCategory===name).length})),scope:'零次方企业、品牌、产品、技术及应用场景奖项；同一评选按子项合并展示，查询发现的企业评选自动入表，历史日期仅作参考。'};
 applyReviewedCatalogue({project:{id:'company'},data:calendar});return calendar;
}
