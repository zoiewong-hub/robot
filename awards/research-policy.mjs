export const EXCLUDED_PROGRAMS=[{name:'吴文俊人工智能科学技术奖',pattern:/吴文俊/,reason:'官方明确不受理自荐，仅接受单位或专家提名。',source:'https://wwjkjj.caai.cn/index_detail.aspx?id=52'},
 {name:'差旅与会议资助',ids:['women-mdpi-robotics','women-mdpi-jimaging','women-mdpi-designs','women-mdpi-electronics','women-acmw'],pattern:/Travel\s*Award|差旅奖|差旅资助|ACM[－-]?W.*(?:会议|奖学金|scholarship)/i,reason:'按用户要求，差旅奖与会议资助不纳入申报日历。'},
 {name:'校长杯、博士博士后创业赛及Cartier项目',ids:['tsinghuapresident','women-tsinghua-doctor','women-cartier'],pattern:/校长杯|清华.*博士.*博士后.*(?:创新|创业)|Cartier.*(?:Women|Initiative)|卡地亚.*(?:女性|创业)/i,reason:'用户明确移除的比赛与创业项目，不重新纳入三个日历。'}];
export function exclusionReason(a){return EXCLUDED_PROGRAMS.find(p=>p.ids?.includes(a.id)||p.pattern.test(a.name||''))?.reason||'明确不开放自主申报。';}
export function isExcludedAward(a){
 if(EXCLUDED_PROGRAMS.some(p=>p.ids?.includes(a.id)||p.pattern.test(a.name||'')))return true;
 if(a.selfApplication===true)return false;
 const rules=[a.eligibility,...(a.participation||[])].join(' ');
 return a.selfApplication===false||/不受理自荐|不接受自荐|不接受自主申报|仅限邀请/.test(rules);
}
export function filterApplicationCalendar(data){
 if(!data?.awards)return;
 const excluded=new Set(data.awards.filter(a=>isExcludedAward(a)&&(!a.history||EXCLUDED_PROGRAMS.some(p=>p.ids?.includes(a.id)||p.pattern.test(a.name||'')))).map(a=>a.id));
 data.awards=data.awards.filter(a=>!excluded.has(a.id));const remaining=new Set(data.awards.map(a=>a.id));data.phases=(data.phases||[]).filter(p=>remaining.has(p.award));
 if(data.history)data.history=data.history.filter(h=>!excluded.has(typeof h==='string'?h:h.award||h.id));
 if(data.companyResearch){data.companyResearch.programs=data.companyResearch.programs.filter(a=>!isExcludedAward(a));const ids=new Set(data.awards.map(a=>a.id));data.companyResearch.phases=data.companyResearch.phases.filter(p=>ids.has(p.award));}
 if(data.catalogueCategories)for(const c of data.catalogueCategories)c.count=data.awards.filter(a=>a.catalogueCategory===c.name).length;
}
