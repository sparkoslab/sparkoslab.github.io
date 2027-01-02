// The map look: pure black, ice-blue hairline roads. Works with any Protomaps basemap file (.pmtiles).
const ice = a => `rgba(170,230,255,${a})`;
const zoom = (...stops) => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops];
const kind = (...k) => ['match', ['get', 'kind'], k, true, false];
const road = (id, filter, width, color, minzoom, extra = {}) => ({ id, type: 'line', source: 'map', 'source-layer': 'roads', minzoom, filter,
  layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': zoom(...width), ...extra } });
const label = (id, layer, filter, size, color, minzoom, layout = {}, font = 'Noto Sans Regular') => ({ id, type: 'symbol', source: 'map', 'source-layer': layer, minzoom, filter,
  layout: { 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': [font], 'text-size': size, 'text-max-width': 8, ...layout },
  paint: { 'text-color': color, 'text-halo-color': '#000', 'text-halo-width': 1.6 } });

export function mapStyle(tiles) {
  const base = new URL('.', location.href).href;
  return {
    version: 8, glyphs: base + 'fonts/{fontstack}/{range}.pbf',
    sources: {
      map: { type: 'vector', url: 'pmtiles://' + base + tiles, attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>' },
      route: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      others: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#051825' } },
      { id: 'land', type: 'fill', source: 'map', 'source-layer': 'earth', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': '#000' } },
      { id: 'green', type: 'fill', source: 'map', 'source-layer': 'landuse', filter: kind('park', 'nature_reserve', 'forest', 'wood', 'golf_course', 'cemetery', 'grass', 'garden', 'recreation_ground', 'zoo'), paint: { 'fill-color': 'rgba(80,170,140,.13)' } },
      { id: 'water', type: 'fill', source: 'map', 'source-layer': 'water', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': '#051825' } },
      { id: 'shore', type: 'line', source: 'map', 'source-layer': 'water', filter: ['==', ['geometry-type'], 'Polygon'], minzoom: 10, paint: { 'line-color': ice(.2), 'line-width': .8 } },
      { id: 'buildings', type: 'fill-extrusion', source: 'map', 'source-layer': 'buildings', minzoom: 13.5, paint: { 'fill-extrusion-color': '#0e1c26', 'fill-extrusion-height': ['coalesce', ['get', 'height'], 6], 'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0], 'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 13.5, 0, 14.5, .62] } },
      road('path', kind('path'), [14, .4, 18, 2], ice(.16), 14, { 'line-dasharray': [2, 2] }),
      road('rail', kind('rail'), [10, .4, 16, 1.4], ice(.18), 11, { 'line-dasharray': [3, 3] }),
      road('minor', ['all', kind('minor_road'), ['!=', ['get', 'kind_detail'], 'service']], [12, .4, 14, 1.3, 18, 10], ice(.3), 12),
      road('major', kind('major_road'), [6, .4, 10, 1, 14, 2.8, 18, 15], ice(.52), 6),
      road('highway-glow', kind('highway'), [8, 3, 14, 11, 18, 40], 'rgba(90,210,255,.08)', 5, { 'line-blur': 6 }),
      road('highway', kind('highway'), [4, .5, 8, 1.1, 12, 2, 14, 3.2, 18, 16], 'rgba(215,248,255,.6)', 4),
      { id: 'other-case', type: 'line', source: 'others', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#000', 'line-width': zoom(10, 6, 18, 20) } },
      { id: 'other', type: 'line', source: 'others', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#4f8ba6', 'line-width': zoom(10, 3.5, 18, 13) } },
      { id: 'route-glow', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': 'rgba(80,215,255,.5)', 'line-width': zoom(10, 13, 18, 46), 'line-blur': zoom(10, 9, 18, 26) } },
      { id: 'route-case', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#000', 'line-width': zoom(10, 8, 18, 27) } },
      { id: 'route-line', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#eafaff', 'line-width': zoom(10, 4.5, 18, 19) } },
      label('road-name', 'roads', ['all', kind('minor_road', 'major_road', 'highway'), ['has', 'name']], zoom(12, 10, 17, 14.5), 'rgba(205,236,252,.8)', 12.5, { 'symbol-placement': 'line', 'text-max-angle': 30 }),
      label('water-name', 'water', ['has', 'name'], 12, 'rgba(140,200,235,.75)', 9, {}, 'Noto Sans Italic'),
      label('poi', 'pois', kind('park', 'stadium', 'museum', 'zoo', 'station', 'hospital', 'university', 'attraction', 'aquarium', 'marketplace', 'garden', 'library'), 11.5, 'rgba(200,236,252,.62)', 13.5),
      label('hood', 'places', kind('neighbourhood', 'macrohood'), zoom(11, 10.5, 15, 14), 'rgba(205,236,252,.62)', 11, { 'text-transform': 'uppercase', 'text-letter-spacing': .08 }),
      label('town', 'places', kind('locality'), zoom(6, 11, 12, 19), '#f4fcff', 4, {}, 'Noto Sans Medium'),
    ],
  };
}
