import { readFileSync } from 'node:fs';
import { readCatalog } from './read-catalog.mjs';
import { readMapViews } from './read-map-views.mjs';

// Filesystem adapter for command-line tools; the browser imports the CSV as text.
export function loadCatalogs() {
  return Object.fromEntries(['walkability', 'bikeability'].map((mode) => [mode,
    Object.fromEntries(['grandGeneve', 'cantonGeneve'].map((territory) => {
      const directory = mode === 'bikeability' ? 'cyclability' : 'walkability';
      const folder = territory === 'grandGeneve' ? 'AggloGG' : 'CantonGE';
      const relativePath = `${directory}/${folder}/attributes.csv`;
      const catalog = readCatalog(readFileSync(new URL(relativePath, import.meta.url), 'utf8'), relativePath);
      if (mode === 'bikeability' && territory === 'grandGeneve') {
        const viewsPath = `${directory}/${folder}/map_views.json`;
        catalog.mapViews = readMapViews(readFileSync(new URL(viewsPath, import.meta.url), 'utf8'), viewsPath);
      }
      return [territory, catalog];
    }))
  ]));
}
