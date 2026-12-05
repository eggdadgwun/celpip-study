const root = document.getElementById('app');
root.innerHTML = '<aside id="side"><div id="picker"></div><div id="qlist"></div></aside><div id="shade"></div><main id="main"></main>';
const app = document.getElementById('main');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
let index = [], lesson, run, players = [], clock;
let exam = store.get('exam', false);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const getJson = async (u) => { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw new Error(u); return r.json(); };
const $ = (s) => app.querySelector(s);
const $s = (s) => root.querySelector(s);

function stop() { closePop(); players.forEach((p) => p.destroy()); players = []; clearInterval(clock); window.speechSynthesis?.cancel(); }

const SKILLS = [
  { key: 'L', name: 'Listening', icon: '👂', parts: ['Problem Solving', 'Daily Life Conversation', 'Information', 'News Item', 'Discussion', 'Viewpoints'], ready: true },
  { key: 'R', name: 'Reading', icon: '📖', parts: ['Correspondence', 'Apply a Diagram', 'Information', 'Viewpoints'] },
  { key: 'W', name: 'Writing', icon: '✏️', parts: ['Writing an Email', 'Survey Questions'] },
  { key: 'S', name: 'Speaking', icon: '🎙️', parts: ['Giving Advice', 'Personal Experience', 'Describing a Scene', 'Making Predictions', 'Comparing and Persuading', 'Difficult Situation', 'Expressing Opinions', 'Unusual Situation'] },
];
const nav = { part: store.get('part', 1), date: null, topic: 'All topics', todo: false, menu: false };
const scoreOf = (date, part) => store.get('scores', {})[`${date}:${part}`];
// 선택한 Part의 누적 문제. 번호는 오래된 것부터 1번
const allOf = (part) => [...index].reverse().flatMap((d) => d.parts.filter((p) => p.part === part).map((p) => ({ ...p, date: d.date }))).map((x, i) => ({ ...x, no: i + 1 }));
const shownOf = () => allOf(nav.part).filter((x) => (nav.topic === 'All topics' || x.topic === nav.topic) && (!nav.todo || !scoreOf(x.date, x.part) || x.date === nav.date));

function goto(hash) { toggleSide(false); if (location.hash === `#${hash}`) route(); else location.hash = hash; }
function toggleSide(on) { root.classList.toggle('side-open', on); }

function drawPicker() {
  const q = $s('#picker');
  q.innerHTML = `<button class="current" aria-expanded="${nav.menu}"><span class="ico L">👂</span><span><small>Listening · Part ${nav.part}</small><b>${SKILLS[0].parts[nav.part - 1]}</b></span><i>${nav.menu ? '▴' : '▾'}</i></button>
  ${nav.menu ? `<div class="mega">${SKILLS.map((k) => `<div class="col ${k.key}"><h3><span class="ico ${k.key}">${k.icon}</span>${k.name}${k.ready ? '' : '<em>준비 중</em>'}</h3>
    ${k.parts.map((p, i) => `<button data-p="${i + 1}" ${k.ready ? '' : 'disabled'} class="${k.ready && nav.part === i + 1 ? 'sel' : ''}"><span class="tag">${k.key}${i + 1}</span>${p}</button>`).join('')}</div>`).join('')}</div>` : ''}`;
  q.querySelector('.current').onclick = () => { nav.menu = !nav.menu; drawPicker(); };
  q.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => {
    nav.part = +b.dataset.p; nav.menu = false; nav.topic = 'All topics';
    store.set('part', nav.part);
    const last = allOf(nav.part).at(-1);
    if (last) { goto(`L${nav.part}/${last.date}`); toggleSide(true); } else { nav.date = null; drawNav(); }
  }));
}

function drawList() {
  const all = allOf(nav.part), list = shownOf(), q = $s('#qlist');
  const done = all.filter((x) => scoreOf(x.date, x.part)).length;
  const at = list.findIndex((x) => x.date === nav.date);
  const prev = at > 0 ? list[at - 1] : null;
  const next = at >= 0 ? list[at + 1] : list[0];
  const topics = ['All topics', ...new Set(all.map((x) => x.topic).filter(Boolean))];
  const keep = q.querySelector('.qs')?.scrollTop;
  q.innerHTML = `<div class="qhead"><span>QUESTIONS</span><b>${done} / ${all.length} done</b></div>
  <div class="pn"><button class="btn" id="prevq" ${prev ? '' : 'disabled'}>← Prev question</button><button class="btn" id="nextq" ${next ? '' : 'disabled'}>Next question →</button></div>
  <div class="filters"><span>TOPIC</span><select id="topic">${topics.map((t) => `<option ${t === nav.topic ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><button class="chip ${nav.todo ? 'on' : ''}" id="todo">안 푼 것만</button></div>
  <div class="qs">${list.map((x) => {
    const s = scoreOf(x.date, x.part);
    return `<button class="q ${x.date === nav.date ? 'sel' : ''}" data-d="${esc(x.date)}"><span class="ck ${s ? 'done' : ''}">${s ? '✓' : ''}</span><span class="nm">${x.no}. ${esc(x.title)}<small>${esc(x.date)}${s ? ` · ${s}` : ''}</small></span>${x.date === index[0].date ? '<span class="new">NEW</span>' : ''}</button>`;
  }).join('') || '<p class="empty">해당하는 문제가 없습니다.</p>'}</div>
  <div class="foot"><button class="chip" id="today">📅 날짜별 보기</button><button class="chip" id="vocab">⭐ 단어장 (${Object.keys(saved()).length})</button></div>`;
  const open = (x) => goto(`L${x.part}/${x.date}`);
  if (prev) q.querySelector('#prevq').onclick = () => open(prev);
  if (next) q.querySelector('#nextq').onclick = () => open(next);
  q.querySelector('#topic').onchange = (e) => { nav.topic = e.target.value; drawList(); };
  q.querySelector('#todo').onclick = () => { nav.todo = !nav.todo; drawList(); };
  q.querySelector('#today').onclick = () => goto(`day/${lesson.date}`);
  q.querySelector('#vocab').onclick = () => goto('vocab');
  q.querySelectorAll('.q').forEach((b) => (b.onclick = () => goto(`L${nav.part}/${b.dataset.d}`)));
  const box = q.querySelector('.qs'), sel = box.querySelector('.sel');
  box.scrollTop = keep ?? 0;
  if (sel && (sel.offsetTop < box.scrollTop || sel.offsetTop > box.scrollTop + box.clientHeight - 60)) box.scrollTop = sel.offsetTop - 60;
}
function drawNav() { drawPicker(); drawList(); }

// 주소: #L1/2026-12-04, #day/2026-12-04, #vocab  (새로고침·뒤로 가기 가능)
let ticket = 0;
async function route() {
  const my = ++ticket;
  const [view, date] = location.hash.slice(1).split('/');
  const m = /^L([1-6])$/.exec(view);
  try {
    const known = index.some((d) => d.date === date);
    const loaded = await getJson(`data/${known ? date : lesson?.date || index[0].date}/lesson.json`);
    if (my !== ticket) return;
    lesson = loaded;
    if (view === 'vocab') { nav.date = null; vocab(); }
    else if (m || !view) {
      if (m) nav.part = +m[1];
      const target = (known && m) ? lesson.parts.find((p) => p.part === nav.part) : null;
      if (target) { nav.date = lesson.date; store.set('part', nav.part); start(target); }
      else { nav.date = null; home(); }
    } else { nav.date = null; home(); }
    drawNav();
  } catch { app.innerHTML = '<div class="center">문제를 불러오지 못했습니다.</div>'; }
}

async function boot() {
  try { index = await getJson('data/index.json'); await route(); }
  catch { app.innerHTML = '<div class="center">문제를 불러오지 못했습니다. 생성 스크립트를 먼저 실행하세요.</div>'; }
}
window.addEventListener('hashchange', route);
document.addEventListener('click', (e) => { if (nav.menu && !e.composedPath().some((n) => n.id === 'picker')) { nav.menu = false; drawPicker(); } });

function home() {
  stop();
  run = null;
  app.innerHTML = `<header><button class="btn burger" aria-label="List">☰</button><div class="t"><h1>CELPIP Listening</h1><div class="sub">${esc(lesson.date)} · Part 1~6</div></div></header><div class="bar"></div>
  <div class="center"><div class="opts"><select id="date">${index.map((d) => `<option ${d.date === lesson.date ? 'selected' : ''}>${esc(d.date)}</option>`).join('')}</select>
  <label><input type="checkbox" id="exam" ${exam ? 'checked' : ''}> 실전 모드 (1회 재생, 대본·정답 숨김)</label></div>
  <div class="list">${lesson.parts.map((p) => `<button class="item" data-p="${p.part}"><span><b>Part ${p.part}. ${esc(p.title)}</b><small>${esc(p.name)} · ${p.sections.reduce((n, x) => n + x.questions.length, 0)}문제</small></span><span class="score">${scoreOf(lesson.date, p.part) ?? ''}</span></button>`).join('')}</div></div>`;
  $('.burger').onclick = () => toggleSide(true);
  $('#date').onchange = (e) => goto(`day/${e.target.value}`);
  $('#exam').onchange = (e) => { exam = e.target.checked; store.set('exam', exam); };
  app.querySelectorAll('.item').forEach((b) => (b.onclick = () => goto(`L${b.dataset.p}/${lesson.date}`)));
}

function start(part) {
  const steps = [];
  let n = 0;
  const total = part.sections.reduce((a, s) => a + s.questions.length, 0);
  part.sections.forEach((s, si) => {
    steps.push({ type: 'audio', s, si });
    const qs = s.questions.map((q) => ({ q, n: ++n }));
    if (part.part <= 3) qs.forEach((x) => steps.push({ type: 'one', s, item: x }));
    else steps.push({ type: 'all', s, items: qs });
  });
  steps.push({ type: 'result' });
  run = { part, steps, i: 0, total, answers: {} };
  render();
}

function go(d) { run.i = Math.max(0, Math.min(run.steps.length - 1, run.i + d)); render(); }

function shell(body, timed) {
  const { part, steps, i } = run;
  app.innerHTML = `<header><button class="btn burger" aria-label="Question list">☰</button><div class="t"><h1>${esc(part.title)}</h1><div class="sub">Part ${part.part} · ${esc(part.name)} · ${esc(lesson.date)}</div></div>
  ${timed ? '<div class="timer">Time remaining: <b id="time"></b></div>' : ''}
  ${i < steps.length - 1
    ? `<button class="btn" id="back" aria-label="Back" ${exam ? 'hidden' : ''}>←</button>${steps[i].type === 'all' ? '' : '<button class="btn" id="menu" aria-label="Today">🏠</button>'}${steps[i].type === 'all' ? '<button class="btn green" id="next">☑ Answers Key</button>' : '<button class="btn primary" id="next">Next →</button>'}`
    : `<button class="btn" id="menu" aria-label="Today">🏠</button><button class="btn" id="retry">↺ Retry</button><button class="btn green" id="nextq2">${nextTarget().label} →</button>`}</header>
  <div class="bar"><i style="width:${((i + 1) / steps.length) * 100}%"></i></div>${body}`;
  const day = () => goto(`day/${lesson.date}`);
  if ($('#back')) $('#back').onclick = () => (run.i ? go(-1) : day());
  if ($('#retry')) $('#retry').onclick = () => start(run.part);
  if ($('#nextq2')) $('#nextq2').onclick = () => goto(nextTarget().hash);
  if ($('#menu')) $('#menu').onclick = day;
  $('.burger').onclick = () => toggleSide(true);
  if ($('#next')) $('#next').onclick = () => go(1);
}

const timeText = (s) => (s > 60 ? `${Math.ceil(s / 60)} minutes` : `${Math.max(0, s)} seconds`);
const ALL_MINUTES = { 4: 3, 5: 4, 6: 5 };

function countdown(sec) {
  const show = () => { const el = $('#time'); if (el) el.textContent = timeText(sec); };
  show();
  clock = setInterval(() => { sec--; show(); if (sec <= 0) { clearInterval(clock); if (exam) go(1); } }, 1000);
}

const playerHtml = (label, body, strict = exam, open = store.get('open', true)) => `<div class="card"><div class="player"><button class="play" aria-label="Play">▶</button><div class="ctl"><div class="track"><i></i></div>
  <div class="row"><span class="cur">0:00</span><span ${strict ? 'hidden' : ''}><button class="mini rw">↺10</button><button class="mini ff">10↻</button> <button class="speed">1x</button></span><span class="dur">0:00</span></div></div></div>
  ${strict ? '' : `<details class="script" ${open ? 'open' : ''}><summary>📜 ${label}</summary><div class="lines">${body}</div></details>`}</div>
  ${open === false ? '' : '<div class="note">In the official test, you can\'t rewind or replay the audio, and there\'s no transcript.</div>'}`;

const COLORS = ['#8b5cf6', '#d97706', '#0d9488'];
// 단어마다 버튼처럼 누를 수 있는 대본
const transcript = (turns, speakers) => turns.map((t, ti) => {
  const k = Math.max(0, speakers.findIndex((s) => s.name === t.speaker));
  return `<div class="turn" data-t="${ti}"><span class="face" style="--c:${COLORS[k % 3]}" title="${esc(t.speaker)}">☻</span><p>${splitWords(t.text)
    .map((w, wi) => `<span class="w" data-w="${wi}" tabindex="0">${esc(w)}</span>`).join(' ')}</p></div>`;
}).join('');

// 지금 읽는 화자와 단어를 표시한다.
function follow(root) {
  let lastT = -1, lastW = -1;
  return (t, w) => {
    if (!root || (t === lastT && w === lastW)) return;
    const turn = root.querySelector(`.turn[data-t="${t}"]`);
    root.querySelector('.turn.on')?.classList.remove('on');
    root.querySelector('.w.now')?.classList.remove('now');
    turn?.classList.add('on');
    turn?.querySelector(`.w[data-w="${w}"]`)?.classList.add('now');
    if (turn && t !== lastT && root.closest('details')?.open) {
      const a = turn.getBoundingClientRect(), b = root.getBoundingClientRect();
      if (a.top < b.top || a.bottom > b.bottom) root.scrollTop += a.top - b.top - 40;
    }
    lastT = t; lastW = w;
  };
}

// mp3가 있으면 그대로 재생, 없으면 브라우저 음성(speechSynthesis)으로 읽는다.
function makePlayer(url, section, speakers, onEnd, box = app, strict = exam) {
  const { turns } = section;
  const $ = (s) => box.querySelector(s);
  const btn = $('.play'), fill = $('.track i'), lines = $('.lines');
  const mark = follow(lines);
  const words = turns.map((t) => splitWords(t.text));
  let rate = 1, used = false, dead = false;
  const paint = (cur, dur, playing) => {
    if (dead) return;
    fill.style.width = `${dur ? Math.min(100, (cur / dur) * 100) : 0}%`;
    $('.cur').textContent = fmt(cur); $('.dur').textContent = fmt(dur || 0);
    btn.textContent = playing ? '❚❚' : '▶';
    btn.disabled = strict && (playing || used);
  };
  let api;
  if (url) {
    const a = new Audio(url);
    let times = section.times, raf;
    const getTimes = () => times || (a.duration ? (times = alignTurns(turns, a.duration)) : null);
    // 단어 시작 시간은 화자 구간 안에서 단어 길이에 비례해 추정
    const wordStart = (t, w) => {
      const [s, e] = getTimes()[t], ws = words[t].map(wordWeight);
      return s + ((e - s) * ws.slice(0, w).reduce((x, y) => x + y, 0)) / ws.reduce((x, y) => x + y, 0);
    };
    const up = () => {
      paint(a.currentTime, a.duration || 0, !a.paused);
      if (dead || !getTimes() || (!a.currentTime && a.paused)) return;
      let t = times.length - 1;
      while (t > 0 && a.currentTime < times[t][0]) t--;
      let w = words[t].length - 1;
      while (w > 0 && a.currentTime < wordStart(t, w)) w--;
      mark(t, w);
    };
    const loop = () => { up(); if (!a.paused && !dead) raf = requestAnimationFrame(loop); };
    ['timeupdate', 'loadedmetadata', 'pause'].forEach((e) => a.addEventListener(e, up));
    a.onplay = () => { cancelAnimationFrame(raf); loop(); };
    a.onended = () => { used = true; up(); onEnd?.(); };
    api = {
      toggle: () => (a.paused ? a.play().catch(() => {}) : a.pause()),
      seek: (d) => (a.currentTime = Math.max(0, a.currentTime + d)),
      rate: (r) => (a.playbackRate = r),
      pause: () => a.pause(),
      from: (t, w) => { const go = () => { a.currentTime = wordStart(t, w); a.play().catch(() => {}); }; a.duration ? go() : a.addEventListener('loadedmetadata', go, { once: true }); },
      destroy: () => { dead = true; cancelAnimationFrame(raf); a.pause(); },
      auto: () => a.play().catch(() => {}),
    };
  } else {
    const synth = window.speechSynthesis;
    const lens = turns.map((t) => Math.max(1, splitWords(t.text).length / 2.5));
    const total = lens.reduce((x, y) => x + y, 0);
    const before = (i) => lens.slice(0, i).reduce((x, y) => x + y, 0);
    let i = 0, w = 0, playing = false, gen = 0, tick;
    const up = () => paint(before(i) + (lens[i] ?? 0) * (w / (words[i]?.length || 1)), total, playing);
    const halt = () => { gen++; playing = false; clearInterval(tick); synth?.cancel(); };
    const speak = () => {
      const my = ++gen; clearInterval(tick);
      if (i >= turns.length) { i = 0; w = 0; playing = false; used = true; up(); onEnd?.(); return; }
      const first = w, rest = words[i].slice(first), text = rest.join(' ');
      const u = new SpeechSynthesisUtterance(text);
      const voices = synth.getVoices().filter((v) => v.lang.startsWith('en'));
      const k = Math.max(0, speakers.findIndex((s) => s.name === turns[i].speaker));
      u.lang = 'en-CA'; u.rate = rate;
      if (voices.length) u.voice = voices[k % voices.length];
      u.pitch = speakers[k]?.gender === 'male' ? 0.8 : 1.15;
      let exact = false, spent = 0;
      const show = () => { if (my === gen) { mark(i, w); up(); } };
      // 브라우저가 단어 위치를 알려주면 그대로, 아니면 시간으로 추정
      u.onboundary = (e) => { if (my !== gen || e.name === 'sentence') return; exact = true; w = first + text.slice(0, e.charIndex).split(' ').length - 1; show(); };
      u.onend = () => { if (my === gen) { i++; w = 0; speak(); } };
      tick = setInterval(() => {
        if (exact) return;
        spent += 0.1 * rate * 14;
        let n = 0, sum = 0;
        while (n < rest.length - 1 && (sum += wordWeight(rest[n])) <= spent) n++;
        w = first + n; show();
      }, 100);
      playing = true; synth.speak(u); show();
    };
    api = {
      toggle: () => { if (!synth) return; if (playing) { halt(); up(); } else speak(); },
      seek: (d) => { const was = playing; halt(); w = 0; i = Math.max(0, Math.min(turns.length - 1, i + Math.sign(d))); was ? speak() : up(); },
      rate: (r) => { rate = r; if (playing) { halt(); speak(); } },
      pause: () => { if (playing) { halt(); up(); } },
      from: (t, n) => { if (!synth) return; halt(); i = t; w = n; speak(); },
      destroy: () => { dead = true; halt(); },
      auto: () => synth && speak(),
    };
    paint(0, total, false);
  }
  // 화면에 플레이어가 여러 개면 하나만 재생
  const solo = () => players.forEach((p) => p !== api && p.pause());
  btn.onclick = () => { solo(); api.toggle(); };
  $('.rw').onclick = () => api.seek(-10);
  $('.ff').onclick = () => api.seek(10);
  $('.speed').onclick = (e) => { rate = { 1: 1.25, 1.25: 0.75, 0.75: 1 }[rate]; e.target.textContent = `${rate}x`; api.rate(rate); };
  const d = $('details.script');
  if (d && box === app) d.ontoggle = () => store.set('open', d.open);
  api.playFrom = (t, w) => { solo(); api.from(t, w); };
  if (lines) bindWords(lines, api.playFrom);
  players.push(api);
  return api;
}

// ---- 단어 팝업, 발음, 단어장
const saved = () => store.get('vocab', {});
function say(word) {
  const synth = window.speechSynthesis;
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(word);
  u.lang = 'en-CA'; u.rate = 0.85;
  const v = synth.getVoices().find((x) => x.lang === 'en-CA') || synth.getVoices().find((x) => x.lang.startsWith('en'));
  if (v) u.voice = v;
  synth.speak(u);
}

function closePop() {
  document.querySelector('.menu')?.remove();
  document.querySelector('.dd.open')?.classList.remove('open');
  document.querySelector('.pop')?.remove();
  document.querySelector('.w.picked')?.classList.remove('picked');
}

function openPop(el, playFrom) {
  closePop();
  players.forEach((p) => p.pause());
  const key = wordKey(el.textContent);
  if (!key) return;
  const g = run?.part.glossary;
  const meanings = g && Object.hasOwn(g, key) ? g[key] : null;
  const pop = document.createElement('div');
  pop.className = 'pop';
  pop.innerHTML = `${playFrom ? '<button class="pf">▶ Play from here</button>' : ''}<div class="def"><b>${esc(key[0].toUpperCase() + key.slice(1))}</b>
    ${meanings ? `<ol>${meanings.map((m) => `<li>${esc(m)}</li>`).join('')}</ol>` : '<p>저장된 뜻이 없습니다.</p>'}
    <a target="_blank" rel="noopener" href="https://en.dict.naver.com/#/search?query=${encodeURIComponent(key)}">네이버 사전에서 보기 ↗</a></div>
    <div class="acts"><button class="sv"></button><button class="pr">▷ Pronunciation</button></div>`;
  document.body.append(pop);
  el.classList.add('picked');
  const r = el.getBoundingClientRect();
  pop.style.left = `${Math.max(8, Math.min(r.left + scrollX, scrollX + document.documentElement.clientWidth - pop.offsetWidth - 8))}px`;
  const below = r.bottom + pop.offsetHeight + 8 < innerHeight || r.top < pop.offsetHeight + 8;
  pop.style.top = `${scrollY + (below ? r.bottom + 6 : r.top - pop.offsetHeight - 6)}px`;
  const star = pop.querySelector('.sv');
  const paintStar = () => { const on = Object.hasOwn(saved(), key); star.textContent = on ? '★ Saved' : '☆ Save'; star.classList.toggle('on', on); };
  star.onclick = () => {
    const v = saved();
    if (Object.hasOwn(v, key)) delete v[key]; else v[key] = meanings || [];
    store.set('vocab', v); paintStar(); drawList();
  };
  paintStar();
  pop.querySelector('.pr').onclick = () => say(key);
  if (playFrom) pop.querySelector('.pf').onclick = () => { closePop(); window.speechSynthesis?.cancel(); playFrom(); };
  say(key);
}

function bindWords(root, from) {
  const pick = (e) => {
    const el = e.target.closest('.w');
    if (!el) return;
    const turn = el.closest('.turn');
    openPop(el, from && turn ? () => from(+turn.dataset.t, +el.dataset.w) : null);
  };
  root.onclick = pick;
  root.onkeydown = (e) => { if (e.key === 'Enter') pick(e); };
}

document.addEventListener('click', (e) => { if (!e.target.closest('.pop, .w, .menu, .dd')) closePop(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePop(); });

function vocab() {
  stop();
  run = null;
  const list = Object.entries(saved()).sort((a, b) => a[0].localeCompare(b[0]));
  app.innerHTML = `<header><button class="btn burger" aria-label="List">☰</button><div class="t"><h1>⭐ 단어장</h1><div class="sub">${list.length}개</div></div><button class="btn" id="home">🏠</button></header><div class="bar"></div>
    <div class="center"><div class="list">${list.map(([k, m]) => `<div class="item"><span><b>${esc(k)}</b><small>${esc(m.join(', ') || '저장된 뜻 없음')}</small></span><span><button class="mini" data-say="${esc(k)}">▷ 발음</button><button class="mini" data-del="${esc(k)}">삭제</button></span></div>`).join('') || '대본에서 단어를 누르고 Save 하면 여기에 모입니다.'}</div></div>`;
  $('#home').onclick = () => goto(`day/${lesson.date}`);
  $('.burger').onclick = () => toggleSide(true);
  app.querySelectorAll('[data-say]').forEach((b) => (b.onclick = () => say(b.dataset.say)));
  app.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => { const v = saved(); delete v[b.dataset.del]; store.set('vocab', v); vocab(); drawList(); }));
}

const options = ({ q, n }, reveal) => q.options.map((o, i) => {
  const chosen = run.answers[n] === i;
  const cls = reveal ? (i === q.answerIndex ? 'good' : chosen ? 'bad' : '') : '';
  return `<label class="opt ${cls}"><input type="radio" name="q${n}" value="${i}" ${chosen ? 'checked' : ''}><span>${esc(o)}</span></label>`;
}).join('');

function bindQuestion(item) {
  const box = $(`[data-q="${item.n}"]`);
  let shown = false;
  const draw = () => {
    box.querySelector('.choices').innerHTML = options(item, shown);
    box.querySelectorAll('input').forEach((r) => (r.onchange = () => { run.answers[item.n] = +r.value; if (shown) draw(); }));
    const ex = box.querySelector('.explain'); if (ex) ex.hidden = !shown;
  };
  const b = box.querySelector('.show');
  if (b) b.onclick = () => { shown = !shown; b.textContent = shown ? '👁 Hide Answer' : '👁 Show Answer'; draw(); };
  draw();
}

const qBlock = (item, heading) => `<div class="block" data-q="${item.n}">${heading}<div class="choices"></div>
  ${exam ? '' : `<button class="btn show">👁 Show Answer</button><div class="explain" hidden><b>정답: ${esc(item.q.options[item.q.answerIndex])}</b><br>${esc(item.q.explanationKo)}</div>`}</div>`;

function render() {
  stop();
  window.scrollTo(0, 0);
  const st = run.steps[run.i], p = run.part;
  const url = st.s?.audio ? `data/${lesson.date}/${st.s.audio}` : null;
  if (st.type === 'audio') {
    const label = p.sections.length > 1 ? ` (Section ${st.si + 1} of ${p.sections.length})` : '';
    shell(`<div class="center"><h2 class="info">Listen to the ${p.speakers.length > 1 ? 'conversation' : 'report'}.${label}</h2>${playerHtml('Transcript', transcript(st.s.turns, p.speakers))}</div>`);
    makePlayer(url, st.s, p.speakers);
    const past = store.get('answers', {})[`${lesson.date}:${p.part}`];
    if (past && run.i === 0) {
      $('.center').insertAdjacentHTML('afterbegin', '<button class="chip past">📊 지난 결과 보기</button>');
      $('.past').onclick = () => { run.answers = { ...past }; run.review = true; run.i = run.steps.length - 1; render(); };
    } else players[0].auto();
  } else if (st.type === 'one') {
    const { item } = st, text = item.q.question;
    shell(`<div class="split"><div class="left"><h2 class="info">Listen to the question.</h2>${playerHtml('Question transcript', transcript([{ speaker: 'Q', text }], [{ name: 'Q' }]))}</div>
      <div class="right"><p class="qn">Question ${item.n} of ${run.total}</p><h2 class="info">Choose the best answer to each question.</h2>${qBlock(item, '')}</div></div>`, true);
    bindQuestion(item);
    makePlayer(null, { turns: [{ speaker: 'Q', text }] }, [{ name: 'Q', gender: 'female' }], () => { clearInterval(clock); countdown(30); });
    $('#time').textContent = '30 seconds';
    players[0].auto();
    if (!window.speechSynthesis) countdown(30);
  } else if (st.type === 'all') {
    shell(`<div class="drops"><h2 class="info">Choose the best way to complete each statement from the drop-down menu (⌄).</h2>
      ${st.items.map((x) => `<div class="stmt"><b>${x.n}.</b> <span>${esc(x.q.question)}</span> <button class="dd" data-n="${x.n}" aria-haspopup="listbox" aria-label="Answer for question ${x.n}"></button></div>`).join('')}</div>`, true);
    st.items.forEach(bindDrop);
    countdown(ALL_MINUTES[p.part] * 60);
  } else result();
}

// 다음 문제: 같은 Part의 다음 번호, 마지막이면 같은 날짜의 다음 Part
function nextTarget() {
  const list = allOf(run.part.part), n = list.findIndex((x) => x.date === lesson.date);
  if (list[n + 1]) return { label: 'Next question', hash: `L${run.part.part}/${list[n + 1].date}` };
  const p = lesson.parts.find((x) => x.part > run.part.part);
  return p ? { label: `Next: Part ${p.part}`, hash: `L${p.part}/${lesson.date}` } : { label: '목록으로', hash: `day/${lesson.date}` };
}

// 해설의 근거 문장이 대본 어디에 있는지 찾는다.
function findEvidence(part, own, quote) {
  const norm = (t) => splitWords(t).map(wordKey).filter(Boolean).join(' ');
  const target = quote ? norm(quote) : '';
  if (!target) return null;
  for (const si of [own, ...part.sections.keys()]) {
    for (const [t, turn] of part.sections[si].turns.entries()) {
      const words = splitWords(turn.text);
      for (let w = 0; w < words.length; w++) {
        if (`${norm(words.slice(w).join(' '))} `.startsWith(`${target} `)) return { si, t, w };
      }
    }
  }
  return null;
}

function instructionsOf(p) {
  if (p.instructions) return p.instructions;
  return p.speakers.length > 1 ? `You will hear a conversation between ${p.speakers.map((s) => s.name).join(' and ')}.` : 'You will hear a report from one speaker.';
}

function reviewCard(x) {
  const { q, n } = x, mine = run.answers[n], ok = mine === q.answerIndex;
  const row = (i, extra = '') => {
    const good = i === q.answerIndex, picked = i === mine;
    const note = q.optionNotesKo?.[i] || (good ? q.explanationKo : '');
    return `<div class="ans ${good ? 'good' : picked ? 'bad' : 'other'} ${extra}"><span class="mark">${good ? '✓' : picked ? '✕' : ''}</span><div>
      <b><span class="letter">${'ABCD'[i]}</span>${esc(q.options[i])}</b>${picked ? '<em>Your answer</em>' : ''}${note ? `<p>${esc(note)}</p>` : ''}</div></div>`;
  };
  const main = [...new Set([mine, q.answerIndex].filter((i) => i !== undefined))];
  const others = [0, 1, 2, 3].filter((i) => !main.includes(i));
  return `<details class="rq ${ok ? 'ok' : 'no'}" open data-n="${n}"><summary><span class="num">${n}</span><span>${esc(q.question)}</span></summary>
    <div class="rbody">${main.map((i) => row(i)).join('')}${others.map((i) => row(i, 'hide')).join('')}
    <button class="chip more">Show the other ${others.length} options ▾</button></div>
    <div class="rfoot"><button class="mini explain-btn">💡 Explain this to me</button>${mine === undefined ? '<span>답하지 않음</span>' : ''}</div>
    <div class="why" hidden><p>${esc(q.explanationKo)}</p>${x.at ? `<blockquote>“${esc(q.evidence)}”</blockquote><button class="chip hear">▶ 근거 부분 듣기 (Recording ${x.at.si + 1})</button>` : ''}</div></details>`;
}

function bindDrop(item) {
  const btn = $(`.dd[data-n="${item.n}"]`);
  const paint = () => {
    const a = run.answers[item.n];
    btn.innerHTML = `<i>⌄</i>${a === undefined ? '' : `<span>${esc(item.q.options[a])}</span>`}`;
    btn.classList.toggle('filled', a !== undefined);
  };
  btn.onclick = () => {
    const wasOpen = btn.classList.contains('open');
    closePop();
    if (wasOpen) return;
    const menu = document.createElement('div');
    menu.className = 'menu';
    menu.setAttribute('role', 'listbox');
    menu.innerHTML = item.q.options.map((o, i) => `<button role="option" aria-selected="${run.answers[item.n] === i}" data-i="${i}"><i></i><span>${esc(o)}</span></button>`).join('');
    document.body.append(menu);
    btn.classList.add('open');
    const r = btn.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(r.left, document.documentElement.clientWidth - menu.offsetWidth - 8)) + scrollX}px`;
    const up = r.bottom + menu.offsetHeight + 12 > innerHeight && r.top > menu.offsetHeight + 12;
    menu.style.top = `${scrollY + (up ? r.top - menu.offsetHeight - 8 : r.bottom + 8)}px`;
    menu.querySelectorAll('[data-i]').forEach((o) => (o.onclick = (e) => {
      e.stopPropagation(); run.answers[item.n] = +o.dataset.i; closePop(); paint(); btn.focus();
    }));
  };
  paint();
}

function result() {
  const part = run.part, key = `${lesson.date}:${part.part}`;
  const items = [], groups = [];
  let n = 0;
  part.sections.forEach((s, si) => {
    const from = n + 1;
    s.questions.forEach((q) => items.push({ q, n: ++n, at: findEvidence(part, si, q.evidence) }));
    groups.push({ s, from, to: n });
  });
  const right = items.filter((x) => run.answers[x.n] === x.q.answerIndex).length;
  const scores = store.get('scores', {});
  if (!run.review) {
    // 화면을 처음 볼 때 한 번만 저장
    run.before = scores[key]; run.review = true;
    scores[key] = `${right}/${run.total}`; store.set('scores', scores);
    store.set('answers', { ...store.get('answers', {}), [key]: run.answers });
  }
  const missing = items.filter((x) => run.answers[x.n] === undefined).length;
  shell(`<div class="split review"><div class="left"><h2 class="info">Instructions:</h2><p class="inst">${esc(instructionsOf(part))}</p>
    ${groups.map((g, i) => `<div class="rec" data-r="${i}"><div class="rhead"><h2 class="info">Recording ${i + 1}</h2><span>Questions ${g.from} to ${g.to}</span></div>${playerHtml('Transcript', transcript(g.s.turns, part.speakers), false, false)}</div>`).join('')}</div>
    <div class="right"><div class="scorecard"><div class="big">${right}<small>/${run.total}</small></div><div><b>${right} of ${run.total} correct</b> <span>(${Math.round((right / run.total) * 100)}%)</span>
      <p>${missing ? `${missing} unanswered` : 'Every question answered'}${run.before ? ` · 이전 기록 ${esc(run.before)}` : ''}</p></div>
      <div class="segs">${items.map((x) => `<button class="${run.answers[x.n] === x.q.answerIndex ? 'ok' : 'no'}" data-go="${x.n}" aria-label="Question ${x.n}"></button>`).join('')}</div></div>
    ${items.map(reviewCard).join('')}</div></div>`);
  const recs = groups.map((g, i) => {
    const box = $(`[data-r="${i}"]`);
    return { box, api: makePlayer(g.s.audio ? `data/${lesson.date}/${g.s.audio}` : null, g.s, part.speakers, null, box, false) };
  });
  app.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => $(`.rq[data-n="${b.dataset.go}"]`).scrollIntoView({ behavior: 'smooth', block: 'start' })));
  items.forEach((x) => {
    const card = $(`.rq[data-n="${x.n}"]`), more = card.querySelector('.more');
    more.onclick = () => {
      const open = card.classList.toggle('all');
      more.textContent = open ? 'Hide the other options ▴' : `Show the other ${card.querySelectorAll('.ans.hide').length} options ▾`;
    };
    card.querySelector('.explain-btn').onclick = () => { const w = card.querySelector('.why'); w.hidden = !w.hidden; };
    const hear = card.querySelector('.hear');
    if (hear) hear.onclick = (e) => {
      e.stopPropagation(); closePop();
      const r = recs[x.at.si];
      r.box.querySelector('details').open = true;
      r.box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      r.api.playFrom(x.at.t, x.at.w);
    };
  });
  drawList();
}

$s('#shade').onclick = () => toggleSide(false);
boot();
