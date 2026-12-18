// Run from the project folder: npm install jsdom && node test.js
const { JSDOM, ResourceLoader, VirtualConsole } = require('jsdom');
class Local extends ResourceLoader { fetch(url,o){ return url.startsWith('file:') ? super.fetch(url,o) : null; } }
const vc = new VirtualConsole(); vc.on('jsdomError', e => { if(!/Could not load link|Not implemented: window\.scrollTo/.test(e.message)) console.error(e.message); });
const path = require('path');
const assert = require('assert');
const store = {};               // shared localStorage across page loads
// Text of the example sentences shown in a card (without the A1…C2 level tags).
// The word shown in the Random box: { part, k, title, it, set } (the topic + word identify it exactly).
function rwEntry(w){
  const d = w.document, m = /^Part ([12]) · (\d{4}) · /.exec(d.getElementById('rw-topic').textContent);
  assert.ok(m, 'topic line: ' + d.getElementById('rw-topic').textContent);
  const data = m[1] === '1' ? w.VOCAB_DATA_PART1 : w.VOCAB_DATA, ex = m[1] === '1' ? w.VOCAB_EXAMPLES_PART1 : w.VOCAB_EXAMPLES;
  const word = d.getElementById('rw-word').textContent, t = data[m[2]];
  const it = t.words.find(x => x.w === word);
  assert.ok(it, 'word exists: ' + word);
  return { part: m[1], k: m[2], title: t.title, it, set: (ex[m[2]] || {})[word] };
}
// Popup example sentences of one meaning (.wi-m): compare with the examples of its source topic,
// grouped A (A1, A2), B (B1, B2), C (C1, C2); only levels with a sentence, only groups with a sentence.
function checkPopupExamples(w, m){
  const src = m.querySelector('.wi-src a').getAttribute('href');
  const q = new URLSearchParams(src.split('?')[1]), part = q.get('part') === '1' ? '1' : '2';
  const set = (((part === '1' ? w.VOCAB_EXAMPLES_PART1 : w.VOCAB_EXAMPLES) || {})[q.get('topic')] || {})[q.get('word')];
  const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const want = ['A', 'B', 'C'].map(g => ({ g, rows: levels.map((lv, i) => ({ lv, en: set && set[i] })).filter(x => x.lv[0] === g && x.en) }))
    .filter(x => x.rows.length);
  const box = m.querySelector('.wi-exs');
  if (!want.length) { assert.ok(!box, 'no example block without sentences: ' + src); return want; }
  assert.ok(box, 'example block: ' + src);
  // placed after the UZ / EN lines and before the source line
  assert.strictEqual(box.nextElementSibling, m.querySelector('.wi-src'));
  assert.ok(box.previousElementSibling.classList.contains('wi-row'));
  const groups = [...box.children];
  assert.deepStrictEqual(groups.map(g => g.className), want.map(() => 'wi-exg'));
  assert.deepStrictEqual(groups.map(g => g.dataset.g), want.map(x => x.g), src);
  groups.forEach((g, i) => {
    assert.strictEqual(g.querySelector('.wi-g').textContent, want[i].g);
    assert.strictEqual(g.querySelector('.wi-g').title, 'Level ' + want[i].g);
    const rows = [...g.querySelectorAll('.wi-ex')];
    assert.deepStrictEqual(rows.map(r => r.querySelector('.wi-lv').textContent), want[i].rows.map(x => x.lv), src);
    assert.deepStrictEqual(rows.map(r => r.querySelector('.t').textContent), want[i].rows.map(x => x.en), src);
  });
  return want;
}
// Popup row of a synonym-dictionary word (green, not in any topic): compare with VocabInfo.extraEntry (extra/<letter>.js).
function checkExtraRow(w, row){
  const word = row.dataset.w, e = w.VocabInfo.extraEntry(word);
  assert.ok(e, 'dictionary entry loaded: ' + word);
  assert.ok(row.classList.contains('wi-xword'), word + ' is shown as a dictionary word');
  assert.strictEqual(row.querySelector('.wi-pos').textContent, e.p, word);
  assert.strictEqual(row.querySelector('.wi-ipa').textContent, e.ipa, word);
  assert.strictEqual(row.querySelector('.wi-tr').textContent, e.tr, word);
  assert.strictEqual(row.querySelector('.wi-def').textContent, e.def, word);
  assert.deepStrictEqual([...row.querySelectorAll('.wi-exg')].map(g => g.dataset.g), ['A', 'B', 'C'], word);
  assert.deepStrictEqual([...row.querySelectorAll('.wi-ex .wi-lv')].map(x => x.textContent), ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'], word);
  assert.deepStrictEqual([...row.querySelectorAll('.wi-ex .t')].map(x => x.textContent), e.lv, word);
  assert.deepStrictEqual([...row.querySelectorAll('.wi-exuz')].map(x => x.textContent.slice(2)), e.uz, word);
  assert.strictEqual(row.querySelector('.wi-src').textContent, 'Synonym dictionary · not in a topic', word);
}
const exTexts = el => [...el.querySelectorAll('.entry-ex, .rw-ex')].map(e => (e.querySelector('.ex-t, .rw-t') || e).textContent);
async function load(url, setup){
  const dom = await JSDOM.fromFile(path.join(__dirname, url.split('?')[0]), {
    url: 'file://' + path.join(__dirname, url),
    runScripts: 'dangerously', resources: new Local(), virtualConsole: vc,
    beforeParse(w){
      const ls = { getItem:k=>k in store?store[k]:null, setItem:(k,v)=>{store[k]=String(v)}, removeItem:k=>{delete store[k]} };
      Object.defineProperty(w,'localStorage',{value:ls});
      w.matchMedia = () => ({ matches:false });
      w.__errors = []; w.addEventListener('error', e => w.__errors.push(e.message));
      if (setup) setup(w);         // e.g. replace window.confirm before the page scripts run
    }
  });
  await new Promise(r => dom.window.addEventListener('load', r));
  assert.deepStrictEqual(dom.window.__errors, [], 'JS errors: ' + dom.window.__errors);
  return dom.window;
}
(async () => {
  // index page: Part 2 by default, Part 1 / Part 2 switch (remembered)
  let w = await load('index.html');
  const P2 = Object.keys(w.VOCAB_DATA), P1 = Object.keys(w.VOCAB_DATA_PART1);
  assert.strictEqual(P2.length, 127);                  // 0001-0080 + the new topics 0081-0106, 0107-0112, 0113-0120 and 0121-0127
  assert.strictEqual(P1.length, 508);
  const cardKeys = () => [...w.document.querySelectorAll('.topic-card')].map(a => a.getAttribute('href'));
  assert.deepStrictEqual(cardKeys(), P2.map(k => `topic.html?topic=${k}`));
  w.document.querySelector('.part-btn[data-part="1"]').click();
  assert.deepStrictEqual(cardKeys(), P1.map(k => `topic.html?topic=${k}&part=1`));
  assert.strictEqual(store['vocab-part'], '1');
  w = await load('index.html');                                    // remembered
  assert.strictEqual(w.document.querySelectorAll('.topic-card').length, 508);
  w.document.querySelector('.part-btn[data-part="2"]').click();
  assert.strictEqual(w.document.querySelectorAll('.topic-card').length, 127);
  assert.strictEqual(store['vocab-part'], '2');

  // topics render, examples default to original: every Part 2 topic, and every 25th Part 1 topic plus the last
  // (each page load parses all data files, so all 508 Part 1 topics would take a long time)
  const pages = P2.map(k => ['2', k]).concat(P1.filter((k, i) => i % 25 === 0 || i === P1.length - 1).map(k => ['1', k]));
  for (const [part, k] of pages) {
    const t = await load(`topic.html?topic=${k}${part === '1' ? '&part=1' : ''}`);
    const topic = (part === '1' ? t.VOCAB_DATA_PART1 : t.VOCAB_DATA)[k], name = `Part ${part} ${k}`;
    const entries = t.document.querySelectorAll('.entry');
    assert.strictEqual(entries.length, topic.words.length, name);
    assert.strictEqual(t.document.getElementById('topic-title').textContent, topic.title, name);
    assert.deepStrictEqual([...t.document.querySelectorAll('.level-btn')].map(b => b.textContent), ['A', 'B', 'C']);
    assert.strictEqual(entries[0].querySelectorAll('.status-btn').length, 3);
    assert.strictEqual(entries[0].querySelectorAll('.today-btn').length, 1);
    assert.strictEqual(entries[0].querySelectorAll('.last-btn').length, 1);
    assert.ok(entries[0].querySelector('.dict-link').href.startsWith('https://www.oxfordlearnersdictionaries.com/search/english/?q='));
    assert.strictEqual(entries[0].querySelector('.entry-ex').textContent, topic.words[0].ex, name);
    // Uzbek translation of the original example ("EX" in the topic's translation file): one for every word,
    // shown directly under the English sentence (the English stays unchanged)
    { const tr = await t.loadTopicTranslations(part, k);
      await new Promise(r => setTimeout(r, 0));                 // the page redraws when the file has loaded
      assert.deepStrictEqual(Object.keys(tr.EX || {}).sort(), topic.words.map(x => x.w).sort(), name + ': EX for every word');
      [...t.document.querySelectorAll('.entry')].forEach((c, i) => {
        const x = topic.words[i], ex = c.querySelector('.entry-ex');
        assert.ok(tr.EX[x.w].trim() && tr.EX[x.w] !== x.ex, name + ' ' + x.w);
        assert.strictEqual(ex.textContent, x.ex, name + ' ' + x.w);
        assert.ok(ex.nextElementSibling && ex.nextElementSibling.classList.contains('entry-uzex'), name + ' ' + x.w + ': UZ line under the sentence');
        assert.strictEqual(ex.nextElementSibling.querySelector('.uz').textContent, 'UZ' + tr.EX[x.w], name + ' ' + x.w);
        assert.strictEqual(c.querySelectorAll('.entry-uzex').length, 1);
      }); }
    // sequence number in the top-right corner: 1…n in topic order, one per card, hidden from screen readers
    const nos = [...entries].map(e => e.querySelectorAll('.entry-no'));
    assert.ok(nos.every(n => n.length === 1), name + ': one number per card');
    assert.deepStrictEqual(nos.map(n => n[0].textContent), topic.words.map((x, i) => String(i + 1)), name);
    assert.strictEqual(entries[0].firstElementChild.className, 'entry-no');
    assert.strictEqual(entries[0].querySelector('.entry-no').getAttribute('aria-hidden'), 'true');
    // no list of topics at the bottom of the page: the word cards are followed directly by the footer
    assert.strictEqual(t.document.getElementById('topic-nav'), null, name);
    assert.strictEqual(t.document.querySelectorAll('.topic-nav').length, 0, name);
    assert.deepStrictEqual([...t.document.querySelector('main .wrap').children].map(e => e.id), ['count', 'entries', 'no-results'], name);
    assert.strictEqual(t.document.querySelector('main').nextElementSibling.tagName, 'FOOTER');
    assert.strictEqual([...t.document.querySelectorAll('main a[href^="topic.html"], footer a[href^="topic.html"]')].length, 0, name + ': no topic links');
    assert.strictEqual(t.document.querySelector('nav a.back').getAttribute('href'), 'index.html?part=' + part);   // the way back to all topics stays
  }
  // Part 1 examples follow the level buttons too
  w = await load('topic.html?topic=0001&part=1');
  w.document.querySelector('.level-btn[data-level="C"]').click();
  { const it = w.VOCAB_DATA_PART1['0001'].words[0];
    assert.deepStrictEqual(exTexts(w.document.querySelector('.entry')), w.VOCAB_EXAMPLES_PART1['0001'][it.w].slice(4, 6)); }
  w.document.querySelector('.level-btn[data-level="C"]').click();
  assert.strictEqual(store['vocab-level'], '[]');

  // Level buttons live in the nav row, directly before the Random button
  { const d = (await load('topic.html?topic=0002')).document;
    const bar = d.getElementById('level-bar'), rnd = d.querySelector('nav [data-random-word]');
    assert.ok(bar.closest('nav') && bar.parentElement === rnd.parentElement, 'same row as Random');
    assert.strictEqual(bar.nextElementSibling, rnd);
    assert.ok(!d.querySelector('header .level-bar'), 'removed from header'); }

  // CEFR level groups (A = A1 + A2, B = B1 + B2, C = C1 + C2): independent on/off buttons, any combination
  w = await load('topic.html?topic=0004');
  const first = w.VOCAB_DATA['0004'].words[0], set = w.VOCAB_EXAMPLES['0004'][first.w];
  const card = () => w.document.querySelector('.entry');
  const tags = () => [...card().querySelectorAll('.ex-lv')].map(e => e.textContent);
  const lvBtn = g => w.document.querySelector(`.level-btn[data-level="${g}"]`);
  const activeGroups = () => [...w.document.querySelectorAll('.level-btn.active')].map(b => b.dataset.level);
  const count = () => w.document.getElementById('count').textContent;
  // one group
  lvBtn('B').click();
  assert.deepStrictEqual(activeGroups(), ['B']);
  assert.strictEqual(lvBtn('B').getAttribute('aria-pressed'), 'true');
  assert.deepStrictEqual(exTexts(card()), [set[2], set[3]]);
  assert.deepStrictEqual(tags(), ['B1', 'B2']);
  assert.match(count(), / · B1 \+ B2 examples$/);
  assert.strictEqual(store['vocab-level'], '["B"]');
  // reload: persisted
  w = await load('topic.html?topic=0004');
  assert.deepStrictEqual(activeGroups(), ['B']);
  assert.deepStrictEqual(exTexts(card()), [set[2], set[3]]);
  // B off, then C on, then A on: A + C shows A1, A2, C1, C2 (always in A1 → C2 order)
  lvBtn('B').click();
  assert.deepStrictEqual(activeGroups(), []);
  assert.deepStrictEqual(exTexts(card()), [first.ex]);
  lvBtn('C').click();
  assert.deepStrictEqual(activeGroups(), ['C']);
  assert.deepStrictEqual(exTexts(card()), [set[4], set[5]]);
  lvBtn('A').click();
  assert.deepStrictEqual(activeGroups(), ['A', 'C']);
  assert.strictEqual(lvBtn('B').getAttribute('aria-pressed'), 'false');
  assert.deepStrictEqual(exTexts(card()), [set[0], set[1], set[4], set[5]]);
  assert.deepStrictEqual(tags(), ['A1', 'A2', 'C1', 'C2']);
  assert.match(count(), / · A1 \+ A2 \+ C1 \+ C2 examples$/);
  assert.strictEqual(store['vocab-level'], '["A","C"]');
  w = await load('topic.html?topic=0004');                 // the combination is persisted
  assert.deepStrictEqual(activeGroups(), ['A', 'C']);
  assert.deepStrictEqual(tags(), ['A1', 'A2', 'C1', 'C2']);
  // all three
  lvBtn('B').click();
  assert.deepStrictEqual(activeGroups(), ['A', 'B', 'C']);
  assert.deepStrictEqual(exTexts(card()), set.slice(0, 6));
  assert.deepStrictEqual(tags(), ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
  // turning one off keeps the others
  lvBtn('A').click();
  assert.deepStrictEqual(activeGroups(), ['B', 'C']);
  assert.deepStrictEqual(tags(), ['B1', 'B2', 'C1', 'C2']);
  // all off -> original example, no level in the count line
  lvBtn('B').click(); lvBtn('C').click();
  assert.deepStrictEqual(activeGroups(), []);
  assert.deepStrictEqual(exTexts(card()), [first.ex]);
  assert.deepStrictEqual(tags(), []);
  assert.doesNotMatch(count(), /examples/);
  assert.strictEqual(store['vocab-level'], '[]');

  // values saved by older versions: one group ("B") or one level ("B2") open that group;
  // unknown or broken values are ignored
  for (const [saved, want] of [['"B"', ['B']], ['"B2"', ['B']], ['["C","A","Z9",5]', ['A', 'C']], ['null', []], ['{"x":1}', []]]) {
    store['vocab-level'] = saved;
    w = await load('topic.html?topic=0004');
    assert.deepStrictEqual(activeGroups(), want, saved);
  }
  assert.deepStrictEqual(exTexts(card()), [first.ex]);      // last case: nothing on -> original example

  // search still works with a level group active
  w.document.querySelector('.level-btn[data-level="A"]').click();
  const s = w.document.getElementById('search'); s.value = 'cramped'; s.dispatchEvent(new w.Event('input'));
  assert.strictEqual(w.document.querySelectorAll('.entry').length, 1);
  assert.deepStrictEqual(exTexts(card()), w.VOCAB_EXAMPLES['0004']['cramped'].slice(0, 2));
  // the sequence number is the word's position in the topic, kept while searching
  { const pos = w.VOCAB_DATA['0004'].words.findIndex(x => x.w === 'cramped') + 1;
    assert.ok(pos > 1, 'cramped is not the first word, so a renumbered list would show 1');
    assert.strictEqual(card().querySelector('.entry-no').textContent, String(pos));
    s.value = 'train'; s.dispatchEvent(new w.Event('input'));             // three matches (words 6, 10 and the added "carriage", 21): each keeps its own number
    const shown = [...w.document.querySelectorAll('.entry')];
    assert.deepStrictEqual(shown.map(c => c.querySelector('.entry-no').textContent), ['6', '10', '21']);
    const words = w.VOCAB_DATA['0004'].words;
    for (const c of shown)
      assert.strictEqual(c.querySelector('.entry-no').textContent, String(words.findIndex(x => '0004|' + x.w === c.dataset.id) + 1));
    s.value = 'cramped'; s.dispatchEvent(new w.Event('input')); }

  // learning status: set, persist, survive search re-render, switch, clear
  let e = w.document.querySelector('.entry');
  e.querySelector('[data-status="weak"]').click();
  assert.ok(e.classList.contains('is-weak'));
  s.value=''; s.dispatchEvent(new w.Event('input'));
  w = await load('topic.html?topic=0004');
  e = [...w.document.querySelectorAll('.entry')].find(x => x.dataset.id === '0004|cramped');
  assert.ok(e.querySelector('[data-status="weak"]').classList.contains('active'));
  e.querySelector('[data-status="memorized"]').click();
  assert.ok(e.classList.contains('is-memorized') && !e.classList.contains('is-weak'));
  assert.strictEqual(JSON.parse(store['vocab-status'])['0004|cramped'], 'memorized');
  e.querySelector('[data-status="memorized"]').click();       // click again clears
  assert.ok(!('0004|cramped' in JSON.parse(store['vocab-status'])));

  // theme toggle unaffected
  const before = w.document.documentElement.getAttribute('data-theme');
  w.document.getElementById('theme-toggle').click();
  assert.notStrictEqual(store['vocab-theme'], before);
  assert.strictEqual(w.document.documentElement.getAttribute('data-theme'), store['vocab-theme']);

  // corrupt storage must not break the page
  store['vocab-status'] = '{bad'; store['vocab-level'] = '"Z9"';
  w = await load('topic.html?topic=0001');
  assert.strictEqual(w.document.querySelector('.entry-ex').textContent, w.VOCAB_DATA['0001'].words[0].ex);
  // ---- Random word (index + topic pages) ----
  for (const page of ['index.html', 'topic.html?topic=0003']) {
    store['vocab-level'] = 'null';
    w = await load(page);
    const d = w.document, btn = d.querySelector('[data-random-word]');
    assert.ok(btn, 'random button on ' + page);
    const total = [w.VOCAB_DATA, w.VOCAB_DATA_PART1].reduce((n, D) => n + Object.values(D).reduce((m, t) => m + t.words.length, 0), 0);
    assert.strictEqual(total, 15152);   // 14086 - 92 removed people's names + 731 words of topics 0081-0106 + 15 words added to 0001-0004 + 125 words of topics 0107-0112 + 161 words of topics 0113-0120 + 126 words of topics 0121-0127
    assert.strictEqual(w.VocabRandom.poolSize, total);
    const seen = new Set(), parts = new Set(); let prev = null;
    for (let n = 0; n < 400; n++) {
      if (n === 0) btn.click(); else d.getElementById('rw-next').click();
      assert.ok(d.querySelector('.rw-backdrop').classList.contains('open'));
      const e = rwEntry(w), here = `${e.part}|${e.k}|${e.it.w}`;
      assert.notStrictEqual(here, prev, 'no immediate repeat'); prev = here;
      seen.add(e.part + '|' + e.k); parts.add(e.part);
      assert.strictEqual(d.getElementById('rw-topic').textContent, `Part ${e.part} · ${e.k} · ${e.title}`);
      assert.strictEqual(d.getElementById('rw-ipa').textContent, e.it.ipa);
      assert.strictEqual(d.getElementById('rw-pos').textContent, e.it.p);
      assert.strictEqual(d.getElementById('rw-uz').textContent, e.it.tr || e.it.def);
      const en = d.getElementById('rw-en');
      if (e.it.tr) assert.strictEqual(en.textContent, e.it.def);
      else assert.ok(en.querySelector('a').href.includes('oxfordlearnersdictionaries.com'));
      // the English sentence, plus its Uzbek line when the topic's translations are already loaded
      assert.deepStrictEqual(exTexts(d.getElementById('rw-ex')), [e.it.ex]);
      { const cached = w.getTopicTranslations(e.part, e.k), uzs = [...d.querySelectorAll('#rw-ex .rw-uzex')].map(u => u.textContent);
        assert.deepStrictEqual(uzs, cached ? ['UZ' + cached.EX[e.it.w]] : []); }
      assert.strictEqual(d.getElementById('rw-topic').getAttribute('href'), `topic.html?topic=${e.k}${e.part === '1' ? '&part=1' : ''}`);
    }
    // 400 picks from 588 topics: both parts and many different topics (Part 2 alone has only 80)
    assert.deepStrictEqual([...parts].sort(), ['1', '2'], 'words come from both parts');
    assert.ok(seen.size > 100, 'words come from many topics: ' + seen.size);
    // Escape closes
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
    assert.ok(!d.querySelector('.rw-backdrop').classList.contains('open'));
  }
  // Respects the saved CEFR level groups (any combination; older single values map to their group)
  for (const [saved, idx, label] of [
    ['["B"]', [2, 3], 'B1 + B2'], ['"B"', [2, 3], 'B1 + B2'], ['"B2"', [2, 3], 'B1 + B2'],
    ['["A","C"]', [0, 1, 4, 5], 'A1 + A2 + C1 + C2'], ['["A","B","C"]', [0, 1, 2, 3, 4, 5], 'A1 + A2 + B1 + B2 + C1 + C2']]) {
    store['vocab-level'] = saved;
    w = await load('index.html');
    w.document.querySelector('[data-random-word]').click();
    const e = rwEntry(w);
    assert.deepStrictEqual(exTexts(w.document.getElementById('rw-ex')), idx.map(i => e.set[i]), saved);
    assert.deepStrictEqual([...w.document.querySelectorAll('#rw-ex .rw-lv')].map(e => e.textContent), label.split(' + '), saved);
    assert.strictEqual(w.document.getElementById('rw-ex-label').textContent, 'Example · ' + label);
  }
  // Backdrop click closes
  w.document.querySelector('.rw-backdrop').click();
  assert.ok(!w.document.querySelector('.rw-backdrop').classList.contains('open'));

  // ---- Today list ----
  const today = () => JSON.parse(store['vocab-today'] || '[]');
  // Topic page: "☆ Today" after "Need to Learn" toggles the word in the list, separate from the status
  store['vocab-today'] = '[]'; store['vocab-status'] = '{}'; store['vocab-level'] = 'null';
  w = await load('topic.html?topic=0004');
  let cards = [...w.document.querySelectorAll('.entry')];
  const ids = cards.map(c => c.dataset.id);
  for (const c of cards) {
    const btns = [...c.querySelectorAll('.status-group button')];
    assert.deepStrictEqual(btns.map(b => b.textContent), ['Memorized', 'Weak', 'Need to Learn', '☆ Today', '⤓ Last word']);
  }
  const tbtn = i => cards[i].querySelector('.today-btn');
  tbtn(0).click(); tbtn(2).click();
  assert.deepStrictEqual(today(), [ids[0], ids[2]]);
  assert.strictEqual(tbtn(0).textContent, '★ Today');
  assert.strictEqual(tbtn(0).getAttribute('aria-pressed'), 'true');
  assert.ok(tbtn(0).classList.contains('active'));
  tbtn(3).click(); tbtn(3).click();                          // on, then off again
  assert.deepStrictEqual(today(), [ids[0], ids[2]]);
  assert.strictEqual(tbtn(3).textContent, '☆ Today');
  assert.strictEqual(tbtn(3).getAttribute('aria-pressed'), 'false');
  cards[0].querySelector('[data-status="weak"]').click();     // status and Today are independent
  assert.ok(cards[0].classList.contains('is-weak') && tbtn(0).classList.contains('active'));
  assert.deepStrictEqual(today(), [ids[0], ids[2]]);
  const ss = w.document.getElementById('search'); ss.value = 'xyz-nothing'; ss.dispatchEvent(new w.Event('input'));
  ss.value = ''; ss.dispatchEvent(new w.Event('input'));         // survives a re-render
  cards = [...w.document.querySelectorAll('.entry')];
  assert.ok(tbtn(0).classList.contains('active') && tbtn(2).classList.contains('active') && !tbtn(1).classList.contains('active'));
  w = await load('topic.html?topic=0004');                     // persisted
  cards = [...w.document.querySelectorAll('.entry')];
  assert.ok(tbtn(0).classList.contains('active') && tbtn(2).classList.contains('active'));
  store['vocab-today'] = '[]';                                 // changed on the main page -> refreshed on return
  w.dispatchEvent(new w.Event('pageshow'));
  assert.ok(!tbtn(0).classList.contains('active'));
  tbtn(0).click(); tbtn(2).click();
  assert.deepStrictEqual(today(), [ids[0], ids[2]]);

  // Main page: "★ Today (N)" opens the list
  store['vocab-level'] = '["B"]';
  w = await load('index.html');
  let d = w.document;
  const openBtn = d.getElementById('today-open'), panel = d.querySelector('.td-backdrop');
  assert.ok(openBtn, 'Today button on the main page');
  assert.strictEqual(openBtn.querySelector('.today-count').textContent, '(2)');
  assert.ok(!panel.classList.contains('open'));
  openBtn.click();
  assert.ok(panel.classList.contains('open'));
  assert.strictEqual(d.getElementById('td-n').textContent, '2 words');
  let items = [...d.querySelectorAll('.td-item')];
  assert.deepStrictEqual(items.map(i => i.dataset.id), [ids[0], ids[2]]);
  const w0 = w.VOCAB_DATA['0004'].words.find(x => '0004|' + x.w === ids[0]);
  assert.strictEqual(items[0].querySelector('.td-word').textContent, w0.w);
  assert.strictEqual(items[0].querySelector('.td-word').getAttribute('href'), `topic.html?topic=0004&q=${encodeURIComponent(w0.w)}`);
  assert.strictEqual(items[0].querySelector('.td-uz').textContent, w0.tr || w0.def);
  assert.deepStrictEqual([...items[0].querySelectorAll('.td-ex .t')].map(e => e.textContent), w.VOCAB_EXAMPLES['0004'][w0.w].slice(2, 4));
  assert.deepStrictEqual([...items[0].querySelectorAll('.td-ex .lv')].map(e => e.textContent), ['B1', 'B2']);

  // A + C on: the list shows A1, A2, C1, C2
  store['vocab-level'] = '["A","C"]';
  d.getElementById('td-close').click(); openBtn.click();
  items = [...d.querySelectorAll('.td-item')];
  assert.deepStrictEqual([...items[0].querySelectorAll('.td-ex .lv')].map(e => e.textContent), ['A1', 'A2', 'C1', 'C2']);
  assert.deepStrictEqual([...items[0].querySelectorAll('.td-ex .t')].map(e => e.textContent),
    [0, 1, 4, 5].map(i => w.VOCAB_EXAMPLES['0004'][w0.w][i]));

  // Today window: A / B / C buttons (same "vocab-level" setting as the topic pages, any combination)
  const tdLv = g => d.querySelector(`.td-lv[data-level="${g}"]`);
  const tdOn = () => [...d.querySelectorAll('.td-lv.active')].map(b => b.dataset.level);
  const tdTags = () => [...d.querySelector('.td-item').querySelectorAll('.td-ex .lv')].map(e => e.textContent);
  const ex0 = w.VOCAB_EXAMPLES['0004'][w0.w];
  assert.deepStrictEqual([...d.querySelectorAll('#td-levels .td-lv')].map(b => b.textContent), ['A', 'B', 'C']);
  assert.deepStrictEqual(tdOn(), ['A', 'C']);                           // shows the saved setting
  assert.strictEqual(tdLv('A').getAttribute('aria-pressed'), 'true');
  assert.strictEqual(tdLv('B').getAttribute('aria-pressed'), 'false');
  tdLv('B').click();                                                    // A + B + C
  assert.deepStrictEqual(tdOn(), ['A', 'B', 'C']);
  assert.strictEqual(store['vocab-level'], '["A","B","C"]');
  assert.deepStrictEqual(tdTags(), ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
  assert.deepStrictEqual([...d.querySelector('.td-item').querySelectorAll('.td-ex .t')].map(e => e.textContent), ex0.slice(0, 6));
  tdLv('A').click(); tdLv('C').click();                                 // B only
  assert.deepStrictEqual(tdOn(), ['B']);
  assert.strictEqual(store['vocab-level'], '["B"]');
  assert.deepStrictEqual(tdTags(), ['B1', 'B2']);
  tdLv('B').click();                                                    // all off -> original example
  assert.deepStrictEqual(tdOn(), []);
  assert.strictEqual(store['vocab-level'], '[]');
  assert.deepStrictEqual(tdTags(), []);
  assert.deepStrictEqual([...d.querySelector('.td-item').querySelectorAll('.td-ex')].map(e => e.textContent), [w0.ex]);
  tdLv('C').click(); tdLv('A').click();                                 // order of clicks does not matter
  assert.deepStrictEqual(tdOn(), ['A', 'C']);
  assert.strictEqual(store['vocab-level'], '["A","C"]');
  assert.deepStrictEqual(tdTags(), ['A1', 'A2', 'C1', 'C2']);
  assert.strictEqual(d.querySelectorAll('.td-item').length, 2);         // the list itself is unchanged
  assert.deepStrictEqual(today(), [ids[0], ids[2]]);

  // Today window: Memorized / Weak / Need to Learn on each word (same "vocab-status" as the topic pages)
  const tdItem = id => [...d.querySelectorAll('.td-item')].find(i => i.dataset.id === id);
  const tdStatus = id => {
    const it = tdItem(id), on = [...it.querySelectorAll('.td-st.active')].map(b => b.dataset.status);
    const cls = ['memorized', 'weak', 'learn'].filter(k => it.classList.contains('is-' + k));
    assert.deepStrictEqual(cls, on, 'border class matches the active button');
    return on[0] || null;
  };
  const tdSt = (id, k) => tdItem(id).querySelector(`.td-st[data-status="${k}"]`);
  for (const it of d.querySelectorAll('.td-item'))
    assert.deepStrictEqual([...it.querySelectorAll('.td-st')].map(b => b.textContent), ['Memorized', 'Weak', 'Need to Learn']);
  assert.strictEqual(tdStatus(ids[0]), 'weak');                         // set on the topic page earlier
  assert.strictEqual(tdSt(ids[0], 'weak').getAttribute('aria-pressed'), 'true');
  assert.strictEqual(tdStatus(ids[2]), null);
  tdSt(ids[0], 'memorized').click();                                    // switch weak -> memorized
  assert.strictEqual(tdStatus(ids[0]), 'memorized');
  assert.strictEqual(tdSt(ids[0], 'weak').getAttribute('aria-pressed'), 'false');
  assert.strictEqual(JSON.parse(store['vocab-status'])[ids[0]], 'memorized');
  tdSt(ids[0], 'memorized').click();                                    // click again clears
  assert.strictEqual(tdStatus(ids[0]), null);
  assert.ok(!(ids[0] in JSON.parse(store['vocab-status'])));
  tdSt(ids[0], 'memorized').click();
  tdSt(ids[2], 'learn').click();
  assert.strictEqual(tdStatus(ids[0]), 'memorized');
  assert.strictEqual(tdStatus(ids[2]), 'learn');
  assert.deepStrictEqual(JSON.parse(store['vocab-status']), { [ids[0]]: 'memorized', [ids[2]]: 'learn' });
  tdLv('B').click(); tdLv('B').click();                                 // kept when the list is redrawn
  assert.strictEqual(tdStatus(ids[0]), 'memorized');
  assert.strictEqual(tdStatus(ids[2]), 'learn');
  d.getElementById('td-close').click(); openBtn.click();                // and when it is opened again
  assert.strictEqual(tdStatus(ids[0]), 'memorized');
  assert.strictEqual(tdStatus(ids[2]), 'learn');
  assert.deepStrictEqual(today(), [ids[0], ids[2]]);                    // status buttons do not change the list
  items = [...d.querySelectorAll('.td-item')];                          // the list was redrawn

  // Copy URL: a link to this page with ?today=id~id
  d.getElementById('td-copy').click();
  assert.ok(!d.getElementById('td-share').hidden);
  const link = d.getElementById('td-url').value;
  assert.ok(link.endsWith('/index.html?today=' + [ids[0], ids[2]].map(encodeURIComponent).join('~')), link);

  // Remove one word
  items[1].querySelector('.td-remove').click();
  assert.deepStrictEqual(today(), [ids[0]]);
  assert.strictEqual(openBtn.querySelector('.today-count').textContent, '(1)');
  assert.strictEqual(d.querySelectorAll('.td-item').length, 1);

  // Clear asks first; Cancel keeps the list, OK empties it
  w.confirm = () => false; d.getElementById('td-clear').click();
  assert.deepStrictEqual(today(), [ids[0]]);
  w.confirm = () => true;  d.getElementById('td-clear').click();
  assert.deepStrictEqual(today(), []);
  assert.strictEqual(openBtn.querySelector('.today-count').textContent, '');
  assert.strictEqual(d.querySelectorAll('.td-item').length, 0);
  assert.ok(d.querySelector('.td-empty'));
  assert.ok(d.getElementById('td-copy').disabled && d.getElementById('td-clear').disabled);

  // Escape closes
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
  assert.ok(!panel.classList.contains('open'));

  // What was set in the Today window shows on the topic page: levels A + C, the two statuses
  { const t = await load('topic.html?topic=0004');
    assert.deepStrictEqual([...t.document.querySelectorAll('.level-btn.active')].map(b => b.dataset.level), ['A', 'C']);
    const entry = id => [...t.document.querySelectorAll('.entry')].find(e => e.dataset.id === id);
    assert.ok(entry(ids[0]).classList.contains('is-memorized'));
    assert.ok(entry(ids[0]).querySelector('[data-status="memorized"]').classList.contains('active'));
    assert.ok(entry(ids[2]).classList.contains('is-learn'));
    assert.ok(entry(ids[2]).querySelector('[data-status="learn"]').classList.contains('active')); }

  // Opening a copied link on another device (empty list): saved without asking, list opened, ?today= removed
  const q = '?today=' + [ids[0], ids[2], '9999|no such word'].map(encodeURIComponent).join('~');
  store['vocab-today'] = '[]';
  let asked = 0;
  w = await load('index.html' + q, win => { win.confirm = () => { asked++; return true; }; });
  assert.strictEqual(asked, 0);
  assert.deepStrictEqual(today(), [ids[0], ids[2]]);           // unknown words are dropped
  assert.ok(w.document.querySelector('.td-backdrop').classList.contains('open'));
  assert.ok(!w.location.search.includes('today='));
  // Device that already has a list: OK replaces it, Cancel adds the shared words
  store['vocab-today'] = JSON.stringify([ids[1]]);
  w = await load('index.html' + q, win => { win.confirm = () => { asked++; return true; }; });
  assert.strictEqual(asked, 1);
  assert.deepStrictEqual(today(), [ids[0], ids[2]]);
  store['vocab-today'] = JSON.stringify([ids[2], ids[1]]);
  w = await load('index.html' + q, win => { win.confirm = () => false; });
  assert.deepStrictEqual(today(), [ids[2], ids[1], ids[0]]);
  // Corrupt storage must not break either page
  store['vocab-today'] = '{bad';
  w = await load('index.html');
  assert.strictEqual(w.document.querySelector('#today-open .today-count').textContent, '');
  w = await load('topic.html?topic=0004');
  w.document.querySelector('.today-btn').click();
  assert.deepStrictEqual(today(), [w.document.querySelector('.entry').dataset.id]);

  // ---- Last word: one word you mark yourself (saved in "vocab-last" as the word id) ----
  delete store['vocab-last']; store['vocab-level'] = '[]';
  // Main page with nothing marked: the button is there but disabled
  w = await load('index.html');
  { const lb = w.document.getElementById('last-word');
    assert.ok(lb, 'Last word button on the main page');
    assert.strictEqual(lb.textContent, '⤓ Last word');
    assert.strictEqual(lb.previousElementSibling, w.document.getElementById('today-open'), 'right after Today');
    assert.ok(lb.disabled);
    assert.match(lb.title, /^No Last word yet/);
    assert.strictEqual(w.VocabLast.get(), null); }

  // Topic page: "⤓ Last word" on every card, right after "☆ Today"
  w = await load('topic.html?topic=0004');
  const lwCards = () => [...w.document.querySelectorAll('.entry')];
  const lwBtn = i => lwCards()[i].querySelector('.last-btn');
  const lwId = i => lwCards()[i].dataset.id;
  const lwMarked = () => [...w.document.querySelectorAll('.entry-last')].map(m => m.closest('.entry').dataset.id);
  const lwPressed = () => lwCards().filter(c => c.querySelector('.last-btn').classList.contains('active')).map(c => c.dataset.id);
  for (const c of lwCards()) {
    const b = c.querySelector('.last-btn');
    assert.strictEqual(b.textContent, '⤓ Last word');
    assert.ok(b.previousElementSibling.classList.contains('today-btn'));
    assert.strictEqual(b.getAttribute('aria-pressed'), 'false');
  }
  assert.deepStrictEqual(lwMarked(), []);
  const todayBefore = store['vocab-today'], statusBefore = store['vocab-status'];
  // mark a word
  lwBtn(3).click();
  assert.strictEqual(store['vocab-last'], JSON.stringify(lwId(3)));
  assert.deepStrictEqual(lwMarked(), [lwId(3)]);
  assert.deepStrictEqual(lwPressed(), [lwId(3)]);
  assert.strictEqual(lwBtn(3).getAttribute('aria-pressed'), 'true');
  assert.strictEqual(lwCards()[3].querySelector('.entry-last').textContent, '⤓ Last word');
  assert.strictEqual(lwCards()[3].querySelector('.entry-last').previousElementSibling.className, 'entry-ipa');
  // marking another word moves the mark (only one Last word)
  lwBtn(7).click();
  assert.strictEqual(store['vocab-last'], JSON.stringify(lwId(7)));
  assert.deepStrictEqual(lwMarked(), [lwId(7)]);
  assert.deepStrictEqual(lwPressed(), [lwId(7)]);
  assert.strictEqual(lwBtn(3).getAttribute('aria-pressed'), 'false');
  // clicking the marked word again removes the mark
  lwBtn(7).click();
  assert.strictEqual(store['vocab-last'], undefined);
  assert.deepStrictEqual(lwMarked(), []);
  assert.deepStrictEqual(lwPressed(), []);
  // mark the word that the rest of the test uses; Today list and statuses are not touched
  lwBtn(5).click();
  const lwWord = w.VOCAB_DATA['0004'].words.find(x => '0004|' + x.w === lwId(5)).w, lwKeep = lwId(5);
  assert.strictEqual(store['vocab-today'], todayBefore);
  assert.strictEqual(store['vocab-status'], statusBefore);
  // kept when the cards are redrawn (level button, search)
  w.document.querySelector('.level-btn[data-level="A"]').click();
  assert.deepStrictEqual(lwMarked(), [lwKeep]);
  w.document.querySelector('.level-btn[data-level="A"]').click();
  const ls = w.document.getElementById('search');
  ls.value = 'xyz-nothing'; ls.dispatchEvent(new w.Event('input'));
  assert.deepStrictEqual(lwMarked(), []);
  ls.value = ''; ls.dispatchEvent(new w.Event('input'));
  assert.deepStrictEqual(lwMarked(), [lwKeep]);
  // saved: still marked after a reload
  w = await load('topic.html?topic=0004');
  assert.deepStrictEqual(lwMarked(), [lwKeep]);
  assert.deepStrictEqual(lwPressed(), [lwKeep]);
  // other topics show no mark
  w = await load('topic.html?topic=0003');
  assert.deepStrictEqual(lwMarked(), []);

  // Main page: the button is enabled and opens the marked word
  w = await load('index.html');
  { const lb = w.document.getElementById('last-word'), L = w.VocabLast.get();
    assert.ok(!lb.disabled);
    assert.strictEqual(lb.title, `Go to your Last word: "${lwWord}" (Part 2 · 0004 · ${w.VOCAB_DATA['0004'].title})`);
    assert.deepStrictEqual([L.id, L.part, L.topicKey, L.w], [lwKeep, '2', '0004', lwWord]);
    assert.strictEqual(L.url, `topic.html?topic=0004&word=${encodeURIComponent(lwWord)}`);
    // the link: the whole topic, the marked word picked out
    w = await load(L.url);
    assert.strictEqual(lwCards().length, w.VOCAB_DATA['0004'].words.length, 'whole topic shown, not filtered');
    assert.strictEqual(w.document.getElementById('search').value, '');
    assert.deepStrictEqual(lwMarked(), [lwKeep]);
    assert.deepStrictEqual([...w.document.querySelectorAll('.entry.is-target')].map(e => e.dataset.id), [lwKeep]); }

  // Marking a word in another topic (here Part 1) moves the mark there
  w = await load('topic.html?topic=0001&part=1');
  lwBtn(2).click();
  const p1Id = lwId(2), p1Word = w.VOCAB_DATA_PART1['0001'].words[2].w;
  assert.strictEqual(p1Id, 'p1:0001|' + p1Word);
  assert.strictEqual(store['vocab-last'], JSON.stringify(p1Id));
  w = await load('index.html');
  assert.strictEqual(w.VocabLast.get().url, `topic.html?topic=0001&part=1&word=${encodeURIComponent(p1Word)}`);
  assert.match(w.document.getElementById('last-word').title, / \(Part 1 · 0001 · /);
  w = await load('topic.html?topic=0004');
  assert.deepStrictEqual(lwMarked(), []);
  // changed on another page -> refreshed when coming back to this one
  store['vocab-last'] = JSON.stringify(lwKeep);
  w.dispatchEvent(new w.Event('pageshow'));
  assert.deepStrictEqual(lwMarked(), [lwKeep]);
  w = await load('index.html');
  delete store['vocab-last'];
  w.dispatchEvent(new w.Event('pageshow'));
  assert.ok(w.document.getElementById('last-word').disabled);

  // A saved word that no longer exists, or a broken value: nothing marked, button disabled, no errors
  for (const bad of ['"0004|no such word"', '"9999|x"', '"bogus"', '{bad', '42']) {
    store['vocab-last'] = bad;
    w = await load('index.html');
    assert.ok(w.document.getElementById('last-word').disabled, bad);
    assert.strictEqual(w.VocabLast.get(), null, bad);
    w = await load('topic.html?topic=0004');
    assert.deepStrictEqual(lwMarked(), [], bad);
  }
  delete store['vocab-last'];

  // ---- Synonym / opposite details popup (word-info.js) ----
  store['vocab-related'] = 'on'; store['vocab-today'] = JSON.stringify(['0004|get around', '0004|unreliable']);
  w = await load('topic.html?topic=0004');
  { const d = w.document;
    // independent lookup: lower-case word -> entries from Part 1 and Part 2
    const idx = {};
    [['1', w.VOCAB_DATA_PART1], ['2', w.VOCAB_DATA]].forEach(([part, D]) => Object.keys(D).forEach(k => D[k].words.forEach(it =>
      (idx[it.w.toLowerCase()] = idx[it.w.toLowerCase()] || []).push({ part, k, title: D[k].title, it }))));
    const inTopic = x => !!idx[x.toLowerCase()];
    const known = x => inTopic(x) || w.VocabInfo.hasExtra(x);    // topic word, or a word of the synonym dictionary (extra/)
    // every card: exactly the synonyms/opposites with an entry are links, the others plain text, same order
    let links = 0, plain = 0;
    for (const c of d.querySelectorAll('.entry')) {
      const item = w.VOCAB_DATA['0004'].words.find(x => '0004|' + x.w === c.dataset.id), rel = w.adjRelated(item);
      const r = c.querySelector('.entry-related');
      if (!rel) { assert.ok(!r); continue; }
      const bs = [...r.querySelectorAll('b')];
      const lists = [rel.syn, rel.ant].filter(l => l.length);
      assert.strictEqual(bs.length, lists.length);
      lists.forEach((l, i) => {
        assert.strictEqual(bs[i].textContent, l.join(', '), 'text unchanged');
        const ls = [...bs[i].querySelectorAll('.wi-link')];
        assert.deepStrictEqual(ls.map(b => b.textContent), l.filter(known));
        // green = synonym dictionary word, normal colour = topic word
        assert.deepStrictEqual(ls.map(b => b.classList.contains('wi-extra')), ls.map(b => !inTopic(b.textContent)), 'green only for dictionary words');
        ls.forEach(b => {
          assert.strictEqual(b.tagName, 'BUTTON');
          assert.strictEqual(b.dataset.of, item.w);
          assert.strictEqual(b.dataset.ofp, item.p);
        });
        links += ls.length; plain += l.length - ls.length;
      });
    }
    assert.ok(links > 0 && plain === 0, `every synonym/opposite is clickable: links ${links}, plain ${plain}`);
    assert.ok(d.querySelector('.entry-related .wi-extra') && d.querySelector('.entry-related .wi-link:not(.wi-extra)'), 'both kinds of link on the page');
    assert.notStrictEqual(w.getComputedStyle(d.querySelector('.entry-related .wi-extra')).color, w.getComputedStyle(d.querySelector('.entry-related .wi-link:not(.wi-extra)')).color, 'green differs from the normal colour');

    // click "move around" on the "get around" card
    const ga = [...d.querySelectorAll('.entry')].find(e => e.dataset.id === '0004|get around');
    const gaRel = w.adjRelated(w.VOCAB_DATA['0004'].words.find(x => x.w === 'get around'));
    const pop = d.querySelector('.wi-backdrop');
    assert.ok(!pop.classList.contains('open'));
    const link = [...ga.querySelectorAll('.wi-link')].find(b => b.textContent === 'move around');
    assert.ok(link, '"move around" is a link');
    link.click();
    assert.ok(pop.classList.contains('open'));
    await w.VocabInfo.open(link.dataset.w, link.dataset.of, link.dataset.ofp);   // same popup again; wait for the Uzbek lines / dictionary entries to load
    await new Promise(r => setTimeout(r, 0));
    assert.ok(!pop.querySelector('.wi-loading'), 'everything loaded');
    assert.strictEqual(d.getElementById('wi-title').textContent, 'get around');
    const secs = [...pop.querySelectorAll('.wi-sec')].map(x => x.textContent);
    assert.deepStrictEqual(secs, [gaRel.syn.some(known) && 'Synonyms', gaRel.ant.some(known) && 'Opposites'].filter(Boolean));
    assert.deepStrictEqual([...pop.querySelectorAll('.wi-word')].map(x => x.dataset.w), gaRel.syn.filter(known).concat(gaRel.ant.filter(known)));
    assert.deepStrictEqual([...pop.querySelectorAll('.wi-current')].map(x => x.dataset.w), ['move around']);
    // each word: its distinct meanings (Part 1 + Part 2) with UZ translation, EN explanation and source
    for (const row of pop.querySelectorAll('.wi-word')) {
      const word = row.dataset.w;
      assert.strictEqual(row.querySelector('.wi-w').textContent, word);
      if (!inTopic(word)) { checkExtraRow(w, row); continue; }   // synonym dictionary word (green)
      assert.ok(!row.classList.contains('wi-xword'));
      // Uzbek line under each A1-C2 sentence of a topic word
      assert.strictEqual(row.querySelectorAll('.wi-exuz').length, row.querySelectorAll('.wi-ex').length, 'UZ for ' + word);
      const want = [], seen = new Set();
      for (const e of idx[word.toLowerCase()]) {
        const tr = e.it.tr || e.it.def, def = e.it.tr ? e.it.def : '', key = [e.it.p, def, tr].join('|');
        if (seen.has(key)) { want.find(m => m.key === key).n++; continue; }
        seen.add(key); want.push({ key, p: e.it.p, tr, def, e, n: 1 });
      }
      const ms = [...row.querySelectorAll('.wi-m')];
      assert.strictEqual(ms.length, want.length, word);
      ms.forEach((m, i) => {
        const x = want[i];
        assert.strictEqual(m.querySelector('.wi-pos').textContent, x.p);
        assert.strictEqual(m.querySelector('.wi-tr').textContent, x.tr);
        assert.strictEqual(m.querySelector('.wi-def') ? m.querySelector('.wi-def').textContent : '', x.def);
        const a = m.querySelector('.wi-src a');
        assert.strictEqual(a.getAttribute('href'), `topic.html?topic=${x.e.k}${x.e.part === '1' ? '&part=1' : ''}&word=${encodeURIComponent(x.e.it.w)}`);
        assert.strictEqual(a.textContent, `Part ${x.e.part} · ${x.e.k} · ${x.e.title} ↗`);
        assert.strictEqual(m.querySelector('.wi-src span') ? m.querySelector('.wi-src span').textContent : '',
          x.n > 1 ? `+${x.n - 1} more topic${x.n - 1 === 1 ? '' : 's'}` : '');
        // example sentences of the source topic, grouped A / B / C
        const groups = checkPopupExamples(w, m);
        assert.deepStrictEqual(groups.map(g => g.g), ['A', 'B', 'C'], word + ': all three groups (full data)');
      });
    }
    // the level buttons do not change the popup: all of A, B and C are shown whatever is selected
    { const before = pop.querySelector('.wi-body').innerHTML;
      d.getElementById('wi-close').click();
      d.querySelector('.level-btn[data-level="B"]').click();
      [...ga.querySelectorAll('.wi-link')].find(b => b.textContent === 'move around').click();
      assert.strictEqual(pop.querySelector('.wi-body').innerHTML, before);
      d.getElementById('wi-close').click();
      d.querySelector('.level-btn[data-level="B"]').click();
      link.click(); }
    const missing = gaRel.syn.concat(gaRel.ant).filter(x => !known(x));
    assert.strictEqual(pop.querySelector('.wi-none') ? pop.querySelector('.wi-none').textContent : '',
      missing.length ? 'Not in Part 1 or Part 2 yet: ' + missing.join(', ') : '');
    // close: ×, click outside, Escape
    d.getElementById('wi-close').click();
    assert.ok(!pop.classList.contains('open'));
    link.click(); pop.click();
    assert.ok(!pop.classList.contains('open'));
    link.click(); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.ok(!pop.classList.contains('open'));
    // clicking a word does not change anything else on the card
    assert.strictEqual(store['vocab-last'], undefined);
    assert.deepStrictEqual(JSON.parse(store['vocab-today']), ['0004|get around', '0004|unreliable']);
    // a card with opposites: the clicked opposite is highlighted in the Opposites section
    const withAnt = [...d.querySelectorAll('.entry')].find(e => [...e.querySelectorAll('.entry-related b')].length === 2 && e.querySelectorAll('.entry-related b')[1].querySelector('.wi-link'));
    if (withAnt) {
      const ab = withAnt.querySelectorAll('.entry-related b')[1].querySelector('.wi-link');
      ab.click();
      const cur = pop.querySelector('.wi-current');
      assert.strictEqual(cur.dataset.w, ab.textContent);
      let sec = cur.previousElementSibling; while (sec && !sec.classList.contains('wi-sec')) sec = sec.previousElementSibling;
      assert.strictEqual(sec.textContent, 'Opposites');
      d.getElementById('wi-close').click();
    }
  }
  // Popup examples when a word has only some levels, or none: only those groups / levels are shown
  { // the sources of "move around" (Part 1 · 0004) and "travel" (Part 1 · 0008), as shown in the popup for "get around"
    const cut = win => {
      let v;
      Object.defineProperty(win, 'VOCAB_EXAMPLES_PART1', { configurable: true, get: () => v, set: x => {
        assert.ok(x['0004'] && x['0004']['move around'] && x['0008'] && x['0008']['travel'], 'test words still in Part 1');
        x['0004']['move around'] = ['Only A1 here.', '', 'Only B1 here.', '', '', ''];
        delete x['0008']['travel'];
        v = x;
      } });
    };
    w = await load('topic.html?topic=0004', cut);
    const d = w.document;
    const ga = [...d.querySelectorAll('.entry')].find(e => e.dataset.id === '0004|get around');
    [...ga.querySelectorAll('.wi-link')].find(b => b.textContent === 'move around').click();
    // the meaning of `word` whose source line starts with `src`
    const meaning = (word, src) => {
      const row = [...d.querySelectorAll('.wi-word')].find(r => r.dataset.w === word);
      return row && [...row.querySelectorAll('.wi-m')].find(m => m.querySelector('.wi-src a').textContent.startsWith(src));
    };
    const ma = meaning('move around', 'Part 1 · 0004 · '), tr = meaning('travel', 'Part 1 · 0008 · ');
    assert.ok(ma && tr, 'the two meanings are in the popup');
    assert.deepStrictEqual(checkPopupExamples(w, ma).map(g => g.g + ':' + g.rows.map(r => r.lv).join(',')), ['A:A1', 'B:B1']);
    assert.deepStrictEqual([...ma.querySelectorAll('.wi-ex .t')].map(e => e.textContent), ['Only A1 here.', 'Only B1 here.']);
    assert.ok(!ma.querySelector('.wi-exg[data-g="C"]'), 'no empty C group');
    assert.deepStrictEqual(checkPopupExamples(w, tr), []);
    assert.ok(!tr.querySelector('.wi-exs'), 'no example block for a word without sentences');
    assert.ok(tr.querySelector('.wi-tr') && tr.querySelector('.wi-src'), 'the rest of the meaning is still shown');
    d.getElementById('wi-close').click();
  }

  // Over the Today window and the Random box: Escape / click outside close only the popup
  w = await load('index.html');
  { const d = w.document, pop = d.querySelector('.wi-backdrop'), td = d.querySelector('.td-backdrop'), rw = d.querySelector('.rw-backdrop');
    d.getElementById('today-open').click();
    const tl = d.querySelector('.td-list .wi-link');
    assert.ok(tl, 'links in the Today window');
    tl.click();
    assert.ok(pop.classList.contains('open') && td.classList.contains('open'));
    assert.strictEqual(d.getElementById('wi-title').textContent, w.VOCAB_DATA['0004'].words.find(x => '0004|' + x.w === tl.closest('.td-item').dataset.id).w);
    pop.click();
    assert.ok(!pop.classList.contains('open') && td.classList.contains('open'));
    tl.click();
    d.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.ok(!pop.classList.contains('open') && td.classList.contains('open'), 'Escape closes only the popup');
    d.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.ok(!td.classList.contains('open'), 'second Escape closes Today');
    let n = 0; do { w.VocabRandom.show(); n++; } while (!d.querySelector('#rw-related .wi-link') && n < 500);
    const rl = d.querySelector('#rw-related .wi-link');
    assert.ok(rl, 'a random word with a clickable synonym/opposite');
    rl.click();
    assert.ok(pop.classList.contains('open') && rw.classList.contains('open'));
    assert.strictEqual(d.getElementById('wi-title').textContent, d.getElementById('rw-word').textContent);
    assert.deepStrictEqual([...pop.querySelectorAll('.wi-current')].map(x => x.dataset.w), [rl.textContent]);
    d.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.ok(!pop.classList.contains('open') && rw.classList.contains('open'), 'Escape closes only the popup');
    w.VocabRandom.close();
  }
  store['vocab-today'] = '[]';

  // ---- Uzbek translation of the original example sentence (A / B / C all off) ----
  { store['vocab-level'] = '[]'; store['vocab-translate'] = 'on';
    w = await load('topic.html?topic=0004');
    const tr = await w.loadTopicTranslations('2', '0004'); await new Promise(r => setTimeout(r, 0));
    const words = w.VOCAB_DATA['0004'].words, d = w.document;
    const rows = c => [...c.querySelectorAll('.entry-ex, .entry-uzex')].map(e => e.classList.contains('entry-uzex') ? 'uz:' + e.querySelector('.uz').textContent.slice(2) : 'en:' + (e.querySelector('.ex-t') || e).textContent);
    const card = i => d.querySelectorAll('.entry')[i];
    assert.strictEqual(d.documentElement.getAttribute('data-translate'), 'on');
    words.forEach((x, i) => assert.deepStrictEqual(rows(card(i)), ['en:' + x.ex, 'uz:' + tr.EX[x.w]], x.w));
    // a level group on: its own sentences and translations, not the original one
    d.querySelector('.level-btn[data-level="B"]').click();
    const set0 = w.VOCAB_EXAMPLES['0004'][words[0].w];
    assert.deepStrictEqual(rows(card(0)), ['en:' + set0[2], 'uz:' + tr.B1[words[0].w], 'en:' + set0[3], 'uz:' + tr.B2[words[0].w]]);
    assert.ok(!rows(card(0)).includes('uz:' + tr.EX[words[0].w]));
    d.querySelector('.level-btn[data-level="B"]').click();               // all off again: original + its Uzbek
    assert.deepStrictEqual(rows(card(0)), ['en:' + words[0].ex, 'uz:' + tr.EX[words[0].w]]);
    // Translate off: the lines are hidden by the page style (data-translate), the English is unchanged
    d.getElementById('translate-toggle').click();
    assert.strictEqual(d.documentElement.getAttribute('data-translate'), null);
    assert.strictEqual(store['vocab-translate'], 'off');
    assert.deepStrictEqual(exTexts(card(0)), [words[0].ex]);
    d.getElementById('translate-toggle').click();
    // search: the matching card keeps its English and Uzbek lines
    const sbox = d.getElementById('search'); sbox.value = 'cramped'; sbox.dispatchEvent(new w.Event('input'));
    const cr = words.find(x => x.w === 'cramped');
    assert.deepStrictEqual(rows(card(0)), ['en:' + cr.ex, 'uz:' + tr.EX.cramped]);
    sbox.value = ''; sbox.dispatchEvent(new w.Event('input'));

    // Today window: original sentences of Part 1 and Part 2 words, each with its Uzbek line
    const p1w = w.VOCAB_DATA_PART1['0001'].words[0];
    store['vocab-today'] = JSON.stringify(['0004|cramped', 'p1:0001|' + p1w.w]);
    w = await load('index.html');
    const tr1 = await w.loadTopicTranslations('1', '0001'), tr2 = await w.loadTopicTranslations('2', '0004');
    w.document.getElementById('today-open').click();
    const tdRows = it => [...it.querySelectorAll('.td-ex, .td-uzex')].map(e => (e.classList.contains('td-uzex') ? 'uz:' : 'en:') + (e.classList.contains('td-uzex') ? e.textContent.slice(2) : e.textContent));
    const items = [...w.document.querySelectorAll('.td-item')];
    assert.deepStrictEqual(tdRows(items[0]), ['en:' + cr.ex, 'uz:' + tr2.EX.cramped]);
    assert.deepStrictEqual(tdRows(items[1]), ['en:' + p1w.ex, 'uz:' + tr1.EX[p1w.w]]);
    w.document.getElementById('td-close').click();

    // Random box: a word whose topic file is loaded shows its Uzbek line straight away
    let n = 0, e;
    do { w.VocabRandom.show(); e = rwEntry(w); n++; } while (!w.getTopicTranslations(e.part, e.k) && n < 20000);
    const cached = w.getTopicTranslations(e.part, e.k);
    assert.ok(cached, 'found a random word from a loaded topic');
    assert.deepStrictEqual([...w.document.getElementById('rw-ex').children].map(x => x.className + ':' + (x.classList.contains('rw-uzex') ? x.textContent.slice(2) : x.textContent)),
      ['rw-ex:' + e.it.ex, 'rw-uzex has:' + cached.EX[e.it.w]]);
    assert.strictEqual(w.document.getElementById('rw-ex-label').textContent, 'Example');
    w.VocabRandom.close();
    store['vocab-today'] = '[]';
  }

  // ---- Extra space where a new level group starts (A → B, B → C): class "ex-grp" on that sentence ----
  { // expected: the levels shown, and which of them start a new group (not the first one)
    const combos = [
      [['A', 'B', 'C'], ['B1', 'C1']], [['A', 'C'], ['C1']], [['A', 'B'], ['B1']], [['B', 'C'], ['C1']],
      [['A'], []], [['B'], []], [['C'], []], [[], []]];
    const lvOf = (el, sel) => [...el.querySelectorAll(sel)].map(e => e.textContent);
    const cssText = d => [...d.querySelectorAll('style')].map(x => x.textContent).join('\n').replace(/\s+/g, ' ');
    // topic page: every card, every combination (buttons clicked, not just saved)
    store['vocab-level'] = '[]';
    w = await load('topic.html?topic=0004');
    assert.match(cssText(w.document), /\.entry-ex\.has-lv ~ \.entry-ex\.has-lv\.ex-grp\{ margin-top: 14px; \}/);
    assert.match(cssText(w.document), /\.entry-ex\.has-lv ~ \.entry-ex\.has-lv\{ margin-top: 6px; \}/);   // within a group: unchanged
    const btn = g => w.document.querySelector(`.level-btn[data-level="${g}"]`);
    let on = [];
    for (const [groups, starts] of combos) {
      for (const g of ['A', 'B', 'C']) if (on.includes(g) !== groups.includes(g)) btn(g).click();
      on = groups;
      assert.strictEqual(store['vocab-level'], JSON.stringify(groups));
      const levels = groups.flatMap(g => [g + '1', g + '2']);
      for (const c of w.document.querySelectorAll('.entry')) {
        const name = groups.join('+') + ' ' + c.dataset.id;
        const exs = [...c.querySelectorAll('.entry-ex')];
        if (!groups.length) { assert.strictEqual(c.querySelectorAll('.ex-grp').length, 0, name); continue; }
        assert.deepStrictEqual(exs.map(e => e.querySelector('.ex-lv').textContent), levels, name);
        assert.deepStrictEqual(exs.filter(e => e.classList.contains('ex-grp')).map(e => e.querySelector('.ex-lv').textContent), starts, name);
        assert.strictEqual(c.querySelectorAll('.ex-grp').length, starts.length, name);   // only on sentences, never on Uzbek lines
      }
    }
    // the original example (all off) and a single group never get the extra space; neither does the first sentence
    btn('A').click(); btn('B').click(); btn('C').click();
    for (const c of w.document.querySelectorAll('.entry'))
      assert.ok(!c.querySelector('.entry-ex').classList.contains('ex-grp'));
    btn('A').click(); btn('B').click(); btn('C').click();
    assert.strictEqual(store['vocab-level'], '[]');

    // Random box: same rule for the saved groups
    for (const [groups, starts] of combos) {
      store['vocab-level'] = JSON.stringify(groups);
      w = await load('index.html');
      if (groups === combos[0][0]) {
        assert.match(cssText(w.document), /\.rw-ex\.has-lv ~ \.rw-ex\.has-lv\.ex-grp\{ margin-top:14px; \}/);
        assert.match(cssText(w.document), /\.td-list \.td-ex\.ex-grp\{ margin-top:13px; \}/);
      }
      w.VocabRandom.show();
      const box = w.document.getElementById('rw-ex');
      assert.deepStrictEqual(lvOf(box, '.rw-lv'), groups.flatMap(g => [g + '1', g + '2']), 'random ' + groups.join('+'));
      assert.deepStrictEqual([...box.querySelectorAll('.ex-grp')].map(e => e.querySelector('.rw-lv').textContent), starts, 'random ' + groups.join('+'));
      w.VocabRandom.close();
    }

    // Today window: its A / B / C buttons
    store['vocab-level'] = '[]'; store['vocab-today'] = JSON.stringify(['0004|get around', '0004|unreliable']);
    w = await load('index.html');
    w.document.getElementById('today-open').click();
    const tdBtn = g => w.document.querySelector(`.td-lv[data-level="${g}"]`);
    on = [];
    for (const [groups, starts] of combos) {
      for (const g of ['A', 'B', 'C']) if (on.includes(g) !== groups.includes(g)) tdBtn(g).click();
      on = groups;
      for (const it of w.document.querySelectorAll('.td-item')) {
        const name = 'today ' + groups.join('+') + ' ' + it.dataset.id;
        assert.deepStrictEqual(lvOf(it, '.td-ex .lv'), groups.flatMap(g => [g + '1', g + '2']), name);
        assert.deepStrictEqual([...it.querySelectorAll('.ex-grp')].map(e => e.querySelector('.lv').textContent), starts, name);
      }
    }
    store['vocab-today'] = '[]';
  }

  // the removed topic list leaves no styles behind (also not in the print styles)
  w = await load('topic.html?topic=0004');
  assert.ok(![...w.document.querySelectorAll('style')].some(x => x.textContent.includes('topic-nav')), 'no .topic-nav styles');

  // ---- The 92 people's names (88 in Part 1, 4 in Part 2) were removed: not in data, examples, translations, popup ----
  { const REMOVED = {
      '1': '0002 Ben|0002 Esther|0003 Sarah|0004 David|0009 Charlotte|0009 Ruth|0009 Anne|0010 Mary|0010 Tom|0012 John|0014 Simon|0017 Stephen|0018 Christian|0019 Andrew|0021 Sam|0024 Michael|0028 Lucy|0032 Rob|0036 Christopher|0041 Thomas|0044 Karen|0048 shona|0055 James|0056 Paul|0057 Erica|0067 Beth|0068 Rebecca|0068 Mike|0069 Rosa|0076 Helen|0079 Adam|0088 Jordan|0090 Jack|0099 Charles|0110 Joshua|0110 Martin|0117 Victor|0120 Veronica|0120 Hugo|0145 Anderson|0157 Anthony|0169 Catherine|0177 Rachel|0179 Fuchsia|0187 Tristan|0196 Philip|0199 Georgia|0204 Jenny|0205 Victoria|0224 Norman|0225 Benjamin|0230 Brad|0231 Cooper|0242 Graham|0249 Liza|0268 Harvey|0278 Owen|0290 Jay|0300 Leo|0312 Walter|0313 Missy|0313 Tiffany|0319 Nancy|0319 Campion|0320 Robert|0329 Luke|0334 Scott|0343 Gary|0346 Oscar|0349 Anna|0357 Samuel|0357 Rupert|0367 Bruno|0368 Mitchell|0405 Wayne|0413 Silvia|0414 Jan|0416 Maria|0459 Jason|0463 Caroline|0464 Douglas|0466 Kat|0475 Jerry|0479 Meredith|0483 Davy|0485 Holly|0493 Antony|0496 Peter'.split('|').map(x => x.split(' ')),
      '2': '0039 Callum|0057 Rebecca|0062 Anne|0067 Catherine'.split('|').map(x => x.split(' ')) };
    assert.strictEqual(REMOVED['1'].length, 88);
    assert.strictEqual(REMOVED['2'].length, 4);
    w = await load('index.html');
    const D = { '1': w.VOCAB_DATA_PART1, '2': w.VOCAB_DATA }, E = { '1': w.VOCAB_EXAMPLES_PART1, '2': w.VOCAB_EXAMPLES };
    const count = X => Object.values(X).reduce((n, t) => n + t.words.length, 0);
    assert.strictEqual(count(D['1']), 11574);                  // 11662 - 88
    assert.strictEqual(count(D['2']), 3578);                   // 2424 - 4 + 731 (topics 0081-0106) + 15 (added to 0001-0004) + 125 (topics 0107-0112) + 161 (topics 0113-0120) + 126 (topics 0121-0127)
    assert.strictEqual(Object.keys(D['1']).length, 508);       // no topic was removed or emptied
    assert.strictEqual(Object.keys(D['2']).length, 127);
    for (const part of ['1', '2']) for (const t of Object.values(D[part])) assert.ok(t.words.length > 0);
    for (const part of ['1', '2']) {
      for (const [k, name] of REMOVED[part]) {
        const id = `Part ${part} ${k} ${name}`;
        assert.ok(D[part][k], id + ': topic still there');
        assert.ok(!D[part][k].words.some(x => x.w === name), id + ': not in the word list');
        assert.ok(!(name in (E[part][k] || {})), id + ': no example sentences');
        const tr = await w.loadTopicTranslations(part, k);
        for (const lv of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'EX']) assert.ok(!(name in (tr[lv] || {})), id + ': no ' + lv + ' translation');
        // every remaining word of that topic still has its examples and translations
        for (const x of D[part][k].words) {
          assert.ok(Array.isArray(E[part][k][x.w]), id + ': examples kept for ' + x.w);
          for (const lv of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'EX']) assert.ok(tr[lv][x.w], id + ': ' + lv + ' kept for ' + x.w);
        }
      }
    }
    // no entry anywhere is a removed name any more (case-insensitive), so the synonym popup does not link them
    const all = new Set(['1', '2'].flatMap(part => Object.values(D[part]).flatMap(t => t.words.map(x => x.w.toLowerCase()))));
    const names = new Set(REMOVED['1'].concat(REMOVED['2']).map(([k, n]) => n.toLowerCase()));
    for (const n of names) {
      assert.ok(!all.has(n), n + ' is not a word on the site');
      assert.ok(!w.VocabInfo.has(n), n + ' is not linked in the synonym popup');
    }
  }

  // ---- New Part 2 topics 0081-0106 (731 words; the people's names "oliver" and "jade" were left out) ----
  { const NEW = {"0081": ["Clouds", 27, "surrounding", "bless"], "0082": ["Tribal Protest over Indian Mine", 41, "tribal", "convinced"], "0083": ["Moon Landing", 25, "lunar", "breath"], "0084": ["Couch Surfing", 21, "work out", "surfer"], "0085": ["Tanning", 39, "shin", "get by"], "0086": ["Could Vaccines Cure Cancer", 29, "vaccine", "potential"], "0087": ["Aussie Town Gets Own Money", 25, "global", "urgent"], "0088": ["Gold Vending Machine", 35, "vending machine", "briefly"], "0089": ["Lonely Bug", 23, "loneliest", "outer"], "0090": ["Going Gliding", 40, "gliding", "rnas"], "0091": ["Dancing into Old Age", 21, "for sure", "womanlike"], "0092": ["House Swap", 15, "swap", "respondent"], "0093": ["Learning from Different Generations", 26, "choir", "reference"], "0094": ["Workaholism", 35, "vary", "even out"], "0095": ["Fighting Poor Sanitation", 25, "sanitation", "version"], "0096": ["Spring Cleaning", 31, "under way", "mentally"], "0097": ["Horoscopes and Astrology", 28, "astrology", "date back"], "0098": ["Smells and Memories", 35, "flashback", "get worse"], "0099": ["St George's Day", 37, "patron", "movement"], "0100": ["Are Microplastics Harming Us", 26, "lasting", "looseleaf"], "0101": ["Staycations", 32, "relaxing", "county"], "0102": ["Happiness", 23, "sunnier", "score"], "0103": ["April Fool's Day", 29, "catch out", "obvious"], "0104": ["A Good Night's Rest", 23, "yawn", "obesity"], "0105": ["Keeping in Touch", 25, "relative", "standing"], "0106": ["Is Gen Z Getting Less Intelligent", 15, "nerd", "endpoint"]};   // key: [title, words, first word, last word]
    w = await load('index.html');
    const D = w.VOCAB_DATA, E = w.VOCAB_EXAMPLES, keys = Object.keys(D);
    assert.deepStrictEqual(keys.slice(80, 106), Object.keys(NEW), 'new topics come after 0080, in order');
    assert.strictEqual(Object.values(NEW).reduce((n, x) => n + x[1], 0), 731);
    for (const [k, [title, n, first, last]] of Object.entries(NEW)) {
      const t = D[k];
      assert.strictEqual(t.title, title, k);
      assert.strictEqual(t.slug, title.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), k + ' slug');
      assert.ok(t.desc && t.desc.split(' ').length >= 6, k + ' desc');
      assert.strictEqual(t.words.length, n, k + ' word count');
      assert.strictEqual(t.words[0].w, first, k + ' first word');
      assert.strictEqual(t.words[n - 1].w, last, k + ' last word');
      assert.strictEqual(new Set(t.words.map(x => x.w)).size, n, k + ': no word twice');
      const tr = await w.loadTopicTranslations('2', k);
      for (const x of t.words) {
        const id = k + ' ' + x.w;
        for (const f of ['p', 'ipa', 'def', 'tr', 'ex']) assert.ok(typeof x[f] === 'string' && x[f].trim(), id + ': ' + f);
        assert.ok(x.ipa.startsWith('/') && x.ipa.endsWith('/'), id + ': ipa');
        const set = E[k][x.w];
        assert.ok(Array.isArray(set) && set.length === 6 && set.every(s => s.trim()), id + ': six A1-C2 sentences');
        assert.strictEqual(new Set(set.concat(x.ex)).size, 7, id + ': seven different sentences');
        for (const lv of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'EX']) {
          const uz = tr[lv] && tr[lv][x.w];
          assert.ok(uz && uz.trim(), id + ': ' + lv + ' Uzbek');
          assert.ok(!/[Ѐ-ӿ‘’ʻʼ]/.test(uz), id + ': ' + lv + ' Uzbek in Latin script with plain apostrophes');
        }
        assert.ok(!/[Ѐ-ӿ‘’ʻʼ]/.test(x.tr), id + ': tr in Latin script');
      }
      assert.strictEqual(Object.keys(tr.EX).length, n, k + ': no extra translations');
    }
    // the words are kept exactly as given, even unusual spellings and lower-case abbreviations
    const has = (k, word) => D[k].words.some(x => x.w === word);
    for (const [k, word] of [['0094', 'bogge down'], ['0086', 'prim'], ['0086', 'dna'], ['0086', 'rna'], ['0097', 'out to'],
                             ['0090', 'raf'], ['0090', 'rnas'], ['0095', 'hiv'], ['0095', 'tb'], ['0104', 'in on'], ['0106', 'pisa'],
                             ['0088', 'synonyms'], ['0088', 'synonym'], ['0090', 'three year old'], ['0097', "lose one's temper"]])
      assert.ok(has(k, word), `${k} keeps "${word}"`);
    // the people's names are left out
    assert.ok(!has('0095', 'oliver') && !has('0106', 'jade'));
    assert.ok(!(D['0095'].words.length === 26) && !('oliver' in E['0095']) && !('jade' in E['0106']));
    // synonyms: e.g. an adjective of a new topic has its synonyms and opposites, linked in the popup when they are words
    const rel = w.adjRelated(D['0081'].words.find(x => x.w === 'surrounding'));
    assert.ok(rel && rel.syn.length > 0, 'synonyms for a new word');
    // a new topic page works: all words, the Uzbek line under each original example
    const tp = await load('topic.html?topic=0106');
    const trp = await tp.loadTopicTranslations('2', '0106'); await new Promise(r => setTimeout(r, 0));
    assert.strictEqual(tp.document.getElementById('topic-title').textContent, NEW['0106'][0]);
    assert.strictEqual(tp.document.querySelectorAll('.entry').length, 15);
    tp.VOCAB_DATA['0106'].words.forEach((x, i) => {
      const c = tp.document.querySelectorAll('.entry')[i];
      assert.strictEqual(c.querySelector('.entry-ex').textContent, x.ex);
      assert.strictEqual(c.querySelector('.entry-uzex .uz').textContent, 'UZ' + trp.EX[x.w]);
    });
  }

  // ---- New Part 2 topics 0107-0112 (125 words; the person's name "shakespeare" was left out) ----
  { const NEW = {"0107": ["Disappearing Words", 14, "beseech", "squeeze"], "0108": ["Cutting Down, Eating Up", 22, "eat up", "western"], "0109": ["Love Drug", 23, "groom", "matchmaking"], "0110": ["Private Fostering", 27, "foster", "inform"], "0111": ["Barbie's 50th Anniversary", 17, "pull off", "stand by"], "0112": ["Obama Inauguration Party", 22, "inauguration", "live up to"]};   // key: [title, words, first word, last word]
    w = await load('index.html');
    const D = w.VOCAB_DATA, E = w.VOCAB_EXAMPLES, keys = Object.keys(D);
    assert.deepStrictEqual(keys.slice(106, 112), Object.keys(NEW), 'topics 0107-0112 come after 0106, in order');
    assert.strictEqual(Object.values(NEW).reduce((n, x) => n + x[1], 0), 125);
    for (const [k, [title, n, first, last]] of Object.entries(NEW)) {
      const t = D[k];
      assert.strictEqual(t.title, title, k);
      assert.strictEqual(t.slug, title.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), k + ' slug');
      assert.ok(t.desc && t.desc.split(' ').length >= 6, k + ' desc');
      assert.strictEqual(t.words.length, n, k + ' word count');
      assert.strictEqual(t.words[0].w, first, k + ' first word');
      assert.strictEqual(t.words[n - 1].w, last, k + ' last word');
      assert.strictEqual(new Set(t.words.map(x => x.w)).size, n, k + ': no word twice');
      assert.deepStrictEqual(Object.keys(E[k]), t.words.map(x => x.w), k + ': examples for exactly these words');
      const tr = await w.loadTopicTranslations('2', k);
      for (const x of t.words) {
        const id = k + ' ' + x.w;
        for (const f of ['p', 'ipa', 'def', 'tr', 'ex']) assert.ok(typeof x[f] === 'string' && x[f].trim(), id + ': ' + f);
        assert.ok(x.ipa.startsWith('/') && x.ipa.endsWith('/'), id + ': ipa');
        const set = E[k][x.w];
        assert.ok(Array.isArray(set) && set.length === 6 && set.every(s => s.trim()), id + ': six A1-C2 sentences');
        assert.strictEqual(new Set(set.concat(x.ex)).size, 7, id + ': seven different sentences');
        for (const lv of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'EX']) {
          const uz = tr[lv] && tr[lv][x.w], en = lv === 'EX' ? x.ex : set[['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].indexOf(lv)];
          assert.ok(uz && uz.trim(), id + ': ' + lv + ' Uzbek');
          assert.notStrictEqual(uz, en, id + ': ' + lv + ' Uzbek differs from the English');
          assert.ok(!/[Ѐ-ӿ‘’ʻʼ]/.test(uz), id + ': ' + lv + ' Uzbek in Latin script with plain apostrophes');
        }
        assert.ok(!/[Ѐ-ӿ‘’ʻʼ]/.test(x.tr), id + ': tr in Latin script');
      }
      for (const lv of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'EX']) assert.strictEqual(Object.keys(tr[lv]).length, n, k + ': no extra ' + lv + ' translations');
    }
    // the words are kept exactly as given, even an unusual spelling
    const has = (k, word) => D[k].words.some(x => x.w === word);
    for (const [k, word] of [['0108', 'slimme down'], ['0107', 'thou'], ['0109', 'prairie vole'], ['0109', 'in a nutshell'],
                             ['0110', 'last resort'], ['0111', 'politically correct'], ['0112', 'minded'], ['0112', 'swear in']])
      assert.ok(has(k, word), `${k} keeps "${word}"`);
    assert.ok(D['0108'].words.find(x => x.w === 'slimme down').def.includes("(here: probably 'slimmed down')"));
    assert.ok(D['0107'].words.find(x => x.w === 'thou').p.includes('pronoun'), 'thou = the old word for "you"');
    // the person's name is left out: no word, no examples, no translations, not linked
    const tr11 = await w.loadTopicTranslations('2', '0111');
    assert.ok(!D['0111'].words.some(x => x.w.toLowerCase() === 'shakespeare') && !('shakespeare' in E['0111']));
    for (const lv of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'EX']) assert.ok(!('shakespeare' in tr11[lv]));
    assert.ok(!w.VocabInfo.has('shakespeare'));
    // synonyms: new words have synonyms/opposites, and every one is a topic word or a synonym-dictionary word (clickable)
    const inTopic = x => w.VocabInfo.has(x), known = x => inTopic(x) || w.VocabInfo.hasExtra(x);
    let nrel = 0;
    for (const k of Object.keys(NEW)) for (const x of D[k].words) {
      const rel = w.adjRelated(x);
      if (!rel) continue;
      nrel++;
      for (const v of rel.syn.concat(rel.ant)) assert.ok(known(v), `${k} ${x.w}: "${v}" is clickable`);
    }
    assert.ok(nrel >= 39, 'synonyms for the new words: ' + nrel);
    for (const v of ['chomp', 'love hormone', 'foster carer', 'swearing-in', 'like-minded', 'PC', 'thinner', 'investiture'])
      assert.ok(!inTopic(v) && w.VocabInfo.hasExtra(v), v + ' is in the synonym dictionary');
    for (const v of ['heartbroken', 'inauguration', 'slowdown', 'munch'])
      assert.ok(inTopic(v), v + ' is now a topic word (normal colour)');
    { const rel = w.adjRelated(D['0109'].words.find(x => x.w === 'oxytocin'));
      assert.ok(rel && rel.syn.includes('love hormone')); }
    await w.VocabInfo.loadExtra('l');
    const e = w.VocabInfo.extraEntry('love hormone');
    assert.ok(e && e.lv.length === 6 && e.uz.length === 6 && e.tr.trim(), 'love hormone: dictionary entry');
    // a new topic page works: all words, the Uzbek line under each original example
    const tp = await load('topic.html?topic=0111');
    const trp = await tp.loadTopicTranslations('2', '0111'); await new Promise(r => setTimeout(r, 0));
    assert.strictEqual(tp.document.getElementById('topic-title').textContent, NEW['0111'][0]);
    assert.strictEqual(tp.document.querySelectorAll('.entry').length, 17);
    tp.VOCAB_DATA['0111'].words.forEach((x, i) => {
      const c = tp.document.querySelectorAll('.entry')[i];
      assert.strictEqual(c.querySelector('.entry-ex').textContent, x.ex);
      assert.strictEqual(c.querySelector('.entry-uzex .uz').textContent, 'UZ' + trp.EX[x.w]);
    });
    // the main page shows the new topics after 0106
    const last = [...w.document.querySelectorAll('#topic-list .topic-card')].slice(106, 112);
    assert.deepStrictEqual(last.map(a => a.getAttribute('href')), Object.keys(NEW).map(k => 'topic.html?topic=' + k));
    assert.deepStrictEqual(last.map(a => a.querySelector('h2').textContent), Object.values(NEW).map(x => x[0]));
  }

  // ---- New Part 2 topics 0113-0120 (161 words; "sen", most likely a person's name, was left out) ----
  { const NEW = {"0113": ["Is Ignoring Someone Ever OK", 26, "ignore", "confrontation"], "0114": ["School for Ex Soldiers", 23, "refugee", "donation"], "0115": ["Story at the Ready", 18, "destine", "spooky"], "0116": ["Academic to Activist", 13, "academic", "percent"], "0117": ["Warm Hands, Warm Heart", 11, "in full", "take out"], "0118": ["Jargon", 23, "glossing", "acknowledge"], "0119": ["Aboriginal Cricketer", 28, "cricketer", "grave"], "0120": ["The Future of Vietnam's Coffee", 19, "drinker", "perspective"]};   // key: [title, words, first word, last word]
    const LV = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    w = await load('index.html');
    const D = w.VOCAB_DATA, E = w.VOCAB_EXAMPLES, keys = Object.keys(D);
    assert.deepStrictEqual(keys.slice(112, 120), Object.keys(NEW), 'topics 0113-0120 come after 0112, in order (then 0121-0127)');
    assert.strictEqual(Object.values(NEW).reduce((n, x) => n + x[1], 0), 161);
    for (const [k, [title, n, first, last]] of Object.entries(NEW)) {
      const t = D[k];
      assert.strictEqual(t.title, title, k);
      assert.strictEqual(t.slug, title.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), k + ' slug');
      assert.ok(t.desc && t.desc.split(' ').length >= 6, k + ' desc');
      assert.strictEqual(t.words.length, n, k + ' word count');
      assert.strictEqual(t.words[0].w, first, k + ' first word');
      assert.strictEqual(t.words[n - 1].w, last, k + ' last word');
      assert.strictEqual(new Set(t.words.map(x => x.w)).size, n, k + ': no word twice');
      assert.deepStrictEqual(Object.keys(E[k]), t.words.map(x => x.w), k + ': examples for exactly these words');
      const tr = await w.loadTopicTranslations('2', k);
      for (const x of t.words) {
        const id = k + ' ' + x.w;
        for (const f of ['p', 'ipa', 'def', 'tr', 'ex']) assert.ok(typeof x[f] === 'string' && x[f].trim(), id + ': ' + f);
        assert.ok(x.ipa.startsWith('/') && x.ipa.endsWith('/'), id + ': ipa');
        const set = E[k][x.w];
        assert.ok(Array.isArray(set) && set.length === 6 && set.every(s => s.trim()), id + ': six A1-C2 sentences');
        assert.strictEqual(new Set(set.concat(x.ex)).size, 7, id + ': seven different sentences');
        for (const lv of LV.concat('EX')) {
          const uz = tr[lv] && tr[lv][x.w], en = lv === 'EX' ? x.ex : set[LV.indexOf(lv)];
          assert.ok(uz && uz.trim(), id + ': ' + lv + ' Uzbek');
          assert.notStrictEqual(uz, en, id + ': ' + lv + ' Uzbek differs from the English');
          assert.ok(!/[Ѐ-ӿ‘’ʻʼ]/.test(uz), id + ': ' + lv + ' Uzbek in Latin script with plain apostrophes');
        }
        assert.ok(!/[Ѐ-ӿ‘’ʻʼ]/.test(x.tr), id + ': tr in Latin script');
      }
      for (const lv of LV.concat('EX')) assert.strictEqual(Object.keys(tr[lv]).length, n, k + ': no extra ' + lv + ' translations');
    }
    // the words are kept exactly as given, even odd fragments and lower-case names of things
    const has = (k, word) => D[k].words.some(x => x.w === word);
    for (const [k, word] of [['0113', 'expose down'], ['0114', 'do by'], ['0114', 'hundred and one'], ['0115', 'destine'], ['0115', 'cope in'],
                             ['0116', 'aids'], ['0116', 'anti'], ['0116', 'behalf'], ['0117', 'of each person'], ['0118', 'on that'],
                             ['0118', 'write on'], ['0118', 'glossing'], ['0119', 'chaperon'], ['0119', 'chaperone'], ['0120', 'vietnam'], ['0120', 'fess']])
      assert.ok(has(k, word), `${k} keeps "${word}"`);
    const def = (k, word) => D[k].words.find(x => x.w === word).def;
    assert.ok(def('0113', 'expose down').startsWith('(here: probably'), 'expose down: meaning from the context');
    assert.ok(/AIDS/.test(def('0116', 'aids')), 'aids = AIDS');
    assert.ok(/on behalf of/.test(def('0116', 'behalf')));
    // "sen" is left out: no word, no examples, no translations, not linked
    const tr20 = await w.loadTopicTranslations('2', '0120');
    assert.ok(!D['0120'].words.some(x => x.w.toLowerCase() === 'sen') && !('sen' in E['0120']));
    for (const lv of LV.concat('EX')) assert.ok(!('sen' in tr20[lv]));
    assert.ok(!w.VocabInfo.has('sen'));
    // synonyms: new words have synonyms/opposites, and every one is a topic word or a synonym-dictionary word (clickable)
    const inTopic = x => w.VocabInfo.has(x), known = x => inTopic(x) || w.VocabInfo.hasExtra(x);
    let nrel = 0;
    for (const k of Object.keys(NEW)) for (const x of D[k].words) {
      const rel = w.adjRelated(x);
      if (!rel) continue;
      nrel++;
      for (const v of rel.syn.concat(rel.ant)) assert.ok(known(v), `${k} ${x.w}: "${v}" is clickable`);
    }
    assert.ok(nrel >= 51, 'synonyms for the new words: ' + nrel);
    for (const v of ['obstinate', 'the silent treatment', 'hall of fame', 'batsman', 'arabica', 'minder', 'indigenous australian', 'in the name of'])
      assert.ok(!inTopic(v) && w.VocabInfo.hasExtra(v), v + ' is in the synonym dictionary');
    { const rel = w.adjRelated(D['0114'].words.find(x => x.w === 'stubborn'));
      assert.ok(rel && rel.syn.includes('obstinate')); }
    await w.VocabInfo.loadExtra('b');
    const e = w.VocabInfo.extraEntry('batsman');
    assert.ok(e && e.lv.length === 6 && e.uz.length === 6 && e.tr.trim(), 'batsman: dictionary entry');
    // a new topic page works: all words, the Uzbek line under each original example
    const tp = await load('topic.html?topic=0119');
    const trp = await tp.loadTopicTranslations('2', '0119'); await new Promise(r => setTimeout(r, 0));
    assert.strictEqual(tp.document.getElementById('topic-title').textContent, NEW['0119'][0]);
    assert.strictEqual(tp.document.querySelectorAll('.entry').length, 28);
    tp.VOCAB_DATA['0119'].words.forEach((x, i) => {
      const c = tp.document.querySelectorAll('.entry')[i];
      assert.strictEqual(c.querySelector('.entry-ex').textContent, x.ex);
      assert.strictEqual(c.querySelector('.entry-uzex .uz').textContent, 'UZ' + trp.EX[x.w]);
    });
    // the main page shows the new topics after 0112 (before 0121-0127)
    const last = [...w.document.querySelectorAll('#topic-list .topic-card')].slice(112, 120);
    assert.deepStrictEqual(last.map(a => a.getAttribute('href')), Object.keys(NEW).map(k => 'topic.html?topic=' + k));
    assert.deepStrictEqual(last.map(a => a.querySelector('h2').textContent), Object.values(NEW).map(x => x[0]));
    // README: the content table and the translation file range are checked with topics 0121-0127 below
  }
  // ---- New Part 2 topics 0121-0127 (126 words; the people's names "lawrence", "sander", "confucius", "vanessa" and
  //      "beth" were left out; the typo "focusse on" was written "focus on") ----
  { const NEW = {"0121": ["Blind Masseurs", 20, "ten percent", "equality"], "0122": ["BFM International Film Festival", 13, "tenth", "awe"], "0123": ["Nuclear Script", 17, "nuclear", "obliterate"], "0124": ["Poetry", 16, "poetic", "come up"], "0125": ["Adult Children", 17, "divorce", "terminate"], "0126": ["The Wisdom of Keeping Quiet", 19, "keep quiet", "sage"], "0127": ["How to Enjoy Winter", 24, "seasonal", "newsletter"]};
    const LV = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    w = await load('index.html');
    const D = w.VOCAB_DATA, E = w.VOCAB_EXAMPLES, keys = Object.keys(D);
    assert.deepStrictEqual(keys.slice(120), Object.keys(NEW), 'topics 0121-0127 come after 0120, in order, and are the last ones');
    assert.strictEqual(Object.values(NEW).reduce((n, x) => n + x[1], 0), 126);
    for (const [k, [title, n, first, last]] of Object.entries(NEW)) {
      const t = D[k];
      assert.strictEqual(t.title, title, k);
      assert.strictEqual(t.slug, title.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), k + ' slug');
      assert.ok(t.desc && t.desc.split(' ').length >= 6, k + ' desc');
      assert.strictEqual(t.words.length, n, k + ' word count');
      assert.strictEqual(t.words[0].w, first, k + ' first word');
      assert.strictEqual(t.words[n - 1].w, last, k + ' last word');
      assert.strictEqual(new Set(t.words.map(x => x.w)).size, n, k + ': no word twice');
      assert.deepStrictEqual(Object.keys(E[k]), t.words.map(x => x.w), k + ': examples for exactly these words');
      const tr = await w.loadTopicTranslations('2', k);
      for (const x of t.words) {
        const id = k + ' ' + x.w;
        for (const f of ['p', 'ipa', 'def', 'tr', 'ex']) assert.ok(typeof x[f] === 'string' && x[f].trim(), id + ': ' + f);
        assert.ok(x.ipa.startsWith('/') && x.ipa.endsWith('/'), id + ': ipa');
        const set = E[k][x.w];
        assert.ok(Array.isArray(set) && set.length === 6 && set.every(s => s.trim()), id + ': six A1-C2 sentences');
        assert.strictEqual(new Set(set.concat(x.ex)).size, 7, id + ': seven different sentences');
        for (const lv of LV.concat('EX')) {
          const uz = tr[lv] && tr[lv][x.w], en = lv === 'EX' ? x.ex : set[LV.indexOf(lv)];
          assert.ok(uz && uz.trim(), id + ': ' + lv + ' Uzbek');
          assert.notStrictEqual(uz, en, id + ': ' + lv + ' Uzbek differs from the English');
          assert.ok(!/[Ѐ-ӿ‘’ʻʼ]/.test(uz), id + ': ' + lv + ' Uzbek in Latin script with plain apostrophes');
        }
        assert.ok(!/[Ѐ-ӿ‘’ʻʼ]/.test(x.tr), id + ': tr in Latin script');
      }
      for (const lv of LV.concat('EX')) assert.strictEqual(Object.keys(tr[lv]).length, n, k + ': no extra ' + lv + ' translations');
    }
    // the words are kept exactly as given, even fragments and unusual forms; only the typo "focusse on" was fixed
    const has = (k, word) => D[k].words.some(x => x.w === word);
    for (const [k, word] of [['0121', 'ten percent'], ['0121', 'jump off'], ['0124', 'lend oneself'], ['0124', 'like royalty'], ['0124', 'on and off'],
                             ['0125', 'plump'], ['0125', 'plump for'], ['0125', 'even as'], ['0126', 'lay back'], ['0126', 'at a time'],
                             ['0127', 'tough out'], ['0127', 'centric'], ['0127', 'colder'], ['0127', 'focussed'], ['0127', 'in some way']])
      assert.ok(has(k, word), `${k} keeps "${word}"`);
    assert.ok(has('0127', 'focus on') && !has('0127', 'focusse on'), 'the typo "focusse on" is written "focus on"');
    const def = (k, word) => D[k].words.find(x => x.w === word).def;
    assert.ok(/tough it out/.test(def('0127', 'tough out')), 'tough out: as in "tough it out"');
    assert.ok(/\(here: /.test(def('0126', 'lay back')), 'lay back: meaning from the context');
    // the people's names are left out: no word, no examples, no translations, not linked
    for (const [k, name] of [['0122', 'lawrence'], ['0123', 'sander'], ['0126', 'confucius'], ['0126', 'vanessa'], ['0127', 'beth']]) {
      const trk = await w.loadTopicTranslations('2', k);
      assert.ok(!D[k].words.some(x => x.w.toLowerCase() === name) && !(name in E[k]), name + ' left out');
      for (const lv of LV.concat('EX')) assert.ok(!(name in trk[lv]), name + ': no ' + lv + ' translation');
      assert.ok(!w.VocabInfo.has(name), name + ' is not a word of any topic');
    }
    // synonyms: new words have synonyms/opposites, and every one is a topic word or a synonym-dictionary word (clickable)
    const inTopic = x => w.VocabInfo.has(x), known = x => inTopic(x) || w.VocabInfo.hasExtra(x);
    let nrel = 0;
    for (const k of Object.keys(NEW)) for (const x of D[k].words) {
      const rel = w.adjRelated(x);
      if (!rel) continue;
      nrel++;
      for (const v of rel.syn.concat(rel.ant)) assert.ok(known(v), `${k} ${x.w}: "${v}" is clickable`);
    }
    assert.ok(nrel >= 51, 'synonyms for the new words: ' + nrel);
    // the 25 synonym-dictionary entries added for them
    const XNEW = ['a long time ago', 'atomic', 'barber', 'candle glow', 'chillier', 'entitlement', 'estranged', 'exclusive control', 'fallout',
                  'imagery', 'jump in', 'licensed', 'lie back', 'massage therapist', 'mood disorder', 'overlooked', 'radiation poisoning',
                  'radioactivity', 'releasing', 'seamstress', 'sole right', 'spine-chilling', 'take it easy', 'travel cost', 'wise person'];
    for (const v of XNEW) assert.ok(!inTopic(v) && w.VocabInfo.hasExtra(v), v + ' is in the synonym dictionary');
    assert.strictEqual(w.VOCAB_EXTRA_INDEX.length, 7124, 'synonym dictionary: 7099 + 25 words');
    { const rel = w.adjRelated(D['0121'].words.find(x => x.w === 'dressmaker'));
      assert.ok(rel && rel.syn.includes('seamstress')); }
    await w.VocabInfo.loadExtra('s');
    const e = w.VocabInfo.extraEntry('seamstress');
    assert.ok(e && e.lv.length === 6 && e.uz.length === 6 && e.tr.trim(), 'seamstress: dictionary entry');
    // "sighted" (0121) is now a topic word, so it is no longer shown in green on other cards
    assert.ok(inTopic('sighted') && !w.VocabInfo.hasExtra('sighted'));
    // noun forms of the new nouns (22 nouns that were in no topic before)
    const NF = { masseuse: ['C', 'masseuse', '/mæˈsɜːz/', 'masseuses', '/mæˈsɜːzɪz/'],
                 'court of law': ['C', 'court of law', '/ˌkɔːt əv ˈlɔː/', 'courts of law', '/ˌkɔːts əv ˈlɔː/'],
                 monopoly: ['C', 'monopoly', '/məˈnɒpəli/', 'monopolies', '/məˈnɒpəliz/'],
                 sage: ['C', 'sage', '/seɪdʒ/', 'sages', '/ˈseɪdʒɪz/'],
                 symbolism: ['U', 'symbolism', '/ˈsɪmbəlɪzəm/', '', ''], sagacity: ['U', 'sagacity', '/səˈɡæsəti/', '', ''],
                 candlelight: ['U', 'candlelight', '/ˈkændllaɪt/', '', ''], 'radiation sickness': ['U', 'radiation sickness', '/ˌreɪdiˈeɪʃn sɪknəs/', '', ''] };
    for (const k in NF) assert.deepStrictEqual(w.NOUN_FORMS[k], NF[k], 'noun forms of ' + k);
    for (const k of Object.keys(NEW)) for (const x of D[k].words)
      if (/(^|[^o])noun\b/i.test(x.p)) assert.ok(w.nounForms(x), `${k} ${x.w}: noun forms`);
    // a new topic page works: all words, the Uzbek line under each original example, the noun forms
    const tp = await load('topic.html?topic=0121');
    const trp = await tp.loadTopicTranslations('2', '0121'); await new Promise(r => setTimeout(r, 0));
    assert.strictEqual(tp.document.getElementById('topic-title').textContent, NEW['0121'][0]);
    assert.strictEqual(tp.document.querySelectorAll('.entry').length, 20);
    tp.VOCAB_DATA['0121'].words.forEach((x, i) => {
      const c = tp.document.querySelectorAll('.entry')[i];
      assert.strictEqual(c.querySelector('.entry-ex').textContent, x.ex);
      assert.strictEqual(c.querySelector('.entry-uzex .uz').textContent, 'UZ' + trp.EX[x.w]);
    });
    { const i = tp.VOCAB_DATA['0121'].words.findIndex(x => x.w === 'masseuse');
      assert.strictEqual(tp.document.querySelectorAll('.entry')[i].querySelector('.entry-nounforms').textContent,
        'Singular: masseuse /mæˈsɜːz/ · Plural: masseuses /mæˈsɜːzɪz/'); }
    // the main page shows the new topics last
    w = await load('index.html');
    const last = [...w.document.querySelectorAll('#topic-list .topic-card')].slice(-7);
    assert.deepStrictEqual(last.map(a => a.getAttribute('href')), Object.keys(NEW).map(k => 'topic.html?topic=' + k));
    assert.deepStrictEqual(last.map(a => a.querySelector('h2').textContent), Object.values(NEW).map(x => x[0]));
    // README (Node only): the content table, the translation file range and the idioms' links
    if (typeof require === 'function') {
      const md = require('fs').readFileSync(path.join(__dirname, 'README.md'), 'utf8');
      assert.ok(md.includes('| Part 2 | **127** | **3,578** | **21,468** |'));
      assert.ok(md.includes('| **Total** | **635** | **15,152** | **90,912** |'));
      assert.ok(md.includes('# 0001.js … 0127.js'));
      assert.ok(!md.includes('| Part 2 | **120** |') && !md.includes('0001.js … 0120.js'), 'old numbers gone');
      assert.ok(md.includes("Of the idioms' 2,585 synonyms and opposites, 1,442 are words of Part 1 or Part 2 and 335 come from the synonym dictionary."));
    }
  }

  // ---- 15 words added to the existing Part 2 topics 0001-0004 (from the pasted list; words already there were not added twice;
  //      the pasted "visually" and "impaired" were merged into one card, "visually impaired") ----
  { const ADDED = { '0001': [20, ['diet', 'food secure', 'priority', 'essentially', 'continent', 'catching up']],
                    '0002': [17, ['through this tea set', 'tea-aholic', 'great deal of propaganda', 'tied in with', 'Methodism']],
                    '0003': [25, ['pin']],
                    '0004': [20, ['carriage', 'visually impaired', 'soundtrack']] };   // key: [words before, added words in order]
    const ALREADY = { '0001': 'political will', '0002': 'industrious', '0003': 'bizarre', '0004': 'take for granted' };
    const NEWDICT = ['landmass', 'closing the gap', 'falling behind', 'tea addict', 'tea lover', 'connected with', 'partially sighted', 'background noise'];
    w = await load('index.html');
    const D = w.VOCAB_DATA, E = w.VOCAB_EXAMPLES;
    assert.strictEqual(Object.values(ADDED).reduce((n, x) => n + x[1].length, 0), 15);
    assert.deepStrictEqual(Object.keys(D).slice(0, 4), Object.keys(ADDED), 'no new topic, same order');
    for (const [k, [before, words]] of Object.entries(ADDED)) {
      const t = D[k];
      assert.strictEqual(t.words.length, before + words.length, k + ' word count');
      assert.deepStrictEqual(t.words.slice(before).map(x => x.w), words, k + ': added at the end, in order, spelled as given');
      assert.strictEqual(new Set(t.words.map(x => x.w.toLowerCase())).size, t.words.length, k + ': no word twice');
      assert.strictEqual(t.words.filter(x => x.w === ALREADY[k]).length, 1, k + ': "' + ALREADY[k] + '" (already there) only once');
      const tr = await w.loadTopicTranslations('2', k);
      for (const x of t.words.slice(before)) {
        const id = k + ' ' + x.w;
        for (const f of ['p', 'ipa', 'def', 'tr', 'ex']) assert.ok(typeof x[f] === 'string' && x[f].trim(), id + ': ' + f);
        assert.ok(x.ipa.startsWith('/') && x.ipa.endsWith('/'), id + ': ipa');
        const set = E[k][x.w];
        assert.ok(Array.isArray(set) && set.length === 6 && set.every(s => s.trim()), id + ': six A1-C2 sentences');
        assert.strictEqual(new Set(set.concat(x.ex)).size, 7, id + ': seven different sentences');
        for (const lv of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'EX']) {
          const uz = tr[lv] && tr[lv][x.w];
          assert.ok(uz && uz.trim(), id + ': ' + lv + ' Uzbek');
          assert.ok(!/[Ѐ-ӿ‘’ʻʼ]/.test(uz), id + ': ' + lv + ' Uzbek in Latin script with plain apostrophes');
        }
        assert.ok(!/[Ѐ-ӿ‘’ʻʼ]/.test(x.tr), id + ': tr in Latin script');
        // synonyms / opposites (if any): every one is clickable (topic word or synonym dictionary)
        const rel = w.adjRelated(x);
        if (rel) for (const v of rel.syn.concat(rel.ant)) assert.ok(w.VocabInfo.has(v) || w.VocabInfo.hasExtra(v), id + ': "' + v + '" clickable');
      }
      // the words that were already there still have their examples and translations
      for (const x of t.words.slice(0, before)) {
        assert.ok(Array.isArray(E[k][x.w]), k + ' ' + x.w + ': examples kept');
        for (const lv of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'EX']) assert.ok(tr[lv][x.w], k + ' ' + x.w + ': ' + lv + ' kept');
      }
      assert.strictEqual(Object.keys(tr.EX).length, t.words.length, k + ': one translation per word');
    }
    // new words now with their own synonym entries
    for (const [k, word] of [['0001', 'continent'], ['0001', 'catching up'], ['0002', 'tea-aholic'], ['0004', 'visually impaired'], ['0004', 'soundtrack']])
      assert.ok(w.adjRelated(D[k].words.find(x => x.w === word)), k + ' ' + word + ': synonyms');
    // the merged card: no separate "visually" / "impaired" card, examples, translations or synonym entries left behind
    { const tr4 = await w.loadTopicTranslations('2', '0004');
      for (const old of ['visually', 'impaired']) {
        assert.ok(!D['0004'].words.some(x => x.w === old), '0004: no "' + old + '" card');
        assert.ok(!(old in E['0004']), '0004: no examples for "' + old + '"');
        for (const lv of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'EX']) assert.ok(!(old in tr4[lv]), '0004: no ' + lv + ' translation for "' + old + '"');
        assert.strictEqual(w.adjRelated({ w: old, p: old === 'visually' ? 'adverb' : 'adjective' }), null, 'no synonym entry for "' + old + '"');
      }
      const vi = D['0004'].words.find(x => x.w === 'visually impaired');
      assert.strictEqual(vi.p, 'adjective');
      assert.ok(vi.ex.startsWith('Visually impaired passengers'), 'original example kept');
      assert.deepStrictEqual(w.adjRelated(vi), { syn: ['blind', 'partially sighted'], ant: ['sighted'] }); }
    // "impaired" is a dictionary word again (green); "by sight" and "unimpaired" (only used by the old cards) are gone;
    // the new dictionary words are green
    assert.ok(!w.VocabInfo.has('impaired') && w.VocabInfo.hasExtra('impaired'));
    for (const v of ['by sight', 'unimpaired']) assert.ok(!w.VocabInfo.has(v) && !w.VocabInfo.hasExtra(v), v + ' removed');
    for (const v of NEWDICT) {
      assert.ok(w.VocabInfo.hasExtra(v) && !w.VocabInfo.has(v), v + ': synonym dictionary word');
      await w.VocabInfo.loadExtra(v[0]);   // all nine start with a letter a-z
      const e = w.VocabInfo.extraEntry(v);
      assert.ok(e && e.p && e.ipa && e.def && e.tr && e.lv.length === 6 && e.uz.length === 6, v + ': full entry');
      assert.ok(e.uz.every(u => u.trim() && !/[Ѐ-ӿ‘’ʻʼ]/.test(u)), v + ': Uzbek sentences');
    }
    // topic 0004 page: the new cards at the end with their numbers; a new green link opens its dictionary entry
    const tp = await load('topic.html?topic=0004');
    const cards = [...tp.document.querySelectorAll('.entry')];
    assert.strictEqual(cards.length, 23);
    assert.deepStrictEqual(cards.slice(20).map(c => [c.dataset.id, c.querySelector('.entry-no').textContent]),
      [['0004|carriage', '21'], ['0004|visually impaired', '22'], ['0004|soundtrack', '23']]);
    const vic = cards[21];
    assert.strictEqual(vic.querySelector('.entry-related').textContent, 'Synonyms: blind, partially sighted · Opposites: sighted');
    assert.deepStrictEqual([...vic.querySelectorAll('.wi-link')].map(b => [b.textContent, b.classList.contains('wi-extra')]),
      [['blind', false], ['partially sighted', true], ['sighted', false]], 'blind and sighted (0121) are topic words; partially sighted is green');
    const un = [...vic.querySelectorAll('.wi-link')].find(b => b.textContent === 'partially sighted');
    un.click();
    await tp.VocabInfo.open(un.dataset.w, un.dataset.of, un.dataset.ofp); await new Promise(r => setTimeout(r, 0));
    assert.strictEqual(tp.document.getElementById('wi-title').textContent, 'visually impaired');
    const cur = tp.document.querySelector('.wi-current');
    assert.strictEqual(cur.dataset.w, 'partially sighted');
    checkExtraRow(tp, cur);
    tp.document.getElementById('wi-close').click();
  }

  // ---- Telegram channel link (PDF and audio files): card on the main page + README ----
  { const URL_TG = 'https://t.me/SixMinutesEnglishBBC';
    w = await load('index.html');
    const d = w.document, a = d.getElementById('tg-link');
    assert.ok(a, 'Telegram card on the main page');
    assert.strictEqual(d.querySelectorAll('a[href*="t.me/"]').length, 1, 'exactly one Telegram link');
    assert.strictEqual(a.tagName, 'A');
    assert.strictEqual(a.getAttribute('href'), URL_TG);
    assert.strictEqual(a.getAttribute('target'), '_blank', 'opens in a new tab');
    assert.deepStrictEqual(a.getAttribute('rel').split(' ').sort(), ['noopener', 'noreferrer']);
    assert.ok(a.title, 'has a tooltip');
    // place: in the header, after the intro text and before the buttons
    const hero = d.querySelector('header.hero');
    assert.ok(hero.contains(a));
    assert.strictEqual(a.previousElementSibling.tagName, 'P');
    assert.ok(a.nextElementSibling.classList.contains('hero-actions'));
    // content: icon, title, channel name, button
    assert.ok(a.querySelector('.tg-icon svg'), 'Telegram icon');
    assert.strictEqual(a.querySelector('.tg-icon').getAttribute('aria-hidden'), 'true');
    assert.strictEqual(a.querySelector('.tg-title').textContent, '🎧 Get the PDF and audio files');
    assert.match(a.querySelector('.tg-sub').textContent, /6 Minute English/);
    assert.strictEqual(a.querySelector('.tg-handle').textContent, '@SixMinutesEnglishBBC');
    assert.strictEqual(a.querySelector('.tg-cta').textContent, 'Open Telegram →');
    // styles: colours for both themes, hover, keyboard focus, phone layout
    const css = [...d.querySelectorAll('style')].map(x => x.textContent).join('\n');
    const block = sel => { const i = css.indexOf(sel + '{'); assert.ok(i >= 0, 'style ' + sel); return css.slice(i, css.indexOf('}', i)); };
    for (const theme of [':root,\n  [data-theme="dark"]', '[data-theme="light"]'])
      for (const v of ['--tg:', '--tg-bg:', '--tg-line:']) assert.ok(block(theme).includes(v), theme + ' ' + v);
    assert.ok(css.includes('.tg-card:hover{') && css.includes('.tg-card:focus-visible{'));
    const phone = css.slice(css.indexOf('@media (max-width: 600px)'));
    assert.ok(phone.includes('.tg-card{') && phone.includes('.tg-cta{'), 'phone layout');
    // clicking the card does not change anything on the page (it only opens the link)
    const before = JSON.stringify(store);
    a.addEventListener('click', e => e.preventDefault(), { once: true });
    a.click();
    assert.strictEqual(JSON.stringify(store), before);
    // only on the main page, not on topic pages
    const tp = await load('topic.html?topic=0001');
    assert.ok(!tp.document.getElementById('tg-link') && !tp.document.querySelector('a[href*="t.me/"]'));
    // README (Node only): the tip box with the badge, the plain link and the feature line
    if (typeof require === 'function') {
      const md = require('fs').readFileSync(path.join(__dirname, 'README.md'), 'utf8');
      assert.ok(md.includes('> ### 🎧 PDF and audio files on Telegram'));
      assert.ok(md.includes(`[![Telegram: @SixMinutesEnglishBBC](https://img.shields.io/badge/Telegram-@SixMinutesEnglishBBC-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](${URL_TG})`));
      assert.ok(md.includes(`> 👉 **${URL_TG}**`));
      assert.ok(md.includes(`- 🎧 **PDF and audio:** the card on the main page opens the [Telegram channel](${URL_TG})`));
      assert.ok(md.indexOf('PDF and audio files on Telegram') < md.indexOf('## Features'), 'near the top');
    }
  }

  // ---- Topic completion star (main page): ☆ next to the topic number; ★ = completed, the card fades; click again to undo ----
  { delete store['vocab-done']; store['vocab-part'] = '2';
    w = await load('index.html');
    let d = w.document;
    const cards = () => [...d.querySelectorAll('#topic-list .topic-card')];
    const star = c => c.querySelector('.topic-star');
    const isDone = c => c.classList.contains('done');
    // every topic card has a star button first in its top-left name block, before the number; nothing completed yet
    assert.strictEqual(cards().length, 127);
    for (const c of cards()) {
      const b = star(c), key = c.querySelector('.topic-number').textContent;
      assert.ok(b && b.tagName === 'BUTTON' && b.type === 'button', key + ': star button');
      assert.strictEqual(c.querySelector('.topic-name').firstElementChild, b, key + ': star before the number');
      assert.strictEqual(b.nextElementSibling.className, 'topic-number mono');
      assert.strictEqual(b.textContent, '☆');
      assert.strictEqual(b.getAttribute('aria-pressed'), 'false');
      assert.strictEqual(b.title, 'Mark this topic as completed');
      assert.ok(b.getAttribute('aria-label').startsWith('Completed: ' + key + ' '));
      assert.strictEqual(c.dataset.done, '2:' + key);
      assert.ok(!isDone(c));
    }
    // the rest of the card is unchanged: link, number, title, word count, description
    { const c = cards()[0], t = w.VOCAB_DATA['0001'];
      assert.strictEqual(c.getAttribute('href'), 'topic.html?topic=0001');
      assert.strictEqual(c.querySelector('h2').textContent, t.title);
      assert.strictEqual(c.querySelector('.topic-count').textContent, t.words.length + ' words');
      assert.strictEqual(c.querySelector('p').textContent, t.desc); }
    // click: completed, saved; the click does not open the topic
    const c2 = cards()[1];
    const notCancelled = star(c2).dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
    assert.ok(!notCancelled, 'the star click does not follow the topic link');
    assert.ok(isDone(c2));
    assert.strictEqual(star(c2).textContent, '★');
    assert.strictEqual(star(c2).getAttribute('aria-pressed'), 'true');
    assert.strictEqual(star(c2).title, 'Completed — click to undo');
    assert.deepStrictEqual(JSON.parse(store['vocab-done']), ['2:0002']);
    assert.deepStrictEqual(cards().filter(isDone).map(c => c.dataset.done), ['2:0002'], 'only that topic');
    star(cards()[5]).click();
    assert.deepStrictEqual(JSON.parse(store['vocab-done']), ['2:0002', '2:0006']);
    // styles: gold star in both themes, faded card text (not the star), hover, keyboard focus
    const css = [...d.querySelectorAll('style')].map(x => x.textContent).join('\n');
    const rule = sel => { const i = css.indexOf(sel + '{'); assert.ok(i >= 0, 'style ' + sel); return css.slice(i, css.indexOf('}', i)); };
    assert.ok(rule(':root,\n  [data-theme="dark"]').includes('--star:') && rule('[data-theme="light"]').includes('--star:'), '--star in both themes');
    assert.ok(rule('.topic-card.done .topic-star').includes('color: var(--star)'), 'completed star changes colour');
    assert.ok(rule('.topic-star').includes('color: var(--muted)'), 'open star is grey');
    { const i = css.indexOf('.topic-card.done .topic-number, .topic-card.done h2, .topic-card.done .topic-count,');
      assert.ok(i >= 0);
      const r = css.slice(i, css.indexOf('}', i));
      assert.ok(r.includes('.topic-card.done p, .topic-card.done .topic-open{') && r.includes('opacity: .4'), 'completed card text fades');
      assert.ok(!r.includes('topic-star'), 'the star itself does not fade');
      assert.ok(!/\.topic-card\.done\s*\{[^}]*opacity/.test(css), 'not the whole card (the star stays clear)'); }
    assert.ok(css.includes('.topic-star:hover{') && css.includes('.topic-star:focus-visible{'));
    // reload: still completed
    w = await load('index.html'); d = w.document;
    assert.deepStrictEqual(cards().filter(isDone).map(c => c.dataset.done), ['2:0002', '2:0006'], 'saved after reload');
    assert.ok(cards().filter(isDone).every(c => star(c).textContent === '★'));
    // Part 1 is separate: its 0002 is not completed; completing it does not touch Part 2
    d.querySelector('.part-btn[data-part="1"]').click();
    assert.strictEqual(cards().length, 508);
    assert.strictEqual(cards().filter(isDone).length, 0, 'Part 1: nothing completed');
    assert.strictEqual(cards()[1].dataset.done, '1:0002');
    star(cards()[1]).click();
    assert.deepStrictEqual(JSON.parse(store['vocab-done']), ['2:0002', '2:0006', '1:0002']);
    d.querySelector('.part-btn[data-part="2"]').click();
    assert.deepStrictEqual(cards().filter(isDone).map(c => c.dataset.done), ['2:0002', '2:0006']);
    // undo: click again
    star(cards()[1]).click();
    assert.ok(!isDone(cards()[1]));
    assert.strictEqual(star(cards()[1]).textContent, '☆');
    assert.strictEqual(star(cards()[1]).getAttribute('aria-pressed'), 'false');
    assert.deepStrictEqual(JSON.parse(store['vocab-done']), ['2:0006', '1:0002']);
    // a completed topic still opens normally (only the star is special)
    { const c = cards()[5];
      // the click must reach the document not yet cancelled (a star click is cancelled and stopped); cancel it there
      // only to stop the real navigation in the test
      let seen = null;
      d.addEventListener('click', e => { seen = !e.defaultPrevented; e.preventDefault(); }, { once: true });
      c.querySelector('h2').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      assert.strictEqual(seen, true, 'clicking the card text follows the topic link');
      assert.ok(isDone(c), 'clicking the card does not change the mark'); }
    // broken or missing saved value: no error, nothing completed
    store['vocab-done'] = 'not json';
    w = await load('index.html'); d = w.document;
    assert.strictEqual(cards().filter(isDone).length, 0);
    star(cards()[0]).click();
    assert.deepStrictEqual(JSON.parse(store['vocab-done']), ['2:0001']);
    // the star is only on the main page
    const tp = await load('topic.html?topic=0001');
    assert.ok(!tp.document.querySelector('.topic-star'));
    // README (Node only): the feature line
    if (typeof require === 'function') {
      const md = require('fs').readFileSync(path.join(__dirname, 'README.md'), 'utf8');
      assert.ok(md.includes('- ⭐ **Completed topics:** press the ☆ star next to a topic number on the main page'));
    }
    delete store['vocab-done'];
  }

  // ---- Main page search: finds words in Part 1 and Part 2, whichever part is open ----
  for (const open of ['1', '2']) {
    store['vocab-part'] = open;
    w = await load('index.html');
    const d = w.document, input = d.getElementById('global-search'), res = d.getElementById('search-results');
    assert.ok(input.placeholder.includes('Part 1 and Part 2'));
    const search = q => { input.value = q; input.dispatchEvent(new w.Event('input')); return [...res.querySelectorAll('.search-hit')]; };
    const info = a => ({ href: a.getAttribute('href'), word: a.querySelector('.hit-word').firstChild.textContent.replace(/<\/?mark>/g, ''),
                         topic: a.querySelector('.hit-topic').textContent });
    // a word that is only in Part 1, and one only in Part 2 — both found from either part
    for (const [q, pt, data] of [['abbreviation', '1', w.VOCAB_DATA_PART1], ['acrobatics', '2', w.VOCAB_DATA]]) {
      const key = Object.keys(data).find(k => data[k].words.some(x => x.w.toLowerCase() === q));
      assert.ok(key, q + ' is in Part ' + pt);
      const hits = search(q).map(info), h = hits.find(x => x.topic.startsWith('Part ' + pt + ' · ' + key + ' · '));
      assert.ok(h, open + ': finds ' + q + ' in Part ' + pt);
      assert.strictEqual(h.topic, 'Part ' + pt + ' · ' + key + ' · ' + data[key].title);
      assert.strictEqual(h.href, 'topic.html?topic=' + key + (pt === '1' ? '&part=1' : '') + '&q=' + encodeURIComponent(data[key].words.find(x => x.w.toLowerCase() === q).w));
      assert.ok(hits.filter(x => x.word.toLowerCase() === q).every(x => x.topic.startsWith('Part ' + pt + ' ')), q + ': word hits only in Part ' + pt);
    }
    // a word in both parts: hits from both, the open part first
    const hits = search('accommodation').map(info).filter(x => x.word.toLowerCase() === 'accommodation');
    assert.ok(hits.some(x => x.topic.startsWith('Part 1 ')) && hits.some(x => x.topic.startsWith('Part 2 ')), open + ': both parts');
    assert.ok(hits[0].topic.startsWith('Part ' + open + ' '), open + ': the open part comes first');
    // the match count covers both parts
    { const q = 'accommodation', count = [w.VOCAB_DATA_PART1, w.VOCAB_DATA].reduce((n, data) => n + Object.values(data).reduce((m, t) =>
        m + t.words.filter(x => [x.w, x.tr || '', x.def || ''].some(v => v.toLowerCase().includes(q))).length, 0), 0);
      search(q);
      assert.strictEqual(parseInt(res.querySelector('.search-meta').textContent), count, open + ': match count'); }
    // switching part keeps the results from both parts
    search('acrobatics');
    d.querySelector('.part-btn[data-part="' + (open === '1' ? '2' : '1') + '"]').click();
    assert.ok([...res.querySelectorAll('.hit-topic')].some(x => x.textContent.startsWith('Part 2 ')), open + ': still found after switching part');
    // no match
    search('zzqqxx');
    assert.strictEqual(res.querySelector('.search-empty').textContent, 'No words match your search.');
  }
  store['vocab-part'] = '2';
  // README (Node only): the search line and the file tree note describe the search in both parts
  if (typeof require === 'function') {
    const md = require('fs').readFileSync(path.join(__dirname, 'README.md'), 'utf8');
    const line = md.split('\n').find(l => l.startsWith('- 🔍 **Search:**'));
    assert.ok(line, 'README has the search line');
    for (const part of ['**both Part 1 and Part 2**', 'whichever part is open', '`Part 1 · 0001 · ' + w.VOCAB_DATA_PART1['0001'].title + '`',
                        'Results from the open part come first', 'listed under each', '**/**', '**Enter**', '**Esc**'])
      assert.ok(line.includes(part), 'README search line: ' + part);
    assert.ok(md.includes('# Home page: topic list, search (Part 1 + Part 2), Part 1/2 and Random buttons'));
  }

  // ---- README (Node only): numbers and file ranges match the data, so the README is updated whenever topics are added ----
  if (typeof require === 'function') {
    const fs = require('fs'), md = fs.readFileSync(path.join(__dirname, 'README.md'), 'utf8');
    w = await load('index.html');
    const fmt = n => n.toLocaleString('en-US'), b = n => '**' + fmt(n) + '**';
    const PARTS = { '1': w.VOCAB_DATA_PART1, '2': w.VOCAB_DATA };
    const stat = D => ({ topics: Object.keys(D).length, words: Object.values(D).reduce((n, t) => n + t.words.length, 0) });
    const s1 = stat(PARTS['1']), s2 = stat(PARTS['2']);
    // Content table: Part 1, Part 2 and Total rows (six A1-C2 sentences per word)
    const row = (name, s) => `| ${name} | ${b(s.topics)} | ${b(s.words)} | ${b(s.words * 6)} |`;
    assert.ok(md.includes(row('Part 1', s1)), 'README Part 1 row: ' + row('Part 1', s1));
    assert.ok(md.includes(row('Part 2', s2)), 'README Part 2 row: ' + row('Part 2', s2));
    const tot = { topics: s1.topics + s2.topics, words: s1.words + s2.words };
    assert.ok(md.includes(`| **Total** | ${b(tot.topics)} | ${b(tot.words)} | ${b(tot.words * 6)} |`), 'README Total row');
    const table = md.slice(md.indexOf('## Content'), md.indexOf('## Project structure'));
    assert.strictEqual((table.match(/^\| (Part \d|\*\*Total\*\*) \|/gm) || []).length, 3, 'exactly three rows in the Content table');
    // also the example sentences really are six per word in both parts
    for (const [pt, E] of [['1', w.VOCAB_EXAMPLES_PART1], ['2', w.VOCAB_EXAMPLES]])
      for (const [k, t] of Object.entries(PARTS[pt])) for (const x of t.words)
        assert.strictEqual((E[k][x.w] || []).length, 6, `Part ${pt} ${k} ${x.w}: six A1-C2 sentences`);
    // Project structure: translation file ranges = the first and last topic of each part, and those files exist
    for (const pt of ['1', '2']) {
      const keys = Object.keys(PARTS[pt]), first = keys[0], last = keys[keys.length - 1];
      assert.ok(md.includes(`part${pt}/             # ${first}.js … ${last}.js`), `README part${pt} file range ${first}.js … ${last}.js`);
      const files = fs.readdirSync(path.join(__dirname, 'translations', 'part' + pt)).filter(f => /^\d{4}\.js$/.test(f)).sort();
      assert.deepStrictEqual(files, keys.map(k => k + '.js'), `translations/part${pt}: one file per topic`);
    }
    // the removed sections stay removed
    assert.ok(!md.includes('### New in Part 2') && !md.includes('15 words added to existing topics'), 'no "New in Part 2" section');
    // every feature described in this session is still listed
    for (const line of ['- 🗂️ **Two parts:**', '- 🔍 **Search:**', '- ⭐ **Completed topics:**', '- 🎧 **PDF and audio:**'])
      assert.ok(md.split('\n').some(l => l.startsWith(line)), 'README feature line ' + line);
  }

  // ---- Idioms (Essential English Idioms): a tab next to Part 2 lists the lessons as topic-style cards under a heading per level —
  //      Elementary 01-13 + review R01, Intermediate 14-27 + review R02, Advanced 28-39 + review R03;
  //      idioms.html?lesson=NN is the lesson page ----
  {
    store['vocab-part'] = '2'; delete store['vocab-done'];
    w = await load('index.html');
    let d = w.document;
    const I = w.IDIOMS_DATA, INFO = w.IDIOMS_INFO, LK = w.IDIOMS_ORDER;
    const pad = n => String(n).padStart(2, '0'), range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => pad(a + i));
    // order: each review after its lessons (keys "10"-"27" would come first in Object.keys)
    assert.deepStrictEqual(LK, [...range(1, 13), 'R01', ...range(14, 27), 'R02', ...range(28, 39), 'R03']);
    assert.deepStrictEqual(Object.keys(I).sort(), [...LK].sort());
    const LES = LK.filter(k => !I[k].review), ELEM = range(1, 13), INTER = range(14, 27), ADV = range(28, 39);
    assert.strictEqual(INFO.book, 'Essential English Idioms');
    assert.deepStrictEqual(INFO.levels, ['Elementary', 'Intermediate', 'Advanced']);
    assert.ok(INFO.sep.startsWith('The symbol (S) indicates that an idiom is separable'));
    LK.forEach(k => assert.strictEqual(I[k].level, ELEM.includes(k) || k === 'R01' ? 'Elementary' : INTER.includes(k) || k === 'R02' ? 'Intermediate' : 'Advanced', k));
    // data: 12 idioms per lesson (Lesson 32 of the book: 11); every idiom has text, meaning and 2+ examples; no double spaces
    const nI = k => k === '32' ? 11 : 12;
    for (const k of LES) {
      assert.strictEqual(I[k].title, 'Lesson ' + Number(k));
      assert.strictEqual(I[k].items.length, nI(k), k);
      for (const it of I[k].items) {
        assert.ok(it.p && it.def && Array.isArray(it.ex) && it.ex.length >= 2, k + ' ' + it.p);
        assert.ok(!('s' in it) || it.s === true, k + ' ' + it.p);
        assert.ok(!/  |^\s|\s$/.test([it.p, it.def, it.also || '', it.note || '', ...it.ex].join('|')), k + ' ' + it.p + ': spaces');
        if (/\(S\)/.test(it.def)) assert.ok(it.s, k + ' ' + it.p + ': a separable meaning -> S');
        // IPA (British, Oxford style, IPA "ɡ"), Uzbek meaning (Latin script, ASCII apostrophe), synonyms and opposites
        assert.ok(/^\/[^/]+\/(, \/[^/]+\/)*$/.test(it.ipa) && !/g|\(r\)/.test(it.ipa), k + ' ' + it.p + ' ipa: ' + it.ipa);
        assert.ok(it.tr && !/[\u0400-\u04FF\u02BB\u2018\u2019`]/.test(it.tr), k + ' ' + it.p + ' tr: ' + it.tr);
        assert.ok(Array.isArray(it.syn) && it.syn.length >= 1 && Array.isArray(it.ant), k + ' ' + it.p + ' syn/ant');
        [...it.syn, ...it.ant].forEach(x => assert.ok(x && x === x.trim() && (!/^to /.test(x) || /^to (date|and fro|say nothing of)$/.test(x)) && x !== it.p, k + ' ' + it.p + ' related: ' + x));   // no infinitive "to"
        assert.strictEqual(new Set([...it.syn, ...it.ant]).size, it.syn.length + it.ant.length, k + ' ' + it.p + ' no repeats');
        assert.deepStrictEqual(Object.keys(it), ['p', 'ipa', 'def', 'tr', 's', 'also', 'note', 'syn', 'ant', 'ex'].filter(f => f in it), k + ' ' + it.p + ' field order');
      }
    }
    const all = LES.flatMap(k => I[k].items), nEx = a => a.reduce((n, x) => n + x.ex.length, 0);
    const elem = ELEM.flatMap(k => I[k].items), inter = INTER.flatMap(k => I[k].items), adv = ADV.flatMap(k => I[k].items);
    assert.deepStrictEqual([elem.length, nEx(elem), inter.length, nEx(inter), adv.length, nEx(adv)], [156, 342, 168, 366, 143, 306]);
    assert.strictEqual(all.length, 467);
    assert.strictEqual(all.filter(x => x.s).length, 42 + inter.filter(x => x.s).length + adv.filter(x => x.s).length);
    assert.strictEqual(elem.filter(x => x.s).length, 42);
    const by = p => all.find(x => x.p === p);
    // a few as written (IPA without "to" / placeholders; linking r before a vowel, as in Part 1 and Part 2)
    assert.deepStrictEqual([by('to get in/to get on').ipa, by('to get in/to get on').tr], ['/ɡet ɪn/, /ɡet ɒn/', '(transportga) chiqmoq / o\'tirmoq']);
    assert.strictEqual(by('to put (someone) on').ipa, '/pʊt ˈɒn/');
    for (const [p, ipa] of [['sooner or later', '/ˌsuːnər ɔː ˈleɪtə/'], ['to wear off', '/weər ˈɒf/'], ['to cover up', '/ˌkʌvər ˈʌp/'], ['more or less', '/ˌmɔːr ɔː ˈles/']])
      assert.strictEqual(by(p).ipa, ipa, p);
    assert.deepStrictEqual([by('to let up').syn, by('to let up').ant], [['ease off', 'slacken', 'abate', 'subside'], ['intensify', 'increase']]);
    assert.deepStrictEqual(I['01'].items.map(x => x.p), ['to get in/to get on', 'to get out of/to get off', 'to put on', 'to take off', 'to call up',
      'to turn on', 'to turn off', 'right away', 'to pick up', 'sooner or later', 'to get up', 'at first']);
    assert.deepStrictEqual(I['13'].items.map(x => x.p), ['to break down', 'to turn out', 'once in a blue moon', 'to give up', 'to cross out',
      'to take for granted', 'to take something into account', 'to make clear', 'clear-cut', 'to have on', 'to come to', 'to call for']);
    assert.deepStrictEqual(I['14'].items.map(x => x.p), ['to eat in/to eat out', 'cut and dried', 'to look after', 'to feel like', 'once and for all',
      'to hear from', 'to hear of', 'to make fun of', 'to come true', 'as a matter of fact', 'to have one’s way', 'to look forward to']);
    assert.deepStrictEqual(I['27'].items.map(x => x.p), ['to take on', 'to take down', 'to fall through', 'to fall behind', 'to give in', 'to give off',
      'to give out', 'to have it in for', 'to have it out with', 'to hold off', 'to hold out', 'to hold over']);
    assert.deepStrictEqual(I['28'].items.map(x => x.p), ['to let up', 'to lay off', 'to bring out', 'to bring back', 'to wait up for',
      'to leave (someone or something) alone', 'let alone', 'to break off', 'to wear off', 'to wear down', 'on the whole', 'touch and go']);
    assert.deepStrictEqual(I['39'].items.map(x => x.p), ['to goof off', 'to talk back to', 'to be in', 'to be out', 'to draw the line at',
      'to get out of line', 'dry run', 'to play by ear', 'to be in (someone’s) shoes', 'to keep after', 'to fix up', 'to be had']);
    // the pasted text is kept; only unmistakable typos and broken words were fixed
    assert.strictEqual(by('to get out of/to get off').note, 'To get out of is used for cars, to get off is used for all other forms of transportation.');
    for (const p of ['to lie down', 'on purpose', 'to get along with someone (something)', 'had better (do something)', 'over and over (again)', 'first-rate', 'clear-cut'])
      assert.ok(by(p), 'fixed: ' + p);
    assert.ok(by('to hear of').ex.includes('Byron strongly disagreed with my request by saying, «I won’t hear of it!»'));
    assert.strictEqual(by('to shut up').note, 'The second definition of this idiom is impolite in formal situations.');
    assert.ok(by('a lost cause').ex[1].includes('the missing girl'));
    assert.ok(by('to look on').ex[0].includes('the police and firefighters rescued'));
    const raw = JSON.stringify(all) + JSON.stringify(LK.map(k => I[k].exercises));
    assert.ok(!/lie d own|p urpose|wi th|d o something|ag ain|first- rate|clear- cut|hear of if|forma l|mi ssing|wo rd|firelighters|\]ob|EXERÑ/.test(raw), 'typos fixed');
    // Advanced (Lessons 28-39): typos fixed, lost colon / bullets / stray marks restored
    assert.ok(!/certainty not|son Alien|\.stood|pronoun if\.|bask\.|as on adjective|Scan was|ones chest|falling to show|– ;|easy\),/.test(raw), 'Advanced typos fixed');
    assert.deepStrictEqual([by('to get off one’s chest').def, by('to get off one’s chest').s], ['to express one’s true feelings', true]);
    assert.deepStrictEqual([by('to let up').def, by('to let up').also], ['to slacken, to lessen in intensity; to relax or ease one’s effort', 'related idiom: to take it easy']);
    assert.deepStrictEqual([by('to buy up').def, by('to buy up').s], ['to buy the complete stock of', true]);
    assert.deepStrictEqual(by('to beat around the bush').ex, ['Our boss beats around the bush so much that no one in the office knows exactly what he wants us to do.',
      'Instead of beating around the bush, Melinda explained her objection in very clear terms.']);
    assert.strictEqual(by('to carry on').def, 'to continue as before; to conduct, to engage in; to behave in an immature manner');
    assert.strictEqual(by('to carry on').ex[0], 'Even in the face of disaster, the inhabitants carried on as though nothing had happened.');
    assert.strictEqual(by('the last straw').def, 'the final event in a series of unacceptable actions (It is the last straw that breaks the camel’s back.)');
    assert.ok(by('face-to-face').note.startsWith('This idiom can be used both as an adjective'));
    assert.ok(by('to step on').note.endsWith('followed by the pronoun it.'));
    assert.ok(adv.find(x => x.p === 'to stand up').ex[0].startsWith('My old car has stood up well'));   // Lesson 31 (Lesson 2 has another one)
    assert.ok(by('to cop out').ex[1].includes('for failing to show up'));
    assert.strictEqual(by('to give (someone) a break').ex[1], 'When the students heard how much homework the teacher wanted them to do over the holiday, they begged, «Give us a break, Professor Doyle!»');
    assert.deepStrictEqual([by('to wear down').also, by('to wear down').note], ['to wear away, to wear through', 'Compare with to wear out (to become useless from wear) in Lesson 8.']);
    assert.strictEqual(by('to keep one’s word').note, 'An idiom with the opposite meaning is to break one’s word.');
    assert.strictEqual(by('to play by ear').note, 'The pronoun it is often used with the second definition.');
    assert.strictEqual(by('to bow out').note, 'The related idiom to want out indicates that someone desires to bow out.');
    // kept as given (Advanced)
    assert.strictEqual(by('narrow-minded').def, 'not willing to accept the ideas of others (the opposite of narrow minded is broad-minded)');
    assert.strictEqual(by('to be with (someone)').def, 'to support, to back (also: to go along with); to understand or follow what someone is saying');
    assert.strictEqual(by('to drop off').def, 'to fall asleep; to take to a certain location (S); to decrease (for the third definition, also: to fall off)');
    assert.ok(by('to keep one’s head').ex[1].startsWith('When the boat starting sinking'));
    // kept as given
    assert.strictEqual(by('to get up').note, 'For the last definition a noun phrase must separate the verb and particle.');
    assert.ok(by('to call up').ex.includes("I forgot to call up Mr. Jones yesterday I'd better call him now."));
    assert.strictEqual(by('to be used').def, 'to be accustomed to');
    assert.ok(by('to cut off').ex[0].endsWith('the extra length..'));
    assert.strictEqual(by('to give off').def, 'to release, to produce, to release');
    // meaning, other forms (also), note and S taken apart from the "idiom : meaning (also: …) (S) note" line
    assert.deepStrictEqual(by('to call up'), { p: 'to call up', ipa: '/kɔːl ʌp/', def: 'to telephone', tr: "qo'ng'iroq qilmoq / telefon qilmoq", s: true,
      also: 'to give someone a call', note: 'To call can be used instead of to call up, as in the first example below.',
      syn: ['phone', 'ring', 'call'], ant: [], ex: by('to call up').ex });
    assert.deepStrictEqual([by('to see off').def, by('to see off').also, by('to see off').s, by('to see off').note],
      ['to say good-bye upon departure by train, airplane, bus, etc.', 'to send off', true, 'A noun or pronoun must divide the idiom.']);
    assert.deepStrictEqual([by('to tell apart').def, by('to tell apart').also, by('to tell apart').s], ['to distinguish between', 'to pick apart, to tell from', true]);
    // "(also: …)" in the middle of the meaning, or two of them: kept in the meaning
    assert.strictEqual(by('to pass out').def, 'to distribute (also: to hand out) (S); to lose consciousness');
    assert.strictEqual(by('to set out').def, 'to start traveling toward a place (also: to set off, to head out); to arrange or display neatly (also: to lay out) (S)');
    assert.ok(!by('to pass out').also && !by('to set out').also);
    assert.strictEqual(by('to burn down').def, 'to burn slowly, but completely (usually said of candles); to destroy completely by fire (S)');
    assert.strictEqual(by('to knock oneself out').note, 'A reflexive pronoun must divide the idiom.');
    // lines without a bullet: one more example, or the rest of the previous one
    assert.strictEqual(by('be in touch (with)').ex[1], 'I certainly enjoyed seeing you again after all these years. Let’s be sure to keep in touch.');
    assert.ok(by('to clean out').ex[2].endsWith('selling all its remaining products at very reduced prices.'));
    assert.ok(by('to meet (someone) halfway').ex[0].endsWith('agreed on $4,250.'));
    assert.strictEqual(by('to be the matter').ex.length, 4);
    // exercises: Elementary lessons A (choice) + B (fill); Intermediate lessons A (choice) + questions to answer orally;
    //            Advanced lessons: an idiom for the italicized words (sub) + questions to answer orally
    const fillCount = x => (x.paras || x.items).join(' ').split('___').length - 1;
    for (const k of LES) {
      const [A, B] = I[k].exercises, el = ELEM.includes(k);
      assert.strictEqual(I[k].exercises.length, 2, k);
      if (ADV.includes(k)) {
        assert.deepStrictEqual([A.type, B.type], ['sub', 'oral'], k);
        assert.strictEqual(A.title, 'Substitute an idiomatic expression for the word or words in italics, making any necessary grammatical changes as well. Then complete each sentence appropriately with your own idea. Also try to use idioms from previous lessons' + (k === '34' ? '' : '.'), k);
        assert.strictEqual(A.items.length, k === '36' ? 9 : 10, k);
        A.items.forEach((q, n) => {
          assert.ok(q.q && !/^\d/.test(q.q) && q.hl.length && q.hl.every(h => q.q.includes(h)), k + ' italic words in the sentence: ' + q.q);
          assert.ok(q.ans.length >= 1 && q.ans.every(a => typeof a === 'string' ? a : a.length > 1 && a.every(Boolean)), k + ' ' + n);
          assert.strictEqual('done' in q, k === '28' && n === 0, k + ' only the example of Lesson 28 is answered');
        });
        assert.ok(B.title.startsWith('Answer these questions orally by making use of the idiomatic expressions studied in this lesson'), k);
        assert.ok(B.items.length >= 5 && B.items.every(q => q && !/^\d/.test(q)), k);
        assert.ok(!('ans' in B), k);
        continue;
      }
      assert.deepStrictEqual([A.type, B.type], el ? ['choice', 'fill'] : ['choice', 'oral'], k);
      assert.ok(A.title.startsWith(el ? 'A. Choose the appropriate idiomatic expression' : 'Choose the appropriate idiomatic expression'), k);
      assert.strictEqual(A.items.length, 10, k);
      for (const q of A.items) {
        assert.strictEqual(q.opts.length, 3, k + ' ' + q.q);
        assert.ok([0, 1, 2].includes(q.ans), k + ' ' + q.q);
        assert.ok(q.hl.length && q.hl.every(h => q.q.includes(h)), k + ' italic words in the sentence: ' + q.q);
        q.opts.forEach(o => { const m = / \(Lesson (\d+)\)$/.exec(o); if (m) assert.ok(+m[1] < +k, k + ' option from an earlier lesson: ' + o); });
      }
      if (el) {
        assert.ok(B.title.startsWith('B. Fill in each blank with the appropriate form of an idiomatic expression from this unit'), k);
        assert.strictEqual(fillCount(B), B.ans.length, k + ' one answer per blank');
        assert.ok(B.ans.every(a => typeof a === 'string' ? a : a.length > 1 && a.every(Boolean)), k);
      } else {
        assert.ok(B.title.startsWith('Answer these questions orally by making use of the idiomatic expressions studied in this lesson'), k);
        assert.ok(B.items.length >= 6 && B.items.every(q => q && !/^\d/.test(q)), k);
        assert.ok(!('ans' in B), k + ' oral questions have no answers');
      }
    }
    assert.deepStrictEqual(LES.filter(k => !ADV.includes(k)).map(k => I[k].exercises[0].items.map(q => 'abc'[q.ans]).join('')),
      ['bcbabcacbc', 'ccabaabbba', 'acabbacbca', 'cacabcabba', 'bacbababcb', 'abccbaacbc', 'cbaacccbba', 'baccacbcab', 'accbaabcbb', 'ccbbaacaba', 'acbabacbac', 'bacaccaaba', 'aabcccaabc', 'cabaccabba', 'ccabacacbc', 'bacbbbccba', 'abacacabba', 'caaabbcbac', 'babbcaabbc', 'cabbabcbab', 'babccabbac', 'accabcbaba', 'cbbcbaacbc', 'ccbaabbcbc', 'ccaabbcaca', 'bcaabcabbc', 'cabbcbbaac']);
    assert.deepStrictEqual(I['01'].exercises[1].ans, ['turns off', 'right away', 'gets up', 'sooner or later', 'turns on', 'takes off', 'puts on']);
    const first = a => [].concat(a)[0];
    assert.deepStrictEqual(I['28'].exercises[0].items.map(q => q.ans.map(first).join(' + ')), ['broke off', 'wore off', 'wait up for', 'On the whole',
      'lay off', 'bring back', 'touch and go', 'let alone', 'let up', 'to leave me alone']);
    assert.strictEqual(I['28'].exercises[0].items[0].done, 'Mary broke off her relationship with Paul because she couldn’t put up with him anymore.');
    assert.deepStrictEqual(I['31'].exercises[0].items[4].ans, [['are wasting your breath', 'waste your breath'], 'narrow-minded']);
    assert.deepStrictEqual(I['39'].exercises[0].items.map(q => q.ans.map(first).join(' + ')), ['goofing off', 'talked back to', 'wasn’t in', 'draws the line at',
      'get out of line', 'a dry run', 'play by ear', 'be in Ted’s shoes', 'keep after', 'fix him up']);
    assert.ok(I['28'].exercises[0].items[7].q.includes('and certainly not the'));
    assert.ok(I['30'].exercises[0].items[5].q.includes('our son Allen is always joking'));
    assert.ok(I['34'].exercises[0].items[0].q.startsWith('At the amusement center, Sean was about to'));
    assert.ok(I['29'].exercises[0].items[6].q.includes('Felix doesn’t have the necessary talent'));        // kept as given
    assert.strictEqual(I['29'].exercises[1].items.length, 7);                                            // page number "8." left out
    assert.ok(I['36'].exercises[1].items[0].endsWith('if he or she says, «Check that out!»'));            // the question goes on on the next line
    // reviews
    for (const [k, title, ans, tf, lists] of [['R01', 'Review: Lessons 1 to 13', 'dlagfikbcehj', 'FFTTFTFTFTFF', [6, 9, 9]],
                                             ['R02', 'Review: Lessons 14 to 27', 'ickeglbdjafh', 'TFTTFTFFTTFT', [6, 9, 7]],
                                             ['R03', 'Review: Lessons 28 to 39', 'eiafgbkldhcj', 'TFTFTTFFFTFT', [9, 9, 9]]]) {
      const R = I[k];
      assert.strictEqual(R.title, title); assert.strictEqual(R.items.length, 0);
      assert.deepStrictEqual(R.exercises.map(x => x.type), ['match', 'tf', 'fill', 'fill', 'fill']);
      const [RA, RB, ...RF] = R.exercises;
      assert.strictEqual(RA.left.length, 12); assert.strictEqual(RA.right.length, 12); assert.strictEqual(RA.ans, ans);
      assert.strictEqual(new Set(RA.ans).size, 12);
      RA.left.forEach(p => assert.ok(all.some(x => (' ' + x.p + ' ').includes(' ' + p + ' ')), k + ' review idiom from a lesson: ' + p));
      assert.strictEqual(RB.items.length, 12); assert.strictEqual(RB.ans, tf);
      for (const x of RF) assert.strictEqual(fillCount(x), x.ans.length, k + ' ' + x.title);
      assert.deepStrictEqual(RF.map(x => x.list.length), lists);
    }
    assert.ok(I['R01'].exercises[0].right.includes('until now') && I['R01'].exercises[0].right.includes('modern, current'));   // "9." -> "g.", "modem" -> "modern"
    assert.strictEqual(I['R01'].exercises[0].given, 1); assert.strictEqual(I['R02'].exercises[0].given, 0); assert.strictEqual(I['R03'].exercises[0].given, 0);
    assert.ok(I['R03'].exercises[2].title.endsWith('Some expressions come from Lessons 1 to 27.'));          // "l to 27" -> "1 to 27"
    assert.ok(I['R03'].exercises[3].list.includes('to keep one’s head') && I['R03'].exercises[3].list.includes('to keep one’s fingers crossed'));   // "one s"
    assert.strictEqual(I['R03'].exercises[4].items[3], 'We just went to the store an hour ago to buy more beer, and already there isn’t enough ___.');

    // main page: Idioms button right after Part 2, a tab like Part 1 / Part 2 (remembered)
    const ib = d.querySelector('.part-btn[data-part="idioms"]');
    assert.ok(ib && ib.tagName === 'BUTTON' && ib.textContent === 'Idioms');
    assert.strictEqual(ib.previousElementSibling.dataset.part, '2');
    ib.click();
    assert.strictEqual(ib.getAttribute('aria-pressed'), 'true');
    assert.ok(ib.classList.contains('active') && !d.querySelector('.part-btn[data-part="2"]').classList.contains('active'));
    assert.strictEqual(store['vocab-part'], 'idioms');
    // a heading before each level, then its lesson cards and its review card
    assert.deepStrictEqual([...d.querySelectorAll('#topic-list > *')].map(e => e.classList.contains('idioms-book') ? e.textContent : e.getAttribute('href')),
      ['Essential English Idioms · Elementary · 13 lessons + review', ...[...ELEM, 'R01'].map(k => `idioms.html?lesson=${k}`),
       'Essential English Idioms · Intermediate · 14 lessons + review', ...[...INTER, 'R02'].map(k => `idioms.html?lesson=${k}`),
       'Essential English Idioms · Advanced · 12 lessons + review', ...[...ADV, 'R03'].map(k => `idioms.html?lesson=${k}`)]);
    let cards = [...d.querySelectorAll('.topic-card')];
    const TYPE = { choice: 'choose', fill: 'fill in the blanks', match: 'match', tf: 'true or false', oral: 'questions', sub: 'use an idiom' };
    cards.forEach((c, i) => {
      const L = I[LK[i]];
      assert.strictEqual(c.querySelector('.topic-number').textContent, LK[i]);
      assert.strictEqual(c.querySelector('h2').textContent, L.title);
      if (L.review) {
        assert.strictEqual(c.querySelector('.topic-count').textContent, '5 exercises');
        assert.strictEqual(c.querySelector('p').textContent, L.exercises.map(x => x.title.split('.')[0] + ' · ' + TYPE[x.type]).join(' — '));
        assert.strictEqual(c.querySelector('p').textContent, 'A · match — B · true or false — C · fill in the blanks — D · fill in the blanks — E · fill in the blanks');
        assert.strictEqual(c.querySelector('.topic-open').textContent, 'Open review →');
      } else {
        assert.strictEqual(c.querySelector('.topic-count').textContent, `${nI(LK[i])} idioms · exercises`);
        assert.strictEqual(c.querySelector('p').textContent, L.items.map(x => x.p).join(' · '));
        assert.strictEqual(c.querySelector('.topic-open').textContent, 'Open lesson →');
      }
    });
    // completed star works for lessons too, separately from the parts
    cards[0].querySelector('.topic-star').click();
    cards[LK.indexOf('R02')].querySelector('.topic-star').click();
    assert.deepStrictEqual(JSON.parse(store['vocab-done']), ['idioms:01', 'idioms:R02']);
    w = await load('index.html'); d = w.document;                    // tab and stars remembered
    assert.strictEqual(d.querySelector('.part-btn[data-part="idioms"]').getAttribute('aria-pressed'), 'true');
    assert.deepStrictEqual([...d.querySelectorAll('.topic-card.done')].map(a => a.dataset.done), ['idioms:01', 'idioms:R02']);
    // the main search still finds only Part 1 / Part 2 words (an idiom-only text finds nothing)
    const gs = d.getElementById('global-search');
    gs.value = 'to give someone a call'; gs.dispatchEvent(new w.Event('input'));
    assert.strictEqual(d.querySelector('#search-results .search-empty').textContent, 'No words match your search.');
    gs.value = ''; gs.dispatchEvent(new w.Event('input'));
    d.querySelector('.part-btn[data-part="2"]').click();
    assert.strictEqual(d.querySelectorAll('.topic-card').length, 127);
    assert.ok(!d.querySelector('#topic-list .idioms-book'));
    assert.ok(!d.querySelector('.topic-card').classList.contains('done'), 'Part 2 0001 not completed by the lesson star');
    w = await load('index.html?part=idioms');                         // ?part=idioms opens the tab (the lesson page's back link)
    assert.strictEqual(w.document.querySelectorAll('.topic-card').length, LK.length);
    delete store['vocab-done']; store['vocab-part'] = '2';

    // lesson pages: topic-page design, one card per idiom, exercises rendered from the data
    for (const k of LK) {
      const L = I[k], lw = await load(`idioms.html?lesson=${k}`), D = lw.document, i = LK.indexOf(k);
      assert.strictEqual(D.title, `Idioms · ${L.title} — English Vocabulary`);
      assert.strictEqual(D.getElementById('topic-number').textContent, `Idioms · ${L.review ? 'Review' : k} · Essential English Idioms · ${L.level}`);
      assert.strictEqual(D.getElementById('topic-title').textContent, L.title);
      assert.strictEqual(D.getElementById('topic-title-nav').textContent, `Idioms · ${k} · ${L.title}`);
      assert.strictEqual(D.querySelector('nav .back').getAttribute('href'), 'index.html?part=idioms');
      // previous / next in the card order (R01 between Lesson 13 and Lesson 14)
      assert.deepStrictEqual([...D.querySelectorAll('#lesson-nav a')].map(a => a.getAttribute('href')),
        [LK[i - 1], LK[i + 1]].filter(Boolean).map(x => `idioms.html?lesson=${x}`));
      const blocks = [...D.querySelectorAll('#exercises .ex-block')];
      assert.ok(!D.getElementById('exercises').hidden);
      assert.deepStrictEqual(blocks.map(b => b.dataset.type), L.exercises.map(x => x.type), k);
      assert.deepStrictEqual(blocks.map(b => b.querySelector('h3').textContent), L.exercises.map(x => x.title), k);
      blocks.forEach((b, bi) => {
        const x = L.exercises[bi];
        if (x.type === 'choice') {
          const qs = [...b.querySelectorAll('.ex-q')];
          assert.strictEqual(qs.length, x.items.length);
          qs.forEach((box, n) => {
            assert.strictEqual(box.querySelector('.q').textContent, (n + 1) + '.' + x.items[n].q);
            assert.deepStrictEqual([...box.querySelectorAll('.q em')].map(e => e.textContent), x.items[n].hl, k + ' italic ' + n);
            assert.deepStrictEqual([...box.querySelectorAll('.opt')].map(o => o.textContent), x.items[n].opts.map((o, j) => 'abc'[j] + '.' + o));
          });
        }
        if (x.type === 'sub') {
          // the sentence with the italicized words underlined; one box per idiom (placeholder: the words it replaces); the example answered
          const qs = [...b.querySelectorAll('.ex-q')];
          assert.strictEqual(qs.length, x.items.length);
          assert.strictEqual(b.querySelector('.ex-hint').textContent, 'Type the idiom for the underlined words, then finish the sentence with your own idea.');
          qs.forEach((box, n) => {
            const it = x.items[n];
            assert.strictEqual(box.querySelector('.q').textContent, (n + 1) + '.' + it.q);
            assert.deepStrictEqual([...box.querySelectorAll('.q em')].map(e => e.textContent), it.hl, k + ' italic ' + n);
            const ins = [...box.querySelectorAll('input.blank')];
            if (it.done) {
              assert.ok(box.classList.contains('ex-example') && !ins.length);
              assert.strictEqual(box.querySelector('.sub-done').textContent, 'EXAMPLE' + it.done);
            } else {
              assert.strictEqual(ins.length, it.ans.length, k + ' boxes ' + n);
              assert.deepStrictEqual(ins.map(e => e.placeholder), it.ans.map((_, j) => it.hl.length === it.ans.length ? it.hl[j] : it.hl.join(' … ')));
            }
          });
          assert.deepStrictEqual([...b.querySelectorAll('input.blank')].map(e => e.dataset.b), x.items.filter(it => !it.done).flatMap(it => it.ans).map((_, j) => String(j)));
          assert.deepStrictEqual([...b.querySelectorAll('.ex-tools .pill')].map(e => e.textContent), ['Check', 'Show answers', 'Reset']);
        }
        if (x.type === 'oral') {
          assert.deepStrictEqual([...b.querySelectorAll('.ex-oral li')].map(e => e.textContent), x.items, k);
          assert.ok(!b.querySelector('button, input, .ex-score'), k + ' oral: nothing to check');
        }
        if (x.type === 'fill') {
          assert.strictEqual(b.querySelectorAll('.blank').length, x.ans.length, k + ' blanks');
          assert.deepStrictEqual([...b.querySelectorAll('.blank-n')].map(e => e.textContent), x.ans.map((_, j) => String(j + 1)));
          const lines = x.paras || x.items;
          assert.strictEqual(b.querySelectorAll('.ex-para').length, lines.length);
          [...b.querySelectorAll('.ex-para')].forEach((p, j) => {      // the text as given, without the numbers
            const c = p.cloneNode(true); c.querySelectorAll('.blank-n, .n').forEach(e => e.remove());
            assert.strictEqual(c.textContent, lines[j].replace(/___/g, ''), k + ' line ' + j);
          });
          assert.deepStrictEqual([...b.querySelectorAll('.ex-line .who')].map(e => e.textContent),
            lines.map(l => (/^([A-Z][A-Za-z.]*(?: [A-Z][a-z]+)?): /.exec(l) || [])[1]).filter(Boolean).map(s => s + ':'));
          assert.deepStrictEqual([...b.querySelectorAll('.ex-list .pill')].map(e => e.textContent), x.list || []);
        }
      });
      assert.strictEqual(!!D.querySelector('.ex-sub'), L.exercises.some(x => x.type !== 'oral'));
      if (L.review) {
        assert.strictEqual(D.querySelector('.search-box').style.display, 'none');
        assert.strictEqual(D.querySelectorAll('#entries .entry').length, 0);
        assert.strictEqual(D.getElementById('no-results').style.display, 'none');
        continue;
      }
      assert.strictEqual(D.getElementById('count').textContent, `${nI(k)} idioms`);
      const es = [...D.querySelectorAll('#entries .entry')];
      assert.strictEqual(es.length, nI(k));
      es.forEach((e, j) => {
        const it = L.items[j];
        assert.strictEqual(e.querySelector('.entry-no').textContent, pad(j + 1));
        assert.strictEqual(e.querySelector('.entry-word').textContent, it.p);
        assert.deepStrictEqual([...e.querySelectorAll('.entry-pos')].map(x => x.textContent), it.s ? ['idiom', 'S'] : ['idiom']);
        // an inline "(S)" becomes a small S tag after that meaning
        assert.strictEqual(e.querySelector('.entry-def').textContent, it.def.replace(/\(S\)/g, 'S'));
        assert.strictEqual(e.querySelectorAll('.entry-def .s-tag').length, (it.def.match(/\(S\)/g) || []).length);
        assert.strictEqual(e.querySelector('.entry-also') ? e.querySelector('.entry-also').textContent : null, it.also ? 'ALSO' + it.also.replace(/\(S\)/g, 'S') : null);
        assert.strictEqual(e.querySelector('.entry-note') ? e.querySelector('.entry-note').textContent : null, it.note ? 'NOTE' + it.note.replace(/\(S\)/g, 'S') : null);
        assert.deepStrictEqual(exTexts(e), it.ex);
        // transcription, synonyms / opposites (next to it, as on the topic pages) and the Uzbek meaning under the meaning
        assert.strictEqual(e.querySelector('.entry-top .entry-ipa').textContent, it.ipa);
        const rel = e.querySelector('.entry-top .entry-related');
        assert.strictEqual(rel.textContent, ['Synonyms: ' + it.syn.join(', '), ...(it.ant.length ? ['Opposites: ' + it.ant.join(', ')] : [])].join(' · '));
        assert.strictEqual(e.querySelector('.entry-def + .entry-tr').textContent, it.tr);
        // clickable like on the topic pages: a word of Part 1 / Part 2 (dotted) or of the synonym dictionary (green)
        const VI = lw.VocabInfo, links = [...rel.querySelectorAll('.wi-link')];
        assert.deepStrictEqual(links.map(b => b.textContent), [...it.syn, ...it.ant].filter(w => VI.has(w) || VI.hasExtra(w)), k + ' ' + it.p + ' links');
        links.forEach(b => {
          assert.deepStrictEqual([b.dataset.of, b.dataset.ofp, b.classList.contains('wi-extra')], [it.p, 'idiom', !VI.has(b.textContent)]);
        });
      });
      // Uzbek translation of every example (translations/idioms/<lesson>.js), right after its English sentence
      const uzd = await lw.loadTopicTranslations('idioms', k); await new Promise(r => setTimeout(r, 0));
      // EX = the book's examples (kept first, unchanged), then the A1-C2 level sentences of idioms_examples.js
      assert.deepStrictEqual(Object.keys(uzd), ['EX', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'], k);
      for (const lv of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']) assert.deepStrictEqual(Object.keys(uzd[lv]), L.items.map(x => x.p), k + ' ' + lv);
      assert.deepStrictEqual(Object.keys(uzd.EX), L.items.map(x => x.p), k + ' one entry per idiom');
      L.items.forEach(x => {
        assert.strictEqual(uzd.EX[x.p].length, x.ex.length, k + ' ' + x.p + ' one Uzbek sentence per example');
        uzd.EX[x.p].forEach(u => assert.ok(u && u === u.trim() && !/  |[\u0400-\u04FF\u02BB\u2018\u2019`]/.test(u), k + ' ' + x.p + ': ' + u));
      });
      [...D.querySelectorAll('#entries .entry')].forEach((e, j) => {
        const it = L.items[j];
        assert.deepStrictEqual([...e.querySelectorAll('.entry-uzex .uz')].map(u => u.textContent), uzd.EX[it.p].map(u => 'UZ' + u), k + ' UZ lines');
        assert.deepStrictEqual([...e.querySelectorAll('.entry-ex, .entry-uzex')].map(x => x.className), it.ex.flatMap(() => ['entry-ex', 'entry-uzex']));
      });
      // search inside the lesson: idiom, meaning, also, note and examples; highlighted
      const s = D.getElementById('search');
      const want = q => L.items.filter(x => [x.p, x.def, x.tr, x.also, x.note, ...x.ex].join('\n').toLowerCase().includes(q)).map(x => x.p);
      for (const q of ['to', 'up', 'once', 'the']) {
        s.value = q.toUpperCase(); s.dispatchEvent(new lw.Event('input'));
        const got = [...D.querySelectorAll('#entries .entry-word')].map(x => x.textContent);
        assert.deepStrictEqual(got, want(q), k + ' search ' + q);
        assert.strictEqual(D.getElementById('count').textContent, `${got.length} of ${nI(k)} idioms`);
        assert.strictEqual(D.getElementById('no-results').style.display, got.length ? 'none' : '');
        D.querySelectorAll('#entries mark').forEach(m => assert.strictEqual(m.textContent.toLowerCase(), q));
      }
      s.value = 'zzzz'; s.dispatchEvent(new lw.Event('input'));
      assert.strictEqual(D.getElementById('no-results').style.display, '');
      s.dispatchEvent(new lw.KeyboardEvent('keydown', { key: 'Escape' }));
      assert.strictEqual(D.querySelectorAll('#entries .entry').length, nI(k));
    }
    // ---- clickable idiom synonyms / opposites: the same links and popup (word-info.js) as on the topic pages ----
    {
      let pw = await load('idioms.html?lesson=28'), P = pw.document, VI = pw.VocabInfo;
      const known = x => VI.has(x) || VI.hasExtra(x);
      const card = p => [...P.querySelectorAll('#entries .entry')].find(e => e.querySelector('.entry-word').textContent === p);
      const bd = P.querySelector('.wi-backdrop'), body = () => P.getElementById('wi-body');
      const it = I['28'].items[0], c0 = card('to let up');
      assert.strictEqual(it.p, 'to let up');
      // the line: synonyms, then opposites; a word with an entry is a button, the others plain text, in the order of the data
      const [bs, ba] = c0.querySelectorAll('.entry-related b');
      assert.deepStrictEqual([bs.textContent, ba.textContent], [it.syn.join(', '), it.ant.join(', ')]);
      assert.deepStrictEqual([...bs.querySelectorAll('.wi-link')].map(x => x.textContent), it.syn.filter(known));
      assert.deepStrictEqual([...ba.querySelectorAll('.wi-link')].map(x => x.textContent), it.ant.filter(known));
      // both kinds of link: a Part 1 / Part 2 word (normal colour) and a synonym-dictionary word (green)
      const topicLink = [...c0.querySelectorAll('.wi-link')].find(x => VI.has(x.textContent));
      const greenLink = [...c0.querySelectorAll('.wi-link')].find(x => !VI.has(x.textContent));
      assert.ok(topicLink && greenLink, 'to let up has both kinds of link');
      assert.ok(!topicLink.classList.contains('wi-extra') && greenLink.classList.contains('wi-extra'));
      assert.strictEqual(greenLink.getAttribute('title'), 'Show translation, explanation and examples');
      assert.notStrictEqual(pw.getComputedStyle(greenLink).color, pw.getComputedStyle(topicLink).color, 'green differs from the normal colour');
      // a click opens the popup: the idiom as title, ALL its synonyms / opposites that have an entry, the clicked one highlighted
      assert.ok(!bd.classList.contains('open'));
      topicLink.click();
      assert.ok(bd.classList.contains('open'));
      await VI.open(topicLink.dataset.w, topicLink.dataset.of, topicLink.dataset.ofp); await new Promise(r => setTimeout(r, 0));   // wait for UZ lines / dictionary entries
      assert.ok(!body().querySelector('.wi-loading'), 'everything loaded');
      assert.strictEqual(P.getElementById('wi-title').textContent, 'to let up');
      assert.deepStrictEqual([...body().querySelectorAll('.wi-sec')].map(x => x.textContent), [it.syn.some(known) && 'Synonyms', it.ant.some(known) && 'Opposites'].filter(Boolean));
      assert.deepStrictEqual([...body().querySelectorAll('.wi-word')].map(x => x.dataset.w), [...it.syn, ...it.ant].filter(known));
      assert.deepStrictEqual([...body().querySelectorAll('.wi-current')].map(x => x.dataset.w), [topicLink.textContent]);
      const miss = [...it.syn, ...it.ant].filter(x => !known(x));
      assert.strictEqual(body().querySelector('.wi-none') ? body().querySelector('.wi-none').textContent : '', miss.length ? 'Not in Part 1 or Part 2 yet: ' + miss.join(', ') : '');
      // each word as on the topic pages: a topic word with its meanings, UZ lines and a link to its topic; a dictionary word in green
      for (const row of body().querySelectorAll('.wi-word')) {
        const word = row.dataset.w;
        assert.strictEqual(row.querySelector('.wi-w').textContent, word);
        if (!VI.has(word)) { checkExtraRow(pw, row); continue; }
        assert.ok(!row.classList.contains('wi-xword'));
        const ms = VI.meanings(word);
        assert.strictEqual(row.querySelectorAll('.wi-m').length, ms.length, word);
        [...row.querySelectorAll('.wi-m')].forEach((m, i) => {
          const src = ms[i].sources[0];
          assert.strictEqual(m.querySelector('.wi-tr').textContent, ms[i].tr, word);
          assert.strictEqual(m.querySelector('.wi-src a').getAttribute('href'), `topic.html?topic=${src.topicKey}${src.part === '1' ? '&part=1' : ''}&word=${encodeURIComponent(src.item.w)}`);
          assert.strictEqual(m.querySelectorAll('.wi-exuz').length, m.querySelectorAll('.wi-ex').length, 'UZ for ' + word);
        });
      }
      P.getElementById('wi-close').click();
      assert.ok(!bd.classList.contains('open'));
      // an opposite and a green word open the same list, with that word highlighted
      for (const l of [ba.querySelector('.wi-link'), greenLink]) {
        l.click();
        await VI.open(l.dataset.w, l.dataset.of, l.dataset.ofp); await new Promise(r => setTimeout(r, 0));
        assert.strictEqual(P.getElementById('wi-title').textContent, 'to let up');
        assert.deepStrictEqual([...body().querySelectorAll('.wi-word')].map(x => x.dataset.w), [...it.syn, ...it.ant].filter(known));
        assert.deepStrictEqual([...body().querySelectorAll('.wi-current')].map(x => [x.dataset.w, x.classList.contains('wi-xword')]), [[l.textContent, !VI.has(l.textContent)]]);
        P.dispatchEvent(new pw.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));   // Escape closes the popup
        assert.ok(!bd.classList.contains('open'));
      }
      // each idiom card gives its own lists to the popup (not those of another card)
      const it2 = I['28'].items[1], l2 = card(it2.p).querySelector('.entry-related .wi-link');
      l2.click();
      assert.strictEqual(P.getElementById('wi-title').textContent, it2.p);
      assert.deepStrictEqual([...body().querySelectorAll('.wi-word')].map(x => x.dataset.w), [...it2.syn, ...it2.ant].filter(known));
      P.getElementById('wi-close').click();
      // after a search the cards are drawn again: the links still work
      const sr = P.getElementById('search');
      sr.value = 'slacken'; sr.dispatchEvent(new pw.Event('input'));
      const l3 = card('to let up').querySelector('.entry-related .wi-link');
      l3.click();
      assert.ok(bd.classList.contains('open') && P.getElementById('wi-title').textContent === 'to let up');
      P.getElementById('wi-close').click();
      sr.value = ''; sr.dispatchEvent(new pw.Event('input'));
      // ⇄ Synonyms off hides the line with its links
      P.getElementById('related-toggle').click();
      assert.strictEqual(pw.getComputedStyle(card('to let up').querySelector('.entry-related')).display, 'none');
      P.getElementById('related-toggle').click();
      assert.notStrictEqual(pw.getComputedStyle(card('to let up').querySelector('.entry-related')).display, 'none');
      delete store['vocab-related'];
      // the same idiom in two lessons (to stand up: Lesson 3 and Lesson 31): each page uses its own lesson's lists
      for (const k of ['03', '31']) {
        pw = await load(`idioms.html?lesson=${k}`); P = pw.document; VI = pw.VocabInfo;
        const x = I[k].items.find(y => y.p === 'to stand up'), l = card('to stand up').querySelector('.entry-related .wi-link');
        assert.ok(x && l, k + ' to stand up has a link');
        l.click();
        assert.deepStrictEqual([...P.querySelectorAll('#wi-body .wi-word')].map(y => y.dataset.w), [...x.syn, ...x.ant].filter(known), k);
        P.getElementById('wi-close').click();
      }
      assert.notStrictEqual(JSON.stringify(I['03'].items.find(y => y.p === 'to stand up').syn), JSON.stringify(I['31'].items.find(y => y.p === 'to stand up').syn));
      // a review page has no idiom cards, so no links; the popup is there but closed
      pw = await load('idioms.html?lesson=R03');
      assert.strictEqual(pw.document.querySelectorAll('.wi-link').length, 0);
      assert.ok(pw.document.querySelector('.wi-backdrop') && !pw.document.querySelector('.wi-backdrop').classList.contains('open'));
      // every lesson: all words with an entry are links (checked per card above); in total 1,442 topic words and 335 dictionary words (two more of each since topics 0121-0127)
      let nt = 0, nx = 0;
      LES.forEach(k => I[k].items.forEach(x => [...x.syn, ...x.ant].forEach(v => { if (VI.has(v)) nt++; else if (VI.hasExtra(v)) nx++; })));
      assert.deepStrictEqual([nt, nx], [1442, 335]);
    }
    // ⇄ Synonyms (on unless turned off) and 文 Translate (off unless turned on): the same buttons and saved settings as the topic pages
    {
      delete store['vocab-related']; delete store['vocab-translate'];
      let tw = await load('idioms.html?lesson=05'), H = tw.document.documentElement;
      const rb = tw.document.getElementById('related-toggle'), tb = tw.document.getElementById('translate-toggle');
      assert.deepStrictEqual([rb.textContent, tb.textContent], ['⇄ Synonyms', '文 Translate']);
      assert.deepStrictEqual([rb.getAttribute('aria-pressed'), tb.getAttribute('aria-pressed'), H.getAttribute('data-related'), H.getAttribute('data-translate')], ['true', 'false', null, null]);
      rb.click(); tb.click();
      assert.deepStrictEqual([rb.getAttribute('aria-pressed'), tb.getAttribute('aria-pressed'), H.getAttribute('data-related'), H.getAttribute('data-translate')], ['false', 'true', 'off', 'on']);
      assert.deepStrictEqual([store['vocab-related'], store['vocab-translate']], ['off', 'on']);
      tw = await load('idioms.html?lesson=R03'); H = tw.document.documentElement;          // remembered on the next page
      assert.deepStrictEqual([H.getAttribute('data-related'), H.getAttribute('data-translate'), tw.document.getElementById('translate-toggle').getAttribute('aria-pressed')], ['off', 'on', 'true']);
      tw.document.getElementById('related-toggle').click(); tw.document.getElementById('translate-toggle').click();
      assert.deepStrictEqual([H.getAttribute('data-related'), H.getAttribute('data-translate'), store['vocab-related'], store['vocab-translate']], [null, null, 'on', 'off']);
      delete store['vocab-related']; delete store['vocab-translate'];
    }
    // unknown lesson -> Lesson 1
    w = await load('idioms.html?lesson=99');
    assert.strictEqual(w.document.getElementById('topic-title').textContent, 'Lesson 1');

    // exercise A (Lesson 3): options from earlier lessons; right = green; wrong = red + the right one; a second click changes nothing
    w = await load('idioms.html?lesson=03'); d = w.document;
    const XA = I['03'].exercises[0], A = d.querySelector('.ex-block[data-type="choice"]'), qs = [...A.querySelectorAll('.ex-q')];
    assert.strictEqual(qs[1].querySelector('.opt-ls').textContent, '(Lesson 1)');
    qs[0].querySelectorAll('.opt')[XA.items[0].ans].click();
    assert.deepStrictEqual([...qs[0].querySelectorAll('.opt')].map(o => o.className.replace('pill opt', '').trim()), [0, 1, 2].map(j => j === XA.items[0].ans ? 'right' : ''));
    const wrong = (XA.items[1].ans + 1) % 3;
    qs[1].querySelectorAll('.opt')[wrong].click();
    assert.ok(qs[1].querySelectorAll('.opt')[wrong].classList.contains('wrong') && qs[1].querySelectorAll('.opt')[XA.items[1].ans].classList.contains('right'));
    qs[1].querySelectorAll('.opt')[XA.items[1].ans].click();
    assert.strictEqual(A.querySelector('.ex-score').textContent, '1 / 2 correct');
    qs.slice(2).forEach((box, n) => box.querySelectorAll('.opt')[XA.items[n + 2].ans].click());
    assert.strictEqual(A.querySelector('.ex-score').textContent, '9 / 10 correct · all answered');
    A.querySelector('.ex-reset').click();
    assert.strictEqual(A.querySelectorAll('.right, .wrong, .done').length, 0);
    assert.strictEqual(A.querySelector('.ex-score').textContent, '');
    // exercise B (Lesson 3 dialogue): Check ignores case and extra spaces, accepts the other answers; Show answers; Reset
    const XB = I['03'].exercises[1], Bx = d.querySelector('.ex-block[data-type="fill"]'), bl = [...Bx.querySelectorAll('.blank')];
    assert.deepStrictEqual([...Bx.querySelectorAll('.who')].map(e => e.textContent).slice(0, 3), ['Jean:', 'Pete:', 'Jean:']);
    XB.ans.forEach((a, j) => bl[j].value = j === 0 ? '  BY   yourself ' : j === 2 ? 'every' : [].concat(a).slice(-1)[0]);
    Bx.querySelector('.ex-check').click();
    assert.strictEqual(Bx.querySelector('.ex-score').textContent, `${XB.ans.length - 1} / ${XB.ans.length} correct`);
    assert.deepStrictEqual(bl.map(x => x.classList.contains('right')), XB.ans.map((_, j) => j !== 2));
    const key = Bx.querySelector('.ex-key');
    assert.ok(key.hidden);
    Bx.querySelector('.ex-show').click();
    assert.strictEqual(key.textContent, XB.ans.map((a, j) => `${j + 1}. ${[].concat(a).join(' / ')}`).join(' · '));
    Bx.querySelector('.ex-show').click();
    assert.ok(key.hidden);
    Bx.querySelector('.ex-reset').click();
    assert.ok(bl.every(x => x.value === '' && x.className === 'blank'));
    assert.strictEqual(Bx.querySelector('.ex-score').textContent, '');
    // exercise A of an Intermediate lesson (14): all right
    w = await load('idioms.html?lesson=14'); d = w.document;
    const A14 = d.querySelector('.ex-block[data-type="choice"]');
    A14.querySelectorAll('.ex-q').forEach((box, n) => box.querySelectorAll('.opt')[I['14'].exercises[0].items[n].ans].click());
    assert.strictEqual(A14.querySelector('.ex-score').textContent, '10 / 10 correct · all answered');
    assert.deepStrictEqual([...A14.querySelectorAll('.q em')].map(e => e.textContent).slice(0, 2), ['to watch', 'want to consider']);

    // Advanced exercise (Lesson 31): one box per idiom; Check ignores case, spaces, curly quotes and a final . ! ?, accepts the other forms
    w = await load('idioms.html?lesson=31'); d = w.document;
    const X31 = I['31'].exercises[0], S31 = d.querySelector('.ex-block[data-type="sub"]'), sb = [...S31.querySelectorAll('input.blank')];
    const flat31 = X31.items.flatMap(q => q.ans);
    assert.strictEqual(sb.length, 11);
    flat31.forEach((a, j) => sb[j].value = j === 0 ? '  GOING   through. ' : j === 1 ? 'goes without saying!' : j === 4 ? 'waste your breath' : j === 6 ? 'stood her up' : [].concat(a).slice(-1)[0]);
    S31.querySelector('.ex-check').click();
    assert.strictEqual(S31.querySelector('.ex-score').textContent, '10 / 11 correct');
    assert.deepStrictEqual(sb.map(x => x.classList.contains('right')), flat31.map((_, j) => j !== 6));
    S31.querySelector('.ex-show').click();
    assert.strictEqual(S31.querySelector('.ex-key').textContent, X31.items.map((q, n) => `${n + 1}. ${q.ans.map(a => [].concat(a).join(' / ')).join(' + ')}`).join(' · '));
    assert.ok(S31.querySelector('.ex-key').textContent.includes('5. are wasting your breath / waste your breath + narrow-minded'));
    S31.querySelector('.ex-reset').click();
    assert.ok(sb.every(x => x.value === '' && x.className === 'blank') && S31.querySelector('.ex-key').hidden);
    assert.strictEqual(S31.querySelector('.ex-score').textContent, '');
    // Lesson 28: the book's example is shown answered and has no box; "Show answers" starts at no. 2
    w = await load('idioms.html?lesson=28'); d = w.document;
    const S28 = d.querySelector('.ex-block[data-type="sub"]');
    assert.strictEqual(S28.querySelectorAll('input.blank').length, 9);
    [...S28.querySelectorAll('input.blank')].forEach((b, j) => b.value = [].concat(I['28'].exercises[0].items[j + 1].ans[0])[0]);
    S28.querySelector('.ex-check').click();
    assert.strictEqual(S28.querySelector('.ex-score').textContent, '9 / 9 correct');
    S28.querySelector('.ex-show').click();
    assert.ok(S28.querySelector('.ex-key').textContent.startsWith('2. wore off · 3. wait up for · 4. On the whole / By and large'));
    // Lesson 34: "It figures" is right without the final period
    w = await load('idioms.html?lesson=34'); d = w.document;
    const b34 = d.querySelectorAll('.ex-block[data-type="sub"] input.blank');
    b34[4].value = 'it figures'; d.querySelector('.ex-block[data-type="sub"] .ex-check').click();
    assert.ok(b34[4].classList.contains('right') && b34[0].classList.contains('wrong'));

    // reviews: match (R01: the first one given), true or false, fill in with the idiom list
    for (const k of ['R01', 'R02', 'R03']) {
      w = await load(`idioms.html?lesson=${k}`); d = w.document;
      const [RA, RB, , , RE] = I[k].exercises, g = RA.given || 0;
      const M = d.querySelector('.ex-block[data-type="match"]'), sels = [...M.querySelectorAll('.m-sel')];
      assert.strictEqual(sels.length, 12);
      assert.deepStrictEqual(sels.map(s => s.disabled), sels.map((_, j) => j < g));
      if (g) assert.strictEqual(sels[0].value, RA.ans[0]);
      assert.deepStrictEqual([...M.querySelectorAll('.m-w')].map(e => e.textContent), RA.left);
      assert.deepStrictEqual([...M.querySelectorAll('.match-right li')].map(e => e.textContent), RA.right);
      sels.slice(g).forEach((s, j) => s.value = j === 0 ? (RA.ans[g] === 'a' ? 'b' : 'a') : RA.ans[j + g]);
      M.querySelector('.ex-check').click();
      assert.strictEqual(M.querySelector('.ex-score').textContent, `${11 - g} / ${12 - g} correct`);
      assert.ok(sels[g].classList.contains('wrong') && sels[g + 1].classList.contains('right'));
      M.querySelector('.ex-show').click();
      assert.strictEqual(M.querySelector('.ex-key').textContent, RA.ans.split('').map((a, j) => `${j + 1}. ${a}`).join(' · '));
      M.querySelector('.ex-reset').click();
      assert.ok(sels.slice(g).every(s => s.value === ''));
      const TF = d.querySelector('.ex-block[data-type="tf"]'), tq = [...TF.querySelectorAll('.ex-q')];
      assert.deepStrictEqual(tq.map(q => q.querySelector('.q').textContent), RB.items.map((t, j) => (j + 1) + '.' + t));
      tq.forEach((q, j) => q.querySelector(`.opt[data-k="${j === 0 ? (RB.ans[0] === 'T' ? 'F' : 'T') : RB.ans[j]}"]`).click());
      assert.strictEqual(TF.querySelector('.ex-score').textContent, '11 / 12 correct · all answered');
      assert.ok(tq[0].querySelector(`.opt[data-k="${RB.ans[0]}"]`).classList.contains('right'));
      const E = d.querySelectorAll('.ex-block[data-type="fill"]')[2], eb = [...E.querySelectorAll('.blank')];
      RE.ans.forEach((a, j) => eb[j].value = [].concat(a)[0]);
      E.querySelector('.ex-check').click();
      assert.strictEqual(E.querySelector('.ex-score').textContent, `${RE.ans.length} / ${RE.ans.length} correct`);
    }

    // ---- Idiom cards like the topic cards: Memorized / Weak / Need to Learn, ☆ Today, ⤓ Last word, Oxford ↗ and A / B / C ----
    //      (the same saved settings as Part 1 / Part 2: vocab-status, vocab-today, vocab-last, vocab-level; idiom id "id:<lesson>|<idiom>")
    {
      const KEYS = ['vocab-level', 'vocab-status', 'vocab-today', 'vocab-last', 'vocab-translate'];
      KEYS.forEach(x => delete store[x]);
      const EXS = w.IDIOMS_EXAMPLES, LVS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
      // data: idioms_examples.js has A1-C2 for every idiom of every lesson; the book's examples (ex) are kept and not repeated
      assert.deepStrictEqual(Object.keys(EXS).sort(), [...LES].sort());   // (integer-like keys come out of order)
      let nLv = 0;
      for (const k of LES) {
        assert.deepStrictEqual(Object.keys(EXS[k]), I[k].items.map(x => x.p), k);
        for (const x of I[k].items) {
          const set = EXS[k][x.p];
          assert.ok(set.length === 6 && set.every(t => t && t === t.trim() && !/  /.test(t)), k + ' ' + x.p + ': six sentences');
          assert.ok(!set.some(t => x.ex.includes(t)), k + ' ' + x.p + ': a new sentence, not a book example');
          nLv += set.length;
        }
      }
      assert.strictEqual(nLv, 2802);
      assert.strictEqual(nEx(all), 1014, 'the book examples are all kept');

      // every card has them (Lesson 1; Oxford is searched without "to", placeholders and alternatives)
      const pw1 = await load('idioms.html?lesson=01');
      const q1 = p => decodeURIComponent([...pw1.document.querySelectorAll('#entries .entry')].find(e => e.querySelector('.entry-word').textContent === p).querySelector('.dict-link').href.split('?q=')[1]);
      assert.deepStrictEqual(['to get in/to get on', 'to call up', 'right away'].map(q1), ['get in', 'call up', 'right away']);
      assert.strictEqual(pw1.document.querySelectorAll('#entries .entry-actions').length, I['01'].items.length);
      const pw3 = await load('idioms.html?lesson=31');
      assert.strictEqual(decodeURIComponent(pw3.document.querySelectorAll('#entries .dict-link')[2].href.split('?q=')[1]), 'put on');   // to put (someone) on
      let pw = await load('idioms.html?lesson=28'), P = pw.document;
      const it = I['28'].items[0], set = EXS['28'][it.p];
      const first = () => P.querySelector('#entries .entry');
      const cardOf = p => [...P.querySelectorAll('#entries .entry')].find(e => e.querySelector('.entry-word').textContent === p);
      assert.strictEqual(it.p, 'to let up');
      // the buttons of a card, as on a topic page
      assert.strictEqual(first().dataset.id, 'id:28|to let up');
      assert.deepStrictEqual([...first().querySelectorAll('.entry-actions .status-group .pill')].map(b => b.textContent),
        ['Memorized', 'Weak', 'Need to Learn', '☆ Today', '⤓ Last word']);
      assert.deepStrictEqual([...first().querySelectorAll('.status-btn')].map(b => b.dataset.status), ['memorized', 'weak', 'learn']);
      const ox = first().querySelector('.entry-actions .dict-link');
      assert.deepStrictEqual([ox.textContent, ox.getAttribute('href'), ox.target, ox.rel],
        ['Oxford ↗', 'https://www.oxfordlearnersdictionaries.com/search/english/?q=let%20up', '_blank', 'noopener']);

      // A / B / C: in the top bar, any combination, saved in vocab-level; all off = the book's examples
      assert.deepStrictEqual([...P.querySelectorAll('#level-bar .level-btn')].map(b => [b.textContent, b.getAttribute('aria-pressed')]), [['A', 'false'], ['B', 'false'], ['C', 'false']]);
      assert.deepStrictEqual(exTexts(first()), it.ex);
      assert.strictEqual(P.getElementById('count').textContent, `${I['28'].items.length} idioms`);
      const lv = g => P.querySelector(`.level-btn[data-level="${g}"]`);
      lv('A').click(); lv('C').click();
      assert.strictEqual(store['vocab-level'], '["A","C"]');
      assert.deepStrictEqual([...P.querySelectorAll('.level-btn.active')].map(b => b.textContent), ['A', 'C']);
      assert.deepStrictEqual(exTexts(first()), [0, 1, 4, 5].map(i => set[i]));
      assert.deepStrictEqual([...first().querySelectorAll('.ex-lv')].map(x => x.textContent), ['A1', 'A2', 'C1', 'C2']);
      assert.deepStrictEqual([...first().querySelectorAll('.entry-ex')].map(e => e.classList.contains('ex-grp')), [false, false, true, false], 'more space where C starts');
      assert.strictEqual(P.getElementById('count').textContent, `${I['28'].items.length} idioms · A1 + A2 + C1 + C2 examples`);
      // each level sentence with its Uzbek translation (translations/idioms/28.js A1-C2), the book examples' ones (EX) kept
      let tr28 = await pw.loadTopicTranslations('idioms', '28'); await new Promise(r => setTimeout(r, 0));
      assert.deepStrictEqual([...first().querySelectorAll('.entry-uzex .uz')].map(u => u.textContent), ['A1', 'A2', 'C1', 'C2'].map(x => 'UZ' + tr28[x][it.p]));
      assert.strictEqual(tr28.EX[it.p].length, it.ex.length);
      // every lesson with A + B + C on: six sentences and six Uzbek lines per idiom, in A1-C2 order
      lv('B').click();
      for (const k of LES) {
        const lw = await load(`idioms.html?lesson=${k}`), trk = await lw.loadTopicTranslations('idioms', k); await new Promise(r => setTimeout(r, 0));
        [...lw.document.querySelectorAll('#entries .entry')].forEach((e, j) => {
          const x = I[k].items[j];
          assert.deepStrictEqual(exTexts(e), EXS[k][x.p], k + ' ' + x.p);
          assert.deepStrictEqual([...e.querySelectorAll('.ex-lv')].map(t => t.textContent), LVS);
          assert.deepStrictEqual([...e.querySelectorAll('.entry-uzex .uz')].map(u => u.textContent), LVS.map(v => 'UZ' + trk[v][x.p]), k + ' ' + x.p + ' UZ');
        });
      }
      pw = await load('idioms.html?lesson=28'); P = pw.document;   // (loading a page closes the one before)
      tr28 = await pw.loadTopicTranslations('idioms', '28'); await new Promise(r => setTimeout(r, 0));
      assert.deepStrictEqual([...P.querySelectorAll('.level-btn.active')].map(b => b.textContent), ['A', 'B', 'C']);
      lv('A').click(); lv('B').click(); lv('C').click();          // all off again
      assert.deepStrictEqual(JSON.parse(store['vocab-level']), []);
      assert.deepStrictEqual(exTexts(first()), it.ex);
      assert.deepStrictEqual([...first().querySelectorAll('.entry-uzex .uz')].map(u => u.textContent), tr28.EX[it.p].map(u => 'UZ' + u));
      // a search finds the sentences that are shown
      lv('A').click();
      const sr = P.getElementById('search');
      sr.value = set[0].slice(0, 12); sr.dispatchEvent(new pw.Event('input'));
      assert.ok([...P.querySelectorAll('#entries .entry-word')].map(x => x.textContent).includes(it.p));
      sr.value = ''; sr.dispatchEvent(new pw.Event('input'));
      // the setting is shared: the topic pages and the next idiom page start with A on
      pw = await load('topic.html?topic=0001'); assert.deepStrictEqual([...pw.document.querySelectorAll('.level-btn.active')].map(b => b.textContent), ['A']);
      pw = await load('idioms.html?lesson=28'); P = pw.document;
      assert.deepStrictEqual([...P.querySelectorAll('.level-btn.active')].map(b => b.textContent), ['A']);
      delete store['vocab-level'];

      // Memorized / Weak / Need to Learn: one at a time, click again to clear; coloured left border; saved in vocab-status
      pw = await load('idioms.html?lesson=28'); P = pw.document;
      const st = s => first().querySelector(`.status-btn[data-status="${s}"]`);
      st('weak').click();
      assert.ok(first().classList.contains('is-weak') && st('weak').classList.contains('active') && st('weak').getAttribute('aria-pressed') === 'true');
      assert.deepStrictEqual(JSON.parse(store['vocab-status']), { 'id:28|to let up': 'weak' });
      st('memorized').click();
      assert.ok(first().classList.contains('is-memorized') && !first().classList.contains('is-weak'));
      assert.deepStrictEqual(pw.getComputedStyle(first()).borderLeftWidth, '3px');
      st('memorized').click();
      assert.ok(!first().className.includes('is-'));
      assert.deepStrictEqual(JSON.parse(store['vocab-status']), {});
      st('learn').click();
      cardOf('to lay off').querySelector('.status-btn[data-status="weak"]').click();
      assert.deepStrictEqual(JSON.parse(store['vocab-status']), { 'id:28|to let up': 'learn', 'id:28|to lay off': 'weak' });
      // the same idiom in two lessons has two ids (to stand up: Lesson 3 and Lesson 31)
      const p31 = await load('idioms.html?lesson=31');
      [...p31.document.querySelectorAll('#entries .entry')].find(e => e.querySelector('.entry-word').textContent === 'to stand up').querySelector('.status-btn[data-status="memorized"]').click();
      const p03 = await load('idioms.html?lesson=03');
      assert.ok(![...p03.document.querySelectorAll('#entries .entry')].find(e => e.querySelector('.entry-word').textContent === 'to stand up').className.includes('is-'));
      assert.strictEqual(JSON.parse(store['vocab-status'])['id:31|to stand up'], 'memorized');

      // ☆ Today: adds / removes the idiom (vocab-today); ⤓ Last word: one mark, moves, click again to remove (vocab-last)
      pw = await load('idioms.html?lesson=28'); P = pw.document;
      assert.ok(first().classList.contains('is-learn') && cardOf('to lay off').classList.contains('is-weak'), 'status remembered');
      const tb = () => first().querySelector('.today-btn');
      tb().click();
      assert.deepStrictEqual([tb().textContent, tb().getAttribute('aria-pressed'), JSON.parse(store['vocab-today'])], ['★ Today', 'true', ['id:28|to let up']]);
      tb().click();
      assert.deepStrictEqual([tb().textContent, JSON.parse(store['vocab-today'])], ['☆ Today', []]);
      tb().click(); cardOf('to lay off').querySelector('.today-btn').click();
      assert.deepStrictEqual(JSON.parse(store['vocab-today']), ['id:28|to let up', 'id:28|to lay off']);
      const lb = c => c.querySelector('.last-btn');
      lb(first()).click();
      assert.strictEqual(JSON.parse(store['vocab-last']), 'id:28|to let up');
      assert.ok(lb(first()).classList.contains('active') && first().querySelector('.entry-top .entry-last').textContent === '⤓ Last word');
      assert.strictEqual(first().querySelector('.entry-ipa').nextElementSibling.className, 'entry-last', 'the mark after the transcription');
      lb(cardOf('to lay off')).click();                         // the mark moves
      assert.strictEqual(JSON.parse(store['vocab-last']), 'id:28|to lay off');
      assert.ok(!first().querySelector('.entry-last') && cardOf('to lay off').querySelector('.entry-last'));
      lb(cardOf('to lay off')).click();                         // click again: no Last word
      assert.ok(!('vocab-last' in store) && !P.querySelector('.entry-last'));
      lb(first()).click();
      assert.deepStrictEqual(pw.VocabLast.parse('id:28|to let up'), { id: 'id:28|to let up', part: 'idioms', topicKey: '28', title: 'Lesson 28', w: 'to let up',
        url: 'idioms.html?lesson=28&word=to%20let%20up' });
      assert.strictEqual(pw.VocabLast.parse('id:28|no such idiom'), null);
      assert.strictEqual(pw.VocabLast.parse('id:99|to let up'), null);
      // the Part ids still work
      assert.strictEqual(pw.VocabLast.parse('0001|abundant').url, 'topic.html?topic=0001&word=abundant');

      // opened with ?word= (Last word) -> that idiom flashes; with ?q= (Today list) -> searched; all remembered
      pw = await load('idioms.html?lesson=28&word=to%20let%20up'); P = pw.document;
      assert.ok(first().classList.contains('is-target') && first().classList.contains('is-learn'));
      assert.ok(first().querySelector('.today-btn').classList.contains('active') && first().querySelector('.entry-last'));
      pw = await load('idioms.html?lesson=28&q=to%20lay%20off'); P = pw.document;
      assert.strictEqual(P.getElementById('search').value, 'to lay off');
      assert.deepStrictEqual([...P.querySelectorAll('#entries .entry-word')].map(x => x.textContent), ['to lay off']);
      // a review page has no idiom cards: no A / B / C, no card buttons
      pw = await load('idioms.html?lesson=R03');
      assert.strictEqual(pw.document.getElementById('level-bar').style.display, 'none');
      assert.strictEqual(pw.document.querySelectorAll('.level-btn, .status-btn, .today-btn, .last-btn, .dict-link').length, 0);

      // main page: ⤓ Last word goes to the idiom; ★ Today lists the idioms with their lesson, status and sentences
      pw = await load('index.html'); P = pw.document;
      assert.ok(!P.getElementById('last-word').disabled);
      assert.strictEqual(P.getElementById('last-word').title, 'Go to your Last word: "to let up" (Idioms · 28 · Lesson 28)');
      assert.strictEqual(P.querySelector('#today-open .today-count').textContent, '(2)');
      P.getElementById('today-open').click();
      tr28 = await pw.loadTopicTranslations('idioms', '28'); await new Promise(r => setTimeout(r, 0));
      const tds = [...P.querySelectorAll('.td-item')];
      assert.deepStrictEqual(tds.map(x => x.dataset.id), ['id:28|to let up', 'id:28|to lay off']);
      const t0 = tds[0];
      assert.deepStrictEqual([t0.querySelector('.td-word').textContent, t0.querySelector('.td-word').getAttribute('href'), t0.querySelector('.td-word').title],
        ['to let up', 'idioms.html?lesson=28&q=to%20let%20up', 'Open in its lesson']);
      assert.deepStrictEqual([t0.querySelector('.td-pos').textContent, t0.querySelector('.td-ipa').textContent, t0.querySelector('.td-en').textContent, t0.querySelector('.td-uz').textContent],
        ['idiom', it.ipa, it.def, it.tr]);
      assert.strictEqual(t0.querySelector('.td-src').textContent, 'Idioms · 28 · Lesson 28');
      assert.ok(t0.querySelector('.td-related .wi-link'), 'its own synonyms, clickable');
      assert.ok(t0.classList.contains('is-learn') && tds[1].classList.contains('is-weak'));
      // no level on: all the book's examples with their Uzbek lines
      assert.deepStrictEqual([...t0.querySelectorAll('.td-ex')].map(x => x.textContent), it.ex);
      assert.deepStrictEqual([...t0.querySelectorAll('.td-uzex')].map(x => x.textContent), tr28.EX[it.p].map(u => 'UZ' + u));
      // B on: the B1 and B2 sentences with theirs
      P.querySelector('.td-lv[data-level="B"]').click();
      const t0b = P.querySelector('.td-item');
      assert.deepStrictEqual([...t0b.querySelectorAll('.td-ex .t')].map(x => x.textContent), [set[2], set[3]]);
      assert.deepStrictEqual([...t0b.querySelectorAll('.td-uzex')].map(x => x.textContent), ['B1', 'B2'].map(v => 'UZ' + tr28[v][it.p]));
      // the status buttons in the list change the same status
      t0b.querySelector('.td-st[data-status="memorized"]').click();
      assert.strictEqual(JSON.parse(store['vocab-status'])['id:28|to let up'], 'memorized');
      // × Remove takes the idiom off the list
      P.querySelectorAll('.td-item')[1].querySelector('.td-remove').click();
      assert.deepStrictEqual(JSON.parse(store['vocab-today']), ['id:28|to let up']);
      assert.strictEqual(P.querySelector('#today-open .today-count').textContent, '(1)');
      // an unknown idiom id is not listed
      store['vocab-today'] = JSON.stringify(['id:28|to let up', 'id:28|no such idiom']);
      pw = await load('index.html');
      assert.strictEqual(pw.document.querySelector('#today-open .today-count').textContent, '(1)');
      KEYS.forEach(x => delete store[x]);
    }

    // README (Node only): the Idioms line, the counts, the lessons table and the two files
    if (typeof require === 'function') {
      const md = require('fs').readFileSync(path.join(__dirname, 'README.md'), 'utf8');
      assert.ok(md.includes(`**Idioms:** ${LES.length} lessons, ${all.length} idioms, ${nEx(all)} example sentences; every lesson has exercises (Lessons 1–13: A and B; Lessons 14–27: A and questions to answer orally; Lessons 28–39: an idiom for the underlined words, and questions to answer orally), plus three reviews (Lessons 1 to 13, Lessons 14 to 27 and Lessons 28 to 39, 5 exercises each).`), 'README Idioms counts');
      assert.ok(md.includes('**Idioms:** 39 lessons, 467 idioms, 1014 example sentences;'));
      assert.ok(md.split('\n').some(l => l.startsWith('- 💬 **Idioms:** the **Idioms** button next to **Part 2**')), 'README Idioms feature line');
      for (const part of ['*Essential English Idioms* (**Elementary**: Lessons 1–13, **Intermediate**: Lessons 14–27, **Advanced**: Lessons 28–39)', 'under a heading for each level',
                          '**Review: Lessons 1 to 13**', '**Review: Lessons 14 to 27**', '**Review: Lessons 28 to 39**', '**Open lesson →**', '**ALSO**', '**NOTE**',
                          '**Check**', '**Show answers**', 'questions to answer orally with the lesson\'s idioms',
                          'In Lessons 28–39 you type the idiom that replaces the underlined words of each sentence (one box per idiom',
                          '(*look*, *take*, *get*, *call*, *make*, *put*, *give*, *keep* and *go* idioms)', '**← All lessons**'])
        assert.ok(md.includes(part), 'README Idioms: ' + part);
      assert.ok(md.includes('├── idioms.html            # Idiom lesson page'));
      assert.ok(md.includes('├── idioms.js              # Idiom lessons'));
      // "### Idioms lessons" (under Content): source, fixes and answer-key notes, then one row per lesson from the data
      const sec = md.slice(md.indexOf('### Idioms lessons'), md.indexOf('## Project structure'));
      assert.ok(md.indexOf('## Content') < md.indexOf('### Idioms lessons') && sec.length > 0, 'README Idioms lessons section under Content');
      for (const part of ['From *Essential English Idioms*: **Elementary** (Lessons 1–13), **Intermediate** (Lessons 14–27) and **Advanced** (Lessons 28–39). Each lesson has 12 idioms (Lesson 32: 11)',
                          '*to get of* → *to get off*', '*lie d own* → *lie down*', '*hear of if* → *hear of it*', '*camel’s bask* → *camel’s back*',
                          'In Lessons 28–39 only the idiom is checked; the end of each sentence is the learner\'s own idea.',
                          'The answer keys of the exercises are not in the book text', 'some blanks accept more than one answer',
                          'The questions to answer orally have no answers.'])
        assert.ok(sec.includes(part), 'README Idioms lessons: ' + part);
      const TT = { choice: 'choose', fill: 'fill in', match: 'match', tf: 'true or false', oral: 'questions', sub: 'use an idiom' };
      const exs = L => L.exercises.map(x => (/^[A-E]\./.test(x.title) ? x.title[0] + ' ' : '') + TT[x.type]).join(', ');
      const wantRows = ['| Level | Lesson | Idioms | Example sentences | Exercises |', '|---|---|---|---|---|']
        .concat(LK.map(k => I[k].review
          ? `| ${I[k].level} | ${I[k].title} | – | – | ${exs(I[k])} |`
          : `| ${I[k].level} | ${k} · ${I[k].title} | ${I[k].items.length} | ${nEx(I[k].items)} | ${exs(I[k])} |`))
        .concat(`| **All lessons** | | **${all.length}** | **${nEx(all)}** | **${LK.reduce((n, k) => n + I[k].exercises.length, 0)}** |`);
      const gotRows = sec.split('\n').filter(l => l.startsWith('|'));
      assert.deepStrictEqual(gotRows, wantRows, 'README Idioms lessons table');
      assert.ok(gotRows.includes('| **All lessons** | | **467** | **1014** | **93** |'));
      assert.ok(gotRows.includes('| Advanced | 32 · Lesson 32 | 11 | 23 | use an idiom, questions |'));
      assert.ok(gotRows.includes('| Advanced | Review: Lessons 28 to 39 | – | – | A match, B true or false, C fill in, D fill in, E fill in |'));
      assert.ok(gotRows.includes('| Intermediate | 14 · Lesson 14 | 12 | 25 | choose, questions |'));
      // its totals row is not called **Total**, so the Content table keeps exactly three Part / Total rows
      assert.ok(!sec.includes('| **Total** |'));
      assert.ok(md.includes('Saved in the browser, separately for Part 1, Part 2 and the idiom lessons (the lesson cards have the same star).'));
      assert.ok(md.includes('#   (the Idioms button lists the idiom lessons and the reviews)'));
      assert.ok(md.includes('# Idiom lessons: IPA, meaning, Uzbek meaning, other forms, usage note, separable (S), synonyms, opposites, examples, exercises, review'));
      // IPA, Uzbek meaning, synonyms / opposites and the Uzbek translations of the examples
      for (const part of ['each idiom is a card with its transcription (IPA), synonyms and opposites, its meaning and Uzbek meaning',
                          '**⇄ Synonyms** shows or hides the synonyms and opposites (clickable like on a topic page: see *Synonym details*), and **文 Translate** shows the Uzbek translation (**UZ**) under each example sentence',
                          "The search box searches the lesson's idioms, meanings (English and Uzbek), notes and examples.",
                          "the IPA is British, in the style of the Oxford Learner's Dictionaries, without the infinitive *to*",
                          '│   └── idioms/            # 01.js … 39.js: the idiom lessons\' example sentences (idiom -> one sentence per example)'])
        assert.ok(md.includes(part), 'README Idioms translations: ' + part);
      // clickable idiom synonyms / opposites: the Synonyms line, Synonym details and word-info.js in the file tree
      const mdLine = start => md.split('\n').find(l => l.startsWith(start)) || '';
      const synLine = mdLine('- 🔄 **Synonyms and opposites:**'), detLine = mdLine('- 🔎 **Synonym details:**');
      const lu = by('to let up');
      assert.ok(synLine.includes(`and for every idiom of the idiom lessons, which has its own list (e.g. *to let up → ${lu.syn[0]}, ${lu.syn[1]} / ${lu.ant[0]}*). Turn them on or off with the **⇄ Synonyms** button.`), 'README Synonyms line: idioms');
      assert.ok(synLine.startsWith('- 🔄 **Synonyms and opposites:** shown for adjectives, nouns, verbs, adverbs, determiners and pronouns'), 'README Synonyms line: Part 1 / Part 2 kept');
      for (const part of ["The idioms' synonyms and opposites on the idiom lesson pages work the same way: a word of Part 1 or Part 2 or of the synonym dictionary can be clicked",
                          "the popup has the idiom as its title and shows all of that idiom's synonyms and opposites that have an entry",
                          '(from its own lesson, so *to stand up* in Lesson 3 and in Lesson 31 shows different words)',
                          'The others — mostly phrases such as *ease off* — stay plain text and are listed in the popup as "Not in Part 1 or Part 2 yet".'])
        assert.ok(detLine.includes(part), 'README Synonym details: ' + part);
      // the facts in that text, from the data and the popup's word lists
      const st3 = I['03'].items.find(x => x.p === 'to stand up'), st31 = I['31'].items.find(x => x.p === 'to stand up');
      assert.ok(st3 && st31 && JSON.stringify([st3.syn, st3.ant]) !== JSON.stringify([st31.syn, st31.ant]), 'to stand up: Lesson 3 and Lesson 31 have different lists');
      const vw = await load('idioms.html?lesson=01'), VIr = vw.VocabInfo;
      const rel = all.flatMap(x => [...x.syn, ...x.ant]);
      assert.ok(rel.includes('ease off') && !VIr.has('ease off') && !VIr.hasExtra('ease off'), '"ease off" has no entry');
      const nTopic = rel.filter(v => VIr.has(v)).length, nDict = rel.filter(v => !VIr.has(v) && VIr.hasExtra(v)).length;
      assert.ok(detLine.includes(`Of the idioms' ${rel.length.toLocaleString('en-US')} synonyms and opposites, ${nTopic.toLocaleString('en-US')} are words of Part 1 or Part 2 and ${nDict} come from the synonym dictionary.`), 'README Synonym details: counts');
      assert.deepStrictEqual([rel.length, nTopic, nDict], [2585, 1442, 335]);
      assert.ok(md.includes('├── word-info.js           # Synonym/opposite details popup (dotted underline links); topic pages and idiom lessons (an idiom uses its own syn/ant lists)'), 'README file tree: word-info.js');
    }
  }

  // ---- Noun forms (noun-forms.js): singular and plural, each with its IPA, for the nouns of Part 1 and Part 2 ----
  //      "Singular: … · Plural: …" under the transcription (topic cards, Today list, Random box), like the irregular verbs' line
  {
    store['vocab-level'] = 'null'; store['vocab-today'] = '[]'; store['vocab-related'] = 'off';
    // the expected line, built from the data independently of noun-forms.js
    const nfText = f => {
      const forms = list => list.map(x => `${x.w} ${x.ipa}`).join(' or ');
      return `Singular: ${f.singular.length ? forms(f.singular) : '— (plural only)'} · Plural: ${f.plural.length ? forms(f.plural) : '— (uncountable)'}`;
    };
    const isNoun = p => /(^|[^o])noun\b/i.test(p);   // "noun", "noun phrase", "verb, noun" … not "pronoun"
    const syl = s => (s.replace(/ː/g, '').match(/[aeiouæɑɒɔəɛɜɪʊʌ]+/g) || []).length;
    w = await load('index.html');
    { const N = w.NOUN_FORMS;
      // loaded right after irregular.js on the main page (and on the topic pages, checked below)
      const srcs = [...w.document.querySelectorAll('script[src]')].map(s => s.getAttribute('src'));
      assert.strictEqual(srcs[srcs.indexOf('irregular.js') + 1], 'noun-forms.js', 'index.html loads noun-forms.js after irregular.js');
      assert.strictEqual(typeof w.nounForms, 'function'); assert.strictEqual(typeof w.nounFormsHTML, 'function');
      // the nouns of Part 1 and Part 2 (first card of each word, Part 2 first, as the list was made)
      const first = new Map();
      for (const D of [w.VOCAB_DATA, w.VOCAB_DATA_PART1])
        for (const t of Object.values(D)) for (const it of t.words)
          if (isNoun(it.p) && !first.has(it.w.toLowerCase())) first.set(it.w.toLowerCase(), it);
      assert.strictEqual(first.size, 6753, 'different nouns in Part 1 and Part 2');
      const keys = Object.keys(N);
      assert.strictEqual(keys.length, 6642, 'nouns with forms');
      assert.deepStrictEqual(keys.filter(k => !first.has(k)), [], 'every key is a noun of Part 1 or Part 2 (lower case)');
      // the 111 without forms: names, places, abbreviations and unclear tokens of the episodes
      const without = [...first.keys()].filter(k => !(k in N));
      assert.strictEqual(without.length, 111);
      for (const k of ['alexandria', 'venice', 'uk', 'mrs', 'unesco', 'vox', 'gi', 'graf', 'cod', 'buss'])
        assert.ok(without.includes(k), 'no forms: ' + k);
      // classes: C singular and plural, U uncountable, P plural only
      const cls = {}; for (const k of keys) cls[N[k][0]] = (cls[N[k][0]] || 0) + 1;
      assert.deepStrictEqual(cls, { C: 4958, U: 1656, P: 28 });
      // fixes where the definition names the real word, or the IPA held the noun and the verb pronunciation
      const OVR = { jean: ['P', '', '', 'jeans', '/dʒiːnz/'], trouser: ['P', '', '', 'trousers', '/ˈtraʊzəz/'],
        sens: ['C', 'sense', '/sens/', 'senses', '/ˈsensɪz/'], politic: ['U', 'politics', '/ˈpɒlətɪks/', '', ''],
        specie: ['C', 'species', '/ˈspiːʃiːz/', 'species', '/ˈspiːʃiːz/'], rout: ['C', 'route', '/ruːt/', 'routes', '/ruːts/'],
        gis: ['C', 'GI', '/ˌdʒiː ˈaɪ/', 'GIs', '/ˌdʒiː ˈaɪz/'], taxis: ['C', 'tax', '/tæks/', 'taxes', '/ˈtæksɪz/'],
        protest: ['C', 'protest', '/ˈprəʊtest/', 'protests', '/ˈprəʊtests/'], overuse: ['U', 'overuse', '/ˌəʊvəˈjuːs/', '', ''],
        incline: ['C', 'incline', '/ˈɪŋklaɪn/', 'inclines', '/ˈɪŋklaɪnz/'], discount: ['C', 'discount', '/ˈdɪskaʊnt/', 'discounts', '/ˈdɪskaʊnts/'],
        rebel: ['C', 'rebel', '/ˈrebl/', 'rebels', '/ˈreblz/'], contexts: ['C', 'context', '/ˈkɒntekst/', 'contexts', '/ˈkɒnteksts/'],
        torment: ['C', 'torment', '/ˈtɔːment/', 'torments', '/ˈtɔːments/'] };
      for (const k in OVR) assert.deepStrictEqual(N[k], OVR[k], 'fixed: ' + k);
      assert.ok(/\(here: (jeans|species)\)/.test(first.get('jean').def + first.get('specie').def), 'the definitions name the real word');
      assert.strictEqual(first.get('contexts').ipa, '/ˈkɒntekst/', 'the listed IPA of "contexts" is the singular one');
      // the data themselves are unchanged: the cards keep the listed word and IPA
      assert.deepStrictEqual([first.get('jean').w, first.get('jean').ipa], ['jean', '/dʒiːn/']);
      let pluralListed = 0;
      for (const k of keys) {
        const [c, sg, si, pl, pi] = N[k], it = first.get(k);
        assert.ok(['C', 'U', 'P'].includes(c), k);
        // the columns a class needs are filled, the others empty
        assert.deepStrictEqual([!!sg, !!si, !!pl, !!pi], [c !== 'P', c !== 'P', c !== 'U', c !== 'U'], 'columns of ' + k);
        const S = sg ? sg.split(' | ') : [], SI = si ? si.split(' | ') : [], P = pl ? pl.split(' | ') : [], PI = pi ? pi.split(' | ') : [];
        assert.deepStrictEqual([S.length, P.length], [SI.length, PI.length], 'one IPA per form: ' + k);
        for (const v of [...S, ...P]) assert.ok(v && v === v.trim(), 'form: ' + k);
        for (const v of [...SI, ...PI]) {
          assert.match(v, /^\/[^/\s][^/]*[^/\s]\/$|^\/[^/\s]\/$/, 'IPA of ' + k);
          // a new form of two or more syllables has a stress mark (Oxford style; the listed IPA is kept as it is)
          if (v !== it.ipa && !v.includes(' ') && syl(v) >= 2) assert.match(v, /[ˈˌ]/, 'stress mark: ' + k + ' ' + v);
        }
        if (k in OVR) continue;
        // the listed form keeps the card's word and IPA: in the singular, or in the plural when the word is listed in the plural
        const inS = S.some((x, i) => x === it.w && SI[i] === it.ipa), inP = P.some((x, i) => x === it.w && PI[i] === it.ipa);
        assert.ok(inS || inP, 'listed form kept: ' + k);
        if (c === 'U') assert.ok(inS, 'uncountable: the listed word is the singular: ' + k);
        if (c === 'P') assert.ok(inP, 'plural only: the listed word is the plural: ' + k);
        if (c === 'C' && inP && !inS) pluralListed++;
      }
      assert.strictEqual(pluralListed, 70, 'nouns listed only in the plural: their singular added (+ contexts, gis, taxis above)');
      // examples: regular, irregular, foreign, compounds, "X of Y", two plurals, -f/-fe, stress, listed in the plural
      const EX = {
        'staple crop': ['C', 'staple crop', '/ˈsteɪpəl krɒp/', 'staple crops', '/ˈsteɪpəl krɒps/'],
        knife: ['C', 'knife', '/naɪf/', 'knives', '/naɪvz/'],
        crisis: ['C', 'crisis', '/ˈkraɪsɪs/', 'crises', '/ˈkraɪsiːz/'],
        child: ['C', 'child', N.child[2], 'children', '/ˈtʃɪldrən/'],
        woman: ['C', 'woman', N.woman[2], 'women', '/ˈwɪmɪn/'],
        index: ['C', 'index', '/ˈɪndeks/', 'indexes | indices', '/ˈɪndeksɪz/ | /ˈɪndɪsiːz/'],
        quiz: ['C', 'quiz', '/kwɪz/', 'quizzes', '/ˈkwɪzɪz/'],
        house: ['C', 'house', '/haʊs/', 'houses', '/ˈhaʊzɪz/'],
        sheep: ['C', 'sheep', '/ʃiːp/', 'sheep', '/ʃiːp/'],
        'piece of paper': ['C', 'piece of paper', '/ˌpiːs əv ˈpeɪpə(r)/', 'pieces of paper', '/ˌpiːsɪz əv ˈpeɪpə(r)/'],
        'bride-to-be': ['C', 'bride-to-be', N['bride-to-be'][2], 'brides-to-be', N['bride-to-be'][4]],
        feet: ['C', 'foot', '/fʊt/', 'feet', '/fiːt/'],
        cappuccinos: ['C', 'cappuccino', '/ˌkæpuˈtʃiːnəʊ/', 'cappuccinos', '/ˌkæpuˈtʃiːnəʊz/'],
        bacteria: ['C', 'bacterium', '/bækˈtɪəriəm/', 'bacteria', '/bækˈtɪəriə/'],
        'household chores': ['C', 'household chore', '/ˈhaʊshəʊld tʃɔː/', 'household chores', '/ˈhaʊshəʊld tʃɔːz/'],
        agriculture: ['U', 'agriculture', '/ˈæɡrɪkʌltʃə(r)/', '', ''],
        advice: ['U', 'advice', N.advice[2], '', ''],
        police: ['P', '', '', 'police', '/pəˈliːs/'],
        cattle: ['P', '', '', 'cattle', '/ˈkætl/'] };
      for (const k in EX) assert.deepStrictEqual(N[k], EX[k], 'forms of ' + k);
      assert.match(N['bride-to-be'][4], /^\/ˌbraɪdz tə ˈbiː\/$/);
      // nounForms(item): only noun entries that are in the list
      const it0 = first.get('staple crop');
      assert.deepStrictEqual(JSON.parse(JSON.stringify(w.nounForms(it0))),
        { cls: 'C', singular: [{ w: 'staple crop', ipa: '/ˈsteɪpəl krɒp/' }], plural: [{ w: 'staple crops', ipa: '/ˈsteɪpəl krɒps/' }] });
      assert.deepStrictEqual(JSON.parse(JSON.stringify(w.nounForms(first.get('index')).plural)),
        [{ w: 'indexes', ipa: '/ˈɪndeksɪz/' }, { w: 'indices', ipa: '/ˈɪndɪsiːz/' }]);
      assert.strictEqual(w.nounForms({ w: 'Staple Crop ', p: 'noun' }).cls, 'C', 'case and spaces ignored');
      assert.strictEqual(w.nounForms({ w: 'staple crop', p: 'adjective' }), null, 'not a noun');
      assert.strictEqual(w.nounForms({ w: 'staple crop', p: 'pronoun' }), null, '"pronoun" is not a noun');
      assert.strictEqual(w.nounForms({ w: 'staple crop', p: 'verb, noun' }).cls, 'C', '"verb, noun" is a noun');
      assert.strictEqual(w.nounForms(first.get('alexandria')), null, 'a name has no forms');
      assert.strictEqual(w.nounForms(null), null);
      // the line: labels, bold forms, "or" between two forms, a note for a missing form
      const html = it => { const el = w.document.createElement('span'); el.innerHTML = w.nounFormsHTML(it); return el; };
      for (const k of ['staple crop', 'index', 'agriculture', 'police', 'feet']) {
        const el = html(first.get(k)), f = w.nounForms(first.get(k));
        assert.strictEqual(el.textContent, nfText(f), 'line of ' + k);
        assert.deepStrictEqual([...el.querySelectorAll('.lbl')].map(x => x.textContent), ['Singular:', 'Plural:']);
        assert.deepStrictEqual([...el.querySelectorAll('b')].map(x => x.textContent), [...f.singular, ...f.plural].map(x => x.w));
      }
      assert.strictEqual(html(first.get('index')).textContent, 'Singular: index /ˈɪndeks/ · Plural: indexes /ˈɪndeksɪz/ or indices /ˈɪndɪsiːz/');
      assert.strictEqual(html(first.get('agriculture')).textContent, 'Singular: agriculture /ˈæɡrɪkʌltʃə(r)/ · Plural: — (uncountable)');
      assert.strictEqual(html(first.get('police')).textContent, 'Singular: — (plural only) · Plural: police /pəˈliːs/');
      assert.strictEqual(html(first.get('agriculture')).querySelector('.nf-note').textContent, '(uncountable)');
      assert.strictEqual(w.nounFormsHTML(first.get('alexandria')), '');
      assert.strictEqual(w.nounFormsHTML({ w: 'cramped', p: 'adjective' }), '');

      // Random box: the line after the verb forms, empty for words without forms
      const d = w.document;
      d.querySelector('[data-random-word]').click();
      const rf = d.getElementById('rw-nounforms');
      assert.ok(rf && rf.classList.contains('rw-forms'));
      assert.strictEqual(rf.previousElementSibling.id, 'rw-forms'); assert.strictEqual(rf.nextElementSibling.id, 'rw-related');
      const seen = new Set();
      for (let n = 0; n < 300 && seen.size < 4; n++) {
        if (n) w.VocabRandom.show();
        const it = rwEntry(w).it, f = w.nounForms(it);
        assert.strictEqual(rf.textContent, f ? nfText(f) : '', 'Random box: ' + it.w);
        seen.add(f ? f.cls : isNoun(it.p) ? 'name' : 'other');
      }
      assert.ok(seen.has('C') && seen.has('U') && seen.has('other'), 'Random box: nouns with and without a plural, and other words: ' + [...seen]);
      d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
    }
    // Today list: the line after the verb forms, for nouns only (not for idioms or other words)
    store['vocab-today'] = JSON.stringify(['0001|staple crop', '0001|corn', '0001|self-sufficient', 'id:28|to let up']);
    w = await load('index.html');
    { const d = w.document;
      d.getElementById('today-open').click();
      const item = id => [...d.querySelectorAll('.td-item')].find(i => i.dataset.id === id);
      const nf = id => item(id).querySelector('.td-nounforms');
      assert.strictEqual(nf('0001|staple crop').textContent, 'Singular: staple crop /ˈsteɪpəl krɒp/ · Plural: staple crops /ˈsteɪpəl krɒps/');
      assert.ok(nf('0001|staple crop').classList.contains('td-forms'));
      assert.ok(nf('0001|staple crop').previousElementSibling.classList.contains('td-ipa'), 'after the transcription');
      assert.strictEqual(nf('0001|corn').textContent, 'Singular: corn /kɔːn/ · Plural: — (uncountable)');
      assert.strictEqual(nf('0001|self-sufficient'), null, 'an adjective has no noun forms');
      assert.strictEqual(nf('id:28|to let up'), null, 'an idiom has no noun forms');
      assert.strictEqual(item('id:28|to let up').querySelectorAll('.td-related').length, 1, 'the idiom keeps its synonyms line');
    }
    store['vocab-today'] = '[]';
    // Topic pages (Part 2 and Part 1): on every noun card with forms, under the transcription, before the synonyms;
    // the topics with the examples above (plural listed, uncountable, plural only) and a Part 1 topic
    const topicOf = (D, word) => Object.keys(D).find(k => D[k].words.some(x => x.w === word));
    const pages = [['0001', '2'], [topicOf(w.VOCAB_DATA, 'cappuccinos'), '2'], [topicOf(w.VOCAB_DATA_PART1, 'police') || topicOf(w.VOCAB_DATA, 'police'), null], ['0001', '1']];
    if (!pages[2][1]) pages[2][1] = topicOf(w.VOCAB_DATA_PART1, 'police') ? '1' : '2';
    store['vocab-related'] = 'on';
    let cards = 0, withForms = 0;
    for (const [k, part] of pages) {
      const t = await load(`topic.html?topic=${k}${part === '1' ? '&part=1' : ''}`), d = t.document;
      const srcs = [...d.querySelectorAll('script[src]')].map(s => s.getAttribute('src'));
      assert.strictEqual(srcs[srcs.indexOf('irregular.js') + 1], 'noun-forms.js', 'topic.html loads noun-forms.js after irregular.js');
      const words = (part === '1' ? t.VOCAB_DATA_PART1 : t.VOCAB_DATA)[k].words, entries = [...d.querySelectorAll('.entry')];
      assert.strictEqual(entries.length, words.length);
      entries.forEach((e, i) => {
        const it = words[i], f = t.nounForms(it), nf = e.querySelectorAll('.entry-nounforms');
        cards++;
        assert.strictEqual(e.querySelector('.entry-word').textContent, it.w);
        if (!f) { assert.strictEqual(nf.length, 0, 'no noun forms: ' + it.w); return; }
        withForms++;
        assert.strictEqual(nf.length, 1, it.w);
        assert.ok(nf[0].classList.contains('entry-forms'), 'styled like the verb forms: ' + it.w);
        assert.strictEqual(nf[0].textContent, nfText(f), 'card of ' + it.w);
        const kids = [...e.querySelector('.entry-top').children], at = kids.indexOf(nf[0]), rel = e.querySelector('.entry-related');
        assert.ok(at > kids.indexOf(e.querySelector('.entry-ipa')), 'after the transcription: ' + it.w);
        if (rel) assert.ok(at < kids.indexOf(rel), 'before the synonyms: ' + it.w);
      });
      const card = word => entries[words.findIndex(x => x.w === word)];
      if (k === '0001' && part === '2') {
        assert.strictEqual(card('staple crop').querySelector('.entry-nounforms').textContent, 'Singular: staple crop /ˈsteɪpəl krɒp/ · Plural: staple crops /ˈsteɪpəl krɒps/');
        assert.strictEqual(card('corn').querySelector('.entry-nounforms').textContent, 'Singular: corn /kɔːn/ · Plural: — (uncountable)');
        assert.strictEqual(card('self-sufficient').querySelector('.entry-nounforms'), null);
        // still shown while searching
        const s = d.getElementById('search'); s.value = 'staple'; s.dispatchEvent(new t.Event('input'));
        assert.strictEqual(d.querySelector('.entry .entry-nounforms').textContent, nfText(t.nounForms(words.find(x => x.w === 'staple crop'))));
      }
      if (words.some(x => x.w === 'cappuccinos'))
        assert.strictEqual(card('cappuccinos').querySelector('.entry-nounforms').textContent, 'Singular: cappuccino /ˌkæpuˈtʃiːnəʊ/ · Plural: cappuccinos /ˌkæpuˈtʃiːnəʊz/');
      if (words.some(x => x.w === 'police'))
        assert.strictEqual(card('police').querySelector('.entry-nounforms').textContent, 'Singular: — (plural only) · Plural: police /pəˈliːs/');
    }
    assert.ok(cards > 60 && withForms > 25, `cards checked: ${cards}, with noun forms: ${withForms}`);
    store['vocab-related'] = 'off';
  }

  console.log('ALL TESTS PASSED');
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
