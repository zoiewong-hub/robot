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
 config.datePolicy={includePastDates:config.datePolicy?.includePastDates??true,includeSecondary:config.datePolicy?.includeSecondary??true};
 if(Object.values(config.datePolicy).some(value=>typeof value!=='boolean'))throw Error('日期参考规则不正确');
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
  const kind=source.kind||'official';if(!['official','secondary'].includes(kind))throw Error('来源类型不正确');
  return {id:source.id,name:textList([source.name])[0],url,enabled:source.enabled,kind,region:source.region||'国内',query:source.query?textList([source.query])[0]:''};
 });
 if(!Array.isArray(config.overrides)||config.overrides.length>500)throw Error('条目修正数量不正确');
 const overridden=new Set();config.overrides=config.overrides.map(rule=>{
  if(!identifier(rule.id)||overridden.has(rule.id)||typeof rule.exclude!=='boolean'||!EVENT_TYPES.includes(rule.type))throw Error('条目修正规则不正确');overridden.add(rule.id);
  const topics=textList(rule.topics,1);
  if(topics.some(label=>!config.topics.some(topic=>topic.label===label)))throw Error('请选择一个有效的主要方向');
  return {id:rule.id,type:rule.type,exclude:rule.exclude,topics};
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

export function isGenericLogisticsEvent(event){
 const name=String(event.name||'').normalize('NFKC');
 const robotics=/机器人|具身智能|robot(?:ics|s)?|humanoid/i.test(name);
 if(event.parent&&robotics)return false;
 if(/LogiMAT|ProMat|CeMAT|\bCILF\b|物博会/i.test(name))return true;
 return /物流|仓储|供应链|物料搬运|运输系统|intralogistics|logistics|warehous|supply\s+chain|material\s+handling/i.test(name)&&/展|博览|exhibition|expo|trade\s+fair|show/i.test(name)&&!robotics;
}

export function eventTopics(event,config){
 if(isGenericLogisticsEvent(event))return [];
 const merged=config.topics.some(topic=>topic.label==='具身智能与机器人');
 const labels=values=>[...new Set(values.map(label=>merged&&['具身智能','机器人与自动化','综合科技'].includes(label)?'具身智能与机器人':label))];
 const override=config.overrides.find(rule=>rule.id===event.id);
 if(override?.topics.length)return labels(override.topics).slice(0,1);
 const direction=id=>config.topics.find(topic=>topic.id===id)?.label;
 const one=id=>direction(id)?[direction(id)]:[];
 const name=event.name||'';
 const curated=event.discovered?[]:labels(event.topics||[]).filter(label=>config.topics.some(topic=>topic.label===label));
 const broad=(/文化产业博览|高新技术成果交易|国际进口博览|国际消费品博览|国际服务贸易交易|国际投资贸易洽谈|世界制造业大会|科技创新成果转化交易|消费电子展|家电及消费电子|\bCES\b|\bAWE\b|\bLEAP\b|HANNOVER MESSE|世界人工智能大会/i.test(event.name)&&(event.type==='展会'||event.forms?.includes('展会')))||(/进博会|高交会|文博会|消博会|服贸会|投洽会|科交会/.test(event.name)&&!/分论坛|专题|专场/.test(event.name));
 if(merged&&broad&&config.topics.some(topic=>topic.label==='综合性展会'))return ['综合性展会'];
 // Classify the event's main purpose, not every application mentioned in its description.
 if(direction('education')&&(/科研|教育|教学|实验室|科学仪器|分析生化|\bSLAS\d*\b|\bBett\b|\bCISILE\b|\banalytica\b/i.test(name)||(event.type==='学术会议'&&(curated.includes(direction('robotics'))||/机器人|robot|humanoid|CoRL/i.test(name)))))return one('education');
 if(direction('retail')&&(/零售|售货|便利服务|EuroCIS|CHINASHOP|\bISRE\b|\bNAMA\b/i.test(name)))return one('retail');
 if(curated.length)return curated.slice(0,1);
 const matched=config.topics.filter(topic=>topic.keywords.some(word=>name.toLowerCase().includes(word.toLowerCase())));
 const primary=['general','education','retail','robotics','embodied'].map(id=>matched.find(topic=>topic.id===id)).find(Boolean)||matched[0];
 return primary?[primary.label]:[];
}

export function eventSeriesKey(name){return String(name).normalize('NFKC').toLowerCase().replace(/\([^)]*(?:待|上届|参考|最近可核)[^)]*\)/g,'').replace(/20\d{2}|第[一二三四五六七八九十百\d]+届|[\s\p{P}]/gu,'');}

function referenceDay(date,targetYear){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)return null;
 const month=Number(date.slice(5,7)),day=Math.min(Number(date.slice(8)),new Date(Date.UTC(targetYear,month,0)).getUTCDate());
 return targetYear+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0');
}

function pendingCalendarEvents(catalogue,config){
 const policy=config.datePolicy||{includePastDates:true,includeSecondary:true},events=[];
 for(const item of catalogue.watchlist||[]){
  const id=item.id.replace(/-watch$/,''),year=item.year;
  if((catalogue.events||[]).some(e=>e.id===id||(e.start?.startsWith(String(year))&&eventSeriesKey(e.name)===eventSeriesKey(item.name))))continue;
  const pending=item.tentativeDates,previous=item.previousEdition||item.lastEdition;
  let dates,status,notice,sources=item.sources;
  if(pending?.start&&pending?.end&&(pending.kind!=='secondary'||policy.includeSecondary)){
   dates=pending;status='tentative';notice=year+'排期待核实：'+(pending.kind==='secondary'?'来自招展站、媒体等补充来源':'来源标注为拟定或暂定日期')+'，实际日期以主办方最终公告为准。';
   if(pending.source)sources=[{label:year+(pending.kind==='secondary'?'参考排期（补充来源）':'拟定排期'),url:pending.source},...item.sources.filter(s=>s.url!==pending.source)];
  }else if(policy.includePastDates&&previous?.start&&previous?.end){
   const baseYear=Number(previous.start.slice(0,4));
   dates={start:referenceDay(previous.start,year),end:referenceDay(previous.end,year+Number(previous.end.slice(0,4))-baseYear)};
   status='reference';notice='往届参考：依据'+baseYear+'届 '+previous.start+'—'+previous.end+'，按同月同日放置参考窗口；不代表'+year+'年正式会期，也不保证该活动一定复办。'+(dates.start?.slice(5)!==previous.start.slice(5)?'目标年没有相同日期，已调整至该月最后一天。':'');
  }
  if(!dates?.start||!dates?.end||!dates.start.startsWith(String(year))||referenceDay(dates.start,year)!==dates.start||referenceDay(dates.end,Number(dates.end.slice(0,4)))!==dates.end||dates.start>dates.end)continue;
  events.push({...item,id,start:dates.start,end:dates.end,dateStatus:status,sourceKind:status==='tentative'?pending.kind||'official':undefined,dateNotice:notice,referenceEdition:status==='reference'?previous:undefined,sources,projectedFromWatchlist:true});
 }
 return events;
}

export function applyEventPolicy(catalogue,config){
 const out=structuredClone(catalogue),allowedTopics=new Set(config.topics.filter(t=>t.enabled).map(t=>t.label));
 out.events=[...out.events,...pendingCalendarEvents(out,config)];
 out.events=out.events.map(event=>{const forms=eventForms(event,config);return {...event,type:forms[0],forms,topics:eventTopics(event,config)};}).filter(event=>{
  const override=config.overrides.find(rule=>rule.id===event.id);
  const text=(event.name+' '+event.summary).toLowerCase();
  return !override?.exclude&&!(event.dateStatus==='reference'&&config.datePolicy?.includePastDates===false)&&!(event.dateStatus==='tentative'&&event.sourceKind==='secondary'&&config.datePolicy?.includeSecondary===false)&&config.years.some(year=>event.start<=year+'-12-31'&&event.end>=year+'-01-01')&&config.regions.includes(event.region)&&config.allowedTypes.includes(event.type)&&event.topics.some(topic=>allowedTopics.has(topic))&&!config.excludeTerms.some(term=>text.includes(term.toLowerCase()));
 });
 for(const event of out.events)if(!out.events.some(parent=>parent.id===event.parent))delete event.parent;
 out.watchlist=(out.watchlist||[]).map(event=>({...event,topics:eventTopics(event,config)})).filter(event=>config.years.includes(event.year)&&config.regions.includes(event.region)&&event.topics.some(topic=>allowedTopics.has(topic))&&!config.excludeTerms.some(term=>(event.name+' '+event.summary).toLowerCase().includes(term.toLowerCase()))&&!config.overrides.some(rule=>(rule.id===event.id||rule.id===event.id.replace(/-watch$/,''))&&rule.exclude));
 out.configRevision=config.revision;
 out.coverage='实线为已确认会期；虚线及文字标签为待核实排期或往届参考。招展站信息和往届窗口仅供规划，实际日期以主办方公告为准。';
 return out;
}

export function eventSearchQuery(source,year,config){
 const host=new URL(source.url).hostname.replace(/^www\./,'');
 const terms=config.topics.filter(topic=>topic.enabled).flatMap(topic=>topic.keywords).slice(0,60);
 return 'site:'+host+' '+year+' '+(source.query||'('+terms.join(' OR ')+')')+' (展会 OR 展览 OR 会议 OR 论坛 OR conference OR exhibition OR expo)';
}

export function eventConfigChanges(before,after){
 const patch={};for(const key of ['years','regions','topics','allowedTypes','excludeTerms','typeRules','overrides','datePolicy'])if(JSON.stringify(before[key])!==JSON.stringify(after[key]))patch[key]=after[key];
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
 const allowed=['years','regions','topics','allowedTypes','excludeTerms','typeRules','overrides','datePolicy'];
 if(!request.patch||Object.keys(request.patch).some(key=>!allowed.includes(key)))throw Error('配置字段不正确');
 const sources=new Map(current.sources.map(source=>[source.id,source]));for(const id of request.sourceRemoved)sources.delete(id);for(const source of request.sourceUpserts)sources.set(source.id,source);
 return normalizeEventConfig({...current,...request.patch,sources:[...sources.values()],revision:current.revision+1,updatedAt:new Date().toISOString(),lastRequestId:request.requestId,lastRequestUrl:event.issue.html_url});
}
