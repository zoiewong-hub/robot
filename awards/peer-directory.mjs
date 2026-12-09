import directory from './peer-directory.json' with {type:'json'};
import {normalizeSources} from './research-config.mjs';
export const PEER_IMPORT='embodied-companies-2026-12-09';
export {directory as peerDirectory};
const hostname=url=>new URL(url).hostname.toLowerCase().replace(/^www\./,'');
export function importPeerDirectory(config,{now=new Date()}={}){
 if((config.importedCatalogues||[]).includes(PEER_IMPORT))return config;
 const sources=normalizeSources(config.sources),pending=[];
 for(const e of directory){
  const hosts=new Set([hostname(e.url),...e.hostAliases.map(h=>h.replace(/^www\./,''))]);
  if(sources.some(s=>s.kind==='peer'&&(hosts.has(hostname(s.url))||s.name===e.name)))continue;
  if(sources.length>=60){pending.push({name:e.name,url:e.url});continue;}
  const {hostAliases,evidenceUrl,verifiedAt,...source}=e;sources.push({...source,enabled:true});
 }
 return {...config,sources:normalizeSources(sources),revision:config.revision+1,updatedAt:now.toISOString(),importedCatalogues:[...(config.importedCatalogues||[]),PEER_IMPORT],catalogueImport:{id:PEER_IMPORT,at:now.toISOString(),requested:directory.length,pending}};
}
