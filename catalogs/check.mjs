import { loadCatalogs } from './load-catalogs.mjs';

for (const [mode, territories] of Object.entries(loadCatalogs())) {
  for (const [territory, catalog] of Object.entries(territories)) {
    const attributes = catalog.classes.flatMap((group) => group.attributes);
    console.log(`${mode}/${territory}: ${catalog.classes.length} classes, ${attributes.length} attributs, ${attributes.filter((attribute) => attribute.available).length} disponibles`);
  }
}
