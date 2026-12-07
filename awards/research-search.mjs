import {normalizeSources} from './research-config.mjs';
import {readFeed} from './keyword-search.mjs';
import {publicURL} from './worker-source-utils.mjs';
const awardContext=/奖|榜单|评选|表彰|获评|入选|award|honou?r|nomination/i;
const sourceHost=url=>publicURL(url).hostname.toLowerCase().replace(/^www\./,'');
const isNewsProxy=url=>{try{return new URL(url).hostname==='news.google.com';}catch{return false;}};
const matches=(url,host)=>{try{const h=sourceHost(url);return h===host||h.endsWith('.'+host);}catch{return false;}};
export async function searchSources(config,{fetcher=fetch,verify,now=new Date()}={}){
 const sources=normalizeSources(config.sources),year=new Date(now.getTime()+8*3600000).getUTCFullYear();
 const report={schemaVersion:1,configRevision:config.revision,startedAt:now.toISOString(),completedAt:null,sources:new Array(sources.length)};
 let cursor=0;
 async function run(){while(cursor<sources.length){const index=cursor++,s=sources[index],host=sourceHost(s.url),row={id:s.id,name:s.name,kind:s.kind,category:s.category,url:s.url,status:s.enabled?'searching':'disabled',checkedAt:null,searchQuery:null,results:[],providers:[],error:null};report.sources[index]=row;if(!s.enabled)continue;
  const q='site:'+host+' '+(s.query||(s.kind==='peer'?'(获奖 OR 入选 OR 荣誉 OR award)':(s.kind==='media'?'(机器人 OR 具身智能 OR AI OR 科技 OR 创业) ':'')+'(奖项 OR 榜单 OR 评选 OR 征集)'));row.searchQuery=q;
  const bing=new URL('https://www.bing.com/search');bing.search=new URLSearchParams({q,format:'rss',setmkt:'zh-CN'});
  const google=new URL('https://news.google.com/rss/search');google.search=new URLSearchParams({q,hl:'zh-CN',gl:'CN',ceid:'CN:zh-Hans'});
  let succeeded=false;
  for(const [name,url] of [['Bing RSS',bing.href],['Google News RSS',google.href]])try{
   const found=(await readFeed(url,fetcher,'',year-1)).filter(r=>(matches(r.url,host)||isNewsProxy(r.url)&&matches(r.publisherUrl,host))&&awardContext.test(r.title));succeeded=true;row.providers.push({name,status:'read',count:found.length});row.results=found.slice(0,5).map(r=>({...r,status:'研究线索',read:false,verification:isNewsProxy(r.url)?'订阅标记的来源匹配，原文尚未读取':'来源域名匹配，尚未读取正文'}));if(found.length)break;
  }catch(e){row.providers.push({name,status:'error',error:String(e.message)});}
  row.status=succeeded?'complete':'error';if(!succeeded)row.error=row.providers.map(p=>p.name+'：'+p.error).join('；');
  // Read at most one result per source. Directory ownership is not trusted award-rule ownership.
  const result=row.results.find(r=>matches(r.url,host));if(verify&&result)try{const body=await verify({url:result.url},null,fetcher,new Map());if(!matches(body.finalUrl||result.url,host))throw Error('跳转离开来源域名');result.url=body.finalUrl||result.url;result.read=true;result.verification='来源正文已读取；奖项主体及规则需归档核对';}catch(e){result.verification='正文未读取：'+String(e.message);}
  row.checkedAt=new Date().toISOString();
 }}
 await Promise.all(Array.from({length:Math.min(3,sources.length)},run));report.completedAt=new Date().toISOString();return report;
}
