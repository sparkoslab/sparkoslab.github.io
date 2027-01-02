/* Made by tools/web_demo/build.py in https://github.com/sparkoslab/spark-labels. Don't edit this copy. Free for personal use: PolyForm Noncommercial 1.0.0. */
const DEMO_DATA = {"version":"1.0.0","engine":{"ready":true,"busy":false,"error":""},"demo":true,"samples":[{"text":"M3 screws","copies":2},{"text":"Washers"},{"text":"1/4\" bolts","width":36},{"text":"Resistors 10kΩ"},{"text":"Tools","ink":"yellow"},{"text":"Heat set inserts M2 M2.5 M3","ink":"ice blue"},{"text":"Batteries AA","base":"red"},{"text":"Zip ties","width":24}],"usual":{"text":"","width":60.0,"height":12.0,"thick":0.8,"font":"condensed","style":"flush","base":"black","ink":"white","caps":true,"copies":1},"fonts":{"condensed":"Condensed","wide":"Wide","rounded":"Rounded"},"colors":{"white":"#F4F6F8","black":"#15181B","gray":"#8E959B","silver":"#B9BFC4","ice blue":"#A9DCF7","blue":"#1767C9","navy":"#142B57","cyan":"#13B7CF","teal":"#0E9384","green":"#1FA34A","lime":"#A6D52B","yellow":"#F6CF1D","orange":"#F47B20","red":"#D22B2B","pink":"#F07CA6","purple":"#6B3FB5","brown":"#7A4B2B","beige":"#DCC9A8","gold":"#D9A93A"},"glow":[60.0,36.0,24.0],"sizes":{"width":[8.0,250.0],"height":[6.0,250.0],"thick":[0.6,5.0]},"ears":""};
/* Stands in for the app's server, so the same page runs on any web host. The work is done by engine.js in a background thread.
   Everything stays in this browser tab: this script only fetches its own engine and fonts, and never sends anything. */
const DEMO = (() => {
  const D = DEMO_DATA, waiting = new Map(); let n = 0, worker = null, dirty = false;
  const get = async f => { const r = await fetch(f); if (!r.ok) throw Error(f + " " + r.status); return r; };
  const wasm = async f => { const r = await get(f); return WebAssembly.compileStreaming ? WebAssembly.compileStreaming(r.clone()).catch(async () => WebAssembly.compile(await r.arrayBuffer())) : WebAssembly.compile(await r.arrayBuffer()); };
  const font = async f => (await get(f + ".ttf")).arrayBuffer();
  const LOST = "The label engine didn't load. Check your connection, then reload this page.", OLD = "This browser is too old to make labels. Any browser from the last three years works.";
  function begin() {
    if (!window.WebAssembly || !window.Worker) return worker = Promise.reject(Error(OLD));
    const w = new Worker("engine.js");
    return worker = new Promise((ok, no) => {
      w.onerror = () => no(Error(LOST));
      Promise.all([wasm("harfbuzz.wasm"), wasm("manifold.wasm"), font("condensed")]).then(([harfbuzz, manifold, condensed]) => w.postMessage({ harfbuzz, manifold, fonts: { condensed } }), () => no(Error(LOST)));
      w.onmessage = ({ data: d }) => {
        if (d.ready) ok(w); else if (d.broken) no(Error(OLD));
        else if (d.want) font(d.want).then(bytes => w.postMessage({ font: d.want, bytes }, [bytes]), () => w.postMessage({ font: d.want }));
        else { const [yes, bad] = waiting.get(d.id); waiting.delete(d.id); if (d.error) bad(Error(d.error)); else yes({ name: d.name, json: async () => d.json, arrayBuffer: async () => d.bytes, blob: async () => new Blob([d.bytes], { type: d.type }) }); }
      };
    });
  }
  begin().catch(() => {});
  addEventListener("beforeunload", e => { if (dirty) e.preventDefault(); });                // your own words would be gone
  return {
    typed() { dirty = true; }, saved() { dirty = false; },
    async ask(path, body, raw) {
      if (path === "/api/state") return { json: async () => JSON.parse(JSON.stringify(D)) };
      const w = await worker, id = ++n; if (raw) body = await body.arrayBuffer();
      return new Promise((ok, no) => { waiting.set(id, [ok, no]); w.postMessage({ id, path, body }); });
    },
  };
})();
"use strict";
// The preview: a small WebGL renderer for the very STL files you download. It draws only when something changed.
const View = (() => {
  const canvas = document.getElementById("view");
  const gl = canvas.getContext("webgl", { antialias: true, alpha: false });
  const VS = `attribute vec3 p, n; uniform mat4 cam; uniform float turn, thick; varying vec3 P, N;
    void main() { P = turn > .5 ? vec3(-p.x, p.y, thick - p.z) : p; N = turn > .5 ? vec3(-n.x, n.y, -n.z) : n; gl_Position = cam * vec4(P, 1.); }`;    // a flush label is printed on its face: turn it over
  const FS = `precision highp float; varying vec3 P, N; uniform vec3 eye, tint; uniform vec2 half_;
    void main() {
      vec3 V = normalize(eye - P), n = normalize(N); if (dot(n, V) < 0.) n = -n;
      vec3 L = normalize(vec3(-.35, .55, .8)); float key = max(dot(n, L), 0.), up = .5 + .5 * n.y;
      float sheen = exp(-pow((P.x / half_.x + .25 + .35 * P.y / half_.y), 2.) * 2.2) * step(.9, n.z);
      float rim = pow(1. - max(dot(n, V), 0.), 3.), spec = pow(max(dot(n, normalize(L + V)), 0.), 38.);
      vec3 c = tint * tint * (.20 + .78 * key + .16 * up) + vec3(.80, .92, 1.) * (.022 * sheen + .05 * spec + .16 * rim) + vec3(.012, .016, .02) * step(n.z, .9);
      gl_FragColor = vec4(pow(1. - exp(-1.75 * c), vec3(1. / 2.2)), 1.); }`;
  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  const U = {}, S = { yaw: -.24, pitch: .36, zoom: 1 };
  let prog, bodies = [], label = null, asked = 0, drawn = 0;
  if (gl) {
    prog = gl.createProgram(); gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    for (const k of ["cam", "turn", "thick", "eye", "tint", "half_"]) U[k] = gl.getUniformLocation(prog, k);
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 1);
    for (const a of ["p", "n"]) gl.enableVertexAttribArray(gl.getAttribLocation(prog, a));
    canvas.addEventListener("webglcontextlost", () => { document.getElementById("note").textContent = "The preview stopped. Reload the page to bring it back."; });
  }
  function read(bytes) {                                       // one or two binary STL files in a row: 80 bytes, a count, then 50 bytes per triangle
    const d = new DataView(bytes), out = [];
    for (let at = 0; at < bytes.byteLength;) {
      const n = d.getUint32(at + 80, true), v = new Float32Array(n * 18); at += 84;
      for (let t = 0, o = 0; t < n; t++, at += 50) for (let c = 0; c < 3; c++) { for (let k = 0; k < 3; k++) v[o++] = d.getFloat32(at + 12 + c * 12 + k * 4, true); for (let k = 0; k < 3; k++) v[o++] = d.getFloat32(at + k * 4, true); }
      out.push(v);
    }
    return out;
  }
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
  function camera(w, h) {
    const f = 1 / Math.tan(.24), cy = Math.cos(S.yaw), cp = Math.cos(S.pitch), way = [cp * Math.sin(S.yaw), -Math.sin(S.pitch), cp * cy], F = way.map(v => -v), R = unit(cross(F, [0, 1, 0])), T = cross(R, F);
    let dist = 0;                                                // near enough to fill the picture, far enough to show every corner
    for (const x of [-1, 1]) for (const y of [-1, 1]) { const c = [x * label.width / 2, y * label.height / 2, label.thick / 2], z = dot(c, way); dist = Math.max(dist, z + Math.abs(dot(c, R)) * f * h / w * 1.16, z + Math.abs(dot(c, T)) * f * 1.9); }
    dist /= S.zoom; const eye = [way[0] * dist, way[1] * dist, way[2] * dist + label.thick / 2], reach = Math.hypot(label.width, label.height) / 2 + 4, near = Math.max(.5, dist - reach), far = dist + reach, a = (far + near) / (near - far), b = 2 * far * near / (near - far);
    const row = [[...R, -dot(R, eye)].map(v => v * f * h / w), [...T, -dot(T, eye)].map(v => v * f), [...F.map(v => -v * a), dot(F, eye) * a + b], [...F, -dot(F, eye)]];
    return { eye, m: new Float32Array([0, 1, 2, 3].flatMap(c => row.map(q => q[c]))) };
  }
  function draw() {
    asked = 0; if (!gl) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); drawn++; if (!label) return;
    const { eye, m } = camera(w, h);
    gl.uniformMatrix4fv(U.cam, false, m); gl.uniform3fv(U.eye, eye); gl.uniform1f(U.turn, label.style === "flush" ? 1 : 0); gl.uniform1f(U.thick, label.thick); gl.uniform2f(U.half_, label.width / 2, label.height / 2);
    bodies.forEach((g, i) => { gl.uniform3fv(U.tint, rgb(i ? label.inkhex : label.basehex)); gl.bindBuffer(gl.ARRAY_BUFFER, g.buf); gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(gl.getAttribLocation(prog, "n"), 3, gl.FLOAT, false, 24, 12); gl.drawArrays(gl.TRIANGLES, 0, g.n); });
  }
  const ask = () => { if (!asked) asked = requestAnimationFrame(draw); };
  function show(next, bytes) {
    label = next; if (!gl) return;
    if (bytes !== undefined) { for (const g of bodies) gl.deleteBuffer(g.buf); bodies = (bytes ? read(bytes) : []).map(v => { const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); return { buf, n: v.length / 6 }; }); }
    ask();
  }
  const turn = (x, y) => { S.yaw += x; S.pitch = Math.max(-1.35, Math.min(1.35, S.pitch + y)); ask(); }, zoom = k => { S.zoom = Math.max(.5, Math.min(6, S.zoom * k)); ask(); };
  const touch = new Map();
  canvas.addEventListener("pointerdown", e => { canvas.setPointerCapture(e.pointerId); touch.set(e.pointerId, [e.clientX, e.clientY]); });
  canvas.addEventListener("pointermove", e => {
    const was = touch.get(e.pointerId); if (!was) return;
    const now = [e.clientX, e.clientY], other = [...touch].find(([k]) => k !== e.pointerId);
    if (other) zoom(Math.hypot(now[0] - other[1][0], now[1] - other[1][1]) / Math.max(1, Math.hypot(was[0] - other[1][0], was[1] - other[1][1]))); else turn(-(now[0] - was[0]) * .008, -(now[1] - was[1]) * .008);
    touch.set(e.pointerId, now);
  });
  for (const k of ["pointerup", "pointercancel"]) canvas.addEventListener(k, e => touch.delete(e.pointerId));
  canvas.addEventListener("wheel", e => { if (document.activeElement !== canvas) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015)); }, { passive: false });
  canvas.addEventListener("keydown", e => { const k = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (k) { e.preventDefault(); turn(...k); } else if (e.key === "+" || e.key === "=") zoom(1.15); else if (e.key === "-") zoom(1 / 1.15); });
  new ResizeObserver(ask).observe(canvas);
  return { ok: !!gl, show, look: S, ask, get drawn() { return drawn; } };
})();
const $ = id => document.getElementById(id), make = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
const LOOK = ["width", "height", "thick", "font", "style", "base", "ink", "caps"], KEEP = "spark-labels";
let S = null, rows = [], usual = {}, at = 0, all = true, custom = false, turn = 0, timer = 0, shown = "", known = [], engine = {}, ids = 0;

const ask = DEMO.ask, say = e => e.message; let samples = true;
let toasting = 0;
function toast(text, undo) { const t = $("toast"), b = t.querySelector("button"); t.firstElementChild.textContent = text; b.hidden = !undo; b.onclick = () => { t.classList.remove("on"); undo(); }; t.classList.add("on"); clearTimeout(toasting); toasting = setTimeout(() => t.classList.remove("on"), undo ? 7000 : 4500); }

// ---- the list ----
const plain = r => { const o = { text: r.text, copies: r.copies }; for (const k of LOOK) o[k] = r[k]; return o; };
const hex = c => S.colors[c] || c;
function put(news) {                                           // new labels take the look of "All labels", and what the list or the sentence said about them
  if (!news.length) return toast("There were no words in it.");
  const was = rows, a = at, first = samples && rows.length; if (first) rows = []; samples = false; DEMO.typed();            /* the samples make room for the first label of your own */
  if (rows.length === 1 && !rows[0].text.trim()) rows = [];
  at = rows.length; rows.push(...news.map(n => ({ ...usual, copies: 1, ...n, id: ++ids }))); draw(); change(0);
  const li = $("rows").children[at]; if (li) li.scrollIntoView({ block: "nearest" });
  if (first) toast("Samples removed", () => { rows = [...was, ...rows]; at = a; draw(); change(0); });
}
function draw() {
  $("rows").replaceChildren(...rows.map((r, i) => {
    const li = make("li"), chip = make("button", undefined, "chip"), t = make("input"), n = make("input", undefined, "n"), x = make("button", "×", "x"), odd = make("span", undefined, "odd num");
    chip.type = x.type = "button"; t.value = r.text; t.setAttribute("aria-label", "Words"); t.maxLength = 100000; n.value = r.copies; n.inputMode = "numeric"; n.setAttribute("aria-label", "Copies"); x.setAttribute("aria-label", "Remove " + (r.text || "blank label"));
    chip.onclick = () => pick(i); t.onfocus = n.onfocus = () => pick(i); t.oninput = () => { r.text = t.value; samples = false; DEMO.typed(); mark(); change(); };
    n.oninput = () => { r.copies = n.value; change(); }; n.onblur = () => { n.value = r.copies; };
    x.onclick = () => { const was = rows.slice(), a = at; rows.splice(i, 1); at = Math.max(0, Math.min(at > i ? at - 1 : at, rows.length - 1)); draw(); change(0); toast("Removed", () => { rows = was; at = a; draw(); change(0); }); };
    li.append(chip, t, odd, n, x); return li;
  }));
  mark(); controls();
}
function mark() {
  [...$("rows").children].forEach((li, i) => {
    const r = rows[i], c = li.firstChild; li.classList.toggle("on", i === at); c.style.setProperty("--b", hex(r.base)); c.style.setProperty("--i", hex(r.ink));
    c.textContent = [...r.text.trim()][0]?.toUpperCase() || ""; c.setAttribute("aria-label", "Show " + (r.text || "blank label")); c.setAttribute("aria-pressed", i === at); li.children[2].textContent = +r.width === +usual.width ? "" : +parseFloat(r.width).toFixed(1) + " mm";
  });
  $("clear").hidden = !rows.length;
}
function pick(i) { if (i === at) return; at = i; custom = false; mark(); controls(); preview(); }

// ---- the look ----
function set(k, v) { if (all) { usual[k] = v; for (const r of rows) r[k] = v; } else if (rows[at]) rows[at][k] = v; mark(); controls(); change(90); }
function controls() {
  const r = all || !rows[at] ? all && rows[at] ? rows[at] : usual : rows[at], odd = custom || !(S.glow.includes(+r.width) && +r.height === 12 && +r.thick === .8);
  for (const b of $("scope").children) b.setAttribute("aria-pressed", (b.value === "all") === all);
  for (const b of $("size").children) b.setAttribute("aria-pressed", b.value === "custom" ? odd : !odd && +b.value === +r.width);
  $("custom").hidden = !odd; for (const i of $("custom").querySelectorAll("input")) if (i !== document.activeElement) i.value = r[i.dataset.size];
  for (const g of document.querySelectorAll(".colors")) for (const b of g.children) b.setAttribute("aria-pressed", b.dataset.name ? b.dataset.name === r[g.dataset.color] : !(r[g.dataset.color] in S.colors));
  for (const b of $("style").children) b.setAttribute("aria-pressed", b.value === r.style);
  $("font").value = r.font; $("caps").setAttribute("aria-checked", !!r.caps);
}
for (const b of $("scope").children) b.onclick = () => { all = b.value === "all"; controls(); };
for (const b of $("size").children) b.onclick = () => { custom = b.value === "custom"; if (custom) return controls(); set("thick", .8); set("height", 12); set("width", +b.value); };
for (const i of $("custom").querySelectorAll("input")) { i.oninput = () => { if (parseFloat(i.value.replace(",", "."))) { custom = true; set(i.dataset.size, i.value); } }; i.onblur = () => controls(); }
for (const b of $("style").children) b.onclick = () => set("style", b.value);
$("caps").onclick = () => set("caps", $("caps").getAttribute("aria-checked") !== "true");
$("font").onchange = e => { if (e.target.value === "+") { $("fontfile").click(); controls(); } else set("font", e.target.value); };
$("fontfile").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { const a = await (await ask("/api/font?name=" + encodeURIComponent(f.name), f, true)).json(); S.fonts[a.font] = a.name; fonts(); set("font", a.font); } catch (x) { toast(say(x)); } };
function fonts() { $("font").replaceChildren(...Object.entries(S.fonts).map(([k, n]) => { const o = make("option", n); o.value = k; return o; }), Object.assign(make("option", "Add your own…"), { value: "+" })); }
function palette() {
  for (const g of document.querySelectorAll(".colors")) {
    const k = g.dataset.color;
    g.replaceChildren(...Object.entries(S.colors).map(([name, c]) => { const b = make("button", undefined, "swatch"); b.type = "button"; b.dataset.name = name; b.title = name; b.setAttribute("aria-label", name); b.style.setProperty("--c", c); b.onclick = () => set(k, name); return b; }));
    const any = make("label", undefined, "swatch any"), i = make("input"); i.type = "color"; i.setAttribute("aria-label", "Another color"); i.oninput = () => set(k, i.value.toUpperCase()); any.append(i); g.append(any);
  }
}

// ---- asking the app ----
function change(wait = 160) { clearTimeout(timer); timer = setTimeout(refresh, wait);  }
async function refresh() {
  const mine = ++turn, sent = rows.slice();
  try {
    const a = await (await ask("/api/labels", { labels: sent.map(plain) })).json(); if (mine !== turn) return;
    known = a.labels; const n = a.prints;
    $("count").textContent = !n ? "No labels yet" : n === 1 ? "1 label" : n + " labels"; $("beds").textContent = !n ? "" : (a.beds === 1 ? "Fits on one 256 mm print bed" : a.beds + " print beds of 256 mm") + (a.colors === 1 ? ", 1 color." : `, ${a.colors} colors.`);
    const ok = n > 0 && known.every(k => k.have); for (const b of $("get").children) b.disabled = !ok;
    known.forEach((k, i) => { if (rows[i] === sent[i]) rows[i].copies = k.copies; });
    await preview();
  } catch (e) { if (mine === turn) $("note").textContent = say(e); }
}
async function preview() {
  const k = known[at]; $("warn").replaceChildren(...(k ? k.notes : []).map(n => make("li", n)));
  $("what").textContent = !k ? "" : `${k.width} × ${k.height} × ${k.thick} mm` + (k.glow ? ". Fits Spark Gridfinity Glow" : "");
  if (!k) { shown = ""; $("note").textContent = "Type or say what is in your drawers."; View.show(null, null); document.body.dataset.shown = ""; return; }
  const look = { ...k, basehex: hex(k.base), inkhex: hex(k.ink) }, key = JSON.stringify([k.text, k.width, k.height, k.thick, k.font, k.style, k.caps]);
  if (!k.have) { shown = ""; $("note").textContent = "No preview for this one."; View.show(null, null); document.body.dataset.shown = ""; return; }
  if (key !== shown) {
    let m; try { m = await (await ask("/api/mesh", k)).arrayBuffer(); } catch (e) { $("note").textContent = say(e); return; }
    if (known[at] !== k) return; shown = key; View.show(look, m);
  } else View.show(look);
  $("note").textContent = View.ok ? "" : "This browser can't show 3D. The downloads work."; document.body.dataset.shown = k.text || "(blank)";
}
for (const b of $("get").children) b.onclick = async () => {
  b.disabled = true;
  try { const r = await ask("/api/make/" + b.dataset.get, { labels: rows.map(plain) }), a = make("a"); a.download = r.name; a.href = URL.createObjectURL(await r.blob()); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); DEMO.saved(); } catch (e) { toast(say(e)); }
  b.disabled = false;
};
$("clear").onclick = () => { const was = rows, a = at; rows = []; at = 0; draw(); change(0); toast("Cleared", () => { rows = was; at = a; draw(); change(0); }); };

// ---- typed, dropped, spoken ----
$("add").onsubmit = async e => { e.preventDefault(); const t = $("words").value; if (!t.trim()) return put([{ text: "" }]); try { put((await (await ask("/api/read", { text: t })).json()).labels); $("words").value = ""; } catch (x) { toast(say(x)); } };
$("words").onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("add").requestSubmit(); } };
const open = async f => { if (!f) return; try { put((await (await ask("/api/file", f, true)).json()).labels); } catch (x) { toast(say(x)); } };
$("list").onclick = () => $("file").click(); $("file").onchange = e => { open(e.target.files[0]); e.target.value = ""; };
addEventListener("dragover", e => { e.preventDefault(); document.body.classList.add("drop"); }); addEventListener("dragleave", e => { if (!e.relatedTarget) document.body.classList.remove("drop"); });
addEventListener("drop", e => { e.preventDefault(); document.body.classList.remove("drop"); if (e.dataTransfer.files[0]) open(e.dataTransfer.files[0]); });

(async () => {
  try { S = await (await ask("/api/state")).json(); } catch (e) { $("note").textContent = say(e); return; }
  engine = S.engine; usual = { ...S.usual }; delete usual.text; delete usual.copies;
  rows = S.samples; $("note").textContent = "Getting the label engine, about half a megabyte.";
  if (!(usual.font in S.fonts)) usual.font = "condensed";
  rows = rows.map(r => ({ ...usual, copies: 1, ...r, text: String(r.text ?? ""), id: ++ids }));
  fonts(); palette(); draw(); refresh();
})();
