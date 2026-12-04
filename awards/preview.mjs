import http from 'node:http';
import fs from 'node:fs/promises';
import worker from './dist/server/index.js';
let record=null;
const env={BUCKET:{async get(){return record?{etag:record.etag,json:async()=>JSON.parse(record.body)}:null;},async put(k,body,options){if(options.onlyIf?.etagMatches&&options.onlyIf.etagMatches!==record?.etag)return null;record={etag:crypto.randomUUID(),body};return {etag:record.etag};}}};
const server=http.createServer(async(req,res)=>{try{const chunks=[];for await(const c of req)chunks.push(c);const body=Buffer.concat(chunks);const r=await worker.fetch(new Request('http://127.0.0.1:8765'+req.url,{method:req.method,headers:req.headers,...(body.length?{body}:{} )}),env,{});res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));}catch(e){res.writeHead(500);res.end(e.message);}});
server.listen(8765,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:8765'));
