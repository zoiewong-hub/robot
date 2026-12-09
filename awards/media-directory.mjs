import directory from './media-directory.json' with {type:'json'};
import {normalizeSources} from './research-config.mjs';

const catalogue = 'award-media-2026-12-09';
const host = url => new URL(url).hostname.replace(/^www\./, '');

export function importMediaDirectory(config) {
 const imported = config.importedCatalogues || [];
 if (imported.includes(catalogue)) return config;
 const sources = normalizeSources(config.sources);
 for (const {alias, ...entry} of directory) {
  const same = sources.find(s => s.kind === 'media' &&
   (s.name === entry.name || s.name === alias ||
    (!entry.byName && !s.byName && host(s.url) === host(entry.url))));
  if (same) {
   same.category = entry.category;
   continue;
  }
  sources.push({...entry, enabled: true});
 }
 return {...config, sources: normalizeSources(sources), revision: config.revision + 1,
  updatedAt: new Date().toISOString(), importedCatalogues: [...imported, catalogue]};
}
