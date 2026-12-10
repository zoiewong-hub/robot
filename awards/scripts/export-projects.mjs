import {exportEvents} from '../events-build.mjs';
import fs from 'node:fs/promises';
import {buildProjects,copyProjectsToRepository} from '../project-build.mjs';
const state=JSON.parse(await fs.readFile('calendar-state.json','utf8'));
const projects=await buildProjects(state);if(process.argv.includes('--repository'))await copyProjectsToRepository('..');console.log(JSON.stringify({projects}));

if(process.argv.includes('--repository'))await exportEvents('..');
