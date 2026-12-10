import {readFeed} from './keyword-search.mjs';
import {publicURL} from './worker-source-utils.mjs';
import {eventSearchQuery,eventForms,eventTopics} from './events-policy.mjs';

const normalized=value=>String(value).normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu,'');
const activity=/展会|展览|博览|会议|论坛|大会|开发者|conference|summit|exhibition|expo|roscon|icra|iros|rss|ces/i;
const sameHost=(url,source)=>{try{return publicURL(url).hostname.replace(/^www\./,'')===new URL(source).hostname.replace(/^www\./,'');}catch{return false;}};
const dateValue=(year,month,day)=>{
 const date=new Date(Date.UTC(Number(year),Number(month)-1,Number(day)));
 return date.getUTCFullYear()===Number(year)&&date.getUTCMonth()===Number(month)-1&&date.getUTCDate()===Number(day)?date.toISOString().slice(0,10):null;
};

export function extractEventDates(text,year,identity=''){
 const matches=[],tentative=[];
 const add=(match,start,end)=>{
  if(!start||!end||start>end||start.slice(0,4)!==String(year))return;
  const before=text.slice(Math.max(0,match.index-100),match.index);
  const after=text.slice(match.index+match[0].length,match.index+match[0].length+70);
  const englishName=identity.replace(/^20\d{2}\s*/, '').match(/^[A-Za-z][A-Za-z :&-]+/)?.[0]?.trim();
  if(englishName?.split(/\s+/).length>=2&&!normalized(before+match[0]+after).includes(normalized(englishName)))return;
  if(/(?:截止|投稿|报名|注册|submission|registration|deadline)[^。.!?\n]{0,35}$/i.test(before))return;
  if(/(?:拟于?|暂定|计划于|预计于?|tentativ\w*|proposed)[^。.!?\n，,]{0,45}$/i.test(before)||/^[^。.!?\n]{0,18}(?:暂定|拟定|待确认|tentative|subject to confirmation)/i.test(after)){
   tentative.push({start,end});return;
  }
  if(!/(?:展览?时间|展会日期|展期|举办时间|会议时间|活动时间|大会时间|日期|时间\s*[:：]|show dates|event dates|date[s]?\s*[:：]|takes? place|will be held|将于)/i.test(before)&&!/(?:举办|举行|召开|开幕|展出|conference|exhibition|expo)/i.test(after))return;
  matches.push({start,end,quote:text.slice(Math.max(0,match.index-50),match.index+match[0].length+60)});
 };
 const chinese=/(20\d{2})\s*[年./-]\s*(\d{1,2})\s*[月./-]\s*(\d{1,2})\s*日?\s*(?:[—–－~～至-]\s*(?:(20\d{2})\s*[年./-]\s*)?(?:(\d{1,2})\s*[月./-]\s*)?(\d{1,2})\s*日?)/g;
 for(const match of text.matchAll(chinese))add(match,dateValue(match[1],match[2],match[3]),dateValue(match[4]||match[1],match[5]||match[2],match[6]));
 const months='January February March April May June July August September October November December'.split(' ');
 const english=/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})\s*[-–—]\s*(?:(January|February|March|April|May|June|July|August|September|October|November|December)\s+)?(\d{1,2}),?\s+(20\d{2})\b/gi;
 for(const match of text.matchAll(english)){
  const startMonth=months.findIndex(m=>m.toLowerCase()===match[1].toLowerCase())+1;
  const endMonth=match[3]?months.findIndex(m=>m.toLowerCase()===match[3].toLowerCase())+1:startMonth;
  add(match,dateValue(match[5],startMonth,match[2]),dateValue(match[5],endMonth,match[4]));
 }
 const ranges=[...new Map(matches.map(item=>[item.start+'|'+item.end,item])).values()];
 return ranges.length===1?{status:'confirmed',...ranges[0]}:{status:ranges.length?'conflict':tentative.length?'tentative':'missing',reason:ranges.length?'正文含多个举办日期，等待人工核对':tentative.length?'举办日期标为拟定或待确认，等待正式公告':'正文未提取到带明确举办语义的当届起止日期'};
}

function candidateName(title,year){
 const name=String(title).split(/\s[-|｜]\s/)[0].replace(/^[【［][^】］]+[】］]/,'').replace(/^(报名开启|官宣定档|重磅官宣)[！!：:]?/,'').replace(/(?:圆满闭幕|顺利召开|报名正式启动|即将举行|即将举办).*$/,'').trim();
 if(!name.includes(String(year))||!activity.test(name)||name.length<5||name.length>100||/获奖|入选|荣获|新闻|发布会|采访/.test(name))return null;
 return name;
}

export async function searchEvents(catalogue,config,{verify,fetcher=fetch,now=new Date(),onSource=()=>{}}={}){
 const report={schemaVersion:1,configRevision:config.revision,startedAt:now.toISOString(),completedAt:null,sources:[],added:0,updated:0,conflicts:0,review:[]};
 const output=structuredClone(catalogue),cache=new Map();
 let cursor=0;
 async function run(){
  while(cursor<config.sources.length){
   const source=config.sources[cursor++],row={id:source.id,name:source.name,url:source.url,status:source.enabled?'checking':'disabled',queries:[],read:0,failed:0,results:[],providers:[]};report.sources.push(row);
   if(!source.enabled)continue;
   const pages=new Map([[source.url,source.name]]);
   let root=null;
   try{root=await verify({...source,purpose:'events'},null,fetcher,cache);row.read++;row.providers.push({name:'官网直接读取',status:'read'});for(const link of root.links||[])if(sameHost(link.url,source.url)&&activity.test(link.title))pages.set(link.url,link.title);}
   catch(error){row.failed++;row.providers.push({name:'官网直接读取',status:'error',error:String(error.message)});}
   for(const year of config.years){
    const query=eventSearchQuery(source,year,config);row.queries.push(query);
    const providers=[['Bing RSS','https://www.bing.com/search?'+new URLSearchParams({q:query,format:'rss',setmkt:'zh-CN'})],['Google News RSS','https://news.google.com/rss/search?'+new URLSearchParams({q:query,hl:'zh-CN',gl:'CN',ceid:'CN:zh-Hans'})]];
    for(const [name,url] of providers)try{
     const found=await readFeed(url,fetcher,'',year-1);row.providers.push({name,year,status:'read',count:found.length});
     for(const result of found)if(sameHost(result.url,source.url)&&activity.test(result.title))pages.set(result.url,result.title);
     if(found.some(result=>sameHost(result.url,source.url)))break;
    }catch(error){row.providers.push({name,year,status:'error',error:String(error.message)});}
   }
   for(const [url,title] of [...pages].slice(0,4)){
    let body;
    try{body=url===source.url&&root?root:await verify({url,purpose:'events'},null,fetcher,cache);if(url!==source.url)row.read++;if(!sameHost(body.finalUrl||url,source.url))throw Error('页面跳转离开官方来源');}
    catch(error){row.failed++;row.results.push({title,url,status:'正文未读取',reason:String(error.message)});continue;}
    for(const year of config.years){
     const identity=candidateName(title,year)||candidateName(source.name,year)||'';
     const dates=extractEventDates(body.text,year,identity);
     if(dates.status!=='confirmed'){
      if(body.text.includes(String(year))&&activity.test(title)){const item={title,url,year,status:'待核实',reason:dates.reason};row.results.push(item);report.review.push(item);if(dates.status==='conflict')report.conflicts++;}
      continue;
     }
     const name=candidateName(title,year)||candidateName(source.name,year);
     const existing=output.events.find(event=>event.start.startsWith(String(year))&&event.sources.some(s=>s.url===url))||output.events.find(event=>event.start.startsWith(String(year))&&name&&normalized(event.name)===normalized(name));
     if(existing){
      if(existing.start!==dates.start||existing.end!==dates.end){
       const item={title:existing.name,url,year,status:'日期冲突',reason:'已收录日期 '+existing.start+'—'+existing.end+'，本轮发现 '+dates.start+'—'+dates.end};row.results.push(item);report.review.push(item);report.conflicts++;continue;
      }
      existing.checkedAt=now.toISOString().slice(0,10);row.results.push({title:existing.name,url,status:'日期已复核',start:dates.start,end:dates.end});continue;
     }
     if(!name){report.review.push({title,url,year,status:'待核实',reason:'已读到日期，尚未识别清晰的独立活动名称'});continue;}
     const text=(name+' '+body.text.slice(0,1200)).toLowerCase();
     if(!config.topics.some(t=>t.enabled&&t.keywords.some(term=>text.includes(term.toLowerCase())))){row.results.push({title:name,url,status:'范围外',reason:'正文未命中已启用方向'});continue;}
     if(config.excludeTerms.some(term=>text.includes(term.toLowerCase()))){row.results.push({title:name,url,status:'已排除',reason:'命中排除词'});continue;}
     const id='event-'+[...normalized(name)].reduce((h,char)=>Math.imul(h^char.codePointAt(0),16777619),2166136261).toString(16).replace('-','n');
     if(output.events.some(event=>event.id===id))continue;
     const city=(body.text.match(/(?:举办城市|举办地点|展会地点|展览地点|会议地点|地点)\s*[:：]\s*([^。\n]{2,50})/)||[])[1]||'地点待核实';
     const event={id,name,start:dates.start,end:dates.end,city,venue:city,type:'大会论坛',organizer:'组织信息待核对，发现来源：'+source.name,summary:'官方活动页已读取，举办日期见所附原文。'+dates.quote,region:source.region,sources:[{label:'官方活动原文',url}],checkedAt:now.toISOString().slice(0,10),dateEvidence:{quote:dates.quote,source:url},discovered:true};
     event.forms=eventForms(event,config);event.type=event.forms[0];event.topics=eventTopics(event,config);
     if(!event.topics.length)continue;
     output.events.push(event);report.added++;row.results.push({title:name,url,status:'已加入日历',start:event.start,end:event.end});
    }
   }
   row.status=row.read?'complete':'error';row.checkedAt=new Date().toISOString();onSource(row);
  }
 }
 await Promise.all(Array.from({length:Math.min(4,config.sources.length)},run));
 report.completedAt=new Date().toISOString();report.review=[...new Map(report.review.map(item=>[item.url+'|'+item.year+'|'+item.status,item])).values()].slice(0,150);
 output.updatedAt=report.completedAt.slice(0,10);return {catalogue:output,report};
}
