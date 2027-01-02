/* Made by tools/web_demo/build.py in https://github.com/sparkoslab/spark-printer. Don't edit this copy. Free for personal use: PolyForm Noncommercial 1.0.0. */
const DEMO_DATA = {"FAST":10,"MINUTES":220,"LAYERS":412,"PACE":{"1":0.6,"2":1.0,"3":1.24,"4":1.55},"STAGES":{"1":"Leveling the bed","2":"Heating the bed","3":"Checking vibration","4":"Changing filament","5":"Paused by the file","6":"Paused: filament ran out","7":"Heating the nozzle","8":"Calibrating extrusion","9":"Scanning the bed","10":"Checking the first layer","11":"Checking the plate","12":"Calibrating the lidar","13":"Homing","14":"Cleaning the nozzle","15":"Checking the nozzle temperature","16":"Paused","17":"Paused: front cover fell off","18":"Calibrating the lidar","19":"Calibrating flow","20":"Paused: nozzle temperature problem","21":"Paused: bed temperature problem","22":"Unloading filament","23":"Paused: skipped step","24":"Loading filament","25":"Calibrating motor noise","26":"Paused: AMS lost","27":"Paused: fan too slow","28":"Paused: chamber temperature problem","29":"Cooling the chamber","32":"Paused: filament around the nozzle","33":"Paused: cutter problem","34":"Paused: first layer problem","35":"Paused: nozzle clog"},"done":0.58,"printer":{"state":"RUNNING","stage":0,"nozzle":220.0,"nozzleGoal":220.0,"bed":55.0,"bedGoal":55.0,"speed":2,"light":true,"backup":false,"jammed":false,"fans":{"part":100,"aux":67,"chamber":40}},"view":{"state":"printing","stage":"","job":"Twisted Planter","percent":0,"minutes":220,"layer":0,"layers":412,"temps":{"nozzle":[220,220],"bed":[55,55],"chamber":[32,null]},"speed":2,"light":true,"fans":{"part":100,"aux":67,"chamber":40},"ams":[{"name":"AMS A","slots":[{"name":"A1","loaded":true,"type":"PLA","label":"PLA Basic","filament":"PLA Basic","max_temp":240,"color":"#12a5a5","left":64,"grams":640,"active":true},{"name":"A2","loaded":true,"type":"PLA","label":"PLA Matte","filament":"PLA Matte","max_temp":240,"color":"#f2efe6","left":91,"grams":910,"active":false},{"name":"A3","loaded":true,"type":"PETG","label":"PETG HF","filament":"PETG HF","max_temp":240,"color":"#3f6fd9","left":38,"grams":380,"active":false},{"name":"A4","loaded":true,"type":"PLA","label":"PLA Basic","filament":"PLA Basic","max_temp":240,"color":"#12a5a5","left":88,"grams":880,"active":false}],"temp":24.5,"humidity":18,"air":"dry","drying":0}],"backup_on":false,"nozzle_size":"0.4","problem":"","job_key":"1|Twisted Planter|Twisted Planter.gcode.3mf"},"FIRE":{"NOZZLE_MAX":320,"BED_MAX":120,"CHAMBER_MAX":70,"MAX_HOLD_S":4,"OVER_TARGET":25,"SUSTAIN_S":30,"HOT_WHEN_OFF":80,"SAME_ALARM_S":600},"HOST":"PRINTER-ADDRESS","GUARD":{"wait":8,"settle":12,"TRIES":2,"TAKE_S":60,"BED_DROP":5},"JAM":"0700-8004","slot":"A1","ready":["A4"],"pictures":{"0":[0,1,2,3],"1":[0,1,2,3],"2":[0,1,2,3],"3":[0],"4":[0,1,2,3],"6":[0,1,2,3],"8":[0,1,2,3],"10":[0,1,2,3],"12":[0,1,2,3],"14":[0,1,2,3],"16":[0,1,2,3],"18":[0,1,2,3],"20":[0,1,2,3],"22":[0,1,2,3],"24":[0,1,2,3],"26":[0,1,2,3],"28":[0,1,2,3],"30":[0,1,2,3],"32":[0,1,2,3],"34":[0,1,2,3],"36":[0,1,2,3],"38":[0,1,2,3],"39":[0,1,2,3]}};
/* Stands in for server.py, so the same page runs with no server. build.py puts the data above this file and the app's own script below it.
   It is the demo printer, the fire watch and the AMS guard from spark_printer/, second for second. Everything lives in memory: nothing is
   stored, nothing is sent, and a refresh starts the print over. tests/test_web_demo.py plays whole prints against the real server and compares. */
const DEMO = (() => {
  const D = DEMO_DATA, clock = () => Date.now() / 1000;
  const even = x => { const n = Math.floor(x), d = x - n; return d < .5 ? n : d > .5 ? n + 1 : n + n % 2; };                                        // Python's round(x)
  const tenth = x => Number.isInteger(x * 4) && !Number.isInteger(x * 2) ? even(x * 10) / 10 : +x.toFixed(1);                                     // Python's round(x, 1)
  const fail = (code, text) => { throw Object.assign(new Error(text), { code }); }, F = c => even(c * 9 / 5 + 32);

  /* ---- spark_printer/demo.py: the pretend printer ---- */
  let p, on, error, stuck, done, then, wait, hot;
  function begin(now) { p = { ...D.printer, fans: { ...D.printer.fans } }; on = true; error = ''; stuck = false; done = D.done; then = now; wait = 0; tick(now); }
  function tick(now) {
    if (!on) return;
    const gone = Math.max(0, now - then); then = now;
    if (p.state === 'RUNNING') {
      done += gone * D.FAST / 60 / D.MINUTES * D.PACE[p.speed];
      if (done >= 1) { done = 1; p.state = 'FINISH'; p.nozzleGoal = p.bedGoal = 0; wait = now + 25; }
    } else if (p.state === 'FINISH' && now > wait) { done = 0; Object.assign(p, { state: 'PREPARE', stage: 2, nozzleGoal: D.printer.nozzleGoal, bedGoal: D.printer.bedGoal }); wait = now + 15; }
    else if (p.state === 'PREPARE' && now > wait) { p.state = 'RUNNING'; p.stage = 0; }
    for (const [k, off] of [['nozzle', 0], ['bed', 2]]) {
      const goal = p[k + 'Goal'] || 30, have = p[k] + (goal - p[k]) * Math.min(1, gone / 6);
      p[k] = tenth(have + (Math.abs(goal - have) < 2 ? .4 * Math.sin(now / 3 + off) : 0));
    }
    if (stuck) p.nozzle = tenth(Math.min(hot + gone * 14, 380));
    hot = p.nozzle;
    Object.assign(p, { percent: Math.floor(done * 100), minutes: Math.ceil((1 - done) * D.MINUTES / D.PACE[p.speed]), layer: Math.min(D.LAYERS, Math.floor(done * D.LAYERS)) });
  }
  function powerOff(now) { tick(now); on = false; error = 'the printer has no power'; stuck = false; }
  function jam() { if (p.state === 'RUNNING') Object.assign(p, { state: 'PAUSE', stage: 0, jammed: true }); }
  const whole = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
  function command(name, value, now) {
    tick(now);
    if (!(['pause', 'resume'].includes(name) || name === 'speed' && whole(value, 4) && value || ['backup', 'light'].includes(name) && typeof value === 'boolean' || typeof name === 'string' && Object.hasOwn(p.fans, name) && whole(value, 100))) fail(400, 'unknown command');
    if (name === 'pause') { if (p.state === 'RUNNING') { p.state = 'PAUSE'; p.stage = 16; } }
    else if (name === 'resume') { if (p.state === 'PAUSE') Object.assign(p, { state: 'RUNNING', stage: 0, jammed: false }); }
    else if (name === 'backup' || name === 'speed' || name === 'light') p[name] = value;
    else p.fans[name] = even(even(value * 15 / 100) / 15 * 100);                                                                                   // the printer counts in 15 steps
  }
  const STATE = { RUNNING: 'printing', PAUSE: 'paused', PREPARE: 'preparing', FINISH: 'finished' };
  function view() {
    const state = STATE[p.state], busy = state !== 'finished';
    return { ...D.view, state, stage: busy ? D.STAGES[p.stage] || '' : '', percent: p.percent, minutes: busy ? p.minutes : null, layer: p.layer,
      temps: { nozzle: [even(p.nozzle), p.nozzleGoal], bed: [even(p.bed), p.bedGoal], chamber: D.view.temps.chamber }, speed: p.speed, light: p.light, fans: { ...p.fans }, backup_on: p.backup, problem: p.jammed ? D.JAM : '' };
  }

  /* ---- spark_printer/fire_safety.py: the fire watch ---- */
  const C = D.FIRE, loaded = D.view.ams.flatMap(u => u.slots).find(x => x.active);
  let alarm = null, events = [], plug = { error: 'not asked yet' }, history = [], heard = 0, recent = {};
  const note = (words, tone = '', now) => { events = [{ at: even(now), words, tone }, ...events.slice(0, 19)]; };
  const refresh = () => { plug = { on, watts: on ? 118 : 0 }; };
  function cut(now) {
    const was = 'on' in plug ? plug.on : true;
    powerOff(now); plug = { on: false, watts: 0 };
    if (alarm) Object.assign(alarm, { power: 'off', error: '' });
    if (was) note('Power cut. The plug says it is off.', 'ok', now);
  }
  function trip(why, now, kind = why) {
    const fresh = !alarm || now - (recent[kind] || 0) >= C.SAME_ALARM_S;
    alarm ||= { why, at: even(now), power: 'on', error: '' };
    if (fresh) { recent[kind] = now; note(why, 'bad', now); }
    history = []; cut(now);
  }
  function clear(now) { if (alarm) { alarm = null; note('All clear, said by you', '', now); } }
  function check(v, now) {
    if (then === heard) return;
    heard = then;
    const t = v.temps;
    history = [...history.filter(h => now - h[0] < 180), [now, t.nozzle[0], t.bed[0], t.chamber[0], t.nozzle[1] || 0, t.bed[1] || 0]];
    const why = tooHot(v, t.nozzle[0], t.bed[0], t.chamber[0]);
    if (why) trip(why, now, why.replace(/\d+/g, ''));
  }
  const newest = () => history[history.length - 1][0];
  const told = i => { const last = newest(); return Math.max(...history.filter(h => last - h[0] < 90).map(h => h[i])); };
  function held(test, i, window) {
    const last = newest(), r = history.filter(h => last - h[0] <= window);
    return r.length >= 3 && r[r.length - 1][0] - r[0][0] >= window * .75 && r.every(h => test(h, Math.max(...history.filter(x => h[0] - 90 <= x[0] && x[0] <= h[0]).map(x => x[i]))));
  }
  function climbing(i, window) { const last = newest(), t = history.filter(h => last - h[0] < window).map(h => h[i]); return t.length >= 3 && t[t.length - 1] - t[0] >= 3; }
  function tooHot(v, n, b, c) {
    for (const [name, i, temp, limit] of [['The nozzle', 1, n, Math.max(C.NOZZLE_MAX, told(4) + 20)], ['The bed', 2, b, Math.max(C.BED_MAX, told(5) + 10)], ['The chamber', 3, c, C.CHAMBER_MAX]])
      if (temp > limit && held(h => h[i] > limit, 0, C.MAX_HOLD_S)) return `${name} is at ${F(temp)}°F (${temp}°C), past its safe limit`;
    if (n > loaded.max_temp + 20 && climbing(1, C.SUSTAIN_S) && held((h, top) => h[1] > top + C.OVER_TARGET, 4, C.SUSTAIN_S)) return `The nozzle is ${even((n - told(4)) * 9 / 5)}°F hotter than it was told, and climbing`;
    if (v.state === 'finished') for (const [name, i, temp] of [['The nozzle', 1, n], ['The bed', 2, b]])
      if (temp > C.HOT_WHEN_OFF && climbing(i, 60) && held((h, top) => top === 0, i + 3, 60)) return `${name} heats by itself: ${F(temp)}°F (${temp}°C) with the heater off`;
    return '';
  }

  /* ---- spark_printer/ams_guard.py: resume after a false jam, backup spool ---- */
  const G = D.GUARD, READY = D.ready.join(' and ');
  let job = null, armed = null, phase = 'idle', tries = 0, at = 0, ran = false;
  const rest = (to = 'idle') => { phase = to; tries = at = 0; ran = false; };
  const leave = now => { if (phase === 'waiting') { rest('gave_up'); note('Left paused, as you asked', '', now); } };
  function guard(v, now) {
    const j = v.state === 'finished' ? null : v.job_key, out = [];
    if (j !== job) { job = j; armed = null; rest(); }
    if (!j) return out;
    if (v.state === 'printing' && !v.backup_on && armed !== j && READY) { armed = j; note(`Filament Backup was off. ${READY} can take over, so it is on now.`, 'ok', now); out.push(['backup', true]); }
    const running = p.state === 'RUNNING', paused = p.state === 'PAUSE';
    const giveUp = why => { const tried = tries ? `Resume was tapped ${tries === 1 ? 'once' : 'twice'} and it failed again` : 'Not resumed: ' + why; rest('gave_up'); note(`The AMS couldn't pull back ${p.jammed ? D.slot : 'the filament'}. ${tried}. Check that the spool turns freely and its tube isn't kinked, then tap Resume.`, 'bad', now); };
    if (phase === 'gave_up') { if (running && !p.jammed) rest(); }
    else if (phase === 'waiting') {
      if (!paused) rest();
      else if (now - at >= G.wait) {
        const why = !p.jammed ? 'the print is paused for another reason now' : p.bed < p.bedGoal - G.BED_DROP ? 'the bed has cooled, so the part may have come loose' : '';
        if (why) { giveUp(why); return out; }
        phase = 'resumed'; at = now; ran = false; tries++;
        note(`The AMS couldn't pull back ${D.slot} at layer ${v.layer}. Tapped Resume${tries > 1 ? ' again' : ''}.`, 'warn', now); out.push(['resume']);
      }
    } else if (phase === 'resumed') {
      ran = ran || running;
      if (running && now - at >= G.settle) { note('That worked: printing again', 'ok', now); rest(); }
      else if (paused && (ran || now - at >= G.TAKE_S)) { if (!p.jammed) rest(); else if (tries >= G.TRIES) giveUp(''); else { phase = 'waiting'; at = now; } }
    } else if (paused && p.jammed) { phase = 'waiting'; at = now; }
    return out;
  }

  /* ---- server.py: the watch, once a second, and the answers the page asks for ---- */
  let due, ask10, beat = 0;
  function watch(now) {
    if (on) { tick(now); const v = view(); check(v, now); if (!alarm) for (const [name, value] of guard(v, now)) command(name, value, now); }
    beat = now;
  }
  function catchUp(now) {                                                                    // a browser lets a hidden page sleep; the seconds it missed are played here
    if (now - due > 3600) { then += now - due; wait += now - due; at += now - due; ask10 += now - due; due = now; }      // the computer slept: the pretend print did too
    for (; due <= now; due++) { watch(due); if (due >= ask10) { refresh(); ask10 += 10; } }
  }
  function safety(now) {
    tick(now);
    return { watching: now - beat < 10, online: on, alarm: alarm && { ...alarm }, events: events.slice(), plug: { ...plug, auto: true }, ear: null, detector: false, tested: 0,
      ams: { auto_resume: true, backup: true, phase, resumes_in: phase === 'waiting' ? Math.max(0, even(G.wait - (now - at))) : null, backup_on: p.backup, ready: D.ready } };
  }
  const status = now => { tick(now); return { demo: true, online: on, error, camera: true, fast: D.FAST, alarm: alarm && { ...alarm }, ...view() }; };
  const ACT = { clear, leave, cut, smoke: now => trip('Smoke alarm heard by the microphone', now), overheat: () => { stuck = true; }, jam, begin: now => { begin(now); alarm = null; refresh(); } };
  function answer(path, body, now) {
    if (path === 'api/status') return status(now);
    if (path === 'api/privacy') return { demo: true, host: D.HOST, camera_port: 322 };
    if (path === 'api/safety') { if (body) { if (!Object.hasOwn(ACT, body.do)) fail(400, 'unknown command'); ACT[body.do](now); } return safety(now); }
    if (path === 'api/command') { if (body.do === 'resume' && alarm) fail(409, 'The fire alarm is on. Press All clear on the Safety page first.'); command(body.do, body.value, now); return status(now); }
    fail(404, 'not found');
  }
  async function ask(path, o = {}) {
    const now = clock(); let code = 200, out; catchUp(now);
    try { out = answer(path, o.body && JSON.parse(o.body), now); } catch (e) { if (!e.code) throw e; code = e.code; out = { error: e.message }; }
    return { ok: code === 200, status: code, json: async () => JSON.parse(JSON.stringify(out)) };
  }

  /* ---- the camera: renders of a pretend chamber, each fetched once, when the print gets there ---- */
  const HEIGHTS = Object.keys(D.pictures).map(Number), ready = new Map(); let show = null, timer = 0, step = 0, shown = false;
  const poses = () => { const at = done * 39, h = HEIGHTS.reduce((a, b) => Math.abs(b - at) < Math.abs(a - at) ? b : a); return D.pictures[h].map(k => `chamber/${h * 4 + k}.webp`); };
  function get(f) {
    if (ready.has(f)) return;
    const i = new Image(); ready.set(f, null);
    i.onload = () => { ready.set(f, i); if (show && !shown) look(); };
    i.onerror = () => { setTimeout(() => ready.delete(f), 4000); if (show && !shown) show.lost(); };
    i.src = f;
  }
  function look() {
    const set = poses(), f = set[set.length === 4 ? [0, 1, 2, 3, 2, 1][step % 6] : 0]; if (p.state === 'RUNNING') step++;
    get(f); if (shown) set.forEach(get);                                                      // the first picture first, its neighbors after
    if (ready.get(f)) { shown = true; show.img.src = f; }
  }
  function camera(img, lost) { clearInterval(timer); show = null; shown = false; if (!img) return; show = { img, lost }; look(); timer = setInterval(look, 600); }

  const t0 = clock(); due = ask10 = t0; begin(t0); catchUp(t0);
  if (typeof document !== 'undefined') setInterval(() => catchUp(clock()), 1000);
  return { ask, camera };
})();
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const WORD = { printing: ['Printing', 'live'], paused: ['Paused', 'warn'], preparing: ['Getting ready', 'live'], finished: ['Finished', 'ok'], failed: ['Stopped', 'bad'], idle: ['Ready', 'ok'], unknown: ['Connecting', ''] };
const FAN = { part: 'Part', aux: 'Side', chamber: 'Chamber' };
const f = c => Math.round(c * 9 / 5 + 32);
const set = (el, t) => { if (el.textContent !== t) el.textContent = t; };
let s = {}, plateFor = null, dragging = null, watching = false;

async function ask(path, body) {
  const r = await DEMO.ask(path, body ? { method: 'POST', headers: { 'X-Spark': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  const j = await r.json();
  if (!r.ok) throw new Error(j.error);
  return j;
}
let hush;
function toast(t) { $('#toast').textContent = t; $('#toast').classList.add('on'); clearTimeout(hush); hush = setTimeout(() => $('#toast').classList.remove('on'), 4000); }
async function tell(what, value) {
  try { s = await ask('api/command', { do: what, value }); draw(); } catch (e) { toast(e.message); }
}

const span = m => m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
function doneAt(minutes) {
  const d = new Date(Date.now() + minutes * 60000 / s.fast), days = Math.round((new Date(d).setHours(12, 0, 0, 0) - new Date().setHours(12, 0, 0, 0)) / 864e5);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) + (days === 1 ? ' tomorrow' : days > 1 ? d.toLocaleDateString('en-US', { weekday: 'long' }).replace(/^/, ' ') : '');
}

const POWER = { on: 'The power is still on', cutting: 'Cutting the power…', off: 'The printer\'s power is off', failed: 'The power is NOT cut. Pull the plug by hand' };
function alarm(a) {
  $('#alarm').hidden = !a; document.title = a ? 'Pretend alarm · Spark Printer demo' : "Try Spark Printer in Your Browser: a Bambu Lab Demo";
  if (!a) return;
  $('#alarm').classList.toggle('off', a.power === 'off');
  set($('#why'), a.why); set($('#power'), POWER[a.power] + (a.power !== 'off' && a.error ? ': ' + a.error : '') + '. This is pretend: there is no fire. With a real printer: go and look, and call the fire department if there is a fire.');
}

function draw() {
  alarm(s.alarm);
  $('#demo').hidden = !s.demo; if (s.demo) set($('#demo'), `Demo printer, ${s.fast}× speed`);
  const known = 'state' in s, dead = !s.online;
  $('#trouble').hidden = s.alarm?.power === 'off' || !(dead && s.error || s.problem);
  $('#trouble').textContent = dead && s.error ? s.error[0].toUpperCase() + s.error.slice(1) + '. Start over is on the Safety page.' : s.problem ? `The printer reports a problem: ${s.problem}` : '';
  const [word, tone] = dead ? [s.error ? 'Offline' : 'Connecting', s.error ? 'bad' : ''] : WORD[s.state] || WORD.unknown;
  $('#state').className = 'pill ' + tone; set($('#state'), !dead && s.stage && s.state !== 'paused' ? s.stage : word);
  if (!known) return;
  const busy = ['printing', 'paused', 'preparing'].includes(s.state);
  $('#light').hidden = s.light === null; $('#light').setAttribute('aria-pressed', !!s.light);
  $('#temps').classList.toggle('stale', dead);
  if (dead) { $('#nopic').hidden = false; set($('#nopic'), 'No picture while the printer is offline'); }
  $('#cam').classList.toggle('dark', !!s.demo && !s.light);
  set($('#name'), s.job || 'No print'); set($('#layer'), s.layers ? `Layer ${s.layer} of ${s.layers}` : '');
  $('#pct').innerHTML = `${s.percent}<small>%</small>`; $('#bar i').style.width = s.percent + '%'; $('#bar').setAttribute('aria-valuenow', s.percent);
  set($('#left'), s.state === 'finished' ? 'Print finished' : s.state === 'failed' ? 'Print stopped' : busy && s.minutes ? span(s.minutes) + ' left' : busy ? 'Working out the time' : 'Ready for a print');
  set($('#done'), s.state === 'paused' ? s.stage || 'Paused' : busy && s.minutes ? 'Done at ' + doneAt(s.minutes) : '');
  $('#hold').hidden = !['printing', 'paused'].includes(s.state); $('#hold').disabled = dead; set($('#hold'), s.state === 'paused' ? 'Resume' : 'Pause');
  $('#temps').innerHTML = [['nozzle', 'Nozzle'], ['bed', 'Bed'], ['chamber', 'Chamber']].map(([k, w]) => { const [now, goal] = s.temps[k];
    return `<div><span>${w}</span><b class="num">${now === null ? '–' : f(now) + '°'}</b><small class="num">${now === null ? 'no sensor' : goal ? `of ${f(goal)}°F` : k === 'chamber' ? `${now}°C` : 'off'}</small></div>`; }).join('');
  for (const b of $('#speed').children) { b.setAttribute('aria-pressed', +b.dataset.v === s.speed); b.disabled = dead || !busy; }
  for (const k in FAN) {
    const row = $(`[data-fan=${k}]`); row.hidden = s.fans[k] === null;
    if (dragging !== k && !row.hidden) { const i = row.querySelector('input'); i.value = s.fans[k]; i.disabled = dead; fill(row); }
  }
  $('#fans').hidden = Object.values(s.fans).every(v => v === null);
  $('#ams').innerHTML = s.ams.map(u => `<div class="glass pad" style="margin-bottom:14px"><div class="row"><h3 class="grow">${u.name}</h3><span class="dim num" style="font-size:13.5px">${[u.drying ? 'Drying, ' + span(u.drying) + ' left' : '', u.humidity ? u.humidity + '% humidity' : u.air ? 'Air is ' + u.air : '', u.temp ? f(u.temp) + '°F' : ''].filter(Boolean).join(' · ')}</span></div>
    <div class="slots">${u.slots.map(t => `<div class="slot ${t.active ? 'on' : ''}"><div class="spool ${t.loaded ? '' : 'none'}" style="--c:${t.color || '#5b6b76'};--n:${t.left ?? 100}%"></div><b>${t.name}</b><small class="ell">${esc(t.label || (t.loaded ? 'Unknown' : 'Empty'))}</small><small class="num ${t.left !== null && t.left <= 15 ? 'low' : ''}">${t.left === null ? '&nbsp;' : t.left + '%'}</small></div>`).join('')}</div></div>`).join('');
  if (busy || s.state === 'finished') { if (plateFor !== s.job_key) { plateFor = s.job_key; $('#plate').hidden = true; $('#plate').src = 'plate.webp'; } } else { plateFor = null; $('#plate').hidden = true; }
}
const fill = row => { const i = row.querySelector('input'); i.style.setProperty('--v', i.value + '%'); row.querySelector('output').textContent = +i.value ? i.value + '%' : 'Off'; };
$('#fans').insertAdjacentHTML('beforeend', Object.entries(FAN).map(([k, w]) => `<label class="fan" data-fan="${k}"><span>${w}</span><input type="range" min="0" max="100" step="10"><output class="num"></output></label>`).join(''));
$('#fans').oninput = e => { dragging = e.target.closest('.fan').dataset.fan; fill(e.target.closest('.fan')); };
$('#fans').onchange = async e => { const k = e.target.closest('.fan').dataset.fan; await tell(k, +e.target.value); setTimeout(() => { if (dragging === k) dragging = null; }, s.demo ? 0 : 3000); };
$('#speed').onclick = e => { const b = e.target.closest('button'); if (b) tell('speed', +b.dataset.v); };
$('#hold').onclick = () => tell(s.state === 'paused' ? 'resume' : 'pause');
$('#light').onclick = () => tell('light', !s.light);
$('#plate').onload = () => { $('#plate').hidden = false; };

/* the camera: a stream of JPEGs in one <img>. It is let go when the page is hidden, so the printer can rest. */
const pic = $('#pic');
function watch() {
  const want = !document.hidden && s.camera && s.online && !$('#now').hidden;
  if (want === watching) return;
  watching = want;
  if (!want) pic.removeAttribute('src');
  DEMO.camera(want && pic, () => { $('#nopic').hidden = false; set($('#nopic'), "The pictures didn't load. Check your connection."); });
  pic.hidden = !want;
}
pic.onload = () => { $('#nopic').hidden = true; };
document.addEventListener('visibilitychange', () => { watch(); if (!document.hidden) load(); });

async function guide() {
  const p = await ask('api/privacy'), ip = esc(p.host);
  $('#private').innerHTML = `
  <p class="lead">A Bambu Lab printer normally sends its status, its camera and your print files through Bambu's servers. These steps keep all of it in your house. The installed app works the same afterwards.</p>
  <section class="glass step"><i>1</i><div><h3>Turn on LAN Only on the printer's screen</h3>
    <ul><li><b>X1, P2S:</b> Settings, then LAN Only</li><li><b>P1P, P1S:</b> Settings, then WLAN, then LAN Only Mode</li><li><b>A1, A1 mini:</b> Settings, then LAN Only Mode</li></ul>
    <p>The same screen shows the access code this app needs. If the code reads all zeros, switch LAN Only off and on again.</p></div></section>
  <section class="glass step"><i>2</i><div><h3>Turn on Developer Mode</h3><p>It is on the same screen, below LAN Only. Without it, newer firmware shows its status but refuses the app's buttons. It needs at least firmware 01.08.03 on X1, 01.08.02 on P1 and 01.05.00 on A1.</p>
    <p>Developer Mode means anyone on your home network who knows the access code can run the printer. Don't share the code, and don't open any ports to the internet.</p></div></section>
  <section class="glass step"><i>3</i><div><h3>Turn on the local camera</h3><p>If the printer has a switch called LAN Only Liveview, turn it on. The app then gets the picture straight from the printer.</p></div></section>
  <section class="glass step"><i>4</i><div><h3>Block the printer's way out</h3><p>LAN Only is a setting that Bambu's firmware promises to follow. A firewall rule makes sure. First give the printer a fixed address, then add a rule at your internet gateway: from the printer, to the internet, reject.</p>
    <pre># Linux gateway with nftables (wan0 = the port that goes to the internet)
nft insert rule inet filter forward ip saddr ${ip} oifname "wan0" counter reject</pre>
    <pre># OpenWrt
uci add firewall rule
uci set firewall.@rule[-1].name='Printer stays home'
uci set firewall.@rule[-1].src='lan'
uci set firewall.@rule[-1].src_ip='${ip}'
uci set firewall.@rule[-1].dest='wan'
uci set firewall.@rule[-1].proto='all'
uci set firewall.@rule[-1].target='REJECT'
uci commit firewall && service firewall reload</pre>
    <p>On other gateways look for "block internet access" or "parental controls" for one device. If your home uses IPv6, block the printer there too. Restart the printer afterwards, so connections it already had are closed.</p>
    <p>The printer sets its clock over the internet (NTP, UDP port 123). With everything blocked its clock can drift; if that bothers you, allow only that port.</p></div></section>
  <section class="glass step"><i>5</i><div><h3>Close the door on your computer too</h3><p>The rule above covers the printer, not your slicer. In Bambu Studio, sign out of your account and add the printer by its address and access code, so files go straight to it. The Bambu Handy app stops working: it only knows the cloud.</p></div></section>
  <section class="glass step"><i>6</i><div><h3>Check it</h3><ul><li>Bambu Handy says the printer is offline.</li><li>The rule's counter goes up now and then: that is the printer trying and failing.</li><li>The app still shows the printer.</li></ul></div></section>
  <section class="glass step"><i>?</i><div><h3>What the installed app talks to</h3><p>Only the printer${p.demo ? ' you name in config.json' : ` at ${ip}`}, and the smart plug and microphone if you add them there. This demo talks to none of them.</p>
    <table><tr><th>Port</th><th>What for</th></tr><tr><td class="num">8883</td><td>Status and buttons</td></tr><tr><td class="num">${p.demo ? '322 or 6000' : p.camera_port}</td><td>Camera</td></tr><tr><td class="num">990</td><td>The plate picture, read from the print file. The file's data comes over a second port the printer picks (50000 to 50100).</td></tr></table></div></section>`;
}
/* ---------------- safety ---------------- */
let z = null, sure = 0;
const ago = t => { const m = Math.round((Date.now() / 1000 - t) / 60), d = new Date(t * 1000); return m < 1 ? 'Now' : m < 60 ? m + ' min ago' : d.toLocaleString('en-US', { ...(m > 720 ? { month: 'short', day: 'numeric' } : {}), hour: 'numeric', minute: '2-digit' }); };
async function safety(body) {
  try { z = await ask('api/safety', body); } catch (e) { if (body) toast(e.message); return; }
  const p = z.plug, a = z.ams, cuts = p && p.auto && !p.error;
  $('#watching').className = 'pill ' + (z.alarm || !z.watching ? 'bad' : z.online && cuts ? 'ok' : 'warn'); set($('#watching'), z.alarm ? 'Alarm' : !z.watching ? 'Not running' : !z.online ? 'Printer offline' : cuts ? 'Watching' : "Can't cut the power");
  $('#limits').classList.toggle('stale', !z.online);
  $('#limits').innerHTML = s.temps ? [['Nozzle', s.temps.nozzle[0], 320], ['Bed', s.temps.bed[0], 120], ['Chamber', s.temps.chamber[0], 70]].filter(x => x[1] !== null).map(([w, now, max]) =>
    `<div class="gauge ${now > max ? 'hot' : ''}"><span>${w}</span><i style="--v:${Math.min(100, now / max * 100)}%"></i><b class="num">${f(now)}°F</b><small class="num">limit ${f(max)}°F</small></div>`).join('') : '';
  set($('#plug'), !p ? 'Not set up. Nothing can cut the power yet. The README shows how.' : p.error ? p.error[0].toUpperCase() + p.error.slice(1) : (p.on ? 'On' : 'Off. Switch it on at the plug itself when it is safe') + (p.on && p.watts !== null ? `, ${p.watts} W` : '') + (p.on ? p.auto ? '. Cuts by itself.' : '. Cuts only when you press the button.' : '.'));
  $('#plug').classList.toggle('low', !p || !!p.error);
  $('#cut').hidden = !p; if (Date.now() > sure) set($('#cut'), 'Cut the power');
  const e = z.ear;
  set($('#ear'), [e ? e.hearing ? 'The microphone is listening.' : 'The microphone hears nothing' + (e.error ? ': ' + e.error : '') + '.' : s.demo ? 'A pretend microphone. This page can\'t hear anything.' : '', z.detector ? z.tested ? 'Last test call: ' + ago(z.tested).toLowerCase() + '.' : 'A detector can call in too. No test call yet.' : '', !e && !z.detector && !s.demo ? 'Not set up.' : ''].filter(Boolean).join(' '));
  $('#ear').classList.toggle('low', !!e && !e.hearing);
  $('#tries').hidden = !s.demo;
  $('#events').innerHTML = z.events.map(x => `<li class="${x.tone}"><span>${esc(x.words)}</span><small class="num">${ago(x.at)}</small></li>`).join('') || '<li><span class="dim">Nothing so far.</span></li>';
  set($('#resume'), !a ? '' : !a.auto_resume ? 'Off. Turn it on in config.json.' : a.phase === 'waiting' ? `The AMS couldn't pull the filament back. Resuming in ${a.resumes_in} s.` : a.phase === 'resumed' ? 'Resumed. Checking that it holds.' : a.phase === 'gave_up' ? 'This one needs you.' : 'On. If the AMS can\'t pull a filament back, it taps Resume for you, twice at most.');
  $('#leave').hidden = a?.phase !== 'waiting';
  set($('#spare'), !a ? '' : (a.ready.length ? `${a.ready.join(' and ')} can take over when this spool runs out` : 'No identical spool is loaded') + (a.ready.length ? a.backup_on ? '.' : a.backup_on === false ? ', but Filament Backup is off.' : '.' : '.'));
  s.alarm = z.alarm; alarm(z.alarm);
}
$('#clear').onclick = () => safety({ do: 'clear' }).then(load);
$('#leave').onclick = () => safety({ do: 'leave' });
$('#cut').onclick = () => { if (Date.now() < sure) { sure = 0; safety({ do: 'cut' }).then(load); } else { sure = Date.now() + 4000; $('#cut').textContent = 'Tap again to cut'; } };
$('#tries').onclick = e => { const b = e.target.closest('button'); if (b) safety({ do: b.dataset.do }).then(load); };
setInterval(() => { if (!document.hidden && !$('#safety').hidden) safety(); }, 1000);

const TABS = ['now', 'safety', 'private'];
function tab(t) {
  for (const x of $('#tabs').children) x.setAttribute('aria-selected', x.dataset.tab === t);
  for (const x of TABS) $('#' + x).hidden = x !== t;
  if (t === 'safety') safety(); if (t === 'private') guide().catch(x => toast(x.message)); watch(); scrollTo(0, 0);
}
const here = () => TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'now';      /* each tab has its own address, so Back and a refresh work */
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.tab === here()) return; history.pushState(null, '', '#' + b.dataset.tab); tab(b.dataset.tab); };
addEventListener('popstate', () => tab(here()));

async function load() {
  try { s = await ask('api/status'); } catch { s = { ...s, online: false, error: 'the Spark Printer server stopped' }; }
  draw(); watch();
}
load().then(() => tab(here())); setInterval(() => { if (!document.hidden) load(); }, 2000);
