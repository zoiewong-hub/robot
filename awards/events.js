(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  let catalogue = JSON.parse($('#catalogue').textContent);
  const today = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
  const currentYear = Number(today.slice(0, 4));
  const currentMonth = Number(today.slice(5, 7));
  const params = new URLSearchParams(location.search);
  const requestedYear = Number(params.get('year'));
  let year = requestedYear >= 2020 && requestedYear <= 2100 ? requestedYear : currentYear;
  let selected = params.get('event');
  let visible = [];
  const classes = {'展会':'exhibition','大会论坛':'conference','学术会议':'academic','开发者活动':'developer','行业交流':'exchange'};
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const dateLabel = event => event.start === event.end ? event.start.replaceAll('-', '.') : event.start.replaceAll('-', '.') + ' — ' + event.end.replaceAll('-', '.');
  const eventState = event => event.end < today ? '已结束' : event.start > today ? '即将举行' : '进行中';

  function syncURL() {
    const url = new URL(location.href);
    url.searchParams.set('year', year);
    if (selected) url.searchParams.set('event', selected);
    else url.searchParams.delete('event');
    url.searchParams.set('layout', $('#layout').value);
    history.replaceState(null, '', url);
  }

  function populateCities() {
    const selectedCity = $('#city').value;
    const cities = [...new Set(catalogue.events.map(event => event.city))].sort((a,b) => a.localeCompare(b, 'zh-CN'));
    $('#city').replaceChildren(new Option('全部城市', ''), ...cities.map(city => new Option(city, city)));
    if (cities.includes(selectedCity)) $('#city').value = selectedCity;
  }

  function matches(event) {
    const start = `${year}-01-01`, end = `${year}-12-31`;
    if (event.end < start || event.start > end) return false;
    if (!$('#sessions').checked && event.parent) return false;
    if ($('#region').value && event.region !== $('#region').value) return false;
    if ($('#city').value && event.city !== $('#city').value) return false;
    if ($('#type').value && !(event.forms||[event.type]).includes($('#type').value)) return false;
    if ($('#topic').value && !(event.topics||[]).includes($('#topic').value)) return false;
    if ($('#upcoming').checked && event.end < today) return false;
    if ($('#month').value) {
      const month = Number($('#month').value);
      const monthStart = `${year}-${String(month).padStart(2,'0')}-01`;
      const monthEnd = `${year}-${String(month).padStart(2,'0')}-${new Date(Date.UTC(year,month,0)).getUTCDate()}`;
      if (event.end < monthStart || event.start > monthEnd) return false;
    }
    const query = $('#search').value.trim().toLocaleLowerCase();
    return !query || [event.name,event.city,event.venue,event.organizer,event.summary,...(event.programs || [])].join(' ').toLocaleLowerCase().includes(query);
  }

  function renderMonth(month) {
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const prefix = year + '-' + String(month).padStart(2, '0');
    const start = prefix + '-01', end = prefix + '-' + days;
    const segments = visible.filter(event => event.start <= end && event.end >= start)
      .map(event => ({
        event,
        first: event.start < start ? 1 : Number(event.start.slice(8, 10)),
        last: event.end > end ? days : Number(event.end.slice(8, 10))
      })).sort((a,b) => a.first - b.first || b.last - a.last);
    const laneEnds = [];
    const group = make('section', 'month-row');
    group.dataset.month = month;
    group.setAttribute('aria-label', month + '月活动');
    const label = make('span', 'month-name', month + '月');
    if (year === currentYear && month === currentMonth) {
      group.dataset.current = 'true';
      label.classList.add('current');
      label.setAttribute('aria-current', 'date');
    }
    const track = make('div', 'month-track');
    const unavailable = make('span', 'unavailable-days');
    unavailable.style.width = (31 - days) / 31 * 100 + '%';
    unavailable.setAttribute('aria-label', '该月没有这些日期');
    track.append(unavailable);
    if (year === currentYear && month === currentMonth) {
      const marker = make('span', 'today-marker');
      marker.style.left = (Number(today.slice(8, 10))-1) / 31 * 100 + '%';
      track.append(marker);
    }
    for (const segment of segments) {
      let lane = laneEnds.findIndex(last => last < segment.first);
      if (lane === -1) lane = laneEnds.length;
      laneEnds[lane] = segment.last;
      const event = segment.event;
      const button = make('button', 'event-row ' + classes[event.type] + (event.parent ? ' child' : ''));
      button.type = 'button';
      button.dataset.event = event.id;
      button.dataset.firstDay = segment.first;
      button.dataset.lastDay = segment.last;
      button.dataset.lane = lane;
      button.setAttribute('aria-label', event.name + '，' + dateLabel(event) + '，' + event.city);
      button.title = event.name + ' · ' + dateLabel(event) + ' · ' + event.city;
      button.style.left = (segment.first-1) / 31 * 100 + '%';
      button.style.width = (segment.last-segment.first+1) / 31 * 100 + '%';
      button.style.top = (6 + lane * 30) + 'px';
      button.append(make('span', '', event.name));
      button.addEventListener('click', () => selectEvent(event.id));
      track.append(button);
    }
    track.style.height = Math.max(40, laneEnds.length * 30 + 12) + 'px';
    group.append(label, track);
    return group;
  }

  function selectEvent(id, scroll = false) {
    const event = catalogue.events.find(event => event.id === id);
    if (!event) return;
    selected = id;
    for (const row of document.querySelectorAll('.event-row')) row.setAttribute('aria-pressed', String(row.dataset.event === id));
    showDetail(event);
    syncURL();
    if (scroll) document.querySelector('.event-row[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  }

  function section(title, text) {
    const node = make('section', 'detail-section');
    node.append(make('h3', '', title), make('p', '', text));
    return node;
  }

  function safeLink(label, rawURL, className = '') {
    const url = new URL(rawURL);
    if (url.protocol !== 'https:') throw Error('活动来源须使用 HTTPS');
    const link = make('a', className, label);
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function showDetail(event) {
    const detail = $('#detail');
    const tags = make('div', 'tags');
    for (const text of [...(event.forms||[event.type]),...(event.topics||[]),event.region,event.city]) tags.append(make('span', 'tag', text));
    tags.append(make('span', 'tag state', eventState(event)));
    detail.replaceChildren(make('h2', '', event.name), tags,
      make('div', 'detail-date', dateLabel(event)),
      make('p', 'detail-place', (event.time ? event.time + ' · ' : '') + event.venue),
      make('p', 'muted', '日期按活动所在地日历记录'));
    detail.append(safeLink('查看官方活动资料 ↗', event.sources[0].url, 'primary-link'));
    const actions = make('div', 'detail-actions');
    const download = make('button', '', '加入我的日历');
    download.addEventListener('click', () => exportCalendar([event]));
    actions.append(download);
    detail.append(actions, section('活动介绍', event.summary), section('主办与组织', event.organizer));
    if (event.parent) {
      const parent = catalogue.events.find(item => item.id === event.parent);
      if (parent) {
        const node = section('所属活动', parent.name);
        const button = make('button', 'parent-button', '查看主活动');
        button.addEventListener('click', () => selectEvent(parent.id));
        node.append(button);
        detail.append(node);
      }
    }
    const children = catalogue.events.filter(item => item.parent === event.id);
    if (event.programs?.length || children.length) {
      const node = make('section', 'detail-section');
      node.append(make('h3', '', '同期活动与分论坛'));
      const list = make('ul');
      for (const title of event.programs || []) list.append(make('li', '', title));
      for (const child of children) {
        const li = make('li');
        const button = make('button', 'parent-button', child.name + ' · ' + child.start.slice(5).replace('-', '.') + (child.time ? ' ' + child.time : ''));
        button.addEventListener('click', () => selectEvent(child.id));
        li.append(button);
        list.append(li);
      }
      node.append(list);
      detail.append(node);
    }
    detail.append(section('参与方式', event.access || '通过官方活动资料页查看观众注册、参会或参展入口，按当届开放范围报名。'),
      section('费用与报名时间', event.fee || '票种、参展报价及报名截止时间请查看当届官方报名页。'));
    const sources = make('section', 'detail-section');
    sources.append(make('h3', '', '资料来源'));
    const links = make('div', 'links');
    for (const source of event.sources) links.append(safeLink(source.label, source.url));
    sources.append(links, make('p', 'muted', '资料核对 ' + event.checkedAt));
    detail.append(sources);
    detail.scrollTop = 0;
  }

  function render(scroll = false) {
    $('#year').textContent = year + '年';
    $('#updated').textContent = '资料核对 ' + catalogue.updatedAt.replaceAll('-', '.');
    $('#coverage').textContent = catalogue.coverage;
    $('#watchlist-items').replaceChildren(...(catalogue.watchlist||[]).filter(event=>event.year===year).map(event=>{const row=make('div','watchlist-row');row.append(make('strong','',event.name),make('p','muted',event.summary));for(const source of event.sources)row.append(safeLink(source.label,source.url));return row;}));
    $('#watchlist').hidden=!$('#watchlist-items').childElementCount;
    $('#watchlist summary').textContent='待公布与待核实活动（'+$('#watchlist-items').childElementCount+'）';
    $('#previous').disabled = year <= 2020;
    $('#next').disabled = year >= 2100;
    $('#months').replaceChildren(make('span', 'day-label', '月份'),
      ...Array.from({length:31}, (_,index) => make('span', '', index+1)));
    visible = catalogue.events.filter(matches).sort((a,b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name,'zh-CN'));
    $('#rows').replaceChildren(...Array.from({length:12}, (_,index) => renderMonth(index+1)));
    $('#empty').hidden = visible.length > 0;
    $('#export').disabled = !visible.length;
    const mainCount = visible.filter(event => !event.parent).length;
    $('#count').textContent = `${year}年 · ${mainCount} 项主活动` + (visible.length-mainCount ? ` · ${visible.length-mainCount} 场同期活动` : '');
    if (!visible.some(event => event.id === selected)) selected = (visible.find(event => event.end >= today) || visible[0])?.id;
    if (selected) selectEvent(selected, scroll);
    else { $('#detail').replaceChildren(make('p','muted','选择左侧活动查看详情')); syncURL(); }
  }

  function escapeICS(value) {
    return String(value).replaceAll('\\','\\\\').replaceAll('\n','\\n').replaceAll(';','\\;').replaceAll(',','\\,');
  }

  function foldLine(line) {
    const lines = [];
    let part = '', length = 0;
    for (const char of line) {
      const bytes = new TextEncoder().encode(char).length;
      if (length + bytes > 74) { lines.push(part); part = ' '; length = 1; }
      part += char;
      length += bytes;
    }
    lines.push(part);
    return lines.join('\r\n');
  }

  function exportCalendar(events) {
    const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g,'');
    const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Embodied Events Calendar//ZH','CALSCALE:GREGORIAN'];
    for (const event of events) {
      const end = new Date(event.end + 'T00:00:00Z');
      end.setUTCDate(end.getUTCDate()+1);
      lines.push('BEGIN:VEVENT', 'UID:'+event.id+'@embodied-events-calendar', 'DTSTAMP:'+stamp,
        'DTSTART;VALUE=DATE:'+event.start.replaceAll('-',''), 'DTEND;VALUE=DATE:'+end.toISOString().slice(0,10).replaceAll('-',''),
        'SUMMARY:'+escapeICS(event.name), 'LOCATION:'+escapeICS(event.city+' '+event.venue),
        'DESCRIPTION:'+escapeICS(event.summary+'\n'+(event.time || '')+'\n'+event.sources[0].url), 'URL:'+event.sources[0].url, 'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    const url = URL.createObjectURL(new Blob([lines.map(foldLine).join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'}));
    const link = make('a');
    link.href = url;
    link.download = '具身智能活动-'+year+'.ics';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $('#status').textContent = '已导出 '+events.length+' 项活动，可导入飞书、Outlook 或其他支持 ICS 的日历。';
  }

  $('#previous').addEventListener('click', () => { year--; render(); });
  $('#next').addEventListener('click', () => { year++; render(); });
  $('#today').addEventListener('click', () => { year = currentYear; selected = null; $('#month').value = ''; render(true); });
  for (const id of ['search','region','city','type','topic','month','upcoming','sessions']) $('#'+id).addEventListener('input', () => render());
  $('#clear').addEventListener('click', () => {
    for (const id of ['search','region','city','type','topic','month']) $('#'+id).value = '';
    $('#upcoming').checked = false;
    $('#sessions').checked = false;
    render();
  });
  $('#layout').value = params.get('layout') === 'stack' ? 'stack' : 'split';
  document.body.dataset.layout = $('#layout').value;
  $('#layout').addEventListener('change', () => { document.body.dataset.layout = $('#layout').value; syncURL(); });
  $('#export').addEventListener('click', () => exportCalendar(visible));
  $('#refresh').addEventListener('click', async () => {
    $('#refresh').disabled = true;
    $('#status').textContent = '正在读取最新已发布资料…';
    try {
      const response = await fetch('./events-catalogue.json?refresh='+Date.now(), {cache:'no-store',signal:AbortSignal.timeout(15000)});
      if (!response.ok) throw Error('读取失败');
      const next = await response.json();
      if (next.schemaVersion !== 1 || !Array.isArray(next.events)) throw Error('资料格式不正确');
      catalogue = next;
      populateCities();
      render();
      $('#status').textContent = '已读取最新已发布资料，共 '+catalogue.events.length+' 项活动及分论坛。';
    } catch { $('#status').textContent = '最新资料暂未读取成功，请稍后重试。'; }
    finally { $('#refresh').disabled = false; }
  });
  for (let month=1; month<=12; month++) $('#month').append(new Option(month+'月',month));
  for(const topic of [...new Set(catalogue.events.flatMap(event=>event.topics||[]))]) $('#topic').append(new Option(topic,topic));
  populateCities();
  render(true);
})();
