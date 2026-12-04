import http from 'node:http';
import fs from 'node:fs/promises';
import worker,{scan,settings} from './dist/server/index.js';
import {nextWeeklyRun} from './scheduler.mjs';
const stateFile=new URL('.local-state.json',import.meta.url);
let record=null;try{record=JSON.parse(await fs.readFile(stateFile,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
let writing=Promise.resolve();
const env={BUCKET:{async get(){return record?{etag:record.etag,json:async()=>JSON.parse(record.body)}:null;},put(k,body,options){const task=writing.then(async()=>{if(options.onlyIf?.etagMatches&&options.onlyIf.etagMatches!==record?.etag)return null;if(options.onlyIf?.etagDoesNotMatch==='*'&&record)return null;const next={etag:crypto.randomUUID(),body};await fs.writeFile(new URL('.local-state.tmp',import.meta.url),JSON.stringify(next));await fs.rename(new URL('.local-state.tmp',import.meta.url),stateFile);record=next;return {etag:record.etag};});writing=task.catch(()=>{});return task;}}};
let running=false;
async function crawl(){if(running)return;running=true;try{let offset=0;do{const r=await scan(env,{offset,limit:4});offset=r.nextOffset;console.log('官方来源检查：'+r.report.map(x=>x.status).join('、'));}while(offset!==null);}catch(e){console.error('本次检查未完成：'+e.message);}finally{running=false;}}
let timer;
function schedule(){const next=nextWeeklyRun();console.log('下次官方页面检查：'+next.toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})+' 北京时间');timer=setTimeout(async()=>{await crawl();schedule();},next.getTime()-Date.now());}
const server=http.createServer(async(req,res)=>{try{let size=0;const chunks=[];for await(const c of req){size+=c.length;if(size>1500000){res.writeHead(413);res.end('请求过大');return;}chunks.push(c);}const body=Buffer.concat(chunks);const response=await worker.fetch(new Request('http://127.0.0.1:8765'+req.url,{method:req.method,headers:req.headers,...(body.length?{body}:{} )}),env,{});res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));}catch(e){res.writeHead(500);res.end(e.message);}});
server.listen(8765,'127.0.0.1',async()=>{const r=await worker.fetch(new Request('http://127.0.0.1:8765/api/state'),env);const state=await r.json();await settings(env,{baseRevision:state.revision,settings:{cadence:'每周一 09:00，仅本地服务运行期间检查官方页面',timezone:'Asia/Shanghai',scheduleEnabled:true}});console.log('日历已启动：http://127.0.0.1:8765');schedule();});
function stop(){clearTimeout(timer);server.close(()=>process.exit(0));}process.on('SIGINT',stop);process.on('SIGTERM',stop);
