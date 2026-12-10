import fs from 'node:fs/promises';
import path from 'node:path';
import {normalizeEventConfig,applyEventPolicy} from './events-policy.mjs';

const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const eventClasses = {'展会':'exhibition','大会论坛':'conference','学术会议':'academic','开发者活动':'developer','行业交流':'exchange'};

function initialCalendar(catalogue) {
  const today = new Date(Date.now()+8*3600000).toISOString().slice(0,10);
  const year = Number(today.slice(0,4)), currentMonth = Number(today.slice(5,7));
  const events = catalogue.events.filter(event => !event.parent && event.start <= year+'-12-31' && event.end >= year+'-01-01')
    .sort((a,b) => a.start.localeCompare(b.start));
  const selected = events.find(event => event.end >= today) || events[0];
  const months = [];
  for (let month=1; month<=12; month++) {
    const days = new Date(Date.UTC(year,month,0)).getUTCDate();
    const prefix = year+'-'+String(month).padStart(2,'0');
    const start = prefix+'-01', end = prefix+'-'+days;
    const segments = events.filter(event => event.start<=end && event.end>=start).map(event => ({event,
      first:event.start<start?1:Number(event.start.slice(8)),last:event.end>end?days:Number(event.end.slice(8))
    })).sort((a,b) => a.first-b.first || b.last-a.last);
    const laneEnds = [], buttons = [];
    for (const {event,first,last} of segments) {
      let lane = laneEnds.findIndex(day => day<first);
      if (lane===-1) lane=laneEnds.length;
      laneEnds[lane]=last;
      const label=event.dateStatus==='reference'?'往届参考':event.dateStatus==='tentative'?'待核实排期':'';
      buttons.push('<a class="event-row '+eventClasses[event.type]+(label?' unconfirmed':'')+'" href="'+escapeHTML(event.sources[0].url)+'" target="_blank" rel="noopener noreferrer" data-event="'+escapeHTML(event.id)+'" title="'+escapeHTML(event.name+' '+event.start+' — '+event.end+' '+(event.dateNotice||''))+'" style="left:'+((first-1)/31*100)+'%;width:'+((last-first+1)/31*100)+'%;top:'+(6+lane*30)+'px"><span>'+escapeHTML((event.dateStatus==='tentative'?'待·':'')+event.name)+'</span></a>');
    }
    months.push('<section class="month-row" data-month="'+month+'"'+(month===currentMonth?' data-current="true"':'')+'><span class="month-name'+(month===currentMonth?' current':'')+'">'+month+'月</span><div class="month-track" style="height:'+Math.max(40,laneEnds.length*30+12)+'px"><span class="unavailable-days" style="width:'+((31-days)/31*100)+'%"></span>'+buttons.join('')+'</div></section>');
  }
  const detail = selected ? '<h2>'+escapeHTML(selected.name)+'</h2><div class="detail-date">'+selected.start.replaceAll('-','.')+' — '+selected.end.replaceAll('-','.')+'</div>'+(selected.dateNotice?'<p class="date-notice">'+escapeHTML(selected.dateNotice)+'</p>':'')+'<p class="detail-place">'+escapeHTML(selected.city+' · '+selected.venue)+'</p><a class="primary-link" href="'+escapeHTML(selected.sources[0].url)+'" target="_blank" rel="noopener noreferrer">'+(selected.dateNotice?'查看日期参考来源 ↗':'查看官方活动资料 ↗')+'</a><section class="detail-section"><h3>活动介绍</h3><p>'+escapeHTML(selected.summary)+'</p></section><section class="detail-section"><h3>主办与组织</h3><p>'+escapeHTML(selected.organizer)+'</p></section>' : '<p>本年尚无已收录活动。</p>';
  return {year,rows:months.join(''),detail,count:events.length};
}

export async function buildEvents() {
  const raw = JSON.parse(await fs.readFile('events-catalogue.json','utf8'));
  const config = normalizeEventConfig(JSON.parse(await fs.readFile('events-config.json','utf8')));
  const catalogue = applyEventPolicy(raw,config);
  const ids = new Set();
  for (const event of catalogue.events) {
    if (ids.has(event.id)) throw Error('活动编号重复 '+event.id);
    ids.add(event.id);
    for (const date of [event.start,event.end]) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toISOString().slice(0,10)!==date) throw Error('活动日期不正确 '+event.id);
    }
    if (event.start>event.end || !event.name || !event.sources.length) throw Error('活动资料不完整 '+event.id);
    for (const source of event.sources) if (new URL(source.url).protocol!=='https:') throw Error('活动来源须为 HTTPS');
  }
  for (const event of catalogue.events) if (event.parent && !ids.has(event.parent)) throw Error('所属活动缺失 '+event.id);
  const out = path.join('public','events');
  await fs.mkdir(out,{recursive:true});
  const initial = initialCalendar(catalogue);
  const [template,css,script] = await Promise.all(['events.html','events.css','events.js'].map(file => fs.readFile(file,'utf8')));
  const html = template
    .replace('<link rel="stylesheet" href="events.css">',()=>'<style>'+css+'</style>')
    .replace('<strong id="year"></strong>',()=>'<strong id="year">'+initial.year+'年</strong>')
    .replace('<span id="updated"></span>',()=>'<span id="updated">资料核对 '+escapeHTML(catalogue.updatedAt)+'</span>')
    .replace('<div id="months" class="months"></div>',()=>'<div id="months" class="months"><span class="day-label">月份</span>'+Array.from({length:31},(_,index)=>'<span>'+(index+1)+'</span>').join('')+'</div>')
    .replace('<div id="rows"></div>',()=>'<div id="rows">'+initial.rows+'</div>')
    .replace('<span id="count"></span>',()=>'<span id="count">'+initial.year+'年 · '+initial.count+' 项活动</span>')
    .replace('<aside id="detail" tabindex="-1" aria-label="活动详情"></aside>',()=>'<aside id="detail" tabindex="-1" aria-label="活动详情">'+initial.detail+'</aside>')
    .replace('__EVENTS_CATALOGUE__',()=>JSON.stringify(catalogue).replaceAll('<','\\u003c'))
    .replace('<script src="events.js" defer></script>',()=>'<script>try {\n'+script.replace(/<\/script/gi,'<\\/script')+'\n} catch (error) { document.querySelector("#status").textContent="交互功能暂未加载成功，您可以先点击活动色条查看官方资料。请重新打开页面后再试。"; console.error(error); }<\/script>\n<noscript><style>body[data-layout=split] #app{height:auto}body[data-layout=split] .workspace{display:block}body[data-layout=split] .calendar-scroll{display:block;overflow:auto;max-height:70vh}body[data-layout=split] #rows{display:block}body[data-layout=split] .month-row{overflow:visible}body[data-layout=split] #detail{overflow:visible}</style><p>当前浏览器未启用脚本，点击活动色条可直接查看官方资料。</p></noscript>');
  await fs.writeFile(path.join(out,'index.html'),html);
  for (const file of ['events.css','events.js','events-config.json','events-results.json']) await fs.copyFile(file,path.join(out,file));
  await fs.writeFile(path.join(out,'events-catalogue.json'),JSON.stringify(catalogue,null,2)+'\n');
  const settings = await fs.readFile('events-settings.html','utf8');
  const [utils,policy,settingsScript] = await Promise.all(['worker-source-utils.mjs','events-policy.mjs','events-settings.js'].map(file=>fs.readFile(file,'utf8')));
  const bundle = utils.replaceAll('export ','')+'\n'+policy.replace(/^import .*?;\s*$/mg,'').replaceAll('export ','')+'\n'+settingsScript;
  const report = JSON.parse(await fs.readFile('events-results.json','utf8'));
  const settingsHTML = settings.replace('<link rel="stylesheet" href="events.css">',()=>'<style>'+css+'</style>')
    .replace('__EVENTS_SETTINGS_DATA__',()=>JSON.stringify({config,catalogue:raw,report}).replaceAll('<','\\u003c'))
    .replace('__EVENTS_SETTINGS_SCRIPT__',()=>bundle.replace(/<\/script/gi,'<\\/script'));
  await fs.writeFile(path.join(out,'settings.html'),settingsHTML);
  return {events:catalogue.events.length,mainEvents:catalogue.events.filter(e=>!e.parent).length};
}

export async function exportEvents(root) {
  await buildEvents();
  await fs.cp(path.join('public','events'),path.resolve(root,'embodied-events'),{recursive:true,force:true});
}
