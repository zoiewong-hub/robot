import {publicURL} from './worker-source-utils.mjs';
import {readFeed} from './keyword-search.mjs';

// These identities were checked independently. A venue or a publisher is not an organizer.
const directories=[
 {key:'wic',name:'世界互联网大会',match:/世界互联网大会|乌镇峰会/,hosts:['cn.wicinternet.org','www.wicinternet.org'],roots:['https://cn.wicinternet.org/node_163993.htm','https://cn.wicinternet.org/node_148759.htm'],relationship:'国际组织及活动体系；各评选独立建档，奖项内类别合并'},
 {key:'welian',name:'微链榜单目录',match:/微链|AI出海未来独角兽/i,hosts:['ecohub.welian.com'],roots:['https://ecohub.welian.com/apply','https://ecohub.welian.com/'],relationship:'榜单发布、组织及报名平台；新闻平台和发布会场另记'},
 {key:'caexpo',name:'中国—东盟博览会',match:/中国[—－–-]?东盟博览会|东博会/,hosts:['www.caexpo.org','caexpo.org'],roots:['https://www.caexpo.org/'],relationship:'出海榜2026届发布活动的承载平台；不能据此认定全部子活动由东博会主办'}
];
const relevant=/奖|榜单|评选|领军者|独角兽|卧龙图|实践案例/;
const application=/申报|征集|报名|规则|指南|条件|延期|更正|补充通知/;
const meetingOnly=/宣介会|说明会|采购|会务|合作伙伴征|赞助|展位/;
const host=url=>publicURL(url).hostname.toLowerCase();
function inDirectory(url,d){try{return d.hosts.includes(host(url));}catch{return false;}}
function programType(title,eventKey){
 if(eventKey==='wic'&&/青年领军者/.test(title))return {programKey:'wic-youth',targetCalendar:'personal',kind:'人才遴选'};
 if(eventKey==='wic'&&/杰出贡献奖/.test(title))return {programKey:'wic-contribution',targetCalendar:/个人(?:方向|奖|获奖者)/.test(title)?'research':'company',kind:'奖项（个人方向须另核公开入口）'};
 if(eventKey==='wic'&&/领先科技奖/.test(title))return {programKey:'wic-science',targetCalendar:'company',kind:'科技成果奖'};
 if(/实践案例/.test(title))return {targetCalendar:'research',kind:'案例展示，不直接算获奖'};
 if(/AI出海未来独角兽/i.test(title))return {programKey:'welian-ai-global',targetCalendar:'company',kind:'企业榜单'};
 return {targetCalendar:'research',kind:'目录线索，主体与公开申报入口需核实'};
}
export function extractEventLeads(title,text=''){
 const evidence=(title+' '+text).normalize('NFKC'),known=directories.filter(d=>d.match.test(evidence));
 if(/2026/.test(evidence)&&/AI出海未来独角兽/i.test(evidence)&&!known.some(d=>d.key==='caexpo'))known.push(directories.find(d=>d.key==='caexpo'));
 const found=new Map(known.map(d=>[d.name,d]));
 // Unknown event names become search tasks, never trusted organizer identities.
 for(const m of title.matchAll(/[^\s，。；：、“”"'<>]{3,32}(?:博览会|大会|峰会|论坛)/g)){
  const name=m[0].replace(/^.*(?:20\d{2}年?|在|参加|出席)/,'').replace(/^第[一二三四五六七八九十百\d]+届/,'');
  if(name.length<4||known.some(d=>d.match.test(name)))continue;
  found.set(name,{key:'unverified',name,roots:[],hosts:[],relationship:'仅从新闻提取的活动名，主办关系未核实'});
 }
 return [...found.values()].slice(0,3);
}
export function createEventResearcher({verify,fetcher=fetch,now=new Date(),maxPages=16}={}){
 const cache=new Map();let reads=0,searches=0;
 async function read(url,d){
  if(!inDirectory(url,d))throw Error('活动反查跳转离开已核实的官方域名');
  if(!cache.has(url)){
   if(!verify)throw Error('未配置正文读取');if(reads>=maxPages)throw Error('本次活动扩展达到读取限额，保留下次继续查询');reads++;
   cache.set(url,verify({url},null,fetcher,new Map()).then(body=>{if(!inDirectory(body.finalUrl||url,d))throw Error('活动反查跳转离开已核实的官方域名');return body;}));
  }
  return cache.get(url);
 }
 return async function follow(row,bodies=[]){
  const leads=new Map();for(const result of row.results)for(const d of extractEventLeads(result.title,bodies.find(b=>b.url===result.url)?.text||''))leads.set(d.key==='unverified'?d.name:d.key,d);
  if(!leads.size)return;
  row.eventResearch=[];
  for(const d of [...leads.values()].slice(0,3)){
   const task={name:d.name,relationship:d.relationship,queries:[d.name+' 奖项设置 申报规则',d.name+' 征集 截止 延期',d.name+' 获奖名单 发布'],status:'正在反查',pages:[],programs:[],errors:[]};row.eventResearch.push(task);
   if(d.key==='unverified'){
    task.status='活动线索，尚未核实官方主办方';task.searchResults=[];
    if(searches<3){searches++;const url=new URL('https://www.bing.com/search');url.search=new URLSearchParams({q:task.queries[0],format:'rss',setmkt:'zh-CN'});try{task.searchResults=(await readFeed(url,fetcher,'',now.getUTCFullYear()-1)).filter(r=>r.title.includes(d.name)).slice(0,3);}catch(e){task.errors.push(String(e.message));}}
    continue;
   }
   const queue=d.roots.map(url=>({url,title:d.name+'官方活动目录',depth:0})),seen=new Set();
   while(queue.length&&seen.size<8){
    const item=queue.shift();if(seen.has(item.url))continue;seen.add(item.url);
    try{
     const body=await read(item.url,d),url=body.finalUrl||item.url;task.pages.push({url,title:item.title,status:'正文已读取'});
     if(item.depth&&relevant.test(item.title)&&!meetingOnly.test(item.title)){
      const result={title:item.title,url,read:true,status:'主办方资料',verification:'已核实活动目录追查；官方正文已读取',organizerEvent:d.name,evidenceRole:'organizer',...programType(item.title,d.key)};
      if(!row.results.some(r=>r.url===url))row.results.push(result);task.programs.push({name:item.title,url,...programType(item.title,d.key)});
     }
     if(item.depth>=2)continue;
     const links=(body.links||[]).filter(l=>inDirectory(l.url,d)&&relevant.test(l.title)&&!meetingOnly.test(l.title)).sort((a,b)=>Number(application.test(b.title))-Number(application.test(a.title)));
     for(const link of links.slice(0,8))if(!seen.has(link.url)&&!queue.some(x=>x.url===link.url))queue.push({...link,depth:item.depth+1});
    }catch(e){task.errors.push(item.url+'：'+String(e.message));task.pages.push({url:item.url,title:item.title,status:'未读取'});}
   }
   task.status=task.pages.some(p=>p.status==='正文已读取')?(task.errors.length?'目录已追查，部分页面未读取':'官方目录已追查'):'官方页面未读取';
  }
 };
}
