/* Made by tools/web_demo/build.py in https://github.com/sparkoslab/spark-orders. Don't edit this copy. Free for personal use: PolyForm Noncommercial 1.0.0, see LICENSE.txt. */
const DEMO_DATA = {"DAYS":["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],"MONTHS":["January","February","March","April","May","June","July","August","September","October","November","December"],"BY":[[19,"by 8 PM"],[21,"by 10 PM"]],"THERE":[{"ts":[-2,70920,0],"kind":"store","store":"Lampwick & Kettle","order_id":"LK-20481","status":"confirmed","items":[{"name":"Desk Lamp","qty":1,"variant":"Brass","price":"$39.49"},{"name":"USB-C Cable","qty":2,"variant":"6 ft","price":"$10.99"}],"total":"$61.47","tracking":[],"eta":0,"window":"","order_url":"https://lampwick.example/orders/LK-20481","note":"Order #LK-20481 confirmed"},{"ts":[-1,36900,0],"kind":"store","store":"Lampwick & Kettle","order_id":"LK-20481","status":"shipped","items":[{"name":"Desk Lamp","qty":1,"variant":"Brass","price":"$39.49"},{"name":"USB-C Cable","qty":2,"variant":"6 ft","price":"$10.99"}],"total":"","tracking":[{"carrier":"Kitewing Parcel","number":"KWDEMO00000011"}],"eta":0,"window":"","order_url":"https://lampwick.example/orders/LK-20481","note":"A shipment from order #LK-20481 is on the way"},{"ts":[0,25920,5700],"kind":"store","store":"Lampwick & Kettle","order_id":"LK-20481","status":"out_for_delivery","items":[{"name":"Desk Lamp","qty":1,"variant":"Brass","price":"$39.49"},{"name":"USB-C Cable","qty":2,"variant":"6 ft","price":"$10.99"}],"total":"","tracking":[{"carrier":"Kitewing Parcel","number":"KWDEMO00000011"}],"eta":0,"window":"{by}","order_url":"https://lampwick.example/orders/LK-20481","note":"A shipment from order #LK-20481 is out for delivery"},{"ts":[-1,30660,0],"kind":"store","store":"Lampwick & Kettle","order_id":"LK-20496","status":"confirmed","items":[{"name":"Electric Kettle","qty":1,"variant":"1.7 quarts","price":"$39.99"}],"total":"$39.99","tracking":[],"eta":1,"window":"","order_url":"https://lampwick.example/orders/LK-20496","note":"Order #LK-20496 confirmed"},{"ts":[-1,62400,0],"kind":"store","store":"Lampwick & Kettle","order_id":"LK-20496","status":"shipped","items":[{"name":"Electric Kettle","qty":1,"variant":"1.7 quarts","price":"$39.99"}],"total":"","tracking":[{"carrier":"Kitewing Parcel","number":"KWDEMO00000012"}],"eta":1,"window":"","order_url":"https://lampwick.example/orders/LK-20496","note":"A shipment from order #LK-20496 is on the way"},{"ts":[-6,72240,0],"kind":"store","store":"Lampwick & Kettle","order_id":"LK-20377","status":"confirmed","items":[{"name":"Dog Food","qty":1,"variant":"Chicken and rice / 30 lb","price":"$54.98"}],"total":"$54.98","tracking":[],"eta":-4,"window":"","order_url":"https://lampwick.example/orders/LK-20377","note":"Order #LK-20377 confirmed"},{"ts":[-4,56220,0],"kind":"store","store":"Lampwick & Kettle","order_id":"LK-20377","status":"delivered","items":[{"name":"Dog Food","qty":1,"variant":"Chicken and rice / 30 lb","price":"$54.98"}],"total":"","tracking":[{"carrier":"Kitewing Parcel","number":"KWDEMO00000013"}],"eta":"","window":"","order_url":"https://lampwick.example/orders/LK-20377","note":"A shipment from order #LK-20377 has been delivered"},{"ts":[-3,33960,0],"kind":"store","store":"Cedar & Pine Coffee","order_id":"CP2041","status":"confirmed","items":[{"name":"Harvest Blend Coffee","qty":2,"variant":"Whole bean / 2 lb","price":"$24.00"},{"name":"Pour-Over Filters","qty":1,"variant":"100 pack","price":"$8.50"}],"total":"$56.50","tracking":[],"eta":"","window":"","order_url":"https://cedarpine.example/orders/CP2041","note":"Order #CP2041 confirmed"},{"ts":[-2,58080,0],"kind":"store","store":"Cedar & Pine Coffee","order_id":"CP2041","status":"shipped","items":[{"name":"Harvest Blend Coffee","qty":2,"variant":"Whole bean / 2 lb","price":"$24.00"},{"name":"Pour-Over Filters","qty":1,"variant":"100 pack","price":"$8.50"}],"total":"","tracking":[{"carrier":"Kitewing Parcel","number":"KWDEMO00000014"}],"eta":1,"window":"","order_url":"https://cedarpine.example/orders/CP2041","note":"A shipment from order #CP2041 is on the way"},{"ts":[-1,74700,0],"kind":"carrier","carrier":"Kitewing Parcel","status":"shipped","tracking":[{"carrier":"","number":"KWDEMO00000014"}],"eta":1,"window":"2:15 PM – 6:15 PM","shipper":"CEDAR & PINE COFFEE","note":"Your package is scheduled for delivery {1}"},{"ts":[-3,76380,0],"kind":"store","store":"Secondhand Shutter","order_id":"SS-7730","status":"confirmed","items":[{"name":"Vintage 35mm Film Camera","qty":1,"variant":"Tested","price":"$84.00"}],"total":"$91.20","tracking":[],"eta":"","window":"","order_url":"https://shutter.example/orders/SS-7730","note":"Order #SS-7730 confirmed"},{"ts":[-2,42600,0],"kind":"store","store":"Secondhand Shutter","order_id":"SS-7730","status":"shipped","items":[{"name":"Vintage 35mm Film Camera","qty":1,"variant":"Tested","price":"$84.00"}],"total":"","tracking":[{"carrier":"Kitewing Parcel","number":"KWDEMO00000015"}],"eta":3,"window":"","order_url":"https://shutter.example/orders/SS-7730","note":"A shipment from order #SS-7730 is on the way"},{"ts":[-6,44520,0],"kind":"store","store":"Hushwood Audio","order_id":"HA-3318","status":"confirmed","items":[{"name":"Studio Headphones","qty":1,"variant":"Graphite","price":"$189.00"}],"total":"$189.00","tracking":[],"eta":"","window":"","order_url":"https://hushwood.example/orders/HA-3318","note":"Order #HA-3318 confirmed"},{"ts":[-5,34860,0],"kind":"store","store":"Hushwood Audio","order_id":"HA-3318","status":"shipped","items":[{"name":"Studio Headphones","qty":1,"variant":"Graphite","price":"$189.00"}],"total":"","tracking":[{"carrier":"Kitewing Parcel","number":"KWDEMO00000016"}],"eta":-1,"window":"","order_url":"https://hushwood.example/orders/HA-3318","note":"A shipment from order #HA-3318 is on the way"},{"ts":[-1,50760,0],"kind":"carrier","carrier":"Kitewing Parcel","status":"delayed","tracking":[{"carrier":"","number":"KWDEMO00000016"}],"eta":2,"window":"","shipper":"","note":"Your package is delayed"},{"ts":[-1,66780,0],"kind":"store","store":"Juniper Garden Supply","order_id":"JG-5520","status":"confirmed","items":[{"name":"Raised Bed Kit","qty":1,"variant":"4 ft x 8 ft cedar","price":"$129.00"},{"name":"Tomato Seeds","qty":3,"variant":"Heirloom mix","price":"$4.25"}],"total":"$141.75","tracking":[],"eta":"","window":"","order_url":"https://junipergarden.example/orders/JG-5520","note":"Order #JG-5520 confirmed"},{"ts":[-5,69420,0],"kind":"store","store":"Inkwell Otter Books","order_id":"OB-3087","status":"confirmed","items":[{"name":"The Lighthouse Atlas","qty":1,"variant":"Hardcover","price":"$38.00"}],"total":"$42.10","tracking":[],"eta":"","window":"","order_url":"https://inkwellotter.example/orders/OB-3087","note":"Order #OB-3087 confirmed"},{"ts":[-4,38880,0],"kind":"store","store":"Inkwell Otter Books","order_id":"OB-3087","status":"shipped","items":[{"name":"The Lighthouse Atlas","qty":1,"variant":"Hardcover","price":"$38.00"}],"total":"","tracking":[{"carrier":"Kitewing Parcel","number":"KWDEMO00000017"}],"eta":"","window":"","order_url":"https://inkwellotter.example/orders/OB-3087","note":"A shipment from order #OB-3087 is on the way"},{"ts":[-1,48540,0],"kind":"store","store":"Inkwell Otter Books","order_id":"OB-3087","status":"delivered","items":[{"name":"The Lighthouse Atlas","qty":1,"variant":"Hardcover","price":"$38.00"}],"total":"","tracking":[{"carrier":"Kitewing Parcel","number":"KWDEMO00000017"}],"eta":"","window":"","order_url":"https://inkwellotter.example/orders/OB-3087","note":"A shipment from order #OB-3087 has been delivered"},{"ts":[-9,68100,0],"kind":"store","store":"Mudpuddle Trail Shoes","order_id":"MT-7719","status":"confirmed","items":[{"name":"Trail Running Shoes","qty":1,"variant":"Size 10 / Blue","price":"$118.00"}],"total":"$118.00","tracking":[],"eta":"","window":"","order_url":"https://mudpuddle.example/orders/MT-7719","note":"Order #MT-7719 confirmed"},{"ts":[-8,39720,0],"kind":"store","store":"Mudpuddle Trail Shoes","order_id":"MT-7719","status":"cancelled","items":[{"name":"Trail Running Shoes","qty":1,"variant":"Size 10 / Blue","price":"$118.00"}],"total":"","tracking":[],"eta":"","window":"","order_url":"https://mudpuddle.example/orders/MT-7719","note":"Order #MT-7719 has been canceled"},{"ts":[-1,35700,0],"kind":"carrier","carrier":"Kitewing Parcel","status":"shipped","tracking":[{"carrier":"","number":"KWDEMO00000018"}],"eta":4,"window":"","shipper":"WOBBLEPOT POTTERY","note":"Your package is on its way"},{"ts":[0,23400,9300],"kind":"digest","letters":3,"senders":["Public Library","Credit Union","Dentist"],"packages":{"today":[],"soon":["KWDEMO00000012","KWDEMO00000014"],"awaiting":[]}}],"LATER":[{"ts":"now","kind":"store","store":"Lampwick & Kettle","order_id":"LK-20481","status":"delivered","items":[{"name":"Desk Lamp","qty":1,"variant":"Brass","price":"$39.49"},{"name":"USB-C Cable","qty":2,"variant":"6 ft","price":"$10.99"}],"total":"","tracking":[{"carrier":"Kitewing Parcel","number":"KWDEMO00000011"}],"eta":"","window":"","order_url":"https://lampwick.example/orders/LK-20481","note":"A shipment from order #LK-20481 has been delivered"},{"ts":"now","kind":"store","store":"Juniper Garden Supply","order_id":"JG-5520","status":"shipped","items":[{"name":"Raised Bed Kit","qty":1,"variant":"4 ft x 8 ft cedar","price":"$129.00"},{"name":"Tomato Seeds","qty":3,"variant":"Heirloom mix","price":"$4.25"}],"total":"","tracking":[{"carrier":"Kitewing Parcel","number":"KWDEMO00000019"}],"eta":4,"window":"","order_url":"https://junipergarden.example/orders/JG-5520","note":"A shipment from order #JG-5520 is on the way"},{"ts":"now","kind":"carrier","carrier":"Kitewing Parcel","status":"out_for_delivery","tracking":[{"carrier":"","number":"KWDEMO00000016"}],"eta":0,"window":"{by}","shipper":"","note":"Your package is out for delivery"}]};
/* Stands in for the server, so the same page runs with none. build.py puts the data above this file and the app's own script below it.
   It is spark_orders/store.py and the matching parts of server.py and web.py, function for function, on a list in memory instead of SQLite.
   The made-up emails of spark_orders/demo.py come in as build.py read them, with their dates counted from now. Nothing is stored and nothing is sent.
   tests/test_web_demo.py asks this and the real demo server the same questions at the same moments and compares every answer. */
const DEMO = (() => {
  const D = DEMO_DATA, now = () => Date.now() / 1000, two = n => String(n).padStart(2, '0');

  /* ---- demo.py and parsers.py: the facts in an email. Dates are so many days from `t`; times are a day and a time on its clock ---- */
  const shifted = (t, seconds) => new Date(t.getFullYear(), t.getMonth(), t.getDate(), t.getHours(), t.getMinutes(), t.getSeconds() + seconds, t.getMilliseconds());
  const date = t => `${t.getFullYear()}-${two(t.getMonth() + 1)}-${two(t.getDate())}`;
  function fact(f, t) {
    const day = n => new Date(t.getFullYear(), t.getMonth(), t.getDate() + n, 12);
    const words = s => s.replace(/\{(-?\d+)\}/, (_, n) => `${D.DAYS[day(+n).getDay()]}, ${D.MONTHS[day(+n).getMonth()]} ${day(+n).getDate()}`);
    const due = f.ts === 'now' ? t : new Date(t.getFullYear(), t.getMonth(), t.getDate() + f.ts[0], 0, 0, f.ts[1]), came = f.ts === 'now' || due < t ? due : shifted(t, -f.ts[2]);
    const by = D.BY.find(([hour]) => t.getHours() < hour)?.[1] ?? '';
    return { ...f, ts: Math.floor(came / 1000), ...(f.kind === 'digest' ? {} : { note: words(f.note), eta: f.eta === '' ? '' : date(day(f.eta)), window: f.window === '{by}' ? by : f.window }) };
  }

  /* ---- store.py ---- */
  const RANK = { '': 0, confirmed: 1, shipped: 2, out_for_delivery: 3, delivered: 4 }, OVER = ['delivered', 'cancelled'];
  const NEWS = ['cancelled', 'delivered', 'out_for_delivery', 'delayed', 'shipped', 'confirmed'], STALE_DAYS = 14;
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 40), copy = x => JSON.parse(JSON.stringify(x));
  const name = s => s.toLowerCase().replace(/[a-z]+/g, w => w[0].toUpperCase() + w.slice(1)), today = ts => date(new Date(ts * 1000));
  const first = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  function forward(old, next) {
    if (!next || OVER.includes(old)) return old;
    if (next === 'cancelled' || next === 'delayed') return next;
    if (old === 'delayed') return RANK[next] >= 3 ? next : old;
    return RANK[next] > (RANK[old] ?? 0) ? next : old;
  }
  function merge(old, more) {
    if (!old.length) return copy(more);
    for (const n of more) { const o = old.find(i => slug(i.name) === slug(n.name)); if (o) for (const k of ['price', 'variant']) if (n[k] && !o[k]) o[k] = n[k]; }
    return old;
  }

  class Book {
    orders = new Map(); boxes = new Map(); events = []; told = []; digest = null;

    add(f) {
      const before = this.stand();
      this[f.kind === 'digest' ? 'digestMail' : f.kind](f);
      this.news(before, this.stand(), f.ts);
    }
    stand() {
      return [new Map([...this.boxes.values()].map(b => [b.key, [b.order_key, b.status || 'confirmed']])), new Map([...this.orders.values()].filter(o => !o.hidden).map(o => [o.key, o.status]))];
    }
    news(before, after, ts) {
      const moved = [...after[0]].filter(([k, x]) => String(x) !== String(before[0].get(k))).map(([k, x]) => x[0] || k);
      const keys = new Set([...moved, ...[...after[1]].filter(([k, s]) => s !== before[1].get(k)).map(([k]) => k)]);
      for (const key of [...keys].sort(first)) {
        const mine = [...after[0]].filter(([k, [order]]) => (order || k) === key).map(([k]) => k);
        if (!after[1].has(key) && String(mine) !== key) continue;                        // a hidden order
        const was = this.tally([...before[0]].filter(([k, [order]]) => order === key || mine.includes(k) && !order).map(([, x]) => x[1]), before[1].get(key));
        const is = this.tally(mine.map(k => after[0].get(k)[1]), after[1].get(key)), n = (t, s) => t[s] ?? 0;
        const to = NEWS.find(s => n(is, s) > n(was, s));
        if (!to) continue;
        const gone = [...NEWS].reverse().find(s => n(was, s) > n(is, s)) ?? '';
        const hit = mine.filter(k => after[0].get(k)[1] === to && before[0].get(k)?.[1] !== to);
        this.alert(key, ts, gone, to, hit.length ? hit : mine, is);
      }
    }
    tally(boxes, order) {
      if (OVER.includes(order)) boxes = Array(Math.max(1, boxes.length)).fill(order);
      else if (order !== undefined && !boxes.length) boxes = [order || 'confirmed'];
      const t = {}; for (const s of boxes) t[s] = (t[s] ?? 0) + 1; return t;
    }
    alert(key, ts, was, to, hit, tally) {
      const o = this.orders.get(key), bs = hit.map(k => this.boxes.get(k)), day = today(ts);
      let items = bs.flatMap(b => b.items.map(i => i.name)); if (!items.length) items = (o?.items ?? []).map(i => i.name);
      const store = o ? o.store : name(bs[0].shipper) || bs[0].carrier || 'Package';
      const title = items.length ? items[0] + (items.length > 1 ? ` + ${items.length - 1} more` : '') : store;
      const next = OVER.includes(to) ? [] : bs.filter(b => b.eta >= day).sort((a, b) => first(a.eta, b.eta) || first(a.window, b.window));
      this.told.push({ id: this.told.length + 1, key, ts, title, store, order_id: o ? o.order_id : '', count: tally[to] ?? 0,
        boxes: Object.values(tally).reduce((a, b) => a + b, 0) - (to !== 'cancelled' ? tally.cancelled ?? 0 : 0), eta: next[0]?.eta ?? '', window: next[0]?.window ?? '', from: was, to });
    }
    alerts(limit) {
      const path = {}, rows = this.told.filter(a => !this.orders.get(a.key)?.hidden).sort((a, b) => a.ts - b.ts || a.id - b.id);
      return rows.map(a => { const steps = path[a.key] ??= []; if (steps.at(-1) !== a.to) steps.push(a.to); return { ...a, path: [...steps] }; }).reverse().slice(0, limit);
    }
    event(order_key, box_key, ts, status, note) { this.events.push({ id: this.events.length, order_key, box_key, ts, status, note }); }

    order(f) {
      const key = slug(f.store) + ':' + f.order_id.toUpperCase();
      if (!this.orders.has(key)) this.orders.set(key, { key, store: f.store, order_id: f.order_id, placed: f.ts, total: '', url: '', items: [], status: '', status_ts: 0, hidden: false });
      const r = this.orders.get(key), next = forward(r.status, f.status);
      if (next !== r.status) this.event(key, null, f.ts, next, f.note);
      Object.assign(r, { placed: Math.min(r.placed, f.ts), total: r.total || f.total, url: r.url || f.order_url, items: merge(r.items, f.items), status: next, status_ts: Math.max(r.status_ts, f.ts) });
      return key;
    }
    box(key, f, { order = null, carrier = '', tracking = '', status = f.status, eta = f.eta, shipper = '' } = {}) {
      if (!this.boxes.has(key)) this.boxes.set(key, { key, order_key: order, carrier: '', tracking: '', status: '', status_ts: 0, eta: '', window: '', url: '', items: [], shipper: '' });
      const r = this.boxes.get(key), next = forward(r.status, status), newest = f.ts >= r.status_ts;
      if (next !== r.status && next !== 'confirmed') this.event(order || r.order_key, key, f.ts, next, f.note);
      Object.assign(r, { carrier: r.carrier || carrier, tracking: r.tracking || tracking, shipper: r.shipper || shipper, status: next, status_ts: Math.max(r.status_ts, f.ts) }, eta && newest ? { eta, window: f.window } : {});
    }
    store(f) {
      const key = this.order(f), moving = f.status !== 'confirmed' ? f.status : '', mine = [...this.boxes.values()].filter(b => b.order_key === key);
      for (const t of f.tracking) this.box('trk:' + t.number, f, { order: key, carrier: t.carrier, tracking: t.number, status: moving || 'shipped' });
      if (f.tracking.length) this.boxes.delete('eta:' + key);                            // the real tracking number replaces the stand-in
      else if (f.eta && !mine.length) this.box('eta:' + key, f, { order: key });
    }
    carrier(f) { const t = f.tracking[0]; this.box('trk:' + t.number, f, { carrier: t.carrier || f.carrier, tracking: t.number, status: f.status || 'shipped', shipper: f.shipper }); }
    digestMail(f) {
      this.digest = { ts: f.ts, letters: f.letters, senders: f.senders, packages: f.packages };
    }
    mark(key, what) {
      const o = this.orders.get(key), b = this.boxes.get(key), at = now(), done = x => Object.assign(x, { status: 'delivered', status_ts: at });
      if (what === 'hide') { if (o) o.hidden = true; return !!o; }
      if (o) { done(o); for (const x of this.boxes.values()) if (x.order_key === key && !OVER.includes(x.status)) done(x); this.event(key, null, at, 'delivered', 'Marked by you'); return true; }
      if (!b || b.order_key) return false;
      done(b); this.event(null, key, at, 'delivered', 'Marked by you'); return true;
    }

    view() {
      const at = now(), day = today(at), events = [...this.events].sort((a, b) => a.ts - b.ts || a.id - b.id), by = {}, loose = [], out = [];
      for (const x of this.boxes.values()) {
        const b = { ...x, items: copy(x.items) };
        b.status = b.status === 'out_for_delivery' && at - b.status_ts > 36 * 3600 ? 'probably_delivered' : b.status || 'confirmed';
        if (b.eta < day && !['delivered', 'probably_delivered'].includes(b.status)) b.eta = b.window = '';
        if (b.status === 'out_for_delivery' && !b.eta) b.eta = day;
        b.order_key ? (by[b.order_key] ??= []).push(b) : loose.push(b);
      }
      for (const o of this.orders.values()) if (!o.hidden) out.push(this.shape(o, copy(o.items), by[o.key] ?? [], events.filter(e => e.order_key === o.key), at));
      for (const b of loose) out.push(this.shape({ key: b.key, store: name(b.shipper) || b.carrier || 'Package', order_id: '', placed: b.status_ts, total: '', url: '', status: b.status, status_ts: b.status_ts },
        b.items, [b], events.filter(e => e.box_key === b.key), at));
      return { now: at, today: day, orders: out.sort((a, b) => b.placed - a.placed), digest: this.digest };
    }
    shape(o, items, boxes, events, at) {
      const st = boxes.map(b => b.status).filter(s => s !== 'cancelled'), got = s => s === 'delivered' || s === 'probably_delivered'; let word;
      if (o.status === 'cancelled' || boxes.length && !st.length) word = 'cancelled';
      else if (!st.length) word = o.status || 'confirmed';
      else if (st.every(s => s === 'delivered') || o.status === 'delivered') word = 'delivered';
      else if (st.every(got)) word = 'probably_delivered';
      else {
        const going = st.filter(s => !got(s));
        word = going.includes('delayed') ? 'delayed' : going.reduce((a, b) => RANK[b] > RANK[a] ? b : a);
        if (word === 'confirmed' && going.length < st.length) word = 'shipped';
      }
      const last = Math.max(o.status_ts, ...boxes.map(b => b.status_ts)), etas = boxes.filter(b => b.eta && !got(b.status) && b.status !== 'cancelled').map(b => b.eta).sort();
      if (['confirmed', 'shipped', 'delayed'].includes(word) && at - last > STALE_DAYS * 86400 && !etas.length) word = 'quiet';
      const lead = etas.length ? boxes.find(b => b.eta === etas[0]) : null, once = [];
      for (const { ts, status, note } of events) { const x = once.at(-1); if (!x || x.ts !== ts || x.status !== status || x.note !== note) once.push({ ts, status, note }); }
      return { key: o.key, store: o.store, order_id: o.order_id, placed: o.placed, total: o.total, url: o.url, items: items.length ? items : boxes.flatMap(b => b.items),
        boxes: boxes.map(({ key, carrier, tracking, status, status_ts, eta, window, url, items }) => ({ key, carrier, tracking, status, status_ts, eta, window, url, items })),
        status: word, last, eta: etas[0] ?? '', window: lead ? lead.window : '', events: once };
    }
  }

  /* ---- server.py and web.py ---- */
  const born = new Date(), book = new Book(), later = [...D.LATER];
  for (const f of D.THERE.map(f => fact(f, born)).sort((a, b) => a.ts - b.ts)) book.add(f);
  const view = () => ({ ...book.view(), demo: true, waiting: later.length, unreadable: 0, mailboxes: [], checking: false, alert_error: '' });
  const routes = {
    'GET /api/orders': view,
    'GET /api/alerts': arg => {
      const n = arg('limit') ?? '100', limit = /^\s*[+-]?\d+(_\d+)*\s*$/.test(n) ? Number(n.replaceAll('_', '')) : 0;
      if (limit < 1) throw [400, 'limit has to be a number above 0'];
      return { alerts: book.alerts(limit), hooks: { command: false, webhook: false, error: '' } };
    },
    'POST /api/check': () => { if (later.length) book.add(fact(later.shift(), new Date())); return view(); },
    'POST /api/mark': (_, { what, key }) => {
      if (!['hide', 'delivered'].includes(what) || typeof key !== 'string') throw [400, 'nothing to do'];
      if (!book.mark(key, what)) throw [404, 'that order is gone'];
      return view();
    },
  };
  async function ask(what, body) {
    const [, where, query = ''] = /^([^?#]*)(?:\?([^#]*))?/.exec(what), q = new URLSearchParams(query);
    let path; try { path = decodeURIComponent('/' + where); } catch { path = ''; }
    const answer = (status, data) => ({ status, ok: status === 200, json: async () => data }), route = (body ? 'POST ' : 'GET ') + path;
    if (!Object.hasOwn(routes, route)) return answer(404, { error: 'not found' });
    try { return answer(200, copy(routes[route](k => q.getAll(k).find(v => v !== ''), body))); } catch (e) { if (!Array.isArray(e)) throw e; return answer(e[0], { error: e[1] }); }      // an empty one doesn't count, as in Python
  }

  /* a tab that comes back on another day starts again, so "today" is always today */
  const fresh = () => { if (date(new Date()) !== date(born)) location.reload(); };
  return { ask, fresh };
})();
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ICON = {
  box: 'M12 3 20 7.5v9L12 21l-8-4.5v-9ZM4 7.5l8 4.5 8-4.5M12 12v9', shirt: 'M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3c-1 2-7 2-8 0Z',
  shoe: 'M3 8c2 1 4 0 5-2l5 6c2 1.5 8 1 8 5v1H3ZM3 15h18M10 9l1.5-1M12 11.5l1.5-1', book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3ZM5 17a3 3 0 0 1 3-3h11M9 8h6',
  kettle: 'M8 9h8l2 11H6ZM8.5 9a3.5 3.5 0 0 1 7 0M17 12.5l3.5-2M12 5.5V4',
  cup: 'M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5ZM16 11h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3', phones: 'M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H5a1 1 0 0 1-1-1ZM20 14h-3v6h2a1 1 0 0 0 1-1Z',
  leaf: 'M12 21v-9M12 14C6 14 4 10 4 6c5 0 8 2 8 8ZM12 12c0-5 3-8 8-8 0 5-3 8-8 8Z', camera: 'M4 7h4l1.5-2h5L16 7h4v12H4ZM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  lamp: 'M8 4h8l3 8H5ZM12 12v8M8 20h8', plug: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0ZM12 17v4', paw: 'M12 12c-3 0-5 3-5 5s2 3 5 2c3 1 5 0 5-2s-2-5-5-5ZM6 9.5v1M10 6v1M14 6v1M18 9.5v1',
  home: 'M4 11 12 4l8 7M6 10v10h12V10M10 20v-5h4v5', tool: 'M14 6a4 4 0 0 1 5-2l-2.5 2.5 1 1L20 5a4 4 0 0 1-5 5L8 18a2 2 0 0 1-3-3l8-7Z', letter: 'M3 6h18v12H3ZM3 7l9 7 9-7',
};
const KIND = [['shoe', /shoe|sneaker|boot|sandal/], ['shirt', /shirt|hoodie|jacket|sock|pants|jean|dress|hat|apparel|clothing/], ['book', /book|atlas|novel|paperback|hardcover/],
  ['kettle', /kettle/], ['cup', /coffee|tea\b|mug|cup|bottle|filter/], ['phones', /headphone|earbud|speaker|audio|microphone/], ['camera', /camera|lens|photo/], ['leaf', /seed|plant|garden|bed kit|soil/],
  ['lamp', /lamp|light|bulb/], ['plug', /cable|charger|usb|adapter|battery|electronic|computer|board|module/], ['paw', /\b(dog|cat|pet)\b/], ['tool', /tool|screw|drill|wrench|filament|nozzle/],
  ['home', /furniture|kitchen|home|chair|table|shelf|bedding/]];
const svg = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
const kind = o => { const t = o.items.map(i => i.name).join(' ').toLowerCase(); return (KIND.find(([, rx]) => rx.test(t)) || ['box'])[0]; };

const WORD = { confirmed: ['Ordered', 'plain'], shipped: ['On the way', ''], out_for_delivery: ['Out for delivery', 'live'], delivered: ['Delivered', 'ok'],
  probably_delivered: ['Probably delivered', 'ok'], delayed: ['Delayed', 'warn'], cancelled: ['Canceled', 'plain'], quiet: ['No news lately', 'plain'] };
const pill = s => `<span class="pill ${WORD[s][1]}">${WORD[s][0]}</span>`;
const DONE = ['delivered', 'probably_delivered', 'cancelled', 'quiet'];
const noon = iso => new Date(iso + 'T12:00');
const iso = ts => { const d = new Date(ts * 1000); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const away = day => Math.round((noon(day) - noon(data.today)) / 864e5);
const fmt = (day, o) => noon(day).toLocaleDateString('en-US', o);
const dayName = day => { const n = away(day); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : fmt(day, n > 1 && n < 7 ? { weekday: 'long' } : { weekday: 'short', month: 'short', day: 'numeric' }); };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const count = o => o.items.reduce((n, i) => n + (i.qty || 1), 0);
const title = o => o.items.length ? o.items[0].name + (o.items.length > 1 ? ` + ${o.items.length - 1} more` : '') : o.order_id ? 'Order ' + o.order_id : 'Package';

let data, alerts, tab = 'coming', open = null;

async function ask(path, body) {
  const r = await DEMO.ask(path, body);
  const j = await r.json();
  if (!r.ok) throw new Error(j.error);
  return j;
}
let hush;
function toast(t) { $('#toast').textContent = t; $('#toast').classList.add('on'); clearTimeout(hush); hush = setTimeout(() => $('#toast').classList.remove('on'), 3200); }

function card(o) {
  const from = [o.items.length ? o.store : '', o.boxes.length > 1 ? plural(o.boxes.length, 'box').replace('boxs', 'boxes') : o.items.length === 1 && count(o) > 1 ? plural(count(o), 'item') : ''].filter(Boolean).join(' · ');
  const name = o.items.length ? title(o) : o.store;
  return `<button class="card ${o.status === 'cancelled' ? 'gone' : ''}" data-key="${esc(o.key)}" aria-current="${o.key === open}"><span class="pic">${svg(kind(o))}</span>
    <span class="words"><span class="t">${esc(name.replace(/ \+ (\d+) more$/, ' +\u00a0$1\u00a0more'))}</span><span class="sub"><span class="s">${esc(from || (o.boxes[0]?.carrier ? 'Package by ' + o.boxes[0].carrier : 'Order ' + o.order_id))}</span>
    <span class="side">${pill(o.status)}${o.window ? `<span class="when num">${esc(o.window)}</span>` : ''}</span></span></span></button>`;
}
const stop = (name, sub, list, cls = '') => `<section class="day ${cls}"><h2>${name}${sub ? `<span>${sub}</span>` : ''}</h2>${list.map(card).join('')}</section>`;

/* what came today stays under Today, so a delivery doesn't just vanish from the list */
const cameToday = o => o.status === 'delivered' && iso(o.last) === data.today;
function coming(list) {
  const days = {}, later = [], ordered = [];
  for (const o of list) o.eta ? (days[o.eta] ??= []).push(o) : (o.status === 'confirmed' ? ordered : later).push(o);
  const came = data.orders.filter(cameToday);
  if (came.length) (days[data.today] ??= []).push(...came);
  let h = Object.keys(days).sort().map(d => stop(dayName(d), fmt(d, { month: 'long', day: 'numeric' }), days[d], away(d) === 0 ? 'today' : '')).join('');
  if (later.length) h += stop('On the way', 'no date yet', later);
  if (ordered.length) h += stop('Ordered', 'not shipped yet', ordered);
  return h || `<div class="glass empty"><b>Nothing on the way</b>New orders show up here when their email arrives.</div>`;
}
function done(list) {
  const days = {};
  for (const o of list) (days[iso(o.last)] ??= []).push(o);
  return Object.keys(days).sort().reverse().map(d => stop(dayName(d), '', days[d])).join('') || `<div class="glass empty"><b>Nothing delivered yet</b></div>`;
}
function mail(d) {
  if (!d) return `<div class="glass empty"><b>No mail report</b>If you use USPS Informed Delivery, its morning email shows up here.</div>`;
  const known = {}; for (const o of data.orders) for (const b of o.boxes) if (b.tracking) known[b.tracking] = o;
  const pk = [['today', 'Expected today'], ['soon', 'In 1 to 2 days'], ['awaiting', 'Label made']].flatMap(([k, w]) => d.packages[k].map(n => [n, w]));
  return `<div class="glass digest"><div class="row"><span class="num">${d.letters}</span><div class="grow"><b>${d.letters === 1 ? 'letter' : 'letters'}</b><p class="dim">Post office report from ${dayName(iso(d.ts)).replace(/^(Today|Yesterday)$/, x => x.toLowerCase())}</p></div><span class="pic">${svg('letter')}</span></div>
    ${d.senders.length ? `<ul>${d.senders.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}</div>
    ${pk.length ? `<div class="glass digest"><b>Packages the post office knows about</b><ul>${pk.map(([n, w]) => [n, DONE.includes(known[n]?.status) ? WORD[known[n].status][0] : w]).map(([n, w]) => `<li><div class="row"><span class="grow ell">${esc(known[n] ? (known[n].items.length ? title(known[n]) : known[n].store) : n)}</span><span class="dim">${w}</span></div></li>`).join('')}</ul></div>` : ''}`;
}

function news(a) {
  const newest = {}, days = {};
  for (const x of a.alerts) if (!newest[x.key]) { newest[x.key] = x; (days[iso(x.ts)] ??= []).push(x); }
  const row = x => `<button class="card news" data-key="${esc(x.key)}" aria-current="${x.key === open}"><span class="pic">${svg(kind({ store: x.store, items: [{ name: x.title }] }))}</span>
    <span class="words"><span class="t">${esc(x.title)}</span><span class="s">${esc([x.store !== x.title ? x.store : '', x.boxes > 1 ? `${x.count} of ${x.boxes} boxes` : ''].filter(Boolean).join(' · '))}</span>
    <span class="way">${x.path.map((s, i) => `<span class="${i === x.path.length - 1 ? 'now ' + WORD[s][1] : ''}">${WORD[s][0]}</span>`).join('<i>→</i>')}</span></span>
    <span class="side"><span class="when num">${new Date(x.ts * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span></span></button>`;
  const on = [a.hooks.command && 'your command', a.hooks.webhook && 'your webhook'].filter(Boolean).join(' and ');
  return `<p class="dim told">${on ? `New ones also go to ${on}.` : 'Shown on this page only. The real app can also tell a program or device in your home. It sends nothing to your phone.'}</p>`
    + (Object.keys(days).sort().reverse().map(d => `<section class="day"><h2>${dayName(d)}</h2>${days[d].map(row).join('')}</section>`).join('') || `<div class="glass empty"><b>No changes yet</b>When a delivery moves, it shows up here.</div>`);
}

function detail(o) {
  const step = { confirmed: 1, shipped: 2, delayed: 2, quiet: o.boxes.length ? 2 : 1, out_for_delivery: 3, probably_delivered: 4, delivered: 4, cancelled: 0 }[o.status];
  const head = o.status === 'cancelled' ? 'Canceled' : o.status === 'delivered' ? 'Delivered ' + dayName(iso(o.last)).replace(/^(Today|Yesterday)$/, x => x.toLowerCase()) : o.status === 'probably_delivered' ? 'Probably delivered'
    : o.status === 'delayed' ? 'Delayed' : o.eta ? 'Arriving ' + dayName(o.eta).replace(/^(Today|Tomorrow)$/, x => x.toLowerCase()) : o.status === 'confirmed' ? 'Not shipped yet' : o.status === 'quiet' ? 'No news lately' : 'No date yet';
  const note = o.status === 'delayed' ? (o.eta ? `Newest date in the emails: ${dayName(o.eta)}, ${fmt(o.eta, { month: 'long', day: 'numeric' })}` : 'The emails give no new date.') : o.window || { probably_delivered: 'It was out for delivery and the last scan never came.', quiet: 'No email about this order for two weeks.' }[o.status] || (o.eta ? fmt(o.eta, { month: 'long', day: 'numeric' }) : '');
  const boxes = o.boxes.filter(b => b.carrier || b.tracking);
  return `<div class="top"><span class="pic">${svg(kind(o))}</span><div class="grow"><h3>${esc(o.store)}</h3><p class="dim">${o.order_id ? 'Order ' + esc(o.order_id) : 'Tracked package'}</p></div>
      <button class="round" data-do="close" aria-label="Close"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <p class="big">${head}</p><p class="dim">${esc(note)}</p>
    ${step ? `<div class="steps ${o.status === 'delayed' ? 'late' : ''}">${['Ordered', o.status === 'delayed' && !o.events.some(e => e.status === 'shipped') ? 'Delayed' : 'Shipped', 'Out', 'Delivered'].map((w, i) => `<span class="${i < step ? 'on' : ''}">${w}</span>`).join('')}</div>` : ''}
    ${o.items.length ? `<h4 class="h">Items</h4>${o.items.map(i => `<div class="line"><span class="grow">${esc(i.name)}${i.variant ? `<small>${esc(i.variant)}</small>` : ''}</span><span class="num">${i.qty > 1 ? `<span class="dim">${i.qty} × </span>` : ''}${esc(i.price || '')}</span></div>`).join('')}` : ''}
    ${o.total ? `<div class="line"><b class="grow">Total</b><b class="num">${esc(o.total)}</b></div>` : ''}
    ${boxes.length ? `<h4 class="h">${boxes.length > 1 ? 'Packages' : 'Package'}</h4>${boxes.map(b => `<div class="box"><div class="row" style="margin:0"><b class="grow">${esc(b.carrier || 'Package')}</b>${boxes.length > 1 ? pill(b.status) : ''}</div>
      ${b.tracking ? `<p class="n num">${esc(b.tracking)}</p>` : ''}${boxes.length > 1 && b.items.length ? `<p class="n">${b.items.map(i => esc(i.name)).join(', ')}</p>` : ''}
      ${b.tracking || b.url ? `<div class="row">${b.tracking ? `<button data-copy="${esc(b.tracking)}">Copy number</button>` : ''}${/^https:/.test(b.url) ? `<a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(b.url)}">Open tracking</a>` : ''}</div>` : ''}</div>`).join('')}` : ''}
    <h4 class="h">Updates</h4>${[...o.events].reverse().map(e => `<div class="ev"><span class="dim num">${new Date(e.ts * 1000).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span><span>${WORD[e.status]?.[0] || e.status}<small>${esc(e.note)}</small></span></div>`).join('') || '<p class="dim">None yet.</p>'}
    <div class="acts">${['delivered', 'cancelled'].includes(o.status) ? '' : '<button data-do="delivered">Mark delivered</button>'}${o.order_id ? '<button data-do="hide">Hide</button>' : ''}</div>`;
}

/* writes a part of the page anew only if it changed, and leaves the keyboard on the button it was on */
const same = b => b && (b.dataset.key ?? b.dataset.do ?? b.dataset.copy);
function write(el, html) {
  if (el.now === html) return;
  const at = el.contains(document.activeElement) ? same(document.activeElement) : null;
  el.innerHTML = el.now = html;
  if (at) ([...el.querySelectorAll('button')].find(b => same(b) === at) ?? el).focus({ preventScroll: true });
}
function draw() {
  const on = data.orders.filter(o => !DONE.includes(o.status)), off = data.orders.filter(o => DONE.includes(o.status));
  const today = on.filter(o => o.eta === data.today).length, late = on.filter(o => o.status === 'delayed').length, came = off.filter(cameToday).length;
  $('#sum').innerHTML = on.length || came ? [today ? `<b>${today} arriving today</b>` : came ? `<b>${came} arrived today</b>` : 'Nothing due today', late ? `<b class="late">${late} delayed</b>` : ''].filter(Boolean).join('<span class="dot"> · </span>') : 'Nothing on the way';
  const n = { coming: on.length, done: off.length, mail: data.digest?.letters || '', alerts: '' };
  for (const b of document.querySelectorAll('#tabs button')) { b.setAttribute('aria-selected', b.dataset.tab === tab); b.querySelector('b').textContent = n[b.dataset.tab]; }
  const o = data.orders.find(x => x.key === open);
  if (!o) open = null;
  write($('#list'), tab === 'coming' ? coming(on) : tab === 'done' ? done(off) : tab === 'mail' ? mail(data.digest) : news(alerts));
  $('#detail').hidden = !o; $('main').classList.toggle('open', !!o); document.body.classList.toggle('open', !!o);
  write($('#detail'), o ? detail(o) : '');
  const over = !!o && !wide();                                                                                  // on a phone the order lies over the page, so the keyboard stays in it
  for (const e of document.querySelectorAll('body > :not(main, #toast, script, .demobar), #list')) e.inert = over;
  over ? $('#detail').setAttribute('role', 'dialog') : $('#detail').removeAttribute('role');
  const boxes = data.mailboxes, bad = boxes.filter(b => b.error);
  const last = Math.max(0, ...boxes.map(b => b.checked));
  $('#source').hidden = !(data.demo || last || data.checking);
  $('#source').textContent = data.demo ? 'Demo inbox' : data.checking ? 'Reading mail…' : 'Checked ' + new Date(last * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const trouble = [...bad.map(b => `${b.name}: ${b.error}`), data.alert_error].filter(Boolean).join(' ');
  $('#trouble').hidden = !trouble;
  $('#trouble').textContent = trouble;
  $('#check').hidden = !data.demo && !boxes.length;
}
async function load(path = 'api/orders', body) { data = await ask(path, body); alerts = await ask('api/alerts'); draw(); return data; }
const wide = () => matchMedia('(min-width: 861px)').matches;

/* every tab and every order has its own address, #done or #coming/cedarpinecoffee:CP2041, so Back, a refresh and a link keep your place */
function here() {
  const [, t, key] = /^#(\w+)(?:\/(.+))?$/.exec(location.hash) ?? [];
  const known = [...$('#tabs').children].some(b => b.dataset.tab === t);
  try { return { tab: known ? t : 'coming', key: known && key ? decodeURIComponent(key) : null }; } catch { return { tab: t, key: null }; }
}
function go() {
  const was = open, at = here(); tab = at.tab; open = at.key;
  if (!data) return;
  if (open && !data.orders.some(o => o.key === open)) { history.replaceState(null, '', '#' + tab); toast('That order is not here'); }
  draw(); if (open !== was) moved(was);
}
/* the keyboard goes along: into an order that opens, back to its line in the list when it closes */
function moved(was) {
  $('#detail').scrollTop = 0;
  if (open) $('#detail').focus({ preventScroll: true });
  else if (was) [...document.querySelectorAll('.card')].find(b => b.dataset.key === was)?.focus({ preventScroll: true });
}
function show(key) {
  const to = `#${tab}/${encodeURIComponent(key)}`, was = open;
  if (here().key) history.replaceState(history.state, '', to); else history.pushState({ inside: true }, '', to);      // Back always leads to the list
  open = key; draw(); moved(was);
}
function close() {
  if (history.state?.inside) return history.back();
  const was = open; if (here().key) history.replaceState(null, '', '#' + tab);
  open = null; draw(); moved(was);
}
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.tab === tab && !here().key) return; history.pushState(null, '', '#' + b.dataset.tab); go(); };
addEventListener('popstate', go); tab = here().tab;
$('#list').onclick = e => { const b = e.target.closest('.card'); if (b) open === b.dataset.key && wide() ? close() : show(b.dataset.key); };
$('#check').onclick = async () => {
  const had = data.waiting, last = alerts.alerts[0]?.id;
  try {
    await load('api/check', {});
    const a = alerts.alerts[0];
    if (data.demo) toast(!had ? 'No more demo mail. Refresh the page to start again.' : a && a.id !== last ? `${a.title}: ${WORD[a.to][0].toLowerCase()}` : 'A new email came in');
    for (let i = 0; data.checking && i < 300; i++) { await new Promise(r => setTimeout(r, 1000)); await load(); }
  } catch (x) { toast(x.message); }
};
$('#detail').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.copy) {
    try { await navigator.clipboard.writeText(b.dataset.copy); toast('Tracking number copied'); } catch { toast('Copying needs localhost or https'); }
  } else if (b.dataset.do === 'close') close();
  else if (b.dataset.do) try { await load('api/mark', { key: open, what: b.dataset.do }); if (!open) { close(); ($('.card') ?? $('#check')).focus({ preventScroll: true }); } toast(b.dataset.do === 'hide' ? 'Hidden' : 'Marked delivered'); } catch (x) { toast(x.message); }
};
document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) close(); });
document.addEventListener('click', e => { if (e.target === document.body && open && !wide()) close(); });
matchMedia('(min-width: 861px)').addEventListener('change', () => { if (data) draw(); });

load().then(() => { if (here().key) go(); else if (wide() && tab === 'coming') { open = data.orders.filter(o => !DONE.includes(o.status)).sort((a, b) => (a.eta || '9').localeCompare(b.eta || '9'))[0]?.key || null; draw(); } }).catch(x => toast(x.message));
setInterval(() => { if (!document.hidden) load().catch(() => {}); }, 60000);
for (const e of ['visibilitychange', 'pageshow']) addEventListener(e, () => { if (!document.hidden) DEMO.fresh(); }, true);
const how = () => $('.after').scrollIntoView();
$('.demobar').onclick = () => { if (open && !wide()) close(); setTimeout(() => { if (location.hash !== '#how') history.pushState(null, '', '#how'); how(); }, 150); };      // Back returns to the orders
addEventListener('load', () => { if (location.hash === '#how') setTimeout(how, 300); });
