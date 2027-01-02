/* Made by tools/web_demo/build.py in https://github.com/sparkoslab/spark-gps. Don't edit this copy. Free for personal use: PolyForm Noncommercial 1.0.0. */
const FIRST = {"san-francisco":{"url":"maps/san-francisco.pmtiles?v=8516be4f","pieces":[[807276,43248],[855114,58355]]},"seattle":{"url":"maps/seattle.pmtiles?v=aecb53fa","pieces":[[1149367,66420],[1215787,58998],[1274785,32312],[1307097,32702]]}};
// On a phone, show a picture of the opening streets and ask for the first pieces of the map now: the program that draws them is far bigger
// and still on its way.
window.EARLY = {};
if (innerWidth <= 760) {
  const city = new URLSearchParams(location.hash.slice(1)).get('city'), key = Object.hasOwn(FIRST, city) ? city : Object.keys(FIRST)[0];
  document.documentElement.dataset.open = key;
  for (const [at, size] of FIRST[key].pieces) EARLY[`${key} ${at} ${size}`] = fetch(FIRST[key].url, { headers: { Range: `bytes=${at}-${at + size - 1}` } }).then(async r => { const b = r.status === 206 && await r.arrayBuffer(); return b && b.byteLength === size ? b : null; }).catch(() => null);
}
