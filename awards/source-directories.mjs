import {publicURL} from './worker-source-utils.mjs';
export function directoryURL(source){const u=publicURL(source.url);return u.hostname.replace(/^www\./,'')==='fortunechina.com'?'https://www.fortunechina.com/rankings/node_13102.htm':u.href;}
export async function readDirectory(source,verify,fetcher){
 const url=directoryURL(source);if(!url||!verify||source.kind==='peer')return [];
 const cache=new Map(),body=await verify({url},null,fetcher,cache),host=publicURL(url).hostname.replace(/^www\./,'');
 if(publicURL(body.finalUrl||url).hostname.replace(/^www\./,'')!==host)throw Error('目录跳转离开来源域名');
 const sameHost=l=>{try{return publicURL(l.url).hostname.replace(/^www\./,'')===host;}catch{return false;}};
 let links=(body.links||[]).filter(sameHost);
 const directories=links.filter(l=>/^(?:榜单|年度评选|奖项|榜单申报入口|申报入口|评选活动)$/.test(l.title)&&l.url!==url).slice(0,2);
 for(const directory of directories)try{const child=await verify({url:directory.url},null,fetcher,cache);if(sameHost({url:child.finalUrl||directory.url}))links.push(...(child.links||[]).filter(sameHost));}catch{}
 return [...new Map(links.filter(l=>/申报|征集|报名|延期|提名/.test(l.title)&&/奖|榜|评选|\d+强|\d+位|商界女性|TOP\s*\d+/i.test(l.title)).map(l=>[l.url,l])).values()].slice(0,10).map(l=>({...l,status:'研究线索',read:false,verification:'官方栏目发现的申报页，等待正文提取',discoveredVia:url}));
}
