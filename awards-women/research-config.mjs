import {REPOSITORY,ACTIVE_PROJECT,checkedProject} from './keyword-config.mjs';
import {publicURL} from './worker-source-utils.mjs';
export const SOURCE_TITLE='[奖项来源] 保存并查询';
export const SOURCE_KINDS={media:'媒体查奖',peer:'同行反查',other:'补充渠道'};
export const SOURCE_CATEGORIES={media:{ai:'AI科技与具身智能',startup:'投融资',business:'综合商业媒体',portal:'综合门户科技频道'},peer:{robot:'机器人企业',model:'模型与数据企业'},other:{association:'学会／行业协会',government:'政府与群团',university:'高校与校友',scenario:'应用行业与展会',international:'国际奖项组织'}};
const validId=id=>typeof id==='string'&&/^[a-z][a-z0-9-]{1,60}$/.test(id);
export function normalizeSources(value){
 if(!Array.isArray(value)||value.length>90)throw Error('最多维护90个研究来源');
 const ids=new Set(),seen=new Set();
 return value.map(s=>{
  if(!s||typeof s!=='object'||Array.isArray(s)||!validId(s.id)||ids.has(s.id))throw Error('来源编号不正确或重复');ids.add(s.id);
  if(!Object.hasOwn(SOURCE_CATEGORIES,s.kind)||!Object.hasOwn(SOURCE_CATEGORIES[s.kind],s.category))throw Error('来源类别不正确');
  const name=String(s.name||'').trim(),query=String(s.query||'').trim();
  if(!name||name.length>40||/[\u0000-\u001f<>]/.test(name)||query.length>80||/[\u0000-\u001f<>]/.test(query))throw Error('名称须1—40字，补充关键词不超过80字，不能包含换行或标签');
  if(typeof s.url!=='string'||s.url.length>240)throw Error('来源网址过长或格式不正确');
  const url=publicURL(s.url).href;
  if(s.byName!==undefined&&(s.byName!==true||s.kind!=='media'))throw Error('按媒体名称检索仅适用于媒体来源');
  const key=s.kind+'|'+url+(s.byName?'|'+name:'');if(seen.has(key))throw Error('来源网址重复，请编辑同一渠道内的原记录');seen.add(key);
  if(s.enabled!==undefined&&typeof s.enabled!=='boolean')throw Error('启用状态不正确');
  return {id:s.id,kind:s.kind,category:s.category,name,url,query,enabled:s.enabled!==false,...(s.byName?{byName:true}:{})};
 });
}
function requestValue(v){
 if(!v||!Number.isSafeInteger(v.baseRevision)||v.baseRevision<1)throw Error('配置版本不正确');
 if(!/^[a-zA-Z0-9-]{8,80}$/.test(v.requestId||''))throw Error('请求编号不正确');
 if(!Array.isArray(v.removed)||v.removed.length>60||!v.removed.every(validId)||new Set(v.removed).size!==v.removed.length)throw Error('删除来源编号不正确');
 const upserts=normalizeSources(v.upserts);if(upserts.some(s=>v.removed.includes(s.id)))throw Error('不能同时修改和删除同一来源');
 const project=checkedProject(v.project);return {baseRevision:v.baseRevision,requestId:v.requestId,upserts,removed:v.removed,...(project?{project}:{})};
}
export function sourceChanges(before,after){const previous=new Map(normalizeSources(before).map(s=>[s.id,s])),next=normalizeSources(after);return {upserts:next.filter(s=>JSON.stringify(s)!==JSON.stringify(previous.get(s.id))),removed:[...previous.keys()].filter(id=>!next.some(s=>s.id===id))};}
export function encodeSourceRequest(v){const bytes=new TextEncoder().encode(JSON.stringify(requestValue(v)));return btoa(Array.from(bytes,b=>String.fromCharCode(b)).join('')).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');}
export function decodeSourceRequest(v){if(typeof v!=='string'||v.length>12000||!/^[A-Za-z0-9_-]+$/.test(v))throw Error('来源请求过长或格式不正确');return requestValue(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(v.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0)))));}
export function buildSourceIssueUrl(request){const u=new URL('https://github.com/'+REPOSITORY+'/issues/new');u.searchParams.set('title',SOURCE_TITLE);u.searchParams.set('body','awards-sources:v1\n'+encodeSourceRequest({...request,...(ACTIVE_PROJECT?{project:ACTIVE_PROJECT}:{})}));if(u.href.length>7500)throw Error('本次改动较多，请分批保存来源');return u.href;}
export function acceptSourceRequest(event,repository,current){
 const issue=event?.issue;if(repository!==REPOSITORY||issue?.user?.login!==REPOSITORY.split('/')[0])throw Error('仅仓库所有者可以保存研究来源');
 if(issue.title!==SOURCE_TITLE)throw Error('不是研究来源保存请求');
 const m=String(issue.body||'').match(/^awards-sources:v1\s+([A-Za-z0-9_-]+)\s*$/);if(!m)throw Error('来源请求格式不正确');const v=decodeSourceRequest(m[1]);if((v.project||null)!==(current.project||null))throw Error('项目范围不一致');
 if(v.baseRevision!==current.revision)throw Error('配置版本已变化，请保留草稿并重新读取云端配置后保存');
 const map=new Map(normalizeSources(current.sources).map(s=>[s.id,s]));for(const id of v.removed)map.delete(id);for(const s of v.upserts)map.set(s.id,s);
 return {...current,schemaVersion:1,revision:current.revision+1,updatedAt:new Date().toISOString(),lastRequestId:v.requestId,lastRequestUrl:issue.html_url,sources:normalizeSources([...map.values()]),...(v.project?{project:v.project}:{})};
}
