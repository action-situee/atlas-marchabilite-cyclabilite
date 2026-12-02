// Shared by Vite and the Node tiling tools. No browser or filesystem dependency.
export function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false, closedQuote = false;
  const source = text.replace(/^\uFEFF/, '');
  const endCell = () => { row.push(cell); cell = ''; closedQuote = false; };
  const endRow = () => {
    endCell();
    if (row.some((value) => value.trim() !== '')) rows.push(row);
    row = [];
  };
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') { quoted = false; closedQuote = true; }
      else cell += char;
    } else if (char === ',') endCell();
    else if (char === '\n' || char === '\r') {
      endRow();
      if (char === '\r' && source[i + 1] === '\n') i += 1;
    } else if (char === '"' && cell === '' && !closedQuote) quoted = true;
    else {
      if (closedQuote || char === '"') throw new Error('Invalid CSV quoting');
      cell += char;
    }
  }
  if (quoted) throw new Error('Unclosed CSV quote');
  if (cell !== '' || row.length || closedQuote) endRow();
  return rows;
}

export function readCatalog(text, sourceName = 'catalog') {
  const fail = (message) => { throw new Error(`${sourceName}: ${message}`); };
  let rows;
  try { rows = parseCsv(text); } catch (error) { fail(error.message); }
  if (rows.length < 2) fail('catalog must contain attributes');
  const [headers, ...data] = rows;
  if (new Set(headers).size !== headers.length) fail('duplicate CSV columns');
  const required = ['index_field', 'class_id', 'class_label', 'class_field', 'class_description',
    'class_favorable', 'class_color', 'class_order', 'attribute_field', 'attribute_label',
    'attribute_favorable', 'available', 'attribute_order'];
  for (const key of required) if (!headers.includes(key)) fail(`missing column ${key}`);
  const boolean = (value, key) => {
    if (value !== 'true' && value !== 'false') fail(`${key} must be true or false`);
    return value === 'true';
  };
  const order = (value, key) => {
    if (!/^\d+$/.test(value) || Number(value) < 1) fail(`${key} must be a positive integer`);
    return Number(value);
  };
  const classes = new Map(), fields = new Set(), labels = new Set(), classOrders = new Set();
  let indexField;
  let scorePolicy;
  for (const [i, values] of data.entries()) {
    if (values.length !== headers.length) fail(`row ${i + 2}: unexpected column count`);
    const entry = Object.fromEntries(headers.map((key, j) => [key, values[j].trim()]));
    for (const key of required) if (!entry[key]) fail(`row ${i + 2}: empty ${key}`);
    for (const key of ['class_label', 'attribute_field']) {
      if (entry[key].includes('.')) fail(`${key} cannot contain a dot (reserved for map selections)`);
    }
    const rowPolicy = entry.score_policy || 'legacy_minmax';
    if (!['legacy_minmax', 'as_delivered'].includes(rowPolicy)) fail('invalid score_policy');
    scorePolicy ??= rowPolicy;
    if (rowPolicy !== scorePolicy) fail('inconsistent score_policy');
    indexField ??= entry.index_field;
    if (entry.index_field !== indexField) fail('inconsistent index_field');
    if (!/^#[0-9a-f]{6}$/i.test(entry.class_color)) fail('class_color must be a hex color');
    const definition = {
      id: entry.class_id, displayName: entry.class_label, field: entry.class_field,
      description: entry.class_description, favorable: boolean(entry.class_favorable, 'class_favorable'),
      color: entry.class_color, order: order(entry.class_order, 'class_order')
    };
    let group = classes.get(entry.class_id);
    if (!group) {
      if (fields.has(entry.class_field) || labels.has(entry.class_label) || classOrders.has(definition.order)) {
        fail('duplicate class field, label or order');
      }
      fields.add(entry.class_field); labels.add(entry.class_label); classOrders.add(definition.order);
      group = { ...definition, attributes: [] };
      classes.set(entry.class_id, group);
    } else if (Object.keys(definition).some((key) => group[key] !== definition[key])) {
      fail(`inconsistent class metadata for ${entry.class_id}`);
    }
    if (fields.has(entry.attribute_field) || entry.attribute_field === indexField) fail(`duplicate field ${entry.attribute_field}`);
    fields.add(entry.attribute_field);
    const attributeOrder = order(entry.attribute_order, 'attribute_order');
    if (group.attributes.some((attribute) => attribute.order === attributeOrder)) fail('duplicate attribute order');
    group.attributes.push({
      name: entry.attribute_label, technicalName: entry.attribute_field,
      favorable: boolean(entry.attribute_favorable, 'attribute_favorable'),
      available: boolean(entry.available, 'available'), order: attributeOrder,
      metadata: Object.fromEntries(headers.filter((key) => !required.includes(key)).map((key) => [key, entry[key]]))
    });
  }
  if (fields.has(indexField)) fail('index_field conflicts with a class field');
  const sortedClasses = [...classes.values()].sort((a, b) => a.order - b.order);
  for (const group of sortedClasses) group.attributes.sort((a, b) => a.order - b.order);
  return { indexField, scorePolicy, classes: sortedClasses, classOrder: sortedClasses.map((group) => group.displayName), mapViews: [] };
}

export function getCatalogAttributeKeys(catalog) {
  return new Set([catalog.indexField, ...(catalog.mapViews || []).map((view) => view.field), ...catalog.classes.flatMap((group) => [
    group.field, ...group.attributes.map((attribute) => attribute.technicalName)
  ])]);
}
