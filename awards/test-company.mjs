import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createWomenCalendar} from './women-calendar.mjs';
import {createCompanyCalendar} from './company-calendar.mjs';
const founder=JSON.parse(await fs.readFile('seed.json','utf8'));founder.femaleCalendar=createWomenCalendar(founder);
const before=JSON.stringify(founder),company=createCompanyCalendar(founder);assert.equal(JSON.stringify(founder),before,'Building company data must not mutate other calendars');
assert(company.awards.some(a=>a.id==='capek'));assert(company.awards.some(a=>a.id==='gbai'));assert(company.awards.some(a=>a.id==='pastventure'));assert(!company.awards.some(a=>['pastchina','pastasia','forbesgba','women-herizon'].includes(a.id)));
assert(!company.awards.find(a=>a.id==='capek').subcategories.some(s=>s.startsWith('个人奖')));assert(company.phases.every(p=>company.awards.some(a=>a.id===p.award)));assert.equal(new Set(company.awards.map(a=>a.id)).size,company.awards.length);
console.log(JSON.stringify({companyRecords:company.awards.length,candidates:company.awards.filter(a=>!a.history).length,history:company.history.length,noPersonalHonorConversion:true,separateData:true}));
