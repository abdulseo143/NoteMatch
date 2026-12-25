/* The live comparison on the home page. It uses the extension's own code: link.js finds the perfume, notes.js matches it, kit.js draws it.
   Everything shown comes from the store page or the Scento database at that moment. */
document.querySelectorAll('[data-bottle]').forEach((e) => e.prepend(bottle({ notes: JSON.parse(e.dataset.bottle) }, 300)));
/* The colour key lists the families in that bottle. */
const shown = Array.from(new Set(Object.values(JSON.parse(document.querySelector("[data-bottle]").dataset.bottle)).flat().map(familyOf)));
document.getElementById("key").append(...shown.map((g) => h("li", {}, h("i", { style: "background:" + familyColor(g) }), N.GROUPS[g])));

const el = (id) => document.getElementById(id);
const sides = { a: { run: 0, r: null }, b: { run: 0, r: null } };
const asked = {}; // what each side last searched for
const NAME = { a: 'first', b: 'second' };
const box = (s) => el('card-' + s), input = (s) => el('in-' + s);
const say = (s, ...kids) => { sides[s].r = null; sides[s].stuck = false; box(s).replaceChildren(...kids); result(); };
const text = (t, cls) => h('p', { class: cls || 'soft', text: t });
const tryOut = () => h('p', { class: 'soft small' }, 'The NoteMatch extension can read the page itself when you open it.');

function show(s, r) {
  sides[s].r = r; sides[s].stuck = false; const p = r.p;
  const art = h('div', { class: 'art' });
  if (r.image) { const i = h('img', { src: r.image, alt: '', referrerpolicy: 'no-referrer', width: 88, height: 88 }); i.addEventListener('error', () => art.replaceChildren(bottle(p, 62))); art.append(i); } else art.append(bottle(p, 62));
  const from = { pyramid: 'Notes from ', list: 'Notes from ', guess: 'Notes guessed from the description on ', web: 'Notes from ', typed: 'Notes you typed' }[r.how];
  const origin = r.how === 'typed' ? null : r.how === 'web' ? h('a', { href: p.scento || 'https://www.scento.com/', rel: 'noopener', target: '_blank', text: 'Scento' }) : h('a', { href: p.url, rel: 'noopener nofollow', target: '_blank', text: r.host });
  const brand = p.brand && !p.name.toLowerCase().includes(p.brand.toLowerCase()) ? p.brand : '';
  box(s).replaceChildren(h('div', { class: 'who' }, art, h('div', {}, h('h3', { text: p.name }), brand && h('p', { class: 'soft small', text: brand }), p.price && h('p', { class: 'small', text: N.money(p.price, p.cur) + (p.size ? ' for ' + p.size + ' ml' : '') }))),
    h('dl', { class: 'tiers' }, N.TIERS.filter((t) => p.notes[t].length).map((t) => [h('dt', { text: t === 'other' ? 'Notes' : N.TIER_NAMES[t] }), h('dd', {}, p.notes[t].map((l) => h('span', {}, h('i', { style: 'background:' + familyColor(familyOf(l)) }), l)))])),
    h('p', { class: 'soft small' }, from, origin, r.how === 'web' && r.host ? ', found by the name in your ' + r.host + ' link' : ''));
  result();
}
const choices = (s, list, title) => list.length > 0 && [h('p', { class: 'small', text: title }), h('ul', { class: 'choices' }, list.slice(0, 5).map((m) => h('li', {}, h('button', { type: 'button', onclick: () => choose(s, m) }, h('b', { text: m.name }), ' ', m.house))))];
function byHand(s, name, open) {
  const t = h('textarea', { rows: 3, 'aria-label': 'Notes of the ' + NAME[s] + ' perfume', placeholder: 'Top: bergamot, lemon. Heart: rose. Base: oud, amber.' });
  const wrong = h('p', { class: 'small bad', role: 'alert' });
  const use = () => {
    const f = N.parseNotes(t.value), notes = f ? f.notes : { other: N.splitNotes(t.value) }, p = N.cleanPerfume({ name: name || 'Your perfume', notes });
    if (!N.noteCount(p)) { wrong.textContent = 'Type at least one note, such as vanilla.'; t.focus(); return; }
    show(s, { p, how: 'typed' });
  };
  return h('details', { open }, h('summary', { text: 'Type its notes instead' }), h('div', { class: 'hand' }, t, wrong, h('button', { type: 'button', class: 'btn small', onclick: use, text: 'Use these notes' })));
}
// Runs one side's work. A newer search on the same side replaces an older one.
async function work(s, message, fn) {
  const run = ++sides[s].run; sides[s].busy = true;
  say(s, h('div', { class: 'loading' }, bottle(null, 52), text(message)));
  try { const done = await fn(); if (run !== sides[s].run) return; sides[s].busy = false; done(); } catch (e) { if (run !== sides[s].run) return; sides[s].busy = false; say(s, h('h3', { text: 'That didn\'t work' }), text(e.message), byHand(s)); }
  if (!sides[s].r) sides[s].stuck = true;
  if (!sides.a.r || !sides.b.r) result();
  reveal();
}
const choose = (s, m) => work(s, 'Getting the notes of ' + m.name + '…', async () => { const p = await N.webPerfume(m); return () => (p && N.noteCount(p) ? (input(s).value = N.fullName(p), show(s, { p, how: 'web' })) : say(s, h('h3', { text: 'No notes yet' }), text('The database lists ' + m.name + ' without its notes.'), byHand(s, m.name, true))); });
function find(s) {
  const t = input(s).value.trim(), url = N.asLink(t);
  asked[s] = input(s).value;
  if (!t) { sides[s].run++; sides[s].busy = false; empty(s); return; }
  if (url) {
    const host = new URL(url).hostname.replace(/^www\./, '');
    work(s, 'Reading ' + host + '…', async () => { const r = await N.fromLink(url); return () => {
      if (r.p && N.noteCount(r.p)) show(s, r);
      else if (r.how === 'noname') say(s, h('h3', { text: 'This link doesn\'t name a perfume' }), text('Paste the link of the perfume\'s own product page, or type its name.'), byHand(s));
      else say(s, h('h3', { text: 'Sorry, we couldn\'t get its notes' }), text(host + ' doesn\'t let other websites read its pages, and "' + r.name + '" is not a sure match in the database.'), choices(s, r.near, 'Is it one of these?') || '', byHand(s, r.p && r.p.name, true), tryOut());
    }; });
  } else work(s, 'Looking for ' + t + '…', async () => {
    const r = await N.lookup(t); const p = r.hit && await N.webPerfume(r.hit);
    return () => {
      if (p && N.noteCount(p)) show(s, { p, how: 'web' });
      else if (r.list.length) say(s, h('h3', { text: 'Which one?' }), ...choices(s, r.list, 'More than one perfume fits "' + t + '".'));
      else say(s, h('h3', { text: 'Sorry, this perfume isn\'t in the database' }), text('Paste the link of its product page, or type its notes below.'), ...(choices(s, r.near, 'Similar names:') || []), byHand(s, t, true));
    };
  });
}
const empty = (s) => say(s, h('div', { class: 'loading' }, bottle(null, 52), text('Your ' + NAME[s] + ' perfume appears here.')));

// What the middle says while there is no match to show.
function waiting(a, b) {
  const busy = ['a', 'b'].filter((s) => sides[s].busy), stuck = ['a', 'b'].filter((s) => sides[s].stuck);
  if (busy.length) return busy.length === 2 ? 'Finding both perfumes…' : 'Finding the ' + NAME[busy[0]] + ' perfume…';
  if (stuck.length === 2) return 'Both perfumes need a choice from you';
  if (stuck.length) return 'The ' + NAME[stuck[0]] + ' perfume needs a choice from you';
  return a || b ? 'Add the ' + (a ? 'second' : 'first') + ' perfume to see the match' : 'Shared notes will meet in the middle';
}
// On a small window the answer can be below the edge. Bring it into view once after Compare is pressed.
let pressed = false;
function reveal() {
  if (!pressed || sides.a.busy || sides.b.busy || !(sides.a.r || sides.a.stuck) || !(sides.b.r || sides.b.stuck)) return;
  const stuck = ['a', 'b'].find((s) => sides[s].stuck), to = stuck ? box(stuck) : el('score');
  pressed = false;
  if (to.getBoundingClientRect().top > innerHeight * 0.7) to.scrollIntoView({ block: 'start' });
}

let seen = '';
function result() {
  const a = sides.a.r && sides.a.r.p, b = sides.b.r && sides.b.r.p, out = el('meet');
  const circles = (cls) => svg('svg', { viewBox: '0 0 300 190', 'aria-hidden': 'true', class: cls }, svg('defs', {}, svg('clipPath', { id: 'vc' }, svg('circle', { cx: 95, cy: 95, r: 94 }))), svg('circle', { class: 'ca', cx: 95, cy: 95, r: 94 }), svg('circle', { class: 'cb', cx: 205, cy: 95, r: 94 }), svg('circle', { class: 'cc', cx: 205, cy: 95, r: 94, 'clip-path': 'url(#vc)' }));
  if (!a || !b) { seen = ''; el('score').replaceChildren(); out.className = 'venn wait'; out.replaceChildren(circles(), h('p', { text: waiting(a, b) })); return; }
  const m = N.compare(a, b), A = N.weights(a), B = N.weights(b);
  const only = (x, y) => Array.from(x.entries()).filter(([id]) => !y.has(id)).map(([, v]) => v.label), both = Array.from(A.entries()).filter(([id]) => B.has(id)).map(([, v]) => v.label);
  const most = innerWidth < 600 ? 5 : 7; // lines that fit inside a circle
  const list = (l, name, none) => h('ul', { 'aria-label': name }, (l.length > most ? l.slice(0, most - 1).concat('+' + (l.length - most + 1) + ' more') : l.length ? l : [none]).map((t) => h('li', { text: t })));
  el('score').replaceChildren(h('strong', { text: m.score + '%' }), 'note match. ' + N.verdict(m.score) + (m.thin ? ', but one of them has few notes, so this is less reliable.' : '.'));
  const key = a.id + b.id; out.className = 'venn' + (key === seen ? '' : ' enter'); seen = key;
  out.replaceChildren(circles(), list(only(A, B), 'Only in ' + a.name, 'Nothing else'), list(both, 'In both', 'None shared'), list(only(B, A), 'Only in ' + b.name, 'Nothing else'));
}
for (const s of ['a', 'b']) {
  empty(s);
  input(s).addEventListener('paste', () => setTimeout(() => find(s)));
  input(s).addEventListener('input', () => { if (!input(s).value) find(s); });
}
el('try-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const none = ['a', 'b'].filter((s) => !input(s).value.trim());
  if (none.length === 2) { input('a').focus(); return; }
  pressed = true; const on = document.activeElement;
  for (const s of ['a', 'b']) if (input(s).value.trim() && (!sides[s].r || asked[s] !== input(s).value)) find(s);
  if (none.length) input(none[0]).focus(); else if (on && on.tagName === 'INPUT' && innerWidth < 900) on.blur();
});
document.querySelectorAll('[data-try]').forEach((b) => b.addEventListener('click', () => { pressed = true; const v = b.dataset.try.split('|'); ['a', 'b'].forEach((s, i) => { input(s).value = v[i]; find(s); }); }));
