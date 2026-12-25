// NoteMatch: runs INSIDE the web page, only when the user presses the button. Must be fully self-contained.
// With html and url it reads a downloaded page instead. That page is only parsed: its scripts never run.
function readPerfumePage(html, url) {
  const document = html ? new DOMParser().parseFromString(html, "text/html") : globalThis.document;
  const location = html ? new URL(url) : globalThis.location;
  const cap = (s, n) => String(s == null ? '' : s).slice(0, n);
  const meta = (n) => { const e = document.querySelector('meta[name="' + n + '" i],meta[property="' + n + '" i],meta[itemprop="' + n + '" i]'); return e ? (e.getAttribute('content') || '').trim() : ''; };
  const strip = (s) => { const d = new DOMParser().parseFromString(String(s || '').replace(/<(br|\/p|\/li|\/div|\/h\d)[^>]*>/gi, '\n'), 'text/html'); return d.body ? d.body.textContent : ''; };

  // Product data the shop publishes for search engines.
  const found = [], seen = new Set();
  const walk = (n, d) => {
    if (!n || d > 10) return;
    if (Array.isArray(n)) { n.forEach((x) => walk(x, d + 1)); return; }
    if (typeof n !== 'object' || seen.has(n)) return;
    seen.add(n);
    if ([].concat(n['@type'] || []).some((t) => /Product/.test(String(t)))) found.push(n);
    Object.keys(n).forEach((k) => { if (k !== '@context') walk(n[k], d + 1); });
  };
  Array.from(document.querySelectorAll('script[type="application/ld+json" i]')).slice(0, 40).forEach((s) => { try { walk(JSON.parse(s.textContent), 0); } catch (e) { /* not valid JSON */ } });
  const name1 = (v) => (Array.isArray(v) ? name1(v[0]) : v && typeof v === 'object' ? v.name || '' : v || '');
  const variants = (p) => [].concat(p.hasVariant || []).filter(Boolean);
  let product = null;
  if (found.length) {
    const p = found.find((x) => x.offers || variants(x).length) || found[0];
    const offers = [].concat(p.offers || (variants(p)[0] || {}).offers || []).filter(Boolean);
    const o = offers.find((x) => x.price != null || x.lowPrice != null) || offers[0] || {};
    const spec = [].concat(o.priceSpecification || [])[0] || {};
    product = { name: cap(p.name, 200), brand: cap(name1(p.brand), 100), description: cap(strip(p.description), 3000),
      price: o.price != null ? o.price : o.lowPrice != null ? o.lowPrice : spec.price != null ? spec.price : null, currency: cap(o.priceCurrency || spec.priceCurrency, 8) };
  }

  // Page text, one line per piece of text, including closed accordions and tabs.
  const skip = 'script,style,noscript,template,svg,nav,header,footer,select,textarea,[aria-modal="true"]';
  const lines = []; let size = 0;
  if (document.body) {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode()) && size < 90000) {
      const t = n.nodeValue.replace(/\s+/g, ' ').trim();
      if (!t || !n.parentElement || n.parentElement.closest(skip)) continue;
      lines.push(t); size += t.length + 1;
    }
  }

  let domPrice = '';
  for (const e of Array.from(document.querySelectorAll('[class*="price" i],[id*="price" i]')).slice(0, 80)) {
    if (e.closest('del,s,strike,header,footer,nav,[class*="related" i],[class*="recommend" i]') || /old|was|compare|strike|regular|save/i.test(e.className + '')) continue;
    const t = (e.textContent || '').replace(/\s+/g, ' ').trim();
    if (t.length <= 40 && /\d/.test(t) && /(AED|SAR|KWD|QAR|OMR|BHD|USD|EUR|GBP|\$|€|£|Dhs?|د\.إ|ر\.س)/i.test(t)) { domPrice = t; break; }
  }
  const h1 = document.querySelector('h1');
  let image = "";
  try { const u = new URL(meta("og:image:secure_url") || meta("og:image"), location.href); if (/^https?:$/.test(u.protocol) && u.pathname !== location.pathname) image = u.href.replace(/^http:/, "https:"); } catch (e) { /* no picture */ }
  return { url: location.href, host: location.hostname, title: cap(document.title, 200), h1: cap(((h1 && h1.textContent) || '').replace(/\s+/g, ' ').trim(), 200),
    ogTitle: cap(meta('og:title'), 200), image: cap(image, 600), siteName: cap(meta('og:site_name'), 100), description: cap(meta('description') || meta('og:description'), 1000),
    product, metaPrice: cap(meta('product:price:amount') || meta('og:price:amount'), 30), metaCur: cap(meta('product:price:currency') || meta('og:price:currency'), 8), domPrice, text: lines.join('\n') };
}
