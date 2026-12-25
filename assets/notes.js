// NoteMatch: note dictionary, note parsing and similarity. Pure functions, no DOM.
(function (root) {
  const N = (root.NM = root.NM || {});

  N.GROUPS = { citrus: 'Citrus', fruity: 'Fruity', green: 'Green and herbal', floral: 'Floral', spicy: 'Spicy', woody: 'Woody', amber: 'Amber and resin', gourmand: 'Sweet and gourmand', musk: 'Musk and powder', leather: 'Leather and smoke', aquatic: 'Fresh and aquatic' };

  // label | group | Arabic | other names (comma separated)
  const RAW = `
Bergamot|citrus|برغموت|bergamotto,البرغموت
Lemon|citrus|ليمون|citron,lemon zest,limone
Lime|citrus|لايم|key lime,ليم
Orange|citrus|برتقال|sweet orange,blood orange,orange zest,orange peel
Bitter Orange|citrus|نارنج|bigarade
Mandarin|citrus|يوسفي|mandarin orange,tangerine,clementine,مندرين
Grapefruit|citrus|جريب فروت|pink grapefruit,pomelo,غريب فروت,كريب فروت
Yuzu|citrus|يوزو|
Citrus|citrus|حمضيات|citruses,citrus notes,citrus fruits,citrus accord
Petitgrain|citrus|بيتي غرين|petit grain
Verbena|citrus|رعي الحمام|lemon verbena
Apple|fruity|تفاح|green apple,red apple
Pear|fruity|كمثرى|اجاص
Peach|fruity|خوخ|white peach,دراق
Apricot|fruity|مشمش|
Plum|fruity|برقوق|prune
Raspberry|fruity|توت العليق|
Strawberry|fruity|فراولة|
Blackcurrant|fruity|كشمش اسود|black currant,cassis,blackcurrant bud,كاسيس
Red Berries|fruity|توت احمر|berries,red fruits,red berry,forest fruits,blackberry,blueberry,توت
Cherry|fruity|كرز|black cherry,sour cherry
Pineapple|fruity|اناناس|
Mango|fruity|مانجو|
Passionfruit|fruity|باشن فروت|passion fruit,maracuja
Lychee|fruity|ليتشي|litchi
Melon|fruity|شمام|watermelon,cantaloupe,بطيخ
Coconut|fruity|جوز الهند|coconut milk,coconut water
Fig|fruity|تين|fig leaf,fig tree
Pomegranate|fruity|رمان|
Grape|fruity|عنب|
Rhubarb|fruity|راوند|
Quince|fruity|سفرجل|
Fruits|fruity|فواكه|fruity notes,fruit,fruity,tropical fruits,فاكهة
Lavender|green|خزامى|lavandin,لافندر
Mint|green|نعناع|peppermint,spearmint
Sage|green|مريمية|clary sage
Basil|green|ريحان|
Rosemary|green|اكليل الجبل|
Thyme|green|زعتر|
Geranium|green|جيرانيوم|pelargonium,ابرة الراعي
Artemisia|green|شيح|wormwood,mugwort,armoise
Tea|green|شاي|green tea,black tea,white tea,mate,شاي اخضر
Violet Leaf|green|ورق البنفسج|violet leaves
Galbanum|green|قنة|
Green Notes|green|نفحات خضراء|green leaves,grass,green accord,cut grass
Juniper|green|عرعر|juniper berries,juniper berry,gin
Fern|green|سرخس|fougere
Tobacco Blossom|green|زهر التبغ|
Rose|floral|ورد|damask rose,turkish rose,bulgarian rose,taif rose,taifi rose,may rose,rose petals,rosa damascena,rose de mai,ورد طائفي,ورد جوري,الورد الطائفي,وردة,روز
Jasmine|floral|ياسمين|jasmin,jasmine sambac,sambac,arabian jasmine,فل
Orange Blossom|floral|زهر البرتقال|orange flower,african orange flower,زهرة البرتقال
Neroli|floral|نيرولي|
Ylang Ylang|floral|يلانغ|ylang,ylang-ylang,يلانج
Tuberose|floral|مسك الروم|
Iris|floral|سوسن|orris,orris root,ايريس
Violet|floral|بنفسج|
Lily of the Valley|floral|زنبق الوادي|muguet,lily-of-the-valley,lilybelle
Lily|floral|زنبق|casablanca lily,water lily
Peony|floral|فاوانيا|peonies
Freesia|floral|فريزيا|
Gardenia|floral|غاردينيا|جاردينيا
Orchid|floral|اوركيد|vanilla orchid,اوركيدا
Magnolia|floral|ماغنوليا|مغنوليا
Osmanthus|floral|اوسمانثوس|
Heliotrope|floral|هليوتروب|
Honeysuckle|floral|زهر العسل|
Carnation|floral|قرنفل زهري|
Frangipani|floral|فرانجيباني|plumeria
Cherry Blossom|floral|زهر الكرز|sakura
Mahonial|floral||
Lotus|floral|لوتس|
White Flowers|floral|زهور بيضاء|white florals,white floral,white flower
Floral Notes|floral|زهور|flowers,floral,flower,floral bouquet,florals,نفحات زهرية,ازهار
Saffron|spicy|زعفران|safran
Cardamom|spicy|هيل|cardamon,حبهان
Cinnamon|spicy|قرفة|cassia
Clove|spicy|قرنفل|cloves
Nutmeg|spicy|جوزة الطيب|mace
Ginger|spicy|زنجبيل|
Black Pepper|spicy|فلفل اسود|pepper,فلفل
Pink Pepper|spicy|فلفل وردي|pink peppercorn,pink peppercorns
Sichuan Pepper|spicy|فلفل سيشوان|szechuan pepper,timur
Cumin|spicy|كمون|
Coriander|spicy|كزبرة|
Anise|spicy|يانسون|star anise,aniseed,licorice,liquorice
Spices|spicy|توابل|spicy notes,spice,spicy,oriental spices,بهارات
Oud|woody|عود|agarwood,aoud,oudh,oud wood,cambodian oud,indian oud,dehn al oud,العود,دهن العود,عود كمبودي,عود هندي
Sandalwood|woody|صندل|sandal,mysore sandalwood,santal,خشب الصندل
Cedarwood|woody|ارز|cedar,cedar wood,virginia cedar,atlas cedar,خشب الارز
Vetiver|woody|فيتيفر|vetyver,نجيل الهند
Patchouli|woody|باتشولي|patchouly
Guaiac Wood|woody|خشب الغاياك|gaiac wood,guaiacwood,guaiac,gaiac
Oakmoss|woody|طحلب البلوط|oak moss,moss,evernyl,طحلب
Cypress|woody|سرو|
Pine|woody|صنوبر|fir,fir balsam,balsam fir,pine needles
Birch|woody|بتولا|
Cashmere Wood|woody|خشب الكشمير|cashmere,cashmeran,كشمير
Ebony|woody|ابنوس|
Papyrus|woody|بردي|
Akigalawood|woody|اكيغالا وود|akigala wood
Woody Notes|woody|اخشاب|woods,woody,wood,precious woods,dry wood,white woods,driftwood,خشب,نفحات خشبية
Amber|amber|عنبر|amber accord,warm amber,ambre,العنبر
Ambergris|amber|عنبر حوت|grey amber,gray amber,ambregris
Ambroxan|amber|امبروكسان|ambrox,ambroxide,ambrofix,ambroxane
Amberwood|amber|خشب العنبر|amber wood,ambery woods,ambery wood
Frankincense|amber|لبان|olibanum,luban
Incense|amber|بخور|bakhoor,bukhoor,بخور عربي
Myrrh|amber|مر|opoponax
Benzoin|amber|جاوي|siam benzoin
Labdanum|amber|لادن|cistus,rockrose,cistus labdanum
Resins|amber|راتنج|resin,balsamic notes,balsam,resinous notes,elemi,tolu balsam,peru balsam,styrax
Vanilla|gourmand|فانيليا|madagascar vanilla,bourbon vanilla,vanilla bean,vanilla absolute,فانيلا
Tonka Bean|gourmand|فول التونكا|tonka,coumarin,تونكا
Caramel|gourmand|كراميل|toffee,burnt sugar
Praline|gourmand|برالين|
Chocolate|gourmand|شوكولاتة|cacao,cocoa,dark chocolate,كاكاو
Coffee|gourmand|قهوة|espresso,arabic coffee
Honey|gourmand|عسل|beeswax
Dates|gourmand|تمر|date,date fruit,date palm
Almond|gourmand|لوز|bitter almond
Hazelnut|gourmand|بندق|pistachio,nuts,nutty notes,فستق
Milk|gourmand|حليب|cream,milky notes,lactonic notes
Marshmallow|gourmand|مارشميلو|
Sugar|gourmand|سكر|cotton candy,candy,brown sugar
Rum|gourmand|رم|cognac,whiskey,whisky,brandy
Sweet Notes|gourmand|نفحات حلوة|gourmand,gourmand notes,sweet accord,sweet,sweetness
Musk|musk|مسك|white musk,white musks,musks,black musk,skin musk,musky notes,ambrette,المسك,مسك ابيض
Powdery Notes|musk|نفحات بودرية|powder,powdery,powdery accord,بودرة
Clean Notes|musk|نفحات نظيفة|soap,soapy notes,clean cotton,aldehydes,cotton,linen
Leather|leather|جلد|leather accord,saffiano,جلود
Suede|leather|شمواه|white suede
Tobacco|leather|تبغ|tobacco leaf,tobacco leaves
Smoke|leather|دخان|smoky notes,smoky,birch tar
Castoreum|leather|كاستوريوم|animalic notes,civet
Sea Notes|aquatic|نفحات بحرية|marine notes,sea salt,salt,aquatic notes,marine,sea water,seawater,water notes,ocean,calone,seaweed,watery notes,ملح البحر
Ozonic Notes|aquatic|نفحات هوائية|ozone,fresh air,air
Fresh Notes|aquatic|نفحات منعشة|fresh,freshness,fresh accord`;

  const AR = /[\u0600-\u06FF]/;
  function norm(s) {
    let t = String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
    t = t.replace(/[\u064B-\u065F\u0640\u200e\u200f]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    t = t.replace(/[^a-z\u0600-\u06FF]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (AR.test(t)) t = t.split(' ').map((w) => (w.length > 4 && w.startsWith('ال') ? w.slice(2) : w)).join(' ');
    return t;
  }

  const byKey = new Map();
  N.NOTES = RAW.trim().split('\n').map((line) => {
    const [label, group, ar, syn] = line.split('|');
    const n = { id: norm(label), label, group, ar };
    [label, ar].concat((syn || '').split(',')).filter(Boolean).forEach((k) => { const key = norm(k); if (key && !byKey.has(key)) byKey.set(key, n); });
    return n;
  });
  const KEYS = Array.from(byKey.keys()).sort((a, b) => b.length - a.length);
  const FILLER = /\b(notes?|accords?|absolute|essence|oil|extract|facets?|hints?|touch|of|the|a|an|natural|fresh|pure|rich|warm|soft|creamy|dark|calabrian|sicilian|italian|indian|egyptian|moroccan|haitian|indonesian|australian|madagascan|french|tunisian|arabian|african|chinese|java|ceylon|noble|precious)\b/g;

  // "Calabrian bergamot" -> { id, label, group, known }. Unknown names are kept as the user wrote them.
  N.resolve = function (text) {
    const raw = String(text || '').replace(/\s+/g, ' ').trim();
    const k = norm(raw);
    if (!k) return null;
    let hit = byKey.get(k);
    if (!hit) { const s = k.replace(FILLER, ' ').replace(/\s+/g, ' ').trim(); hit = s && byKey.get(s); }
    if (!hit) { const p = ' ' + k + ' '; const key = KEYS.find((x) => x.length > 2 && p.includes(' ' + x + ' ')); hit = key && byKey.get(key); }
    if (hit) return { id: hit.id, label: hit.label, group: hit.group, ar: hit.ar, known: true };
    return { id: k, label: raw.slice(0, 40).replace(/(^|\s)([a-z])/g, (m, a, b) => a + b.toUpperCase()), group: '', ar: '', known: false };
  };
  N.noteLabel = (label, lang) => {
    const r = N.resolve(label);
    if (!r || !r.known || !r.ar || !lang || lang === 'en') return label;
    return lang === 'ar' ? r.ar : label + ' · ' + r.ar;
  };

  // A typed list ("rose, oud and amber") -> unique labels.
  N.splitNotes = function (text) {
    const out = [], seen = new Set();
    String(text || '').split(/[,،;\n\r•·|/+]|\s&\s|\sand\s|\sو\s/i).forEach((x) => {
      const t = x.replace(/^[\s\-–:.]+|[\s.\-–:]+$/g, '');
      if (!t || t.length > 40) return;
      const r = N.resolve(t);
      if (r && !seen.has(r.id)) { seen.add(r.id); out.push(r.label); }
    });
    return out.slice(0, 30);
  };

  // ---- reading notes out of page text ----
  const TIER = [
    ['top', /^(?:the\s+)?(?:top|head|opening)(?:\s+notes?)?(?:\s+of)?$/i, /\b(?:the\s+)?(?:top|head|opening)\s+notes?\b(?:\s+(?:are|is|of|include))?\s*[:\-–]?/gi],
    ['heart', /^(?:the\s+)?(?:heart|middle|mid)(?:\s+notes?)?(?:\s+of)?$/i, /\b(?:the\s+)?(?:heart|middle|mid)\s+notes?\b(?:\s+(?:are|is|of|include))?\s*[:\-–]?/gi],
    ['base', /^(?:the\s+)?(?:base|dry\s*down|bottom)(?:\s+notes?)?(?:\s+of)?$/i, /\b(?:the\s+)?(?:base|dry\s*down|bottom)\s+notes?\b(?:\s+(?:are|is|of|include))?\s*[:\-–]?/gi],
  ];
  const TIER_AR = [['top', /(?:النفحات|المكونات|النوتات|نفحات|مكونات|نوتات)\s+(?:العليا|العلوية|الافتتاحية|عليا)\s*[:\-–]?/g], ['heart', /(?:النفحات|المكونات|النوتات|نفحات|مكونات|نوتات)\s+(?:الوسطى|القلبية|القلب|وسطى)\s*[:\-–]?/g], ['base', /(?:النفحات|المكونات|النوتات|نفحات|مكونات|نوتات)\s+(?:الأساسية|القاعدية|القاعدة|الاساسية|أساسية)\s*[:\-–]?/g]];

  function markers(text) {
    const out = [];
    let pos = 0;
    text.split('\n').forEach((line) => {
      const t = line.trim().replace(/[:\-–]+$/, '').trim();
      TIER.forEach(([tier, whole]) => { if (whole.test(t)) out.push({ tier, at: pos, end: pos + line.length }); });
      const lead = line.match(/^\s*(top|heart|middle|base)\s*[:–-]\s*(?=\S)/i);
      if (lead) out.push({ tier: /top/i.test(lead[1]) ? 'top' : /base/i.test(lead[1]) ? 'base' : 'heart', at: pos, end: pos + lead[0].length });
      pos += line.length + 1;
    });
    TIER.forEach(([tier, , inline]) => { inline.lastIndex = 0; let m; while ((m = inline.exec(text))) out.push({ tier, at: m.index, end: m.index + m[0].length }); });
    TIER_AR.forEach(([tier, re]) => { re.lastIndex = 0; let m; while ((m = re.exec(text))) out.push({ tier, at: m.index, end: m.index + m[0].length }); });
    out.sort((a, b) => a.at - b.at || b.end - a.end);
    return out.filter((m, i) => i === 0 || m.at >= out[i - 1].end || (m.tier !== out[i - 1].tier && m.at > out[i - 1].at));
  }

  // Notes inside one tier's text. Stops when the text stops looking like a list of notes.
  function segNotes(seg) {
    const out = [], seen = new Set();
    let misses = 0;
    for (const lineRaw of seg.split('\n')) {
      const line = lineRaw.trim().replace(/^[:\-–•.\s]+/, '');
      if (!/[a-z\u0600-\u06FF]/i.test(line)) continue;
      const sentence = line.split(/\.(?:\s|$)/)[0];
      const listed = /[,،;•|]/.test(sentence);
      let got = 0;
      sentence.split(/[,،;•·|/+]|\s&\s|\sand\s|\swith\s|\sو\s?/i).forEach((x) => {
        const t = x.trim().replace(/[:.]+$/, '');
        if (!t || t.length > 45 || /\d/.test(t)) return;
        const words = t.split(/\s+/).length;
        const r = N.resolve(t);
        if (!r || (!r.known && !(listed && words <= 3)) || (r.known && words > 5)) return;
        got++;
        if (!seen.has(r.id)) { seen.add(r.id); out.push(r.label); }
      });
      if (got) misses = 0; else if (out.length || ++misses >= 4) break;
      if (out.length >= 15) break;
    }
    return out;
  }

  N.parseNotes = function (text) {
    const t = String(text || '');
    const ms = markers(t);
    let best = null;
    for (let i = 0; i < ms.length; i++) {
      const got = { top: [], heart: [], base: [] };
      for (let j = i; j < ms.length; j++) {
        if (j > i && (ms[j].at - ms[j - 1].at > 700 || got[ms[j].tier].length)) break;
        const stop = Math.min(j + 1 < ms.length ? ms[j + 1].at : t.length, ms[j].end + 500);
        got[ms[j].tier] = segNotes(t.slice(ms[j].end, stop));
      }
      const tiers = ['top', 'heart', 'base'].filter((k) => got[k].length).length;
      const count = got.top.length + got.heart.length + got.base.length;
      if (tiers >= 2 && count >= 3 && (!best || tiers > best.tiers)) best = { tiers, count, notes: Object.assign(got, { other: [] }), how: 'pyramid' };
      if (best && best.tiers === 3) break;
    }
    if (best) return best;
    // "Fragrance notes: rose, oud, amber"
    const re = /(?:^|\n|\.\s)\s*(?:(?:fragrance|scent|olfactory|key|main|perfume)\s+)?notes?\s*[:\n]([^]{3,260})/gi;
    let m;
    while ((m = re.exec(t))) { const l = segNotes(m[1]); if (l.length >= 2) return { tiers: 0, count: l.length, notes: { top: [], heart: [], base: [], other: l }, how: 'list' }; }
    return null;
  };

  // Note words mentioned in a description. A guess, so the panel asks the user to check it.
  N.guessNotes = function (text) {
    const p = ' ' + norm(text) + ' ';
    const taken = [], out = [];
    const generic = /^(sweet|fresh|clean|warm|floral|woody|spicy|air|date|sea|salt|cream|flower|flowers|wood|woods|smoky|spice|fruit|fruity|nuts|soap|cotton|grass|candy|ocean|powder|marine|fresh air|spices|mate|sugar)$/;
    for (const k of KEYS) {
      if (k.length < 3 || generic.test(k)) continue;
      const i = p.indexOf(' ' + k + ' ');
      if (i < 0 || taken.some(([a, b]) => i < b && i + k.length + 1 > a)) continue;
      taken.push([i, i + k.length + 1]);
      const n = byKey.get(k);
      if (!out.some((o) => o.n === n)) out.push({ i, n });
    }
    return out.sort((a, b) => a.i - b.i).map((o) => o.n.label).slice(0, 12);
  };

  // ---- similarity ----
  // Base notes last longest, so they count most. Notes with no tier sit in the middle.
  const W = { top: 1, heart: 1.5, base: 2, other: 1.5 };
  const NEAR = 0.35; // credit for a different note from the same group, e.g. cedar and sandalwood
  N.TIERS = ['top', 'heart', 'base', 'other'];
  N.TIER_NAMES = { top: 'Top', heart: 'Heart', base: 'Base', other: 'Notes' };
  N.weights = function (p) {
    const m = new Map();
    N.TIERS.forEach((t) => ((p.notes && p.notes[t]) || []).forEach((l) => {
      const r = N.resolve(l);
      if (!r) return;
      const e = m.get(r.id);
      if (!e || W[t] > e.w) m.set(r.id, { id: r.id, label: r.label, group: r.group, tier: t, w: W[t] });
    }));
    return m;
  };
  N.compare = function (a, b) {
    const A = N.weights(a), B = N.weights(b);
    const sum = (m) => Array.from(m.values()).reduce((s, x) => s + x.w, 0);
    const shared = [], onlyA = [], onlyB = [];
    let hit = 0;
    A.forEach((x, id) => { const y = B.get(id); if (y) { shared.push(x.label); hit += Math.min(x.w, y.w); } else onlyA.push(x); });
    B.forEach((y, id) => { if (!A.has(id)) onlyB.push(y); });
    const pool = onlyB.slice();
    let near = 0;
    onlyA.forEach((x) => { const i = x.group ? pool.findIndex((y) => y.group === x.group) : -1; if (i > -1) { near += NEAR * Math.min(x.w, pool[i].w); pool.splice(i, 1); } });
    const total = sum(A) + sum(B);
    const score = total ? Math.min(100, Math.round((200 * (hit + near)) / total)) : null;
    return { score: A.size && B.size ? score : null, shared, onlyA: onlyA.map((x) => x.label), onlyB: onlyB.map((x) => x.label), thin: Math.min(A.size, B.size) < 3 };
  };
  N.verdict = (s) => (s == null ? 'Add notes to compare' : s >= 75 ? 'Very close notes' : s >= 50 ? 'Similar notes' : s >= 30 ? 'Some notes in common' : 'Different notes');
  N.noteCount = (p) => N.weights(p).size;
  N.allNotes = (p) => Array.from(N.weights(p).values());
  // Heaviest notes first, used to search the internet for perfumes built on the same notes.
  N.keyNotes = (p) => N.allNotes(p).filter((x) => x.group && !/ notes$|^(citrus|fruits|spices|resins|musk|amber)$/i.test(x.label)).sort((x, y) => y.w - x.w).map((x) => x.label);

  if (typeof module !== 'undefined' && module.exports) module.exports = N;
})(typeof self !== 'undefined' ? self : globalThis);
