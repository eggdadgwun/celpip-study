const root = document.getElementById('app');
root.innerHTML = `<aside id="side"><button class="brand" id="brand"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="10"/><path d="M9 13v6M13.7 9v14M18.4 12v8M23 14.5v3"/></svg><b>CELPIP Study</b></button><div id="picker"></div><div id="qlist"></div><div id="dock"></div></aside><div id="shade"></div><main id="main"></main>
<nav id="tabs"><button data-tab="home"><i>🏠</i><span>홈</span></button><button data-tab="list"><i>☰</i><span>문제</span></button><button data-tab="vocab"><i>⭐</i><span>단어장</span></button><button data-tab="games"><i>${gIcon('pad')}</i><span>단어 게임</span></button></nav>`;
const app = document.getElementById('main');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
let index = [], readingIndex = [], speakingIndex = [], writingIndex = [], lesson, readLesson, listenLesson, speakLesson, writeLesson, run, players = [], clock;
let exam = store.get('exam', false);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const getJson = async (u) => { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw new Error(u); return r.json(); };
// 누르면 install.js가 설치 창을 띄운다. 설치한 앱에서는 보이지 않는다.
const INSTALL_BTN = '<button type="button" class="chip installbtn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>앱 설치</button>';
const $ = (s) => app.querySelector(s);
const $s = (s) => root.querySelector(s);

function stop() { gameStop(); readerStop(true); speakStop(); writeStop(); closePop(); players.forEach((p) => p.destroy()); players = []; clearInterval(clock); window.speechSynthesis?.cancel(); }

const SKILLS = [
  { key: 'L', name: 'Listening', icon: '👂', parts: ['Problem Solving', 'Daily Life Conversation', 'Information', 'News Item', 'Discussion', 'Viewpoints'], ready: true },
  { key: 'R', name: 'Reading', icon: '📖', parts: ['Correspondence', 'Apply a Diagram', 'Information', 'Viewpoints'], ready: true },
  { key: 'W', name: 'Writing', icon: '✏️', parts: ['Writing an Email', 'Survey Questions'], ready: true },
  { key: 'S', name: 'Speaking', icon: '🎙️', parts: ['Giving Advice', 'Personal Experience', 'Describing a Scene', 'Making Predictions', 'Comparing and Persuading', 'Difficult Situation', 'Expressing Opinions', 'Unusual Situation'], ready: true },
];
const nav = { skill: store.get('skill', 'L'), part: store.get('part', 1), date: null, topic: 'All topics', todo: false, menu: false, gen: false };
const pubOf = (skill) => ({ R: readingIndex, S: speakingIndex, W: writingIndex }[skill] || index);
// 내가 만든 문제(Generation)는 공개 문제 뒤에 이어 붙는다. 번호는 공개 문제가 그대로 앞선다.
const catalogOf = (skill) => [...(customIdx[skill] || []), ...pubOf(skill)];
const dlabel = (date) => (isCustom(date) ? customTag(date) : date);
const dayHash = () => `day/${isCustom(lesson?.date) ? ([...index, ...readingIndex, ...speakingIndex, ...writingIndex].map((d) => d.date).sort().reverse()[0] || '') : lesson.date}`;
const catalog = () => catalogOf(nav.skill);
const dataDir = (skill) => ({ R: 'data/reading', S: 'data/speaking', W: 'data/writing' }[skill] || 'data');
const skillName = (skill) => SKILLS.find((k) => k.key === skill).name;
const scoreKey = (skill, date, part) => (skill === 'L' ? `${date}:${part}` : `${skill}:${date}:${part}`);
const scoreOf = (date, part, skill = nav.skill) => store.get('scores', {})[scoreKey(skill, date, part)];
// 선택한 Part의 누적 문제. 번호는 오래된 것부터 1번
const allOf = (part) => [...catalog()].reverse().flatMap((d) => d.parts.filter((p) => p.part === part).map((p) => ({ ...p, date: d.date }))).filter((x) => !globalThis.ADMIN_HIDE?.has(`${nav.skill}|${x.date}|${x.part}`)).map((x, i) => ({ ...x, no: i + 1 }));
const shownOf = () => allOf(nav.part).filter((x) => (nav.topic === 'All topics' || x.topic === nav.topic) && (!nav.todo || !scoreOf(x.date, x.part) || x.date === nav.date));

function goto(hash) { toggleSide(false); if (location.hash === `#${hash}`) route(); else location.hash = hash; }
function toggleSide(on) { root.classList.toggle('side-open', on); }

// 분야마다 마지막으로 본 Part로 간다.
const partOf = (key) => { const n = store.get('partOf', {})[key] || 1; return n <= SKILLS.find((k) => k.key === key).parts.length ? n : 1; };
function drawPicker() {
  const skill = SKILLS.find((k) => k.key === nav.skill) || SKILLS[0];
  const unit = (k) => ('SW'.includes(k) ? 'Task' : 'Part');
  const q = $s('#picker');
  q.innerHTML = `<div class="skills">${SKILLS.map((k) => `<button class="${k.key} ${k.key === skill.key ? 'on' : ''}" data-skill="${k.key}" data-p="${partOf(k.key)}" ${k.ready ? '' : 'disabled'} aria-pressed="${k.key === skill.key}"><i>${k.icon}</i><span>${k.name}</span></button>`).join('')}</div>
  <button class="current" aria-expanded="${nav.menu}"><span class="tag ${skill.key}">${unit(skill.key)} ${nav.part}</span><b>${skill.parts[nav.part - 1] || ''}</b><i>${nav.menu ? '▴' : '▾'}</i></button>
  ${nav.menu ? `<div class="mega ${skill.key}">${skill.parts.map((p, i) => `<button data-skill="${skill.key}" data-p="${i + 1}" class="${nav.part === i + 1 ? 'sel' : ''}"><span class="tag">${i + 1}</span>${p}</button>`).join('')}</div>` : ''}`;
  q.querySelector('.current').onclick = () => { nav.menu = !nav.menu; drawPicker(); };
  q.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => {
    if (b.disabled) return;
    nav.skill = b.dataset.skill; nav.part = +b.dataset.p; nav.menu = false; nav.topic = 'All topics';
    store.set('part', nav.part); store.set('skill', nav.skill);
    if (nav.gen) { goto(`gen/${nav.skill}${nav.part}`); return; }
    const last = allOf(nav.part).filter((x) => !isCustom(x.date)).at(-1) || allOf(nav.part).at(-1);
    if (last) { goto(`${nav.skill}${nav.part}/${last.date}`); toggleSide(true); }
    else { nav.date = null; drawNav(); app.innerHTML = '<div class="center">이 Part 문제가 아직 없습니다.</div>'; }
  }));
}

function drawList() {
  const all = allOf(nav.part), list = shownOf(), q = $s('#qlist');
  const done = all.filter((x) => scoreOf(x.date, x.part)).length;
  const at = list.findIndex((x) => x.date === nav.date);
  const prev = at > 0 ? list[at - 1] : null;
  const next = at >= 0 ? list[at + 1] : list[0];
  const topics = ['All topics', ...new Set(all.map((x) => x.topic).filter(Boolean))];
  const newest = pubOf(nav.skill)[0]?.date;
  const keep = q.querySelector('.qs')?.scrollTop;
  q.innerHTML = `<div class="gtabs"><button class="${nav.gen ? '' : 'on'}" id="tabq">문제</button><button class="${nav.gen ? 'on' : ''}" id="tabg">✨ Generation</button></div>
  <div class="qhead"><span><b>${done}</b> / ${all.length} done</span><span class="pn"><button id="prevq" ${prev ? '' : 'disabled'} aria-label="Prev question" title="Prev question">←</button><button id="nextq" ${next ? '' : 'disabled'} aria-label="Next question" title="Next question">→</button></span><div class="qbar"><i style="width:${all.length ? (done / all.length) * 100 : 0}%"></i></div></div>
  <div class="filters"><select id="topic">${topics.map((t) => `<option ${t === nav.topic ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><button class="chip ${nav.todo ? 'on' : ''}" id="todo">안 푼 것만</button></div>
  <div class="qs">${list.map((x) => {
    const s = scoreOf(x.date, x.part);
    return `<button class="q ${x.date === nav.date ? 'sel' : ''}" data-d="${esc(x.date)}"><span class="ck ${s ? 'done' : ''}">${s ? '✓' : x.no}</span><span class="nm"><span class="qt">${esc(x.title)}</span><small>${s ? `${x.no} · ` : ''}${esc(dlabel(x.date))}</small></span>${s ? `<span class="qsc">${esc(s)}</span>` : ''}${isCustom(x.date) ? `<span class="new my">${customTag(x.date)}</span>` : x.date === newest ? '<span class="new">NEW</span>' : ''}${globalThis.isAdmin?.() ? `<span class="adel" role="button" title="Delete" data-adel="${esc(x.date)}|${x.part}">🗑</span>` : ''}</button>`;
  }).join('') || '<p class="empty">해당하는 문제가 없습니다.</p>'}</div>
  <div class="foot"><button class="chip" id="today">📅 날짜별 보기</button><button class="chip" id="vocab">⭐ 단어장 (${Object.keys(saved()).length})</button>${GAMES_BTN}${INSTALL_BTN}</div>`;
  const open = (x) => goto(`${nav.skill}${x.part}/${x.date}`);
  if (prev) q.querySelector('#prevq').onclick = () => open(prev);
  if (next) q.querySelector('#nextq').onclick = () => open(next);
  q.querySelector('#topic').onchange = (e) => { nav.topic = e.target.value; drawList(); };
  q.querySelector('#todo').onclick = () => { nav.todo = !nav.todo; drawList(); };
  q.querySelector('#tabq').onclick = () => { const last = allOf(nav.part).filter((x) => !isCustom(x.date)).at(-1) || allOf(nav.part).at(-1); if (last) goto(`${nav.skill}${nav.part}/${last.date}`); };
  q.querySelector('#tabg').onclick = () => goto(`gen/${nav.skill}${nav.part}`);
  q.querySelector('#today').onclick = () => goto(dayHash());
  q.querySelector('#vocab').onclick = () => goto('vocab');
  q.querySelectorAll('.q').forEach((b) => (b.onclick = () => goto(`${nav.skill}${nav.part}/${b.dataset.d}`)));
  q.querySelectorAll('[data-adel]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const [d, pt] = b.dataset.adel.split('|'); adminDelete(nav.skill, d, +pt); }));
  const box = q.querySelector('.qs'), sel = box.querySelector('.sel');
  box.scrollTop = keep ?? 0;
  if (sel && (sel.offsetTop < box.scrollTop || sel.offsetTop > box.scrollTop + box.clientHeight - 60)) box.scrollTop = sel.offsetTop - 60;
}
function drawNav() { drawPicker(); drawList(); }

// 주소: #L1/2026-12-04, #day/2026-12-04, #vocab, #games  (새로고침·뒤로 가기 가능)
let ticket = 0;
async function loadLesson(skill, date) {
  if (!date || !catalogOf(skill).some((d) => d.date === date)) return null;
  if (isCustom(date)) return loadCustom(skill, date);
  return getJson(`${dataDir(skill)}/${date}/lesson.json`);
}

async function showDay(date, my) {
  const [l, r, s, w] = await Promise.all([
    listenLesson?.date === date ? listenLesson : loadLesson('L', date),
    readLesson?.date === date ? readLesson : loadLesson('R', date),
    speakLesson?.date === date ? speakLesson : loadLesson('S', date),
    writeLesson?.date === date ? writeLesson : loadLesson('W', date),
  ]);
  if (my !== ticket) return;
  if (l) listenLesson = l;
  if (r) readLesson = r;
  if (s) speakLesson = s;
  if (w) writeLesson = w;
  lesson = [listenLesson, readLesson, speakLesson, writeLesson].find((x) => x?.date === date) || null;
  nav.date = null;
  if (!lesson) { app.innerHTML = '<div class="center">이 날짜의 문제가 없습니다.</div>'; return; }
  home();
}

async function route() {
  const my = ++ticket;
  const [view, date] = location.hash.slice(1).split('/');
  root.dataset.view = ['vocab', 'games', 'day'].includes(view) ? view : 'list';
  const side = view === 'vocab' || view === 'games';   // 풀던 문제로 돌아갈 수 있는 화면
  if (!side) lastNonVocab = location.hash;
  const m = /^([LRSW])([1-8])$/.exec(view || '');
  const g = view === 'gen' && /^([LRSW])([1-8])$/.exec(date || '');
  nav.gen = !!g;
  try {
    if (!index.length && !readingIndex.length && !speakingIndex.length && !writingIndex.length) throw new Error('empty');
    if (m) {
      nav.skill = m[1]; nav.part = +m[2];
      if (nav.skill === 'R' && nav.part > 4) nav.part = 1;
      store.set('skill', nav.skill); store.set('part', nav.part); store.set('partOf', { ...store.get('partOf', {}), [nav.skill]: nav.part });
    }
    if (g) {
      nav.skill = g[1]; nav.part = Math.min(+g[2], SKILLS.find((k) => k.key === g[1]).parts.length);
      store.set('skill', nav.skill); store.set('part', nav.part);
      // 다른 Part로 옮기면 그 Part의 Generation으로 바꾸고, 입력했던 내용(그림·글·요청·개수)은 비운다.
      if (mkState.skill !== nav.skill || mkState.part !== nav.part) {
        Object.assign(mkState, { skill: nav.skill, part: nav.part, images: [], credit: '', text: '', extra: '', mode: 'asis', count: 1, error: '', pubMsg: '' });
        if (!mkState.busy) mkState.log = [];
      }
      nav.date = null; genView(); drawNav(); return;
    }
    if (side) {
      // 풀던 화면(Listening/Reading)의 진행 상태를 기억해 두었다가 돌아가면 그대로 이어 간다.
      if (run && (run.skill === 'R' || run.steps) && lesson) resume = { date: lesson.date, skill: run.skill === 'R' ? 'R' : 'L', part: run.part.part, run };
      if (!lesson) lesson = (await loadLesson('L', index[0]?.date)) || (await loadLesson('R', readingIndex[0]?.date)) || (await loadLesson('S', speakingIndex[0]?.date)) || (await loadLesson('W', writingIndex[0]?.date));
      if (my !== ticket) return;
      nav.date = null; if (view === 'games') games(); else vocab(); drawNav(); return;
    }
    if (view === 'day' && date) { await showDay(date, my); if (my === ticket) drawNav(); return; }
    const cat = catalog();
    const known = !!(m && date && cat.some((d) => d.date === date));
    const useDate = known ? date : pubOf(nav.skill)[0]?.date || cat[0]?.date;
    if (!useDate) {
      stop(); app.innerHTML = `<div class="center">${skillName(nav.skill)} 문제가 아직 없습니다.</div>`;
      drawNav(); return;
    }
    const loaded = await loadLesson(nav.skill, useDate);
    if (my !== ticket || !loaded) return;
    lesson = loaded;
    if (nav.skill === 'R') readLesson = loaded; else if (nav.skill === 'S') speakLesson = loaded; else if (nav.skill === 'W') writeLesson = loaded; else listenLesson = loaded;
    if (!known) root.dataset.view = 'day';
    if (known) {
      const target = lesson.parts.find((p) => p.part === nav.part);
      if (target) { nav.date = lesson.date; start(target); }
      else await showDay(useDate, my);
    } else await showDay(useDate, my);
    if (my === ticket) drawNav();
  } catch { app.innerHTML = '<div class="center">문제를 불러오지 못했습니다.</div>'; }
  finally { if (!side && my === ticket) resume = null; }
}

async function boot() {
  try {
    index = await getJson('data/index.json');
    try { readingIndex = await getJson('data/reading/index.json'); } catch { readingIndex = []; }
    try { speakingIndex = await getJson('data/speaking/index.json'); } catch { speakingIndex = []; }
    try { writingIndex = await getJson('data/writing/index.json'); } catch { writingIndex = []; }
    await mergeCustom();
    await route();
  } catch { app.innerHTML = '<div class="center">문제를 불러오지 못했습니다. 생성 스크립트를 먼저 실행하세요.</div>'; }
}
window.addEventListener('hashchange', route);
document.addEventListener('click', (e) => { if (nav.menu && !e.composedPath().some((n) => n.id === 'picker')) { nav.menu = false; drawPicker(); } });

function home() {
  stop();
  run = null;
  const shown = lesson.date, words = Object.keys(saved()).length;
  const dates = [...new Set([...index, ...readingIndex, ...speakingIndex, ...writingIndex].map((d) => d.date))]
    .sort((a, b) => (a === 'sample') - (b === 'sample') || (a < b ? 1 : a > b ? -1 : 0));
  const lParts = listenLesson?.date === shown ? listenLesson.parts : [];
  const rParts = readLesson?.date === shown ? readLesson.parts : [];
  const sParts = speakLesson?.date === shown ? speakLesson.parts : [];
  const wParts = writeLesson?.date === shown ? writeLesson.parts : [];
  const count = (p) => (p.speak ? `말하기 ${p.speak}초` : p.situation ? `${p.minutes}분 · ${p.minWords}–${p.maxWords} 단어` : `${p.items?.length || p.sections.reduce((n, x) => n + x.questions.length, 0)}문제`);
  const day = [['L', lParts], ['R', rParts], ['S', sParts], ['W', wParts]].flatMap(([skill, parts]) => parts.map((p) => ({ skill, p, score: scoreOf(shown, p.part, skill) })));
  const done = day.filter((x) => x.score).length, next = day.find((x) => !x.score) || day[0];
  const prog = SKILLS.map((k) => {
    const all = catalogOf(k.key).flatMap((d) => d.parts.map((p) => ({ date: d.date, part: p.part }))).filter((x) => !globalThis.ADMIN_HIDE?.has(`${k.key}|${x.date}|${x.part}`));
    return { k, all: all.length, done: all.filter((x) => scoreOf(x.date, x.part, k.key)).length, to: pubOf(k.key)[0] || catalogOf(k.key)[0] };
  });
  app.innerHTML = `<div class="dash">
  <section class="hero"><div class="hero-top"><select id="date" aria-label="Date">${dates.map((d) => `<option ${d === shown ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select>
    <label class="switch" title="제한 시간, 듣기 1회·대본 숨김"><input type="checkbox" id="exam" ${exam ? 'checked' : ''}><i></i><span>실전 모드</span></label></div>
    <div class="hero-main"><h1>${done < day.length ? `${day.length - done}개 남았어요` : '모두 풀었어요'}</h1><p>${[...new Set(day.map((x) => skillName(x.skill)))].join(' · ')}</p>
    <button class="btn pop-btn" id="gonext">${done < day.length ? '이어서 풀기 →' : '다시 보기 →'}</button></div>
    <div class="hring" style="--p:${day.length ? (done / day.length) * 100 : 0}"><span><b>${done}</b>/${day.length}</span></div></section>
  <button class="tile words" id="hvocab"><i>⭐</i><b>${words}</b><span>단어장</span></button>
  <button class="tile play-tile gamesbtn"><i>${gIcon('pad')}</i><b>단어 게임</b><span>번개 퀴즈 · 짝 맞추기 · 글자 맞추기 · 단어 시험</span></button>
  <section class="day"><h2>이 날의 문제</h2><div class="parts">${day.map(({ skill, p, score }) => `<button class="item ${skill} ${score ? 'done' : ''}" data-skill="${skill}" data-p="${p.part}"><span class="tag">${'SW'.includes(skill) ? 'Task' : 'Part'} ${p.part}</span><b>${esc(p.title)}</b><small>${esc(p.name)} · ${count(p)}</small>${score ? `<span class="score">${esc(score)}</span>` : ''}</button>`).join('')}</div></section>
  <section class="prog"><h2>분야별 진행</h2><div>${prog.map((x) => `<button class="sk ${x.k.key}" data-go="${x.to ? `${x.k.key}${x.to.parts[0].part}/${x.to.date}` : ''}" ${x.to ? '' : 'disabled'}><span class="ico ${x.k.key}">${x.k.icon}</span><b>${x.k.name}</b><small>${x.done} / ${x.all}</small><span class="qbar"><i style="width:${x.all ? (x.done / x.all) * 100 : 0}%"></i></span></button>`).join('')}</div></section>
  <div class="dash-foot">${INSTALL_BTN}</div></div>`;
  $('#hvocab').onclick = () => goto('vocab');
  $('#gonext').onclick = () => goto(`${next.skill}${next.p.part}/${shown}`);
  app.querySelectorAll('.sk').forEach((b) => (b.onclick = () => goto(b.dataset.go)));
  $('#date').onchange = (e) => goto(`day/${e.target.value}`);
  $('#exam').onchange = (e) => { exam = e.target.checked; store.set('exam', exam); };
  app.querySelectorAll('.item').forEach((b) => (b.onclick = () => goto(`${b.dataset.skill}${b.dataset.p}/${shown}`)));
}

const READ_COPY = {
  correspondence: {
    q: 'Read the message. Complete each statement from the drop-down menu.',
    reply: 'Here is a response to the message. Complete the response by filling in the blanks. Select the best choice for each blank.',
  },
  diagram: {
    reply: 'Read the diagram and the email. Fill in each blank from the diagram.',
    q: 'Choose the best option.',
  },
  information: {
    left: 'Read the following passage.',
    q: 'Decide which paragraph, (A) to (D), has the information given in each statement below. Select (E) if the information is not given in any of the paragraphs.',
  },
  viewpoints: {
    q: 'Using the drop-down menu, choose the best way to answer each question.',
    reply: 'The following is a comment by a reader. Complete the comment by choosing the best option to fill in each blank.',
  },
};

const rdBtn = (t) => `<button class="rd" data-rd="${esc(t)}" aria-label="Read aloud" title="소리 내어 읽기">▷</button>`;
function wordify(text) {
  return String(text).split(/(\s+)/).map((w) => (/\s/.test(w) || !w ? esc(w) : `<span class="w" tabindex="0">${esc(w)}</span>`)).join('');
}
function segmentsHtml(segments, plain = false) {
  return (segments || []).map((s) => (s.blank
    ? (plain ? '<span class="blank">______</span>' : `<button class="dd" data-n="${s.blank}" aria-haspopup="listbox" aria-label="Blank ${s.blank}"></button>`)
    : wordify(s.text))).join('');
}
// ---- Reading 읽어 주기: Gemini 음성으로 자연스럽게, 일시정지·문단 이동·10초 이동·위치 바 ----
const rdCache = new Map();
let rd = null;   // { key, a, starts, end, cur }
const readerUnits = (p) => (p.layout === 'diagram' ? (p.passage.diagram?.blocks || []).map((b) => [b.title, ...(b.lines || [])].join('. ')) : (p.passage.paragraphs || []).map((x) => (typeof x === 'string' ? x : x.text))).filter(Boolean);
const ruBtn = (i) => `<button class="rd ru" data-ru="${i}" aria-label="Read from here" title="여기부터 읽기">▷</button>`;
const rdKey = () => `${lesson.date}|${run.part.part}|${store.get('rdVoice', 'Kore')}`;
const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function readerBar(p) {
  if (exam || !readerUnits(p).length) return '';
  const v = store.get('rdVoice', 'Kore');
  return `<div class="rbar" id="rbar"><button class="btn primary" id="rplay">▶ 읽어 주기</button><button class="mini" id="rprev" aria-label="Previous paragraph" title="이전 문단">⏮</button><button class="mini" id="rnext" aria-label="Next paragraph" title="다음 문단">⏭</button><button class="mini" id="rrw">↺10</button><button class="mini" id="rff">10↻</button>
    <input type="range" id="rseek" min="0" max="0" step="0.1" value="0" aria-label="Position"><span id="rtime">0:00</span>
    <select id="rrate" aria-label="Speed">${[[0.8, '0.8x'], [1, '1x'], [1.15, '1.15x']].map(([r, l]) => `<option value="${r}" ${r === store.get('rdRate', 1) ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <select id="rvoice" aria-label="Voice">${[['Kore', '여성 Kore'], ['Aoede', '여성 Aoede'], ['Puck', '남성 Puck'], ['Charon', '남성 Charon']].map(([x, l]) => `<option value="${x}" ${x === v ? 'selected' : ''}>${l}</option>`).join('')}</select><span id="rmsg"></span></div>`;
}
function readerMark(i) {
  document.querySelectorAll('.left [data-u].ru-on').forEach((e) => e.classList.remove('ru-on'));
  const el = document.querySelector(`.left [data-u="${i}"]`);
  if (el) { el.classList.add('ru-on'); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
}
function readerPaint() {
  const b = $('#rplay'); if (!b) return;
  const a = rd?.a, playing = a && !a.paused;
  b.textContent = playing ? '❚❚ 일시정지' : a && a.currentTime > 0.1 && !a.ended ? '▶ 이어 읽기' : '▶ 읽어 주기';
  const sk = $('#rseek');
  if (a && rd.end) { sk.max = rd.end; sk.value = a.currentTime; $('#rtime').textContent = `${fmtT(a.currentTime)} / ${fmtT(rd.end)}`; }
}
function readerStop(destroy) {
  if (rd?.a) { rd.a.pause(); if (destroy) { rd.a.onended = rd.a.ontimeupdate = null; rd = null; } }
  document.querySelectorAll('.ru-on').forEach((e) => e.classList.remove('ru-on'));
  if (!destroy) readerPaint();
}
async function readerEnsure(retry) {
  const key = rdKey();
  if (rd && rd.key === key) return rd;
  readerStop(true);
  let c = rdCache.get(key);
  if (!c) {
    if (!store.get('geminiKey', '')) { askKey(retry); return null; }
    const units = readerUnits(run.part), msg = $('#rmsg');
    if (msg) msg.textContent = '음성 만드는 중… (몇 초~1분)';
    try {
      const buf = await mkTts([{ speaker: 'Narrator', text: `Read the following text aloud in a natural, clear, steady voice, like a calm narrator. Pause naturally between sentences and a little longer between paragraphs:\n\n${units.join('\n\n')}` }], [{ name: 'Narrator', voice: store.get('rdVoice', 'Kore') }]);
      const url = URL.createObjectURL(wavOf(pcmOf(buf)));
      const info = await audioInfo(url);
      const words = units.map((u) => splitWords(u)), flat = words.flat(), end = info.lastSound + 0.1;
      let last = -1; const paraEnds = new Set(words.map((w) => (last += w.length)));
      const times = alignWords(flat, 0, end, info.sil, paraEnds);
      let at = 0; const starts = words.map((w) => { const t = times[at] ?? 0; at += w.length; return t; });
      c = { url, starts, end }; rdCache.set(key, c);
    } catch (e) { if (msg) msg.textContent = `음성을 만들지 못했습니다. ${e.message || ''}`; return null; }
    if (key !== rdKey()) return null;   // 만드는 동안 다른 Part로 옮겼다면 버린다.
  }
  const a = new Audio(c.url); a.playbackRate = store.get('rdRate', 1);
  rd = { key, a, starts: c.starts, end: c.end, cur: -1 };
  const sync = () => { if (rd?.a !== a) return; let i = rd.starts.length - 1; while (i > 0 && a.currentTime < rd.starts[i] - 0.05) i--; if (i !== rd.cur) { rd.cur = i; readerMark(i); } };
  // timeupdate는 1초에 4번 정도만 오므로, 재생 중에는 화면을 그릴 때마다 문단 표시를 맞춘다.
  let raf; const loop = () => { sync(); if (rd?.a === a && !a.paused) raf = requestAnimationFrame(loop); };
  a.ontimeupdate = () => { sync(); readerPaint(); };
  a.onended = () => { readerPaint(); document.querySelectorAll('.ru-on').forEach((e) => e.classList.remove('ru-on')); };
  a.onpause = readerPaint;
  a.onplay = () => { readerPaint(); cancelAnimationFrame(raf); loop(); };
  const msg = $('#rmsg'); if (msg) msg.textContent = '';
  return rd;
}
async function readerPlayFrom(i) {
  const r = await readerEnsure(() => readerPlayFrom(i)); if (!r) return;
  if (i != null) r.a.currentTime = r.starts[i] ?? 0;
  await r.a.play().catch(() => {});
}
function readerBind() {
  const bar = $('#rbar'); if (!bar) return;
  if (rd && rd.key !== rdKey()) readerStop(true);
  readerPaint(); if (rd && rd.cur >= 0) readerMark(rd.cur);
  $('#rplay').onclick = async () => { if (rd?.a && !rd.a.paused) rd.a.pause(); else if (rd?.a && rd.key === rdKey()) { if (rd.a.ended) rd.a.currentTime = 0; await rd.a.play(); } else readerPlayFrom(0); };
  const go = async (d) => { const r = await readerEnsure(() => go(d)); if (!r) return; const t = r.a.currentTime, cur = Math.max(0, r.cur); r.a.currentTime = d < 0 ? (t - r.starts[cur] > 2 || cur === 0 ? r.starts[cur] : r.starts[cur - 1]) : (r.starts[cur + 1] ?? r.end); if (r.a.paused) r.a.play().catch(() => {}); };
  $('#rprev').onclick = () => go(-1); $('#rnext').onclick = () => go(1);
  $('#rrw').onclick = () => rd && (rd.a.currentTime = Math.max(0, rd.a.currentTime - 10));
  $('#rff').onclick = () => rd && (rd.a.currentTime = Math.min(rd.end, rd.a.currentTime + 10));
  $('#rseek').oninput = (e) => { if (rd) rd.a.currentTime = +e.target.value; };
  $('#rrate').onchange = (e) => { store.set('rdRate', +e.target.value); if (rd) rd.a.playbackRate = +e.target.value; };
  $('#rvoice').onchange = (e) => { store.set('rdVoice', e.target.value); readerStop(true); readerPaint(); };
  app.querySelectorAll('[data-ru]').forEach((b) => (b.onclick = () => readerPlayFrom(+b.dataset.ru)));
}
function parasHtml(paragraphs) {
  return `<div class="doc">${(paragraphs || []).map((p, i) => (typeof p === 'string'
    ? `<p data-u="${i}">${ruBtn(i)}${wordify(p)}</p>`
    : `<p data-u="${i}">${ruBtn(i)}<b class="plabel">${esc(p.label)}.</b> ${wordify(p.text)}</p>`)).join('')}</div>`;
}
function diagramHtml(d) {
  const kind = d.kind ? ` kind-${esc(d.kind)}` : '';
  return `<article class="flyer${kind}"><h2>${esc(d.title)}</h2>${d.subtitle ? `<p class="tagline">${esc(d.subtitle)}</p>` : ''}
    <div class="flyer-grid">${(d.blocks || []).map((b, bi) => `<section class="biz" data-u="${bi}">${b.img ? `<img class="bimg" alt="" loading="lazy" src="data/reading/${esc(lesson.date)}/${esc(b.img)}">` : ''}${b.badge ? `<span class="badge">${esc(b.badge)}</span>` : ''}<h3>${ruBtn(bi)}${esc(b.title)}</h3>${(b.lines || []).map((l) => `<p>${wordify(l)}</p>`).join('')}</section>`).join('')}</div>
    ${(d.blocks || []).some((b) => b.img) ? aiCredit(`Pictures: ${AI_IMG_CREDIT}`) : ''}${d.note ? `<p class="fine">${wordify(d.note)}</p>` : ''}</article>`;
}
function stmtHtml(q) {
  return `<div class="stmt"><b>${q.n}.</b> <span>${esc(q.question)}</span> <button class="dd" data-n="${q.n}" aria-haspopup="listbox" aria-label="Answer ${q.n}"></button></div>`;
}
function leftHtml(p, review) {
  if (p.layout === 'diagram') return `<div class="left">${readerBar(p)}${diagramHtml(p.passage.diagram)}${review ? `<div class="doc mail">${segmentsHtml(p.passage.segments, true)}</div>` : ''}</div>`;
  const head = p.layout === 'information'
    ? `<h2 class="info">${esc(READ_COPY.information.left)}</h2>`
    : (p.passage.heading ? `<h2 class="dochead">${esc(p.passage.heading)}</h2>` : '');
  return `<div class="left">${readerBar(p)}${head}${parasHtml(p.passage.paragraphs)}</div>`;
}
function rightHtml(p) {
  const c = READ_COPY[p.layout];
  if (p.layout === 'information') {
    return `<h2 class="info">${esc(c.q)}</h2>${p.items.map((q) => `<div class="stmt paraq"><b>${q.n}.</b> <button class="dd" data-n="${q.n}" aria-haspopup="listbox" aria-label="Paragraph for ${q.n}"></button><span>${esc(q.question)}</span></div>`).join('')}`;
  }
  const qs = p.items.filter((i) => i.role === 'q').map(stmtHtml).join('');
  const reply = p.passage.segments?.length ? `<div class="replybox"><h2 class="info">${esc(c.reply)}</h2><p class="reply">${segmentsHtml(p.passage.segments)}</p></div>` : '';
  return p.layout === 'diagram' ? `${reply}<h2 class="info">${esc(c.q)}</h2>${qs}` : `<h2 class="info">${esc(c.q)}</h2>${qs}${reply}`;
}
function renderReading() {
  const p = run.part;
  shell(`<div class="split read">${leftHtml(p)}<div class="right">${rightHtml(p)}</div></div>`, true);
  p.items.forEach((q) => bindDrop({ q, n: q.n }));
  app.querySelectorAll('.doc, .reply, .flyer').forEach((el) => bindWords(el));
  readerBind();
  countdown((p.minutes || 10) * 60);
  const past = store.get('answers', {})[`R:${lesson.date}:${p.part}`];
  if (past) {
    $('.right').insertAdjacentHTML('afterbegin', '<button class="chip past">📊 지난 결과 보기</button>');
    $('.past').onclick = () => { run.answers = { ...past }; run.review = true; run.i = run.steps.length - 1; render(); };
  }
}
function highlightQuote(quote) {
  const keys = splitWords(quote).map(wordKey).filter(Boolean);
  if (!keys.length) return;
  const nodes = [...app.querySelectorAll('.left .w')];
  const got = nodes.map((n) => wordKey(n.textContent));
  nodes.forEach((n) => n.classList.remove('ev'));
  for (let i = 0; i <= got.length - keys.length; i++) {
    if (!keys.every((k, j) => got[i + j] === k)) continue;
    for (let j = 0; j < keys.length; j++) nodes[i + j].classList.add('ev');
    nodes[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
}
function resultReading() {
  const part = run.part, key = `R:${lesson.date}:${part.part}`;
  const items = part.items.map((q) => ({ q, n: q.n }));
  const right = items.filter((x) => run.answers[x.n] === x.q.answerIndex).length;
  const scores = store.get('scores', {});
  if (!run.review) {
    run.before = scores[key]; run.review = true;
    scores[key] = `${right}/${run.total}`; store.set('scores', scores);
    store.set('answers', { ...store.get('answers', {}), [key]: run.answers });
  }
  const missing = items.filter((x) => run.answers[x.n] === undefined).length;
  shell(`<div class="split review read">${leftHtml(part, true)}
    <div class="right"><div class="scorecard"><div class="big">${right}<small>/${run.total}</small></div><div><b>${right} of ${run.total} correct</b> <span>(${Math.round((right / run.total) * 100)}%)</span>
      <p>${missing ? `${missing} unanswered` : 'Every question answered'}${run.before ? ` · 이전 기록 ${esc(run.before)}` : ''}</p></div>
      <div class="segs">${items.map((x) => `<button class="${run.answers[x.n] === x.q.answerIndex ? 'ok' : 'no'}" data-go="${x.n}" aria-label="Question ${x.n}"></button>`).join('')}</div></div>
    ${summaryCardHtml()}
    ${items.map(reviewCard).join('')}</div></div>`);
  bindSummary();
  readerBind();
  app.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => $(`.rq[data-n="${b.dataset.go}"]`).scrollIntoView({ behavior: 'smooth', block: 'start' })));
  items.forEach((x) => {
    const card = $(`.rq[data-n="${x.n}"]`), more = card.querySelector('.more');
    if (more) more.onclick = () => { const open = card.classList.toggle('all'); more.textContent = open ? 'Hide the other options ▴' : `Show the other ${card.querySelectorAll('.ans.hide').length} options ▾`; };
    card.querySelector('.explain-btn').onclick = () => { const w = card.querySelector('.why'); w.hidden = !w.hidden; };
    const ev = card.querySelector('.show-ev');
    if (ev) ev.onclick = (e) => { e.stopPropagation(); highlightQuote(x.q.evidence); };
  });
  app.querySelectorAll('.doc, .flyer').forEach((el) => bindWords(el));
  drawList();
}

function start(part) {
  if (nav.skill === 'S') { speakStart(part); return; }
  if (nav.skill === 'W') { writeStart(part); return; }
  const back = resume; resume = null;
  if (back && back.date === lesson.date && back.skill === (nav.skill === 'R' ? 'R' : 'L') && back.part === part.part) { run = back.run; render(); return; }
  if (nav.skill === 'R') {
    run = { skill: 'R', part, steps: [{ type: 'read' }, { type: 'result' }], i: 0, total: part.items.length, answers: {} };
    render();
    return;
  }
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
  const keyStep = steps[i].type === 'all' || steps[i].type === 'read';
  app.innerHTML = `<header><button class="btn burger" aria-label="Question list">☰</button><div class="t"><h1>${esc(part.title)}</h1><div class="sub">Part ${part.part} · ${esc(part.name)} · ${esc(dlabel(lesson.date))}${part.level ? ` · ${esc(part.level)}` : ''}</div></div>
  ${timed ? '<div class="timer">Time remaining: <b id="time"></b></div>' : ''}
  ${i < steps.length - 1
    ? `<button class="btn" id="back" aria-label="Back" ${exam ? 'hidden' : ''}>←</button>${keyStep ? '' : '<button class="btn" id="menu" aria-label="Today">🏠</button>'}${keyStep ? '<button class="btn green" id="next">☑ Answers Key</button>' : '<button class="btn primary" id="next">Next →</button>'}`
    : `<button class="btn" id="menu" aria-label="Today">🏠</button><button class="btn" id="retry">↺ Retry</button><button class="btn green" id="nextq2">${nextTarget().label} →</button>`}</header>
  <div class="bar"><i style="width:${((i + 1) / steps.length) * 100}%"></i></div>${body}`;
  const day = () => goto(dayHash());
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

const playerHtml = (label, body, strict = exam, open = false) => `<div class="card"><div class="player"><button class="play" aria-label="Play">▶</button><div class="ctl"><div class="track"><i></i></div>
  <div class="row"><span class="cur">0:00</span><span ${strict ? 'hidden' : ''}><button class="mini rw">↺10</button><button class="mini ff">10↻</button> <button class="speed">1x</button></span><span class="dur">0:00</span></div></div></div>
  ${strict ? '' : `<details class="script" ${open ? 'open' : ''}><summary>📜 ${label}</summary><div class="lines">${body}</div></details>`}</div>
  ${open === false ? '' : '<div class="note">In the official test, you can\'t rewind or replay the audio, and there\'s no transcript.</div>'}`;

const COLORS = ['#4f6ef7', '#d9622b', '#0f8a72'];
// 세 사람 토론(Part 5)의 사진: 사람마다 이름표를 붙이고, 말하는 사람의 이름표에는 소리 막대가 움직인다.
const AI_IMG_CREDIT = 'AI-generated image: FLUX.1 [schnell] (Black Forest Labs) via Cloudflare Workers AI';
const aiCredit = (t = AI_IMG_CREDIT) => `<p class="credit">${esc(t)}</p>`;
const stageHtml = (p) => (p.stage ? `<div class="stage5"><img alt="Three people at a meeting table" src="data/${esc(lesson.date)}/${esc(p.stage.image)}">${p.stage.people.map((x) => `<div class="tag" data-sp="${esc(x.speaker)}" style="left:${x.x * 100}%;top:${x.y * 100}%"><i class="dot"></i><b>${esc(x.speaker)}</b><span class="bars"><i></i><i></i><i></i></span></div>`).join('')}</div>${aiCredit()}` : '');
// 단어마다 버튼처럼 누를 수 있는 대본
const transcript = (turns, speakers) => turns.map((t, ti) => {
  const k = Math.max(0, speakers.findIndex((s) => s.name === t.speaker));
  return `<div class="turn" data-t="${ti}"><span class="face" style="--c:${COLORS[k % 3]}" title="${esc(t.speaker)}">${esc(String(t.speaker || '?').trim()[0] || '?')}</span><p>${splitWords(t.text)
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


// 오디오를 한 번 디코딩해 쉼(무음) 구간을 찾는다. (단어 표시 위치를 맞추는 데 쓴다)
const audioInfos = new Map();
function audioInfo(url) {
  if (!audioInfos.has(url)) {
    audioInfos.set(url, (async () => {
      const buf = await (await fetch(url)).arrayBuffer();
      const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
      const dec = await new Promise((ok, no) => { const p = ctx.decodeAudioData(buf, ok, no); p?.then?.(ok, no); });
      return findSilences(dec.getChannelData(0), dec.sampleRate);
    })().catch((e) => { audioInfos.delete(url); throw e; }));
  }
  return audioInfos.get(url);
}

// 브라우저 음성이 1초에 읽는 wordWeight 양(1배속). 처음 값은 실제 음성에서 잰 평균이고, 한 번 읽을 때마다 걸린 시간으로 보정한다.
const synthPace = () => store.get('synthPace', 22);
function learnPace(weight, sec, rate) {
  if (sec < 2) return;   // 너무 짧으면 오차가 크다.
  const v = weight / sec / rate;
  if (v > 8 && v < 50) store.set('synthPace', Math.round((synthPace() * 0.4 + v * 0.6) * 10) / 10);
}

// mp3가 있으면 그대로 재생, 없으면 브라우저 음성(speechSynthesis)으로 읽는다.
function makePlayer(url, section, speakers, onEnd, box = app, strict = exam) {
  const { turns } = section;
  const $ = (s) => box.querySelector(s);
  const btn = $('.play'), fill = $('.track i'), lines = $('.lines');
  const mark0 = follow(lines), stage = $('.stage5');
  let curSpeaker = null, speaking = false;
  const showTags = () => stage?.querySelectorAll('.tag').forEach((el) => el.classList.toggle('on', speaking && el.dataset.sp === curSpeaker));
  const mark = (t, w) => { mark0(t, w); const sp = turns[t]?.speaker; if (sp !== curSpeaker) { curSpeaker = sp; showTags(); } };
  const words = turns.map((t) => splitWords(t.text));
  let rate = 1, used = false, dead = false;
  const paint = (cur, dur, playing) => {
    if (dead) return;
    if (speaking !== playing) { speaking = playing; showTags(); }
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
    // 단어 시작 시간: 화자 구간 안에서 단어 길이에 비례해 추정하되, 문장부호 자리의 실제 쉼(무음)을 찾아 맞춘다.
    let info = null, starts = [];
    audioInfo(url).then((r) => { info = r; starts = []; }).catch(() => {});
    const wordStart = (t, w) => {
      if (!starts[t]) {
        const [s, e0] = getTimes()[t], last = t === times.length - 1;
        const e = last && info ? Math.max(s + 0.5, Math.min(e0, info.lastSound + 0.05)) : e0;
        starts[t] = alignWords(words[t], s, e, info ? info.sil.filter((x) => x[0] >= s - 0.05 && x[1] <= e + 0.05) : []);
      }
      return starts[t][w];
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
      seekTo: (f) => { if (a.duration) a.currentTime = f * a.duration; },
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
      let exact = false, began = 0;
      const pace = synthPace(), uRate = rate;
      u.onstart = () => { began = performance.now(); };
      const show = () => { if (my === gen) { mark(i, w); up(); } };
      // 브라우저가 단어 위치를 알려주면 그대로, 아니면 시간으로 추정
      u.onboundary = (e) => { if (my !== gen || e.name === 'sentence') return; exact = true; w = first + text.slice(0, e.charIndex).split(' ').length - 1; show(); };
      u.onend = () => { if (my === gen) { if (began) learnPace(rest.reduce((n, x) => n + wordWeight(x), 0), (performance.now() - began) / 1000, uRate); i++; w = 0; speak(); } };
      tick = setInterval(() => {
        if (exact || !began) return;   // 소리가 실제로 시작된 뒤부터 센다.
        const spent = ((performance.now() - began) / 1000) * uRate * pace;
        let n = 0, sum = 0;
        while (n < rest.length - 1 && (sum += wordWeight(rest[n])) <= spent) n++;
        w = first + n; show();
      }, 100);
      playing = true; synth.speak(u); show();
    };
    api = {
      toggle: () => { if (!synth) return; if (playing) { halt(); up(); } else speak(); },
      seek: (d) => { const was = playing; halt(); w = 0; i = Math.max(0, Math.min(turns.length - 1, i + Math.sign(d))); was ? speak() : up(); },
      seekTo: (f) => { const was = playing; halt(); let acc = 0, n = 0; while (n < turns.length - 1 && acc + lens[n] <= f * total) acc += lens[n++]; i = n; w = 0; was ? speak() : up(); },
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
  // 진행 막대를 누르거나 끌어서 원하는 위치로 이동 (실제 시험 모드에서는 막음)
  const track = $('.track');
  if (track && !strict) {
    const at = (e) => { const r = track.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
    track.setAttribute('role', 'slider'); track.tabIndex = 0; track.setAttribute('aria-label', 'Audio position');
    track.onpointerdown = (e) => { e.preventDefault(); solo?.(); track.setPointerCapture(e.pointerId); api.seekTo(at(e)); track.onpointermove = (ev) => api.seekTo(at(ev)); };
    track.onpointerup = track.onpointercancel = () => { track.onpointermove = null; };
    track.onkeydown = (e) => { if (e.key === 'ArrowLeft') { api.seek(-5); e.preventDefault(); } else if (e.key === 'ArrowRight') { api.seek(5); e.preventDefault(); } };
  }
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
// 단어장 항목: 예전에는 뜻 배열이었고, 지금은 { m: 뜻, ctx: 나온 문장, ex: 예문, pos, note }. 둘 다 읽는다.
// 단어장 항목: 예전에는 뜻 배열 → { m, ctx, ex, pos, note } → 지금은 상세 형식(ipa, pron, core, nuance, pat, cmp)까지. 모두 읽는다.
const vEntry = (v) => {
  const o = Array.isArray(v) ? { m: v } : v || {};
  return { m: o.m || [], ex: o.ex || [], ctx: o.ctx || '', pos: o.pos || '', note: o.note || '', ipa: o.ipa || '', pron: o.pron || '', core: o.core || '', nuance: o.nuance || '', pat: o.pat || [], cmp: o.cmp || [], syn: o.syn || [], ant: o.ant || [], ver: o.ver || 0 };
};
function sentenceOf(el, key) {
  const box = el.closest('.turn') || el.closest('p, li') || el.parentElement;
  const text = unicon(box?.textContent || '').replace(/▷/g, '').replace(/\s+/g, ' ').trim();
  const sents = text.split(/(?<=[.?!])\s+/);
  return sents.find((s) => wordKey(s).includes(key) || splitWords(s).map(wordKey).includes(key)) || '';
}
const exS = { type: 'ARRAY', items: { type: 'OBJECT', properties: { en: { type: 'STRING' }, ko: { type: 'STRING' } }, required: ['en', 'ko'] } };
const relS = { type: 'OBJECT', properties: { word: { type: 'STRING' }, ipa: { type: 'STRING' }, pronKo: { type: 'STRING' }, meaningKo: { type: 'STRING' }, example: { type: 'OBJECT', properties: { en: { type: 'STRING' }, ko: { type: 'STRING' } }, required: ['en', 'ko'] } }, required: ['word', 'ipa', 'pronKo', 'meaningKo', 'example'] };
const vSchema = { type: 'OBJECT', properties: { entries: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
  word: { type: 'STRING' }, pos: { type: 'STRING' }, ipa: { type: 'STRING' }, pronKo: { type: 'STRING' }, coreKo: { type: 'STRING' }, nuanceKo: { type: 'STRING' },
  patterns: { type: 'ARRAY', items: { type: 'OBJECT', properties: { pattern: { type: 'STRING' }, meaningKo: { type: 'STRING' }, examples: exS }, required: ['pattern', 'meaningKo', 'examples'] } },
  compare: { type: 'ARRAY', items: { type: 'OBJECT', properties: { word: { type: 'STRING' }, noteKo: { type: 'STRING' } }, required: ['word', 'noteKo'] } },
  synonyms: { type: 'ARRAY', items: relS }, antonyms: { type: 'ARRAY', items: relS },
}, required: ['word', 'pos', 'ipa', 'pronKo', 'coreKo', 'nuanceKo', 'patterns', 'compare', 'synonyms', 'antonyms'] } } }, required: ['entries'] };
const vPrompt = (batch) => `당신은 한국인 CELPIP 수험생(캐나다 거주 IT 엔지니어)을 가르치는 영어 선생님입니다. 아래 단어(또는 표현)마다 단어장 설명을 만들어 주세요.
- pos: 품사를 한국어로(명사, 동사, 형용사, 부사, 구동사, 표현 등).
- ipa: 미국/캐나다 발음의 IPA를 슬래시 없이 대괄호 안 내용만 (예: dɪˈpraɪv). pronKo: 한글 발음 표기 (예: 디프라이브).
- coreKo: 핵심 뜻. 한국어로 한 줄, 필요하면 비슷한 뜻을 쉼표로 (예: (필수적이거나 중요한 것을) 빼앗다, 박탈하다).
- nuanceKo: 뉘앙스. 한국어 1~2문장. 비슷한 말과 무엇이 다른지, 어떤 느낌·격식·상황에서 쓰는지.
- patterns: 핵심 문법 패턴·쓰임 1~3개. 반드시 짝으로 쓰는 전치사/구조가 있으면 그것을 먼저 (예: "deprive A of B", "be deprived of B (수동태)"). 없으면 자주 쓰는 collocation. pattern: 패턴, meaningKo: 한국어 뜻, examples: 그 패턴을 쓴 자연스러운 캐나다 영어 예문 정확히 2개(일상·직장·IT·CELPIP 말하기/쓰기에서 쓸 만한 상황, 8~20단어)와 자연스러운 한국어 번역.
- compare: 헷갈리기 쉬운 비슷한 단어·표현 2~3개. word: 영어(필요하면 패턴 포함, 예: "strip A of B"), noteKo: 이 단어와의 뉘앙스 차이와 예시를 한국어 한 줄로.
- synonyms: 동의어 2~3개 (같은 뜻으로 바꿔 쓸 수 있는 단어·표현, CELPIP 9-10에서 쓸 만한 것). antonyms: 반의어 1~3개 (반대 뜻이 분명하지 않은 단어는 빈 배열 허용). 각 항목: word(영어), ipa(대괄호 안 IPA), pronKo(한글 발음), meaningKo(뜻과 이 단어와의 뉘앙스 차이를 한국어 한 줄), example(그 단어를 쓴 자연스러운 캐나다 영어 예문 1개 + 한국어 번역).
- word는 목록에 있는 그대로 돌려주세요. "참고문장"은 뜻을 정하는 용도이며 예문에 그대로 베끼지 마세요.
${JSON.stringify(batch.map(([w, ctx, m]) => ({ word: w, 저장한뜻: m || '', 참고문장: ctx || '' })))}`;
// 상세 설명이 없는 단어를 Gemini로 채운다. (본인 키 사용, 결과는 단어장에 저장)
const rel = (arr, n) => (arr || []).filter((x) => x?.word && x.example?.en).slice(0, n).map((x) => ({ word: String(x.word), ipa: String(x.ipa || '').replace(/^\/|\/$|^\[|\]$/g, ''), pron: String(x.pronKo || ''), m: String(x.meaningKo || ''), ex: { en: String(x.example.en), ko: String(x.example.ko || '') } }));
async function fillExamples(keys, onStep) {
  const N = 4;
  for (let i = 0; i < keys.length; i += N) {
    const batch = keys.slice(i, i + N).map((k) => { const e = vEntry(saved()[k]); return [k, e.ctx, e.m.join(', ')]; });
    onStep?.(Math.min(i + N, keys.length), keys.length);
    const r = await mkJson({ contents: [{ role: 'user', parts: [{ text: vPrompt(batch) }] }], generationConfig: { responseMimeType: 'application/json', responseSchema: vSchema, temperature: 0.6 } });
    const v = saved();
    for (const e of r?.entries || []) {
      const k = wordKey(String(e.word || ''));
      const pat = (e.patterns || []).filter((x) => x?.pattern && x.examples?.length).slice(0, 3).map((x) => ({ pattern: String(x.pattern), meaningKo: String(x.meaningKo || ''), examples: x.examples.slice(0, 3) }));
      if (!Object.hasOwn(v, k) || !pat.length) continue;
      v[k] = { ...vEntry(v[k]), pos: e.pos || '', ipa: String(e.ipa || '').replace(/^\/|\/$|^\[|\]$/g, ''), pron: e.pronKo || '', core: e.coreKo || '', nuance: e.nuanceKo || '', pat,
        cmp: (e.compare || []).filter((x) => x?.word).slice(0, 4).map((x) => ({ word: String(x.word), noteKo: String(x.noteKo || '') })), ex: [], note: '', ver: 2,
        syn: rel(e.synonyms, 3), ant: rel(e.antonyms, 3) };
    }
    store.set('vocab', v);
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-rd]');
  if (b) { e.preventDefault(); e.stopPropagation(); players.forEach((p) => p.pause?.()); say(b.dataset.rd); }
}, true);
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
    if (Object.hasOwn(v, key)) delete v[key];
    else { v[key] = { m: meanings || [], ctx: sentenceOf(el, key), ex: [] }; if (store.get('geminiKey', '')) fillExamples([key]).catch(() => {}); }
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

let lastNonVocab = '', resume = null;
// ---- 단어장 Story: 저장한 단어만으로 이야기를 만들고, 자연스럽게 읽어 준다 ----
let storyView = { cur: null, busy: false, err: '', len: 250, topic: '', ko: false, idx: 0, playing: false, rate: 0.95 };
let sTok = 0;
const storyStore = () => store.get('stories', []);
const sentencesOf = (t) => String(t).match(/[^.?!]+[.?!]*["”')]*/g)?.map((s) => s.trim()).filter(Boolean) || [];
const storySchema = { type: 'OBJECT', properties: { title: { type: 'STRING' }, titleKo: { type: 'STRING' },
  paragraphs: { type: 'ARRAY', items: { type: 'OBJECT', properties: { text: { type: 'STRING' }, ko: { type: 'STRING' } }, required: ['text', 'ko'] } } }, required: ['title', 'titleKo', 'paragraphs'] };
function storyWords(all) {
  const keys = Object.keys(all);
  return keys.length <= 25 ? keys : [...keys].sort(() => Math.random() - 0.5).slice(0, 25);
}
function storyPrompt(words, len, topic) {
  const list = words.map((w) => { const v = vEntry(saved()[w]); return `${w}${v.m[0] ? ` (${v.m[0]})` : ''}`; });
  return `You write short stories for a Korean learner preparing for the CELPIP test, to help them remember their saved vocabulary.
Write ONE coherent, engaging story of about ${len} words in natural Canadian English, set in everyday Canadian life or work.${topic ? ` Theme requested by the learner: ${topic}` : ''}
Vocabulary list (with the Korean meaning the learner saved): ${list.join('; ')}
Rules:
- Use EVERY word in the list at least once, with the meaning shown, in any natural form (plural, past tense, -ing). The story's key vocabulary must come only from this list.
- Everything else must be simple, common everyday English (CEFR A2-B1) so the saved words stand out and the whole story is easy to follow. No other difficult or rare words.
- Natural spoken rhythm: mostly short and medium sentences, dialogue allowed, written to be read aloud. 3-5 paragraphs.
- paragraphs: text = English paragraph, ko = natural Korean translation of that paragraph. title and titleKo: short.`;
}
const sMark = (text, words) => {
  const re = words.length ? new RegExp(`\\b(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?:s|es|ed|d|ing)?\\b`, 'gi') : null;
  const e = esc(text);
  return re ? e.replace(re, (m) => `<mark>${m}</mark>`) : e;
};
function storyUsed(st) {
  const txt = st.paragraphs.map((p) => p.text).join(' ').toLowerCase();
  return st.words.filter((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:s|es|ed|d|ing)?\\b`).test(txt));
}
function storyPickVoice() {
  const vs = window.speechSynthesis?.getVoices() || [], en = vs.filter((v) => v.lang.startsWith('en'));
  const good = (v) => /natural|neural|online|google|premium|enhanced/i.test(v.name);
  return en.find((v) => v.lang === 'en-CA' && good(v)) || en.find((v) => v.lang === 'en-CA') || en.find((v) => good(v)) || en[0];
}
function storyStop(keepIdx = true) {
  sTok++; storyView.playing = false; window.speechSynthesis?.cancel();
  document.querySelectorAll('.sent.on').forEach((e) => e.classList.remove('on'));
  if (!keepIdx) storyView.idx = 0;
  const b = document.getElementById('splay'); if (b) b.textContent = storyView.idx ? '▶ 이어 읽기' : '▶ 읽어 주기';
}
function storyPlay(from) {
  const synth = window.speechSynthesis; if (!synth) return;
  const sents = [...document.querySelectorAll('.sent')];
  if (!sents.length) return;
  synth.cancel(); const tok = ++sTok;
  storyView.playing = true; storyView.idx = from >= 0 && from < sents.length ? from : 0;
  const b = document.getElementById('splay'); if (b) b.textContent = '⏸ 일시정지';
  const voice = storyPickVoice();
  const next = () => {
    if (tok !== sTok || !document.getElementById('story')) return;
    const el = sents[storyView.idx];
    if (!el) { storyView.playing = false; storyView.idx = 0; sents.forEach((x) => x.classList.remove('on')); const bb = document.getElementById('splay'); if (bb) bb.textContent = '▶ 읽어 주기'; return; }
    sents.forEach((x) => x.classList.toggle('on', x === el));
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const u = new SpeechSynthesisUtterance(el.dataset.t);
    u.lang = 'en-CA'; u.rate = storyView.rate; u.pitch = 1;
    try { if (voice) u.voice = voice; } catch { /* 음성 지정 실패 시 기본 음성 */ }
    const last = el.dataset.last === '1';
    u.onend = () => { if (tok !== sTok) return; storyView.idx++; setTimeout(next, last ? 650 : 220); };   // 문장·문단 사이에 자연스러운 쉼
    u.onerror = (e) => { if (tok === sTok && e.error !== 'canceled' && e.error !== 'interrupted') { storyView.idx++; setTimeout(next, 100); } };
    synth.speak(u);
  };
  next();
}
function storyHtml() {
  const st = storyView.cur, words = st?.words || [];
  const saved10 = storyStore();
  const body = st ? `<article id="story" class="story"><h2>${esc(st.title)}${storyView.ko && st.titleKo ? ` <small>${esc(st.titleKo)}</small>` : ''}</h2>
    <div class="splayer"><button class="btn primary" id="splay">${storyView.idx ? '▶ 이어 읽기' : '▶ 읽어 주기'}</button><button class="btn" id="sstop">■ 처음부터</button>
      <label>속도 <select id="srate">${[[0.8, '느리게'], [0.95, '보통'], [1.1, '빠르게']].map(([r, l]) => `<option value="${r}" ${r === storyView.rate ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="chk"><input type="checkbox" id="sko" ${storyView.ko ? 'checked' : ''}> 한국어 번역</label></div>
    ${st.paragraphs.map((p, pi) => { const ss = sentencesOf(p.text); return `<p class="spara">${ss.map((s, si) => `<span class="sent" data-t="${esc(s)}" data-last="${si === ss.length - 1 ? 1 : 0}">${sMark(s, words)}</span>`).join(' ')}</p>${storyView.ko ? `<p class="sko">${esc(p.ko)}</p>` : ''}`; }).join('')}
    <p class="hint">사용한 단어 ${storyUsed(st).length}/${words.length}${storyUsed(st).length < words.length ? ` · 빠진 단어: ${esc(words.filter((w) => !storyUsed(st).includes(w)).join(', '))}` : ''} · 문장을 누르면 거기부터 읽습니다.</p></article>` : '';
  return `<div class="storybox"><p class="hint">저장한 단어를 모두 넣어 이야기를 만듭니다. 단어는 형광펜으로 표시되고, 나머지는 쉬운 영어로 씁니다. (본인 Gemini 키 사용${Object.keys(saved()).length > 25 ? ' · 단어가 25개를 넘어 매번 25개를 무작위로 고릅니다' : ''})</p>
    <div class="sctl"><label>길이 <select id="slen">${[[150, '짧게 (150단어)'], [250, '보통 (250단어)'], [400, '길게 (400단어)']].map(([n, l]) => `<option value="${n}" ${n === storyView.len ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <input id="stopic" type="text" maxlength="100" placeholder="주제 (선택) 예: 새 직장 첫날" value="${esc(storyView.topic)}"><button class="btn primary" id="sgo" ${storyView.busy ? 'disabled' : ''}>${storyView.busy ? '만드는 중…' : storyView.cur ? '✨ 새 Story' : '✨ Story 만들기'}</button></div>
    ${storyView.err ? `<div class="err">${esc(storyView.err)}</div>` : ''}${body}
    ${saved10.length ? `<h3 class="skillhead">지난 Story</h3><div class="slist">${saved10.map((x) => `<div class="item"><button class="open" data-sopen="${x.id}"><b>${esc(x.title)}</b><small>${new Date(x.id).toLocaleString()} · 단어 ${x.words.length}개</small></button><button class="mini" data-sdel="${x.id}">삭제</button></div>`).join('')}</div>` : ''}</div>`;
}
function bindStory() {
  const sv = storyView, q = (s) => document.querySelector(s);
  const keep = () => { sv.len = +q('#slen').value; sv.topic = q('#stopic').value; };
  q('#slen').onchange = keep; q('#stopic').oninput = keep;
  q('#sgo').onclick = async () => {
    keep();
    if (!store.get('geminiKey', '')) return askKey(() => q('#sgo')?.click());
    const all = saved(); if (!Object.keys(all).length) { sv.err = '먼저 단어를 저장하세요.'; return vocab(); }
    storyStop(false); sv.busy = true; sv.err = ''; vocab();
    try {
      const words = storyWords(all);
      const r = await mkJson({ contents: [{ role: 'user', parts: [{ text: storyPrompt(words, sv.len, sv.topic.trim()) }] }], generationConfig: { responseMimeType: 'application/json', responseSchema: storySchema, temperature: 0.9 } });
      const paragraphs = (r.paragraphs || []).filter((p) => p?.text?.trim()).map((p) => ({ text: String(p.text).trim(), ko: String(p.ko || '') }));
      if (!paragraphs.length) throw new Error('이야기를 만들지 못했습니다. 다시 눌러 주세요.');
      sv.cur = { id: Date.now(), title: String(r.title || 'Story'), titleKo: String(r.titleKo || ''), paragraphs, words };
      store.set('stories', [sv.cur, ...storyStore()].slice(0, 10));
    } catch (e) { sv.err = e.message || '이야기를 만들지 못했습니다.'; }
    sv.busy = false; sv.idx = 0; if (document.querySelector('.vmodes')) vocab();
  };
  if (!sv.cur) return;
  q('#splay').onclick = () => { if (sv.playing) storyStop(true); else storyPlay(sv.idx); };
  q('#sstop').onclick = () => { storyStop(false); };
  q('#srate').onchange = (e) => { sv.rate = +e.target.value; if (sv.playing) storyPlay(sv.idx); };
  q('#sko').onchange = (e) => { sv.ko = e.target.checked; storyStop(true); vocab(); };
  document.querySelectorAll('.sent').forEach((el, i) => (el.onclick = () => storyPlay(i)));
}

let vView = { i: 0, flip: false, order: null };   // 카드 보기 상태
function vocab() {
  stop();
  run = null;
  const mode = store.get('vmode', 'card');
  if (mode !== 'story') storyStop(true);
  const entries = Object.entries(saved()).sort((a, b) => a[0].localeCompare(b[0]));
  const byKey = Object.fromEntries(entries);
  // 섞은 순서가 있으면 그대로 쓰되, 지워졌거나 새로 생긴 단어를 맞춘다.
  let keys = entries.map(([k]) => k);
  if (vView.order) { const keep = vView.order.filter((k) => k in byKey); keys = [...keep, ...keys.filter((k) => !keep.includes(k))]; }
  const list = keys.map((k) => [k, byKey[k]]);
  vView.i = Math.max(0, Math.min(vView.i, list.length - 1));
  const missing = list.filter(([, v]) => vEntry(v).ver < 2).map(([k]) => k);
  const sayBtn = (t) => `<button class="mini" data-says="${esc(t)}" aria-label="Read aloud">▷</button>`;
  const relHtml = (title, items) => (items.length ? `<h4 class="vh">${title}</h4>${items.map((x) => `<div class="vrel"><div><b>${esc(x.word)}</b> ${x.ipa ? `<span class="vpron">[${esc(x.ipa)}]</span>` : ''} ${x.pron ? `(${esc(x.pron)})` : ''} <button class="mini" data-say="${esc(x.word)}" aria-label="Pronounce">▷</button> — ${esc(x.m)}</div><div class="vrex">“${esc(x.ex.en)}” ${sayBtn(x.ex.en)}<br><small>${esc(x.ex.ko)}</small></div></div>`).join('')}` : '');
  const body = (k, raw) => {
    const v = vEntry(raw);
    const ctx = v.ctx ? `<div class="vctx">📌 나온 문장: “${esc(v.ctx)}” ${sayBtn(v.ctx)}</div>` : '';
    if (v.pat.length) {
      return `<div class="vpron">${v.ipa ? `[${esc(v.ipa)}]` : ''} ${v.pron ? `(${esc(v.pron)})` : ''}</div>
      <div class="vmean"><b>핵심 뜻</b>: ${esc(v.core || v.m.join(', ') || '저장된 뜻 없음')}</div>
      ${v.nuance ? `<div class="vnuance"><b>뉘앙스</b>: ${esc(v.nuance)}</div>` : ''}${ctx}
      <h4 class="vh">핵심 문법 패턴</h4>${v.pat.map((x) => `<div class="vpat"><b>${esc(x.pattern)}</b> — ${esc(x.meaningKo)}<ul class="vex">${x.examples.map((e) => `<li><span>“${esc(e.en)}”</span> ${sayBtn(e.en)}<br><small>${esc(e.ko)}</small></li>`).join('')}</ul></div>`).join('')}
      ${relHtml('동의어', v.syn)}${relHtml('반의어', v.ant)}
      ${v.cmp.length ? `<h4 class="vh">비슷한 단어와 비교</h4><table class="vcmp"><tr><th>단어</th><th>뉘앙스</th></tr>${v.cmp.map((x) => `<tr><td><b>${esc(x.word)}</b></td><td>${esc(x.noteKo)}</td></tr>`).join('')}</table>` : ''}
      ${v.ver < 2 ? `<button class="chip" data-one="${esc(k)}">✨ 동의어·반의어 넣어 다시 만들기</button>` : ''}`;
    }
    // 예전 형식(뜻 + 예문 3개)도 그대로 보여 주고, 새 형식으로 다시 만들 수 있다.
    return `<div class="vmean">${esc(v.m.join(', ') || '저장된 뜻 없음')}</div>${ctx}
      ${v.ex.length ? `<ul class="vex">${v.ex.map((x) => `<li><span>“${esc(x.en)}”</span> ${sayBtn(x.en)}<br><small>${esc(x.ko)}</small></li>`).join('')}</ul>${v.note ? `<div class="vnote">💡 ${esc(v.note)}</div>` : ''}` : ''}
      <button class="chip" data-one="${esc(k)}">${v.ex.length ? '✨ 새 형식으로 다시 만들기' : '✨ 상세 설명 만들기'}</button>`;
  };
  const listHtml = list.map(([k, raw]) => { const v = vEntry(raw); return `<div class="vcard"><div class="vtop"><b>${esc(k)}</b>${v.pos ? `<small>${esc(v.pos)}</small>` : ''}<span class="sp"></span><button class="mini" data-say="${esc(k)}">▷ 발음</button><button class="mini" data-del="${esc(k)}">삭제</button></div>${body(k, raw)}</div>`; }).join('');
  let cardHtml = '';
  if (list.length) {
    const [k, raw] = list[vView.i], v = vEntry(raw);
    cardHtml = `<div class="fc-count">${vView.i + 1} / ${list.length}</div>
      <div class="flash ${vView.flip ? 'back' : 'front'}" id="fcard" tabindex="0" role="button" aria-label="Flip card">
        ${vView.flip
    ? `<div class="fc-back"><div class="vtop"><b>${esc(k)}</b>${v.pos ? `<small>${esc(v.pos)}</small>` : ''}<span class="sp"></span><button class="mini" data-say="${esc(k)}">▷ 발음</button></div>${body(k, raw)}</div>`
    : `<div class="fc-front"><b class="fc-word">${esc(k)}</b>${v.pos ? `<small>${esc(v.pos)}</small>` : ''}${v.ipa ? `<small class="fc-ipa">[${esc(v.ipa)}] ${v.pron ? `(${esc(v.pron)})` : ''}</small>` : ''}<span class="fc-hint">카드를 누르면 뜻과 예문이 보입니다</span><button class="mini fc-say" data-say="${esc(k)}">▷ 발음</button></div>`}
      </div>
      <div class="fc-nav"><button class="btn" id="fprev" ${vView.i ? '' : 'disabled'}>← 이전</button><button class="btn primary" id="fflip">${vView.flip ? '앞면' : '뒤집기'}</button><button class="btn" id="fnext" ${vView.i < list.length - 1 ? '' : 'disabled'}>다음 →</button></div>
      <div class="fc-tools"><button class="chip" id="fshuf">🔀 섞기</button><button class="chip" id="fdel">🗑 이 카드 삭제</button></div>`;
  }
  app.innerHTML = `<header><button class="btn burger" aria-label="List">☰</button>${lastNonVocab ? '<button class="btn" id="vback">← 돌아가기</button>' : ''}<div class="t"><h1>⭐ 단어장</h1><div class="sub">${list.length}개${missing.length ? ` · 상세 설명 없음 ${missing.length}개` : ''}</div></div><button class="btn" id="home">🏠</button></header><div class="bar"></div>
    <div class="center vocab"><div class="vmodes"><button class="chip ${mode === 'card' ? 'on' : ''}" data-vmode="card">🃏 카드</button><button class="chip ${mode === 'list' ? 'on' : ''}" data-vmode="list">☰ 목록</button><button class="chip ${mode === 'story' ? 'on' : ''}" data-vmode="story">📖 Story</button>${GAMES_BTN}</div>
    ${mode === 'story' ? '' : missing.length ? `<div class="vbar"><button class="btn primary" id="vall">✨ 상세 설명 없는 ${missing.length}개 모두 만들기</button><span id="vst"></span></div><div class="err" id="verr" hidden></div>` : ''}
    ${mode === 'story' ? (list.length ? storyHtml() : '<p class="empty">대본에서 단어를 누르고 Save 하면 이야기를 만들 수 있습니다.</p>') : list.length ? (mode === 'card' ? cardHtml : listHtml) : '<p class="empty">대본에서 단어를 누르고 Save 하면 여기에 모입니다.</p>'}</div>`;
  $('#home').onclick = () => goto(dayHash());
  $('.burger').onclick = () => toggleSide(true);
  if ($('#vback')) $('#vback').onclick = () => goto(lastNonVocab);
  app.querySelectorAll('[data-vmode]').forEach((b) => (b.onclick = () => { store.set('vmode', b.dataset.vmode); vocab(); }));
  // 버튼 안의 버튼(발음 등)을 눌렀을 때 카드가 뒤집히지 않도록 이벤트를 분리한다.
  app.querySelectorAll('[data-say]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); say(b.dataset.say); }));
  app.querySelectorAll('[data-says]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); say(b.dataset.says); }));
  app.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => { const v = saved(); delete v[b.dataset.del]; store.set('vocab', v); vocab(); drawList(); }));
  const make = async (keys2, btn) => {
    if (!store.get('geminiKey', '')) return askKey(() => make(keys2, btn));
    btn.disabled = true;
    try { await fillExamples(keys2, (n, t) => { const st = $('#vst'); if (st) st.textContent = `${n}/${t} 만드는 중…`; btn.textContent = `만드는 중 ${n}/${t}`; }); vocab(); }
    catch (e) { btn.disabled = false; btn.textContent = '✨ 다시 시도'; const er = $('#verr'); if (er) { er.hidden = false; er.textContent = e.message || '만들지 못했습니다.'; } else alert(e.message || '만들지 못했습니다.'); }
  };
  if (mode === 'story' && list.length) {
    bindStory();
    app.querySelectorAll('[data-sopen]').forEach((b) => (b.onclick = () => { storyStop(false); storyView.cur = storyStore().find((x) => String(x.id) === b.dataset.sopen) || null; vocab(); }));
    app.querySelectorAll('[data-sdel]').forEach((b) => (b.onclick = () => { store.set('stories', storyStore().filter((x) => String(x.id) !== b.dataset.sdel)); if (storyView.cur && String(storyView.cur.id) === b.dataset.sdel) storyView.cur = null; vocab(); }));
  }
  if ($('#vall')) $('#vall').onclick = (e) => make(missing, e.currentTarget);
  app.querySelectorAll('[data-one]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); make([b.dataset.one], b); }));
  if (mode === 'card' && list.length) {
    const go = (d) => { vView.i = Math.max(0, Math.min(list.length - 1, vView.i + d)); vView.flip = false; vView.order = keys; window.speechSynthesis?.cancel(); vocab(); };
    const flip = () => { vView.flip = !vView.flip; vView.order = keys; vocab(); };
    $('#fcard').onclick = (e) => { if (!vView.flip && !e.target.closest('button, a')) flip(); };
    $('#fflip').onclick = flip;
    $('#fprev').onclick = () => go(-1);
    $('#fnext').onclick = () => go(1);
    $('#fshuf').onclick = () => { vView = { i: 0, flip: false, order: [...keys].sort(() => Math.random() - 0.5) }; vocab(); };
    $('#fdel').onclick = () => { const v = saved(); delete v[list[vView.i][0]]; store.set('vocab', v); vView.flip = false; vView.order = keys.filter((x) => x in v); vocab(); drawList(); };
    document.onkeydown = (e) => {
      if (!document.getElementById('fcard') || e.target.closest('input, textarea')) return;
      if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === ' ' || e.key === 'Enter') { if (e.target.closest('button')) return; e.preventDefault(); flip(); }
    };
  }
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
  if (run.skill === 'R') { st.type === 'result' ? result() : renderReading(); return; }
  const url = audioSrc(lesson.date, st.s?.audio);
  if (st.type === 'audio') {
    const label = p.sections.length > 1 ? ` (Section ${st.si + 1} of ${p.sections.length})` : '';
    shell(`<div class="center"><h2 class="info">Listen to the ${p.speakers.length > 1 ? 'conversation' : 'report'}.${label}</h2>${stageHtml(p)}${playerHtml('Transcript', transcript(st.s.turns, p.speakers))}</div>`);
    makePlayer(url, st.s, p.speakers);
    const past = store.get('answers', {})[`${lesson.date}:${p.part}`];
    if (past && run.i === 0) {
      $('.center').insertAdjacentHTML('afterbegin', '<button class="chip past">📊 지난 결과 보기</button>');
      $('.past').onclick = () => { run.answers = { ...past }; run.review = true; run.i = run.steps.length - 1; render(); };
    }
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
  const pre = run.skill === 'R' ? 'R' : 'L';
  const list = allOf(run.part.part), n = list.findIndex((x) => x.date === lesson.date);
  if (list[n + 1]) return { label: 'Next question', hash: `${pre}${run.part.part}/${list[n + 1].date}` };
  const p = lesson.parts.find((x) => x.part > run.part.part);
  if (isCustom(lesson.date)) return { label: 'Generation으로', hash: `gen/${pre}${run.part.part}` };
  return p ? { label: `Next: Part ${p.part}`, hash: `${pre}${p.part}/${lesson.date}` } : { label: '목록으로', hash: dayHash() };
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
      <b><span class="letter">${'ABCDE'[i] || ''}</span>${esc(q.options[i])}</b>${picked ? '<em>Your answer</em>' : ''}${note ? `<p>${esc(note)}</p>` : ''}</div></div>`;
  };
  const main = [...new Set([mine, q.answerIndex].filter((i) => i !== undefined))];
  const others = q.options.map((_, i) => i).filter((i) => !main.includes(i));
  return `<details class="rq ${ok ? 'ok' : 'no'}" open data-n="${n}"><summary><span class="num">${n}</span><span>${esc(q.question)}</span></summary>
    <div class="rbody">${main.map((i) => row(i)).join('')}${others.map((i) => row(i, 'hide')).join('')}
    ${others.length ? `<button class="chip more">Show the other ${others.length} options ▾</button>` : ''}</div>
    <div class="rfoot"><button class="mini explain-btn">💡 Explain this to me</button>${mine === undefined ? '<span>답하지 않음</span>' : ''}</div>
    <div class="why" hidden><p>${esc(q.explanationKo)}</p>${x.at ? `<blockquote>“${esc(q.evidence)}”</blockquote><button class="chip hear">▶ 근거 부분 듣기 (Recording ${x.at.si + 1})</button>` : (run.skill === 'R' && q.evidence ? `<blockquote>“${esc(q.evidence)}”</blockquote><button class="chip show-ev">근거 문장 보기</button>` : '')}</div></details>`;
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
  if (run.skill === 'R') { resultReading(); return; }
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
    ${summaryCardHtml()}
    ${items.map(reviewCard).join('')}</div></div>`);
  const recs = groups.map((g, i) => {
    const box = $(`[data-r="${i}"]`);
    return { box, api: makePlayer(audioSrc(lesson.date, g.s.audio), g.s, part.speakers, null, box, false) };
  });
  bindSummary();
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
const latestDay = () => [...index, ...readingIndex, ...speakingIndex, ...writingIndex].map((d) => d.date).filter((d) => d !== 'sample').sort().at(-1) || 'sample';
$s('#brand').onclick = () => goto(`day/${latestDay()}`);
root.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => ({ home: () => goto(lesson ? dayHash() : `day/${latestDay()}`), list: () => toggleSide(!root.classList.contains('side-open')), vocab: () => goto('vocab'), games: () => goto('games') })[b.dataset.tab]()));
// 테마·언어·Admin·업데이트 버튼은 각 파일이 만들고, 여기서 왼쪽 메뉴 아래에 모은다.
addEventListener('DOMContentLoaded', () => { for (const id of ['themesw', 'langsw', 'adminbtn', 'updbtn']) { const el = document.getElementById(id); if (el) $s('#dock').append(el); } });
boot();
