import fs from 'node:fs/promises';
import {acceptRequest} from '../keyword-config.mjs';
if(process.env.GITHUB_EVENT_NAME==='issues'){
 const event=JSON.parse(await fs.readFile(process.env.GITHUB_EVENT_PATH,'utf8'));
 const current=JSON.parse(await fs.readFile('search-config.json','utf8'));
 const config=acceptRequest(event,process.env.GITHUB_REPOSITORY,current);
 await fs.writeFile('search-config.json',JSON.stringify(config,null,2)+'\n');
 console.log(JSON.stringify({saved:true,revision:config.revision,keywords:config.keywords.length}));
}
