import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {applyReviewedCatalogue} from './reviewed-catalogue.mjs';
const state=JSON.parse(await fs.readFile('projects/company/calendar-state.json','utf8'));
applyReviewedCatalogue(state);
const growth=state.data.awards.find(a=>a.id==='pasttop100');
assert.equal(growth.name,'36氪最具价值成长企业100');
assert.equal(growth.history,false,'track future editions rather than hiding the program as history-only');
assert.equal(state.data.awards.filter(a=>/最具价值成长企业/.test(a.name)).length,1);
assert.equal(state.data.awards.filter(a=>a.programKey==='gei-nezha').length,1);
for(const id of ['pasttop100','gei-nezha']){
 const award=state.data.awards.find(a=>a.id===id);
 assert.equal(award.subject,'企业／公开申报');
 assert.equal(award.achievementEvidence.origin,'user');
 assert.equal(award.achievementEvidence.year,2026);
 assert.match(award.overview.join(' '),/2026年已入选/);
 assert(state.data.history.some(h=>typeof h==='object'&&h.award===id&&h.year===2026));
 assert(state.data.phases.some(p=>p.award===id));
 assert(state.data.phases.filter(p=>p.award===id).every(p=>p.start&&p.end||p.month&&p.display),'month-only dates need a display string for the detail renderer');
 assert(!state.data.phases.some(p=>p.award===id&&p.start?.startsWith('2027')),'do not invent 2027 dates');
 assert.equal(award.subcategories.length,1,'award settings contain only the actual list type');
}
assert.match(state.data.awards.find(a=>a.id==='gei-nezha').selectionFacts.join(' '),/2025/);
const before=JSON.stringify(state);applyReviewedCatalogue(state);assert(JSON.stringify(state)===before,'repeat builds must not duplicate records, history or dates');
for(const scope of ['founder','women']){const personal={project:{id:scope},data:{awards:[],phases:[],history:[],catalogueCategories:[]}};applyReviewedCatalogue(personal);assert(!personal.data.awards.some(a=>a.programKey==='gei-nezha'||a.programKey==='36kr-growth100'));}
console.log('Two company-only programs, merged history, user provenance, truthful date precision and idempotence verified.');
