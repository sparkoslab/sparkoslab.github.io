/* Made by tools/web_demo/build.py in https://github.com/sparkoslab/spark-auto. Don't edit this copy. Free for personal use: PolyForm Noncommercial 1.0.0. */
"use strict";
/* The 3D page. Loaded only when it opens. Uses the helpers in app.js. Works with any .glb: every named object in the file is a part,
   and hoods, wheels and engine covers are found by their names. */
window.Viewer = (() => {
  const ICE = 0x50d7ff, AMBER = 0xffb02e, GHOST = .16, NEAR = .2, THIN = .2, CLOSE = .74, SHELL = .42, GLASS = .3;
  const HOOD = /^(hood|bonnet)(?!.*(latch|hinge|prop|strut|release|cable))/, COVER = /engine_?cover/, WHEEL = /^(wheel|tire|tyre|rim)s?(_(fl|fr|rl|rr|front|rear|left|right|l|r|\d+))*$/;
  const BONES = /^(frame|chassis|subframe|engine_block|engine|transmission|gearbox|driveshaft|rear_axle|differential)$/;      /* with one part lit, these stay as a faint outline so you can tell where on the car you are */
  /* where to stand for each layer: x + = driver's side, y + = up, z + = front */
  const FROM = {top: [.5, 1, .8], deep: [.45, .3, 1], evap: [.9, .75, .35], elec: [.5, 1, .75], front: [1, .28, .6], rear: [.8, -.45, -.6], fuel: [.75, -.6, .3], cabin: [.4, .55, -1], body: [1, .4, 1], other: [.9, .5, .9]};
  const VIEW = {all: [.95, .42, 1], tall: [.62, .5, 1], engine: [.5, 1, 1], under: [.62, -.72, .42], hood: [.28, .78, 1]}, LIFT = -1.02;
  let codes = [], page, three = null, sel = null, view = "all", off = new Set(), apart = 0, solid = 1, bodyOn = true, xray = false, hoodUp = false, cover = null, seq = 0, opening = null, ready = false, problem = "";

  /* ---- what the page says ---- */
  const parts = () => CAR.parts, partRow = p => `<button class="row" data-part3d="${esc(p.id)}"><span class="g"><b>${esc(p.name)}</b></span></button>`, rowJob = j => `<button class="row" data-job3d="${esc(j.id)}"><span class="g"><b>${esc(j.title)}</b></span></button>`;
  const back = `<button class="btn back3d" data-list3d>All jobs and parts</button>`, layerName = id => CAR.layers.find(l => l.id === id).name;
  function partCard(p) {
    return `${back}<article class="card" data-card3d="${esc(p.id)}"><p class="faint">${esc(layerName(p.layer))}</p><h2 class="title">${esc(p.name)}</h2><p class="plain">${esc(p.plain) || `<span class="dim">No notes on this part yet. You can add your own in vehicle.json.</span>`}</p>
    ${askButton("part", p.id, p.name, "Ask Spark about this part")}
    ${block("How it's held", (p.held ? `<p>${esc(p.held)}</p>` : "") + (p.place ? `<p class="faint">${esc(p.place)}</p>` : ""))}${block("How tight", p.specs.map(tight).join(""))}
    ${block("Jobs", p.jobs.map(id => rowJob(jobOf(id))).join(""))}${block("Codes", p.codes.filter(codeOf).map(c => codeRow(c)).join(""))}<div id="pages3d"></div></article>`;
  }
  function jobCard(j) {
    return `${back}<article class="card" data-card3d="${esc(j.id)}"><h2 class="title">${esc(j.title)}</h2><p class="plain">${esc(j.intro)}</p>
    ${askButton("job", j.id, j.title, "Ask Spark about this job")}
    ${block("Lit up in 3D", `<div class="chips">${j.parts.map(id => `<button class="chip" data-part3d="${esc(id)}">${esc(partOf(id).name)}</button>`).join("")}</div>`)}
    ${block("Tools", j.tools.map(t => `<div class="cause tool"><span>${esc(t.name)}</span><span class="k">${esc(t.size || "")}</span></div>`).join(""))}
    ${block("Step by step", j.steps.map((s, i) => `<details ${i ? "" : "open"}><summary>${i + 1}. ${esc(s.title)}</summary><div class="steps">${s.items.map((x, n) => tick(`job:${j.id}:${i}:${n}`, x)).join("")}</div></details>`).join(""))}
    ${block("How tight", j.specs.map(tight).join(""))}${block("Watch out for", j.watch.map(w => `<div class="part">${esc(w)}</div>`).join(""))}${block("After the job", j.after ? `<p>${esc(j.after)}</p>` : "")}
    <div class="block btns"><button class="btn primary" data-newlog="${esc(j.codes.slice(0, 1).join())}" data-title="${esc(j.title)}">Log this repair</button></div>${block("Codes it fixes", j.codes.filter(codeOf).map(c => codeRow(c)).join(""))}</article>`;
  }
  const listCard = () => `${CAR.jobs.length ? `<div class="card"><h2>Jobs</h2>${CAR.jobs.map(rowJob).join("")}</div>` : ""}<div class="card"><h2>All ${parts().length} parts</h2>${CAR.layers.map(l => `<details><summary>${esc(l.name)} <span class="faint">${l.count}</span></summary><div class="steps">${parts().filter(p => p.layer === l.id).map(partRow).join("")}</div></details>`).join("")}</div>${CAR.note ? `<p class="faint">${esc(CAR.note)}</p>` : ""}`;
  function codesCard() {
    const row = c => `<button class="row" data-code3d="${esc(c.code)}"><span class="g"><span class="code ${c.level}3d">${esc(c.code)}</span> <b>${esc(c.title)}</b><br><span class="faint">${esc(c.kinds.join(", "))}${c.parts.length ? ". " + c.parts.map(id => esc(partOf(id).name)).join(", ") : ""}</span></span>${badge(c.urgency)}</button>`;
    return `${back}<div class="card" data-card3d="codes"><h2>Your codes</h2>${mine.demo ? `<p class="faint">From the demo scan</p>` : ""}${codes.map(row).join("") || (mine.scanned ? `<p class="good">No codes in the last scan.</p>` : `<p class="dim">No scan yet.</p><div class="btns gap"><button class="btn primary" data-page="scan">Scan the car</button></div>`)}</div>`;
  }
  let mine = {};
  /* the plastic engine cover hides the parts under it, so it comes off by itself when the body does. The button decides otherwise. */
  const coverOn = () => cover === null ? bodyOn && view === "all" && solid >= .9 : cover;
  const panel = h => { $("#panel3d").innerHTML = h; };
  function press() {
    const on = {body: bodyOn && view === "all" && !xray, cut: xray && view === "all", engine: view === "engine", under: view === "under", codes: view === "codes", hood: hoodUp && view === "all", cover: coverOn()};
    $$("[data-view3d]", page).forEach(b => { if (b.dataset.view3d !== "reset") b.setAttribute("aria-pressed", String(!!on[b.dataset.view3d])); });
    $$("[data-layer3d]", page).forEach(b => { const l = b.dataset.layer3d; if (l !== "all" && l !== "none") b.setAttribute("aria-pressed", String(l === "body" ? bodyOn : !off.has(l))); });
    $("#fade3d").value = bodyOn ? Math.round(100 - solid * 100) : 100; $("#apart3d").value = Math.round(apart * 100);
  }
  const inSight = () => { const r = $("#stage3d").getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * .5) $("#stage3d").scrollIntoView({block: "start"}); };
  const aim = () => { if (three) { three.look(); sel ? three.toPart() : three.toView(); inSight(); } };

  /* ---- picking something ---- */
  function choose(x, kind) {
    const n = ++seq; sel = {kind, id: x.id, main: kind === "job" ? x.main : x.id, parts: kind === "job" ? x.parts : [x.id]}; if (!sel.main) sel = null;
    view = kind; panel(kind === "job" ? jobCard(x) : partCard(x)); press();
    if (three) aim(); else $("#panel3d").scrollIntoView({block: "start"});
    if (kind === "part") api("/api/pages?q=" + encodeURIComponent(x.name)).then(r => { if (n === seq && r.pages.length) $("#pages3d").innerHTML = block(CAR.demo ? "From the demo manual" : "From your manual", manualPages(r.pages)); }).catch(() => {});
  }
  const part = id => choose(partOf(id), "part"), job = id => choose(jobOf(id), "job");
  function codeIn3d(c) {
    const own = CAR.jobs.find(j => j.codes.includes(c)), hit = codes.find(x => x.code === c);
    if (own) job(own.id); else if (hit && hit.parts.length) part(hit.parts[0]); else code(c).catch(e => toast(e.message));
  }
  async function set(v) {
    if (v === "cover") { cover = !coverOn(); press(); if (three) three.look(); return; }
    const n = ++seq;
    if (v === "codes") { const r = await api("/api/my-codes"); if (n !== seq) return; mine = r; codes = r.codes; }
    const had = sel || view === "codes"; sel = null;
    if (v === "hood") { hoodUp = !(hoodUp && view === "all" && !had); bodyOn = true; xray = false; solid = 1; view = "all"; }
    else if (v === "body" || v === "cut") { xray = v === "cut"; bodyOn = !xray; if (xray) hoodUp = false; if (solid < .06) solid = 1; const stay = view === "all"; view = "all"; if (had) panel(listCard()); press(); if (three) { three.look(); if (!stay) three.toView(); } return; }
    else if (v === "reset") { bodyOn = true; xray = false; hoodUp = false; cover = null; solid = 1; apart = 0; off.clear(); view = "all"; $("#find3d").value = ""; }
    else view = v;
    if (v === "codes") panel(codesCard()); else if (had || v === "reset") panel(listCard());
    press(); aim();
  }
  /* layers: one at a time, or all on and off, so you can peel the car down to what you're after */
  function layer(id) {
    xray = false;
    if (id === "all" || id === "none") { off = new Set(id === "none" ? CAR.layers.map(l => l.id) : []); bodyOn = id === "all"; }
    else if (id === "body") bodyOn = !bodyOn; else off.has(id) ? off.delete(id) : off.add(id);
    if (bodyOn && solid < .06) solid = 1;
    press(); if (three) three.look();
  }
  async function find(q, enter) {
    const n = ++seq;
    if (!q.trim()) { if (!sel && view !== "codes") panel(listCard()); return; }
    try {
      const r = await api("/api/lookup?q=" + encodeURIComponent(q)); if (n !== seq) return;
      const js = r.jobs.map(jobOf), ps = r.parts.map(partOf); r.codes.forEach(c => CAR.jobs.filter(j => j.codes.includes(c.id) && !js.includes(j)).forEach(j => js.push(j)));
      if (enter && (js[0] || ps[0])) { $("#find3d").blur(); return js[0] && !(ps[0] && ps[0].name.toLowerCase() === q.trim().toLowerCase()) ? job(js[0].id) : part(ps[0].id); }
      panel((js.length ? `<div class="card"><h2>Jobs</h2>${js.map(rowJob).join("")}</div>` : "") + (ps.length ? `<div class="card"><h2>Parts</h2>${ps.map(partRow).join("")}</div>` : "") || `<div class="banner">Nothing here matches that. Try a part name, a job or a code.</div>${listCard()}`);
    } catch (e) { toast(e.message); }
  }
  function list() { sel = null; view = "all"; panel(listCard()); press(); const q = $("#find3d").value; if (q.trim()) find(q); if (three) { three.look(); three.toView(); } }

  /* ---- from a .glb file to parts ---- */
  /* the part's own color blends toward the tint when lit or faint; "rim" makes a see-through shell bright at its edges, like glass */
  function material(T, src) {
    const o = Array.isArray(src) ? src[0] : src, m = o.isMeshStandardMaterial ? o.clone() : new T.MeshStandardMaterial({color: o.color || 0xb0b8be, map: o.map || null, roughness: .7, transparent: o.transparent, opacity: o.opacity, side: o.side, vertexColors: o.vertexColors});
    if (m.transmission) { m.transmission = 0; m.transparent = true; m.opacity = Math.min(m.opacity, .35); }
    if (m.transparent && m.opacity > .98 && !m.map) m.transparent = false;
    const u = {uTint: {value: new T.Color()}, uMix: {value: 0}, uRim: {value: 0}};
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uTint; uniform float uMix; uniform float uRim;")
        .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uTint, uMix);")
        .replace("#include <output_fragment>", "float rimV = 1. - abs(dot(normalize(vViewPosition), normal)); diffuseColor.a *= mix(1., .18 + 2.6 * rimV * rimV * rimV, uRim);\n#include <output_fragment>");
    };
    m.customProgramCacheKey = () => "auto"; m.userData = {u, base: m.transparent ? m.opacity : 1, own: m.emissive.clone(), ownLight: m.emissiveIntensity, map: m.emissiveMap, shine: m.envMapIntensity};
    return m;
  }
  /* one plain shape in the car's own space, whatever way the file stored it */
  function bake(T, m, world) {
    const g = new T.BufferGeometry(), a = m.geometry.attributes, v = new T.Vector3(), n = a.position.count, pos = new Float32Array(n * 3), turn = new T.Matrix3().getNormalMatrix(world);
    for (let i = 0; i < n; i++) v.fromBufferAttribute(a.position, i).applyMatrix4(world).toArray(pos, i * 3);
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    if (a.normal) { const nor = new Float32Array(n * 3); for (let i = 0; i < n; i++) v.fromBufferAttribute(a.normal, i).applyMatrix3(turn).normalize().toArray(nor, i * 3); g.setAttribute("normal", new T.BufferAttribute(nor, 3)); }
    for (const k of ["uv", "uv2", "color"]) if (a[k]) g.setAttribute(k, a[k]);
    if (m.geometry.index) g.setIndex(m.geometry.index.clone());
    if (world.determinant() < 0) {      /* a mirrored object is inside out until its triangles are turned around */
      if (!g.index) g.setIndex([...Array(n).keys()]);
      const x = g.index.array; for (let i = 0; i + 2 < x.length; i += 3) { const t = x[i]; x[i] = x[i + 2]; x[i + 2] = t; }
    }
    if (!a.normal) g.computeVertexNormals();
    return g;
  }
  function read(T, gltf) {
    const root = gltf.scene, json = gltf.parser.json, links = gltf.parser.associations, found = [], groups = {};
    root.updateMatrixWorld(true);
    const nameOf = o => { for (let x = o; x; x = x.parent) { if (x.userData.name in CAR.objects) return x.userData.name; const i = (links.get(x) || {}).nodes, n = i === undefined ? null : json.nodes[i]; if (n && n.mesh !== undefined) return n.name || json.meshes[n.mesh].name || "Object " + i; } return ""; };
    const ids = {}; root.traverse(o => { if (o.isMesh && o.geometry.attributes.position) { const id = CAR.objects[nameOf(o)]; if (id) { found.push([o, id]); (ids[id] ||= new T.Box3()).expandByObject(o); } } });
    if (!found.length) throw new Error("There's nothing to draw in this .glb file.");
    /* turn it so the front points at +z, stand it on the ground and center it */
    const all = Object.values(ids).reduce((b, x) => b.union(x), new T.Box3()), size = all.getSize(new T.Vector3()), mid = all.getCenter(new T.Vector3());
    let front = CAR.front;
    if (!front) {
      const ax = size.x > size.z ? "x" : "z", FORE = /hood|bonnet|headl|grille|radiator|wind.?s(hield|creen)|front|steering/, AFT = /trunk|tail|rear|muffler|exhaust|bed|boot/, mean = r => { const l = Object.keys(ids).filter(i => r.test(i)); return l.length ? l.reduce((s, i) => s + (ids[i].min[ax] + ids[i].max[ax]) / 2, 0) / l.length : mid[ax]; };
      front = (mean(FORE) < mean(AFT) ? "-" : "+") + ax;
    }
    const long = front[1] === "x" ? size.x : size.z, k = long > 2.2 && long < 8 ? 1 : 4.8 / long;      /* a file in inches or millimeters still comes out car-sized */
    const fit = new T.Matrix4().makeRotationY({"+z": 0, "-z": Math.PI, "+x": -Math.PI / 2, "-x": Math.PI / 2}[front]).multiply(new T.Matrix4().makeScale(k, k, k)).multiply(new T.Matrix4().makeTranslation(-mid.x, -all.min.y, -mid.z));
    for (const [o, id] of found) {
      const m = new T.Mesh(bake(T, o, fit.clone().multiply(o.matrixWorld)), material(T, o.material)), glass = m.material.userData.base < 1;
      m.userData = {part: id}; m.castShadow = !glass; m.receiveShadow = true; if (!groups[id]) { groups[id] = new T.Group(); groups[id].name = id; } groups[id].add(m);
    }
    return groups;
  }

  /* ---- the picture ---- */
  function scene(T, host, groups) {
    const cv = document.createElement("canvas"), r = new T.WebGLRenderer({canvas: cv, antialias: true});
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.setClearColor(0x000000, 1);
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
    cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "3D model of the car. Every part is also in the list."); host.prepend(cv);
    const S = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .04, 60), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    cam.position.set(9, 4, 10);
    /* a small light box around the car gives metal something to reflect */
    function studio() {
      const room = new T.Scene(), g = new T.PMREMGenerator(r); room.background = new T.Color(0x11161a);
      const lamp = (x, y, z, w, h, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(v, v, v), side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
      lamp(0, 6, 0, 2.6, 9, 3.2); lamp(3.6, 5, 1, .5, 9, 2.6); lamp(-3.6, 5, 1, .5, 9, 2.6); lamp(7, 1.6, 2, 7, 1.1, 1.7); lamp(-7, 1.6, -2, 7, 1.1, 1.3); lamp(0, 2, 8, 5, .9, 1.5); lamp(0, 2.4, -8, 5, .9, 1.3); lamp(0, -5, .01, 5, 7, .4);
      if (S.environment) S.environment.dispose();
      S.environment = g.fromScene(room, .03).texture; g.dispose();
    }
    studio();
    const sun = new T.DirectionalLight(0xffffff, 1.0); sun.position.set(3, 7, 4.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .012;
    Object.assign(sun.shadow.camera, {left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 17}); S.add(sun);
    const lamp = (c, v, x, y, z) => { const l = new T.DirectionalLight(c, v); l.position.set(x, y, z); S.add(l); };
    lamp(0xcfe8ff, .42, -5, 2.5, 3); lamp(0x9adfff, .8, -2.5, 3.5, -6); lamp(0xcfe8ff, .4, -2, -5, 2); S.add(new T.HemisphereLight(0xeaf2f8, 0x0b1116, .30));      /* fill, rim, a little from below, sky */
    const world = new T.Group(), floor = new T.Group(); S.add(world, floor);

    /* parts: each mesh has its own material, so one part can light up or fade alone. Panels also get a depth-only twin,
       so a see-through body shows its nearest skin and not every layer behind it. */
    const XRAY = new T.Color(0x7fb4c6), P = {}, all = [], whole = new T.Box3(), layerOf = Object.fromEntries(parts().map(p => [p.id, p.layer])); let meshes = [];
    for (const id in groups) {
      const g = groups[id], box = new T.Box3().setFromObject(g), size = box.getSize(new T.Vector3()).length(), layer = layerOf[id];
      const p = P[id] = {id, g, layer, base: box, box: box.clone(), mid: box.getCenter(new T.Vector3()), small: size < .42, big: size > .55, deep: size < .42 && ["top", "deep", "elec", "evap", "cabin"].includes(layer), op: 0, to: 1, glow: 0, tint: ICE, skins: [], was: "", mats: g.children.map(m => m.material)};
      whole.union(box); if (!layer) throw new Error("No part called " + id);
      g.children.slice().forEach(m => {
        all.push(m); if (layer !== "body" || m.material.userData.base < 1) return;
        const d = new T.Mesh(m.geometry, new T.MeshBasicMaterial({colorWrite: false, side: T.DoubleSide})); d.renderOrder = 1; d.visible = false; m.renderOrder = 2; p.skins.push(d); g.add(d);
      });
      world.add(g);
    }
    const Q = Object.values(P), L = whole.max.z - whole.min.z, W2 = (whole.max.x - whole.min.x) / 2, tall = whole.max.y;
    {      /* a dark polished floor: the car is drawn once upside down, then the floor over it lets a little through. Gone from below. */
      const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"), g = x.createRadialGradient(256, 256, 20, 256, 256, 254);
      g.addColorStop(0, "rgba(4,8,11,.88)"); g.addColorStop(.5, "rgba(7,13,17,.86)"); g.addColorStop(.8, "rgba(2,4,6,.96)"); g.addColorStop(1, "rgba(0,0,0,1)"); x.fillStyle = "#000"; x.fillRect(0, 0, 512, 512); x.clearRect(2, 2, 508, 508); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; const w = W2 * 7.4, l = L * 1.97;
      const f = new T.Mesh(new T.PlaneGeometry(w, l), new T.MeshBasicMaterial({map: t, toneMapped: false, transparent: true, depthWrite: false})); f.rotation.x = -Math.PI / 2; f.position.y = -.004; f.renderOrder = -2;
      const far = new T.Mesh(new T.RingGeometry(Math.min(w, l) / 2 - .1, 60, 48), new T.MeshBasicMaterial({color: 0, transparent: true, depthWrite: false})); far.rotation.x = -Math.PI / 2; far.position.y = -.006; far.renderOrder = -3; floor.add(f, far);
    }
    /* the hood swings on its back edge */
    const lids = Q.filter(p => HOOD.test(p.id) && p.mid.z > 0), hinge = new T.Vector3(), lid = new T.Box3(); let lift = 0;
    if (lids.length) {
      lids.forEach(p => lid.union(p.box)); const back = lid.min.z + (lid.max.z - lid.min.z) * .05; let y = 0;
      for (const p of lids) for (const m of p.g.children) { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) if (a.getZ(i) < back) y = Math.max(y, a.getY(i)); }
      hinge.set(0, y, lid.min.z + .02);
    }
    /* which way each part goes when the car is pulled apart: away from the middle of its own group, and each layer to its own height */
    for (const p of Q) {
      const m = p.mid, s = Math.sign(m.x), z = m.z / L, side = s * Math.min(1, Math.abs(m.x) / .5), v = p.move = new T.Vector3();
      if (p.layer === "body") {
        if (lids.includes(p)) v.set(side * .1, 1, .55); else if (m.y > tall * .74) v.set(side * .12, 1.15, m.z > 0 ? .25 : -.1); else if (z > .4) v.set(side * .25, .1, .85); else if (z < -.43) v.set(side * .1, 0, -.8);
        else if (Math.abs(m.x) < W2 * .4) v.set(0, .95, z < 0 ? -.55 : .1); else v.set(side * .8, .08, z < -.2 ? -.35 : 0);
      } else if (p.layer === "cabin") v.set(m.x * .35, .72 + (m.y - .8) * .5, m.z * .2);
      else if (p.layer === "front") Math.abs(m.x) > W2 * .35 ? v.set(s * (.12 + (Math.abs(m.x) - .3) * 1.35), (m.y - .5) * .5, z * .3) : v.set(m.x * .3, m.y > .8 ? .3 : -.12, .1);
      else if (p.layer === "rear") v.set(m.x * .55, (m.y - .55) * .4, z * .6);
      else if (p.layer === "fuel") v.set(m.x * 1.1, -.2, z * .5);
      else if (z > .15) v.set(m.x * .95, ({top: .5, deep: .06, evap: .42, elec: .5}[p.layer] ?? .2) + (m.y - .75) * 1.1, (m.z - L * .34) * 1.15); else v.set(m.x * .8, .05, z * .5);
    }
    const tmp = new T.Vector3(), swing = new T.Matrix4(); let pulled = "";
    function spread() {
      const now = apart + " " + lift; if (pulled === now) return;
      pulled = now;
      for (const p of Q) {
        const up = lift && lids.includes(p); p.g.rotation.x = up ? LIFT * lift : 0; p.g.position.copy(p.move).multiplyScalar(apart);
        if (up) p.g.position.add(hinge).sub(tmp.copy(hinge).applyEuler(p.g.rotation));
        p.box.copy(p.base).applyMatrix4(swing.compose(p.g.position, p.g.quaternion.setFromEuler(p.g.rotation), p.g.scale)); p.box.getCenter(p.mid);
      }
    }
    const ctl = new T.OrbitControls(cam, cv); ctl.enableDamping = true; ctl.dampingFactor = .12; ctl.rotateSpeed = .75; ctl.zoomSpeed = .8; ctl.minDistance = .25; ctl.maxDistance = 16; ctl.screenSpacePanning = true;
    let W = 0, H = 0, need = true, raf = 0, fly = null, pulse = false, hover = null, last = 0, tags = [], first = false, still = true, edge = null;
    const wake = () => { need = true; if (!raf && page.classList.contains("on")) raf = requestAnimationFrame(frame); };
    ctl.addEventListener("change", () => { need = true; });

    /* ---- camera ---- */
    function stand(box, dir) {
      const mid = box.getCenter(new T.Vector3()), back = new T.Vector3(...dir).normalize(), right = new T.Vector3(0, 1, 0).cross(back).normalize(), up = back.clone().cross(right);
      const tv = Math.tan(cam.fov * Math.PI / 360), th = tv * cam.aspect; let far = box.getSize(tmp).length() * 2;
      /* measure how much of the picture the box fills, center it, and step closer. A few rounds settle it. */
      for (let n = 0; n < 8; n++) {
        let l = 9, q = -9, lo = 9, hi = -9;
        for (let i = 0; i < 8; i++) {
          tmp.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(mid);
          const d = Math.max(.05, far - tmp.dot(back)), x = tmp.dot(right) / d / th, y = tmp.dot(up) / d / tv;
          l = Math.min(l, x); q = Math.max(q, x); lo = Math.min(lo, y); hi = Math.max(hi, y);
        }
        mid.addScaledVector(right, (l + q) / 2 * far * th).addScaledVector(up, (lo + hi) / 2 * far * tv);
        far *= Math.max(.4, Math.min(2, Math.max(q - l, hi - lo) / 2 / .92));
      }
      return {mid, off: back.multiplyScalar(Math.max(far, .3))};
    }
    function flyTo(box, dir) {
      if (!W) { first = true; return; }
      const s = stand(box, dir), a = new T.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)), b = new T.Spherical().setFromVector3(s.off), t = b.theta - a.theta;
      fly = {t0: performance.now(), ms: calm || still ? 0 : 750, from: ctl.target.clone(), to: s.mid, a, b, turn: Math.atan2(Math.sin(t), Math.cos(t))}; still = false; wake();
    }
    const bay = Q.filter(p => p.layer === "top").reduce((b, p) => b.union(p.base), new T.Box3()), behind = !bay.isEmpty() && bay.getCenter(tmp).z < 0;
    const open = lid.clone().expandByVector(new T.Vector3(-.02, 0, 0)); if (!lid.isEmpty()) open.min.y -= .1;
    const low = whole.clone(); low.max.y = tall * .4;
    const roomy = b => { if (!apart) return b; const w = new T.Box3(); for (const p of Q) if (p.to > 0) w.union(p.box); return w; };
    function toView() {
      const dir = (view === "engine" || view === "under" ? VIEW[view] : hoodUp ? VIEW.hood : cam.aspect < 1.35 ? VIEW.tall : VIEW.all).slice(); if (view === "engine" && behind) dir[2] = -dir[2];
      flyTo(roomy(view === "engine" ? bay : hoodUp && view === "all" ? open : view === "under" ? low : whole).clone(), dir);
    }
    function toPart() {
      const m = P[sel.main], b = m.box.clone();
      for (const id of sel.parts) { const q = P[id]; if (q !== m && !COVER.test(id) && q.mid.distanceTo(m.mid) < .75 && q.box.getSize(tmp).length() < 1.1) b.union(q.box); }
      const s = b.getSize(new T.Vector3()); b.expandByVector(new T.Vector3(Math.max(0, (CLOSE - s.x) / 2), Math.max(0, (CLOSE - s.y) / 2), Math.max(0, (CLOSE - s.z) / 2)));
      const dir = FROM[m.layer].slice(), mid = m.mid;
      if (mid.x < -.05) dir[0] = -dir[0];
      if (/^(front|body|other)$/.test(m.layer) && mid.z < 0 || /^(rear|cabin)$/.test(m.layer) && mid.z > L * .2 || m.layer === "evap" && mid.z < 0 || /^(top|deep|elec)$/.test(m.layer) && behind) dir[2] = -dir[2];
      if (m.layer === "evap" && mid.z < 0 && mid.y < .9) dir[1] = -.45;
      if (m.layer === "body" && Math.abs(mid.x) < .3) dir[0] *= .5;
      if (m.layer === "cabin" && mid.y < 1) dir[1] = .3;
      flyTo(b, dir);
    }

    /* ---- what is solid, faint or lit ---- */
    function look() {
      const lit = {}, showing = view === "codes", focus = sel || showing; pulse = showing && !calm && codes.length > 0;
      if (showing) for (const c of [...codes].reverse()) c.parts.forEach(id => { lit[id] = {tint: c.level === "now" ? AMBER : ICE, glow: 1.1}; });
      if (sel) sel.parts.forEach(id => { lit[id] = {tint: ICE, glow: id === sel.main ? .9 : .24}; });
      spread();
      const near = new Set((sel ? sel.parts : []).map(id => P[id].layer)), bodyTo = bodyOn && view === "all" ? solid : 0, glassy = xray && view === "all", shut = bodyTo >= .9 && !hoodUp && !apart;
      for (const p of Q) {
        const id = p.id, l = lit[id]; p.tint = l ? l.tint : ICE; p.glow = l ? l.glow : 0;
        const hidden = p.layer === "body" ? !bodyOn : off.has(p.layer);
        if (l) p.to = 1;
        else if (showing && p.layer === "body") p.to = GLASS;      /* a glass body shows where on the car the code is */
        else if (hidden) p.to = glassy && p.layer === "body" ? SHELL : 0;
        else if (focus) p.to = p.layer === "body" ? near.has("body") ? NEAR / 2 : 0 : BONES.test(id) || WHEEL.test(id) ? GHOST : near.has(p.layer) || sel && p.box.distanceToPoint(P[sel.main].mid) < .4 ? NEAR : 0;
        else if (p.layer === "body") p.to = bodyTo;
        else p.to = view === "engine" && p.layer === "cabin" ? 0 : 1;
        if (COVER.test(id) && (l ? sel && sel.main !== id : !coverOn())) p.to = l ? NEAR / 2 : 0;      /* a cover that is only in the way of the job stays see-through */
        if (p.deep && !l && shut && !focus) p.to = 0;      /* small parts deep inside: not drawn while the body covers them */
        if (WHEEL.test(id) && (view === "under" || l && sel && !WHEEL.test(sel.main))) p.to = THIN;
      }
      meshes = all.filter(m => P[m.userData.part].to > .5);
      for (const m of all) m.castShadow = m.material.userData.base === 1 && P[m.userData.part].to > .5;
      r.shadowMap.needsUpdate = true; outline();
      tags.forEach(t => t.el.remove()); tags = [];
      const tag = (id, text, cls) => { const el = document.createElement("div"); el.className = "tag3d " + cls; el.append(Object.assign(document.createElement("span"), {textContent: text})); host.append(el); tags.push({el, at: P[id].mid, over: cls === "name" && P[id].box}); };
      if (sel) tag(sel.main, partOf(sel.main).name, "name");
      if (showing) codes.forEach(c => c.parts.forEach((id, i) => tag(id, i ? "" : c.code, c.level === "now" ? "now" : "")));
      wake();
    }
    /* a thin line around what's picked or under the pointer */
    function outline() {
      const id = hover || sel && sel.main || null; if (edge ? edge.id === id : !id) return;
      if (edge) { edge.lines.forEach(l => { l.parent.remove(l); l.geometry.dispose(); l.material.dispose(); }); edge = null; }
      if (!id) return;
      edge = {id, lines: P[id].g.children.filter(m => m.userData.part && (m.geometry.index || m.geometry.attributes.position).count < 40000).map(m => { const l = new T.LineSegments(new T.EdgesGeometry(m.geometry, 38), new T.LineBasicMaterial({color: 0x9be9ff, transparent: true, opacity: hover ? .75 : .5, depthWrite: false})); l.renderOrder = 4; m.parent.add(l); return l; })};
    }
    function apply(p, wave) {
      const g = p.glow * (pulse ? .35 + .65 * wave : 1) + (hover === p.id ? .3 : 0), now = `${p.op.toFixed(3)} ${g.toFixed(3)} ${p.tint} ${view === "all"}`; if (now === p.was) return; p.was = now;
      const see = p.op < .995, faint = p.op < .55 && !g, shell = faint && p.layer === "body"; p.g.visible = p.op > .01; p.skins.forEach(d => { d.visible = see && view === "all"; });
      for (const m of p.mats) {
        const w = m.userData, thin = see || w.base < 1, u = w.u; if (m.transparent !== thin) { m.transparent = thin; m.needsUpdate = true; }
        m.opacity = p.op * w.base; m.depthWrite = p.skins.length && w.base === 1 ? !see : m.opacity > .5 && w.base === 1;
        if (g || shell) { if (m.emissiveMap) { m.emissiveMap = null; m.needsUpdate = true; } m.emissive.setHex(p.tint); m.emissiveIntensity = g * .3; } else { if (m.emissiveMap !== w.map) { m.emissiveMap = w.map; m.needsUpdate = true; } m.emissive.copy(w.own); m.emissiveIntensity = faint ? 0 : w.ownLight; }
        if (faint) u.uTint.value.copy(XRAY); else u.uTint.value.setHex(p.tint);
        u.uMix.value = faint ? shell ? .75 : .55 * (1 - p.op * 1.8) : Math.min(.62, g * .62); u.uRim.value = shell ? 1 : 0; m.envMapIntensity = shell ? .5 : faint ? .4 : w.shine;
        if (shell) { m.emissive.copy(XRAY); m.emissiveIntensity = 1; }      /* reads as pale glass, not as a dark skin */
      }
    }
    /* the reflection: only from above, only for the whole car, and only its big pieces, so a phone stays quick */
    function draw() {
      const above = cam.position.y > .02, mirror = above && !sel && !apart && view === "all"; floor.visible = false; r.autoClear = true;
      if (mirror) {
        const small = Q.filter(p => !p.big && p.g.visible), fresh = r.shadowMap.needsUpdate; small.forEach(p => { p.g.visible = false; }); r.shadowMap.needsUpdate = false; world.scale.y = -1; r.render(S, cam);
        world.scale.y = 1; small.forEach(p => { p.g.visible = true; }); r.autoClear = false; r.clearDepth(); r.shadowMap.needsUpdate = fresh;
      }
      floor.visible = above && !apart; r.render(S, cam); r.autoClear = true;
    }
    function frame(now) {
      raf = 0;
      if (!page.classList.contains("on") || !W) return;
      if (pulse && !need && !fly && now - last < 38) { raf = requestAnimationFrame(frame); return; }
      const dt = Math.min(60, now - last); let more = false; last = now; need = false;
      if (fly) {
        const k = fly.ms ? Math.min(1, Math.max(0, (now - fly.t0) / fly.ms)) : 1, e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        ctl.target.lerpVectors(fly.from, fly.to, e);
        cam.position.setFromSpherical(new T.Spherical(Math.exp(Math.log(fly.a.radius) * (1 - e) + Math.log(fly.b.radius) * e), fly.a.phi + (fly.b.phi - fly.a.phi) * e, fly.a.theta + fly.turn * e)).add(ctl.target);
        if (k >= 1) fly = null; else more = true;
      }
      if (ctl.update()) more = true;
      const step = (a, b) => { const v = calm ? b : a + (b - a) * (1 - Math.exp(-dt / 110)); if (Math.abs(v - b) < .004) return b; more = true; return v; };
      const wave = .5 + .5 * Math.sin(now / 320), raised = step(lift, hoodUp && view === "all" && !sel ? 1 : 0); if (raised !== lift) { lift = raised; spread(); r.shadowMap.needsUpdate = true; }
      for (const p of Q) { p.op = step(p.op, p.to); apply(p, wave); }
      draw(); label();
      if ((more || pulse || need) && !raf) raf = requestAnimationFrame(frame);
    }
    function label() {
      const used = [], high = t => tmp.copy(t.at).project(cam).y;
      tags.sort((a, b) => high(b) - high(a));
      for (const t of tags) {
        if (t.over) {      /* the name sits just above the lit part, never on it */
          let top = H, l = W, q = 0; const b = t.over;
          for (let i = 0; i < 8; i++) { tmp.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(cam); top = Math.min(top, (1 - tmp.y) * H / 2); l = Math.min(l, (tmp.x + 1) * W / 2); q = Math.max(q, (tmp.x + 1) * W / 2); }
          const w = t.el.offsetWidth, x = Math.max(12, Math.min(W - w - 12, (l + q - w) / 2)), y = Math.max(40, Math.min(H - 24, top - 26));
          t.el.style.visibility = q < 0 || l > W || top > H ? "hidden" : ""; t.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; continue;
        }
        tmp.copy(t.at).project(cam); const x = (tmp.x + 1) * W / 2, y = (1 - tmp.y) * H / 2;
        t.el.style.visibility = x < 0 || y < 0 || x > W || y > H ? "hidden" : ""; t.el.classList.toggle("flip", x > W * .55);
        if (t.el.textContent) { let d = 0; while (used.some(u => Math.abs(u[0] - x) < 90 && Math.abs(u[1] - y - d) < 17)) d += 6; used.push([x, y + d]); t.el.firstChild.style.transform = d ? `translateY(${d}px)` : ""; }
        t.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      }
    }

    /* ---- finger and mouse ---- */
    const ray = new T.Raycaster(), pt = new T.Vector2();
    function hit(x, y) { ray.setFromCamera(pt.set(x / W * 2 - 1, 1 - y / H * 2), cam); const h = ray.intersectObjects(meshes, false)[0]; return h ? h.object.userData.part : null; }
    /* a fingertip is wider than a sensor: if the exact spot is empty or a big part, a small part close by wins */
    function pick(x, y, reach) {
      const spot = hit(x, y); if (spot && P[spot].small) return spot;
      for (const q of [reach / 2, reach]) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, id = hit(x + Math.cos(a) * q, y + Math.sin(a) * q); if (id && P[id].small) return id; }
      return spot;
    }
    const where = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const down = new Set(); let tap = null, mouse = null;
    function over(id) { if (id === hover) return; hover = id; cv.style.cursor = id ? "pointer" : ""; $("#name3d").textContent = id ? partOf(id).name : ""; outline(); wake(); }
    cv.addEventListener("pointerdown", e => { down.add(e.pointerId); fly = null; tap = down.size === 1 && e.button === 0 ? {x: e.clientX, y: e.clientY, t: performance.now()} : null; over(null); wake(); });
    cv.addEventListener("pointermove", e => {
      if (down.size) wake();
      if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 8) tap = null;
      if (e.pointerType !== "mouse" || e.buttons) return;
      if (!mouse) requestAnimationFrame(() => { const m = mouse; mouse = null; if (m && !down.size && !fly) over(pick(m[0], m[1], 6)); });
      mouse = where(e);
    });
    cv.addEventListener("pointerup", e => { down.delete(e.pointerId); const t = tap; tap = null; wake(); if (!t || down.size || performance.now() - t.t > 600) return; const [x, y] = where(e), id = pick(x, y, e.pointerType === "mouse" ? 6 : 16); if (id) part(id); });
    cv.addEventListener("pointercancel", e => { down.delete(e.pointerId); tap = null; });
    cv.addEventListener("pointerleave", () => { mouse = null; over(null); });
    cv.addEventListener("wheel", () => { fly = null; wake(); }, {passive: true});
    cv.addEventListener("webglcontextrestored", () => { studio(); r.shadowMap.needsUpdate = true; wake(); });
    new ResizeObserver(() => {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h || w === W && h === H) return;
      W = w; H = h; cam.aspect = w / h; cam.updateProjectionMatrix(); r.setSize(w, h, false);
      if (first) { first = false; sel ? toPart() : toView(); }
      wake();
    }).observe(host);
    return {look, toPart, toView, wake, pick, cam, renderer: r, target: ctl.target, parts: P, has: {hood: lids.length > 0, cover: Q.some(p => COVER.test(p.id)), engine: !bay.isEmpty()}, hood: () => lift, moving: () => !!fly || need || Q.some(p => p.op !== p.to), at: id => { tmp.copy(P[id].mid).project(cam); return [(tmp.x + 1) * W / 2, (1 - tmp.y) * H / 2]; }};
  }

  /* ---- opening the page ---- */
  function shell() {
    const views = [["body", "Show body"], ["cut", "X-ray body"], ["hood", "Lift hood"], ["cover", "Engine cover"], ["engine", "Engine bay"], ["under", "Underbody / brakes"], ["codes", "My codes"], ["reset", "Reset view"]];
    page.innerHTML = `<h1>${esc(CAR.name)}</h1><p class="sub">${parts().length} part${parts().length === 1 ? "" : "s"}. Tap one, or pick a job. Drag to turn it, pinch or scroll to zoom.</p>
    <form class="search" id="form3d"><input id="find3d" type="search" aria-label="Find a job or part" placeholder="Find a job, part or code" autocomplete="off" enterkeyhint="search"></form>
    <div class="grid3d"><div class="left3d"><div class="stage3d" id="stage3d"><p class="eyebrow on3d">Spark OS Lab · Auto</p><div class="wait3d" id="wait3d">Opening the 3D model…</div><div class="name3d" id="name3d"></div></div>
    <div class="ctl3d" role="group" aria-label="View">${views.map(([k, t]) => `<button class="btn" data-view3d="${k}">${t}</button>`).join("")}</div>
    <div class="slide3d"><label><span>See through the body</span><input type="range" id="fade3d" min="0" max="100" value="0"></label><label><span>Pull it apart</span><input type="range" id="apart3d" min="0" max="100" value="0"></label></div>
    <div class="layers3d" role="group" aria-label="Layers">${CAR.layers.map(l => `<button class="chip" data-layer3d="${l.id}">${esc(l.name)}</button>`).join("")}<button class="chip plain3d" data-layer3d="all">All on</button><button class="chip plain3d" data-layer3d="none">All off</button></div></div>
    <div id="panel3d"></div></div>`;
    let later;
    $("#find3d").addEventListener("input", e => { clearTimeout(later); later = setTimeout(() => find(e.target.value), 120); });
    $("#form3d").addEventListener("submit", e => { e.preventDefault(); clearTimeout(later); find($("#find3d").value, true); });
    $("#fade3d").addEventListener("input", e => { solid = 1 - e.target.value / 100; bodyOn = solid > .02; xray = false; if (!sel && view !== "all") view = "all"; press(); if (three) three.look(); });
    $("#apart3d").addEventListener("input", e => { apart = e.target.value / 100; if (three) three.look(); });
    $("#apart3d").addEventListener("change", () => { if (three) sel ? three.toPart() : three.toView(); });
    if (!page.dataset.wired) page.addEventListener("click", e => {
      const b = e.target.closest("button"), d = b && b.dataset; if (!d) return;
      if (d.view3d) set(d.view3d).catch(x => toast(x.message)); else if (d.job3d) job(d.job3d); else if (d.part3d) part(d.part3d); else if (d.code3d) codeIn3d(d.code3d); else if (d.layer3d) layer(d.layer3d); else if ("list3d" in d) list();
    });
    page.dataset.wired = "1";
  }
  function canDraw() { try { const c = document.createElement("canvas"), g = c.getContext("webgl2") || c.getContext("webgl"); if (!g) return false; const x = g.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); return true; } catch { return false; } }
  function flat(why, garage) { problem = why; page.classList.add("flat3d"); $("#wait3d").innerHTML = `<div><p>${esc(why)}</p>${garage ? `<div class="btns gap"><button class="btn primary" data-again>Try again</button></div>` : ""}</div>`; }
  async function build() {
    page = $("#car"); shell(); panel(parts().length || CAR.jobs.length ? listCard() : ""); press();
    if (!CAR.url) return flat("This car has no 3D model yet. Drop a .glb file in its folder.", true);
    if (!canDraw()) return flat("This browser can't show 3D right now. Every part and job is in the list below.");
    try {
      const say = t => { const w = $("#wait3d"); if (w) w.textContent = t; }; await DEMO.gate($("#wait3d"));
      const file = await DEMO.truck(say), groups = read(THREE, file);
      three = scene(THREE, $("#stage3d"), groups); $("#wait3d").remove();
      for (const [k, t] of [["hood", "hood"], ["cover", "engine cover"], ["engine", "engine"]]) if (!three.has[k]) { const b = $(`[data-view3d=${k}]`); b.disabled = true; b.title = `This model has no separate ${t}`; }
      for (const s of [sel && sel.parts]) if (s && !s.every(i => three.parts[i])) sel = null;
      three.look(); sel ? three.toPart() : three.toView();
    } catch (e) { three = null; $$("#stage3d canvas").forEach(x => x.remove()); flat(e.message || String(e), true); }
  }
  async function open() {
    if (ready) { if (three) three.wake(); return; }
    opening = opening || build().then(() => { ready = true; }).finally(() => { opening = null; });
    return opening;
  }
  async function again() { const s = sel, codes = view === "codes"; ready = false; page.classList.remove("flat3d"); await open(); if (s) s.kind === "job" ? job(s.id) : part(s.id); else if (codes) await set("codes"); }
  return {again, open, part, job, set, get three() { return three; }, get state() { return {view, bodyOn, xray, hoodUp, cover: coverOn(), problem, sel, ready, apart, solid, off: [...off]}; }};
})();
