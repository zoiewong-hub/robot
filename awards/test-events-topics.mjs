import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {eventTopics,normalizeEventConfig,applyEventPolicy} from './events-policy.mjs';
const original=JSON.parse(await fs.readFile('events-config.json','utf8'));
const config=normalizeEventConfig({...original,topics:[{id:'robotics',label:'具身智能与机器人',enabled:true,keywords:['具身智能','机器人','robotics','自动化']},{id:'general',label:'综合性展会',enabled:true,keywords:['进博会','高交会','文博会','消博会']},...original.topics.filter(t=>['retail','education'].includes(t.id))]});
const logistics={name:'2027中国（广州）国际物流装备与技术展览会（LET）',summary:'具身智能在物流中的应用',topics:['机器人与自动化','即时零售'],type:'展会'};
assert.deepEqual(eventTopics(logistics,config),['具身智能与机器人']);
for(const name of ['EuroCIS 2027欧洲零售科技展','2027智慧零售博览会','2027亚洲自助售货展'])assert.deepEqual(eventTopics({name,type:'展会',topics:['即时零售','具身智能与机器人']},config),['即时零售']);
for(const name of ['SLAS2027国际会议暨展览','CISILE 2027科学仪器及实验室装备展','analytica China 2027分析生化展'])assert.deepEqual(eventTopics({name,type:'展会',topics:['科研教育（具身相关）','具身智能与机器人']},config),['科研教育（具身相关）']);
assert.deepEqual(eventTopics({name:'ICRA 2027 IEEE机器人与自动化国际会议',type:'学术会议',topics:['具身智能与机器人']},config),['科研教育（具身相关）']);
assert.deepEqual(eventTopics({name:'2027物流装备展',summary:'机器人、零售、实验室自动化应用',discovered:true},config),[],'incidental application examples do not establish a primary topic');
const custom={...config,overrides:[{id:'custom',type:'展会',exclude:false,topics:['即时零售']}]};
assert.deepEqual(eventTopics({id:'custom',name:'机器人应用展',topics:['具身智能与机器人']},custom),['即时零售'],'manual primary direction takes precedence');
for(const name of ['中国（深圳）国际文化产业博览交易会','中国国际高新技术成果交易会','中国国际进口博览会','中国国际服务贸易交易会'])assert.deepEqual(eventTopics({name,type:'展会',summary:'设有机器人与具身智能展示',topics:['具身智能','机器人与自动化','综合科技']},config),['综合性展会']);
for(const name of ['2027进博会','2027高交会','2027文博会'])assert.deepEqual(eventTopics({name,type:'展会',summary:'设有机器人展区，展示具身智能应用',discovered:true},config),['综合性展会']);
assert(!eventTopics({name:'2027物流装备展',summary:'介绍机器人与具身智能应用',discovered:true},config).includes('具身智能与机器人'));
assert.deepEqual(eventTopics({name:'中国具身智能产业大会',summary:'技术交流',topics:['具身智能','机器人与自动化','综合科技'],type:'大会论坛'},config),['具身智能与机器人']);
const data=JSON.parse(await fs.readFile('events-catalogue.json','utf8'));
const published=applyEventPolicy(data,config);
assert(!published.events.some(e=>e.topics.some(t=>['具身智能','综合科技','机器人与自动化'].includes(t))));
assert(published.events.every(event=>event.topics.length===1),'every calendar event has exactly one primary direction');
assert(published.watchlist.every(event=>eventTopics(event,config).length<=1),'pending entries cannot belong to several direction lists');
assert(!published.events.some(event=>/LogiMAT India/i.test(event.name)),'removed India show cannot re-enter the calendar');
for(const topic of config.topics){
 const single={...config,topics:config.topics.map(item=>({...item,enabled:item.id===topic.id}))};
 const subset=applyEventPolicy(data,single);
 assert(subset.events.every(event=>event.topics.length===1&&event.topics[0]===topic.label),'disabling a direction must not push its events into another direction');
}
console.log('Exclusive directions, retail and research classification, removed-show exclusion and isolated direction filters passed.');
