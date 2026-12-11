const $=selector=>document.querySelector(selector);
const embedded=JSON.parse($('#settings-data').textContent);
let saved=embedded.config,draft=structuredClone(saved),report=embedded.report,pending=null,timer=null,dirty=false;
const catalogue=embedded.catalogue;
const make=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
const lines=value=>value.split(/[\n,，]+/).map(word=>word.trim()).filter(Boolean);
const status=(text,error=false)=>{$('#save-status').textContent=text;$('#save-status').className=error?'status-error':'';};
function changed(){dirty=true;status('有未保存的修改');renderQueries();}
function checkbox(text,value,onChange){const label=make('label','check'),input=make('input');input.type='checkbox';input.checked=value;input.addEventListener('change',()=>{onChange(input.checked);changed();});label.append(input,document.createTextNode(text));return label;}
function textarea(label,value,onChange){const field=make('label','field'),input=make('textarea');input.value=value.join('\n');input.addEventListener('input',()=>{onChange(lines(input.value));changed();});field.append(make('span','',label),input);return field;}
function renderQueries(){if(Number.isInteger(draft.years.at(-1)))$('#return-calendar').href='./?year='+draft.years.at(-1)+'&refresh='+Date.now();try{$('#queries').textContent=draft.sources.filter(s=>s.enabled&&s.url.startsWith('https://')).slice(0,3).map(source=>eventSearchQuery(source,draft.years.at(-1),draft)).join('\n\n');}catch{$('#queries').textContent='填写有效的来源网址后显示检索式。';}}
function renderSources(){
 $('#sources').replaceChildren(...draft.sources.map(source=>{
  const row=make('div','source-setting'),line=make('div','source-line');
  const enabled=make('input');enabled.type='checkbox';enabled.checked=source.enabled;enabled.setAttribute('aria-label','启用 '+source.name);enabled.addEventListener('change',()=>{source.enabled=enabled.checked;changed();});
  const name=make('input');name.type='text';name.value=source.name;name.placeholder='来源名称';name.setAttribute('aria-label','来源名称');name.addEventListener('input',()=>{source.name=name.value;changed();});
  const url=make('input','source-url');url.type='url';url.value=source.url;url.placeholder='https://活动或招展信息页面';url.setAttribute('aria-label','来源地址');url.addEventListener('input',()=>{source.url=url.value;dirty=true;status('有未保存的修改');});
  const region=make('select','source-region');region.setAttribute('aria-label','来源地区');for(const value of ['国内','国际'])region.append(new Option(value,value));region.value=source.region;region.addEventListener('change',()=>{source.region=region.value;changed();});
  const remove=make('button','','删除');remove.type='button';remove.addEventListener('click',()=>{draft.sources=draft.sources.filter(item=>item.id!==source.id);renderSources();changed();});
  line.append(enabled,name,url,region,remove);const queryLabel=make('label','field source-query');queryLabel.append(make('span','muted','补充检索词'));const query=make('input');query.type='text';query.value=source.query;query.placeholder='留空采用方向关键词';query.addEventListener('input',()=>{source.query=query.value;changed();});queryLabel.append(query);
  const kindLabel=make('label','field source-query');kindLabel.append(make('span','muted','来源类型'));const kind=make('select');kind.setAttribute('aria-label','来源类型 '+source.name);kind.append(new Option('主办方／政府／协会','official'),new Option('招展站／媒体等参考来源','secondary'));kind.value=source.kind||'official';kind.addEventListener('change',()=>{source.kind=kind.value;changed();});kindLabel.append(kind);row.append(line,queryLabel,kindLabel);return row;
 }));
}
function renderEntries(){
 const query=$('#entry-search').value.trim().toLowerCase();
 const resolved=applyEventPolicy(catalogue,{...draft,overrides:[]});
 const entries=[...catalogue.events,...resolved.events.filter(event=>event.projectedFromWatchlist)];
 const placed=new Set(resolved.events.map(event=>event.id));
 const unplaced=(resolved.watchlist||[]).filter(event=>!placed.has(event.id.replace(/-watch$/,'')));
 $('#unplaced-section').hidden=!unplaced.length;
 $('#unplaced-events').replaceChildren(...unplaced.map(event=>{const row=make('div','log-row');row.append(make('strong','',event.name),make('p','muted',event.summary));for(const source of event.sources||[]){const link=make('a','',source.label);link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';row.append(link,document.createTextNode(' '));}return row;}));
 $('#entries').replaceChildren(...entries.filter(event=>!query||event.name.toLowerCase().includes(query)).map(event=>{
  const row=make('div','entry-setting'),name=make('div','',event.name),primaryType=eventForms(event,{...draft,overrides:[]})[0],primaryTopic=eventTopics(event,draft)[0];name.append(make('small','',event.start+' · '+event.city+' · '+primaryType+' · '+(primaryTopic||'待归类')));
  const choice=make('select');choice.setAttribute('aria-label','修正 '+event.name+' 的活动形式');choice.append(new Option('按规则自动判断',''));for(const type of EVENT_TYPES)choice.append(new Option(type,type));const previous=draft.overrides.find(rule=>rule.id===event.id);choice.value=previous?.type||'';
  let hidden=previous?.exclude||false;
  const direction=make('select');direction.setAttribute('aria-label','修正 '+event.name+' 的主要方向');direction.append(new Option('方向自动归类',''));for(const topic of draft.topics)direction.append(new Option(topic.label,topic.label));direction.value=previous?.topics?.[0]||'';
  function update(){draft.overrides=draft.overrides.filter(rule=>rule.id!==event.id);if(choice.value||direction.value||hidden)draft.overrides.push({id:event.id,type:choice.value||primaryType,exclude:hidden,topics:direction.value?[direction.value]:[]});changed();}
  choice.addEventListener('change',update);direction.addEventListener('change',update);const hide=checkbox('隐藏',hidden,value=>{hidden=value;update();});row.append(name,choice,direction,hide);return row;
 }));
}
function renderForm(){
 draft.datePolicy||={includePastDates:true,includeSecondary:true};
 $('#date-policy').replaceChildren(checkbox('采用招展站、媒体等补充来源的排期（标注待核实）',draft.datePolicy.includeSecondary,value=>{draft.datePolicy.includeSecondary=value;renderEntries();}),checkbox('未找到本届排期时，用往届同月同日作为参考窗口',draft.datePolicy.includePastDates,value=>{draft.datePolicy.includePastDates=value;renderEntries();}));
 $('#years').value=draft.years.join(', ');
 for(const [id,choices,key]of [['regions',['国内','国际'],'regions'],['types',EVENT_TYPES,'allowedTypes']])$('#'+id).replaceChildren(...choices.map(value=>checkbox(value,draft[key].includes(value),enabled=>{draft[key]=enabled?[...draft[key],value]:draft[key].filter(item=>item!==value);})));
 $('#excluded').value=draft.excludeTerms.join('\n');
 $('#topics').replaceChildren(...draft.topics.map(topic=>{const box=make('div');box.append(checkbox(topic.label,topic.enabled,value=>{topic.enabled=value;}),textarea('检索关键词',topic.keywords,value=>{topic.keywords=value;}));return box;}));
 $('#rules').replaceChildren(...draft.typeRules.map(rule=>textarea(rule.type,rule.keywords,value=>{rule.keywords=value;})));
 renderSources();renderEntries();renderQueries();
}
function renderReport(){
 if(!report.completedAt){$('#run-status').textContent='尚无展会爬虫运行记录。保存后启动，运行结果发布后显示。';return;}
 const read=report.sources.reduce((n,s)=>n+s.read,0),failed=report.sources.reduce((n,s)=>n+s.failed,0);
 $('#run-status').textContent='完成时间 '+new Date(report.completedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})+' · 配置第'+report.configRevision+'版 · 读取'+read+'页 · 失败'+failed+'次 · 新增'+report.added+'项 · 参考排期更新'+(report.referenceUpdates||0)+'项 · 冲突'+report.conflicts+'项';
 const root=$('#run-results');root.replaceChildren();
 for(const source of report.sources){const details=make('details','log-row'),summary=make('summary','',source.name+' · '+(source.status==='disabled'?'已停用':source.status==='error'?'读取失败':'已完成')+' · 读取'+source.read+'页');details.append(summary);
  for(const query of source.queries||[])details.append(make('pre','',query));
  for(const provider of source.providers||[])if(provider.status==='error')details.append(make('p','status-error',provider.name+' · '+provider.error));
  for(const result of source.results||[]){const text=make('p'),link=make('a','',result.title);link.href=result.url;link.target='_blank';link.rel='noopener noreferrer';text.append(link,document.createTextNode(' · '+result.status+(result.reason?' · '+result.reason:'')));details.append(text);}root.append(details);
 }
}
async function refresh(){
 try{const read=async file=>{const response=await fetch('./'+file+'?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('资料读取失败');return response.json();};
  const [config,result]=await Promise.all([read('events-config.json'),read('events-results.json')]);report=result;renderReport();
  if(pending&&config.lastRequestId===pending){saved=config;draft=structuredClone(config);pending=null;dirty=false;sessionStorage.removeItem('events-pending');$('#fields').disabled=false;$('#save').disabled=false;$('#cancel-pending').hidden=true;renderForm();status('配置已保存为第'+config.revision+'版，'+(result.configRevision===config.revision?'查询结果已发布。':'正在等待查询完成。'));clearInterval(timer);}
  else if(!dirty&&!pending){saved=config;draft=structuredClone(config);renderForm();status('已读取配置第'+config.revision+'版');}
  else if(config.revision!==saved.revision){status('云端已有新版本，请保留当前修改并重新加载后保存。',true);}
 }catch(error){status('暂未读取到最新状态，已显示的内容可以继续查看。',true);}
}
$('#years').addEventListener('input',()=>{draft.years=lines($('#years').value).map(Number);changed();});
$('#excluded').addEventListener('input',()=>{draft.excludeTerms=lines($('#excluded').value);changed();});
$('#add-source').addEventListener('click',()=>{draft.sources.push({id:'source-'+crypto.randomUUID(),name:'',url:'',region:'国内',enabled:true,kind:'secondary',query:''});renderSources();dirty=true;});
$('#entry-search').addEventListener('input',renderEntries);
$('#refresh-status').addEventListener('click',refresh);
$('#cancel-pending').addEventListener('click',()=>{pending=null;clearInterval(timer);sessionStorage.removeItem('events-pending');$('#fields').disabled=false;$('#save').disabled=false;$('#cancel-pending').hidden=true;status('已停止等待，当前草稿保留。提交前请刷新状态核对云端版本。');});
$('#settings-form').addEventListener('submit',event=>{event.preventDefault();try{
 if(pending)return;draft=normalizeEventConfig(draft);const changes=eventConfigChanges(saved,draft);
 if(!Object.keys(changes.patch).length&&!changes.sourceUpserts.length&&!changes.sourceRemoved.length){status('配置未改动，本次将按当前条件重新查询。');}
 const request={baseRevision:saved.revision,requestId:crypto.randomUUID(),...changes};const url=buildEventRequestURL(request);window.open(url,'_blank','noopener,noreferrer');pending=request.requestId;
 sessionStorage.setItem('events-pending',JSON.stringify({id:pending,baseRevision:saved.revision,draft}));$('#fields').disabled=true;$('#save').disabled=true;$('#cancel-pending').hidden=false;status('已打开GitHub确认页，请点击绿色 Create。正在等待保存与查询结果。');timer=setInterval(refresh,20000);
 }catch(error){status(error.message,true);}});
window.addEventListener('beforeunload',event=>{if(dirty&&!pending){event.preventDefault();event.returnValue='';}});
try{const prior=JSON.parse(sessionStorage.getItem('events-pending'));if(prior&&saved.lastRequestId!==prior.id&&prior.baseRevision===saved.revision){pending=prior.id;draft=prior.draft;$('#fields').disabled=true;$('#save').disabled=true;$('#cancel-pending').hidden=false;timer=setInterval(refresh,20000);status('正在等待上次提交的保存结果。');}else sessionStorage.removeItem('events-pending');}catch{}
renderForm();renderReport();
