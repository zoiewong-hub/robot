import {normalizeSources} from './research-config.mjs';
import {readDirectory} from './source-directories.mjs';
import {readFeed} from './keyword-search.mjs';
import {publicURL} from './worker-source-utils.mjs';
import {createEventResearcher} from './event-research.mjs';
const awardContext=/奖|榜单|(?:年度|企业|产品|人物).{0,4}名册|评选|表彰|获评|入选|award|honou?r|nomination/i;
const sourceHost=url=>publicURL(url).hostname.toLowerCase().replace(/^www\./,'');
const isNewsProxy=url=>{try{return new URL(url).hostname==='news.google.com';}catch{return false;}};
const matches=(url,host)=>{try{const h=sourceHost(url);return h===host||h.endsWith('.'+host);}catch{return false;}};
export async function searchSources(config,{fetcher=fetch,verify,now=new Date(),cache}={}){
 const sources=normalizeSources(config.sources),year=new Date(now.getTime()+8*3600000).getUTCFullYear();
 const report={schemaVersion:1,configRevision:config.revision,startedAt:now.toISOString(),completedAt:null,sources:new Array(sources.length)};
 const followEvents=createEventResearcher({verify,fetcher,now});
 let cursor=0;
 async function run(){while(cursor<sources.length){const index=cursor++,s=sources[index],host=sourceHost(s.url),key=JSON.stringify([s.url,s.kind,s.category,s.query,s.enabled,s.byName?s.name:null]),row={id:s.id,name:s.name,kind:s.kind,category:s.category,url:s.url,status:s.enabled?'searching':'disabled',checkedAt:null,searchQuery:null,results:[],providers:[],error:null};report.sources[index]=row;if(!s.enabled)continue;
  if(cache?.has(key)){report.sources[index]={...structuredClone(cache.get(key)),id:s.id,name:s.name};continue;}
  const q=(s.byName?'"'+s.name.replaceAll('"','')+'"':'site:'+host)+' '+(s.query||(s.kind==='peer'?'(获奖 OR 入选 OR 荣誉 OR award)':(s.kind==='media'&&s.category!=='business'?'(机器人 OR 具身智能 OR AI OR 科技 OR 创业) ':'')+'(申报 OR 报名 OR 征集 OR 榜单 OR 年度名册 OR 评选 OR 延期 OR 补充通知)'));row.searchQuery=q;
  const bing=new URL('https://www.bing.com/search');bing.search=new URLSearchParams({q,format:'rss',setmkt:'zh-CN'});
  const google=new URL('https://news.google.com/rss/search');google.search=new URLSearchParams({q,hl:'zh-CN',gl:'CN',ceid:'CN:zh-Hans'});
  let succeeded=false,directory=[];if(!s.byName)try{directory=await readDirectory(s,verify,fetcher);if(directory.length){row.providers.push({name:'官网申报目录',status:'read',count:directory.length});succeeded=true;}}catch(e){row.providers.push({name:'官网申报目录',status:'error',error:String(e.message)});}
  for(const [name,url] of [['Bing RSS',bing.href],['Google News RSS',google.href]])try{
   const found=(await readFeed(url,fetcher,'',year-1)).filter(r=>(s.byName?[r.title,r.publisherName].some(v=>v?.includes(s.name)):matches(r.url,host)||isNewsProxy(r.url)&&matches(r.publisherUrl,host))&&awardContext.test(r.title));succeeded=true;row.providers.push({name,status:'read',count:found.length});row.results=found.slice(0,8).map(r=>({...r,status:'研究线索',read:false,...(s.byName?{targetCalendar:'research'}:{}),verification:s.byName?'按媒体名检索，原始发布者待核对':isNewsProxy(r.url)?'订阅标记的来源匹配，原文尚未读取':'来源域名匹配，尚未读取正文'}));if(found.length)break;
  }catch(e){row.providers.push({name,status:'error',error:String(e.message)});}
  row.results=[...new Map([...directory,...row.results].map(r=>[r.url,r])).values()].sort((a,b)=>Number(/申报|征集|报名|延期/.test(b.title))-Number(/申报|征集|报名|延期/.test(a.title))).slice(0,10);
  row.status=succeeded?'complete':'error';if(!succeeded)row.error=row.providers.map(p=>p.name+'：'+p.error).join('；');
  // Read application pages before news; directory ownership still does not prove rule ownership.
  const bodies=[];for(const result of row.results.filter(r=>!s.byName&&matches(r.url,host)).slice(0,6))if(verify)try{const body=await verify({url:result.url},null,fetcher,new Map());if(!matches(body.finalUrl||result.url,host))throw Error('跳转离开来源域名');result.url=body.finalUrl||result.url;result.read=true;result.verification='来源正文已读取；尚需提取日程并核对参选路径';bodies.push({url:result.url,text:body.text});}catch(e){result.verification='正文未读取：'+String(e.message);}
  await followEvents(row,bodies);
  row.checkedAt=new Date().toISOString();
  if(cache&&cache.size<128)cache.set(key,structuredClone(row));
 }}
 await Promise.all(Array.from({length:Math.min(3,sources.length)},run));report.completedAt=new Date().toISOString();return report;
}
