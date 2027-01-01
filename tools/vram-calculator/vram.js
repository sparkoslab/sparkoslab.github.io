/* Local LLM memory math. Pure functions, no page access: the tests run this same file in Node.
   params, attention layout and file sizes come from each model's public Hugging Face pages, read January 1, 2027.
   layers = all layers. kv = [layers, KV heads, numbers stored per head for each token], for the part that grows with context.
   win = the same for layers that only keep the last few tokens. draft = the model's built-in draft layer, if it has one.
   fixed = bytes each chat needs at any length. files = real download sizes in GB. */
var VRAM = (function () {
  var GIB = 1073741824;
  var MODELS = [
    { id: "qwen2.5-7b", size: "7B", name: "Qwen2.5-7B", params: 7615616512, layers: 28, kv: [[28, 4, 256]], ctx: 131072, files: { fp16: 15.23, q8: 8.10, q5km: 5.44, q4km: 4.68 }, note: "Built for 32k tokens. Going up to 128k needs YaRN turned on." },
    { id: "llama-3.1-8b", size: "8B", name: "Llama 3.1 8B", params: 8030261248, layers: 32, kv: [[32, 8, 256]], ctx: 131072, files: { fp16: 16.06, q8: 8.54, q6k: 6.60, q5km: 5.73, q4km: 4.92, nvfp4: 6.03 } },
    { id: "qwen2.5-14b", size: "14B", name: "Qwen2.5-14B", params: 14770033664, layers: 48, kv: [[48, 8, 256]], ctx: 131072, files: { fp16: 29.54, q8: 15.70, q5km: 10.51, q4km: 8.99 }, note: "Built for 32k tokens. Going up to 128k needs YaRN turned on." },
    { id: "gpt-oss-20b", size: "20B MoE", name: "gpt-oss-20b", params: 20914757184, layers: 24, kv: [[12, 8, 128]], win: { kv: [[12, 8, 128]], tokens: 128 }, ctx: 131072, files: { fp16: 13.79, q8: 12.11, q6k: 12.04, q5km: 11.72, q4km: 11.62, nvfp4: 13.76 }, native: true,
      note: "Released in 4-bit MXFP4 as a 13.8 GB download, so the files named FP16 or Q8 are almost the same size and hold no extra detail." },
    { id: "mistral-small-3.2-24b", size: "24B", name: "Mistral Small 3.2 24B", params: 24011361280, layers: 40, kv: [[40, 8, 256]], ctx: 131072, files: { fp16: 48.02, q8: 25.05, q6k: 19.35, q5km: 16.76, q4km: 14.33, nvfp4: 16.07 } },
    { id: "qwen3.8-27b", size: "27B", name: "Qwen3.8-27B", params: 27781427952, layers: 64, kv: [[16, 4, 512]], draft: [1, 4, 512], fixed: 156893184, ctx: 262144, files: { fp16: 55.56, q8: 29.05, q6k: 21.98, q5km: 19.87, q4km: 16.56, nvfp4: 24.69 },
      note: "Only 16 of its 64 layers keep a growing cache. The other 48 keep a small fixed state." },
    { id: "muse-glimmer-1.5-30b", size: "30B", name: "Muse-Glimmer-1.5-30B", params: 27854794240, layers: 52, kv: [[13, 2, 256]], win: { kv: [[39, 2, 256]], tokens: 2048 }, ctx: 1048576, files: { fp16: 55.73, q8: 29.61, q4km: 19.25, nvfp4: 17.40 },
      note: "Only 13 of its 52 layers keep the whole context. The other 39 keep the last 2,048 tokens. The NVFP4 file includes the image encoder." },
    { id: "qwen2.5-32b", size: "32B", name: "Qwen2.5-32B", params: 32763876352, layers: 64, kv: [[64, 8, 256]], ctx: 131072, files: { fp16: 65.53, q8: 34.82, q5km: 23.26, q4km: 19.85 }, note: "Built for 32k tokens. Going up to 128k needs YaRN turned on." },
    { id: "qwen3-32b", size: "32B", name: "Qwen3-32B", params: 32762123264, layers: 64, kv: [[64, 8, 256]], ctx: 131072, files: { fp16: 65.52, q8: 34.82, q6k: 26.88, q5km: 23.21, q4km: 19.76, nvfp4: 20.67 }, note: "Built for 40k tokens. Going up to 128k needs YaRN turned on." },
    { id: "qwen3.6-35b", size: "35B MoE", name: "Qwen3.6-35B-A3B", params: 35951822704, layers: 40, kv: [[10, 2, 512]], draft: [1, 2, 512], fixed: 65863680, ctx: 262144, files: { fp16: 71.90, q8: 36.90, q6k: 29.31, q5km: 26.46, q4km: 22.13, nvfp4: 23.42 },
      note: "Only 10 of its 40 layers keep a growing cache, so long context is cheap. The other 30 keep a small fixed state." },
    { id: "llama-3.3-70b", size: "70B", name: "Llama 3.3 70B", params: 70553706496, layers: 80, kv: [[80, 8, 256]], ctx: 131072, files: { fp16: 141.11, q8: 74.98, q6k: 57.89, q5km: 49.95, q4km: 42.52, nvfp4: 42.71 } },
    { id: "qwen3-coder-next-80b", size: "80B MoE", name: "Qwen3-Coder-Next", params: 79674391296, layers: 48, kv: [[12, 2, 512]], fixed: 79036416, ctx: 262144, files: { fp16: 159.36, q8: 84.81, q6k: 65.53, q5km: 56.71, q4km: 48.41, nvfp4: 47.57 },
      note: "Only 12 of its 48 layers keep a growing cache. The other 36 keep a small fixed state." },
    { id: "nemochonk-nano-95b", size: "95B MoE", name: "NemoChonk-Nano-95B-A7B", params: 95192439439, layers: 72, kv: [[8, 1, 512], [8, 1, 128]], draft: [1, 1, 640], fixed: 72351744, ctx: 1048576, files: { nvfp4: 63.29 },
      note: "Only 8 of its 72 layers keep a growing cache, and the model is built to store it in FP8. Released in 4-bit (MXFP4)." },
    { id: "gpt-oss-120b", size: "120B MoE", name: "gpt-oss-120b", params: 116829156672, layers: 36, kv: [[18, 8, 128]], win: { kv: [[18, 8, 128]], tokens: 128 }, ctx: 131072, files: { fp16: 65.37, q8: 63.39, q6k: 63.28, q5km: 62.89, q4km: 62.77, nvfp4: 65.25 }, native: true,
      note: "Released in 4-bit MXFP4 as a 65.2 GB download, so the files named FP16 or Q8 are almost the same size and hold no extra detail." },
    { id: "llama-3.1-405b", size: "405B", name: "Llama 3.1 405B", params: 405853388800, layers: 126, kv: [[126, 8, 256]], ctx: 131072, files: { fp16: 811.71, nvfp4: 234.34 } },
    { id: "nemochonk-flash-422b", size: "422B MoE", name: "NemoChonk-Flash-422B-A24B", params: 422234747987, layers: 92, kv: [[12, 1, 512], [12, 1, 128]], draft: [1, 1, 640], ctx: 1048576, files: { nvfp4: 258.27 },
      note: "Only 12 of its 92 layers keep a growing cache, and the model is built to store it in FP8. Released in 4-bit (MXFP4). It also keeps a small fixed state per chat, which we have no number for, so it is left out." },
    { id: "deepseek-v3.1", size: "671B MoE", name: "DeepSeek-V3.1", params: 684489845504, layers: 61, kv: [[61, 1, 576]], draft: [1, 1, 576], ctx: 163840, files: { q8: 713.29, q6k: 551.31, q5km: 476.16, q4km: 405.40, nvfp4: 413.33 },
      note: "The files hold 684B weights: the 671B model plus its draft layer. Its compressed attention keeps the cache small." },
    { id: "glm-5.2", size: "753B MoE", name: "GLM-5.2", params: 753329940480, layers: 78, kv: [[78, 1, 576], [21, 1, 128]], draft: [1, 1, 576], ctx: 1048576, files: { fp16: 1506.67, q8: 801.36, q6k: 625.86, q5km: 560.83, q4km: 465.83, nvfp4: 464.82 },
      note: "Often rounded to 754B. Its compressed attention keeps the cache small." },
    { id: "custom", size: "Your own", name: "Custom model", custom: true, files: {}, ctx: Infinity, note: "Copy the numbers from the model's config.json. If head_dim is missing, use hidden_size / num_attention_heads. Count only layers that keep the whole context. For DeepSeek-style attention, enter 1 KV head of 288." }
  ];
  /* label = the number in the name. bits = average bits per weight in real files. EXL3 keeps a few layers at higher precision, about 0.3 bit on average. */
  var QUANTS = [
    { id: "fp16", name: "FP16", label: 16, bits: 16 }, { id: "q8", name: "8-bit (Q8_0, FP8)", label: 8, bits: 8.5 }, { id: "q6k", name: "6-bit (Q6_K)", label: 6, bits: 6.57 }, { id: "q5km", name: "5-bit (Q5_K_M)", label: 5, bits: 5.67 },
    { id: "q4km", name: "4-bit (Q4_K_M)", label: 4, bits: 4.85 }, { id: "nvfp4", name: "4-bit (NVFP4, MXFP4)", label: 4, bits: 5 },
    { id: "exl3-4.0", name: "EXL3 4.0 bpw", label: 4, bits: 4.3 }, { id: "exl3-3.5", name: "EXL3 3.5 bpw", label: 3.5, bits: 3.8 }, { id: "exl3-3.0", name: "EXL3 3.0 bpw", label: 3, bits: 3.3 },
    { id: "exl3-2.5", name: "EXL3 2.5 bpw", label: 2.5, bits: 2.8 }, { id: "exl3-2.25", name: "EXL3 2.25 bpw", label: 2.25, bits: 2.55 }
  ];
  /* bits for each stored number. Q8_0 and the 4-bit formats carry a small scale for every block of numbers */
  var KVQ = [{ id: "fp16", name: "FP16", bits: 16 }, { id: "q8_0", name: "Q8_0 (llama.cpp)", bits: 8.5 }, { id: "fp8", name: "FP8", bits: 8 }, { id: "q4", name: "4-bit (Q4_0, NVFP4)", bits: 4.5 }];
  var CTX = [4096, 8192, 16384, 32768, 65536, 131072, 262144, 524288, 1048576];
  /* one device. bytes = what it has. sys = GiB the system keeps, eng = GiB for the engine's own buffers: starting points, both can be changed. split = the usual way to spread a model over several */
  var HARDWARE = [
    { id: "dgx-spark", name: "DGX Spark, 128 GB", each: "Spark", bytes: 130663165952, sys: 3.5, eng: 4.5, split: "tensor" },
    { id: "rtx3060", name: "RTX 3060, 12 GB", bytes: 12 * GIB }, { id: "rtx4060ti", name: "RTX 4060 Ti, 16 GB", bytes: 16 * GIB }, { id: "rtx5080", name: "RTX 5080, 16 GB", bytes: 16 * GIB },
    { id: "rtx3090", name: "RTX 3090, 24 GB", bytes: 24 * GIB }, { id: "rtx4090", name: "RTX 4090, 24 GB", bytes: 24 * GIB }, { id: "rtx5090", name: "RTX 5090, 32 GB", bytes: 32 * GIB },
    { id: "rtx6000ada", name: "RTX 6000 Ada, 48 GB", bytes: 48 * GIB }, { id: "rtxpro6000", name: "RTX PRO 6000, 96 GB", bytes: 96 * GIB }, { id: "h100", name: "H100, 80 GB", bytes: 80 * GIB, split: "tensor" },
    { id: "mac64", name: "Mac, 64 GB", bytes: 64 * GIB, sys: 16 }, { id: "mac128", name: "Mac, 128 GB", bytes: 128 * GIB, sys: 32 }, { id: "mac256", name: "Mac Studio, 256 GB", bytes: 256 * GIB, sys: 64 }, { id: "mac512", name: "Mac Studio, 512 GB", bytes: 512 * GIB, sys: 128 },
    { id: "custom", name: "Other card or computer", custom: true, bytes: 48 * GIB }
  ];
  HARDWARE.forEach(function (h) { if (h.id.indexOf("mac") === 0) { h.each = "Mac"; h.one = true; } h.each = h.each || "card"; h.sys = h.sys === undefined ? 0.5 : h.sys; h.eng = h.eng || 1; h.split = h.split || "layer"; });
  var COUNTS = [1, 2, 3, 4, 6, 8, 16];
  var DEFAULTS = { model: "llama-3.3-70b", quant: "q4km", kv: "fp16", ctx: 32768, chats: 1, hw: "dgx-spark", n: 1 };
  var CUSTOM = { params: 32, layers: 64, heads: 8, dim: 128 }, LIMIT = { params: 1e5, layers: 1e4, heads: 1e4, dim: 1e5, mem: 1e5, sys: 1e5, eng: 1e5, ctx: 1e9, chats: 1e5 };

  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  /* a blank, negative or unreadable box falls back to its starting value, so there is always an answer */
  function num(v, back, max, whole, zero) {
    if (v === null || v === undefined || String(v).trim() === "") return back;
    v = Number(v); if (v !== v || v < 0 || (v === 0 && !zero)) return back;
    v = Math.min(v, max); return whole ? Math.max(1, Math.round(v)) : v;
  }
  function inputs(o) {
    o = o || {};
    var m = find(MODELS, o.model) || find(MODELS, DEFAULTS.model), h = find(HARDWARE, o.hw) || find(HARDWARE, DEFAULTS.hw), x = { model: m, hw: h, own: {} };
    if (m.custom) {
      Object.keys(CUSTOM).forEach(function (k) { x.own[k] = num(o[k], CUSTOM[k], LIMIT[k], k !== "params"); });
      x.model = { id: m.id, size: m.size, name: m.name, custom: true, note: m.note, files: {}, ctx: Infinity, params: x.own.params * 1e9, layers: x.own.layers, kv: [[x.own.layers, x.own.heads, 2 * x.own.dim]] };
    }
    x.quant = find(QUANTS, o.quant) || find(QUANTS, x.model.files.q4km || m.custom ? "q4km" : "nvfp4"); x.kvq = find(KVQ, o.kv) || KVQ[0];
    x.ctx = num(o.ctx, DEFAULTS.ctx, LIMIT.ctx, true); x.chats = num(o.chats, 1, LIMIT.chats, true);
    x.n = h.one ? 1 : num(o.n, 1, 64, true); x.split = o.split === "layer" || o.split === "tensor" ? o.split : h.split;
    x.mem = h.custom ? num(o.mem, h.bytes / GIB, LIMIT.mem) : h.bytes / GIB;
    x.sys = num(o.sys, h.sys, LIMIT.sys, false, true); x.eng = num(o.eng, h.eng, LIMIT.eng, false, true);
    x.draft = !!x.model.draft && (o.draft === true || o.draft === "1" || o.draft === 1);
    return x;
  }
  function weights(m, q) { var gb = m.files[q.id]; return gb ? { bytes: gb * 1e9, real: true } : { bytes: m.params * q.bits / 8, real: false }; }
  /* numbers stored for one token on the fullest of n devices. By layer: whole layers go to one device. Tensor: KV heads are shared out, and a head can't be cut, so 1 head means a full copy on every device */
  function perToken(parts, n, split) {
    return parts.reduce(function (sum, p) { return sum + (split === "layer" ? Math.ceil(p[0] / n) * p[1] : p[0] * Math.max(1, Math.ceil(p[1] / n))) * p[2]; }, 0);
  }
  function plan(o) {
    var x = inputs(o), m = x.model, n = x.n, b = x.kvq.bits / 8, w = weights(m, x.quant), parts = x.draft ? m.kv.concat([m.draft]) : m.kv;
    var share = x.split === "layer" ? Math.ceil(m.layers / n) / m.layers : 1 / n;
    function cache(k, tokens) { return perToken(parts, k, x.split) * b * tokens + (m.win ? perToken(m.win.kv, k, x.split) * b * Math.min(tokens, m.win.tokens) : 0); }
    var fixed = (m.fixed || 0) * (n > 1 ? share : 1), wDev = w.bytes * share, kvDev = (cache(n, x.ctx) + fixed) * x.chats, needDev = wDev + kvDev;
    var usable = Math.max(0, x.mem - x.sys - x.eng) * GIB, left = usable - needDev;
    var tok = perToken(parts, n, x.split) * b * x.chats, rest = usable - wDev - fixed * x.chats - (m.win ? perToken(m.win.kv, n, x.split) * b * m.win.tokens * x.chats : 0), most = Math.max(0, Math.floor(rest / tok));
    return { x: x, n: n, weights: w.bytes, real: w.real, bits: w.bytes * 8 / m.params, perTok: perToken(parts, 1, "layer") * b, kv: (cache(1, x.ctx) + (m.fixed || 0)) * x.chats, wDev: wDev, kvDev: kvDev, needDev: needDev, memDev: x.mem * GIB, usable: usable, left: left,
             copies: n > 1 && kvDev * n > ((cache(1, x.ctx) + (m.fixed || 0)) * x.chats) * 1.0001, state: left < 0 ? "no" : left < usable * 0.1 ? "tight" : "yes", maxCtx: Math.min(most, m.ctx), capped: most >= m.ctx, overCtx: x.ctx > m.ctx };
  }
  function swap(o, more) { var c = {}, k; for (k in o) c[k] = o[k]; for (k in more) c[k] = more[k]; return c; }
  /* the fewest devices that hold it, or 0 */
  function devices(o) { var h = find(HARDWARE, o.hw) || HARDWARE[0]; for (var i = 0; i < COUNTS.length; i++) { if (h.one && COUNTS[i] > 1) break; if (plan(swap(o, { n: COUNTS[i] })).left >= 0) return COUNTS[i]; } return 0; }
  function size(t) { return t >= 1048576 && t % 1048576 === 0 ? t / 1048576 + "M" : t >= 1024 ? Math.floor(t / 1024) + "k" : String(t); }
  /* single changes that would make it fit. Each carries the change itself, so the tests can apply it and check */
  function fixes(o) {
    var p = plan(o), x = p.x, out = [], i, n, lower;
    if (p.left >= 0) return out;
    function ok(c) { return plan(swap(o, c)).left >= 0; }
    lower = QUANTS.filter(function (q) { return weights(x.model, q).bytes < p.weights * 0.999; }).sort(function (a, b) { return weights(x.model, b).bytes - weights(x.model, a).bytes; });
    for (i = 0; i < lower.length; i++) if (ok({ quant: lower[i].id })) { out.push({ set: { quant: lower[i].id }, text: lower[i].name + " weights" }); break; }
    if (x.kvq.bits > 8.5 && ok({ kv: "q8_0" })) out.push({ set: { kv: "q8_0" }, text: "an 8-bit KV cache" }); else if (x.kvq.bits > 4.5 && ok({ kv: "q4" })) out.push({ set: { kv: "q4" }, text: "a 4-bit KV cache" });
    for (i = CTX.length - 1; i >= 0; i--) if (CTX[i] < x.ctx && ok({ ctx: CTX[i] })) { out.push({ set: { ctx: CTX[i] }, text: size(CTX[i]) + " context" }); break; }
    for (i = x.chats - 1; i >= 1 && i > x.chats - 4096; i--) if (ok({ chats: i })) { out.push({ set: { chats: i }, text: i + (i === 1 ? " chat" : " chats") + " at once" }); break; }
    n = devices(o); if (n > x.n) out.push({ set: { n: n }, text: n + " " + x.hw.each + "s" });
    return out;
  }
  /* the part after # in a shared link: the main choices, plus anything changed from its starting value */
  function encode(o) {
    var x = inputs(o), out = ["model=" + x.model.id, "quant=" + x.quant.id, "kv=" + x.kvq.id, "ctx=" + x.ctx, "chats=" + x.chats, "hw=" + x.hw.id];
    if (x.n > 1) out.push("n=" + x.n, "split=" + x.split);
    if (x.hw.custom) out.push("mem=" + x.mem);
    if (x.sys !== x.hw.sys) out.push("sys=" + x.sys); if (x.eng !== x.hw.eng) out.push("eng=" + x.eng); if (x.draft) out.push("draft=1");
    Object.keys(x.own).forEach(function (k) { out.push(k + "=" + x.own[k]); });
    return out.join("&");
  }
  var KEYS = ["model", "quant", "kv", "ctx", "chats", "hw", "n", "split", "mem", "sys", "eng", "draft", "params", "layers", "heads", "dim"];
  function decode(s) { var o = {}; String(s || "").replace(/^[#?]/, "").split("&").forEach(function (p) { var i = p.indexOf("="), k = p.slice(0, i); if (i > 0 && KEYS.indexOf(k) >= 0) o[k] = p.slice(i + 1); }); return o; }
  return { GIB: GIB, MODELS: MODELS, QUANTS: QUANTS, KVQ: KVQ, CTX: CTX, HARDWARE: HARDWARE, COUNTS: COUNTS, DEFAULTS: DEFAULTS, CUSTOM: CUSTOM, KEYS: KEYS, find: find, inputs: inputs, weights: weights, perToken: perToken, plan: plan, devices: devices, fixes: fixes, size: size, swap: swap, encode: encode, decode: decode };
})();
if (typeof module !== "undefined") module.exports = VRAM;
