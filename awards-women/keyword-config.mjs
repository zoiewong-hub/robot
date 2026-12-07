export const REPOSITORY='zoiewong-hub/robot';
export const ACTIVE_PROJECT=globalThis.document?.querySelector('meta[name="award-project"]')?.content||null;
export function checkedProject(v){if(v===undefined||v===null)return null;if(!['founder','women','company'].includes(v))throw Error('项目编号不正确');return v;}
export const REQUEST_TITLE='[奖项关键词] 保存并查询';
export function normalizeKeywords(value){
 if(!Array.isArray(value)||value.length>20)throw new Error('最多保存20个关键词');
 const ids=new Set(),queries=new Set();
 return value.map(k=>{if(!k||typeof k!=='object'||Array.isArray(k))throw new Error('关键词格式不正确');const id=String(k.id||''),query=String(k.query||'').trim(),calendar=k.calendar||'founder',award=String(k.award||'');
  if(!/^[a-z][a-z0-9-]{1,60}$/.test(id)||ids.has(id))throw new Error('关键词编号不正确或重复');ids.add(id);
  if(!query||query.length>80||/[\u0000-\u001f<>]/.test(query))throw new Error('关键词须为1—80字，不能包含换行或标签');
  if(!['founder','women','company','both'].includes(calendar))throw new Error('日历分类不正确');
  if(award&&!/^[a-z][a-z0-9-]{1,60}$/.test(award))throw new Error('关联奖项编号不正确');
  if(award&&calendar==='both')throw new Error('关联具体奖项时请选择单个日历');
  if(k.enabled!==undefined&&typeof k.enabled!=='boolean')throw new Error('启用状态不正确');
  const key=calendar+'|'+query.toLowerCase();if(queries.has(key))throw new Error('同一日历中已有相同关键词');queries.add(key);
  return {id,query,calendar,award,enabled:k.enabled!==false};
 });
}
function normalizeRequest(value){if(!value||!Number.isSafeInteger(value.baseRevision)||value.baseRevision<1)throw new Error('配置版本不正确');if(!/^[a-zA-Z0-9-]{8,80}$/.test(value.requestId||''))throw new Error('请求编号不正确');const project=checkedProject(value.project);return {baseRevision:value.baseRevision,requestId:value.requestId,keywords:normalizeKeywords(value.keywords),...(project?{project}:{})};}
export function encodeRequest(value){const bytes=new TextEncoder().encode(JSON.stringify(normalizeRequest(value)));let binary='';for(const b of bytes)binary+=String.fromCharCode(b);return btoa(binary).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');}
export function decodeRequest(encoded){if(typeof encoded!=='string'||encoded.length>12000||!/^[A-Za-z0-9_-]+$/.test(encoded))throw new Error('配置请求过长或格式不正确');const binary=atob(encoded.replaceAll('-','+').replaceAll('_','/'));const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));return normalizeRequest(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));}
export function buildIssueUrl(request){const url=new URL('https://github.com/'+REPOSITORY+'/issues/new');url.searchParams.set('title',REQUEST_TITLE);url.searchParams.set('body','awards-keywords:v1\n'+encodeRequest({...request,...(ACTIVE_PROJECT?{project:ACTIVE_PROJECT}:{})}));if(url.href.length>7500)throw new Error('配置较长，请缩短关键词后保存');return url.href;}
export function acceptRequest(event,repository,current){const issue=event?.issue;if(repository!==REPOSITORY||issue?.user?.login!==repository.split('/')[0])throw new Error('仅仓库所有者可以保存关键词');if(issue.title!==REQUEST_TITLE)throw new Error('不是关键词保存请求');const match=String(issue.body||'').match(/^awards-keywords:v1\s+([A-Za-z0-9_-]+)\s*$/);if(!match)throw new Error('关键词请求格式不正确');const value=decodeRequest(match[1]);if((value.project||null)!==(current.project||null)||value.project&&value.keywords.some(k=>k.calendar!==value.project))throw Error('项目范围不一致');if(value.baseRevision!==current.revision)throw new Error('配置版本已变化，请回到关键词页面刷新后重新保存');return {schemaVersion:1,revision:current.revision+1,updatedAt:new Date().toISOString(),lastRequestId:value.requestId,lastRequestUrl:issue.html_url,keywords:value.keywords,...(value.project?{project:value.project}:{})};}
