import {publicURL} from './worker-source-utils.mjs';

export const EVENT_TYPES=['展会','大会论坛','学术会议','开发者活动','行业交流'];
export const EVENTS_REQUEST_TITLE='[展会查询] 保存并查询';
const textList=(value,max=60)=>{
 if(!Array.isArray(value)||value.length>max)throw Error('清单长度不正确');
 return [...new Set(value.map(item=>{if(typeof item!=='string'||!item.trim()||item.length>100||/[\u0000-\u001f<>]/.test(item))throw Error('清单内容不正确');return item.trim();}))];
};
const identifier=value=>typeof value==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9-]{0,90}$/.test(value);

export function normalizeEventConfig(input){
 const config=structuredClone(input);
 if(!Number.isSafeInteger(config.revision)||config.revision<1)throw Error('配置版本不正确');
 if(!Array.isArray(config.years)||!config.years.length||config.years.length>5||config.years.some(y=>!Number.isInteger(y)||y<2020||y>2100))throw Error('请选择2020—2100年的查询年份');
 config.years=[...new Set(config.years)];
 config.regions=textList(config.regions,2);if(!config.regions.length||config.regions.some(r=>!['国内','国际'].includes(r)))throw Error('地区不正确');
 config.allowedTypes=textList(config.allowedTypes,5);if(!config.allowedTypes.length||config.allowedTypes.some(t=>!EVENT_TYPES.includes(t)))throw Error('活动形式不正确');
 config.excludeTerms=textList(config.excludeTerms);
 if(!Array.isArray(config.topics)||config.topics.length>10||!config.topics.length)throw Error('查询方向不正确');
 const topicIds=new Set();
 config.topics=config.topics.map(topic=>{if(!identifier(topic.id)||topicIds.has(topic.id)||typeof topic.enabled!=='boolean')throw Error('方向编号重复或无效');topicIds.add(topic.id);return {id:topic.id,label:textList([topic.label])[0],enabled:topic.enabled,keywords:textList(topic.keywords,30)};});
 if(!config.topics.some(t=>t.enabled))throw Error('请至少启用一个方向');
 if(!Array.isArray(config.typeRules)||config.typeRules.length!==5)throw Error('活动形式规则不完整');
 const types=new Set();config.typeRules=config.typeRules.map(rule=>{if(!EVENT_TYPES.includes(rule.type)||types.has(rule.type))throw Error('活动形式规则重复');types.add(rule.type);return {type:rule.type,keywords:textList(rule.keywords,30)};});
 if(!Array.isArray(config.sources)||config.sources.length>90)throw Error('最多90个来源');
 const ids=new Set(),urls=new Set();config.sources=config.sources.map(source=>{
  const url=publicURL(source.url).href;
  if(!identifier(source.id)||ids.has(source.id)||urls.has(url)||typeof source.enabled!=='boolean')throw Error('来源编号或地址重复');
  ids.add(source.id);urls.add(url);
  if(source.region&&!['国内','国际'].includes(source.region))throw Error('来源地区不正确');
  return {id:source.id,name:textList([source.name])[0],url,enabled:source.enabled,region:source.region||'国内',query:source.query?textList([source.query])[0]:''};
 });
 if(!Array.isArray(config.overrides)||config.overrides.length>500)throw Error('条目修正数量不正确');
 const overridden=new Set();config.overrides=config.overrides.map(rule=>{
  if(!identifier(rule.id)||overridden.has(rule.id)||typeof rule.exclude!=='boolean'||!EVENT_TYPES.includes(rule.type))throw Error('条目修正规则不正确');overridden.add(rule.id);
  return {id:rule.id,type:rule.type,exclude:rule.exclude,topics:textList(rule.topics,10)};
 });
 return config;
}

export function eventForms(event,config){
 const override=config.overrides.find(rule=>rule.id===event.id);
 if(override)return [override.type];
 const curated=event.discovered?[]:event.forms||[event.type];
 const matched=config.typeRules.filter(rule=>rule.keywords.some(word=>event.name.toLowerCase().includes(word.toLowerCase()))).map(rule=>rule.type);
 const forms=[...new Set([...matched,...curated].filter(type=>EVENT_TYPES.includes(type)))];
 if(!forms.length)return ['大会论坛'];
 const primary=forms.includes('展会')?'展会':curated.find(type=>EVENT_TYPES.includes(type))||forms[0];
 return [primary,...forms.filter(type=>type!==primary)];
}

export function eventTopics(event,config){
 const override=config.overrides.find(rule=>rule.id===event.id);
 if(override?.topics.length)return override.topics;
 const text=[event.name,event.summary,event.organizer,...(event.programs||[])].join(' ').toLowerCase();
 return [...new Set([...(event.topics||[]),...config.topics.filter(topic=>topic.keywords.some(word=>text.includes(word.toLowerCase()))).map(topic=>topic.label)])];
}

export function applyEventPolicy(catalogue,config){
 const out=structuredClone(catalogue),allowedTopics=new Set(config.topics.filter(t=>t.enabled).map(t=>t.label));
 out.events=out.events.map(event=>{const forms=eventForms(event,config);return {...event,type:forms[0],forms,topics:eventTopics(event,config)};}).filter(event=>{
  const override=config.overrides.find(rule=>rule.id===event.id);
  const text=(event.name+' '+event.summary).toLowerCase();
  return !override?.exclude&&config.years.some(year=>event.start<=year+'-12-31'&&event.end>=year+'-01-01')&&config.regions.includes(event.region)&&event.forms.some(type=>config.allowedTypes.includes(type))&&event.topics.some(topic=>allowedTopics.has(topic))&&!config.excludeTerms.some(term=>text.includes(term.toLowerCase()));
 });
 for(const event of out.events)if(!out.events.some(parent=>parent.id===event.parent))delete event.parent;
 out.watchlist=(out.watchlist||[]).filter(event=>config.years.includes(event.year)&&config.regions.includes(event.region)&&eventTopics(event,config).some(topic=>allowedTopics.has(topic))&&!config.overrides.some(rule=>rule.id===event.id&&rule.exclude));
 out.configRevision=config.revision;
 out.coverage='按已保存的查询条件收录活动。日期已公布的列入日历，尚未公布或存在冲突的保留在待核实清单。';
 return out;
}

export function eventSearchQuery(source,year,config){
 const host=new URL(source.url).hostname.replace(/^www\./,'');
 const terms=config.topics.filter(topic=>topic.enabled).flatMap(topic=>topic.keywords).slice(0,60);
 return 'site:'+host+' '+year+' '+(source.query||'('+terms.join(' OR ')+')')+' (展会 OR 展览 OR 会议 OR 论坛 OR conference OR exhibition OR expo)';
}

export function eventConfigChanges(before,after){
 const patch={};for(const key of ['years','regions','topics','allowedTypes','excludeTerms','typeRules','overrides'])if(JSON.stringify(before[key])!==JSON.stringify(after[key]))patch[key]=after[key];
 return {patch,sourceUpserts:after.sources.filter(s=>JSON.stringify(s)!==JSON.stringify(before.sources.find(b=>b.id===s.id))),sourceRemoved:before.sources.filter(s=>!after.sources.some(a=>a.id===s.id)).map(s=>s.id)};
}

export function buildEventRequestURL(request){
 const encoded=btoa(Array.from(new TextEncoder().encode(JSON.stringify(request)),byte=>String.fromCharCode(byte)).join('')).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 const url=new URL('https://github.com/zoiewong-hub/robot/issues/new');url.searchParams.set('title',EVENTS_REQUEST_TITLE);url.searchParams.set('body','embodied-events:v1\n'+encoded);
 if(url.href.length>7500)throw Error('本次修改较多，请分批保存来源或规则');return url.href;
}

export function acceptEventRequest(event,repository,current){
 if(repository!=='zoiewong-hub/robot'||event.issue?.user?.login!=='zoiewong-hub'||event.issue?.title!==EVENTS_REQUEST_TITLE)throw Error('仅仓库所有者可保存展会配置');
 const encoded=String(event.issue.body||'').match(/^embodied-events:v1\s+([A-Za-z0-9_-]+)\s*$/)?.[1];if(!encoded||encoded.length>16000)throw Error('展会配置请求格式不正确');
 const request=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(encoded.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))));
 if(request.baseRevision!==current.revision)throw Error('配置已变化，请返回设置页刷新后重新保存');
 if(!/^[a-zA-Z0-9-]{8,80}$/.test(request.requestId)||!Array.isArray(request.sourceUpserts)||!Array.isArray(request.sourceRemoved))throw Error('请求内容不正确');
 const allowed=['years','regions','topics','allowedTypes','excludeTerms','typeRules','overrides'];
 if(!request.patch||Object.keys(request.patch).some(key=>!allowed.includes(key)))throw Error('配置字段不正确');
 const sources=new Map(current.sources.map(source=>[source.id,source]));for(const id of request.sourceRemoved)sources.delete(id);for(const source of request.sourceUpserts)sources.set(source.id,source);
 return normalizeEventConfig({...current,...request.patch,sources:[...sources.values()],revision:current.revision+1,updatedAt:new Date().toISOString(),lastRequestId:request.requestId,lastRequestUrl:event.issue.html_url});
}
