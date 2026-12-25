// NoteMatch: pure parsing helpers (size, price, concentration, name). No DOM.
(function (root) {
  const S = (root.NM = root.NM || {});

  const num = (x) => parseFloat(String(x).replace(',', '.'));
  const round = (n, d) => { const p = Math.pow(10, d || 0); return Math.round(n * p) / p; };

  // ---- size ----
  // Returns { ml, from } or null. Multipacks (3 x 50 ml) are totalled. Grams and tola are treated as ml for attar oils.
  function parseSize(text) {
    if (!text) return null;
    const s = String(text).replace(/[  ]/g, ' ');
    let m = s.match(/(\d+)\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*(ml|cl|g|gm|gms|gram)\b/i);
    if (m) { const u = m[3].toLowerCase(); const one = u === 'cl' ? num(m[2]) * 10 : num(m[2]); return { ml: round(+m[1] * one, 1), from: u === 'cl' ? 'cl' : u === 'ml' ? 'ml' : 'g' }; }
    m = s.match(/(\d+(?:[.,]\d+)?)\s*(?:ml|milli?l[ie]tres?)\b/i);
    if (m) return { ml: round(num(m[1]), 1), from: 'ml' };
    m = s.match(/(\d+(?:[.,]\d+)?)\s*cl\b/i);
    if (m) return { ml: round(num(m[1]) * 10, 1), from: 'cl' };
    m = s.match(/(\d+(?:[.,]\d+)?)\s*(?:fl\.?\s*oz|fluid\s+ounces?|oz|ounces?)\b/i);
    if (m) return { ml: round(num(m[1]) * 29.5735, 1), from: 'oz' };
    m = s.match(/(\d+(?:[.,]\d+)?)\s*tolas?\b/i);
    if (m) return { ml: round(num(m[1]) * 11.66, 1), from: 'tola' };
    m = s.match(/(\d+(?:[.,]\d+)?)\s*(?:g|gm|gms|grams?)\b/i);
    if (m && num(m[1]) <= 250) return { ml: round(num(m[1]), 1), from: 'g' };
    return null;
  }

  // ---- concentration ----
  function parseConcentration(text) {
    const s = String(text || '').toLowerCase();
    if (/\bextrait\b/.test(s)) return 'Extrait de Parfum';
    if (/eau\s+de\s+parfum|\bedp\b|e\.d\.p|أو دي بارفان|او دو بارفان|ماء عطر/.test(s)) return 'Eau de Parfum';
    if (/eau\s+de\s+toilette|\bedt\b|e\.d\.t|أو دي تواليت|او دو تواليت/.test(s)) return 'Eau de Toilette';
    if (/eau\s+de\s+cologne|\bedc\b|\bcologne\b/.test(s)) return 'Eau de Cologne';
    if (/eau\s+fra[iî]che/.test(s)) return 'Eau Fraiche';
    if (/\battar\b|\bittar\b|\bcpo\b|perfume\s+oil|concentrated\s+perfume|dehn\s+al|دهن\s+العود|عطر\s+زيتي/.test(s)) return 'Attar / Perfume oil';
    if (/body\s+mist|body\s+spray|hair\s+mist|\bfragrance\s+mist\b/.test(s)) return 'Body mist';
    if (/\bparfum\b|\bpure\s+perfume\b|\bpar?fum\b|\bperfume\s+spray\b/.test(s)) return 'Parfum';
    return '';
  }
  S.CONCENTRATIONS = ['Eau de Cologne', 'Eau Fraiche', 'Eau de Toilette', 'Eau de Parfum', 'Parfum', 'Extrait de Parfum', 'Attar / Perfume oil', 'Body mist'];

  function parseGender(text) {
    const s = String(text || '').toLowerCase();
    const men = /(for|pour)\s+(men|him|homme)\b|\bmen'?s\b|\bhomme\b|للرجال|\bmale\b/.test(s);
    const women = /(for|pour)\s+(women|her|femme)\b|\bwomen'?s\b|\bfemme\b|للنساء|\bfemale\b|\bladies\b/.test(s);
    const both = /\bmen\b.{0,12}(and|&|\/).{0,12}\bwomen\b|\bwomen\b.{0,12}(and|&|\/).{0,12}\bmen\b/.test(s);
    if (/\bunisex\b|للجنسين/.test(s) || (men && women) || both) return 'Unisex';
    if (men) return 'Men';
    if (women) return 'Women';
    return '';
  }

  // ---- price ----
  function parsePrice(v) {
    if (v == null) return null;
    if (typeof v === 'number') return isFinite(v) && v > 0 ? v : null;
    const s = String(v).replace(/[  ]/g, ' ');
    const m = s.match(/\d[\d.,']*\d|\d/);
    if (!m) return null;
    let n = m[0].replace(/'/g, '');
    const lc = n.lastIndexOf(','), ld = n.lastIndexOf('.');
    if (lc > -1 && ld > -1) n = lc > ld ? n.replace(/\./g, '').replace(',', '.') : n.replace(/,/g, '');
    else if (lc > -1) n = n.split(',').length === 2 && /,\d{1,2}$/.test(n) ? n.replace(',', '.') : n.replace(/,/g, '');
    else if (ld > -1 && n.split('.').length > 2) n = n.replace(/\./g, '');
    const f = parseFloat(n);
    return isFinite(f) && f > 0 ? f : null;
  }
  function detectCurrency(v) {
    const s = String(v || '');
    let m = s.match(/\b(AED|SAR|KWD|QAR|OMR|BHD|USD|EUR|GBP|EGP|INR|PKR|CAD|AUD|JOD|TRY)\b/i);
    if (m) return m[1].toUpperCase();
    if (/د\.?\s?إ|درهم|\bdhs?\b\.?/i.test(s)) return 'AED';
    if (/ر\.?\s?س|ريال/.test(s)) return 'SAR';
    if (/د\.?\s?ك/.test(s)) return 'KWD';
    if (/€/.test(s)) return 'EUR';
    if (/£/.test(s)) return 'GBP';
    if (/\$/.test(s)) return 'USD';
    return '';
  }
  const perMl = (price, ml) => (price > 0 && ml > 0 ? price / ml : null);
  function money(n, cur) {
    if (n == null || !isFinite(n)) return '–';
    const d = Math.round(n * 100) % 100 === 0 ? 0 : 2;
    return (cur ? cur + ' ' : '') + n.toLocaleString('en-US', { minimumFractionDigits: d === 0 ? 0 : Math.min(d, 2), maximumFractionDigits: 2 });
  }

  // ---- names ----
  function cleanName(raw, siteName) {
    let s = String(raw || '').replace(/\s+/g, ' ').trim();
    const parts = s.split(/\s+[|–—-]\s+|\s+•\s+/);
    if (parts.length > 1) {
      const site = String(siteName || '').toLowerCase();
      let keep = parts.filter((p) => !site || p.toLowerCase() !== site);
      if (!keep.length) keep = parts;
      s = keep[0].length >= 6 ? keep[0] : keep.join(' ');
    }
    s = s.replace(/^(buy|shop)\s+/i, '').replace(/\s+(online|in\s+(the\s+)?(uae|ksa|saudi arabia|kuwait|qatar|dubai|abu dhabi)).*$/i, '').trim();
    return s;
  }
  const STOP = /\b(eau|de|du|des|la|le|the|for|pour|by|and|spray|perfume|fragrance|parfum|toilette|cologne|extrait|edp|edt|edc|men|man|him|homme|women|woman|her|femme|unisex|mens|womens|new|original|authentic|ml|oz|fl|cl|set|gift|tester|attar)\b/g;
  function coreTokens(name, brand) {
    let s = (String(brand || '') + ' ' + String(name || '')).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    s = s.replace(/\d+(?:[.,]\d+)?\s*(?:ml|cl|oz|fl\.?\s*oz|g|gm)\b/g, ' ').replace(/[^a-z0-9؀-ۿ\s]/g, ' ').replace(STOP, ' ');
    return Array.from(new Set(s.split(/\s+/).filter((t) => t.length > 1))).sort();
  }
  S.coreKey = (name, brand) => coreTokens(name, brand).join(' ');
  S.sameProduct = (a, b) => {
    const A = coreTokens(a.name, a.brand), B = coreTokens(b.name, b.brand);
    if (!A.length || !B.length) return false;
    const inter = A.filter((t) => B.includes(t)).length, uni = new Set(A.concat(B)).size;
    return inter / uni >= 0.75;
  };
  S.normUrl = (u) => { try { const x = new URL(u); x.hash = ''; ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'ref', 'tag'].forEach((k) => x.searchParams.delete(k)); return x.origin + x.pathname.replace(/\/$/, '') + (x.search || ''); } catch (e) { return u; } };

  S.parseSize = parseSize; S.parseConcentration = parseConcentration; S.parseGender = parseGender;
  S.parsePrice = parsePrice; S.detectCurrency = detectCurrency; S.perMl = perMl; S.money = money; S.cleanName = cleanName; S.round = round;
  S.median = (a) => { const b = a.filter((x) => x != null).sort((x, y) => x - y); if (!b.length) return null; const i = Math.floor(b.length / 2); return b.length % 2 ? b[i] : (b[i - 1] + b[i]) / 2; };
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof self !== 'undefined' ? self : globalThis);
