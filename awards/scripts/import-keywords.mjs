import {EVENTS_REQUEST_TITLE,acceptEventRequest} from '../events-policy.mjs';
import fs from 'node:fs/promises';
import {acceptRequest,decodeRequest} from '../keyword-config.mjs';
import {acceptSourceRequest,SOURCE_TITLE,decodeSourceRequest} from '../research-config.mjs';
import {projectId} from '../projects.mjs';
if(process.env.GITHUB_EVENT_NAME==='issues'){
 const event=JSON.parse(await fs.readFile(process.env.GITHUB_EVENT_PATH,'utf8'));
 if(event.issue?.title===EVENTS_REQUEST_TITLE){
  const file='events-config.json',current=JSON.parse(await fs.readFile(file,'utf8'));
  const config=acceptEventRequest(event,process.env.GITHUB_REPOSITORY,current);
  await fs.writeFile(file,JSON.stringify(config,null,2)+'\n');
  if(process.env.GITHUB_OUTPUT)await fs.appendFile(process.env.GITHUB_OUTPUT,'project=events\n');
  console.log(JSON.stringify({saved:true,project:'events',revision:config.revision}));
 }else{
 const sources=event.issue?.title===SOURCE_TITLE,body=String(event.issue?.body||''),encoded=body.trim().split(/\s+/)[1];
 const request=(sources?decodeSourceRequest:decodeRequest)(encoded),project=request.project||null;
 if(project)projectId(project);
 const file=(project?'projects/'+project+'/':'')+(sources?'research-sources.json':'search-config.json');
 const current=JSON.parse(await fs.readFile(file,'utf8'));
 const config=(sources?acceptSourceRequest:acceptRequest)(event,process.env.GITHUB_REPOSITORY,current);
 await fs.writeFile(file,JSON.stringify(config,null,2)+'\n');
 if(process.env.GITHUB_OUTPUT)await fs.appendFile(process.env.GITHUB_OUTPUT,'project='+(project||'')+'\n');
 console.log(JSON.stringify({saved:true,revision:config.revision,type:sources?'sources':'keywords',count:sources?config.sources.length:config.keywords.length}));
 }
}
