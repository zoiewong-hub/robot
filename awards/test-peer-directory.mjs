import assert from 'node:assert/strict';
import {peerDirectory,importPeerDirectory} from './peer-directory.mjs';
import {acceptSourceRequest,encodeSourceRequest,SOURCE_TITLE} from './research-config.mjs';
assert.equal(peerDirectory.length,33);
assert.equal(new Set(peerDirectory.map(e=>new URL(e.url).hostname.replace(/^www\./,''))).size,33);
for(const e of peerDirectory){assert(e.evidenceUrl.startsWith('https://'));assert(['robot','model'].includes(e.category));assert(e.query.length<=80);}
const cfg={project:'company',revision:9,lastRequestId:'keep-user-request',sources:[{id:'user-agibot',kind:'peer',category:'robot',name:'智元',url:'https://www.agibot.com/',query:'用户定制词',enabled:false},{id:'user-source',kind:'other',category:'government',name:'保留其他来源',url:'https://www.gov.cn/',query:'',enabled:true}]};
const before=JSON.stringify(cfg),once=importPeerDirectory(cfg,{now:new Date('2026-12-09T00:00:00Z')});
assert.equal(JSON.stringify(cfg),before,'Do not mutate caller state');assert.equal(once.project,'company');assert.equal(once.lastRequestId,cfg.lastRequestId);assert.equal(once.revision,10);
assert.equal(once.sources.filter(s=>s.name==='智元'||s.name==='智元机器人').length,1,'Same company domains do not duplicate');assert.equal(once.sources.find(s=>s.id==='user-agibot').enabled,false);assert.equal(once.sources.find(s=>s.id==='user-agibot').query,'用户定制词');
assert.equal(once.sources.filter(s=>s.kind==='peer').length,33);
const userDeleted={...once,sources:once.sources.filter(s=>s.name!=='PNDbotics')};assert(!importPeerDirectory(userDeleted).sources.some(s=>s.name==='PNDbotics'),'A later user deletion must not be resurrected');
assert.deepEqual(importPeerDirectory(once),once,'Import happens once, scheduled builds preserve later edits');
const request={baseRevision:once.revision,requestId:'peer-edit-20261209',project:'company',upserts:[],removed:[once.sources.find(s=>s.name==='PNDbotics').id]};
const edited=acceptSourceRequest({issue:{title:SOURCE_TITLE,user:{login:'zoiewong-hub'},body:'awards-sources:v1\n'+encodeSourceRequest(request)}},'zoiewong-hub/robot',once);
assert(!importPeerDirectory(edited).sources.some(s=>s.name==='PNDbotics'),'Import marker survives saving user changes');
console.log(JSON.stringify({companies:33,verifiedDomains:true,existingSettingsPreserved:true,companyAliasesDeduplicated:true,oneTimeImport:true,noResurrection:true}));
