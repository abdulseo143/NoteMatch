// NoteMatch: storage, stores, longevity maths, share files and the internet lookup.
(function (root) {
  const N = (root.NM = root.NM || {});
  N.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  N.DEFAULTS = { country: 'AE', noteLang: 'en' };

  N.load = async () => {
    const d = await chrome.storage.local.get(['perfumes', 'pairs', 'settings']);
    return { perfumes: d.perfumes || [], pairs: d.pairs || [], settings: Object.assign({}, N.DEFAULTS, d.settings) };
  };
  N.save = (patch) => chrome.storage.local.set(patch);

  // ---- stores: each opens its own search page ----
  const own = ['Prima Chic (our store)', 'https://primachic.com/search?q={q}'];
  const google = ['Google Shopping', 'https://www.google.com/search?tbm=shop&q={q}'];
  const s = (cc) => ['Sephora', 'https://www.sephora.me/' + cc + '-en/search?q={q}'];
  const nam = (c) => ['Namshi', 'https://www.namshi.com/' + c + '-en/search?q={q}'];
  N.COUNTRIES = {
    AE: { name: 'UAE', cur: 'AED', stores: [['Amazon', 'https://www.amazon.ae/s?k={q}'], ['Noon', 'https://www.noon.com/uae-en/search/?q={q}'], google, s('ae'), ['Faces', 'https://www.faces.ae/en/search?q={q}'], nam('uae'), own] },
    SA: { name: 'Saudi Arabia', cur: 'SAR', stores: [['Amazon', 'https://www.amazon.sa/s?k={q}'], ['Noon', 'https://www.noon.com/saudi-en/search/?q={q}'], google, s('sa'), ['Faces', 'https://www.faces.sa/en/search?q={q}'], nam('saudi'), own] },
    KW: { name: 'Kuwait', cur: 'KWD', stores: [['Amazon', 'https://www.amazon.ae/s?k={q}'], google, s('kw'), nam('kuwait'), ['Xcite', 'https://www.xcite.com/search?q={q}'], own] },
    QA: { name: 'Qatar', cur: 'QAR', stores: [['Amazon', 'https://www.amazon.ae/s?k={q}'], google, s('qa'), nam('qatar'), own] },
    GL: { name: 'Other / global', cur: 'USD', stores: [['Amazon', 'https://www.amazon.com/s?k={q}'], google, ['Sephora', 'https://www.sephora.com/search?keyword={q}'], ['FragranceX', 'https://www.fragrancex.com/search/search_results?stext={q}'], ['Jomashop', 'https://www.jomashop.com/search?q={q}'], own] },
  };
  N.fullName = (p) => (p.brand && !p.name.toLowerCase().includes(p.brand.toLowerCase()) ? p.brand + ' ' : '') + p.name;
  N.storeLinks = (p, country) => (N.COUNTRIES[country] || N.COUNTRIES.AE).stores.map(([n, u]) => [n, u.replace('{q}', encodeURIComponent(N.fullName(p)))]);

  // ---- longevity ----
  const HOUR = 3600000;
  N.wearHours = (w) => (w.end && w.start ? (w.end - w.start) / HOUR : null);
  N.wearStats = function (p) {
    const done = (p.wears || []).filter((w) => w.end);
    const avg = (l, f) => { const v = l.map(f).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const by = (key) => { const o = {}; done.forEach((w) => { (o[w[key]] = o[w[key]] || []).push(w); }); return Object.entries(o).map(([k, l]) => ({ key: k, n: l.length, h: avg(l, N.wearHours) })); };
    return { n: done.length, avg: avg(done, N.wearHours), strong: avg(done, (w) => (w.close ? (w.close - w.start) / HOUR : null)), surface: by('surface'), weather: by('weather') };
  };
  N.hours = (h) => { if (h == null) return '–'; const m = Math.round(h * 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : ''); };

  // ---- cleaning anything that comes from outside (pages, shared files) ----
  const str = (v, n) => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, n) : '');
  const num = (v, max) => { const n = Number(v); return v !== '' && v != null && isFinite(n) && n > 0 && n <= max ? n : null; };
  const web = (v) => { try { const u = new URL(String(v)); return /^https?:$/.test(u.protocol) ? u.href.slice(0, 600) : ''; } catch (e) { return ''; } };
  N.cleanPerfume = function (o) {
    o = o && typeof o === 'object' ? o : {};
    const notes = {};
    N.TIERS.forEach((t) => { const l = o.notes && Array.isArray(o.notes[t]) ? o.notes[t] : []; notes[t] = Array.from(new Set(l.slice(0, 30).map((x) => str(x, 40)).filter(Boolean))); });
    const now = Date.now();
    const time = (v) => { const n = num(v, now + HOUR * 24); return n && n > 1e12 ? n : null; };
    const wears = (Array.isArray(o.wears) ? o.wears : []).slice(0, 200).map((w) => {
      const start = time(w && w.start); if (!start) return null;
      const end = time(w.end), close = time(w.close);
      return { id: N.uid(), start, close: close && close >= start ? close : null, end: end && end > start ? end : null, surface: w.surface === 'clothes' ? 'clothes' : 'skin', weather: ['hot', 'mild', 'cool'].includes(w.weather) ? w.weather : 'mild' };
    }).filter(Boolean);
    const rating = num(o.rating, 5);
    return { id: N.uid(), name: str(o.name, 160), brand: str(o.brand, 100), conc: str(o.conc, 40), gender: str(o.gender, 12), size: num(o.size, 5000), price: num(o.price, 1e6), cur: str(o.cur, 3).toUpperCase().replace(/[^A-Z]/g, ''),
      url: web(o.url), source: ['page', 'web', 'typed', 'shared'].includes(o.source) ? o.source : 'typed', scento: web(o.scento), notes, rating: rating ? Math.round(rating) : null, comment: str(o.comment, 1000), wears, added: Date.now() };
  };
  const key = (p) => N.fullName(p).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(eau|de|parfum|toilette|edp|edt|perfume|by|for|the)\b|\d+\s*ml\b/g, ' ').replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim().split(' ').sort().join(' ');
  N.same = (a, b) => key(a) !== '' && key(a) === key(b);

  // ---- share file ----
  N.makeShare = (list, pairs, personal) => ({ app: 'notematch', v: 1, exported: new Date().toISOString(),
    perfumes: list.map((p) => { const c = { ref: p.id, name: p.name, brand: p.brand, conc: p.conc, gender: p.gender, size: p.size, price: p.price, cur: p.cur, url: p.url, scento: p.scento, notes: p.notes }; if (personal) Object.assign(c, { rating: p.rating, comment: p.comment, wears: (p.wears || []).map(({ start, close, end, surface, weather }) => ({ start, close, end, surface, weather })) }); return c; }),
    pairs: personal ? pairs.filter((x) => list.some((p) => p.id === x.a) && list.some((p) => p.id === x.b)).map(({ a, b, score, at }) => ({ a, b, score, at })) : [] });
  N.readShare = function (text) {
    if (text.length > 5e6) throw new Error('This file is too large to be a NoteMatch file.');
    let j; try { j = JSON.parse(text); } catch (e) { throw new Error('This is not a NoteMatch file.'); }
    if (!j || j.app !== 'notematch' || !Array.isArray(j.perfumes)) throw new Error('This is not a NoteMatch file.');
    const ids = new Map();
    const perfumes = j.perfumes.slice(0, 2000).map((o) => { const p = N.cleanPerfume(Object.assign({}, o, { source: 'shared' })); if (p.name && o.ref) ids.set(String(o.ref), p.id); return p; }).filter((p) => p.name);
    const pairs = (Array.isArray(j.pairs) ? j.pairs : []).slice(0, 5000).map((x) => ({ a: ids.get(String(x && x.a)), b: ids.get(String(x && x.b)), score: Math.round(num(x && x.score, 10) || 0), at: Date.now() })).filter((x) => x.a && x.b && x.score);
    return { perfumes, pairs };
  };
  // Adds shared perfumes; ones already in the notebook are skipped, never overwritten.
  N.merge = function (mine, minePairs, incoming) {
    const map = new Map(); let added = 0, skipped = 0;
    const perfumes = mine.slice();
    incoming.perfumes.forEach((p) => { const old = perfumes.find((x) => N.same(x, p)); if (old) { map.set(p.id, old.id); skipped++; } else { perfumes.push(p); map.set(p.id, p.id); added++; } });
    const pairs = minePairs.slice();
    incoming.pairs.forEach((x) => { const a = map.get(x.a), b = map.get(x.b); if (a !== b && !pairs.some((y) => (y.a === a && y.b === b) || (y.a === b && y.b === a))) pairs.push(Object.assign({}, x, { a, b })); });
    return { perfumes, pairs, added, skipped };
  };

  const cell = (v) => { let t = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  N.csv = function (list, personal) {
    const head = ['Name', 'Brand', 'Type', 'Size (ml)', 'Price', 'Currency', 'Price per ml', 'Top notes', 'Heart notes', 'Base notes', 'Other notes'].concat(personal ? ['Rating', 'Lasts (hours)', 'Wear tests', 'Comment'] : [], ['Link']);
    const rows = list.map((p) => { const st = N.wearStats(p); return [p.name, p.brand, p.conc, p.size, p.price, p.cur, p.price && p.size ? (p.price / p.size).toFixed(2) : '', p.notes.top.join(', '), p.notes.heart.join(', '), p.notes.base.join(', '), p.notes.other.join(', ')].concat(personal ? [p.rating, st.avg == null ? '' : st.avg.toFixed(1), st.n, p.comment] : [], [p.url]); });
    return '\ufeff' + [head].concat(rows).map((r) => r.map(cell).join(',')).join('\r\n');
  };
  N.asText = (list, personal) => list.map((p) => {
    const l = [N.fullName(p) + (p.conc ? ' (' + p.conc + ')' : '')];
    N.TIERS.forEach((t) => { if (p.notes[t].length) l.push(N.TIER_NAMES[t] + ': ' + p.notes[t].join(', ')); });
    if (p.price) l.push('Price: ' + N.money(p.price, p.cur) + (p.size ? ' for ' + p.size + ' ml' : ''));
    if (personal) { const st = N.wearStats(p); if (st.n) l.push('Lasts about ' + N.hours(st.avg)); if (p.rating) l.push('Rating: ' + p.rating + '/5'); if (p.comment) l.push(p.comment); }
    if (p.url) l.push(p.url);
    return l.join('\n');
  }).join('\n\n');

  // ---- internet lookup: Scento Perfume API. Only the perfume or note names are sent, and answers are remembered for 30 days. ----
  const API = 'https://www.scento.com/api/perfume/v1';
  const disk = typeof chrome !== 'undefined' && chrome.storage ? chrome.storage.local : null; // the website has none, so it remembers only until the tab closes
  const KEEP = 30 * 24 * HOUR, MAX = 300;
  let cache = null, saveT = null;
  async function api(path) {
    if (!cache) cache = (disk && (await disk.get('webCache')).webCache) || {};
    const c = cache[path];
    if (c && Date.now() - c.t < KEEP) return c.d;
    let r;
    try { r = await fetch(API + path, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) }); } catch (e) { throw new Error('Could not reach the perfume database. Check your connection and try again.'); }
    if (r.status === 429) throw new Error('The perfume database is busy. Try again in a minute.');
    if (!r.ok) throw new Error('The perfume database did not answer (' + r.status + '). Try again later.');
    const d = (await r.json()).detail || {};
    cache[path] = { t: Date.now(), d };
    const keys = Object.keys(cache);
    if (keys.length > MAX) keys.sort((a, b) => cache[a].t - cache[b].t).slice(0, keys.length - MAX).forEach((k) => delete cache[k]);
    clearTimeout(saveT); if (disk) saveT = setTimeout(() => disk.set({ webCache: cache }), 400);
    return d;
  }
  N.clearWebCache = () => { cache = {}; clearTimeout(saveT); };
  const slug = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const enc = encodeURIComponent;
  // The page address holds the exact perfume id; some answers only link to the brand, so fall back to brand + name.
  const idOf = (m) => { const x = String(m.page || '').match(/\/perfumes\/([^/?#]+)/); return x ? x[1] : slug(m.house + ' ' + m.name); };
  function fromApi(d, page) {
    const py = d.pyramid || {};
    const flat = [].concat(d.notes || []).map((x) => (typeof x === 'string' ? x : (x && x.name) || ''));
    const p = N.cleanPerfume({ name: d.name, brand: d.house, conc: d.concentration ? String(d.concentration).replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/ De /g, ' de ') : '', source: 'web', scento: page || '', notes: { top: py.top, heart: py.heart, base: py.base, other: py.top || py.heart || py.base ? [] : flat } });
    p.character = typeof d.character === 'string' ? d.character.slice(0, 300) : '';
    return p;
  }
  N.webSearch = async (q) => ((await api('/search?kind=perfume&q=' + enc(String(q).slice(0, 100)))).matches || []).map((m) => ({ name: m.name, house: m.house, page: m.page, id: idOf(m) }));
  N.webPerfume = async (m) => { const d = await api('/perfumes/' + enc(m.id)); if (d.found === false || !d.name) return null; return fromApi(d, m.page); };
  async function portraits(list) {
    const out = []; let i = 0, err = null;
    const work = async () => { while (i < list.length) { const m = list[i++]; try { const p = await N.webPerfume(m); if (p && slug(p.brand) === slug(m.house) && N.noteCount(p)) out.push(p); } catch (e) { err = e; } } };
    await Promise.all([work(), work(), work()]);
    if (!out.length && err) throw err;
    return out;
  }
  const uniq = (l) => { const s = new Set(); return l.filter((m) => { const k = slug(m.house + ' ' + m.name); if (s.has(k)) return false; s.add(k); return true; }); };
  N.webFind = async (p) => { const r = await N.webSearch(N.fullName(p)); return r.find((m) => N.same({ name: m.name, brand: m.house }, p)) || null; };
  // Perfumes on the internet with similar notes, scored with the same maths as the notebook.
  N.webSimilar = async function (p) {
    let list = [];
    const hit = await N.webFind(p);
    if (hit) list = ((await api('/perfumes/' + enc(hit.id) + '/neighbours')).neighbours || []).map((m) => ({ name: m.name, house: m.house, page: m.page, id: idOf(m) }));
    if (!list.length) {
      const k = N.keyNotes(p).slice(0, 4);
      if (!k.length) throw new Error('Add a few notes to this perfume first.');
      const combos = k.length > 2 ? [[k[0], k[1], k[2]], [k[0], k[1]], [k[0], k[2]], [k[1], k[2]]] : [k];
      for (const c of combos) { if (uniq(list).length >= 12) break; list = list.concat(((await api('/materials/match?materials=' + enc(c.join(',')))).perfumes || []).map((m) => ({ name: m.name, house: m.house, page: m.page, id: idOf(m) }))); }
    }
    const got = await portraits(uniq(list).filter((m) => !N.same({ name: m.name, brand: m.house }, p)).slice(0, 12));
    return got.map((x) => ({ p: x, m: N.compare(p, x) })).sort((a, b) => b.m.score - a.m.score);
  };
  N.webByNotes = async function (want, avoid) {
    const list = ((await api('/materials/match?materials=' + enc(want.slice(0, 4).join(',')))).perfumes || []).map((m) => ({ name: m.name, house: m.house, page: m.page, id: idOf(m) }));
    return (await portraits(uniq(list).slice(0, 12))).filter((p) => N.hasNotes(p, want, avoid));
  };
  N.hasNotes = (p, want, avoid) => { const w = N.weights(p); const has = (l) => w.has((N.resolve(l) || {}).id); return want.every(has) && !avoid.some(has); };
})(typeof self !== 'undefined' ? self : globalThis);
