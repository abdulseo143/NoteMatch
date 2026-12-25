/* The live comparison on the home page. It runs the extension's own matching code (notes.js) and bottle graphic (kit.js). */
const PERFUMES = [
  { name: 'Casual Oud', page: 'casual-oud', notes: { top: ['Saffron', 'Patchouli'], heart: ['Oud', 'Leather'], base: ['Musk', 'Vanilla'], other: [] } },
  { name: 'Eagle', page: 'eagle', notes: { top: ['Juniper'], heart: ['Rose'], base: ['Musk', 'Vetiver', 'Leather', 'Cedarwood'], other: [] } },
  { name: 'Ishaq', page: 'ishaq', notes: { top: ['Powdery Notes', 'Mandarin'], heart: ['Orchid', 'Sweet Notes'], base: ['Sandalwood', 'Musk', 'Vanilla'], other: [] } },
  { name: 'Lumino', page: 'lumino', notes: { top: ['Pineapple', 'Citrus'], heart: ['Lemon', 'Orchid'], base: ['Amber', 'Vanilla', 'Patchouli'], other: [] } },
  { name: 'Wolf', page: 'wolf', notes: { top: ['Saffron', 'Nutmeg', 'Bergamot'], heart: ['Leather', 'Smoke', 'Guaiac Wood'], base: ['Vetiver', 'Oud', 'Amber'], other: [] } }
];
const pair = { a: 0, b: 1 };
document.querySelectorAll('[data-bottle]').forEach((e) => e.prepend(bottle(PERFUMES.find((p) => p.name === e.dataset.bottle), 300)));
document.querySelectorAll('[data-family]').forEach((e) => e.prepend(h('i', { style: 'background:' + familyColor(e.dataset.family) })));
const box = document.getElementById('demo');
function pickers(side) {
  const other = side === 'a' ? 'b' : 'a';
  const f = h('div', { class: 'pick ' + side, role: 'group', 'aria-label': side === 'a' ? 'First perfume' : 'Second perfume' }, PERFUMES.map((p, i) => h('button', { type: 'button', 'aria-pressed': String(pair[side] === i), disabled: pair[other] === i, onclick: () => { pair[side] = i; draw(true); document.querySelectorAll('.pick.' + side + ' button')[i].focus({ preventScroll: true }); } }, bottle(p, 42), h('span', { text: p.name }))));
  return f;
}
function draw(moving) {
  const a = PERFUMES[pair.a], b = PERFUMES[pair.b], m = N.compare(a, b), A = N.weights(a), B = N.weights(b);
  const only = (x, y) => Array.from(x.entries()).filter(([id]) => !y.has(id)).map(([, v]) => v.label), both = Array.from(A.entries()).filter(([id]) => B.has(id)).map(([, v]) => v.label);
  const list = (l, name, none) => h('ul', { 'aria-label': name }, (l.length ? l : [none]).map((t) => h('li', { text: t })));
  const shop = (p) => h('a', { href: 'https://primachic.com/products/' + p.page, text: p.name });
  box.replaceChildren(pickers('a'), h('div', {}, h('div', { class: 'score', role: 'status' }, h('strong', { text: m.score + '%' }), 'note match. ' + N.verdict(m.score) + '.'),
    h('div', { class: 'venn' + (moving ? ' enter' : '') }, svg('svg', { viewBox: '0 0 300 190', 'aria-hidden': 'true' }, svg('defs', {}, svg('clipPath', { id: 'vc' }, svg('circle', { cx: 95, cy: 95, r: 94 }))), svg('circle', { class: 'ca', cx: 95, cy: 95, r: 94 }), svg('circle', { class: 'cb', cx: 205, cy: 95, r: 94 }), svg('circle', { class: 'cc', cx: 205, cy: 95, r: 94, 'clip-path': 'url(#vc)' })),
      list(only(A, B), 'Only in ' + a.name, 'Nothing else'), list(both, 'In both', 'None shared'), list(only(B, A), 'Only in ' + b.name, 'Nothing else')),
    h('p', { class: 'under' }, 'Real notes from ', shop(a), ' and ', shop(b), ' by Prima Chic.')), pickers('b'));
}
draw(false);
