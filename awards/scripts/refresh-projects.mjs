import fs from 'node:fs/promises';
import path from 'node:path';
import {PROJECTS,projectId,projectSnapshot} from '../projects.mjs';
import {searchKeywords,applyRecordedDeadlines} from '../keyword-search.mjs';
import {searchSources} from '../research-search.mjs';
import {syncCompanyResearch} from '../company-sync.mjs';
import {fetchSource} from '../dist/server/index.js';
import {applyReviewedCatalogue} from '../reviewed-catalogue.mjs';
const master=JSON.parse(await fs.readFile('calendar-state.json','utf8'));
// The three independent projects may inspect the same public source in one run.
const sourceCache=new Map();
const target=process.env.AWARDS_PROJECT||null;if(target)projectId(target);
for(const id of Object.keys(PROJECTS).filter(x=>!target||x===target)){
 const dir=path.join('projects',id),state=JSON.parse(await fs.readFile(path.join(dir,'calendar-state.json'),'utf8'));
 if(state.project?.id!==id)throw Error('项目资料不一致');
 // Common researched rules may be shared; query settings, discoveries and overlays stay independent.
 if(id!=='company')state.data=projectSnapshot(master,id).data;
 applyReviewedCatalogue(state,{peerData:id==='founder'?master.data.femaleCalendar:master.data});
 applyRecordedDeadlines(state);
 const config=JSON.parse(await fs.readFile(path.join(dir,'search-config.json'),'utf8')),sources=JSON.parse(await fs.readFile(path.join(dir,'research-sources.json'),'utf8'));
 if(config.project!==id||sources.project!==id||config.keywords.some(k=>k.calendar!==id))throw Error('项目配置范围不一致');
 const keywords=await searchKeywords(state,config,{verify:fetchSource});
 const report=await searchSources(sources,{verify:fetchSource,cache:sourceCache});
 if(id==='company'){
  const engine={data:structuredClone(master.data),keywordCalendarUpdates:state.keywordCalendarUpdates||[]};
  engine.data.companyCalendar=structuredClone(state.data);engine.data.companyResearch=structuredClone(state.data.companyResearch||{programs:[],phases:[],evidence:[]});
  await syncCompanyResearch(engine,report,{verify:fetchSource,keywordReport:keywords});
  state.data=engine.data.companyCalendar;state.data.companyResearch=engine.data.companyResearch;applyRecordedDeadlines(state);
 }
 applyReviewedCatalogue(state,{peerData:id==='founder'?master.data.femaleCalendar:master.data});
 state.revision++;state.updatedAt=new Date().toISOString();state.sourceCheckedAt=report.completedAt;state.settings.scheduleEnabled=true;
 for(const [file,data]of [['calendar-state.json',state],['keyword-results.json',keywords],['research-results.json',report]])await fs.writeFile(path.join(dir,file),JSON.stringify(data,null,2)+'\n');
 console.log(JSON.stringify({project:id,records:state.data.awards.length,keywords:keywords.keywords.length,sources:report.sources.length}));
}
