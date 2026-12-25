// NoteMatch: finds a perfume from a pasted store link or a typed name. Used by the panel and the website.
(function (root) {
  const N = (root.NM = root.NM || {});

  // Turns what the page reader found into a perfume the user can check.
  N.fromPage = function (d, homeCur) {
    const pr = d.product || {};
    const raw = pr.name || d.h1 || d.ogTitle || d.title;
    const about = [pr.description, d.description].filter(Boolean).join('\n');
    const found = N.parseNotes(d.text) || N.parseNotes(about);
    const guess = found ? [] : N.guessNotes(about);
    const size = N.parseSize(raw) || N.parseSize(d.h1) || N.parseSize(d.title) || N.parseSize(about);
    const price = N.parsePrice(pr.price) || N.parsePrice(d.metaPrice) || N.parsePrice(d.domPrice);
    const cur = pr.currency || d.metaCur || N.detectCurrency(d.domPrice) || homeCur;
    const text = [raw, d.h1, d.title, about].join(' ');
    const p = N.cleanPerfume({ name: N.cleanName(raw, d.siteName), brand: pr.brand, conc: N.parseConcentration(text), gender: N.parseGender(text), size: size && size.ml, price, cur: price ? cur : homeCur, url: N.normUrl(d.url), source: 'page', notes: found ? found.notes : { other: guess } });
    return { p, host: d.host.replace(/^www\./, ''), image: d.image || '', how: found ? found.how : guess.length ? 'guess' : 'none' };
  };

  // The address when the text is a link, otherwise ''.
  N.asLink = function (t) {
    t = String(t || '').trim();
    if (/\s/.test(t) || !/^(https?:\/\/)?[^/?#@]+\.[a-z]{2,}(:\d+)?([/?#]|$)/i.test(t)) return '';
    try { const u = new URL(/^https?:/i.test(t) ? t : 'https://' + t); return u.href; } catch (e) { return ''; }
  };

  // ---- comparing names ----
  const plain = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’`.]/g, '').replace(/\d+(?:[.,]\d+)?\s*(?:ml|cl|fl\s*oz|oz|gm?)\b/g, ' ').replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').replace(/\beau (de )?(parfum|toilette|cologne)\b/g, ' ');
  const NOISE = new Set('de by the and of for pour with in la le perfume perfumes parfum parfums fragrance fragrances spray vaporisateur natural edp edt edc oz ml fl new original authentic genuine tester gift set unisex adult pack size travel online buy shop uae dubai ksa long lasting luxury a an'.split(' '));
  const SAME = { men: 'man', mens: 'man', homme: 'man', male: 'man', women: 'woman', womens: 'woman', ladies: 'woman', femme: 'woman', female: 'woman' };
  const WHO = new Set(['man', 'woman', 'him', 'her']); // often only says who it is for, but sometimes tells two perfumes apart
  const words = (t) => Array.from(new Set(plain(t).split(' ').filter((w) => w && !NOISE.has(w)).map((w) => SAME[w] || w)));

  // Sorts the database's answers. hit: certainly this perfume. list: fits everything typed. near: only partly the same.
  N.rank = function (text, found) {
    const seen = new Set(), key = (t) => plain(t).trim().replace(/\s+/g, ' ');
    found = found.filter((m) => { const k = key(m.name) + '|' + key(m.house); return !seen.has(k) && seen.add(k); });
    const solid = (t) => key(t).replace(/ /g, ''), typed = solid(text), q = words(text), main = q.filter((w) => !WHO.has(w));
    const rows = found.map((m, i) => {
      const n = words(m.name), all = new Set(n.concat(words(m.house))), nameMain = n.filter((w) => !WHO.has(w));
      const covered = main.filter((w) => all.has(w)).length, starts = q.filter((w) => all.has(w) || (w.length > 2 && !WHO.has(w) && Array.from(all).some((x) => x.startsWith(w)))).length;
      const nm = solid(m.name), hs = solid(m.house), bare = nm.replace(hs, ''); // typed in full, so "Black Opium" is not mixed up with "Black Opium Le Parfum"
      return { m, i, full: [nm, nm + hs, hs + nm, nm + 'by' + hs, bare && hs + bare].includes(typed), named: nameMain.length > 0 && nameMain.every((w) => q.includes(w)), extra: main.length - covered, fits: main.length > 0 && starts === q.length, house: words(m.house).some((w) => q.includes(w)), share: main.length ? covered / main.length : 0,
        who: n.filter((w) => WHO.has(w) && q.includes(w)).length, missing: n.filter((w) => WHO.has(w) && !q.includes(w)).length };
    });
    const exact = rows.filter((r) => r.full || (r.named && r.extra === 0)).sort((a, b) => b.full - a.full || a.missing - b.missing || b.who - a.who || a.i - b.i);
    const [a, b] = exact, sure = a && (a.full || !a.missing) && (!b || (a.full && !b.full) || b.missing > 0 || b.who < a.who || N.same({ name: a.m.name, brand: a.m.house }, { name: b.m.name, brand: b.m.house }));
    const fits = exact.concat(rows.filter((r) => !exact.includes(r) && r.fits));
    return { hit: sure ? a.m : null, list: fits.map((r) => r.m), near: rows.filter((r) => !fits.includes(r) && (r.share >= 0.5 || (r.named && r.house))).sort((x, y) => y.named - x.named || y.share - x.share || x.i - y.i).slice(0, 4).map((r) => r.m) };
  };
  N.lookup = async (text) => { const w = plain(text).split(' ').filter(Boolean), kept = w.filter((x) => !NOISE.has(x)), q = (kept.every((x) => WHO.has(SAME[x] || x)) ? w : kept).join(' '); return q ? N.rank(text, await N.webSearch(q)) : { hit: null, list: [], near: [] }; };

  // ---- links ----
  const GENERIC = /^(products?|collections?|dp|gp|p|pd|item|itm|shop|store|catalog|category|perfumes?|fragrances?|beauty|brands?|all|frontpage|women|men|unisex|womens|mens|html|index|[a-z]{2}|[a-z]{2}[-_][a-z]{2}|(uae|saudi|ksa|egypt|kuwait|qatar)[-_][a-z]{2}|\d+)$/i;
  // The perfume's name as written in a store's address, for stores that don't let other sites read their pages.
  N.nameFromLink = function (url) {
    let parts;
    try { parts = new URL(url).pathname.split('/').filter(Boolean).map((s) => { try { return decodeURIComponent(s); } catch (e) { return s; } }); } catch (e) { return ''; }
    const tidy = (s) => s.replace(/\.(html?|aspx?|php)$/i, '').split(/[-_+\s,]+/).filter((w) => w && !(/\d/.test(w) && (/^\d{5,}$/.test(w) || (/[a-z]/i.test(w) && w.length > 5 && !/^\d+(ml|oz)$/i.test(w)))));
    const segs = parts.map((s) => (GENERIC.test(s) ? [] : tidy(s)));
    let best = -1;
    segs.forEach((s, i) => { const n = s.filter((w) => /[a-z\u0600-\u06ff]{2}/i.test(w)).length; if (n && (best < 0 || n >= segs[best].length || i > best && segs[best].length < 3)) best = i; });
    if (best < 0) return '';
    const name = segs[best].join(' '), before = best > 0 ? segs[best - 1] : [];
    const brand = before.length && before.length < 4 && !name.toLowerCase().includes(before.join(' ').toLowerCase()) ? before.join(' ') + ' ' : '';
    return (brand + name).slice(0, 120).trim();
  };
  async function getPage(url) {
    try {
      const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(9000) });
      if (!r.ok || !/html/i.test(r.headers.get('content-type') || 'html')) return null;
      const html = await r.text();
      return html.length < 8e6 ? N.fromPage(readPerfumePage(html, r.url || url), '') : null;
    } catch (e) { return null; } // the store doesn't allow it, or didn't answer
  }
  // Reads a perfume from a link: the store's own page first, then the name in the link looked up in the database.
  // allow(origin) may ask the user for permission to read a store that is closed to other sites.
  N.fromLink = async function (url, allow) {
    const host = new URL(url).hostname.replace(/^www\./, '');
    let c = await getPage(url);
    if (!c && allow && await allow(new URL(url).origin).catch(() => false)) c = await getPage(url);
    if (c && (c.how === 'pyramid' || c.how === 'list')) return c;
    const real = c && (c.p.price || c.how === 'guess') ? c : null; // a "are you a robot" page has neither
    const name = real ? N.fullName(real.p) : N.nameFromLink(url);
    if (!name) return { how: 'noname', host, p: null, near: [] };
    let r = { hit: null, list: [], near: [] }, problem = null;
    try { r = await N.lookup(name); } catch (e) { problem = e; }
    const w = r.hit && await N.webPerfume(r.hit);
    if (w && N.noteCount(w)) {
      w.url = N.normUrl(url); if (real) ['price', 'size', 'cur'].forEach((k) => { if (real.p[k]) w[k] = real.p[k]; });
      return { p: w, host, how: 'web', image: real ? real.image : '' };
    }
    if (real && real.how === 'guess') return real;
    if (problem) throw problem;
    return { how: 'none', host, name, p: real ? real.p : N.cleanPerfume({ name: N.cleanName(name), url }), image: real ? real.image : '', near: r.list.concat(r.near).slice(0, 5) };
  };
})(typeof self !== 'undefined' ? self : globalThis);
