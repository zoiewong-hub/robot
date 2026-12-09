export const EXCLUDED_PROGRAMS=[{name:'吴文俊人工智能科学技术奖',pattern:/吴文俊/,reason:'官方明确不受理自荐，仅接受单位或专家提名。',source:'https://wwjkjj.caai.cn/index_detail.aspx?id=52'},
 {name:'用户排除的应用榜单和云服务伙伴奖',ids:['discovered-d55b8aea','discovered-69677b5','discovered-4d09896d'],pattern:/苹果.*年度\s*App|七麦数据.*AI产品榜单|亚马逊云科技.*技术合作伙伴奖/i,reason:'用户指定从公司日历移除。'},
 {name:'量子科技企业入选新闻',ids:['discovered-da3b1f07'],pattern:/量子科技企业.*入选.*潜在独角兽/,reason:'用户明确移除：量子科技企业获选报道与具身智能筛选范围关联不足，新闻标题也不是独立奖名。'},
 {name:'差旅与会议资助',ids:['women-mdpi-robotics','women-mdpi-jimaging','women-mdpi-designs','women-mdpi-electronics','women-acmw'],pattern:/Travel\s*Award|差旅奖|差旅资助|ACM[－-]?W.*(?:会议|奖学金|scholarship)/i,reason:'按用户要求，差旅奖与会议资助不纳入申报日历。'},
 {name:'校长杯、博士博士后创业赛及Cartier项目',ids:['tsinghuapresident','women-tsinghua-doctor','women-cartier'],pattern:/校长杯|清华.*博士.*博士后.*(?:创新|创业)|Cartier.*(?:Women|Initiative)|卡地亚.*(?:女性|创业)/i,reason:'用户明确移除的比赛与创业项目，不重新纳入三个日历。'}];
export function exclusionReason(a){return EXCLUDED_PROGRAMS.find(p=>p.ids?.includes(a.id)||p.pattern.test(a.name||''))?.reason||'明确不开放自主申报。';}
export function sourceMatchesAwardScope(a,text,title=''){
 if(a.programKey!=='wic-contribution')return true;
 const evidence=title+' '+text;
 // A parent award may have different recipients, dates and entry paths.
 if(/个人(?:方向|奖|获奖者)/.test(evidence))return false;
 return /企业方向|企业申报|申报企业/.test(evidence);
}
export function isExcludedAward(a){
 if(EXCLUDED_PROGRAMS.some(p=>p.ids?.includes(a.id)||p.pattern.test(a.name||'')))return true;
 if(a.selfApplication===true)return false;
 const rules=[a.eligibility,...(a.participation||[])].join(' ');
 return a.selfApplication===false||/不受理自荐|不接受自荐|不接受自主申报|仅限邀请/.test(rules);
}
export function filterApplicationCalendar(data){
 if(!data?.awards)return;
 const excluded=new Set(data.awards.filter(a=>isExcludedAward(a)&&(!a.history||EXCLUDED_PROGRAMS.some(p=>p.ids?.includes(a.id)||p.pattern.test(a.name||'')))).map(a=>a.id));
 const dated=new Set((data.phases||[]).filter(p=>p.start&&p.end||p.month).map(p=>p.award));
 data.awards=data.awards.filter(a=>!excluded.has(a.id)&&!(a.researchCandidate&&a.id.startsWith('discovered-')&&!dated.has(a.id)));const remaining=new Set(data.awards.map(a=>a.id));data.phases=(data.phases||[]).filter(p=>remaining.has(p.award));
 if(data.history)data.history=data.history.filter(h=>!excluded.has(typeof h==='string'?h:h.award||h.id));
 if(data.companyResearch){data.companyResearch.programs=data.companyResearch.programs.filter(a=>!isExcludedAward(a));const ids=new Set(data.awards.map(a=>a.id));data.companyResearch.phases=data.companyResearch.phases.filter(p=>ids.has(p.award));}
 if(data.catalogueCategories)for(const c of data.catalogueCategories)c.count=data.awards.filter(a=>a.catalogueCategory===c.name).length;
}
