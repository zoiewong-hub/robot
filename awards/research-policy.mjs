export const EXCLUDED_PROGRAMS=[{name:'吴文俊人工智能科学技术奖',pattern:/吴文俊/,reason:'官方明确不受理自荐，仅接受单位或专家提名。',source:'https://wwjkjj.caai.cn/index_detail.aspx?id=52'}];
export function isExcludedAward(a){
 if(EXCLUDED_PROGRAMS.some(p=>p.pattern.test(a.name||'')))return true;
 if(a.selfApplication===true)return false;
 const rules=[a.eligibility,...(a.participation||[])].join(' ');
 return a.selfApplication===false||/不受理自荐|不接受自荐|不接受自主申报|仅限邀请/.test(rules);
}
export function filterApplicationCalendar(data){
 if(!data?.awards)return;
 const excluded=new Set(data.awards.filter(a=>!a.history&&isExcludedAward(a)).map(a=>a.id));
 data.awards=data.awards.filter(a=>!excluded.has(a.id));data.phases=data.phases.filter(p=>!excluded.has(p.award));
 if(data.companyResearch){data.companyResearch.programs=data.companyResearch.programs.filter(a=>!isExcludedAward(a));const ids=new Set(data.awards.map(a=>a.id));data.companyResearch.phases=data.companyResearch.phases.filter(p=>ids.has(p.award));}
 if(data.catalogueCategories)for(const c of data.catalogueCategories)c.count=data.awards.filter(a=>a.catalogueCategory===c.name).length;
}
