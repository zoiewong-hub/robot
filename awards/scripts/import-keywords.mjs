import fs from 'node:fs/promises';
import {acceptRequest} from '../keyword-config.mjs';
import {acceptSourceRequest,SOURCE_TITLE} from '../research-config.mjs';
if(process.env.GITHUB_EVENT_NAME==='issues'){
 const event=JSON.parse(await fs.readFile(process.env.GITHUB_EVENT_PATH,'utf8'));
 const sources=event.issue?.title===SOURCE_TITLE,file=sources?'research-sources.json':'search-config.json';
 const current=JSON.parse(await fs.readFile(file,'utf8'));
 const config=(sources?acceptSourceRequest:acceptRequest)(event,process.env.GITHUB_REPOSITORY,current);
 await fs.writeFile(file,JSON.stringify(config,null,2)+'\n');
 console.log(JSON.stringify({saved:true,revision:config.revision,type:sources?'sources':'keywords',count:sources?config.sources.length:config.keywords.length}));
}
