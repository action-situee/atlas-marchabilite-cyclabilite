import test from 'node:test';
import assert from 'node:assert/strict';
import { atlasLayerOrder, basemapRoadLayers, basemapTransportLayers, basemapRoadReferenceLayers, basemapExportCredits, OPENFREEMAP_ATTRIBUTION } from './basemaps.mjs';

test('route-number shields are identified without hiding street names, transit numbers or scored layers', () => {
  const layers = [
    {id:'highway-shield-non-us',type:'symbol','source-layer':'transportation_name',layout:{'text-field':['to-string',['get','ref']]}},
    {id:'renamed-ref-label',type:'symbol','source-layer':'transportation_name',layout:{'text-field':'{ref}'}},
    {id:'highway-name-major',type:'symbol','source-layer':'transportation_name',layout:{'text-field':['get','name']}},
    {id:'bus-number',type:'symbol','source-layer':'poi',layout:{'text-field':['get','ref']}},
    {id:'segments-ref',type:'symbol','source-layer':'transportation_name',layout:{'text-field':['get','ref']}},
    {id:'highway-primary',type:'line','source-layer':'transportation'}
  ];
  assert.deepEqual(basemapRoadReferenceLayers(layers).map(layer => layer.id), ['highway-shield-non-us','renamed-ref-label']);
});

test('Bright bridge/path layers are roads; railways, ferries and business layers are never muted as roads', () => {
  const layers = ['bridge-minor', 'bridge-path-casing', 'highway-primary', 'bridge-railway', 'ferry', 'cablecar', 'provelo-overview-outline', 'segments-layer']
    .map(id => ({id, type:'line', 'source-layer':'transportation'}));
  assert.deepEqual(basemapRoadLayers(layers).map(l => l.id), ['bridge-minor','bridge-path-casing','highway-primary']);
  assert.equal(basemapTransportLayers(layers).length, 6);
});

test('shared layer ordering protects bridges and keeps transit, labels and business POIs above water', () => {
  const layers = [
    {id:'highway-primary',type:'line','source-layer':'transportation'},
    {id:'bridge-minor',type:'line','source-layer':'transportation'},
    {id:'bridge-railway',type:'line','source-layer':'transportation'},
    {id:'water',type:'fill','source-layer':'water'},
    {id:'waterway-river',type:'line','source-layer':'waterway'},
    {id:'label_city',type:'symbol','source-layer':'place'},
    {id:'poi_transit',type:'symbol','source-layer':'poi'},
    ...['carreau200-fill','segments-layer','segments-hit-area','corridors-overview-outline','provelo-overview-outline','atlas-pinned-outline']
      .map(id=>({id,type:'line'}))
  ];
  const order = atlasLayerOrder(layers,'bikeability','buildings-3d');
  const above = (upper, lower) => assert.ok(order.lastIndexOf(upper) > order.lastIndexOf(lower), `${upper} above ${lower}`);
  above('water','carreau200-fill'); above('bridge-minor','water'); above('segments-layer','bridge-minor');
  above('bridge-railway','segments-layer'); above('poi_transit','bridge-railway');
  above('label_city','water'); above('corridors-overview-outline','poi_transit');
  above('provelo-overview-outline','corridors-overview-outline'); above('atlas-pinned-outline','provelo-overview-outline');
  // Reordering an already reordered style must not alter its final layer order.
  const apply = (input) => {
    const ordered=[...input];
    for(const id of atlasLayerOrder(ordered,'bikeability','buildings-3d')) {
      const index=ordered.findIndex(l=>l.id===id); ordered.push(...ordered.splice(index,1));
    }
    return ordered;
  };
  assert.deepEqual(apply(apply(layers)),apply(layers));
});

test('both OpenFreeMap modes retain all three credits in the UI and PNG text', () => {
  for(const name of ['OpenFreeMap','OpenMapTiles','OpenStreetMap']) {
    assert.ok(OPENFREEMAP_ATTRIBUTION.includes(name));
    for(const mode of ['openFreeMapBright','openFreeMap3d']) assert.ok(basemapExportCredits(mode,'unused').join(' ').includes(name));
  }
  assert.match(basemapExportCredits('openFreeMapBright','unused').join(' '), /openstreetmap.org\/copyright/);
  assert.deepEqual(basemapExportCredits('none','unused'), ['Attribution fond : aucun fond de carte']);
});
