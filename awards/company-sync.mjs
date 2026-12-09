import {validCompanyResearchName} from './company-programs.mjs';
import {createCompanyCalendar} from './company-calendar.mjs';
import {extractDeadline,applyRecordedDeadlines} from './keyword-search.mjs';
import {publicURL} from './worker-source-utils.mjs';
import {OFFICIAL_DOMAINS} from './official-domains.mjs';
import {isExcludedAward,filterApplicationCalendar,exclusionReason,sourceMatchesAwardScope} from './research-policy.mjs';
import {createAwardFollowup} from './award-followup.mjs';
import {iyiouRankingName} from './iyiou-ranking.mjs';
const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s“”「」《》·—:：]/g,'');
const keys={'wise-enterprises':/wise(?:20\d{2})?(?:商业之王)?(?:年度企业|系列年度名册)|wise(?:20\d{2})?.*具身智能先锋企业/,'sra-company':/深圳(?:市)?机器人年度评选/,'fortune-tech50':/财富.*(?:中国)?科技50强/,c114:/c114.*硬核|硬核.*c114/,ofweek:/ofweek.*机器人.*评选|维科杯.*机器人.*评选/,leaderobot:/(?:第七届|2026).*leaderobot.*机器人行业评选|leaderobot.*2026.*机器人行业评选/,netease:/网易.*未来大奖/,qbit:/人工智能年度榜单|人工智能年度评选|年度ai表彰/,wipo:/wipoglobalawards|产权组织.*全球奖/,reddot:/reddot|红点.*设计奖/,ces:/ces.*(?:创新奖|innovationawards)/,ifprofessional:/ifdesignaward|if.*专业.*设计奖/,sail:/sail.*(?:award|奖|之星)/,venture50:/venture50/,cyzone100:/创业邦100|创业邦.*未来独角兽/,ggrobot:/高工.*金球奖/,forbesintelligent:/福布斯.*人机共生.*评选/,chinaai100:/chinaai100|中国ai百强/};
function matchProgram(title,source,known){const text=norm(title);if(source.id==='c114'&&/硬核/.test(text))return known.get('c114');for(const [id,re] of Object.entries({...keys,'wic-contribution':/世界互联网大会.*杰出贡献奖/,'wic-science':/世界互联网大会.*领先科技奖/,'welian-ai-global':/(?:中国)?ai出海未来独角兽企业top100/,capek:/恰佩克|capek/,gbai:/湾区.*科创百强/,inai:/internationalaiawards/,tsinghuakc:/清华.*科创杯/,tsinghuapresident:/清华.*校长杯/,'women-tsinghua-doctor':/清华.*博士.*博士后.*创新创业/})){if(id==='qbit'&&source.id!=='qbit'&&!source.url.includes('qbitai.com')&&!/量子位/.test(title))continue;if(id==='ggrobot'&&(/储能|锂电|光伏|汽车|电池/.test(text)||!/工业具身|工业机器人|机器人金球奖|高工机器人/.test(text)||/人形机器人年会/.test(text)&&!/工业具身/.test(text)))continue;if(re.test(text))return known.get(id)||[...known.values()].find(a=>a.programKey===id);}return null;}
function candidateTitle(title,source){
 const s=String(title).normalize('NFKC').split(/\s+-\s+/)[0].replace(/^[【［][^】］]+[】］]/,'').trim();
 if(!validCompanyResearchName(s))return null;
 if(/人物|领袖|Under\s*\d|博士|论文|奖学金|MVP|逆水寒|湘超|厨|米其林|分析师|投资人|投资机构|500强|上市公司|城市奖|评测|基准|RoboDojo|(?:模型|科研).*(?:登顶|第一|榜单)/i.test(s))return null;
 if(source.kind==='peer'){const won=s.match(/(?:获(?:得|评|颁)?|荣膺)(?:20\d{2}年?)?([^。！？]{4,65}?(?:奖|企业TOP\d+|企业\d+强))(?:[，。！]|$)/i);if(won)return won[1].replace(/20\d{2}年?/g,'').trim();}
 if(/不到\d+小时|今年最值得|倒计时/.test(s)||!/企业|产品|解决方案|应用|技术|创业公司/.test(s)||!/具身|机器人|人工智能|AI|科创|科技|智能制造/i.test(s))return null;
 let name=s.replace(/^(?:欢迎申报[！!：:|｜]?|申报倒计时[！!：:|｜]?|重磅[！!：:|｜]?)/,'').replace(/(?:申报|征集|报名|评选结果|获奖名单|榜单发布|榜单揭晓|正式启动|重磅发布|正式开启).*$/,'').trim();
 if(!/奖|榜单|评选|百强|TOP\s*\d|\d+强/i.test(name))return null;
 name=name.replace(/20\d{2}年?/g,'').replace(/[“”「」《》"']/g,'').trim();const parent=name.match(/^(.{6,65}?(?:榜单|评选|TOP\s*\d+|\d+强|奖))/i);if(parent)name=parent[1].trim();return name.length>=6&&name.length<=70?name:null;
}
function idFor(text){let h=2166136261;for(const c of text){h^=c.codePointAt(0);h=Math.imul(h,16777619);}return 'discovered-'+(h>>>0).toString(16);}
function inHost(raw,host){try{const h=publicURL(raw).hostname.replace(/^www\./,'');return h===host||h.endsWith('.'+host);}catch{return false;}}
export async function syncCompanyResearch(state,report,{verify,keywordReport,now=new Date(),fetcher=fetch}={}){
 const data=state.data,ledger=structuredClone(data.companyResearch||{programs:[],phases:[],evidence:[]}),currentCalendar=createCompanyCalendar(data),currentPhases=currentCalendar.phases,known=new Map(currentCalendar.awards.filter(a=>!a.history).map(a=>[a.id,a]));
 const programs=new Map(ledger.programs.filter(p=>validCompanyResearchName(p.name)).map(p=>[p.id,p])),evidence=new Map(ledger.evidence.map(e=>[e.award+'|'+e.url,e]));
 const summary={added:0,matched:0,updatedDates:0,ignored:0,at:now.toISOString()};let budget=8;
 const sources=[...(report.sources||[])];
 const year=new Date(now.getTime()+8*3600000).getUTCFullYear();
 const followAward=createAwardFollowup({verify,fetcher,year});
 for(const keyword of keywordReport?.keywords||[]){if(!['company','both'].includes(keyword.calendar))continue;for(const r of keyword.results||[]){try{const u=publicURL(r.publisherUrl||r.url);sources.push({id:'keyword-'+keyword.id,kind:'keyword',name:'关键词：'+keyword.query,url:u.origin,results:[r]});}catch{}}}
 for(const source of sources)for(const result of source.results||[]){
  delete result.calendarSync;
  if(isExcludedAward({name:result.title})){result.calendarSync={calendar:'company',status:'不纳入申报日历',reason:exclusionReason({name:result.title})};summary.ignored++;continue;}
  if(['personal','research'].includes(result.targetCalendar)||/宣介会|说明会|会务.*报名/.test(result.title)){result.calendarSync={calendar:'company',status:'保留研究记录',reason:'个人遴选、案例展示或会议报名与公司奖项分别核查；不直接作为企业奖入表。'};summary.ignored++;continue;}
  if(/(?:创始人|联合创始人|首席科学家|科学家|教授|博士|CEO|CTO|董事长|总经理).{0,35}(?:荣膺|获|入选|当选)|人物奖|个人奖|机器人产业新生代领袖奖|创业新锐|企业家奖|青年创新奖|青年五四/i.test(result.title)){summary.ignored++;continue;}let p=iyiouRankingName.test(result.title)?[...known.values()].find(a=>a.programKey==='iyiou-embodied-top100'):matchProgram(result.title,source,known);if(!p){const name=candidateTitle(result.title,source);if(!name){summary.ignored++;continue;}
   const id=idFor(norm(name));p=[...known.values()].find(a=>norm(a.name)===norm(name))||programs.get(id);if(!p&&source.kind==='peer'){result.calendarSync={calendar:'company',status:'待反查主办方',reason:'同行获奖报道只证明该企业获选；先核对正式奖名、主办方和自主申报路径，再列入日历。'};result.followUp={name,queries:[name+' 主办方 奖项设置',name+' 申报 条件 费用']};summary.ignored++;continue;}if(!p){p={id,name,short:name,organizer:'检索来源：'+source.name+'；举办机构以原始公告为准',subject:'企业评选／研究候选',history:false,researchCandidate:true,catalogueCategory:'企业评选资料线索',category:'企业评选资料线索',overview:['从'+source.name+'的企业评选资料中发现“'+name+'”。该记录进入全年规划总览，原始链接保留于下方；仅凭标题不认定已满足参选条件。'],eligibility:'资料指向企业、产品或技术项目；具体主体、地区与成果门槛须查看原始规则。',window:'原始资料尚未提取可靠申报日期；日历不虚构申报区间。',fee:'检索资料未载完整费用；报价核实前不作免费认定。',materials:'先从原始公告取得当届申请表，再按企业、产品或应用类别整理证明。',participation:['打开下方来源，按当届正式通知的渠道参与。'],subcategories:['企业、产品或技术方向，正式类别以原始规则为准。'],selectionFacts:['自动发现的研究候选，与已有完整规则的奖项分开标记。'],reference:{},sources:[['发现来源：'+source.name,result.url]],planMonths:[],evidenceDate:now.toISOString().slice(0,10)};programs.set(id,p);summary.added++;}}
  result.calendarSync={calendar:'company',award:p.id,name:p.name,status:p.researchCandidate?'研究候选已入表':'已同步公司日历'};summary.matched++;
  evidence.set(p.id+'|'+result.url,{award:p.id,url:result.url,publisher:source.name,title:result.title,at:report.completedAt||summary.at});
  const official=OFFICIAL_DOMAINS[p.programKey||p.id]||[],isOfficial=official.some(h=>inHost(result.url,h));
  const host=new URL(isOfficial?result.url:source.url).hostname.replace(/^www\./,'');
  const phases=[...currentPhases,...ledger.phases];
  const hasDate=phases.some(x=>x.award===p.id&&x.stage==='submit'&&Number(x.end?.slice(0,4))>=year&&x.dateRole!=='opening');
  let direct;
  if(verify&&budget>0&&(p.researchCandidate||isOfficial)&&inHost(result.url,host)){
   budget--;
   try{
    const body=await verify({url:result.url},null,fetcher,new Map()),url=body.finalUrl||result.url;
    if(inHost(url,host)&&sourceMatchesAwardScope(p,body.text,result.title)&&(!p.researchCandidate||/(?:申报|报名|申请|征集)/.test(result.title))){
     const found=extractDeadline(body.text,p.dateIdentity||p.short||p.name,year);
     if(found)direct={date:found.date,url};
    }
   }catch(e){result.calendarSync.readError=String(e.message);}
  }
  let second;
  if(!hasDate&&(p.researchCandidate||official.length)&&(source.kind!=='peer'||isOfficial||p.programKey)){
   second=await followAward(p,official,result.url,source.kind==='keyword'?null:host);
   result.followUp=second;
   if(!direct)result.calendarSync.dateNote=second.status;
  }
  const found=second?.confirmed||direct;
  if(!found||second?.status==='复查发现日期冲突')continue;
  const conflict=(direct&&direct.date!==found.date&&direct.date.slice(0,4)===found.date.slice(0,4))||phases.some(x=>x.award===p.id&&x.stage==='submit'&&x.precision==='day'&&x.dateRole!=='opening'&&x.end?.startsWith(found.date.slice(0,4))&&x.end!==found.date);
  if(conflict){result.calendarSync.dateNote='同届日期有冲突，保留原记录';continue;}
  if(!phases.some(x=>x.award===p.id&&x.stage==='submit'&&x.end===found.date&&x.dateRole!=='opening')){
   ledger.phases.push({id:'research-'+p.id+'-submit-'+found.date,award:p.id,stage:'submit',precision:'day',start:found.date,end:found.date,label:'原文明确的申报截止日',source:found.url});
   if(p.researchCandidate)p.window='原始资料写明申报截止：'+found.date+'。';
   evidence.set(p.id+'|'+found.url,{award:p.id,url:found.url,publisher:source.name,title:'申报截止日原文',at:summary.at});
   summary.updatedDates++;
  }
 }
 ledger.programs=[...programs.values()].filter(p=>!isExcludedAward(p));ledger.phases=ledger.phases.slice(-160);ledger.evidence=[...evidence.values()].slice(-300);ledger.lastSync=summary;
 data.companyResearch=ledger;data.companyCalendar=createCompanyCalendar(data);filterApplicationCalendar(data.companyCalendar);applyRecordedDeadlines(state);
 const visible=new Set(data.companyCalendar.awards.map(a=>a.id));
 for(const source of sources)for(const result of source.results||[]){
  const mark=result.calendarSync;if(!mark?.award||visible.has(mark.award))continue;
  delete mark.award;mark.status='待核日程';mark.reason='缺少可核实的日程，保留在查询结果中。';
 }
 summary.programs=new Set(sources.flatMap(s=>s.results||[]).map(r=>r.calendarSync?.award).filter(Boolean)).size;summary.totalCandidates=data.companyCalendar.awards.filter(a=>!a.history).length;report.calendarSync=summary;if(keywordReport)keywordReport.calendarSync=summary;state.updatedAt=now.toISOString();return summary;
}
