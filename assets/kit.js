/* NoteMatch design kit: element builder, icons and the scent graphics. Used by the panel and the printable list.
   Text from pages and shared files is always inserted as text, never as HTML. */
const N = NM;
const fill = (e, attrs, kids) => {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'text') e.textContent = v; else if (k === 'value') e.value = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(Infinity).filter((k) => k != null && k !== false).map((k) => (k.nodeType ? k : document.createTextNode(String(k)))));
  return e;
};
function h(tag, attrs, ...kids) {
  const e = fill(document.createElement(tag), attrs, kids);
  if (tag === 'select' && attrs && attrs.value != null) e.value = attrs.value;
  return e;
}
const svg = (tag, attrs, ...kids) => fill(document.createElementNS('http://www.w3.org/2000/svg', tag), attrs, kids);

// ---- Icons: 20 px grid, 1.6 px round strokes ----
const ICONS = {
  page: 'M4 7V5a1 1 0 0 1 1-1h2M13 4h2a1 1 0 0 1 1 1v2M16 13v2a1 1 0 0 1-1 1h-2M7 16H5a1 1 0 0 1-1-1v-2M7 8h6M7 12h4',
  book: 'M5 3.5h9a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5zM5 3.5v13M8.5 7h3.5M8.5 10h3.5',
  match: 'M12.5 10a5 5 0 1 1-10 0 5 5 0 0 1 10 0zM17.5 10a5 5 0 1 1-10 0 5 5 0 0 1 10 0z',
  wear: 'M10 5.8V10l2.8 1.8M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0z',
  share: 'M10 12.5V3M6.5 6.2 10 2.8l3.5 3.4M5 9.5H4v7h12v-7h-1',
  gear: 'M3 6h7M14 6h3M3 14h3M10 14h7M14 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM10 14a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  moon: 'M16.5 11.8A7 7 0 1 1 8.2 3.5a5.6 5.6 0 0 0 8.3 8.3z',
  sun: 'M13.2 10a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0zM10 2.5v1.8M10 15.7v1.8M2.500 10h1.800M15.700 10h1.800M4.700 4.700l1.300 1.300M14 14l1.300 1.300M4.700 15.300l1.300-1.300M14 6l1.300-1.300',
  search: 'M13.2 13.2 17 17M14.5 9a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0z',
  globe: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM3 10h14M10 3c4.5 4.5 4.5 9.500 0 14M10 3c-4.500 4.500-4.500 9.500 0 14',
  plus: 'M10 4v12M4 10h12', close: 'M5 5l10 10M15 5 5 15', check: 'M4 10.500l4 4 8-9', down: 'M5 7.500l5 5 5-5',
  edit: 'M12.500 4.500l3 3M4 16l.8-3.800L13.500 3.500l3 3-8.700 8.700z', trash: 'M4 6h12M8 6V4h4v2M5.500 6l.7 10.500h7.600L14.500 6M8.500 9v4.500M11.500 9v4.500',
  out: 'M8 4H4v12h12v-4M11.500 3.500h5v5M16.200 3.800 9 11', alert: 'M10 6.500v4.200M10 13.500v.1M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0z',
  pdf: 'M11.500 3H5v14h10V6.500zM11.500 3v3.500H15M7.500 10.500h5M7.500 13.500h5', table: 'M3.500 4.500h13v11h-13zM3.500 8.200h13M3.500 11.800h13M8 4.500v11',
  copy: 'M7 7h9.500v9.500H7zM13 7V3.500H3.500V13H7', file: 'M3.500 5h4.500l1.500 2h7v8.500h-13z', spray: 'M6 9h6v8H6zM7.500 9V6h3v3M7.500 6V4h4M14.500 4h.1M17 3h.1M17 5.500h.1'
};
const icon = (name) => svg('svg', { class: 'i', viewBox: '0 0 20 20', 'aria-hidden': 'true' }, svg('path', { d: ICONS[name] }));

// ---- Scent graphics ----
let gid = 0;
const familyOf = (l) => (N.resolve(l) || {}).group || 'none';
const familyColor = (g) => 'var(--f-' + (g || 'none') + ')';

// A perfume as a round bottle. Each layer is one of its notes, coloured by family: top notes on top, base notes at the bottom.
function bottle(p, size, level) {
  const id = 'b' + ++gid, H = 27 * (level == null ? 1 : Math.max(0, Math.min(1, level)));
  const notes = p ? Array.from(N.weights(p).values()) : [];
  const total = notes.reduce((a, x) => a + x.w, 0); let y = 51 - H;
  const layers = N.TIERS.flatMap((t) => notes.filter((x) => x.tier === t).sort((a, b) => (a.group > b.group ? 1 : -1))).map((x) => {
    const q = (x.w / total) * H, r = svg('rect', { x: 6, y: y.toFixed(2), width: 36, height: (q + .4).toFixed(2), style: 'fill:' + familyColor(x.group) }); y += q; return r;
  });
  return svg('svg', { class: 'bottle', viewBox: '0 0 48 58', width: size, height: Math.round(size * 58 / 48), 'aria-hidden': 'true' },
    svg('defs', {}, svg('clipPath', { id }, svg('path', { d: 'M16.100 51A16.500 16.500 0 1 1 31.900 51Z' }))),
    svg('path', { class: 'glass', d: 'M15.100 55A21 21 0 1 1 32.900 55Z' }),
    svg('path', { class: 'well', d: 'M16.100 51A16.500 16.500 0 1 1 31.900 51Z' }),
    svg('g', { 'clip-path': 'url(#' + id + ')' }, svg('g', { class: 'liquid' }, layers)),
    svg('path', { class: 'shine', d: 'M9.500 29.500A16 16 0 0 1 17.500 21.500' }),
    svg('rect', { class: 'cap', x: 19.500, y: 11.700, width: 9, height: 3.700, rx: 1 }), svg('circle', { class: 'cap', cx: 24, cy: 6.200, r: 5.200 }));
}
// Two circles that move together as the match rises: the NoteMatch symbol used as a gauge.
function overlap(score, w) {
  const id = 'o' + ++gid, d = 21 * (1 - (score || 0) / 100), a = 22 - d / 2, b = 22 + d / 2;
  return svg('svg', { class: 'overlap', viewBox: '0 0 44 24', width: w || 44, height: (w || 44) * 24 / 44, 'aria-hidden': 'true' },
    svg('defs', {}, svg('clipPath', { id }, svg('circle', { cx: a, cy: 12, r: 11 }))),
    svg('circle', { class: 'ca', cx: a, cy: 12, r: 11 }), svg('circle', { class: 'cb', cx: b, cy: 12, r: 11 }), svg('circle', { class: 'cc', cx: b, cy: 12, r: 11, 'clip-path': 'url(#' + id + ')' }));
}
// The strongest note families, which are also the key to the bottle's colours.
function families(p, max) {
  const sum = {}; let all = 0;
  N.weights(p).forEach((x) => { all += x.w; if (x.group) sum[x.group] = (sum[x.group] || 0) + x.w; });
  const top = Object.entries(sum).sort((a, b) => b[1] - a[1]).filter(([, w], i) => i === 0 || w / all >= .14).slice(0, max || 3);
  return top.length ? h('ul', { class: 'families', 'aria-label': 'Main note families' }, top.map(([g]) => h('li', {}, h('i', { style: 'background:' + familyColor(g) }), N.GROUPS[g]))) : null;
}
