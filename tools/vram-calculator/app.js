/* The page around vram.js. Nothing is stored and nothing is sent: the setup lives in the boxes and in the part of the address after #. */
(function () {
  function $(id) { return document.getElementById(id); }
  var V = VRAM, PRESET = document.body.getAttribute("data-model") || V.DEFAULTS.model, WORD = { yes: "Fits", tight: "Tight", no: "Does not fit" };
  var BOXES = ["quant", "kv", "ctx", "chats", "hw", "n", "split", "sys", "eng", "mem", "params", "layers", "heads", "dim"], hw, timer;
  function gib(b) { var v = b / V.GIB; return (v < 10 ? v.toFixed(2) : v < 1000 ? v.toFixed(1) : Math.round(v).toLocaleString("en-US")) + " GiB"; }
  function stat(label, big, small) { return '<div class="stat"><span>' + label + "</span><b>" + big + "</b><span>" + small + "</span></div>"; }
  function count(n, h) { return n + " " + h.each + (n === 1 ? "" : "s"); }
  function pick(el, value, text) { for (var i = 0; i < el.options.length; i++) if (el.options[i].value === String(value)) { el.value = String(value); return; } el.add(new Option(text, value)); el.value = String(value); }

  V.MODELS.forEach(function (m) { $("model").add(new Option(m.custom ? "Your own model" : m.size + ": " + m.name, m.id)); });
  V.QUANTS.forEach(function (q) { $("quant").add(new Option(q.name, q.id)); });
  V.KVQ.forEach(function (k) { $("kv").add(new Option(k.name, k.id)); });
  V.CTX.forEach(function (c) { $("ctx").add(new Option(V.size(c) + " tokens", c)); });
  V.HARDWARE.forEach(function (h) { $("hw").add(new Option(h.name, h.id)); });
  V.COUNTS.forEach(function (c) { $("n").add(new Option(c, c)); });

  function read() {
    var o = { model: $("model").value, draft: $("draft").checked };
    BOXES.forEach(function (k) { o[k] = $(k).value; });
    return o;
  }
  function put(o) {
    var x = V.inputs(o);
    $("model").value = x.model.id; $("quant").value = x.quant.id; $("kv").value = x.kvq.id; $("hw").value = hw = x.hw.id; $("split").value = x.split; $("draft").checked = x.draft;
    pick($("ctx"), x.ctx, x.ctx.toLocaleString("en-US") + " tokens"); pick($("n"), x.n, x.n);
    $("chats").value = x.chats; $("sys").value = x.sys; $("eng").value = x.eng; $("mem").value = x.mem;
    Object.keys(V.CUSTOM).forEach(function (k) { $(k).value = x.model.custom ? x.own[k] : V.CUSTOM[k]; });
    run();
  }
  function link() { var x = V.inputs(read()); return location.origin + "/tools/vram-calculator/" + (x.model.custom ? "" : x.model.id + "/") + "#" + V.encode(read()); }
  function summary() {
    var p = V.plan(read()), x = p.x;
    return x.model.name + ", " + x.quant.name + " weights, " + V.size(x.ctx) + " context, " + x.chats + (x.chats === 1 ? " chat" : " chats") + ", " + x.kvq.name + " cache, on " + (x.hw.custom ? count(x.n, x.hw) + " of " + x.mem + " GiB" : x.n + "x " + x.hw.name) + ": " +
      (p.left < 0 ? "does not fit, " + gib(-p.left) + " over" : (p.state === "tight" ? "tight, " : "fits, ") + gib(p.left) + " to spare") + (x.n > 1 ? " on each " + x.hw.each : "") + ". Weights " + gib(p.weights) + ", KV cache " + gib(p.kv) + ". An estimate, not a test run.\n" + link();
  }
  function run() {
    var o = read(), p = V.plan(o), x = p.x, h = x.hw, each = p.n > 1 ? " on each " + h.each : "", over = p.left < 0, room = (x.sys + x.eng) * V.GIB, full = Math.max(p.memDev, room + p.needDev), less = V.devices(o), fix = V.fixes(o);
    $("modelnote").textContent = x.model.note || ""; $("own").hidden = !x.model.custom; $("draftbox").hidden = !x.model.draft; $("membox").hidden = !h.custom; $("nbox").hidden = !!h.one; $("splitbox").hidden = p.n < 2;
    var words = over ? "<strong>Does not fit.</strong> It is " + gib(-p.left) + " over" + each + "." : p.state === "tight" ? "<strong>Tight.</strong> Only " + gib(p.left) + " to spare" + each + ". Close other apps, or pick smaller weights." : "<strong>Fits</strong> with " + gib(p.left) + " to spare" + each + ".";
    if (p.overCtx) words += " This model was built for up to " + V.size(x.model.ctx) + " tokens, so a longer context is not useful.";
    if (over) words += fix.length ? ' <span id="fixes">It would fit with any one of these: ' + fix.map(function (f) { return f.text; }).join(", ") + ".</span>" : " No single change here makes it fit.";
    function part(cls, b) { return b > 0 ? '<i class="' + cls + '" style="width:' + (100 * b / full).toFixed(3) + '%"></i>' : ""; }
    var space = Math.max(0, p.memDev - room), w = Math.min(p.wDev, space), k = Math.min(p.kvDev, space - w);
    $("out").innerHTML = '<div class="msg ' + (over ? "bad" : p.state === "tight" || p.overCtx ? "warn" : "good") + '" id="verdict">' + words + "</div>" +
      '<div class="bar" role="img" aria-label="' + (p.n > 1 ? "One " + h.each + ": w" : "W") + "eights " + gib(p.wDev) + ", KV cache " + gib(p.kvDev) + ", kept for the system and engine " + gib(room) + ", of " + gib(p.memDev) + '">' +
      part("s", Math.min(x.sys * V.GIB, p.memDev)) + part("e", Math.min(x.eng * V.GIB, Math.max(0, p.memDev - x.sys * V.GIB))) + part("w", w) + part("k", k) + part("o", over ? -p.left : 0) + "</div>" +
      '<div class="legend"><span><i class="w"></i>Weights ' + gib(p.wDev) + '</span><span><i class="k"></i>KV cache ' + gib(p.kvDev) + '</span><span><i class="e"></i>Engine ' + gib(x.eng * V.GIB) + '</span><span><i class="s"></i>System ' + gib(x.sys * V.GIB) + "</span>" +
      (over ? '<span><i class="o"></i>Over by ' + gib(-p.left) + "</span>" : '<span><i class="f"></i>Free ' + gib(p.left) + "</span>") + "</div>" +
      '<div class="stats">' + stat("Needed" + each, gib(p.needDev), "weights + cache") + stat("Room for it" + each, gib(p.usable), "of " + gib(p.memDev)) +
      stat("Longest context", p.maxCtx < 1024 ? "None" : V.size(p.maxCtx), p.maxCtx < 1024 ? "no room for a cache" : p.capped ? "the model's own limit" : "tokens per chat") +
      stat("Fewest needed", less ? count(less, h) : h.one ? "None" : "Over 16", less ? "for this setup" : h.one ? "one " + h.each + " is not enough" : h.each + "s") + "</div>" +
      (p.n > 1 ? '<p class="note" id="splitnote">' + (x.split === "layer" ? "Split by layer: whole layers go to each " + h.each + ", so this is the fullest one." : "Split inside each layer: every " + h.each + " holds an equal share of the weights." + (p.copies ? " This model has too few KV heads to share out, so the cache, or part of it, is copied to every " + h.each + "." : "") + ([1, 2, 4, 8, 16].indexOf(p.n) < 0 ? " Most engines only do this with 2, 4, 8 or 16." : "")) + " The engine must support splitting.</p>" : "");
    $("all").innerHTML = "<table><thead><tr><th>Weights</th><th>File</th><th>Real bits per weight</th><th>Needed" + each + "</th><th>Left over</th><th>Fits</th></tr></thead><tbody>" + V.QUANTS.map(function (q) {
      var r = V.plan(V.swap(o, { quant: q.id }));
      return "<tr" + (q.id === x.quant.id ? ' class="on"' : "") + "><td>" + q.name + "</td><td>" + (r.weights / 1e9).toFixed(1) + " GB" + (r.real ? " &bull;" : "") + "</td><td>" + r.bits.toFixed(2) + "</td><td>" + gib(r.needDev) + "</td><td>" + (r.left < 0 ? "-" : "") + gib(Math.abs(r.left)) + '</td><td class="' + r.state + '">' + (r.state === "no" ? "No" : WORD[r.state]) + "</td></tr>";
    }).join("") + "</tbody></table>";
    $("machines").innerHTML = "<table><thead><tr><th>Machine</th><th>Fits one</th><th>Left over</th><th>Fewest needed</th></tr></thead><tbody>" + V.HARDWARE.filter(function (d) { return !d.custom; }).map(function (d) {
      var s = V.swap(o, { hw: d.id, n: 1, split: d.split, sys: d.sys, eng: d.eng }), r = V.plan(s), c = V.devices(s);
      return "<tr" + (d.id === h.id ? ' class="on"' : "") + "><td>" + d.name + '</td><td class="' + r.state + '">' + (r.state === "no" ? "No" : WORD[r.state]) + "</td><td>" + (r.left < 0 ? "-" : "") + gib(Math.abs(r.left)) + "</td><td>" + (c || (d.one ? "Too big" : "Over 16")) + "</td></tr>";
    }).join("") + "</tbody></table>";
  }
  function save() { var at = location.href; clearTimeout(timer); timer = setTimeout(function () { if (location.href !== at) return; /* a link was opened meanwhile */ try { history.replaceState(null, "", "#" + V.encode(read())); } catch (e) { /* opened as a local file */ } }, 250); }
  function load() { var o = V.decode(location.hash.length > 1 ? location.hash : location.search); if (!V.find(V.MODELS, o.model)) o.model = PRESET; clearTimeout(timer); put(o); }
  function copy(button, text, done) {
    var label = button.getAttribute("data-label");
    function show() { $("linkbox").hidden = false; $("link").value = text; $("link").focus(); $("link").select(); }
    if (!navigator.clipboard) return show();
    navigator.clipboard.writeText(text).then(function () { button.textContent = done; setTimeout(function () { button.textContent = label; }, 3000); }, show);
  }
  $("f").addEventListener("input", function (e) {
    var h = V.find(V.HARDWARE, $("hw").value), m = V.find(V.MODELS, $("model").value);
    if (h.id !== hw) { hw = h.id; $("sys").value = h.sys; $("eng").value = h.eng; $("split").value = h.split; if (h.one) $("n").value = "1"; }
    if (e.target.id === "model") { $("draft").checked = false; if (!m.custom && !m.files[$("quant").value]) $("quant").value = m.files.q4km ? "q4km" : "nvfp4"; }
    $("linkbox").hidden = true; run(); save();
  });
  $("f").addEventListener("submit", function (e) { e.preventDefault(); });
  $("copy").addEventListener("click", function () { copy(this, link(), "Link copied"); });
  $("text").addEventListener("click", function () { copy(this, summary(), "Text copied"); });
  $("reset").addEventListener("click", function () { $("linkbox").hidden = true; put({ model: PRESET }); save(); });
  Array.prototype.forEach.call(document.querySelectorAll("[data-setup]"), function (b) { b.addEventListener("click", function () { location.hash = b.getAttribute("data-setup"); $("calculator").scrollIntoView(); }); });
  window.addEventListener("hashchange", load);
  load();
})();
