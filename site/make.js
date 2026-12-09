// Generation 탭: 다른 곳에서 가져온 그림·문제·글을 참고해 본인 Gemini 키로 새 문제를 만든다.
// 만든 문제는 이 브라우저(IndexedDB)에만 저장된다. app.js의 공용 함수를 실행 시점에 사용한다.
const MK_API = 'https://generativelanguage.googleapis.com/v1beta';
const MK_TEXT = ['gemini-3.5-flash-lite'];
const MK_TTS = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
let MK_TTS_GAP = 21000;
const mkSleep = (ms) => new Promise((r) => setTimeout(r, ms));
const customIdx = { L: [], R: [], S: [], W: [] };
let mkState = { skill: 'S', part: 1, images: [], text: '', extra: '', count: 1, busy: false, log: [], error: '' };

// ---- 저장소
function mkDb() {
  return new Promise((ok, no) => {
    const r = indexedDB.open('celpip-custom', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('items', { keyPath: 'id' }); r.result.createObjectStore('audio'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
}
async function mkOp(stores, mode, fn) {
  const db = await mkDb();
  return new Promise((ok, no) => {
    const tx = db.transaction(stores, mode);
    let out;
    Promise.resolve(fn(...stores.map((s) => tx.objectStore(s)))).then((v) => { out = v; }, no);
    tx.oncomplete = () => { db.close(); ok(out); };
    tx.onerror = tx.onabort = () => { db.close(); no(tx.error); };
  });
}
const mkReq = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const isCustom = (date) => String(date || '').startsWith('my-');
const entryOf = (it) => ({ date: it.date, custom: true, created: it.created, parts: [{ part: it.lesson.part, title: it.lesson.title, name: it.lesson.name, topic: it.lesson.topic }] });

async function mergeCustom() {
  try {
    const items = await mkOp(['items'], 'readonly', (s) => mkReq(s.getAll()));
    for (const k of Object.keys(customIdx)) customIdx[k] = items.filter((x) => x.skill === k).sort((a, b) => b.created - a.created).map(entryOf);
  } catch { /* IndexedDB를 못 쓰면 내 문제 없이 진행 */ }
}
async function saveCustom(skill, part, lesson, audio) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const date = `my-${id}`;
  const item = { id, date, skill, created: Date.now(), lesson };
  await mkOp(['items', 'audio'], 'readwrite', (items, au) => {
    items.put(item);
    (audio || []).forEach((b, i) => { if (b) au.put(b, `${id}:${i}`); });
  });
  await mergeCustom();
  return date;
}
async function loadCustom(skill, date) {
  const it = await mkOp(['items'], 'readonly', (s) => mkReq(s.get(date.slice(3))));
  if (!it) return null;
  const part = structuredClone(it.lesson);
  if (skill === 'L') {
    for (const [i, s] of part.sections.entries()) {
      const blob = await mkOp(['audio'], 'readonly', (a) => mkReq(a.get(`${it.id}:${i}`)));
      s.audio = blob ? URL.createObjectURL(blob) : null;
    }
  }
  return { date, custom: true, parts: [part] };
}
async function deleteCustom(date) {
  const id = date.slice(3);
  await mkOp(['items', 'audio'], 'readwrite', async (items, au) => {
    items.delete(id);
    const keys = await mkReq(au.getAllKeys());
    keys.filter((k) => String(k).startsWith(`${id}:`)).forEach((k) => au.delete(k));
  });
  const sc = store.get('scores', {}), an = store.get('answers', {});
  for (const o of [sc, an]) for (const k of Object.keys(o)) if (k.includes(date)) delete o[k];
  store.set('scores', sc); store.set('answers', an);
  await mergeCustom();
}
const audioSrc = (date, name) => (!name ? null : /^blob:/.test(name) ? name : `data/${date}/${name}`);

// ---- Gemini 호출
async function mkCall(models, body, timeout = 240000) {
  const key = store.get('geminiKey', '');
  let last = '생성에 실패했습니다.';
  for (const model of models) {
    for (let i = 0; i < 3; i++) {
      let res;
      try { res = await fetch(`${MK_API}/models/${model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body), signal: AbortSignal.timeout(timeout) }); }
      catch { last = '네트워크 문제로 실패했습니다.'; await mkSleep(2000 * (i + 1)); continue; }
      if (res.ok) return res.json();
      const text = await res.text().catch(() => '');
      if (res.status === 401 || res.status === 403 || /API.?key/i.test(text)) throw new Error('API 키가 올바르지 않거나 권한이 없습니다.');
      last = res.status === 429 ? '무료 사용 한도에 걸렸습니다. 잠시 후 다시 시도하세요.' : `요청 실패 (HTTP ${res.status}).`;
      if (res.status !== 429 && res.status < 500) break;
      await mkSleep(4000 * (i + 1));
    }
  }
  throw new Error(last);
}
const mkJson = async (body) => {
  const j = await mkCall(MK_TEXT, body);
  try { return JSON.parse(j.candidates[0].content.parts.map((x) => x.text || '').join('')); }
  catch { throw new Error('AI 응답을 읽지 못했습니다.'); }
};
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

// ---- 그림 가져오기
async function shrinkImage(blob, max = 1280) {
  const bmp = await createImageBitmap(blob);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85);
}
async function takeItems(files, text, urls) {
  const errs = [];
  for (const f of files) {
    if (!/^image\//.test(f.type)) { if (/^text\//.test(f.type) || /\.(txt|md|csv)$/i.test(f.name)) mkState.text += `${mkState.text ? '\n\n' : ''}${await f.text()}`; else errs.push(`${f.name || '파일'}은(는) 지원하지 않는 형식입니다.`); continue; }
    try { mkState.images.push(await shrinkImage(f)); } catch { errs.push('그림을 읽지 못했습니다.'); }
  }
  for (const u of urls) {
    try { const r = await fetch(u); const b = await r.blob(); if (!/^image\//.test(b.type)) throw 0; mkState.images.push(await shrinkImage(b)); }
    catch { errs.push('끌어온 그림 주소를 가져오지 못했습니다. 그림을 복사해 붙여넣거나 파일로 저장해 올려 주세요.'); }
  }
  if (text) mkState.text += `${mkState.text ? '\n\n' : ''}${text}`;
  mkState.images = mkState.images.slice(0, 4);
  mkState.error = errs.join(' ');
}

// ---- 듣기 음성: PCM → WAV, 무음으로 화자 시간 맞추기
const SR = 24000;
function pcmOf(buf) {
  const u = new Uint8Array(buf);
  let off = 0, len = u.length;
  if (String.fromCharCode(...u.subarray(0, 4)) === 'RIFF') {
    let p = 12;
    while (p + 8 <= u.length) {
      const id = String.fromCharCode(...u.subarray(p, p + 4)), sz = new DataView(u.buffer, u.byteOffset).getUint32(p + 4, true);
      if (id === 'data') { off = p + 8; len = Math.min(sz, u.length - off); break; }
      p += 8 + sz + (sz % 2);
    }
  }
  const n = len >> 1, v = new DataView(u.buffer, u.byteOffset + off, n * 2), f = new Float32Array(n);
  for (let i = 0; i < n; i++) f[i] = v.getInt16(i * 2, true) / 32768;
  return f;
}
function wavOf(f) {
  const v = new DataView(new ArrayBuffer(44 + f.length * 2));
  const t = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  t(0, 'RIFF'); v.setUint32(4, 36 + f.length * 2, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, f.length * 2, true);
  for (let i = 0; i < f.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, f[i])) * 32767, true);
  return new Blob([v], { type: 'audio/wav' });
}
function silencesOf(f, sr = SR, db = -35, min = 0.2) {
  const hop = Math.round(sr * 0.01), th = 10 ** (db / 20), out = [];
  let from = null;
  for (let i = 0; i + hop <= f.length; i += hop) {
    let s = 0; for (let j = i; j < i + hop; j++) s += f[j] * f[j];
    const quiet = Math.sqrt(s / hop) < th, at = i / sr;
    if (quiet && from === null) from = at;
    if (!quiet && from !== null) { if (at - from >= min) out.push([Math.round(from * 100) / 100, Math.round(at * 100) / 100]); from = null; }
  }
  return out;
}
function chunkTurns(turns) {
  const chunks = []; let cur = [], names = new Set();
  for (const t of turns) {
    if (!names.has(t.speaker) && names.size === 2) { chunks.push(cur); cur = []; names = new Set(); }
    cur.push(t); names.add(t.speaker);
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}
let lastTts = 0;
async function mkTts(turns, speakers) {
  const names = [...new Set(turns.map((t) => t.speaker))];
  const voice = (n) => ({ prebuiltVoiceConfig: { voiceName: speakers.find((s) => s.name === n).voice } });
  const multi = names.length === 2;
  await mkSleep(Math.max(0, lastTts + MK_TTS_GAP - Date.now()));
  lastTts = Date.now();
  const res = await mkCall(MK_TTS, {
    contents: [{ role: 'user', parts: turns.map((t) => (multi ? { text: t.text, speech_metadata: { speaker: t.speaker } } : { text: t.text })) }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: multi ? { multiSpeakerVoiceConfig: { speakerVoiceConfigs: names.map((n) => ({ speaker: n, voiceConfig: voice(n) })) } } : { voiceConfig: voice(names[0]) } },
  }, 300000);
  const data = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData?.data;
  if (!data) throw new Error('음성 응답이 비어 있습니다.');
  return unb64(data).buffer;
}
async function makeSection(section, speakers, note) {
  const pieces = [];
  const chunks = chunkTurns(section.turns);
  for (const [i, c] of chunks.entries()) { note(`음성 만드는 중 ${i + 1}/${chunks.length}`); pieces.push(pcmOf(await mkTts(c, speakers))); }
  const all = new Float32Array(pieces.reduce((n, x) => n + x.length, 0));
  let at = 0; for (const x of pieces) { all.set(x, at); at += x.length; }
  const duration = all.length / SR;
  return { blob: wavOf(all), times: alignTurns(section.turns, duration, silencesOf(all)) };
}

// ---- 단어 뜻
async function mkGlossary(skill, p, note) {
  const words = [...new Set(Kit.texts(skill, p).flatMap(splitWords).map(wordKey).filter((w) => /[a-z]/.test(w)))];
  const context = Kit.texts(skill, p).join('\n').slice(0, 6000);
  p.glossary = {};
  for (let round = 0; round < 2; round++) {
    const missing = words.filter((w) => !Object.hasOwn(p.glossary, w));
    if (!missing.length) break;
    for (let i = 0; i < missing.length; i += 120) {
      note(`단어 뜻 붙이는 중 ${Math.min(i + 120, missing.length)}/${missing.length}`);
      const batch = missing.slice(i, i + 120);
      const { entries = [] } = await mkJson({ contents: [{ role: 'user', parts: [{ text: Kit.dictPrompt(batch, context) }] }], generationConfig: { responseMimeType: 'application/json', responseSchema: Kit.dictSchema } });
      for (const e of entries) { const k = wordKey(String(e.word || '')); if (batch.includes(k) && e.meanings?.length) p.glossary[k] = e.meanings.slice(0, 3); }
    }
  }
}

// ---- 문제 하나 만들기
async function makeOne(skill, part, mat, note) {
  const parts = [{ text: Kit.prompt(skill, part, { images: mat.images.length, text: mat.text.trim().slice(0, 12000), extra: mat.extra.trim().slice(0, 300) }) }];
  for (const img of mat.images) parts.push({ inlineData: { mimeType: 'image/jpeg', data: img.split(',')[1] } });
  let packed, last;
  for (let i = 0; i < 3 && !packed; i++) {
    note(i ? `다시 만드는 중 (${i + 1}/3)` : '문제 만드는 중');
    const raw = await mkJson({ contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', responseSchema: Kit.schema(skill, part), temperature: 1 } });
    try { packed = Kit.pack(skill, part, raw, { images: mat.images }); } catch (e) { last = e; }
  }
  if (!packed) throw new Error(`형식에 맞는 문제를 만들지 못했습니다. (${last?.message || ''}) 다시 시도하세요.`);
  const audio = [];
  if (skill === 'L') {
    for (const [i, s] of packed.sections.entries()) {
      const r = await makeSection(s, packed.speakers, (m) => note(`${m} (Section ${i + 1}/${packed.sections.length})`));
      s.times = r.times; audio.push(r.blob);
    }
  }
  try { await mkGlossary(skill, packed, note); } catch { /* 뜻이 없어도 문제는 쓸 수 있다 */ }
  return saveCustom(skill, part, packed, audio);
}

// ---- 화면
const mkRole = () => Kit.imageRole(mkState.skill, mkState.part);
const mkHelp = () => ({
  scene: '그림 1장을 올리면 그 그림을 보고 말하기 문제가 만들어집니다. (그림 없이는 만들 수 없습니다)',
  options: '선택지 그림 2장을 순서대로 올리면 Option 1, 2로 쓰입니다. 그림 없이 만들 수도 있습니다.',
  reference: '다른 연습 문제의 화면 캡처나 글을 붙여넣으면, 그 형식과 수준을 참고해 새 문제를 만듭니다. 아무것도 없으면 AI가 알아서 만듭니다.',
}[mkRole()]);

function genView() {
  stop();
  const s = mkState, skill = SKILLS.find((k) => k.key === s.skill), unit = 'SW'.includes(s.skill) ? 'Task' : 'Part';
  const mine = customIdx[s.skill].filter((d) => d.parts[0].part === s.part);
  const needImg = mkRole() === 'scene';
  app.innerHTML = `<header><button class="btn burger" aria-label="List">☰</button><div class="t"><h1>✨ Generation</h1><div class="sub">${skill.name} · ${unit} ${s.part} · ${esc(skill.parts[s.part - 1])}</div></div><button class="btn" id="key">🔑 API 키</button></header><div class="bar"></div>
  <div class="center gen"><p class="hint">${mkHelp()}<br>만든 문제는 <b>이 브라우저에만</b> 저장되고, 자료와 요청 내용은 Google(Gemini)에만 보냅니다.</p>
  <div id="drop" class="drop" tabindex="0"><b>여기에 그림·글을 끌어다 놓거나, 클릭 후 붙여넣기 (Ctrl+V)</b><span>또는 <button class="chip" id="pick">파일 선택</button></span>
    <input type="file" id="file" accept="image/*,.txt,.md,.csv" multiple hidden></div>
  ${s.images.length ? `<div class="thumbs">${s.images.map((u, i) => `<figure><img src="${u}" alt=""><figcaption>${mkRole() === 'options' && s.images.length === 2 ? `Option ${i + 1}` : mkRole() === 'scene' ? (i ? '(사용 안 함)' : '문제 그림') : `자료 ${i + 1}`}</figcaption><button class="mini" data-rm="${i}">삭제</button></figure>`).join('')}</div>` : ''}
  <textarea id="gtext" rows="5" placeholder="참고할 문제나 글을 붙여넣기 (선택)">${esc(s.text)}</textarea>
  <input id="gextra" type="text" maxlength="300" placeholder="추가 요청 (선택) 예: 병원 예약 상황으로" value="${esc(s.extra)}">
  <div class="gbar"><label>개수 <select id="gcount">${[1, 2, 3].map((n) => `<option ${n === s.count ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <button class="btn primary" id="go" ${s.busy ? 'disabled' : ''}>${s.busy ? '생성 중…' : '문제 생성'}</button>${s.skill === 'L' ? '<small>듣기는 음성 때문에 한 개에 몇 분 걸립니다. 창을 닫지 마세요.</small>' : ''}</div>
  ${s.error ? `<div class="err">${esc(s.error)}</div>` : ''}${s.log.length ? `<ul class="glog">${s.log.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  <h2 class="skillhead">내가 만든 문제 (${mine.length})</h2>
  <div class="list">${mine.map((d) => `<div class="item mine"><button class="open" data-d="${esc(d.date)}"><b>${esc(d.parts[0].title)}</b><small>${new Date(d.created).toLocaleString()}</small></button><button class="mini" data-del="${esc(d.date)}">삭제</button></div>`).join('') || '<p class="empty">아직 없습니다.</p>'}</div></div>`;
  $('.burger').onclick = () => toggleSide(true);
  $('#key').onclick = () => askKey();
  const drop = $('#drop');
  const keep = () => { s.text = $('#gtext').value; s.extra = $('#gextra').value; s.count = +$('#gcount').value; };
  const take = async (files, text, urls) => { keep(); await takeItems(files, text, urls); genView(); };
  drop.onclick = () => drop.focus();
  $('#pick').onclick = (e) => { e.stopPropagation(); $('#file').click(); };
  $('#file').onchange = (e) => take([...e.target.files], '', []);
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => {
    e.preventDefault(); drop.classList.remove('over');
    const dt = e.dataTransfer, files = [...dt.files];
    let urls = [], text = '';
    if (!files.length) {
      const list = (dt.getData('text/uri-list') || '').split(/\r?\n/).filter((x) => x && !x.startsWith('#'));
      const html = dt.getData('text/html'), img = html && /<img[^>]+src=["']([^"']+)/i.exec(html);
      urls = img ? [img[1]] : list.filter((u) => /^(https?:|data:image)/.test(u));
      if (!urls.length) text = dt.getData('text/plain');
    }
    take(files, text, urls);
  };
  document.onpaste = (e) => {
    if (!document.getElementById('drop') || e.target.id === 'gtext' || e.target.id === 'gextra') return;
    const files = [...(e.clipboardData?.files || [])], text = files.length ? '' : e.clipboardData?.getData('text/plain') || '';
    if (files.length || text) { e.preventDefault(); take(files, text, []); }
  };
  app.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = () => { keep(); s.images.splice(+b.dataset.rm, 1); genView(); }));
  app.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => { if (confirm('이 문제를 삭제할까요?')) { await deleteCustom(b.dataset.del); genView(); drawList(); } }));
  app.querySelectorAll('.open').forEach((b) => (b.onclick = () => goto(`${s.skill}${s.part}/${b.dataset.d}`)));
  $('#go').onclick = async () => {
    keep();
    if (!store.get('geminiKey', '')) return askKey(() => $('#go')?.click());
    if (needImg && !s.images.length) { s.error = '이 Task는 그림이 필요합니다. 그림을 먼저 올려 주세요.'; return genView(); }
    if (mkRole() === 'options' && s.images.length === 1) { s.error = '선택지 그림은 2장이 필요합니다. 1장을 더 올리거나 모두 지워 주세요.'; return genView(); }
    if (mkRole() === 'options' && s.images.length > 2) s.images = s.images.slice(0, 2);
    if (needImg) s.images = s.images.slice(0, 1);
    s.busy = true; s.error = ''; s.log = []; genView();
    const n = needImg ? 1 : s.count, made = [];
    const here = { skill: s.skill, part: s.part };
    try {
      for (let i = 0; i < n; i++) {
        const tag = n > 1 ? `[${i + 1}/${n}] ` : '';
        made.push(await makeOne(here.skill, here.part, s, (m) => { s.log = [...s.log.filter((x) => !x.startsWith('…')), `… ${tag}${m}`]; if (document.getElementById('go')) genView(); }));
        s.log = [...s.log.filter((x) => !x.startsWith('…')), `✓ ${tag}완료`];
      }
    } catch (e) { s.error = e.message; }
    s.busy = false;
    drawList();
    if (made.length && !s.error) { s.log = []; if (here.skill === s.skill && here.part === s.part && location.hash.startsWith('#gen')) { genView(); } }
    else if (document.getElementById('go')) genView();
  };
}
