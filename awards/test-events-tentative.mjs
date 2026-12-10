import assert from 'node:assert/strict';
import {extractEventDates} from './events-search.mjs';
for (const text of [
 '第七届消博会拟于2027年4月13日至18日在海口举办。',
 '会议时间：暂定2027年4月26日至28日，地点合肥。',
 'Show dates: tentatively March 21–23, 2027.',
 'Event dates: March 21–23, 2027 (subject to confirmation).',
]) assert.equal(extractEventDates(text,2027).status,'tentative',text);
assert.equal(extractEventDates('展会时间：2027年3月21日至23日。',2027).status,'confirmed');
assert.equal(extractEventDates('原拟2027年3月20日至22日，现正式确定展会时间：2027年3月21日至23日。',2027).status,'confirmed');
console.log('Tentative schedules remain pending; confirmed dates are accepted.');
