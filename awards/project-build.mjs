import fs from 'node:fs/promises';
import path from 'node:path';
import {applyReviewedCatalogue} from './reviewed-catalogue.mjs';
import {importPeerDirectory} from './peer-directory.mjs';
import {importMediaDirectory} from './media-directory.mjs';
import {normalizeSources} from './research-config.mjs';
import {PROJECTS,projectSnapshot,initialProjectKeywords,renderProjectHTML} from './projects.mjs';
export async function readJSON(file,fallback){try{return JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;return fallback;}}
async function createJSON(file,value){try{await fs.writeFile(file,JSON.stringify(value,null,2)+'\n',{flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;}}
function importShenzhenRoboticsAssociation(config){
 const catalogue='shenzhen-robotics-association-2026-12-09',imported=config.importedCatalogues||[];
 if(imported.includes(catalogue))return config;
 const sources=normalizeSources(config.sources);
 const present=sources.some(s=>s.kind==='other'&&(s.name==='深圳市机器人协会'||new URL(s.url).hostname.replace(/^www\./,'')==='szrobotics.cn'));
 if(!present){
  const id=sources.some(s=>s.id==='shenzhen-robotics-association')?'szrobotics-cn':'shenzhen-robotics-association';
  sources.push({id,kind:'other',category:'association',name:'深圳市机器人协会',url:'https://www.szrobotics.cn/nr.jsp?_jcp=4_13',query:'深圳机器人年度评选',enabled:true});
 }
 return {...config,sources:normalizeSources(sources),revision:config.revision+1,updatedAt:new Date().toISOString(),importedCatalogues:[...imported,catalogue]};
}
export async function buildProjects(master){
 const initial=process.env.AWARDS_INITIAL_STATE?await readJSON(process.env.AWARDS_INITIAL_STATE,master):master;
 const keywords=await readJSON('search-config.json',{revision:1,keywords:[]}),sources=await readJSON('research-sources.json',{sources:[]});
 const fragment=await fs.readFile('calendar.html','utf8'),shell=await fs.readFile('shell.html','utf8');
 const assets=['keywords.html','keywords.css','keywords.mjs','keyword-config.mjs','calendar-refresh.mjs','research.css','research.mjs','research-config.mjs','worker-source-utils.mjs'];
 const result=[];
 for(const [id,p]of Object.entries(PROJECTS)){
  const dir=path.join('projects',id),out=path.join('public','projects',id);await fs.mkdir(dir,{recursive:true});await fs.mkdir(out,{recursive:true});
  await createJSON(path.join(dir,'calendar-state.json'),projectSnapshot(initial,id));
  const state=await readJSON(path.join(dir,'calendar-state.json'));if(state.project?.id!==id)throw Error('项目资料不匹配：'+id);
  const previous=JSON.stringify(state);applyReviewedCatalogue(state,{peerData:id==='founder'?master.data.femaleCalendar:master.data});
  if(JSON.stringify(state)!==previous){state.revision++;state.updatedAt=new Date().toISOString();await fs.writeFile(path.join(dir,'calendar-state.json'),JSON.stringify(state,null,2)+'\n');}
  await createJSON(path.join(dir,'search-config.json'),initialProjectKeywords(keywords,id,state.data));
  await createJSON(path.join(dir,'research-sources.json'),{schemaVersion:1,project:id,revision:1,updatedAt:new Date().toISOString(),lastRequestId:null,sources:structuredClone(sources.sources)});
  const sourceFile=path.join(dir,'research-sources.json'),oldSources=await readJSON(sourceFile),importedSources=importShenzhenRoboticsAssociation(importMediaDirectory(importPeerDirectory(oldSources)));
  if(importedSources!==oldSources)await fs.writeFile(sourceFile,JSON.stringify(importedSources,null,2)+'\n');
  await createJSON(path.join(dir,'keyword-results.json'),{configRevision:0,completedAt:null,keywords:[],calendarUpdates:[]});
  await createJSON(path.join(dir,'research-results.json'),{configRevision:0,completedAt:null,sources:[]});
  await fs.writeFile(path.join(out,'index.html'),renderProjectHTML(fragment,shell,state));
  for(const file of assets){let text=await fs.readFile(file,'utf8');if(file==='keywords.html')text=text.replace('</head>','<meta name="award-project" content="'+id+'"></head>').replace('<title>查询设置 · 奖项日历</title>','<title>查询设置 · '+p.title+'</title>').replace('纳入三套日历','更新本项目日历').replace('从媒体、同行与专业渠道发现奖项，再按个人、企业及产品等子项归入日历。','本项目：'+p.title+'。来源与关键词独立保存，不影响其他项目。');await fs.writeFile(path.join(out,file),text);}
  for(const file of ['calendar-state.json','search-config.json','research-sources.json','keyword-results.json','research-results.json'])await fs.copyFile(path.join(dir,file),path.join(out,file));
  result.push({id,slug:p.slug,records:state.data.awards.length});
 }
 return result;
}
export async function copyProjectsToRepository(root){for(const [id,p]of Object.entries(PROJECTS)){const dest=path.resolve(root,p.slug);if(path.dirname(dest)!==path.resolve(root))throw Error('项目导出路径不正确');await fs.cp(path.join('public','projects',id),dest,{recursive:true,force:true});}}
