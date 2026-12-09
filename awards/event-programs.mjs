import programs from './event-programs.json' with {type:'json'};
export {programs as eventPrograms};
export function applyEventPrograms(data,scope){
 if(!data?.awards)return;
 data.phases||=[];
 for(const p of programs.filter(p=>p.calendars.includes(scope))){
  const matches=data.awards.filter(a=>a.programKey===p.programKey||a.id===p.id||a.name.replace(/（.*?）/g,'')===p.name.replace(/（.*?）/g,''));
  const id=matches[0]?.id||p.id,previous=matches[0],sources=[...new Map([...p.sources,...(previous?.sources||[]).filter(([,u])=>!u.includes('news.google.com'))].map(s=>[s[1],s])).values()];
  const {calendars,phases,...record}=structuredClone(p);
  const a={...previous,...record,id,sources,history:false,researchCandidate:false,selfApplication:true,noticeTracking:true,evidenceDate:'2026-12-09',planMonths:[]};
  data.awards=data.awards.filter(x=>!matches.slice(1).includes(x));if(previous)Object.assign(previous,a);else data.awards.push(a);
  for(const duplicate of matches.slice(1)){(data.aliases||={})[duplicate.id]=id;for(const phase of data.phases)if(phase.award===duplicate.id)phase.award=id;}
  for(const phase of phases){
   if(!data.phases.some(x=>x.award===id&&x.stage===phase.stage&&x.start===phase.start&&x.end===phase.end))data.phases.push({...phase,id:'event-'+id+'-'+phase.stage+'-'+phase.start,award:id});
  }
  if(data.catalogueCategories&&!data.catalogueCategories.some(c=>c.name===a.catalogueCategory))data.catalogueCategories.push({name:a.catalogueCategory,short:a.catalogueCategory,count:0});
 }
}
