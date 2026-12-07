// A title-scoped notice can omit the year in its body. A news date alone is never a deadline.
export function extractNoticeDeadline(text,identity,year){
 const head=String(text).slice(0,400),title=head.match(/关于(20\d{2})年度?([^。\n]{3,120}?)(?:提名|申报|征集|报名)[^。\n]{0,35}?(?:通知|公告)/);
 if(!title||!title[2].includes(identity)||+title[1]<year||+title[1]>year+1)return null;
 const published=text.match(/(?:发布日期|发布时间|发布于)[：:\s]*(20\d{2})[年./-](\d{1,2})[月./-](\d{1,2})/);
 const y=+title[1],found=[];
 const rx=/(?:提名|申报|征集|报名|系统填报)[^。；\n]{0,35}?(?:截止|截至|填报时间)[^。；\n\d]{0,25}(?:(20\d{2})年)?(\d{1,2})月(\d{1,2})日(?:\s*(\d{1,2})[:：](\d{2}))?/g;
 for(const m of text.matchAll(rx)){
  const context=text.slice(Math.max(text.lastIndexOf('。',m.index-1)+1,text.lastIndexOf('\n',m.index-1)+1),m.index+m[0].length);
  if(/纸质|寄送|邮寄|校内|院内|本校|本院/.test(context)||/往届|历史|另一奖|其他奖/.test(context))continue;
  const date=new Date(Date.UTC(+(m[1]||y),+m[2]-1,+m[3]));
  if(date.getUTCFullYear()!==+(m[1]||y)||date.getUTCMonth()!==+m[2]-1||date.getUTCDate()!==+m[3]||date.getUTCFullYear()!==y)continue;
  if(m[4]&&(+m[4]>23||+m[5]>59))continue;
  found.push({date:date.toISOString().slice(0,10),time:m[4]?m[4].padStart(2,'0')+':'+m[5]:null,quote:context.slice(-180),amended:/延期|延长|更正|调整/.test(title[0])&&/延期|延长|更正|调整/.test(context),publishedAt:published?published[1]+'-'+published[2].padStart(2,'0')+'-'+published[3].padStart(2,'0'):null});
 }
 return new Set(found.map(x=>x.date)).size===1?found[0]:null;
}
export function extractSectionDeadline(text,identity,year){
 const compact=s=>s.normalize('NFKC').replace(/[\s\p{P}]/gu,'');
 if(!identity||!compact(text).includes(compact(identity))||/榜单申报入口/.test(text))return null;
 // This fallback is for a single award's application page, never a multi-award directory.
 const title=text.match(/20\d{2}年?[^。\n]{0,100}?(?:申报|征集)/);
 if(!title||!compact(title[0]).includes(compact(identity)))return null;
 const section=text.match(/申报时间\s*[:：]?\s*即日起\s*[—–\-至到]\s*(20\d{2})年(\d{1,2})月(\d{1,2})日/);
 const span=text.match(/申报时间\s*[:：]?\s*(20\d{2})年\d{1,2}月\d{1,2}日\s*[—–\-至到]\s*(?:(20\d{2})年)?(\d{1,2})月(\d{1,2})日/);
 const range=span?[span[0],span[2]||span[1],span[3],span[4]]:null;
 const explicit=[...text.matchAll(/申报截止(?:日期)?\s*[:：为]?\s*(20\d{2})年(\d{1,2})月(\d{1,2})日/g)];
 const dates=[...explicit,...(section?[section]:[]),...(range?[range]:[])].filter(m=>+m[1]>=year&&+m[1]<=year+1).map(m=>{const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));return d.getUTCFullYear()===+m[1]&&d.getUTCMonth()===+m[2]-1&&d.getUTCDate()===+m[3]?{date:d.toISOString().slice(0,10),quote:m[0]}:null;}).filter(Boolean);
 return new Set(dates.map(d=>d.date)).size===1?dates[0]:null;
}
