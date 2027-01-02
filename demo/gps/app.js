/* Made by tools/web_demo/build.py in https://github.com/sparkoslab/spark-gps. Don't edit this copy. Free for personal use: PolyForm Noncommercial 1.0.0. */
import * as maplibre from './vendor/maplibre-gl.mjs';
import { mapStyle } from './style.js';
import { TURN } from './turns.js';
import { Track, Glide, feet, miles, minutes, clock } from './drive.js';

const DEMO_DATA = {"INFO":{"cities":[{"key":"san-francisco","name":"San Francisco","tiles":"maps/san-francisco.pmtiles","bbox":[37.7,-122.52,37.835,-122.35],"view":[37.7815,-122.418,12.4],"start":{"name":"Ferry Building","detail":"Demo start","lat":37.7952,"lon":-122.3934},"try":[{"name":"Golden Gate Park","detail":"","lat":37.7694,"lon":-122.4835},{"name":"Coit Tower","detail":"","lat":37.8023,"lon":-122.4058},{"name":"Oracle Park","detail":"","lat":37.7784,"lon":-122.3893},{"name":"San Francisco Zoo","detail":"","lat":37.733,"lon":-122.503}]},{"key":"seattle","name":"Seattle","tiles":"maps/seattle.pmtiles","bbox":[47.54,-122.42,47.7,-122.27],"view":[47.6165,-122.338,12.4],"start":{"name":"Pike Place Market","detail":"Demo start","lat":47.6094,"lon":-122.3417},"try":[{"name":"Space Needle","detail":"","lat":47.6205,"lon":-122.3493},{"name":"Gas Works Park","detail":"","lat":47.6456,"lon":-122.3344},{"name":"Alki Beach","detail":"","lat":47.58,"lon":-122.4095},{"name":"Husky Stadium","detail":"","lat":47.6503,"lon":-122.3016}]}],"router":"builtin","search":"builtin","learn":{"demo":true,"trouble":"","on":true,"meters":811200.0,"rows":[{"road":"Highway","when":"Weekday morning","mps":16.022457525412143,"longer":0.502520698581463},{"road":"Highway","when":"Weekday midday","mps":22.914442025685343,"longer":0.05060703843841674},{"road":"Highway","when":"Weekday evening","mps":14.605767726079918,"longer":0.648258039259904},{"road":"Highway","when":"Weekend day","mps":22.010541040317815,"longer":0.09375203589845316},{"road":"Highway","when":"Night","mps":24.818633066055746,"longer":-0.03000000000000025},{"road":"Main road","when":"Weekday morning","mps":7.446727667736968,"longer":0.3021786386766807},{"road":"Main road","when":"Weekday midday","mps":8.427495719980485,"longer":0.150634781573304},{"road":"Main road","when":"Weekday evening","mps":6.9338913651007115,"longer":0.3984888407360927},{"road":"Main road","when":"Weekend day","mps":8.127262011236077,"longer":0.19314102136284927},{"road":"Main road","when":"Night","mps":9.506833036244801,"longer":0.020000000000000018},{"road":"Side street","when":"Weekday morning","mps":5.775349172231273,"longer":0.10186175309255097},{"road":"Side street","when":"Weekday midday","mps":6.056683121307655,"longer":0.05068008944513469},{"road":"Side street","when":"Weekday evening","mps":5.539094891631061,"longer":0.1488585207758566},{"road":"Side street","when":"Weekend day","mps":5.8176131834803435,"longer":0.09385690710865835},{"road":"Side street","when":"Night","mps":6.363636363636364,"longer":0.0}]}},"MAPS":{"san-francisco":{"name":"San Francisco","size":4194892,"v":"8516be4f","head":"UE1UaWxlcwN/AAAAAAAAAN0BAAAAAAAAXAIAAAAAAABrAwAAAAAAAMcFAAAAAAAAAAAAAAAAAADHBQAAAAAAAIX8PwAAAAAAhQAAAAAAAACDAAAAAAAAAH8AAAAAAAAAAQICAQAOgO74tkCQeBYg3xK3sCmNFgzQ5gW3+NyCFh+LCAAAAAAAAhPFjl9IU3EUx/2e87tXM+shCppgBUFF9JQQ1UsIgvQoQfR2e7KnHnvpoda1XOa6NdfCMcqGjBY31pzi/Hsz53WuViAy8UHSMbehMTGjdJWrCz1EPvVUn++X74EDh/NtRhnKbU1eTlc5an1JYCksS10x2562u03cCL23gwFUwiRAn0pX4U8OgeGptAK62VKLv0VY+o3Xut8OTh2xfmAb/iNEWzcfWkViWIRUoa7z2ADlb0mayZs9cjBMb65OjHFpAx3dbDh4dYrCNYb8Kc7uUXYGORDHpI7SyXmhNBfpuUpPgvhyNp+Qknb+uEJZFw0tY3GSN8KUO//Yg3bb3F5/D39vaN1vv7C4rwsRS6sx2MfpvpOe1rRUv5jDcCe6aZBMoR+fr1/Jceqd6I1I99bEWkB67eFAgY0ihxaEY0iMvBSlrFjv4x/X3mfgirPZzv4ion2kFTnxSOg+oQ1IuTvS9KYYPzNy+tUEZa6Pln+teHYweMk4Ednt4ii7d/kfoH9Wipri87G2+umdqjx76ras1WXPhQ4rPiiKcuOo8ZBuLtPSDu/FmSypbqH5RCZNhSv2y9+cFDugVhjcD5T9SxYKdYPJPKzxy6m3+a0FfgIlHlsb+QIAAB+LCAAAAAAAAhPtmV1P2zAUhv9Klesh0ZYyLXfbBBvSBlO7XW1T5ManjUlqR7bT8qH99zkUaGO/oTAhDaTctc/rj2M7eX3sXEfMWi2mlRVKRnEv+lXt77N3vbOS5MRqIvuVlb1UyXUhpU30phctKXU/k4JdkgNx7+d1JHhde6oqyZkWdFNsJqjgtX4dTXWesGFdxLUq5LyWuTBlZemm4gelCmKyxrmQvFmwJgkny0RRC6fVYkq6FozSNtFM5lv4j+MLIa+UWji6X/9jF7f/+iOn3sdaiYK7HvxQGec6yVRlSK5bbMSSkZhnthnGzog3ws2UNWu7YBPU6u7B9fvtoyOmbeaNLIyz7vu29lbPki2oWa4mgxANQxQzDeB0DmBqAOQMQRBOTAWCEkHUEVkAZ6j3mUAQDXOOqmco+Ay1maE2swpAwRFEIzpHIeUKwAJVL5YALlCcC1RdorFLtHAShVSikiXqSKPqGk2dyRFEHRk0dovGXqE2K1Ryidb9Ktv7zKRpVbwBl/NZDB+ie8FfoHvBXw+TauHP55oNENx+3x/tswWTPFXLtbW0u9FD7b31mnPevNPadtvnoD3msmBpsIelrBSWFaHTP9L7O7PtzLYz21dqtpgOWnzWfzOe0bJLVVYFu0vXNz6y4b7rOVHTrNmKA/HxOD5+f/r97GQMtcnJ+Og0VMaTWOY85JMj97CYuFTGHQ1sqP+YfPyE6LdJSJkxZJyBm0TNZiKlsETKLHMdQYHmSl+Gir8mNZvzHDReXGUhlExCCJ6mLcVi5Quzcq+kTNG5eKBEvYeAMUoB5l9Wbvb7LXwQ8iXoeJWlIbwoU0DRFMFXayPYZ8s97rb3nC6bz/lK5IK7R6M1r3jgxFQq4e/4VNASvGqi2UOXBXRZQJcFdFmAj4dPTQ78V2GTNdDLPwGO2p1VK8aDW7bUHbC8+RcmmWrB5+TdCDpeiHVK06S2knLtSU+5P+y8uPPizotfrRdLsiulcwiTPsYDjIcYH2A8wviwiZWkFbt84YfI8DyoKkvPmp+TXgYnN5PVG0Bi6cK2Cv4SbkuDdmnYLh20S6N26fCp14nD9g1w5Q6lOvgidrfT/dMxouVDUrebdbtZt5t194v/5UDQYpMObxL1x309+r1tXEz2jl2TqTCpiv78BX98YeayIAAA","streets":"f524a088","mb":0.4},"seattle":{"name":"Seattle","size":5946622,"v":"aecb53fa","head":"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","streets":"5f5c2a2d","mb":0.4}},"KNOWN":{"on":true,"meters":811200.0,"rows":[["Highway","Night",63504.1355233164,2637.8640909685278,2558.7281682394714],["Highway","Weekday evening",123791.2862301508,5142.099581867803,8475.506974488597],["Highway","Weekday midday",123791.2862301508,5142.099581867803,5402.326013061554],["Highway","Weekday morning",123791.2862301508,5142.099581867803,7726.11105592346],["Highway","Weekend day",51066.03228499299,2121.2044179920167,2320.071650735562],["Main road","Night",31103.1813437444,3207.515576073641,3271.665887595114],["Main road","Weekday evening",60291.58853406716,6217.570067575675,8695.202355999336],["Main road","Weekday midday",60291.58853406716,6217.570067575675,7154.15237662165],["Main road","Weekday morning",60291.58853406716,6217.570067575675,8096.38692647257],["Main road","Weekend day",25039.632060333617,2582.2120562219043,3080.943130136066],["Side street","Night",6933.729798017416,1089.5861111170225,1089.5861111170225],["Side street","Weekday evening",13722.150899600994,2156.3379985087277,2477.327283259508],["Side street","Weekday midday",13722.150899600994,2156.3379985087277,2265.6214011470925],["Side street","Weekday morning",13722.150899600994,2156.3379985087277,2375.986367296909],["Side street","Weekend day",5558.707119116309,873.5111187182771,955.4961706461986]]}};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICON = {
  pin: '<svg class="i" viewBox="0 0 24 24"><path d="M12 21s-7-6.500-7-11.500a7 7 0 0 1 14 0C19 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.300"/></svg>',
  star: '<svg class="i" viewBox="0 0 24 24"><path d="M12 4l2.500 5.100 5.600.8-4 4 .900 5.600L12 16.900 7 19.500l.900-5.600-4-4 5.600-.8z"/></svg>',
  road: '<svg class="i" viewBox="0 0 24 24"><path d="M8 4L5 20M16 4l3 16M12 5v2M12 11v2M12 17v2"/></svg>',
  sound: '<svg class="i" viewBox="0 0 24 24"><path d="M5 9.500v5h3.500L13 18V6L8.500 9.500z"/><path d="M16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/></svg>',
  mute: '<svg class="i" viewBox="0 0 24 24"><path d="M5 9.500v5h3.500L13 18V6L8.500 9.500z"/><path d="M17 10l4 4M21 10l-4 4"/></svg>',
};
const PUCK = '<svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="25" fill="rgba(80,215,255,.16)"/><path d="M27 7l14 35-14-7.500L13 42z" fill="#fff" stroke="#50d7ff" stroke-width="2.500" stroke-linejoin="round"/></svg>';

const S = { info: null, city: null, from: null, to: null, routes: [], pick: 0, avoid: false, track: null, glide: null, times: 1, voice: false, said: '', me: null, learn: { on: false } };
let map, origin, flag, puck, frame = 0;

const api = (path, body) => DEMO.ask(path, body);
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); }
let kept = []; const saved = () => [...kept];      // only until the next refresh
const phone = () => innerWidth <= 760;

/* ---- only in the browser demo: build.py puts this behind the app's own imports ----
   DEMO.ask() stands in for the server. The questions go to worker.js, which answers them from a street file this page loads once for each city.
   The map is one file for each city. Only the pieces on the screen are fetched, and build.py already put its table of contents in DEMO_DATA. */
const calm = matchMedia('(prefers-reduced-motion: reduce)'), NOTE = 32;
const DEMO = (() => {
  const D = DEMO_DATA, base = new URL('.', location.href).href, waiting = new Map(), ready = {}; let worker, n = 0;
  function post(m, move = []) {
    if (!worker) {
      worker = new Worker('worker.js'); worker.postMessage({ known: D.KNOWN });
      worker.onmessage = ({ data: m }) => { waiting.get(m.id)?.(m.answer); waiting.delete(m.id); };
      worker.onerror = () => { waiting.forEach(f => f([500, { error: 'The route finder stopped. Refresh the page to start it again.' }])); waiting.clear(); worker.terminate(); worker = null; Object.keys(ready).forEach(k => delete ready[k]); };
    }
    return new Promise(done => { waiting.set(++n, done); worker.postMessage({ ...m, id: n }, move); });
  }
  const streets = key => ready[key] ||= (async () => {
    const r = await fetch(`maps/${key}.json?v=${D.MAPS[key].streets}`); if (!r.ok) throw 0; const data = await r.arrayBuffer(), [code] = await post({ city: key, data }, [data]); if (code !== 200) throw 0; ready[key].done = true;
  })().catch(() => { delete ready[key]; throw new Error(`The streets of ${D.MAPS[key].name} didn’t load. Check your connection and try again.`); });
  async function ask(path, body) {
    if (path === 'api/info') return D.INFO;
    const key = body ? body.city : new URLSearchParams(path.split('?')[1]).get('city');
    if (key) { const late = setTimeout(() => ready[key]?.done || toast(`Loading the streets of ${D.MAPS[key].name}, ${D.MAPS[key].mb} MB`), 350); try { await streets(key); } finally { clearTimeout(late); } }
    const [code, answer] = await post({ path, body }); if (code !== 200) throw new Error(answer.error); return answer;
  }
  // one piece of a map file, and never more: a host that sends something else is refused
  function file(c) {
    const m = D.MAPS[c.key], url = base + c.tiles, head = Uint8Array.from(atob(m.head), x => x.charCodeAt(0));
    const get = async (at, size, signal, cache = 'default') => {
      const r = await fetch(`${url}?v=${m.v}`, { signal, cache, headers: { Range: `bytes=${at}-${at + size - 1}` } });
      if (r.status === 206 && r.headers.get('content-range') === `bytes ${at}-${at + size - 1}/${m.size}`) {
        const data = await r.arrayBuffer(); if (data.byteLength === size) return { data };
        throw new Error(`asked for ${size} bytes of the map, got ${data.byteLength}`);      // Chromium can keep a cancelled piece and hand it back cut short
      }
      r.body?.cancel(); throw new Error(`asked for a piece of the map, got ${r.status}`);
    };
    const early = async (at, size) => { const k = `${c.key} ${at} ${size}`, e = window.EARLY?.[k]; if (!e) return null; delete EARLY[k]; const data = await e; return data && { data }; };      // first.js already asked for it
    return { getKey: () => url, getBytes: async (at, size, signal) => at < head.length ? { data: head.slice(at, at + size).buffer } : await early(at, size) || get(at, size, signal).catch(async e => { if (signal?.aborted) throw e; if (!/bytes/.test(e.message)) await new Promise(f => setTimeout(f, 700)); return get(at, size, signal, 'no-store'); }) };
  }
  function protocol() { const p = new pmtiles.Protocol(); D.INFO.cities.forEach(c => p.add(new pmtiles.PMTiles(file(c)))); return p.tile; }
  // first the streets, then their names, then the file for search and routes, so the first picture is as quick as it can be
  let names = [];
  const streetsFirst = style => { names = style.layers.filter(l => l.type === 'symbol'); return { ...style, layers: style.layers.filter(l => l.type !== 'symbol') }; };
  const live = () => { const see = () => { if (map.getSource('map') && map.areTilesLoaded()) { map.off('render', see); delete document.documentElement.dataset.open; } }; map.on('render', see); };      // the map takes over from the picture
  const label = () => { names.forEach(l => map.getLayer(l.id) || map.addLayer(l)); names = []; };
  const idle = key => map.once('idle', () => { if (!names.length) return fetchStreets(key); label(); map.once('idle', () => fetchStreets(key)); });
  const fetchStreets = key => { streets(key).catch(() => { /* asking again tries again */ }); };
  let said = 0; const trouble = () => { if (Date.now() - said > 9000) { said = Date.now(); toast('Part of the map didn’t load. Check your connection.'); } };
  const noMap = e => { console.warn(e); document.body.classList.add('nomap'); $('#nomap').hidden = false; $('#nomap p').textContent = /WebGL/i.test(e.message) ? 'This browser can’t draw the map: 3D graphics (WebGL 2) are off. Turn on graphics acceleration in its settings, or try another browser.' : 'The map didn’t start. Refresh the page, or try another browser.'; };
  addEventListener('online', () => { if (said) { said = 0; map.setStyle(mapStyle(S.city.tiles), { diff: false }); draw(); } });      // the missing pieces, once the internet is back
  return { ask, protocol, live, streetsFirst, idle, trouble, noMap };
})();
const focusOn = q => { const a = document.activeElement; if (!a || a === document.body || !a.isConnected || !a.offsetParent) $(q)?.focus({ preventScroll: true }); };

// ---- your place: the city, the trip and the drive are in the address, so a refresh, Back and a shared link all find it ----
let showing = 0;
function here() {
  const p = new URLSearchParams({ city: S.city.key });
  if (S.to) { p.set('to', `${+S.to.lat.toFixed(6)},${+S.to.lon.toFixed(6)}`); p.set('name', S.to.name); if (S.avoid) p.set('avoid', 1); if (S.pick) p.set('route', S.pick + 1); if (S.track) p.set('drive', Math.round(S.track.at)); }
  return '#' + p;
}
let left = Promise.resolve(), leaving = null;
async function note(push) { await left; const h = here(); if (h === location.hash) return; if (push && !showing) history.pushState({ mine: 1 }, '', h); else history.replaceState(history.state, '', h); }
// End and Close go back to where you came from. In a link somebody sent there is no before, so they only close.
function leave() { const mine = history.state?.mine; if (S.track) endDrive(); else clearTrip(); if (mine) { left = new Promise(done => { leaving = done; }); history.back(); } else note(); }
async function show() {
  const p = new URLSearchParams(location.hash.slice(1)), all = S.info.cities, c = all.find(x => x.key === p.get('city')) || all[0], [lat, lon] = (p.get('to') || '').split(',').map(Number), b = c.bbox, mine = ++showing;
  try {
    if (S.city !== c) openCity(c);
    const trip = lat >= b[0] && lat <= b[2] && lon >= b[1] && lon <= b[3];
    if (S.track && !(trip && p.has('drive'))) endDrive();
    if (!trip) { if (S.to) clearTrip(); return; }
    const avoid = p.get('avoid') === '1', name = (p.get('name') || 'Dropped pin').slice(0, 80);
    if (!S.to || S.to.name !== name || Math.abs(S.to.lat - lat) + Math.abs(S.to.lon - lon) > 2e-6 || S.avoid !== avoid) { if (S.track) endDrive(); S.avoid = avoid; await go({ name, detail: '', lat, lon }); if (mine !== showing || !S.to) return; }
    const pick = Math.min(S.routes.length, Math.max(1, parseInt(p.get('route')) || 1)) - 1; if (pick !== S.pick) { S.pick = pick; card(); draw(); }
    if (p.has('drive') && !S.track) { drive(true); const m = Math.min(+p.get('drive') || 0, S.track.total - 30); while (S.glide.a.m < m) S.glide.advance(.25); follow(S.glide.pose()); }
  } finally { if (mine === showing) { showing = 0; note(); } }
}
addEventListener('popstate', () => { if (leaving) { leaving(); leaving = null; note(); } else show(); });
setInterval(() => { if (S.track && !showing) note(); }, 3000);
$('#what').onclick = () => $('#demo').showModal(); $('#demox').onclick = () => $('#demo').close();

// ---- map ----
function marker(cls, html = '') { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return new maplibre.Marker({ element: e, rotationAlignment: cls === 'puck' ? 'map' : 'auto', pitchAlignment: cls === 'puck' ? 'map' : 'auto' }); }
function openCity(c) {
  endDrive(); clearTrip(); S.city = c; S.from = c.start; S.me = null;
  document.querySelectorAll('#cities button').forEach(b => b.setAttribute('aria-pressed', b.dataset.key === c.key));
  const view = { center: [c.view[1], c.view[0]], zoom: c.view[2] - (phone() ? .7 : 0), pitch: 0, bearing: 0 };
  if (!map) {
    maplibre.addProtocol('pmtiles', DEMO.protocol());
    map = window.gpsMap = new maplibre.Map({ container: 'map', style: DEMO.streetsFirst(mapStyle(c.tiles)), ...view, attributionControl: { compact: false }, maxPitch: 70, fadeDuration: 150 });
    DEMO.live();
    map.on('contextmenu', e => dropPin(e.lngLat));
    let hold; map.on('touchstart', e => { clearTimeout(hold); if (e.points.length === 1) hold = setTimeout(() => dropPin(e.lngLat), 600); });
    ['touchend', 'touchmove', 'move'].forEach(n => map.on(n, () => clearTimeout(hold)));
    map.on('pitchend', () => $('#tilt').setAttribute('aria-pressed', map.getPitch() > 20));
    map.on('error', e => { console.warn('map: ' + (e.error && e.error.message)); DEMO.trouble(); });
  } else { map.setStyle(mapStyle(c.tiles)); map.jumpTo(view); }
  origin ||= marker('origin'); if (S.from) origin.setLngLat([S.from.lon, S.from.lat]).addTo(map); else origin.remove();
  chips(); DEMO.idle(c.key);
}
function whenReady(fn) { if (map.getSource('route')) fn(); else map.once('styledata', () => whenReady(fn)); }
const line = c => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: c } });
function draw() {
  whenReady(() => {
    map.getSource('route').setData({ type: 'FeatureCollection', features: S.routes[S.pick] ? [line(S.routes[S.pick].coords)] : [] });
    map.getSource('others').setData({ type: 'FeatureCollection', features: S.track ? [] : S.routes.filter((_, i) => i !== S.pick).map(r => line(r.coords)) });
  });
}
function fit() {
  const b = new maplibre.LngLatBounds(); S.routes.forEach(r => r.coords.forEach(c => b.extend(c)));
  const p = phone() ? { top: 60, left: 50, right: 40, bottom: ($('#trip').offsetHeight || 300) + 40 } : { top: 80, left: 450, right: 90, bottom: 80 };
  map.fitBounds(b, { padding: p, pitch: 0, bearing: 0, duration: 700 });
}

// ---- search ----
function chips() {
  const mine = saved().filter(p => p.city === S.city.key);
  $('#chips').innerHTML = [...mine.map(p => [ICON.star, p]), ...S.city.try.map(p => ['', p])].map(([i, p], n) => `<button type="button" data-n="${n}">${i}${esc(p.name)}</button>`).join('');
  const all = [...mine, ...S.city.try]; $('#chips').onclick = e => { const b = e.target.closest('button'); if (b) go(all[b.dataset.n]); };
}
let ask = 0, found = [], sel = 0;
async function search() {
  const q = $('#q').value.trim(); $('#clear').hidden = !q; const n = ++ask;
  if (q.length < 2) { $('#results').hidden = true; found = []; return; }
  try {
    const near = S.from ? `&lat=${S.from.lat}&lon=${S.from.lon}` : '';
    const r = await api(`api/search?city=${S.city.key}&q=${encodeURIComponent(q)}${near}`); if (n !== ask) return;
    found = [...saved().filter(p => p.city === S.city.key && p.name.toLowerCase().includes(q.toLowerCase())).map(p => ({ ...p, saved: true })), ...r]; sel = 0;
    $('#results').innerHTML = found.map((p, i) => `<button type="button" role="option" aria-selected="${i === 0}" data-i="${i}">${p.saved ? ICON.star : p.detail === 'Street' || p.detail === 'Corner' ? ICON.road : ICON.pin}<span class="grow"><b class="ell">${esc(p.name)}</b><span class="ell">${esc(p.detail)}</span></span></button>`).join('')
      || `<p>Nothing called “${esc(q)}” on this map.</p>`;
    $('#results').hidden = false;
  } catch (e) { if (n === ask) toast(e.message); }
}
$('#q').addEventListener('input', () => { clearTimeout(search.t); search.t = setTimeout(search, 110); });
$('#q').addEventListener('keydown', e => {
  if (e.key === 'Escape') { $('#q').value = ''; search(); }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && found.length) { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length; document.querySelectorAll('#results button').forEach((b, i) => b.setAttribute('aria-selected', i === sel)); }
});
$('#find').onsubmit = async e => { e.preventDefault(); clearTimeout(search.t); await search(); if (found[sel]) go(found[sel]); };
$('#clear').onclick = () => { $('#q').value = ''; search(); $('#q').focus(); };
$('#results').onclick = e => { const b = e.target.closest('button'); if (b) go(found[b.dataset.i]); };
async function dropPin(at) { if (S.track) return; try { go({ ...await api(`api/where?city=${S.city.key}&lat=${at.lat}&lon=${at.lng}`), detail: 'Dropped pin', lat: at.lat, lon: at.lng }); } catch (e) { toast(e.message); } }

// ---- choosing a route ----
async function go(place) {
  const first = !S.to;
  $('#q').value = ''; $('#q').blur(); $('#results').hidden = true; $('#clear').hidden = true;
  
  S.to = place; flag ||= marker('flag'); flag.setLngLat([place.lon, place.lat]).addTo(map); await plan(); note(first); focusOn(S.to ? '#options button' : '#chips button');
}
async function plan() {
  const to = S.to;
  try { const { routes } = await api('api/route', { city: S.city.key, points: [S.from, to], avoid_highways: S.avoid }); if (S.to !== to) return; S.routes = routes; S.pick = 0; }
  catch (e) { toast(e.message); if (!S.routes.length) clearTrip(); return; }
  document.body.classList.add('trip'); $('#browse').hidden = true; $('#trip').hidden = false; card(); draw(); fit();
}
function card() {
  const best = S.routes.reduce((n, o, i) => o.duration_s < S.routes[n].duration_s ? i : n, 0), r = S.routes[S.pick], kept = saved().some(p => p.name === S.to.name && p.city === S.city.key);
  $('#trip').innerHTML = `<div class="row"><div class="grow"><div class="to ell">${esc(S.to.name)}</div><div class="from ell">from ${esc(S.from.name)}</div></div>
    <button class="round" data-do="save" aria-pressed="${kept}" aria-label="Save place"${kept ? ' style="color:var(--ice)"' : ''}>${ICON.star}</button><button class="round" data-do="close" aria-label="Close"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div id="options">${S.routes.map((o, i) => `<button data-pick="${i}" aria-pressed="${i === S.pick}"><span class="t num">${minutes(o.duration_s)}</span><span class="v grow"><b class="ell" style="display:block">${o.via ? 'via ' + esc(o.via) : 'Route ' + (i + 1)}</b><span class="num">${miles(o.distance_m)} · arrive ${clock(o.duration_s)}</span></span>${i === best && S.routes.length > 1 ? '<span class="pill ok plain">Fastest</span>' : ''}</button>`).join('')}</div>
    ${r.map_s ? `<p class="fit dim">Times fit ${S.learn.demo ? 'made-up trips' : 'how you drive'}. The map alone says ${minutes(r.map_s)}.</p>` : ''}
    <div class="line"><span>Avoid highways</span><button class="toggle" role="switch" aria-checked="${S.avoid}" aria-label="Avoid highways" data-do="avoid"></button></div>
    <div class="go"><button data-do="demo" class="primary">Demo drive</button></div>
    <div id="steps">${r.steps.map(s => `<div>${TURN[s.turn] || TURN.straight}<span>${esc(s.text)}</span>${s.length_m > 15 ? `<em class="num">${feet(s.length_m)}</em>` : ''}</div>`).join('')}</div>`;
}
$('#trip').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.pick) { S.pick = +b.dataset.pick; card(); draw(); note(); focusOn(`[data-pick="${S.pick}"]`); return; }
  const d = b.dataset.do;
  if (d === 'close') leave();
  if (d === 'avoid') { S.avoid = !S.avoid; plan().then(() => { note(); focusOn('[data-do=avoid]'); }); }
  if (d === 'demo') { drive(true); note(true); focusOn('#end'); }
  if (d === 'save') { const l = saved(), i = l.findIndex(p => p.name === S.to.name && p.city === S.city.key); if (i >= 0) l.splice(i, 1); else l.unshift({ name: S.to.name, detail: S.to.detail, lat: S.to.lat, lon: S.to.lon, city: S.city.key }); kept = l.slice(0, 50); toast(i >= 0 ? 'Removed' : 'Saved until you refresh'); card(); focusOn('[data-do=save]'); chips(); }
};
function clearTrip() { S.routes = []; S.to = null; S.pick = 0; document.body.classList.remove('trip'); $('#trip').hidden = true; $('#browse').hidden = false; if (flag) flag.remove(); if (map) draw(); focusOn('#chips button'); }

// ---- driving ----
function drive(demo) {
  S.track = new Track(S.routes[S.pick]); S.glide = demo ? new Glide(S.track) : null; S.said = ''; S.times = 1;
  document.body.classList.add('driving'); $('#panel').hidden = true; $('#drive').hidden = false; $('#faster').hidden = !demo; $('#faster').textContent = '1x'; origin.remove(); draw();
  puck ||= marker('puck', PUCK); const p = demo ? S.glide.pose() : S.track.point(0); puck.setLngLat(p.at).setRotation(p.heading).addTo(map); hud(0);
  map.jumpTo({ ...cam(p), zoom: 15 }); map.easeTo({ ...cam(p), duration: 1200 });
  roll();
}
function cam(p) { return { center: p.at, ...(calm.matches ? { bearing: 0, pitch: 0 } : { bearing: p.bearing ?? p.heading, pitch: 60 }), zoom: phone() ? 16.2 : 16.7, padding: { top: Math.round(innerHeight * .42), bottom: 0, left: 0, right: 0 } }; }
// Demo drive, once per screen frame. It waits for the opening zoom to land.
function roll() {
  let last = 0, landed = false;
  const loop = now => { if (follow(S.glide.advance(landed ? Math.min(.1, (now - last) / 1000) : 0), landed).done) return; landed ||= !map.isMoving(); last = now; frame = requestAnimationFrame(loop); };
  cancelAnimationFrame(frame); frame = requestAnimationFrame(loop);
}
function follow(p, move = true) { if (move) { map.jumpTo(cam(p)); puck.setLngLat(p.at).setRotation(p.heading); hud(p.mph); } return p; }
// For filming and tests: hold the running demo drive at exactly t seconds and get back where everything is. null lets it run again.
window.__sparkGpsSetTime = t => {
  if (!S.glide) return null; cancelAnimationFrame(frame); map.stop();
  if (t === null) { roll(); return null; }
  if (!(Number.isFinite(t) && t >= 0)) throw new RangeError('the demo time is a number of seconds, 0 or more');
  return follow(S.glide.seek(t));
};
function hud(mph) {
  const s = S.track.status(), set = (q, v) => { const e = $(q); if (e.textContent !== v) e.textContent = v; };
  if (hud.step !== s.step) { hud.step = s.step; $('#turnicon').innerHTML = TURN[s.step.turn] || TURN.straight; set('#turntext', s.step.text); }
  set('#turndist', s.arrived ? 'Arrived' : s.toTurn < 12 ? 'Now' : feet(s.toTurn)); set('#mph', String(Math.round(mph)));
  if (hud.then !== s.then || hud.wide !== innerWidth) { hud.then = s.then; hud.wide = innerWidth; $('#then').hidden = !s.then; if (s.then) $('#then').innerHTML = 'Then ' + (TURN[s.then.turn] || TURN.straight) + esc(s.then.name || s.then.text); $('#then').style.top = $('#turn').offsetTop + $('#turn').offsetHeight + 8 + 'px'; }
  $('#limit').hidden = !s.limit; if (s.limit) { set('#limit b', String(s.limit)); $('#limit').classList.toggle('over', mph > s.limit + 5); }
  $('#eta').classList.toggle('there', s.arrived); set('#mins', s.arrived ? 'You made it' : minutes(s.seconds)); set('#rest', s.arrived ? esc(S.to.name) : `${miles(s.left)} · ${clock(s.seconds)}`);
  const call = s.arrived ? 'You have arrived' : s.toTurn < 40 ? s.step.text : s.toTurn < 420 && s.toTurn > 200 ? 'In ' + feet(s.toTurn).replace('ft', 'feet').replace('mi', 'miles') + ', ' + s.step.text : '';
  const key = s.step.index + (s.toTurn < 40 ? 'now' : 'soon'); if (call && key !== S.said) { S.said = key; speak(call); }
}
function endDrive() {
  if (!S.track) return; cancelAnimationFrame(frame); S.track = S.glide = null; hud.step = hud.then = null;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  document.body.classList.remove('driving'); $('#drive').hidden = true; $('#panel').hidden = false; puck.remove(); if (S.from) origin.setLngLat([S.from.lon, S.from.lat]).addTo(map);
  map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); draw(); if (S.routes.length) { card(); fit(); focusOn('[data-do=demo]'); }
}
$('#end').onclick = leave;
$('#faster').onclick = () => { S.times = { 1: 4, 4: 10, 10: 1 }[S.times]; $('#faster').textContent = S.times + 'x'; S.glide.speed(S.times); };
// Spoken turns use a voice that is stored on this device; voices that need the internet are skipped.
function speak(t) { if (!S.voice || !('speechSynthesis' in window)) return; const v = speechSynthesis.getVoices().filter(x => x.localService && x.lang.startsWith('en')); if (!v.length) return; const u = new SpeechSynthesisUtterance(t); u.voice = v.find(x => x.default) || v[0]; speechSynthesis.cancel(); speechSynthesis.speak(u); }
function voiceButton() { $('#voice').innerHTML = S.voice ? ICON.sound : ICON.mute; $('#voice').setAttribute('aria-pressed', S.voice); }
$('#voice').onclick = () => { S.voice = !S.voice; voiceButton(); if (S.voice) { if (!('speechSynthesis' in window) || !speechSynthesis.getVoices().some(x => x.localService && x.lang.startsWith('en'))) toast('No offline voice on this device'); S.said = ''; } };

// ---- location, tilt, privacy ----
$('#tilt').onclick = () => { const on = map.getPitch() < 20; map.easeTo({ pitch: on ? 58 : 0, zoom: on ? Math.max(15, map.getZoom()) : map.getZoom(), duration: 700 }); };
// Count what this page really asked for, and from whom.
const hosts = {}; let bytes = 0; const count = e => { try { const u = new URL(e.name); if (u.protocol.startsWith('http')) { hosts[u.host] = (hosts[u.host] || 0) + 1; bytes += e.transferSize || 0; } } catch { /* not a web address */ } };
performance.setResourceTimingBufferSize(5000); new PerformanceObserver(l => { l.getEntries().forEach(count); tell(); }).observe({ type: 'resource', buffered: true });
function tell() { const out = Object.entries(hosts).filter(([h]) => h !== location.host).reduce((n, x) => n + x[1], 0); $('#outside').textContent = out; $('#local').textContent = `${hosts[location.host] || 0} requests went to this site, ${location.host}, for ${(bytes / 1e6).toFixed(1)} MB.`; $('#private').className = 'pill ' + (out ? 'bad' : 'ok'); $('#private span').textContent = out + ' requests to other sites'; }
$('#private').onclick = () => { tell(); $('#about').showModal(); api('api/learn').then(showLearn).catch(e => toast(e.message)); };
function showLearn(d) {
  S.learn = d; $('#learn').setAttribute('aria-checked', d.on); $('#clearlearn').hidden = !d.rows.length;
  $('#learnsays').textContent = d.trouble || (d.demo ? 'These trips are made up. Your demo drives are not added. ' : '') + (d.on ? 'In the installed app it adds up how long your real drives take on each kind of road, by time of day, and keeps that on your own computer, without where or when you drove.' : 'Off. The times come from the map alone.');
  $('#pace').innerHTML = d.rows.length ? `<table><thead><tr><th>Road</th><th>When</th><th>Speed</th><th>Than map</th></tr></thead><tbody>${d.rows.map(r => { const p = Math.round(r.longer * 100); return `<tr><td>${esc(r.road)}</td><td>${esc(r.when)}</td><td class="num">${Math.round(r.mps * 2.23694)} mph</td><td class="num">${p ? Math.abs(p) + '% ' + (p > 0 ? 'longer' : 'shorter') : 'the same'}</td></tr>`; }).join('')}</tbody></table><p class="fine dim num">Learned from ${miles(d.meters)}${d.on ? '' : '. Not used while it is off'}.</p>` : d.on ? '<p class="fine dim">Nothing learned. Refresh the page to get the made-up trips back.</p>' : '';
}
const learn = what => api('api/learn', { do: what }).then(d => { showLearn(d); if (S.to && !S.track) plan(); return d; }).catch(e => toast(e.message));
$('#learn').onclick = () => learn(S.learn.on ? 'off' : 'on');
$('#clearlearn').onclick = () => learn('clear').then(d => d && toast('Cleared')); $('#aboutx').onclick = () => $('#about').close();
$('#forget').onclick = () => { kept = []; chips(); toast('Forgotten'); };

voiceButton();
api('api/info').then(d => {
  S.info = d; S.learn = d.learn; $('#cities').hidden = d.cities.length < 2; $('#cities').innerHTML = d.cities.map(c => `<button type="button" data-key="${esc(c.key)}">${esc(c.name)}</button>`).join('');
  $('#cities').onclick = e => { const b = e.target.closest('button'); if (b) { openCity(d.cities.find(c => c.key === b.dataset.key)); note(true); } };
  show().catch(DEMO.noMap);
}).catch(DEMO.noMap);
