/* Made by tools/web_demo/build.py in https://github.com/sparkoslab/spark-security-cams. Don't edit this copy. Free for personal use: PolyForm Noncommercial 1.0.0. */
const DEMO_DATA = {"LOOP":40.0,"COMES":6.0,"STEPS":23,"PACE":0.4,"GONE":19.200000000000003,"CAMERAS":[{"id":"door","name":"Front Door","online":true},{"id":"living","name":"Living Room","online":true},{"id":"kitchen","name":"Kitchen","online":true},{"id":"shop","name":"Workshop","online":true},{"id":"drive","name":"Driveway","online":true},{"id":"yard","name":"Backyard","online":true}],"ALWAYS":[{"id":"car","camera":"drive","label":"Car","start":-1920.0,"end":-1890.0}],"EVENT":{"Person":"door_16","Car":"drive"},"WALK":["door_empty","door_00","door_01","door_02","door_03","door_04","door_05","door_06","door_07","door_08","door_09","door_10","door_11","door_12","door_13","door_14","door_15","door_16","door_17","door_18","door_19","door_20","door_21","door_22"]};
/* Stands in for the server, so the same page runs with none. build.py puts the data above this file and the app's own script below it.
   It is app/spark_cams/demo.py and the matching parts of app/server.py and app/spark_cams/web.py, function for function. Nothing is stored and
   nothing is sent. app/tests/test_web_demo.py asks this and the real demo server the same questions at the same moments and compares every answer. */
const DEMO = (() => {
  const D = DEMO_DATA, now = () => Date.now() / 1000;
  /* The real demo house begins when its server starts. This one begins every day at 12:00 UTC, so the same alert has the same address after a refresh and in a shared link. */
  const DAY = 86400, NOON = 43200, born = Math.floor((now() - NOON) / DAY) * DAY + NOON;

  /* ---- demo.py ---- */
  function step(at) {
    let t = (at - born) % D.LOOP; if (t < 0) t += D.LOOP;                                      // Python's %
    return D.COMES <= t && t < D.GONE ? Math.min(Math.trunc((t - D.COMES) / D.PACE), D.STEPS - 1) : null;
  }
  function events() {
    const at = now(), newest = Math.trunc((at - born) / D.LOOP), out = [];
    for (let i = newest; i > Math.max(-1, newest - 11); i--) {
      const start = born + i * D.LOOP + D.COMES, end = start + D.GONE - D.COMES;
      if (start <= at && out.length < 10) out.push({ id: 'visit-' + i, camera: 'door', label: 'Person', start, end: end <= at ? end : null });
    }
    return [...out, ...D.ALWAYS.map(e => ({ ...e, start: born + e.start, end: born + e.end }))];
  }
  const view = cam => { const n = step(now()); return cam !== 'door' ? cam : n === null ? 'door_empty' : 'door_' + String(n).padStart(2, '0'); };

  /* ---- server.py and web.py ---- */
  const status = () => ({ demo: true, ready: true, error: '', cameras: D.CAMERAS, events: events().sort((a, b) => b.start - a.start) });
  function picture(path, arg) {
    if (path === '/api/event') {
      const e = events().find(x => x.id === arg('id'));
      return e ? D.EVENT[e.label] : { missing: 'no such event' };
    }
    const cam = arg('cam');
    return D.CAMERAS.some(c => c.id === cam) ? view(cam) : { missing: 'no such camera' };
  }
  const answer = (code, data, url) => ({ status: code, ok: code === 200, url, json: async () => data });
  async function ask(what) {
    const [, where, query = ''] = /^([^?#]*)(?:\?([^#]*))?/.exec(what), q = new URLSearchParams(query);
    let path; try { path = decodeURIComponent('/' + where); } catch { path = ''; }
    const arg = k => q.getAll(k).find(v => v !== '') ?? '';                                    // an empty one doesn't count, as in Python
    if (path === '/api/status') return answer(200, status());
    if (!['/api/picture', '/api/stream', '/api/event'].includes(path)) return answer(404, { error: 'not found' });
    const name = picture(path, arg);
    if (name.missing) return answer(404, { error: name.missing });
    try { return answer(200, { picture: name }, await photo(name)); } catch (e) { return answer(503, { error: e.message }); }
  }

  /* ---- the pictures: each is loaded once, from this page's own address ---- */
  const photos = new Map(), kept = [];
  function photo(name) {
    if (!photos.has(name)) photos.set(name, new Promise((good, bad) => {
      const i = new Image(), url = `house/${name}.webp`;
      i.onload = () => good(url); i.onerror = () => { photos.delete(name); bad(new Error("The picture didn't load")); };
      i.src = url; kept.push(i);                                                               // kept, so the browser doesn't ask for it again
    }));
    return photos.get(name);
  }
  async function early() {                                                                     // the visitor's walk, one picture after another, so it doesn't stutter later
    for (const name of D.WALK) await photo(name).catch(() => {});
  }

  /* ---- the live feed: looks twice a second, as the real demo does, and speaks when something has changed ---- */
  function live() {
    const feed = { onmessage: null }; let last = '';
    const look = () => { const data = JSON.stringify(status()); if (data !== last) { last = data; feed.onmessage?.({ data }); } };
    setTimeout(look); setInterval(look, 500);
    return feed;
  }

  /* ---- the big picture: an alert, or the live view at 3 pictures a second, about what the real app gave with Frigate ---- */
  const RATE = 3; let timer, turn = 0;
  function show(img, src) {
    clearInterval(timer); const mine = ++turn; let busy = false;
    img.removeAttribute('src');
    if (!src) return;
    const next = async () => {
      if (busy) return; busy = true;
      const r = await ask(src); busy = false;
      if (mine !== turn) return;
      if (!r.ok) { clearInterval(timer); img.dispatchEvent(new Event('error')); } else if (img.getAttribute('src') !== r.url) img.src = r.url;
    };
    next(); if (src.startsWith('api/stream')) timer = setInterval(next, 1000 / RATE);
  }
  return { ask, live, show, early, born };
})();
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const set = (el, t) => { if (el.textContent !== t) el.textContent = t; };
const icon = d => `<svg class="i" viewBox="0 0 24 24">${d}</svg>`;
const ICON = {
  Person: icon('<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20c.6-4 3.3-6 7-6s6.4 2 7 6"/>'),
  Car: icon('<path d="M4 16v-3l2-5.5h12L20 13v3zM4 13h16M7 16v2M17 16v2"/>'),
  other: icon('<path d="M3 12h4l3-7 4 14 3-7h4"/>'),
};
const clock = (t, sec) => new Date(t * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', ...(sec && { second: '2-digit' }) });
function day(t) {
  const noon = d => new Date(d).setHours(12, 0, 0, 0), days = Math.round((noon(Date.now()) - noon(t * 1000)) / 864e5);
  return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : new Date(t * 1000).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}
let hush;
function toast(t) { $('#toast').textContent = t; $('#toast').classList.add('on'); clearTimeout(hush); hush = setTimeout(() => $('#toast').classList.remove('on'), 5000); }

let s = { cameras: [], events: [] }, known = null, view = null, lost = false, landed = false;
const tiles = new Map();
const nameOf = id => s.cameras.find(c => c.id === id)?.name ?? id;

/* one tile = one still picture, asked for again a second after it arrived. A stream per tile would use up the browser's six connections. */
class Tile {
  constructor(cam) {
    this.cam = cam; this.ok = null;
    this.el = document.createElement('button'); this.el.className = 'cam'; this.el.dataset.cam = cam.id;
    this.el.innerHTML = '<img alt="" hidden><span class="none">Connecting</span><span class="pill state">Connecting</span><span class="n ell"></span><span class="t num"></span>';
    this.el.onclick = () => go('cam', this.cam.id);
    this.run();
  }
  get(q) { return this.el.querySelector(q); }
  async run() {
    do {
      let rest = 1000;
      if (!document.hidden && !view) {
        try {
          const r = await DEMO.ask('api/picture?cam=' + encodeURIComponent(this.cam.id));
          if (!r.ok) throw new Error((await r.json()).error);
          const img = this.get('img');
          if (img.getAttribute('src') !== r.url) { img.src = r.url; await img.decode(); }
          img.hidden = false;
          this.ok = true; set(this.get('.t'), clock(Date.now() / 1000, true));
        } catch (e) { this.ok = false; this.why = lost ? 'The Spark Cams server stopped' : e.message; rest = 4000; }
        this.draw();
      }
      await new Promise(f => setTimeout(f, rest));
    } while (tiles.get(this.cam.id) === this);
  }
  draw() {
    const now = s.events.find(e => e.camera === this.cam.id && e.end === null), up = this.ok && this.cam.online !== false;
    set(this.get('.n'), this.cam.name);
    this.el.classList.toggle('busy', !!(up && now)); this.el.classList.toggle('off', this.ok !== null && !up);
    const [word, tone] = this.ok === null ? ['Connecting', ''] : !up ? ['Offline', 'bad'] : now ? [now.label, 'live'] : ['Live', 'ok'];
    this.get('.state').className = 'pill state ' + tone; set(this.get('.state'), word);
    this.get('.none').hidden = !!up; if (!up && this.ok !== null) set(this.get('.none'), this.ok ? 'No picture from this camera right now' : this.why || 'No picture');
    this.el.setAttribute('aria-label', `${this.cam.name}, ${word}`);
  }
}

function draw() {
  $('#demo').hidden = !s.demo;
  const trouble = lost ? 'The Spark Cams server stopped answering' : s.error;
  $('#trouble').hidden = !trouble; set($('#trouble'), trouble ? trouble[0].toUpperCase() + trouble.slice(1) + '. Trying again.' : '');
  for (const [id, t] of tiles) if (!s.cameras.some(c => c.id === id)) { tiles.delete(id); t.el.remove(); }
  s.cameras.forEach((c, i) => {
    let t = tiles.get(c.id);
    if (!t) tiles.set(c.id, t = new Tile(c));
    t.cam = c; if ($('#grid').children[i] !== t.el) $('#grid').insertBefore(t.el, $('#grid').children[i] ?? null);
    t.draw();
  });
  const up = s.cameras.filter(c => c.online !== false).length, all = s.cameras.length;
  $('#count').className = 'pill ' + (lost || !s.ready ? '' : !all ? 'warn' : up === all ? 'ok' : up ? 'warn' : 'bad');
  set($('#count'), lost || !s.ready ? 'Connecting' : !all ? 'No cameras' : `${up} of ${all} online`);
  let last = '', html = '';
  for (const e of s.events) {
    const d = day(e.start);
    if (d !== last) { html += `${last ? '</div>' : ''}<h2 class="h">${d}</h2><div class="glass">`; last = d; }
    html += `<button class="ev ${e.end === null ? 'now' : ''}" data-id="${esc(e.id)}"><i>${ICON[e.label] ?? ICON.other}</i><span class="grow"><b class="ell">${esc(e.label)}</b><span class="dim ell">${esc(nameOf(e.camera))}</span></span><span class="dim num">${e.end === null ? 'Now' : clock(e.start)}</span></button>`;
  }
  html = html ? html + '</div>' : s.ready ? '<h2 class="h">Today</h2><div class="glass empty">No alerts yet</div>' : '';
  if ($('#log').dataset.html !== html) {
    const at = document.activeElement?.closest('.ev')?.dataset.id;           // the list is written anew: whoever was on an alert with the keyboard stays there
    $('#log').innerHTML = html; $('#log').dataset.html = html;
    if (at) [...document.querySelectorAll('.ev')].find(b => b.dataset.id === at)?.focus({ preventScroll: true });
  }
  arrows();
}
$('#log').onclick = e => { const b = e.target.closest('.ev'); if (b) go('alert', b.dataset.id); };

/* one camera, full size: a live stream, or the picture of an alert */
function open(id, src, when, alert) {
  view = { id, src, alert }; const p = $('#bigpic');
  set($('#bigname'), nameOf(id)); set($('#bigtime'), when); p.alt = when + ', ' + nameOf(id);
  $('#bignone').hidden = true; p.hidden = false; DEMO.show(p, src);
  $('#golive').hidden = !alert; arrows();
  if (!$('#big').open) { $('#big').showModal(); $('#big').append($('#toast')); }      // an open dialog covers the page, so new alerts are announced inside it
}
/* up and down: the camera before and after, or the newer and the older alert. Cameras go round; alerts have a first and a last. */
function neighbor(by) {
  if (!view) return null;
  const list = view.alert ? s.events : s.cameras, n = list.length, i = list.findIndex(x => x.id === (view.alert ?? view.id));
  return i < 0 || n < 2 ? null : view.alert ? list[i + by] : list[(i + by + n) % n];
}
function arrows() {
  for (const [el, by, cam, alert] of [[$('#prev'), -1, 'Previous camera', 'Newer alert'], [$('#next'), 1, 'Next camera', 'Older alert']]) {
    el.hidden = (view?.alert ? s.events : s.cameras).length < 2;
    el.setAttribute('aria-label', view?.alert ? alert : cam); el.setAttribute('aria-disabled', !neighbor(by));
  }
}
const show = id => open(id, `api/stream?cam=${encodeURIComponent(id)}&t=${Date.now()}`, 'Live');
function look(id) { const e = s.events.find(x => x.id === id); open(e.camera, 'api/event?id=' + encodeURIComponent(id), `${e.label}, ${day(e.start)} ${clock(e.start)}`, id); }
function turn(by) { const x = neighbor(by); if (x) go(view.alert ? 'alert' : 'cam', x.id); }

/* every place has an address, #cam/door or #alert/123, so a refresh, Back, Forward and a shared link keep your place */
const page = () => location.pathname + location.search;
function go(kind, id) {
  const to = `#${kind}/${encodeURIComponent(id)}`;
  if (view) history.replaceState(history.state, '', to); else history.pushState({ inside: true }, '', to);      // Back always leads to all cameras
  kind === 'cam' ? show(id) : look(id);
}
function arrive() {
  const [, kind, key] = /^#(cam|alert)\/(.+)$/.exec(location.hash) ?? [];
  let id; try { id = decodeURIComponent(key ?? ''); } catch { id = ''; }
  if (kind === 'cam' && s.cameras.some(c => c.id === id)) return show(id);
  if (kind === 'alert' && s.events.some(e => e.id === id)) return look(id);
  if (kind) { history.replaceState(null, '', page()); toast(kind === 'cam' ? 'That camera is not here' : 'That alert is no longer in the list'); }
  if (view) { leave(); $('#big').close(); }
}
addEventListener('popstate', () => { if (landed) arrive(); });
$('#bigpic').onerror = () => {
  if (!view) return;
  const was = view.src, live = was.startsWith('api/stream');
  $('#bigpic').hidden = true; $('#bignone').hidden = false; set($('#bignone'), live ? 'No picture from this camera right now. Trying again.' : 'This alert has no picture.');
  if (live) setTimeout(() => { if (view?.src === was) show(view.id); }, 4000);
};
$('#close').onclick = () => $('#big').close();
$('#golive').onclick = () => go('cam', view.id);
$('#prev').onclick = () => turn(-1); $('#next').onclick = () => turn(1);
function leave() { view = null; DEMO.show($('#bigpic')); document.body.append($('#toast')); }
$('#big').addEventListener('close', () => {
  if (!view || $('#big').open) return;                                     // Back closed it. This news comes a moment late, when Forward may have opened it again
  leave();
  history.state?.inside ? history.back() : history.replaceState(null, '', page());
});
$('#big').addEventListener('keydown', e => { if ($('#next').hidden) return; if (e.key === 'ArrowRight' || e.key === 'ArrowDown') turn(1); if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') turn(-1); });
document.addEventListener('visibilitychange', () => { if (view?.src.startsWith('api/stream')) document.hidden ? DEMO.show($('#bigpic')) : show(view.id); });

/* the server says when something changed; alerts are the events this page has not seen before */
const live = DEMO.live();
live.onmessage = m => {
  lost = false; s = JSON.parse(m.data);
  const fresh = known ? s.events.filter(e => !known.has(e.id)) : [];
  if (s.ready) known = new Set([...(known ?? []), ...s.events.map(e => e.id)]);
  draw();
  if (s.ready && !landed) { landed = true; arrive(); }
  if (fresh.length) toast(fresh.length === 1 ? `${fresh[0].label} at ${nameOf(fresh[0].camera)}` : `${fresh.length} new alerts`);
};
document.readyState === 'complete' ? DEMO.early() : addEventListener('load', DEMO.early);      // the big picture's first steps, once the page is up
