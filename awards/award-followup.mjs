import {extractDeadline, readFeed} from './keyword-search.mjs';
import {publicURL} from './worker-source-utils.mjs';
import {isExcludedAward, sourceMatchesAwardScope} from './research-policy.mjs';

export function onOfficialHost(url, hosts) {
 try {
  const host = publicURL(url).hostname.replace(/^www\./, '');
  return hosts.some(h => host === h || host.endsWith('.' + h));
 } catch { return false; }
}

export function createAwardFollowup({verify, fetcher, year}) {
 const searched = new Map();
 let remaining = 8;
 return async (award, hosts, originalUrl, fallbackHost) => {
  const identity = award.dateIdentity || award.name;
  const domains = hosts.length ? hosts : fallbackHost ? [fallbackHost] : [];
  const terms = '"' + identity.replaceAll('"', '') + '" (申报 OR 征集 OR 截止 OR 延期 OR 发布)';
  const query = domains.length ? 'site:' + domains[0] + ' ' + terms : terms;
  const key = query + '|' + domains.join(',');
  if (searched.has(key)) return searched.get(key);
  if (!verify || remaining <= 0) return {query, status:'待继续查询', matches:[]};
  remaining--;
  const matches = [];
  let succeeded = false;
  for (const endpoint of ['https://www.bing.com/search', 'https://news.google.com/rss/search']) {
   const url = new URL(endpoint);
   url.search = new URLSearchParams({q:query, format:'rss', hl:'zh-CN', gl:'CN'});
   try {
    const results = await readFeed(url, fetcher, '', year - 1);
    succeeded = true;
    for (const hit of results.filter(hit => hit.title.normalize('NFKC').replace(/\s/g,'').toLowerCase().includes(identity.normalize('NFKC').replace(/\s/g,'').toLowerCase())).slice(0,4)) {
     if (!matches.some(m => m.url === hit.url)) matches.push({title:hit.title,url:hit.url});
    }
    if (matches.some(hit => onOfficialHost(hit.url, domains))) break;
   } catch {}
  }
  const confirmed = [];
  for (const hit of matches.filter(hit => hit.url !== originalUrl && onOfficialHost(hit.url, domains)).slice(0,3)) {
   try {
    const body = await verify({url:hit.url}, null, fetcher, new Map());
    const target = body.finalUrl || hit.url;
    if (!onOfficialHost(target, domains) || !sourceMatchesAwardScope(award,body.text,hit.title)) continue;
    if (!hosts.length && !/(?:由.{1,40}(?:主办|发起)|本次评选|本届评选|我们.{0,12}征集)/.test(body.text)) continue;
    if (isExcludedAward({name:identity,eligibility:body.text})) continue;
    const date = extractDeadline(body.text, identity, year);
    if(date) confirmed.push({date:date.date,url:target});
   } catch {}
  }
  const dates = [...new Set(confirmed.map(item => item.date))];
  const result = {query,matches,status:dates.length===1?'复查找到明确截止日':dates.length>1?'复查发现日期冲突':succeeded?'复查未找到可核实的截止日':'搜索来源暂未读到',...(dates.length===1?{confirmed:confirmed[0]}:{})};
  searched.set(key,result);
  return result;
 };
}
