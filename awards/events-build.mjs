import fs from 'node:fs/promises';
import path from 'node:path';

export async function buildEvents() {
  const catalogue = JSON.parse(await fs.readFile('events-catalogue.json','utf8'));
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
  const html = (await fs.readFile('events.html','utf8')).replace('__EVENTS_CATALOGUE__',()=>JSON.stringify(catalogue).replaceAll('<','\\u003c'));
  await fs.writeFile(path.join(out,'index.html'),html);
  for (const file of ['events.css','events.js','events-catalogue.json']) await fs.copyFile(file,path.join(out,file));
  return {events:catalogue.events.length,mainEvents:catalogue.events.filter(e=>!e.parent).length};
}

export async function exportEvents(root) {
  await buildEvents();
  await fs.cp(path.join('public','events'),path.resolve(root,'embodied-events'),{recursive:true,force:true});
}
