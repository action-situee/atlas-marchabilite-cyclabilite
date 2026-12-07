// Shared validation for browser imports and filesystem adapters.
export function readMapViews(text, sourceName = 'map_views') {
  const fail = (message) => { throw new Error(`${sourceName}: ${message}`); };
  let views;
  try { views = JSON.parse(text.replace(/^\uFEFF/, '')); }
  catch (error) { fail(`invalid JSON (${error.message})`); }
  if (!Array.isArray(views)) fail('expected an array of map views');
  const ids = new Set(), fields = new Set();
  return views.map((view, index) => {
    if (!view || typeof view !== 'object' || Array.isArray(view)) fail(`view ${index + 1} must be an object`);
    const result = {};
    for (const key of ['id', 'label', 'field', 'kind', 'description']) {
      if (typeof view[key] !== 'string' || !view[key].trim()) fail(`view ${index + 1}: missing or empty ${key}`);
      result[key] = view[key].trim();
    }
    for (const key of ['shortLabel', 'previewTitle']) {
      if (view[key] === undefined) continue;
      if (typeof view[key] !== 'string' || !view[key].trim()) fail(`view ${index + 1}: invalid ${key}`);
      result[key] = view[key].trim();
    }
    if (!/^[a-z][a-z0-9_-]*$/.test(result.id)) fail(`invalid map view id: ${result.id}`);
    if (result.field.includes('.')) fail('map view field cannot contain a dot');
    if (!['score', 'binary'].includes(result.kind)) fail(`invalid map view kind: ${result.kind}`);
    if (ids.has(result.id)) fail(`duplicate map view id: ${result.id}`);
    if (fields.has(result.field)) fail(`duplicate map view field: ${result.field}`);
    ids.add(result.id); fields.add(result.field);
    return result;
  });
}
