/* Made by tools/web_demo/build.py in https://github.com/sparkoslab/spark-ams-stacker. Don't edit this copy. Free for personal use: PolyForm Noncommercial 1.0.0. */
"use strict";
const USUAL = {"p2s": [385.4, 357.5, 4.0, 0.0, 25.0]};
/* Stands in for the app's server, so the same page runs on any web host. The work is done by engine.js in a background thread.
   Everything stays in this browser tab: this script only fetches its own 3D engine, and never sends anything. */
const DEMO = (() => {
  const waiting = new Map(); let n = 0, worker = null;
  const LOST = "The 3D engine didn't load. Check your connection, then reload this page.", OLD = "This browser is too old to make the files. Any browser from the last three years works.";
  const wasm = async f => { const r = await fetch(f); if (!r.ok) throw Error(f + " " + r.status); return WebAssembly.compileStreaming ? WebAssembly.compileStreaming(r.clone()).catch(async () => WebAssembly.compile(await r.arrayBuffer())) : WebAssembly.compile(await r.arrayBuffer()); };
  function begin() {
    if (!window.WebAssembly || !window.Worker) return;
    worker = new Worker("engine.js");
    const fail = text => { worker = null; lost = text; for (const [, no] of waiting.values()) no(Error(text)); waiting.clear(); };
    worker.onerror = () => fail(LOST);
    wasm("manifold.wasm").then(manifold => worker && worker.postMessage({ manifold }), () => fail(LOST));
    worker.onmessage = ({ data: d }) => {
      if (d.ready) return; if (d.broken) return fail(OLD);
      const [yes, no] = waiting.get(d.id) || []; waiting.delete(d.id); if (!yes) return;
      if (d.error) no(Error(d.error)); else yes({ name: d.name, json: async () => d.json, arrayBuffer: async () => d.bytes, blob: async () => new Blob([d.bytes], { type: d.type }) });
    };
  }
  let lost = OLD; begin();
  const ask = path => new Promise((yes, no) => { if (!worker) return no(Error(lost)); waiting.set(++n, [yes, no]); worker.postMessage({ id: n, path }); });
  async function save(path, button) {                           // a file, made here
    const was = button.textContent; button.disabled = true; button.textContent = "Making the file";
    try { const r = await ask(path), a = document.createElement("a"); a.href = URL.createObjectURL(await r.blob()); a.download = r.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    catch (e) { document.getElementById("note").textContent = e.message; }
    button.disabled = false; button.textContent = was;
  }
  return { ask, save };
})();
// The picture: a small WebGL renderer for the very STL files you download. It draws only when something changed.
const View = (() => {
  const canvas = document.getElementById("view"), gl = canvas.getContext("webgl", { antialias: true, alpha: false });
  const VS = `attribute vec3 p, n; uniform mat4 cam; uniform vec4 m0, m1, m2; varying vec3 P, N;
    void main() { vec4 q = vec4(p, 1.); P = vec3(dot(m0, q), dot(m1, q), dot(m2, q)); N = vec3(dot(m0.xyz, n), dot(m1.xyz, n), dot(m2.xyz, n)); gl_Position = cam * vec4(P, 1.); }`;
  // glow 0: a surface with its color. 1: light that is added, for what can be seen through
  const FS = `precision highp float; varying vec3 P, N; uniform vec3 eye, tint; uniform float glow;
    void main() {
      vec3 V = normalize(eye - P), n = normalize(N); if (dot(n, V) < 0.) n = -n;
      float key = .5 + .5 * dot(n, normalize(vec3(-.45, -.7, .62))), rim = pow(1. - abs(dot(n, V)), 2.5);
      gl_FragColor = vec4(glow > .5 ? tint * (.5 + .5 * key + .8 * rim) : tint * (.16 + .95 * key * key) + vec3(.05, .07, .09) * rim, 1.); }`;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  const FRAME = [.52, .62, .72], LOOK = { ring_key: [.05, .85, .9], deck_key: [.05, .85, .9], pin: [.05, .85, .9], diffuser: [1.1, 1.1, 1.05], led_bar: [.42, .5, .58], comb: [.3, .8, .85], pod: [.36, .43, .5], pod_lid: [.36, .43, .5] };
  const S = { yaw: .5, pitch: .3, zoom: 1, apart: 0, ams: true }, U = {}; let prog, parts = {}, boxes = null, scene = null, asked = 0, drawn = 0;
  if (gl) {
    prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    for (const k of ["cam", "m0", "m1", "m2", "eye", "tint", "glow"]) U[k] = gl.getUniformLocation(prog, k);
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 1); for (const a of ["p", "n"]) gl.enableVertexAttribArray(gl.getAttribLocation(prog, a));
    canvas.addEventListener("webglcontextlost", () => { document.getElementById("note").textContent = "The preview stopped. Reload the page to bring it back."; });
    const F = [[0, 1, 2, 1], [0, 2, 1, -1], [1, 0, 2, -1], [1, 2, 0, 1], [2, 0, 1, 1], [2, 1, 0, -1]], out = [];          // a box from 0 to 1
    for (const [a, b, c, s] of F) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const p = [0, 0, 0], n = [0, 0, 0]; p[a] = s > 0 ? 1 : 0; p[b] = u; p[c] = v; n[a] = s; out.push(...p, ...n); }
    boxes = buffer(new Float32Array(out));
  }
  function buffer(data) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return { b, n: data.length / 6 }; }
  function load(stl) {                                          // binary STL: 80 bytes, a count, then 50 bytes per triangle
    const d = new DataView(stl), n = d.getUint32(80, true), out = new Float32Array(n * 18);
    for (let t = 0, o = 0; t < n; t++) for (let v = 0; v < 3; v++) { const at = 84 + t * 50; for (let k = 0; k < 3; k++) out[o++] = d.getFloat32(at + 12 + v * 12 + k * 4, true); for (let k = 0; k < 3; k++) out[o++] = d.getFloat32(at + k * 4, true); }
    return buffer(out);
  }
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
  const GAP = 150, PRINTER = 170, lift = floor => S.apart * GAP * floor;
  function camera(w, h) {
    const R0 = scene.room, top = R0.decks[R0.decks.length - 1] + (S.ams ? R0.ams[2] : 20) + lift(R0.decks.length > 1 ? 3 : 1), low = -PRINTER, phone = h / (Math.min(devicePixelRatio || 1, 2)) < 560, at = [0, 0, (top + low) / 2], f = 1 / Math.tan(.27), high = (top - low) / 2 * (phone ? 1.3 : 1.12), wide = 290;
    const dist = Math.max(high * f, wide * f / (w / h)) * 1.06 / S.zoom + 180, cp = Math.cos(S.pitch), eye = [at[0] + dist * cp * Math.sin(S.yaw), at[1] - dist * cp * Math.cos(S.yaw), at[2] + dist * Math.sin(S.pitch)];
    at[2] += (phone ? 0 : .02) * 2 * high;                  // the title is above, the buttons below
    const F = unit(sub([at[0], at[1], at[2] + 0], eye)), R = unit(cross(F, [0, 0, 1])), T = cross(R, F), near = Math.max(8, dist - 1300), far = dist + 2500, a = (far + near) / (near - far), b = 2 * far * near / (near - far);
    const row = [[...R, -dot(R, eye)].map(v => v * f * h / w), [...T, -dot(T, eye)].map(v => v * f), [...F.map(v => -v * a), dot(F, eye) * a + b], [...F, -dot(F, eye)]];
    return { eye, m: new Float32Array([0, 1, 2, 3].flatMap(c => row.map(q => q[c]))) };
  }
  function put(g, rows, tint, glow, dz = 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, g.b); gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(gl.getAttribLocation(prog, "n"), 3, gl.FLOAT, false, 24, 12);
    gl.uniform3fv(U.tint, tint); gl.uniform1f(U.glow, glow); ["m0", "m1", "m2"].forEach((k, j) => { const r = rows[j].slice(); if (j === 2) r[3] += dz; gl.uniform4fv(U[k], r); }); gl.drawArrays(gl.TRIANGLES, 0, g.n);
  }
  const block = (x0, y0, z0, x1, y1, z1) => [[x1 - x0, 0, 0, x0], [0, y1 - y0, 0, y0], [0, 0, z1 - z0, z0]];
  function draw() {
    asked = 0; if (!gl) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (!scene) return;
    const { eye, m } = camera(w, h), { ams, decks, glass, tube, lid, printer } = scene.room; gl.uniformMatrix4fv(U.cam, false, m); gl.uniform3fv(U.eye, eye); gl.disable(gl.BLEND);
    const px = printer[1] / 2, py = lid[1] / 2 + 6; put(boxes, block(-px, -py, -PRINTER, px, py, -.3), [.1, .12, .14], 0);                 // a plain box for the printer
    for (const [name, rows, floor] of scene.places) if (parts[name]) put(parts[name], rows, LOOK[name] || FRAME, 0, lift(floor));
    if (tube) { const [a, b, z, r] = tube, l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / l, s = (b[1] - a[1]) / l; for (const k of [0, Math.PI / 4]) { const q = r * .92, cy = Math.cos(k), sy = Math.sin(k); put(boxes, [[l * c, -2 * q * s * cy, 2 * q * s * sy, a[0] + q * s * (cy - sy)], [l * s, 2 * q * c * cy, -2 * q * c * sy, a[1] - q * c * (cy - sy)], [0, 2 * q * sy, 2 * q * cy, z - q * (cy + sy)]], [.75, .06, .05], 0); } }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);                             // what you can see through adds light
    put(boxes, block(-glass[0] / 2, -glass[1] / 2, glass[2], glass[0] / 2, glass[1] / 2, glass[2] + glass[3]), [.05, .075, .085], 1, lift(.5));
    if (S.ams) decks.forEach((z, i) => put(boxes, block(-ams[0] / 2, -ams[1] / 2, z, ams[0] / 2, ams[1] / 2, z + ams[2]), [.075, .085, .095], 1, lift(i ? 3 : 1)));
    gl.depthMask(true); drawn++;
  }
  const ask = () => { if (!asked) asked = requestAnimationFrame(draw); };
  function show(next, stls) {
    scene = next; if (!gl) return; for (const g of Object.values(parts)) gl.deleteBuffer(g.b); parts = {}; for (const [k, v] of Object.entries(stls)) parts[k] = load(v); ask();
  }
  const turn = (x, y) => { S.yaw += x; S.pitch = Math.max(-1.2, Math.min(1.35, S.pitch + y)); ask(); }, zoom = k => { S.zoom = Math.max(.5, Math.min(5, S.zoom * k)); ask(); }, touch = new Map();
  canvas.addEventListener("pointerdown", e => { canvas.setPointerCapture(e.pointerId); touch.set(e.pointerId, [e.clientX, e.clientY]); });
  canvas.addEventListener("pointermove", e => {
    const was = touch.get(e.pointerId); if (!was) return; const now = [e.clientX, e.clientY], other = [...touch].find(([k]) => k !== e.pointerId);
    if (other) zoom(Math.hypot(now[0] - other[1][0], now[1] - other[1][1]) / Math.max(1, Math.hypot(was[0] - other[1][0], was[1] - other[1][1]))); else turn(-(now[0] - was[0]) * .008, (now[1] - was[1]) * .008);
    touch.set(e.pointerId, now);
  });
  for (const k of ["pointerup", "pointercancel"]) canvas.addEventListener(k, e => touch.delete(e.pointerId));
  canvas.addEventListener("wheel", e => { if (document.activeElement !== canvas) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015)); }, { passive: false });        // the page is longer than the screen, so the wheel only zooms after a click
  canvas.addEventListener("keydown", e => { const k = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (k) { e.preventDefault(); turn(...k); } else if (e.key === "+" || e.key === "=") zoom(1.15); else if (e.key === "-") zoom(1 / 1.15); });
  new ResizeObserver(ask).observe(canvas);
  return { ok: !!gl, show, clear() { scene = null; ask(); }, set(o) { Object.assign(S, o); ask(); }, look: S, get drawn() { return drawn; } };
})();
const $ = id => document.getElementById(id), make = (tag, text) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; return e; };
const START = { printer: "p2s", ams: "2", tube: "true", room: "390", lid: "" }, FIELDS = ["Width", "Depth", "Thickness", "Front corner radius", "Back corner radius"];
const P = { ...START }; let turn = 0, timer = 0;
for (const [k, v] of new URLSearchParams(location.hash.slice(1))) if (k in START) P[k] = v;                                         // a choice can be bookmarked
const query = () => new URLSearchParams(P).toString(), later = () => { clearTimeout(timer); timer = setTimeout(refresh, 120); };
function set(k, v) { P[k] = v; if (k === "printer") { P.lid = ""; fields(); } controls(); later(); }

for (const [i, name] of FIELDS.entries()) { const l = make("label"), e = make("input"); e.inputMode = "decimal"; e.autocomplete = "off"; l.append(make("span", name), e); e.oninput = typed; $("lid").append(l); }
const boxes = () => [...$("lid").querySelectorAll("input")];
function typed() { const v = boxes().map(e => e.value.trim().replace(",", ".")); P.lid = v.every((x, i) => x === String(USUAL[P.printer]?.[i])) || v.every(x => !x) ? "" : v.join(","); later(); }
function fields() { const v = P.lid ? P.lid.split(",") : USUAL[P.printer] || []; boxes().forEach((e, i) => { e.value = v[i] ?? ""; }); }
function controls() {
  for (const g of document.querySelectorAll(".seg[data-key]")) for (const b of g.children) { b.setAttribute("aria-pressed", b.value === P[g.dataset.key]); b.onclick = () => set(g.dataset.key, b.value); }
  $("roomrow").hidden = P.ams !== "2"; $("room").value = P.room; $("roomn").textContent = P.room + " mm";
  $("hint").textContent = USUAL[P.printer] ? "Filled in for the P2S. Measure the thickness of yours: the slot is made for about 4 mm." : "Bambu Lab doesn't publish the size of this lid, and we haven't measured one. Take it off and measure yours, in millimeters.";
}
async function refresh() {
  const mine = ++turn, now = query(); history.replaceState(null, "", "#" + now);
  try {
    const s = await (await DEMO.ask("/api/plan?" + now)).json(); if (mine !== turn) return; facts(s);
    const got = await (await DEMO.ask("/api/parts?" + now)).json(); if (mine !== turn || !got) return;
    $("note").textContent = View.ok ? "" : "This browser can't show 3D. The downloads work."; View.show(s, Object.fromEntries(Object.entries(got).filter(([n]) => !n.startsWith("fit_")).map(([n, [stl]]) => [n, stl]))); document.body.dataset.shown = s.slug;
  } catch (e) { if (mine === turn) { $("note").textContent = e.message + "."; $("note").textContent = $("note").textContent.replace("..", "."); View.clear(); document.body.dataset.shown = ""; $("facts").replaceChildren(); $("ht").textContent = "Not ready yet"; $("parts").replaceChildren(); for (const b of document.querySelectorAll("[data-get]")) b.disabled = true; } }
}
function facts(s) {
  const n = s.loads; $("ht").textContent = n.height_over_printer_mm + " mm above the printer";
  const rows = [[(s.spec.ams === 2 ? "Two AMS units" : "One AMS unit") + " with full spools", n.load_kg + " kg"], ["Air between the glass and the deck", n.glass_gap_mm + " mm"], ["Highest stress in the plastic, by hand sums", Math.max(n.deck_stress_n_mm2, n.wall_stress_n_mm2).toFixed(1) + " N/mm²"]];
  if (n.tips_over_at_degrees) rows.push(["Tips over when leaned to", "about " + n.tips_over_at_degrees + "°"]); rows.push(["Pieces to print", s.parts.reduce((a, p) => a + p[1], 0)]);
  $("facts").replaceChildren(...rows.map(([a, b]) => { const li = make("li"); li.append(make("span", a), make("b", b)); return li; }));
  const four = /_(fl|fr|rl|rr)$/, rows4 = s.parts.filter(([name]) => !four.test(name) || name.endsWith("_fl") || !s.parts.some(([x]) => x === name.replace(four, "_fl"))).map(([name, n, what]) => { const all = s.parts.filter(([x]) => x.replace(four, "") === name.replace(four, "")); return name.endsWith("_fl") && all.length === 4 ? [name.replace("_fl", "_"), 4, what] : [name, n, what]; });       // one line for the four quarters of a part
  $("parts").replaceChildren(...rows4.map(([name, count, what]) => { const tr = make("tr"); tr.append(make("td", count + " ×"), make("td", name), make("td", what)); return tr; }));
  for (const b of document.querySelectorAll("[data-get]")) { b.disabled = false; b.onclick = () => DEMO.save("/download/" + b.dataset.get + "?" + query(), b); }
}
for (const b of $("side").children) b.onclick = () => { View.set(b.dataset.side === "back" ? { yaw: Math.PI + .5, pitch: .3 } : { yaw: .5, pitch: .3 }); for (const x of $("side").children) x.setAttribute("aria-pressed", x === b); };
$("ghost").onclick = e => { const on = e.currentTarget.getAttribute("aria-checked") !== "true"; e.currentTarget.setAttribute("aria-checked", on); View.set({ ams: on }); };
$("apart").oninput = e => View.set({ apart: e.target.value / 100 }); $("room").oninput = e => set("room", e.target.value);
fields(); controls(); $("note").textContent = "Getting the 3D engine, about a quarter of a megabyte."; refresh();
