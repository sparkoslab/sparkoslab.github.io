// The driving part: where am I on the route, what's the next turn, am I lost. No page code here, so tests can run it alone.
const R = 6371000, rad = Math.PI / 180;
export const meters = (a, b) => { const k = Math.cos((a[1] + b[1]) / 2 * rad); return R * Math.hypot((b[1] - a[1]) * rad, (b[0] - a[0]) * rad * k); };
export const heading = (a, b) => (Math.atan2((b[0] - a[0]) * Math.cos((a[1] + b[1]) / 2 * rad), b[1] - a[1]) / rad + 360) % 360;

export class Track {
  constructor(route) {
    this.route = route; this.c = route.coords; this.along = [0];
    for (let i = 1; i < this.c.length; i++) this.along.push(this.along[i - 1] + meters(this.c[i - 1], this.c[i]));
    this.total = this.along[this.along.length - 1] || 1; this.at = 0; this.index = 0; this.off = 0;
  }
  // the piece of the line that holds the point `m` meters in: [index, meters into the piece, its length]
  find(m) {
    m = Math.max(0, Math.min(this.total, m)); let lo = 0, hi = this.along.length - 1;
    while (hi - lo > 1) { const k = lo + hi >> 1; if (this.along[k] <= m) lo = k; else hi = k; }
    return [lo, m - this.along[lo], this.along[hi] - this.along[lo] || 1];
  }
  place(m) { const [i, d, span] = this.find(m), a = this.c[i], b = this.c[i + 1] || a, t = d / span; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  point(m) { return { at: this.place(m), index: this.find(m)[0], heading: this.look(m) }; }
  // heading over the next 60 ft, so the map turns smoothly instead of snapping at every bend
  look(m) { m = Math.min(m, this.total - 6); return heading(this.place(m - 5), this.place(m + 13)); }
  // The line with its corners rounded: the average of every point within `w` meters. Following the raw line makes the whole map
  // change direction in a single frame at each corner. `sum` is the running total that makes the average quick.
  round(m, w) {
    m = Math.max(0, Math.min(this.total, m)); w = Math.min(w, m, this.total - m); if (w < .01) return this.place(m);
    this.sum ||= this.c.reduce((o, p, i) => { if (i) { const q = this.c[i - 1], l = this.along[i] - this.along[i - 1], [x, y] = o[i - 1]; o.push([x + ((p[0] + q[0]) / 2 - this.c[0][0]) * l, y + ((p[1] + q[1]) / 2 - this.c[0][1]) * l]); } return o; }, [[0, 0]]);
    const upTo = x => { const [i, d, span] = this.find(x), a = this.c[i], b = this.c[i + 1]; return [0, 1].map(k => this.sum[i][k] + (a[k] - this.c[0][k]) * d + (b[k] - a[k]) * d * d / span / 2); };
    const a = upTo(m - w), b = upTo(m + w); return [0, 1].map(k => this.c[0][k] + (b[k] - a[k]) / w / 2);
  }
  // heading from `w` meters behind to `w` meters ahead; null in the middle of a U-turn, where the two are the same spot
  chord(m, w) { m = Math.max(0, Math.min(this.total, m)); const a = this.place(m - w), b = this.place(m + w); return meters(a, b) < .5 ? null : heading(a, b); }
  // a GPS fix: snap it to the route near where we were. Returns false after three fixes in a row far from the line.
  fix(p, accuracy = 10) {
    let best = [1e9, this.at, this.index];
    for (let i = Math.max(0, this.index - 3); i < this.c.length - 1; i++) {
      if (this.along[i] > this.at + 700) break;
      const a = this.c[i], b = this.c[i + 1], k = Math.cos(p[1] * rad), dx = (b[0] - a[0]) * k, dy = b[1] - a[1], d2 = dx * dx + dy * dy;
      const t = d2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * k * dx + (p[1] - a[1]) * dy) / d2)) : 0;
      const d = meters(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      if (d < best[0]) best = [d, this.along[i] + t * (this.along[i + 1] - this.along[i]), i];
    }
    if (best[0] > 35 + Math.min(40, accuracy)) return ++this.off < 3;
    this.off = 0; this.at = best[1]; this.index = best[2]; return true;
  }
  // everything the driving screen shows
  status() {
    const s = this.route.steps; let n = s.findIndex((x, i) => i > 0 && x.at_m > this.at + 6); if (n < 0) n = s.length - 1;
    const lim = (this.route.limits || []).filter(l => this.along[l[0]] <= this.at + 1).pop();
    const left = Math.max(0, this.total - this.at);
    return { step: s[n], then: s[n + 1] && s[n + 1].at_m - s[n].at_m < 180 ? s[n + 1] : null, toTurn: Math.max(0, s[n].at_m - this.at), left, seconds: this.route.duration_s * left / this.total, limit: lim ? lim[1] : 0, arrived: left < 18 };
  }
}

// How long each kind of road really took, for the pace the server can learn. It holds sums, not positions.
const PARKED = 180;      // seconds longer than planned for one short piece: no red light takes that long, so you stopped somewhere
export class Recorder {
  constructor(track) {
    const r = track.route.roads || []; this.mark = null; this.sums = {}; this.since = 0;
    this.runs = r.map(([i, road, s], n) => ({ from: track.along[i], to: n + 1 < r.length ? track.along[r[n + 1][0]] : track.total, road, s })).filter(x => x.to > x.from);
  }
  // `m` meters along the route at `t` seconds
  fix(m, t) {
    const k = this.mark; if (!k) { this.mark = { m, t }; return; }
    if (m - k.m < 15) return;                              // GPS wobbles that much while you stand still
    this.mark = { m, t };
    const parts = this.runs.map(x => { const d = Math.min(m, x.to) - Math.max(k.m, x.from); return { road: x.road, d, s: x.s * d / (x.to - x.from) }; }).filter(x => x.d > 0);
    const plan = parts.reduce((n, x) => n + x.s, 0), took = t - k.t; if (!plan || (m - k.m) / took > 70 || took <= 0 || took - plan > PARKED) return;      // 70 m/s is a GPS jump
    this.since += took;
    for (const x of parts) { const o = this.sums[x.road] ||= [0, 0, 0]; o[0] += x.d; o[1] += x.s; o[2] += took * x.s / plan; }
  }
  // the sums so far, and start again
  take() { const out = Object.entries(this.sums).map(([road, n]) => [road, ...n.map(x => Math.round(x * 10) / 10)]); this.sums = {}; this.since = 0; return out; }
}

export const feet = m => { const f = m * 3.28084; return f < 950 ? Math.max(0, Math.round(f / 50) * 50) + ' ft' : miles(m); };
export const miles = m => { const x = m / 1609.344; return (x < 10 ? x.toFixed(1) : Math.round(x)) + ' mi'; };
export const minutes = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' hr ' + m % 60 + ' min'; };
export const clock = s => new Date(Date.now() + s * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

// a pretend car for the demo: drives the limit, slows for turns, brakes to a stop at the end
export class Car {
  constructor(track) { this.t = track; this.m = 0; this.mph = 0; track.at = track.index = 0; }
  tick(dt) {
    const s = this.t.status(), cruise = s.limit || 28;
    const gap = s.toTurn, soft = ['straight', 'slight left', 'slight right'].includes(s.step.turn);
    const want = Math.min(gap < 60 && !soft ? Math.min(cruise, 9 + gap * .32) : cruise, Math.max(1.5, Math.sqrt(2.4 * s.left) / .44704));
    this.mph += Math.max(-14 * dt, Math.min(7 * dt, want - this.mph)); this.m = Math.min(this.t.total, this.m + this.mph * .44704 * dt);
    if (this.m >= this.t.total) this.mph = 0;
    this.t.at = this.m; this.t.index = this.t.find(this.m)[0];
  }
}

// The nearest way round from one compass heading to another, -180..180. 359 to 1 is +2, never -358.
export const swing = (from, to) => ((to - from) % 360 + 540) % 360 - 180;

// An angle that follows a target like a damped spring: no jumps, no overshoot. It counts on past 360, so north is nothing special.
class Needle {
  constructor(deg, stiff) { this.deg = this.goal = deg; this.speed = 0; this.stiff = stiff; }
  step(to, dt) {
    if (to !== null) this.goal += swing(this.goal, to);
    const k = this.stiff, gap = this.deg - this.goal, push = (this.speed + gap * k) * dt, fade = Math.exp(-k * dt);
    this.deg = this.goal + (gap + push) * fade; this.speed = (this.speed - push * k) * fade; return this.deg;
  }
}

// The demo drive's camera. The drive is worked out in fixed steps, 120 a second, and a screen frame lands between two of them, so
// the picture depends only on the demo time and never on how evenly the browser draws.
const STEP = 1 / 120;
export class Glide {
  constructor(track, times = 1) { this.t = track; this.times = times; this.restart(); }
  restart() {
    const h = this.t.chord(0, 8) ?? 0; this.car = new Car(this.t); this.pace = this.times; this.time = this.n = 0; this.mixed = false;
    this.arrow = new Needle(h, 14); this.map = new Needle(this.t.chord(0, 14) ?? h, 3.2);
    this.a = this.b = { at: this.t.place(0), m: 0, heading: h, bearing: this.map.deg, mph: 0 }; this.step();
  }
  get done() { return this.a.m >= this.t.total; }
  speed(times) { this.times = times; this.mixed = true; }
  step() {
    this.a = this.b; const { t, car } = this; this.pace += (this.times - this.pace) * (1 - Math.exp(-STEP / .25)); car.tick(STEP * this.pace);
    const w = 8 + 1.4 * (this.pace - 1), ahead = Math.min(40, car.mph * .44704 * this.pace * .6);      // the map starts to turn just before the car does
    this.b = { at: t.round(car.m, w), m: car.m, heading: this.arrow.step(t.chord(car.m, w), STEP), bearing: this.map.step(t.chord(car.m + ahead, w + 6), STEP), mph: car.mph };
  }
  // where everything is `time` seconds into the demo
  to(time) {
    const n = Math.floor(time / STEP + 1e-6); while (this.n < n && !this.done) { this.step(); this.n++; }
    this.n = n; this.time = time; return this.pose();
  }
  advance(dt) { return this.to(this.time + dt); }
  // the same, from anywhere: the same time and speed always give the same picture
  seek(time) { if (time < this.time || this.mixed) this.restart(); return this.to(time); }
  pose() {
    const f = Math.max(0, Math.min(1, this.time / STEP - this.n)), mix = k => this.a[k] + (this.b[k] - this.a[k]) * f, turn = k => (mix(k) % 360 + 360) % 360;
    return { at: [0, 1].map(i => this.a.at[i] + (this.b.at[i] - this.a.at[i]) * f), m: mix('m'), mph: mix('mph'), heading: turn('heading'), bearing: turn('bearing'), time: this.time, done: this.done };
  }
}
