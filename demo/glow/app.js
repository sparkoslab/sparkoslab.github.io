/* Made by tools/web_demo/build.py in https://github.com/sparkoslab/spark-gridfinity-glow. Don't edit this copy. Free for personal use: PolyForm Noncommercial 1.0.0. */
"use strict";
/* Stands in for the app's server, so the same page runs on any web host. The work is done by engine.js in a background thread.
   Everything stays in this browser tab: this script only fetches its own 3D engine, and never sends anything. */
const DEMO = (() => {
  const waiting = new Map(); let n = 0, worker = null;
  const LOST = "The 3D engine didn't load. Check your connection, then reload this page.", OLD = "This browser is too old to make drawers. Any browser from the last three years works.";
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
// The preview: a small WebGL renderer for the very STL files you download. It draws only when something changed.
const Glow = (() => {
  const canvas = document.getElementById("view");
  const gl = canvas.getContext("webgl", { antialias: true, alpha: false });
  const VS = `attribute vec3 p, n; uniform mat4 cam; uniform vec4 m0, m1, m2; varying vec3 P, N;
    void main() { vec4 q = vec4(p, 1.); P = vec3(dot(m0, q), dot(m1, q), dot(m2, q)); N = vec3(dot(m0.xyz, n), dot(m1.xyz, n), dot(m2.xyz, n)); gl_Position = cam * vec4(P, 1.); }`;
  // kind 0: opaque. 1: translucent drawer. 2: diffuser. 3: the wall behind. 4: label
  const FS = `precision highp float; varying vec3 P, N; uniform vec3 eye, led, box; uniform vec4 rows; uniform float rowsN, ledY, on; uniform int kind;
    vec3 line(float z) { return vec3(clamp(P.x, 4., box.x - 4.), ledY, z); }
    void main() {
      vec3 V = normalize(eye - P), n = normalize(N); if (dot(n, V) < 0.) n = -n;
      float direct = 0., near = 0., wall = 0.;
      for (int i = 0; i < 4; i++) { if (float(i) >= rowsN) break; float z = i == 0 ? rows.x : i == 1 ? rows.y : i == 2 ? rows.z : rows.w;
        vec3 L = line(z) - P; float d = length(L); direct += max(dot(n, L / max(d, .01)), 0.) / (1. + d * d / 900.); near += 1. / (1. + d * d / 2600.); wall += 1. / (1. + d * d / 1500.); }
      float key = .5 + .5 * dot(n, normalize(vec3(-.45, -.7, .62))), back = clamp((box.y - P.y) / box.y, 0., 1.3);
      vec3 c;
      if (kind == 0) {
        bool inside = P.x > 1.6 && P.x < box.x - 1.6 && P.z > 1.6 && P.z < box.z - 1.6 && P.y > .3 && P.y < box.y - .3;
        c = vec3(.78, .82, .86) * (.035 + .15 * key * key) * (inside ? .5 : 1.) + led * on * (1.5 * direct + (inside ? .5 * exp(-1.1 * back) : .0));
      } else if (kind == 1) {
        float rim = pow(1. - abs(dot(n, V)), 2.5), face = P.y < 3.2 ? 1. : 0.;
        float up = 0.; for (int i = 0; i < 4; i++) { if (float(i) >= rowsN) break; float z = (i == 0 ? rows.x : i == 1 ? rows.y : i == 2 ? rows.z : rows.w) - P.z; up += exp(-z * z / 420.); }
        float side = smoothstep(-10., 34., min(P.x, box.x - P.x));
        c = led * on * (.05 + .34 * rim + .13 * near + face * (.10 + .42 * up * side)) * mix(1.1, .85, clamp(back, 0., 1.)) + vec3(.62, .8, .9) * (.012 + .05 * rim + .035 * key * face);
      } else if (kind == 4) c = vec3(.9, .94, .97) * (.3 + .8 * key * key) + led * on * .10;
      else if (kind == 2) c = mix(led, vec3(1.), .55) * on * 2.2 + vec3(.5) * .12 * key;
      else c = led * on * .30 * wall;
      gl_FragColor = vec4(1. - exp(-1.35 * c), 1.); }`;
  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  let prog, U = {}, parts = {}, scene = null, asked = 0, drawn = 0;
  const S = { yaw: -.62, pitch: .3, zoom: 1, open: 0, color: [0.35, .8, 1], on: 1 };
  if (gl) {
    prog = gl.createProgram(); gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    for (const k of ["cam", "m0", "m1", "m2", "eye", "led", "box", "rows", "rowsN", "ledY", "on", "kind"]) U[k] = gl.getUniformLocation(prog, k);
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 1);
    for (const a of ["p", "n"]) gl.enableVertexAttribArray(gl.getAttribLocation(prog, a));
    canvas.addEventListener("webglcontextlost", () => { document.getElementById("note").textContent = "The preview stopped. Reload the page to bring it back."; });
  }

  function load(name, stl) {                                   // binary STL: 80 bytes, a count, then 50 bytes per triangle
    const d = new DataView(stl), n = d.getUint32(80, true), out = new Float32Array(n * 18);
    for (let t = 0, o = 0; t < n; t++) for (let v = 0; v < 3; v++) { const at = 84 + t * 50; for (let k = 0; k < 3; k++) out[o++] = d.getFloat32(at + 12 + v * 12 + k * 4, true); for (let k = 0; k < 3; k++) out[o++] = d.getFloat32(at + k * 4, true); }
    if (parts[name]) gl.deleteBuffer(parts[name].buf);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW); parts[name] = { buf, n: n * 3 };
  }
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
  function camera(w, h) {
    const [X, Y, Z] = scene.outside, slide = S.open * Y * .62, at = [X / 2, Y / 2 - slide / 2 + 8, Z / 2], f = 1 / Math.tan(.27), r = Math.hypot(X, Y + slide + 24, Z) / 2;
    const dist = Math.max(r * f * 1.02 / Math.min(1, w / h), r * 1.6) / S.zoom, cp = Math.cos(S.pitch);
    const eye = [at[0] + dist * cp * Math.sin(S.yaw), at[1] - dist * cp * Math.cos(S.yaw), at[2] + dist * Math.sin(S.pitch)];
    const F = unit(sub(at, eye)), R = unit(cross(F, [0, 0, 1])), T = cross(R, F), near = Math.max(4, dist - 1.15 * r - 30), far = dist + 3 * r + 600, a = (far + near) / (near - far), b = 2 * far * near / (near - far);
    const row = [[...R, -dot(R, eye)].map(v => v * f * h / w), [...T, -dot(T, eye)].map(v => v * f), [...F.map(v => -v * a), dot(F, eye) * a + b], [...F, -dot(F, eye)]];
    return { eye, m: new Float32Array([0, 1, 2, 3].flatMap(c => row.map(q => q[c]))) };
  }
  function draw() {
    asked = 0; if (!gl || !scene) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const { eye, m } = camera(w, h), z = [...scene.led.z, 0, 0, 0, 0].slice(0, 4);
    gl.uniformMatrix4fv(U.cam, false, m); gl.uniform3fv(U.eye, eye); gl.uniform3fv(U.led, S.color); gl.uniform3fv(U.box, scene.outside); gl.uniform4fv(U.rows, z); gl.uniform1f(U.rowsN, scene.led.z.length); gl.uniform1f(U.ledY, scene.led.y); gl.uniform1f(U.on, S.on);
    const put = (name, kind, places) => {
      const g = parts[name]; if (!g) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, g.buf); gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(gl.getAttribLocation(prog, "n"), 3, gl.FLOAT, false, 24, 12); gl.uniform1i(U.kind, kind);
      places.forEach((q, i) => { const r = q.map(v => v.slice()); if ((name === "drawer" || name === "label") && i === 0) r[1][3] -= S.open * scene.outside[1] * .62; ["m0", "m1", "m2"].forEach((k, j) => gl.uniform4fv(U[k], r[j])); gl.drawArrays(gl.TRIANGLES, 0, g.n); });
    };
    const P = scene.places;
    gl.disable(gl.BLEND); put("frame", 0, P.frame); if (P.led_bar) { put("led_bar", 0, P.led_bar); put("diffuser", 2, P.diffuser); } if (P.label) put("label", 4, P.label);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.depthMask(false);          // light adds up, whichever drawer comes first
    if (eye[1] < scene.outside[1]) put("wall", 3, [[[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]]);
    put("drawer", 1, P.drawer); gl.depthMask(true); drawn++;
  }
  const ask = () => { if (!asked) asked = requestAnimationFrame(draw); };

  function show(next, stls) {
    scene = next; if (!gl) return; parts.wall && gl.deleteBuffer(parts.wall.buf); parts = parts.wall ? (delete parts.wall, parts) : parts;
    for (const k of Object.keys(parts)) if (!stls[k]) { gl.deleteBuffer(parts[k].buf); delete parts[k]; }
    for (const [k, v] of Object.entries(stls)) load(k, v);
    const [X, , Z] = scene.outside, y = scene.led.y + 8, e = 420, a = [-e, y, -e], b = [X + e, y, -e], c = [X + e, y, Z + e], d = [-e, y, Z + e], v = [a, b, c, a, c, d].flatMap(q => [...q, 0, -1, 0]);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); parts.wall = { buf, n: 6 }; ask();
  }
  const turn = (x, y) => { S.yaw += x; S.pitch = Math.max(-1.2, Math.min(1.35, S.pitch + y)); ask(); }, zoom = k => { S.zoom = Math.max(.5, Math.min(5, S.zoom * k)); ask(); };
  const touch = new Map();
  canvas.addEventListener("pointerdown", e => { canvas.setPointerCapture(e.pointerId); touch.set(e.pointerId, [e.clientX, e.clientY]); });
  canvas.addEventListener("pointermove", e => {
    const was = touch.get(e.pointerId); if (!was) return;
    const now = [e.clientX, e.clientY], other = [...touch].find(([k]) => k !== e.pointerId);
    if (other) zoom(Math.hypot(now[0] - other[1][0], now[1] - other[1][1]) / Math.max(1, Math.hypot(was[0] - other[1][0], was[1] - other[1][1]))); else turn(-(now[0] - was[0]) * .008, (now[1] - was[1]) * .008);
    touch.set(e.pointerId, now);
  });
  for (const k of ["pointerup", "pointercancel"]) canvas.addEventListener(k, e => touch.delete(e.pointerId));
  canvas.addEventListener("wheel", e => { if (document.activeElement !== canvas) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015)); }, { passive: false });
  canvas.addEventListener("keydown", e => { const k = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (k) { e.preventDefault(); turn(...k); } else if (e.key === "+" || e.key === "=") zoom(1.15); else if (e.key === "-") zoom(1 / 1.15); });
  new ResizeObserver(ask).observe(canvas);
  return { ok: !!gl, show, set(o) { Object.assign(S, o); ask(); }, look: S, get drawn() { return drawn; } };
})();
const $ = id => document.getElementById(id), make = (tag, text) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; return e; };
const START = { w: 4, d: 6, u: 6, dividers: 1, floor: "grid", strip: 10, tilt: 0, standoff: 20 };
const RANGE = { w: [1, 8], d: [2, 8], u: [5, 24] };
const COLORS = { "Ice blue": ["#8fdcff", [.42, .8, 1]], Cyan: ["#19f0ff", [.05, .92, 1]], Warm: ["#ffd9a3", [1, .72, .42]], Amber: ["#ff9b21", [1, .48, .06]], Off: ["#1a1f23", null] };
const NAMES = { frame: "Frame", drawer: "Drawer", label: "Label", led_bar: "Light bar", diffuser: "Diffuser", key: "Key" };
let P = { ...START }, custom = false, turn = 0, timer = 0;

for (const [k, v] of new URLSearchParams(location.hash.slice(1))) if (k in START) P[k] = typeof START[k] === "number" ? parseInt(v, 10) : v;         // a size can be bookmarked
const query = () => new URLSearchParams(P).toString();
const ask = DEMO.ask;

function set(k, v) {
  P[k] = v; if (k === "w" && P.dividers > v) P.dividers = v;
  controls(); clearTimeout(timer); timer = setTimeout(refresh, 90);
}
function controls() {
  for (const s of document.querySelectorAll(".step")) {
    const k = s.dataset.key, [lo, hi] = RANGE[k], v = P[k];
    if (!s.firstChild) {
      const name = s.parentNode.firstElementChild.textContent.toLowerCase(), a = make("button", "−"), o = make("output"), b = make("button", "+");
      a.setAttribute("aria-label", "Less " + name); b.setAttribute("aria-label", "More " + name); const by = n => () => set(k, Math.min(hi, Math.max(lo, (P[k] || START[k]) + n))); a.onclick = by(-1); b.onclick = by(1); s.append(a, o, b);
    }
    s.children[0].disabled = v <= lo; s.children[2].disabled = v >= hi; s.children[1].textContent = v + (k === "u" ? "U (" + v * 7 : " (" + (v * 42 - (k === "d" ? 4 : 0))) + " mm)";
  }
  for (const g of document.querySelectorAll(".seg[data-key]")) for (const b of g.children) {
    const k = g.dataset.key, odd = k === "u" && (custom || ![6, 12, 18].includes(P.u));
    b.setAttribute("aria-pressed", k === "u" ? (b.value === "custom" ? odd : !odd && +b.value === P.u) : b.value === String(P[k]));
    if (k === "dividers") b.disabled = +b.value > P.w;
    b.onclick = () => { if (k === "u") { custom = b.value === "custom"; if (custom) return controls(); } set(k, typeof START[k] === "number" ? +b.value : b.value); };
  }
  $("custom").hidden = !(custom || ![6, 12, 18].includes(P.u));
  for (const e of document.querySelectorAll(".led")) e.hidden = !P.strip;
  $("standoff").value = P.standoff; $("standoffn").textContent = P.standoff + " mm";
}

async function refresh() {
  const mine = ++turn, size = query(); history.replaceState(null, "", "#" + size);             // P can change while this waits
  try {
    const s = await (await ask("/api/plan?" + size)).json(); if (mine !== turn) return;
    facts(s);
    const names = Object.keys(s.places), got = await Promise.all(names.map(async n => (await ask("/api/stl?" + size + "&part=" + n)).arrayBuffer())); if (mine !== turn) return;
    $("note").textContent = Glow.ok ? "" : "This browser can't show 3D. The downloads work.";
    Glow.show(s, Object.fromEntries(names.map((n, i) => [n, got[i]]))); document.body.dataset.shown = s.slug;
    const grams = await (await ask("/api/grams?" + size)).json(); if (mine === turn && grams) { facts({ ...s, grams }); document.body.dataset.done = s.slug; }
  } catch (e) { if (mine === turn) { $("note").textContent = e.message; for (const b of document.querySelectorAll("[data-get]")) b.disabled = true; } }
}
function facts(s) {
  const mm = a => a.join(" × ") + " mm";
  $("ht").textContent = s.outside.join(" × ") + " mm outside";
  const rows = [["Fits in each drawer", s.bins[0] ? `${s.bins[0]} × ${s.bins[1]} bins, up to ${s.bins[2]}U` : P.floor === "flat" ? "Flat floor" : "Flat floor, too narrow for bins"], ["Inside of a drawer", mm(s.inside)], ["Back open to the light", Math.round(s.open_back * 100) + "%"], ["Gap around the drawer", s.clearance + " mm"], ["Label", s.label ? s.label + " × 12 mm" : "No room for one"]];
  if (P.strip) rows.push(["LED strip", (s.led_length / 1000).toFixed(2) + " m"]);
  $("facts").replaceChildren(...rows.map(([a, b]) => { const li = make("li"); li.append(make("span", a), make("b", b)); return li; }));
  $("warn").replaceChildren(...s.warnings.map(w => make("li", w)));
  $("parts").replaceChildren(...s.parts.map(p => { const tr = make("tr"); tr.append(make("td", p.count + " ×"), make("td", NAMES[p.name]), make("td", p.size.map(Math.round).join(" × ")), make("td", s.grams ? Math.max(1, Math.round(s.grams[p.name])) + " g" : "")); return tr; }));
  for (const b of document.querySelectorAll("[data-get]")) { b.disabled = false; b.onclick = () => DEMO.save("/download/" + b.dataset.get + "?" + query(), b); }
}
function color(name) { const c = COLORS[name][1]; Glow.set(c ? { color: c, on: 1 } : { on: 0 }); for (const b of $("colors").children) b.setAttribute("aria-pressed", b.getAttribute("aria-label") === name); }
for (const [name, [css]] of Object.entries(COLORS)) { const b = make("button"); b.className = "swatch"; b.style.setProperty("--c", css); b.title = name; if (name === "Off") b.textContent = "Off"; b.setAttribute("aria-label", name); b.onclick = () => color(name); $("colors").append(b); }
for (const b of $("side").children) b.onclick = () => { Glow.set(b.dataset.side === "back" ? { yaw: Math.PI - .55, pitch: .26 } : { yaw: -.62, pitch: .3 }); for (const x of $("side").children) x.setAttribute("aria-pressed", x === b); };
$("open").oninput = e => Glow.set({ open: e.target.value / 100 });
$("standoff").oninput = e => set("standoff", +e.target.value);
color("Ice blue"); controls(); $("note").textContent = "Getting the 3D engine, about a quarter of a megabyte."; refresh();
