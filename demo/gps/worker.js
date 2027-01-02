/* Made by tools/web_demo/build.py in https://github.com/sparkoslab/spark-gps. Don't edit this copy. Free for personal use: PolyForm Noncommercial 1.0.0. */
/* Stands in for server.py, in a worker, so the same page runs with no server and the map never waits for a route.
   It is spark_gps/ function for function: geo.py, router.py, search.py and eta_learn.py, with Python's way of rounding, adding up and breaking ties.
   tests/test_web_demo.py asks this and the real server the same thousands of questions and compares every answer. */
const GPS = (() => {
  const { PI, abs, sqrt, floor, sin, cos, asin, atan2, max, min } = Math, EARTH_M = 6371000, CELL = .0025, MPS = .44704, STRAIGHT_S = 2, TOP_SPEED = 65 * MPS;
  const rad = x => x * (PI / 180), deg = x => x * (180 / PI), mod = (x, y) => { const m = x % y; return m < 0 ? m + y : m; };
  const say = (code, text) => { throw Object.assign(new Error(text), { code }); };
  class NoRoute extends Error {}

  /* ---- Python's numbers ---- */
  const even = x => { const n = floor(x), d = x - n; return d < .5 ? n : d > .5 ? n + 1 : n + abs(n % 2); };                      // round(x)
  const round = (x, n) => Number.isInteger(x * 2 ** (n + 1)) ? even(x * 10 ** n) / 10 ** n : +x.toFixed(n);                      // round(x, n): a half goes to the even side
  function sum(list) { let s = 0, c = 0; for (const x of list) { const t = s + x; c += abs(s) >= abs(x) ? s - t + x : x - t + s; s = t; } return s + c; }       // sum() since Python 3.12
  // math.hypot: the nearest number to the true length. Two streets that meet at a corner are equally near, and the last digit decides.
  function square(x) { const t = x * 134217729, a = t - (t - x), b = x - a, hi = x * x; return [hi, a * a - hi + 2 * a * b + b * b]; }
  function hypot(x, y) {
    x = abs(x); y = abs(y); const big = max(x, y); if (!big) return 0;
    const scale = 2 ** -(floor(Math.log2(big)) + 1); let total = 1, low = 0, lost = 0;
    const add = (hi, lo) => { const t = total + hi; lost += total - t + hi; total = t; low += lo; };
    add(...square(x * scale)); add(...square(y * scale)); let h = sqrt(total - 1 + (low + lost));
    const [hi, lo] = square(h); add(-hi, -lo); h += (total - 1 + (low + lost)) / (2 * h); return h / scale;
  }
  // A Python set of whole numbers keeps its own order, and search.py takes the first one of it.
  class PySet {
    constructor() { this.t = Array(8).fill(-1); this.size = 0; }
    slot(t, n) { const mask = t.length - 1; let i = n & mask, p = n; for (;;) { for (let j = i; j <= (i + 9 <= mask ? i + 9 : i); j++) if (t[j] < 0 || t[j] === n) return j; p = floor(p / 32); i = (i * 5 + 1 + p) % t.length; } }
    add(n) {
      const i = this.slot(this.t, n); if (this.t[i] === n) return; this.t[i] = n; this.size++;
      if (this.size * 5 < (this.t.length - 1) * 3) return;
      let big = 8; while (big <= this.size * (this.size > 50000 ? 2 : 4)) big *= 2;
      const t = Array(big).fill(-1); for (const k of this.t) if (k >= 0) t[this.slot(t, k)] = k; this.t = t;
    }
    has(n) { return this.t[this.slot(this.t, n)] === n; }
    *[Symbol.iterator]() { for (const k of this.t) if (k >= 0) yield k; }
    and(o) { const [small, big] = o.size > this.size ? [this, o] : [o, this], out = new PySet(); for (const k of small) if (big.has(k)) out.add(k); return out; }
  }

  /* ---- geo.py ---- */
  function meters(a, b) { const p1 = rad(a[0]), p2 = rad(b[0]), u = sin((p2 - p1) / 2), v = sin(rad(b[1] - a[1]) / 2), h = u * u + cos(p1) * cos(p2) * (v * v); return 2 * EARTH_M * asin(min(1, sqrt(h))); }
  const bearing = (a, b) => mod(deg(atan2((b[1] - a[1]) * cos(rad((a[0] + b[0]) / 2)), b[0] - a[0])), 360);
  const turnAngle = (before, after) => mod(after - before + 180, 360) - 180;
  function project(p, a, b) {
    const k = cos(rad(p[0])), ax = a[1] * k, ay = a[0], px = p[1] * k, py = p[0], dx = b[1] * k - ax, dy = b[0] - ay, d2 = dx * dx + dy * dy;
    const t = d2 === 0 ? 0 : max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / d2)), x = ax + t * dx, y = ay + t * dy;
    return [hypot(px - x, py - y) * rad(1) * EARTH_M, t, [y, x / k]];
  }
  const long = pts => { const d = []; for (let j = 1; j < pts.length; j++) d.push(meters(pts[j - 1], pts[j])); return sum(d); };
  const cellKey = (y, x) => y * 1e6 + x + 5e5;

  /* ---- eta_learn.py ---- */
  const HIGHWAY = 'Highway', MAIN = 'Main road', SIDE = 'Side street', ROADS = [HIGHWAY, MAIN, SIDE, 'Any road'], SLOTS = ['Weekday morning', 'Weekday midday', 'Weekday evening', 'Weekend day', 'Night'], TRUST = 600;
  const roadOf = kind => { kind = kind.replace('_link', ''); return kind === 'motorway' || kind === 'trunk' ? HIGHWAY : ['primary', 'secondary', 'tertiary'].includes(kind) ? MAIN : SIDE; };
  const slot = d => { const h = d.getHours(), day = d.getDay(); return h < 6 || h >= 19 ? SLOTS[4] : day === 0 || day === 6 ? SLOTS[3] : SLOTS[h < 10 ? 0 : h < 15 ? 1 : 2]; };
  const learner = {
    on: false, meters: 0, rows: [],                                            // rows: [road, when, meters, planned, actual], in the order the server's database gives them
    pace(at) {
      if (!this.on || !this.rows.length) return null;
      const out = {}, lean = (some, guess) => (sum(some.map(r => r[4])) + TRUST * guess) / (sum(some.map(r => r[3])) + TRUST);
      for (const r of ROADS) out[r] = lean(this.rows.filter(x => x[0] === r && x[1] === at), lean(this.rows.filter(x => x[0] === r && x[1] !== at), lean(this.rows.filter(x => x[0] !== r), 1)));
      return out;
    },
    state() { return { on: this.on, meters: this.meters, rows: [...this.rows].sort((a, b) => ROADS.indexOf(a[0]) - ROADS.indexOf(b[0]) || SLOTS.indexOf(a[1]) - SLOTS.indexOf(b[1])).map(([r, s, m, p, a]) => ({ road: r, when: s, mps: m / a, longer: a / p - 1 })) }; },
  };

  /* ---- router.py ---- */
  class Heap {                                                                 // smallest first; n never repeats, so every heap gives the same order
    constructor() { this.a = []; }
    get size() { return this.a.length; }
    less(x, y) { return x[0] < y[0] || x[0] === y[0] && x[1] < y[1]; }
    push(x) { const a = this.a; let i = a.length; a.push(x); while (i) { const up = i - 1 >> 1; if (!this.less(x, a[up])) break; a[i] = a[up]; i = up; } a[i] = x; }
    pop() {
      const a = this.a, top = a[0], x = a.pop(); if (!a.length) return top;
      let i = 0; for (;;) { let k = 2 * i + 1; if (k >= a.length) break; if (k + 1 < a.length && this.less(a[k + 1], a[k])) k++; if (!this.less(a[k], x)) break; a[i] = a[k]; i = k; }
      a[i] = x; return top;
    }
  }
  class Graph {
    constructor(d) {
      this.name = d.name; this.bbox = d.bbox; this.strings = d.strings; this.classes = d.classes; this.places = d.places; this.segs = d.segs; this.lines = []; this.secs = [];
      const flat = d.nodes; this.nodes = []; for (let i = 0; i < flat.length; i += 2) this.nodes.push([flat[i] / 1e5, flat[i + 1] / 1e5]);
      this.out = this.nodes.map(() => []); this.grid = new Map(); this._heading = []; this._turn = new Map(); this.links = this.classes.map(k => k.endsWith('_link')); this.fast = this.classes.map(k => k === 'motorway' || k === 'motorway_link');
      this.segs.forEach(([a, b, dm, cls, , , , limit, flags, shape], i) => {
        const pts = [this.nodes[a]]; let la = flat[a * 2], lo = flat[a * 2 + 1];
        for (let j = 0; j < shape.length; j += 2) { la += shape[j]; lo += shape[j + 1]; pts.push([la / 1e5, lo / 1e5]); }
        pts.push(this.nodes[b]); this.lines.push(pts);
        let mph = d.mph[cls]; if (limit) mph = this.classes[cls] === 'motorway' ? min(62, limit * .95) : min(mph, limit);
        this.secs.push(dm / 10 / (mph * MPS)); this.out[a].push(i * 2); if (!(flags & 1)) this.out[b].push(i * 2 + 1);
        for (let j = 1; j < pts.length; j++) {
          const p = pts[j - 1], q = pts[j], y1 = Math.trunc(max(p[0], q[0]) / CELL), x0 = floor(min(p[1], q[1]) / CELL), x1 = floor(max(p[1], q[1]) / CELL);
          for (let y = Math.trunc(min(p[0], q[0]) / CELL); y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = cellKey(y, x), c = this.grid.get(k); if (!c) this.grid.set(k, [i]); else if (c[c.length - 1] !== i) c.push(i); }
        }
      });
      this.banned = new Map(); this.only = new Map();
      for (const [from, via, to, only] of d.turns) { const m = only ? this.only : this.banned, k = from * 1e6 + via; if (!m.has(k)) m.set(k, new Set()); m.get(k).add(to); }
      this.index();
    }
    // a directed edge is segment * 2 + (1 if driven backwards)
    end(e) { return this.segs[e >> 1][e & 1 ? 0 : 1]; }
    begin(e) { return this.segs[e >> 1][e & 1]; }
    line(e) { const p = this.lines[e >> 1]; return e & 1 ? [...p].reverse() : p; }
    label(e) { const s = this.segs[e >> 1]; return this.strings[s[4]] || this.strings[s[5]]; }
    kind(e) { return this.classes[this.segs[e >> 1][3]]; }
    heading(e, atEnd) {
      const key = e * 2 + atEnd; if (this._heading[key] !== undefined) return this._heading[key];
      let pts = this.line(e); if (atEnd) pts = [...pts].reverse(); let far = pts[pts.length - 1];
      for (let j = 1; j < pts.length; j++) if (meters(pts[0], pts[j]) >= 25) { far = pts[j]; break; }
      return this._heading[key] = atEnd ? bearing(far, pts[0]) : bearing(pts[0], far);
    }
    inside(p) { const [s, w, n, e] = this.bbox; return s <= p[0] && p[0] <= n && w <= p[1] && p[1] <= e; }
    snap(p, reach = 1200) {
      let best = null; const cy = Math.trunc(p[0] / CELL), cx = floor(p[1] / CELL);
      for (let ring = 0; ring < 6; ring++) {
        for (let y = cy - ring; y <= cy + ring; y++) for (let x = cx - ring; x <= cx + ring; x++) {
          if (max(abs(y - cy), abs(x - cx)) !== ring) continue;
          for (const i of this.grid.get(cellKey(y, x)) || []) {
            let along = 0; const l = this.lines[i];
            for (let j = 1; j < l.length; j++) { const [d, t, q] = project(p, l[j - 1], l[j]), step = meters(l[j - 1], l[j]); if (!best || d < best[0]) best = [d, i, along + t * step, q]; along += step; }
          }
        }
        if (best && best[0] < ring * CELL * 80000) break;
      }
      if (!best || best[0] > reach) throw new NoRoute('There is no street in this map near that point.');
      return best;
    }
    allowed(e, nxt, node) { const k = (e >> 1) * 1e6 + node, t = nxt >> 1; if (this.banned.get(k)?.has(t)) return false; const must = this.only.get(k); return !must || must.has(t); }
    turnCost(e, nxt) {
      const key = e * 1e6 + nxt; let c = this._turn.get(key); if (c !== undefined) return c;
      const a = turnAngle(this.heading(e, 1), this.heading(nxt, 0)); c = abs(a) < 35 ? STRAIGHT_S : abs(a) > 160 ? 60 : a < 0 ? 9 : 5;
      if (this.fast[this.segs[nxt >> 1][3]]) c = 0;
      this._turn.set(key, c); return c;
    }
    path([, sSeg, sAt], [, gSeg, gAt, gPt], avoid, dearer, pace) {
      const sLen = max(.1, long(this.lines[sSeg])), gLen = max(.1, long(this.lines[gSeg])), slow = pace && this.classes.map(k => pace[roadOf(k)]), top = pace ? TOP_SPEED / min(1, ...slow) : TOP_SPEED;
      const corner = (e, nxt) => { const c = this.turnCost(e, nxt); return slow ? c * slow[this.segs[nxt >> 1][3]] : c; };
      const price = e => { let c = this.secs[e >> 1]; const k = this.segs[e >> 1][3]; if (slow) c *= slow[k]; if (avoid && (this.fast[k] || this.classes[k] === 'trunk')) c *= 8; return dearer ? c * (dearer.get(e >> 1) ?? 1) : c; };
      const ways = seg => this.segs[seg][8] & 1 ? [seg * 2] : [seg * 2, seg * 2 + 1], left = (e, at, length) => e & 1 ? at / length : 1 - at / length, far = e => meters(this.nodes[this.end(e)], gPt) / top;
      const share = new Map(ways(gSeg).map(e => [e, 1 - left(e, gAt, gLen)])), heap = new Heap(), cost = new Map(), came = new Map(), goalCost = new Map(), goalCame = new Map(), done = new Set(); let n = 0;
      for (const e of ways(sSeg)) { const s = left(e, sAt, sLen); if (share.has(e) && s >= 1 - share.get(e)) return [e]; cost.set(e, price(e) * s); heap.push([cost.get(e) + far(e), n++, e, false]); }
      while (heap.size) {
        const [, , e, final] = heap.pop();
        if (final) { const out = [e]; let x = goalCame.get(e); while (x !== undefined) { out.push(x); x = came.get(x); } return out.reverse(); }
        if (done.has(e)) continue;
        done.add(e); const node = this.end(e), next = this.out[node];
        for (const nxt of next) {
          if (nxt === (e ^ 1) && next.length > 1 || !this.allowed(e, nxt, node)) continue;
          let c = cost.get(e) + corner(e, nxt);
          if (share.has(nxt)) { const g = c + price(nxt) * share.get(nxt); if (g < (goalCost.get(nxt) ?? 1e18)) { goalCost.set(nxt, g); goalCame.set(nxt, e); heap.push([g, n++, nxt, true]); } }
          c += price(nxt);
          if (!done.has(nxt) && c < (cost.get(nxt) ?? 1e18)) { cost.set(nxt, c); came.set(nxt, e); heap.push([c + far(nxt), n++, nxt, false]); }
        }
      }
      throw new NoRoute('No way to drive there on this map.');
    }
    routes(points, avoid, pace, alternates = 2) {
      const snaps = points.map(p => this.snap(p)); let legs = snaps.slice(1).map((b, i) => this.path(snaps[i], b, avoid, null, pace)); const out = [this.describe(snaps, legs)];
      if (points.length === 2) {
        const dearer = new Map(), began = performance.now();
        for (let k = 0; k <= alternates; k++) {
          if (performance.now() - began > 1500) break;
          for (const e of legs[0]) dearer.set(e >> 1, (dearer.get(e >> 1) ?? 1) * 1.45);
          try { legs = [this.path(snaps[0], snaps[1], avoid, dearer, pace)]; } catch (e) { if (e instanceof NoRoute) break; throw e; }
          const r = this.describe(snaps, legs), used = new Set(r.used);
          if (out.every(o => this.shared(used, o.used) < .72) && r.duration_s < out[0].duration_s * 1.4 + 60) out.push(r);
          if (out.length > alternates) break;
        }
      }
      out.forEach(r => { delete r.used; }); return out;
    }
    shared(used, other) { const o = new Set(other); let all = 0, both = 0; for (const i of used) { const l = this.segs[i][2]; all += l; if (o.has(i)) both += l; } return both / (all || 1); }
    describe(snaps, legs) {
      const coords = [], steps = [], limits = [], roads = [], used = []; let seconds = 0;
      legs.forEach((edges, k) => {
        const a = snaps[k], b = snaps[k + 1], marks = [];
        edges.forEach((e, i) => {
          let pts = this.line(e); const first = i === 0, last = i === edges.length - 1; if (first || last) pts = this.cut(pts, first ? a[3] : null, last ? b[3] : null);
          marks.push(max(0, coords.length - (coords.length ? 1 : 0)));
          for (const p of pts) { const q = [round(p[1], 6), round(p[0], 6)], was = coords[coords.length - 1]; if (!was || was[0] !== q[0] || was[1] !== q[1]) coords.push(q); }
          marks[i] = min(marks[i], coords.length - 1);
          const s = this.segs[e >> 1], full = max(.1, s[2] / 10), took = this.secs[e >> 1] * min(1, long(pts) / full) + (i ? this.turnCost(edges[i - 1], e) : 0), r = roadOf(this.kind(e)); seconds += took;
          if (!roads.length || roads[roads.length - 1][1] !== r) roads.push([marks[i], r, 0]);
          roads[roads.length - 1][2] += took;
          if (!limits.length || limits[limits.length - 1][1] !== s[7]) limits.push([marks[i], s[7]]);
          used.push(e >> 1);
        });
        steps.push(...this.steps(edges, marks, k === legs.length - 1, coords.length - 1));
      });
      const along = [0]; for (let j = 1; j < coords.length; j++) along.push(along[j - 1] + meters([coords[j - 1][1], coords[j - 1][0]], [coords[j][1], coords[j][0]]));
      const end = along[along.length - 1], main = new Map();
      steps.forEach((s, j) => { const n = steps[j + 1]; s.at_m = round(along[s.index], 1); s.length_m = round((n ? along[n.index] : end) - along[s.index], 1); });
      for (const i of used) { const s = this.segs[i], name = this.strings[s[4]] || this.strings[s[5]]; main.set(name, (main.get(name) || 0) + s[2]); }
      main.delete(''); let via = '', most = -1; for (const [name, l] of main) if (l > most) { via = name; most = l; }
      return { engine: 'builtin', distance_m: round(end, 1), duration_s: even(seconds), coords, steps, limits, roads, via, used };
    }
    cut(pts, start, end) {
      const place = p => { let best = null, at = 0; for (let j = 0; j < pts.length - 1; j++) { const [d, t, q] = project(p, pts[j], pts[j + 1]); if (!best || d < best[0]) { best = [d, q]; at = j + t; } } return [at, best[1]]; };
      const [lo, a] = start ? place(start) : [0, pts[0]], [hi, b] = end ? place(end) : [pts.length - 1, pts[pts.length - 1]]; return [a, ...pts.filter((_, j) => lo < j && j < hi), b];
    }
    steps(edges, marks, lastLeg, endIndex) {
      const steps = [], add = (i, type, turn, name, text) => steps.push({ index: marks[i], type, turn, name, text }), ramp = e => this.links[this.segs[e >> 1][3]], round = e => this.segs[e >> 1][8] & 2;
      const go = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][even(this.heading(edges[0], 0) / 45) % 8], name = this.label(edges[0]);
      add(0, 'depart', 'straight', name, `Head ${go}${name ? ' on ' + name : ''}`);
      for (let i = 1; i < edges.length; i++) {
        const p = edges[i - 1], e = edges[i];
        if (round(e)) {
          let j = i, exits = 0; while (j < edges.length && round(edges[j])) { exits += this.out[this.end(edges[j])].some(o => !round(o)); j++; }
          if (j < edges.length) { const n = max(1, exits), to = this.label(edges[j]), th = n % 100 > 10 && n % 100 < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'; add(i, 'roundabout', 'round', to, `At the roundabout, take the ${n}${th} exit${to ? ' onto ' + to : ''}`); }
          i = j; continue;
        }
        const from = this.heading(p, 1), angle = turnAngle(from, this.heading(e, 0)), others = this.out[this.begin(e)].filter(o => o !== (p ^ 1) && o !== e), was = this.label(p), now = this.label(e), side = angle < 0 ? 'left' : 'right', size = abs(angle), kind = this.kind(e);
        if (ramp(e) && !ramp(p) && (kind === 'motorway_link' || kind === 'trunk_link')) {
          const to = this.strings[this.segs[e >> 1][6]] || this.nextName(edges, i), exit = ['motorway', 'trunk'].includes(this.kind(p));
          add(i, exit ? 'exit' : 'ramp', size > 6 || others.length ? side : 'straight', to, (exit ? 'Take the exit' : 'Take the ramp') + (to ? ' toward ' + to : ''));
        } else if (ramp(p) && (kind === 'motorway' || kind === 'trunk') && size < 45) add(i, 'merge', 'straight', now, now ? 'Merge onto ' + now : 'Merge');
        else if (size > 160) add(i, 'turn', 'uturn', now, 'Make a U-turn' + (now ? ' onto ' + now : ''));
        else if (size >= 40 && (others.length || was !== now)) {
          const sharp = size > 125 ? 'sharp ' : '', target = now || (ramp(e) ? this.nextName(edges, i) : ''); add(i, 'turn', sharp + side, target, `${sharp ? 'Make a sharp' : 'Turn'} ${side}${target ? ' onto ' + target : ''}`);
        } else if (others.length && size >= 16 && others.some(o => abs(turnAngle(from, this.heading(o, 0))) < 40)) {
          const target = now || this.nextName(edges, i); add(i, 'keep', 'slight ' + side, target, `Keep ${side}${target && target !== was ? ' onto ' + target : ''}`);
        } else if (now && was && now !== was && !ramp(e) && !ramp(p)) add(i, 'continue', 'straight', now, 'Continue onto ' + now);
      }
      steps.push({ index: endIndex, type: lastLeg ? 'arrive' : 'stop', turn: 'arrive', name: '', text: lastLeg ? 'You have arrived' : 'You have reached your stop' }); return steps;
    }
    nextName(edges, i) { const e = edges.slice(i).find(x => !this.links[this.segs[x >> 1][3]]); return e === undefined ? '' : this.label(e); }

    /* ---- search.py ---- */
    index() {
      this.named = this.places.map(p => [words(p[0]), p]); this.street = new Map(); this._at = new Map();
      this.segs.forEach((s, i) => { if (s[4]) { const n = this.strings[s[4]]; if (!this.street.has(n)) this.street.set(n, []); this.street.get(n).push(i); } });
      this.streets = [...this.street.keys()].map(n => [words(n), n]);
    }
    middle(name, near) {
      const pts = this.street.get(name).map(i => this.lines[i][this.lines[i].length >> 1]); if (!near) return pts.sort((a, b) => a[0] - b[0] || a[1] - b[1])[pts.length >> 1];
      let best = null, d = Infinity; for (const p of pts) { const m = meters(p, near); if (m < d) { d = m; best = p; } } return best;
    }
    along(name) { let s = this._at.get(name); if (!s) { s = new PySet(); for (const i of this.street.get(name)) { s.add(this.segs[i][0]); s.add(this.segs[i][1]); } this._at.set(name, s); } return s; }
    corner(a, b) {                                                              // the junction where two streets meet, or undefined
      const na = this.along(a), nb = this.along(b); for (const n of na.and(nb)) return n;
      let best = 1e9, at = 0; for (const x of na) for (const y of nb) if (abs(this.nodes[x][0] - this.nodes[y][0]) < 5e-4) { const m = meters(this.nodes[x], this.nodes[y]); if (m < best || m === best && x < at) { best = m; at = x; } }
      return best < 46 ? at : undefined;
    }
    search(text, near, limit = 8) {
      const parts = halves(text).map(words), q = words(text); let out = [];
      if (parts.length === 2 && parts.every(p => p.length)) {
        const [first, second] = parts.map(p => this.streets.filter(([w]) => score(p, w)).map(([, n]) => n).slice(0, 40));
        for (const a of first) for (const b of second) { const n = a === b ? undefined : this.corner(a, b); if (n !== undefined) out.push([9, { name: `${a} & ${b}`, detail: 'Corner', lat: this.nodes[n][0], lon: this.nodes[n][1] }]); }
      }
      if (q.length) {
        for (const [w, p] of this.named) { const s = score(q, w); if (s) out.push([s + 1.2 - p[4] * .12, { name: p[0], detail: [p[1], p[5]].filter(Boolean).join(' · '), lat: p[2], lon: p[3] }]); }
        for (const [w, n] of this.streets) { const s = score(q, w); if (s) { const [lat, lon] = this.middle(n, near); out.push([s + .4, { name: n, detail: 'Street', lat, lon }]); } }
      }
      if (near) out = out.map(([s, r]) => [s - min(1, meters(near, [r.lat, r.lon]) / 20000), r]);
      out.sort((a, b) => b[0] - a[0] || [...a[1].name].length - [...b[1].name].length); const seen = new Set(), res = [];
      for (const [, r] of out) { const k = [r.name, round(r.lat, 3), round(r.lon, 3)].join('|'); if (!seen.has(k)) { seen.add(k); res.push(r); } }
      return res.slice(0, limit);
    }
    near(p) {
      const s = this.segs[this.snap(p)[1]], here = this.strings[s[4]], [a, b] = s, far = n => meters(this.nodes[n], p);
      for (const n of far(b) < far(a) ? [b, a] : [a, b]) for (const e of this.out[n]) { const cross = this.strings[this.segs[e >> 1][4]]; if (cross && here && cross !== here) return `Near ${here} & ${cross}`; }
      return here ? 'On ' + here : 'Dropped pin';
    }
  }
  const SHORT = new Map(Object.entries({ st: 'street', ave: 'avenue', av: 'avenue', blvd: 'boulevard', dr: 'drive', rd: 'road', ln: 'lane', pl: 'place', hwy: 'highway', ct: 'court', ter: 'terrace', pkwy: 'parkway', sq: 'square', mt: 'mount', ctr: 'center', n: 'north', s: 'south', e: 'east', w: 'west', ne: 'northeast', nw: 'northwest', se: 'southeast', sw: 'southwest' }));
  const words = text => (text.toLowerCase().replace(/['\u2019]/g, '').match(/[a-z0-9]+/g) || []).map(w => SHORT.get(w) ?? w);
  function halves(text) {                                                       // "mission & 24th", "pike at 3rd": the two streets of a corner
    for (const m of text.matchAll(/&|\/|and|at/gi)) { const end = m.index + m[0].length; if (m[0].length === 1 || !/[\p{L}\p{N}_]$/u.test(text.slice(0, m.index)) && !/^[\p{L}\p{N}_]/u.test(text.slice(end))) return [text.slice(0, m.index), text.slice(end)]; }
    return [text];
  }
  function score(q, have) {
    let total = 0;
    for (let k = 0; k < q.length; k++) { let best = 0; for (let j = 0; j < have.length; j++) { const s = have[j] === q[k] ? 3 : have[j].startsWith(q[k]) ? 1.5 : 0; if (s) best = max(best, s + (j === k)); } if (!best) return 0; total += best; }
    return total / (q.length + .15 * have.length);
  }

  /* ---- server.py ---- */
  const cities = {}, city = key => (typeof key === 'string' && Object.hasOwn(cities, key) ? cities[key] : say(404, 'no such city'));
  const number = v => (typeof v === 'number' || typeof v === 'boolean' ? +v : typeof v === 'string' && /^\s*[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?\s*$/i.test(v) ? parseFloat(v) : say(400, 'a point needs lat and lon'));
  function point(p) {
    if (!p || typeof p !== 'object' || Array.isArray(p) || p.lat == null || p.lon == null) say(400, 'a point needs lat and lon');
    const lat = number(p.lat), lon = number(p.lon); return Number.isFinite(lat) && Number.isFinite(lon) && abs(lat) <= 90 && abs(lon) <= 180 ? [lat, lon] : say(400, 'that point is not on Earth');
  }
  const learned = () => ({ demo: true, trouble: '', ...learner.state() });
  const answer = {
    'GET /api/search'(q) {
      const text = [...(q.get('q') || '').trim()].slice(0, 120).join(''); if ([...text].length < 2) return [];
      const near = q.get('lat') && q.get('lon') ? point({ lat: q.get('lat'), lon: q.get('lon') }) : null; return city(q.get('city')).search(text, near);
    },
    'GET /api/where'(q) { const p = point({ lat: q.get('lat'), lon: q.get('lon') }); try { return { name: city(q.get('city')).near(p) }; } catch (e) { if (e instanceof NoRoute) return { name: 'Dropped pin' }; throw e; } },
    'POST /api/route'(_, body) {
      if (!Array.isArray(body.points) || body.points.length < 2 || body.points.length > 12) say(400, 'a trip needs 2 to 12 points');
      const pts = body.points.map(point), avoid = !!body.avoid_highways, g = city(body.city); if (!pts.every(p => g.inside(p))) say(422, `That spot is outside the ${g.name} demo map.`);
      const pace = learner.pace(slot(new Date())); let routes;
      try { routes = g.routes(pts, avoid, pace); } catch (e) { if (e instanceof NoRoute) say(422, e.message); throw e; }
      if (pace) { for (const r of routes) { r.map_s = r.duration_s; r.duration_s = even(sum(r.roads.map(([, road, s]) => s * pace[road]))); } if (!avoid) routes.sort((a, b) => a.duration_s - b.duration_s); }
      return { routes };
    },
    'GET /api/learn': learned,
    'POST /api/learn'(_, body) { if (body.do === 'on' || body.do === 'off') learner.on = body.do === 'on'; else if (body.do === 'clear') { learner.rows = []; learner.meters = 0; } else say(400, 'do is on, off or clear'); return learned(); },
  };
  return {
    load(key, data) { cities[key] = new Graph(data); },
    teach(known) { Object.assign(learner, known); },
    ask(path, body) {
      const [where, query] = path.split('?'), fn = answer[`${body ? 'POST' : 'GET'} /${where}`]; if (!fn) return [404, { error: 'not found' }];
      try { return [200, fn(new URLSearchParams(query), body)]; } catch (e) { return [e.code || 500, { error: e.message }]; }
    },
  };
})();

// in the page: one message for each city file, one for each question
if (typeof WorkerGlobalScope !== 'undefined') onmessage = ({ data: m }) => {
  if (m.known) return GPS.teach(m.known);
  if (!m.city) return postMessage({ id: m.id, answer: GPS.ask(m.path, m.body) });
  try { GPS.load(m.city, JSON.parse(new TextDecoder().decode(m.data))); postMessage({ id: m.id, answer: [200, null] }); } catch (e) { postMessage({ id: m.id, answer: [500, { error: e.message }] }); }
};
