// 단어 게임 (#games): 번개 퀴즈, 짝 맞추기, 글자 맞추기, 단어 시험.
// 단어는 gamewords.js의 기본 단어와 내 단어장(⭐)에서 가져온다. 최고 기록은 이 브라우저에 저장된다.
// 그림: Lucide (ISC License, https://lucide.dev/license)
const G_ICONS = {
  pad: '<line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59l-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5"/>',
  rush: '<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"/>',
  match: '<path d="M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z"/>',
  spell: '<path d="m20 15-5.5 5.5L12 18"/><path d="m4 16 6-12 5.115 10.23"/><path d="M6 12h8"/>',
  test: '<path d="M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2"/><path d="M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2"/><path d="M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3"/><path d="M4 22h16"/><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"/><path d="M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3"/>',
  walk: '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0"/><path d="M16 17h4"/><path d="M4 13h4"/>',
  flag: '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>',
  crown: '<path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"/><path d="M5 21h14"/>',
  flame: '<path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/>',
};
const gIcon = (k) => `<svg class="gi" viewBox="0 0 24 24" aria-hidden="true">${G_ICONS[k]}</svg>`;
const GAMES_BTN = `<button type="button" class="chip gamesbtn">${gIcon('pad')}단어 게임</button>`;
const GAMES = {
  rush: { name: '번개 퀴즈', about: '60초 동안 뜻 맞히기. 연속으로 맞히면 점수가 커져요', unit: (v) => `${v}점` },
  match: { name: '짝 맞추기', about: '뒤집힌 카드에서 단어와 뜻의 짝을 찾아요', unit: (v) => `${v}번 만에`, low: true },
  spell: { name: '글자 맞추기', about: '뜻을 보고 흩어진 글자를 순서대로 눌러요', unit: (v) => `${v} / 6` },
  test: { name: '단어 시험', about: '15문제. 틀린 단어는 단어장에 저장할 수 있어요', unit: (v) => `${v} / 15` },
};
const G_POS = { n: '명사', v: '동사', a: '형용사' };
const MY_MIN = 6;                                      // 내 단어장으로 게임을 하려면 필요한 단어 수
let game = null;                                       // 지금 하는 게임. 다른 화면으로 가면 null
function gameStop() { if (game) clearInterval(game.timer); game = null; }

const gShuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gBase = () => GAME_WORDS.flatMap((d) => d.words);
// 단어장 항목을 게임 단어로 바꾼다. 뜻이 없는 단어는 낼 수 없어 뺀다.
const gMine = () => Object.entries(saved()).map(([w, raw]) => {
  const v = vEntry(raw);
  const has = (s) => s && gWordRe(w).test(s);
  const exs = [v.ctx, ...v.pat.flatMap((p) => (p.examples || []).map((e) => e.en)), ...v.ex.map((e) => e.en)];
  return { w, ko: v.m.slice(0, 2).join(', ') || v.core, ex: exs.find(has) || '', syn: v.syn.map((s) => s.word.toLowerCase()) };
}).filter((c) => c.ko);
const gWordRe = (w, f = 'i') => new RegExp(`(?<![A-Za-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z])`, f);
const gDeckId = () => { const id = store.get('gameDeck', 'all'); return id === 'mine' ? (gMine().length >= MY_MIN ? id : 'all') : GAME_WORDS.some((d) => d.id === id) ? id : 'all'; };
const gPool = () => { const id = gDeckId(); return id === 'mine' ? gMine() : id === 'all' ? gBase() : GAME_WORDS.find((d) => d.id === id).words; };
// n개를 고른다. 모자라면 기본 단어로 채운다.
const gPick = (n, ok = () => true) => {
  const a = gShuffle(gPool().filter(ok)).slice(0, n);
  return a.length === n ? a : [...a, ...gShuffle(gBase().filter((c) => ok(c) && !a.some((x) => x.w === c.w))).slice(0, n - a.length)];
};
// 화면 언어가 한국어가 아니면 기본 단어는 영어 뜻을 보여 준다.
const gMean = (c) => (globalThis.i18n && i18n.lang !== 'ko' && c.en ? c.en : c.ko);
const gSenses = (c) => c.ko.split(/[,;/]/).map((x) => x.replace(/\(.*?\)/g, '').trim()).filter(Boolean);
// 보기 둘이 모두 정답처럼 보이는 경우: 같은 단어, 겹치는 뜻, 동의어
const gClash = (a, b) => a.w === b.w || gSenses(a).some((x) => gSenses(b).includes(x)) || !!a.syn?.includes(b.w) || !!b.syn?.includes(a.w);
function gQuestion(c, kind) {
  if (kind === 'fill' && !c.ex) kind = 'word';
  const rest = gShuffle([...gPool(), ...gBase()]), others = [];
  // 품사가 같은 단어를 먼저 보기로 쓴다.
  for (const x of [...rest.filter((r) => r.pos === c.pos), ...rest]) {
    if (!gClash(c, x) && !others.some((o) => gClash(o, x))) others.push(x);
    if (others.length === 3) break;
  }
  const picks = gShuffle([c, ...others]);
  return { c, kind, picks, answer: picks.indexOf(c) };
}

const gBest = (id) => store.get('games', {})[`${gDeckId()}|${id}`];
function gKeep(id, v) {
  const all = store.get('games', {}), k = `${gDeckId()}|${id}`, old = all[k];
  const up = v > 0 && (old === undefined || (GAMES[id].low ? v < old : v > old));
  if (up) { all[k] = v; store.set('games', all); }
  return up;
}

// ---- 화면 틀
const gSay = (t) => `<button type="button" class="rd" data-say="${esc(t)}" aria-label="Pronounce">▷</button>`;
const gBindSay = () => app.querySelectorAll('.games [data-say]').forEach((b) => (b.onclick = () => say(b.dataset.say)));
function gShell(body, sub) {
  app.innerHTML = `<header><button class="btn burger" aria-label="List">☰</button>${lastNonVocab ? '<button class="btn" id="gback">← 돌아가기</button>' : ''}<div class="t"><h1>${gIcon('pad')} <span>단어 게임</span></h1><div class="sub">${sub}</div></div><button class="btn" id="home" aria-label="Home">🏠</button></header><div class="bar"></div><div class="center games">${body}</div>`;
  $('.burger').onclick = () => toggleSide(true);
  $('#home').onclick = () => goto(dayHash());
  if ($('#gback')) $('#gback').onclick = () => goto(lastNonVocab);
  gBindSay();
}
function games() {
  stop();
  run = null;
  const deck = gDeckId(), mine = gMine().length, pool = gPool();
  const chip = (id, name, n, off) => `<button class="chip ${deck === id ? 'on' : ''}" data-deck="${id}" ${off ? 'disabled' : ''}><span>${name}</span> <small>${n}</small></button>`;
  gShell(`<div class="g-decks">${chip('all', '모든 단어', gBase().length)}${GAME_WORDS.map((d) => chip(d.id, d.name, d.words.length)).join('')}${chip('mine', '⭐ 내 단어장', mine, mine < MY_MIN)}</div>
    ${mine < MY_MIN ? `<p class="hint">단어장에 뜻이 있는 단어가 ${MY_MIN}개 모이면 내 단어로도 할 수 있어요.</p>` : ''}
    <div class="g-list">${Object.entries(GAMES).map(([id, v]) => `<button class="g-card ${id}" data-game="${id}">${gIcon(id)}<b>${v.name}</b><small>${v.about}</small>${gBest(id) === undefined ? '<em>첫 도전!</em>' : `<em>${gIcon('crown')}<span>최고 기록</span> <span>${GAMES[id].unit(gBest(id))}</span></em>`}</button>`).join('')}</div>
    <details class="card g-words"><summary>단어 먼저 보기 (${pool.length})</summary><ul>${pool.map((c) => `<li><b lang="en">${esc(c.w)}</b> ${gSay(c.w)}<span>${esc(gMean(c))}</span>${c.ex ? `<small lang="en">${esc(c.ex)}</small>` : ''}</li>`).join('')}</ul></details>`, '게임을 골라 CELPIP 단어를 익혀 보세요');
  app.querySelectorAll('[data-deck]').forEach((b) => (b.onclick = () => { store.set('gameDeck', b.dataset.deck); games(); }));
  app.querySelectorAll('[data-game]').forEach((b) => (b.onclick = () => gPlay(b.dataset.game)));
}
function gPlay(id) {
  stop();
  game = { id, missed: [], right: 0, i: 0 };
  gShell('<div id="game"></div>', GAMES[id].name);
  ({ rush: gRush, match: gMatch, spell: gSpell, test: gTest })[id]();
  scrollTo(0, 0);
}
// 게임 안쪽만 다시 그린다. right: 오른쪽 위에 보일 점수나 번호
function gDraw(right, body) {
  $('#game').innerHTML = `<div class="g-bar"><button class="btn" id="gquit">✕ 그만하기</button><span>${right}</span></div>${body}`;
  $('#gquit').onclick = games;
  gBindSay();
}
// 그 사이 다른 화면으로 갔으면 아무것도 하지 않는다.
const gSoon = (f, ms) => { const mine = game; setTimeout(() => { if (mine && game === mine && $('#gquit')) f(); }, ms); };
function gConfetti() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'g-confetti';
  box.innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:hsl(${i * 47} 80% 60%);animation-delay:${Math.random() * 0.6}s"></i>`).join('');
  document.body.append(box); setTimeout(() => box.remove(), 3200);
}
function gFinish({ value, stars, text }) {
  const { id } = game, missed = [...new Set(game.missed)], record = gKeep(id, value);
  gameStop();
  if (stars === 3 || (record && stars)) gConfetti();
  const has = (c) => Object.hasOwn(saved(), c.w);
  const row = (c) => `<li><b lang="en">${esc(c.w)}</b> ${gSay(c.w)}<button type="button" class="chip" data-save="${esc(c.w)}"></button><span>${esc(gMean(c))}</span>${c.ex ? `<small lang="en">${esc(c.ex)}</small>` : ''}</li>`;
  $('#game').innerHTML = `<section class="card g-end"><div class="g-stars" role="img" aria-label="${stars} / 3" data-noicon>${[1, 2, 3].map((n) => `<i class="${n <= stars ? 'on' : ''}">★</i>`).join('')}</div><p class="g-score">${GAMES[id].unit(value)}</p>${record ? `<p class="g-new">${gIcon('crown')}<span>새 최고 기록!</span></p>` : ''}<p>${text}</p>
    <div class="g-acts"><button class="btn primary" id="gmore">↻ 한 판 더</button><button class="btn" id="gout">다른 게임</button></div></section>
    ${missed.length ? `<section class="card g-words"><h3>다시 볼 단어</h3><ul>${missed.map(row).join('')}</ul><button class="btn" id="gsaveall"></button></section>` : ''}`;
  const paint = () => {
    app.querySelectorAll('[data-save]').forEach((b) => { const on = Object.hasOwn(saved(), b.dataset.save); b.textContent = on ? '★ Saved' : '☆ Save'; b.disabled = on; });
    const all = $('#gsaveall'); if (all) { all.disabled = missed.every(has); all.textContent = all.disabled ? '단어장에 저장했어요' : '☆ 모두 단어장에 저장'; }
  };
  const keep = (list) => {
    const v = saved();
    for (const c of list) if (!Object.hasOwn(v, c.w)) v[c.w] = { m: [c.ko], ctx: c.ex || '', ex: [], pos: G_POS[c.pos] || '' };
    store.set('vocab', v); paint(); drawList();
  };
  paint(); gBindSay();
  app.querySelectorAll('[data-save]').forEach((b) => (b.onclick = () => keep(missed.filter((c) => c.w === b.dataset.save))));
  if ($('#gsaveall')) $('#gsaveall').onclick = () => keep(missed);
  $('#gmore').onclick = () => gPlay(id);
  $('#gout').onclick = games;
  scrollTo(0, 0);
}

// ---- 문제 하나: 뜻 고르기(mean), 단어 고르기(word), 빈칸(fill)
function gAsk(q) {
  const head = q.kind === 'mean' ? `<p class="g-q"><strong lang="en">${esc(q.c.w)}</strong> ${gSay(q.c.w)}</p>`
    : q.kind === 'word' ? `<p class="g-q"><b>${esc(gMean(q.c))}</b></p><p class="hint">어떤 단어일까요?</p>`
      : `<p class="g-q" lang="en">${esc(q.c.ex.replace(gWordRe(q.c.w, 'gi'), '_____'))}</p><p class="hint"><span>빈칸의 뜻:</span> <span>${esc(gMean(q.c))}</span></p>`;
  return `${head}<div class="g-picks">${q.picks.map((c, i) => `<button data-pick="${i}"><em>${i + 1}</em><span ${q.kind === 'mean' ? '' : 'lang="en"'}>${esc(q.kind === 'mean' ? gMean(c) : c.w)}</span></button>`).join('')}</div>`;
}
function gBindPicks(q, done) {
  app.querySelectorAll('[data-pick]').forEach((b) => (b.onclick = () => {
    const i = +b.dataset.pick;
    app.querySelectorAll('[data-pick]').forEach((x, k) => { x.disabled = true; if (k === q.answer) x.classList.add('good'); else if (k === i) x.classList.add('bad'); });
    done(i === q.answer);
  }));
}

function gRush() {
  const g = Object.assign(game, { list: gShuffle(gPool()), score: 0, streak: 0, top: 0, end: Date.now() + 60000 });
  const tick = () => {
    if (game !== g || !$('#gquit')) { clearInterval(g.timer); return; }
    const left = Math.max(0, Math.ceil((g.end - Date.now()) / 1000));
    $('#gclock').textContent = fmt(left); $('#gclock').classList.toggle('low', left <= 10);
    if (Date.now() >= g.end) gFinish({ value: g.score, stars: g.right >= 20 ? 3 : g.right >= 12 ? 2 : g.right >= 6 ? 1 : 0, text: `맞힌 단어 ${g.right}개 · 최고 연속 ${g.top}개` });
  };
  const draw = () => {
    if (g.i && g.i % g.list.length === 0) g.list = gShuffle(g.list);
    const q = gQuestion(g.list[g.i % g.list.length], g.i % 2 ? 'word' : 'mean');
    gDraw(`${g.streak > 1 ? `<b class="g-combo">${gIcon('flame')}x${g.streak}</b>` : ''}<b id="gclock"></b><b class="g-pts">${g.score}</b>`, `<section class="card g-box">${gAsk(q)}</section>`);
    tick();
    gBindPicks(q, (ok) => {
      if (ok) { g.streak++; g.right++; g.top = Math.max(g.top, g.streak); g.score += 10 + Math.min(10, 2 * (g.streak - 1)); } else { g.streak = 0; g.missed.push(q.c); }
      g.i++; gSoon(draw, ok ? 280 : 1100);
    });
  };
  draw();
  g.timer = setInterval(tick, 250);
}

function gMatch() {
  const six = [];
  for (const c of [...gShuffle(gPool()), ...gShuffle(gBase())]) { if (!six.some((o) => gClash(o, c))) six.push(c); if (six.length === 6) break; }
  const tiles = gShuffle(six.flatMap((c) => [{ c, t: c.w, en: true }, { c, t: gMean(c) }]));
  let first = null, busy = false, tries = 0, left = six.length;
  const name = (i) => `Card ${i + 1}`;
  gDraw('<span>뒤집은 횟수</span> <b id="gtries">0</b>', `<div class="g-tiles">${tiles.map((t, i) => `<button class="g-tile" data-tile="${i}" aria-label="${name(i)}">${gIcon('match')}</button>`).join('')}</div><p class="hint">단어와 뜻이 짝이에요. 자리를 잘 기억하세요!</p>`);
  const show = (b, up) => {
    const i = +b.dataset.tile, t = tiles[i];
    b.classList.toggle('up', up);
    b.innerHTML = up ? `<span class="${t.t.length > 36 ? 'long' : ''}" ${t.en ? 'lang="en"' : ''}>${esc(t.t)}</span>` : gIcon('match');
    if (up) b.removeAttribute('aria-label'); else b.setAttribute('aria-label', name(i));
  };
  app.querySelectorAll('[data-tile]').forEach((b) => (b.onclick = () => {
    if (busy || b.classList.contains('up')) return;
    show(b, true);
    if (!first) { first = b; return; }
    const a = first; first = null; $('#gtries').textContent = ++tries;
    if (tiles[+a.dataset.tile].c === tiles[+b.dataset.tile].c) {
      [a, b].forEach((x) => x.classList.add('done')); say(tiles[+b.dataset.tile].c.w);
      if (!--left) gSoon(() => gFinish({ value: tries, stars: tries <= 10 ? 3 : tries <= 14 ? 2 : 1, text: '여섯 짝을 모두 찾았어요!' }), 800);
      return;
    }
    busy = true; gSoon(() => { show(a, false); show(b, false); busy = false; }, 1100);
  }));
}

function gSpell() {
  const g = Object.assign(game, { list: gPick(6, (c) => /^[a-z]{4,12}$/.test(c.w)) });
  const draw = () => {
    const c = g.list[g.i];
    if (!c) { gFinish({ value: g.right, stars: g.right === 6 ? 3 : g.right >= 4 ? 2 : g.right >= 2 ? 1 : 0, text: '도움 없이 한 번에 맞힌 단어 수예요.' }); return; }
    let letters = gShuffle([...c.w]);
    for (let k = 0; k < 9 && letters.join('') === c.w; k++) letters = gShuffle(letters);
    const put = []; let clean = true, over = false;
    gDraw(`<b>${g.i + 1} / ${g.list.length}</b><b class="g-pts">${g.right}</b>`, `<section class="card g-box"><p class="g-q"><b>${esc(gMean(c))}</b></p>${c.en && gMean(c) !== c.en ? `<p class="hint" lang="en">${esc(c.en)}</p>` : ''}
      <div class="g-slots" lang="en">${letters.map(() => '<i></i>').join('')}</div><div class="g-letters" lang="en">${letters.map((l, i) => `<button data-l="${i}">${l}</button>`).join('')}</div>
      <div class="g-acts"><button class="btn" id="gundo">← 지우기</button><button class="btn" id="ghelp">💡 한 글자</button><button class="btn" data-say="${esc(c.w)}">▷ 발음</button></div><div id="gafter"></div></section>`);
    const slots = app.querySelectorAll('.g-slots i'), keys = app.querySelectorAll('[data-l]');
    const word = () => put.map((k) => letters[k]).join('');
    const paint = () => slots.forEach((s, i) => { s.textContent = letters[put[i]] ?? ''; });
    const press = (i) => {
      if (over || put.length >= letters.length || !keys[i] || keys[i].disabled) return;
      put.push(i); keys[i].disabled = true; paint();
      if (put.length < letters.length) return;
      if (word() === c.w) {
        over = true; if (clean) g.right++; else g.missed.push(c);
        $('.g-slots').classList.add('good'); $('#gundo').disabled = $('#ghelp').disabled = true; say(c.w);
        gNext(c, () => { g.i++; draw(); });
      } else {
        clean = false; $('.g-slots').classList.add('shake');
        gSoon(() => { $('.g-slots').classList.remove('shake'); put.splice(0).forEach((k) => { keys[k].disabled = false; }); paint(); }, 600);
      }
    };
    const undo = () => { if (put.length && put.length < letters.length) { keys[put.pop()].disabled = false; paint(); } };
    keys.forEach((b, i) => (b.onclick = () => press(i)));
    $('#gundo').onclick = undo;
    // 맞게 놓은 데까지 두고 다음 글자를 놓아 준다.
    $('#ghelp').onclick = () => {
      if (put.length >= letters.length) return;
      clean = false;
      while (!c.w.startsWith(word())) keys[put.pop()].disabled = false;
      press(letters.findIndex((l, i) => l === c.w[put.length] && !keys[i].disabled));
    };
    g.key = (k) => { if (k === 'Backspace') undo(); else press(letters.findIndex((l, i) => l === k.toLowerCase() && !keys[i].disabled)); };
  };
  draw();
}
// 답을 본 뒤: 뜻과 예문, 다음 버튼
function gNext(c, next) {
  $('#gafter').innerHTML = `<div class="explain"><b lang="en">${esc(c.w)}</b> = <span>${esc(gMean(c))}</span>${c.ex ? `<br><span lang="en">${esc(c.ex)}</span>` : ''}</div><button class="btn primary" id="gnext">다음 →</button>`;
  $('#gnext').onclick = next;
  $('#gnext').focus({ preventScroll: true }); $('#gnext').scrollIntoView({ block: 'nearest' });
}

function gTest() {
  const N = 15, kinds = ['mean', 'word', 'fill'];
  const g = Object.assign(game, { list: gPick(N) });
  const at = () => `${Math.round((88 * g.right) / N)}%`;
  const draw = () => {
    const c = g.list[g.i];
    if (!c) { gFinish({ value: g.right, stars: g.right >= 14 ? 3 : g.right >= 12 ? 2 : g.right >= 9 ? 1 : 0, text: g.right >= 12 ? '목표에 도착! 정말 잘 외웠어요.' : '아래 단어를 다시 보고 한 번 더 도전해 보세요.' }); return; }
    const q = gQuestion(c, kinds[g.i % 3]);
    gDraw(`<b>${g.i + 1} / ${N}</b>`, `<div class="g-track" aria-hidden="true"><span style="left:${at()}">${gIcon('walk')}</span><b>${gIcon('flag')}</b></div><section class="card g-box">${gAsk(q)}<div id="gafter"></div></section>`);
    gBindPicks(q, (ok) => {
      g.i++;
      if (ok) { g.right++; $('.g-track span').style.left = at(); gSoon(draw, 800); return; }
      g.missed.push(c); gNext(c, draw);
    });
  };
  draw();
}

// PC 키보드: 숫자 1~4로 보기 고르기, 글자 맞추기에서는 글자를 그대로 입력
document.addEventListener('keydown', (e) => {
  if (!game || !$('#gquit') || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, dialog')) return;
  if (/^[1-4]$/.test(e.key)) $(`[data-pick="${+e.key - 1}"]:not(:disabled)`)?.click();
  else if (game.key && (e.key === 'Backspace' || /^[a-z]$/i.test(e.key))) { e.preventDefault(); game.key(e.key); }
});
// 첫 화면·목록·단어장의 "단어 게임" 버튼
document.addEventListener('click', (e) => { if (e.target.closest?.('.gamesbtn')) goto('games'); });
