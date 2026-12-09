import {ACTIVE_PROJECT} from './keyword-config.mjs';

const storageKey = 'award-calendar-requests:' + (ACTIVE_PROJECT || 'all');
const files = {
 keywords: ['search-config.json', 'keyword-results.json'],
 sources: ['research-sources.json', 'research-results.json']
};
let requests = {};
const draftChecks = [];
try { requests = JSON.parse(sessionStorage.getItem(storageKey)) || {}; } catch {}

function storeRequests() {
 try { sessionStorage.setItem(storageKey, JSON.stringify(requests)); } catch {}
}

const isRecent = request => Date.now() - request.started < 30 * 60 * 1000;

export function trackCalendarRequest(kind, requestId) {
 requests[kind] = {id: requestId, started: Date.now()};
 storeRequests();
}

export function registerCalendarDraftCheck(check) {
 draftChecks.push(check);
}

async function read(file) {
 const url = new URL(file, location.href);
 url.searchParams.set('refresh', String(Date.now()));
 const response = await fetch(url, {cache:'no-store', signal:AbortSignal.timeout(10000)});
 if (!response.ok) throw new Error('HTTP ' + response.status);
 return response.json();
}

const button = document.querySelector('#refresh-calendar');
const status = document.querySelector('#calendar-refresh-status');
button?.addEventListener('click', async () => {
 if (draftChecks.some(check => check())) {
  status.textContent = '请先保存当前修改，再刷新日历。';
  return;
 }
 const waiting = Object.entries(requests).filter(([kind, request]) =>
  Object.hasOwn(files, kind) && isRecent(request));
 const until = Date.now() + 8 * 60 * 1000;
 let edited = false;
 const onEdit = () => { edited = true; };
 document.addEventListener('input', onEdit);
 document.addEventListener('submit', onEdit);
 button.disabled = true;
 status.textContent = '正在检查日历更新…';
 try {
  do {
   const calendar = await read('calendar-state.json');
   if (ACTIVE_PROJECT && calendar.project?.id !== ACTIVE_PROJECT) throw new Error('日历项目不一致');
   const stages = await Promise.all(waiting.map(async ([kind, request]) => {
    const [config, report] = await Promise.all(files[kind].map(read));
    const confirmed = config.lastRequestId === request.id;
    const checked = Date.parse(report.completedAt);
    const published = Math.max(Date.parse(calendar.updatedAt) || 0, Date.parse(calendar.sourceCheckedAt) || 0);
    return {confirmed, ready:confirmed && report.configRevision === config.revision && checked <= published};
   }));
   if (stages.every(stage => stage.ready)) {
    for (const [kind, request] of waiting) if (requests[kind]?.id === request.id) delete requests[kind];
    storeRequests();
    if (edited || draftChecks.some(check => check()) || Object.values(requests).some(isRecent)) {
     status.textContent = '日历已更新。完成当前编辑后，可再次点击「刷新日历」。';
     return;
    }
    const url = new URL('./', location.href);
    url.searchParams.set('refresh', String(Date.now()));
    status.textContent = '正在打开最新日历…';
    location.assign(url);
    return;
   }
   status.textContent = stages.some(stage => !stage.confirmed)
    ? '等待保存确认。请在已打开的确认页点击 Create。'
    : '配置已保存，正在等待查询和新版日历发布。';
   await new Promise(resolve => setTimeout(resolve, 6000));
  } while (Date.now() < until);
  status.textContent = '新版日历暂未发布，可稍后再次刷新。';
 } catch {
  status.textContent = '暂时无法读取日历更新，请重试。';
 } finally {
  document.removeEventListener('input', onEdit);
  document.removeEventListener('submit', onEdit);
  button.disabled = false;
 }
});
