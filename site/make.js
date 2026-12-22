// Generation 탭: 다른 곳에서 가져온 그림·문제·글을 참고해 본인 Gemini 키로 새 문제를 만든다.
// 만든 문제는 이 브라우저(IndexedDB)에만 저장된다. app.js의 공용 함수를 실행 시점에 사용한다.
const MK_API = 'https://generativelanguage.googleapis.com/v1beta';
const MK_TEXT = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.1-flash-lite'];
const MK_TTS = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
let MK_TTS_GAP = 21000;
const mkSleep = (ms) => new Promise((r) => setTimeout(r, ms));
const customIdx = { L: [], R: [], S: [], W: [] };
let mkState = { skill: 'S', part: 1, credit: '', images: [], text: '', extra: '', mode: 'asis', count: 1, busy: false, log: [], error: '' };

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
const metaOf = (it) => ({ id: it.id, skill: it.skill, created: it.created, part: it.lesson.part, title: it.lesson.title, name: it.lesson.name, topic: it.lesson.topic, n: it.lesson.sections?.length || 0 });
let remoteIdx = [], localItems = [];
const entryOf = (x, local, remote) => ({ date: `my-${x.id}`, id: x.id, skill: x.skill, local, remote, created: x.created, n: x.n || 0, parts: [{ part: x.part, title: x.title, name: x.name, topic: x.topic }] });
const customEntry = (date) => Object.values(customIdx).flat().find((e) => e.date === date);
const customTag = (date) => (customEntry(date)?.local === false ? 'GEN' : 'MY');

async function mergeCustom(withRemote = true) {
  try { localItems = await mkOp(['items'], 'readonly', (s) => mkReq(s.getAll())); } catch { localItems = []; }
  if (withRemote) {
    try { const r = await fetch('data/custom/index.json', { cache: 'no-store' }); remoteIdx = r.ok ? await r.json() : []; } catch { remoteIdx = []; }
    if (!Array.isArray(remoteIdx)) remoteIdx = [];
  }
  const all = new Map();
  for (const r of remoteIdx) all.set(r.id, entryOf(r, false, true));
  for (const it of localItems) all.set(it.id, entryOf(metaOf(it), true, remoteIdx.some((r) => r.id === it.id)));
  for (const k of Object.keys(customIdx)) customIdx[k] = [...all.values()].filter((e) => e.skill === k).sort((a, b) => b.created - a.created);
}
async function saveCustom(skill, part, lesson, audio) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const date = `my-${id}`;
  const item = { id, date, skill, created: Date.now(), lesson };
  await mkOp(['items', 'audio'], 'readwrite', (items, au) => {
    items.put(item);
    (audio || []).forEach((b, i) => { if (b) au.put(b, `${id}:${i}`); });
  });
  await mergeCustom(false);
  return date;
}
async function loadCustom(skill, date) {
  const id = date.slice(3);
  const it = await mkOp(['items'], 'readonly', (s) => mkReq(s.get(id)));
  let part;
  if (it) {
    part = structuredClone(it.lesson);
    if (skill === 'L') {
      for (const [i, s] of part.sections.entries()) {
        const blob = await mkOp(['audio'], 'readonly', (a) => mkReq(a.get(`${id}:${i}`)));
        s.audio = blob ? URL.createObjectURL(blob) : null;
      }
    }
  } else {
    const r = await fetch(`data/custom/${id}/lesson.json`, { cache: 'no-store' });
    if (!r.ok) return null;
    part = await r.json();
    if (skill === 'L') part.sections.forEach((s, i) => { s.audio = `data/custom/${id}/s${i}.wav`; });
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
  const remote = remoteIdx.some((r) => r.id === id);
  const sc = store.get('scores', {}), an = store.get('answers', {});
  if (!remote) for (const o of [sc, an]) for (const k of Object.keys(o)) if (k.includes(date)) delete o[k];
  store.set('scores', sc); store.set('answers', an);
  await mergeCustom(false);
}
const audioSrc = (date, name) => (!name ? null : /^(blob:|data\/)/.test(name) ? name : `data/${date}/${name}`);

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
function wavOf(f, sr = SR) {
  const v = new DataView(new ArrayBuffer(44 + f.length * 2));
  const t = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  t(0, 'RIFF'); v.setUint32(4, 36 + f.length * 2, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, f.length * 2, true);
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
  const parts = [{ text: Kit.prompt(skill, part, { images: mat.images.length, text: mat.text.trim().slice(0, 12000), extra: mat.extra.trim().slice(0, 300), mode: mat.mode }) }];
  for (const img of mat.images) parts.push({ inlineData: { mimeType: 'image/jpeg', data: img.split(',')[1] } });
  let packed, last;
  for (let i = 0; i < 3 && !packed; i++) {
    note(i ? `다시 만드는 중 (${i + 1}/3)` : '문제 만드는 중');
    const raw = await mkJson({ contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', responseSchema: Kit.schema(skill, part), temperature: 1 } });
    try { packed = Kit.pack(skill, part, raw, { images: mat.images, credit: (mat.credit || '').trim().slice(0, 120) }); } catch (e) { last = e; }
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

// ---- 서버에 올리기 (GitHub data 브랜치에 커밋 → 배포 실행)
// 공개 문제는 data 브랜치에 있다(매일 생성 때 site/data로 복원). 사용자 문제는 그 안의 custom/ 폴더에 둔다.
const GH_BRANCH = 'data';
const ghRepo = () => store.get('ghRepo', '') || (/^([^.]+)\.github\.io$/.test(location.hostname) ? `${RegExp.$1}/${location.pathname.split('/')[1] || ''}` : '');
async function gh(path, opt = {}) {
  const res = await fetch(`https://api.github.com/repos/${ghRepo()}/${path}`, { ...opt, headers: { Authorization: `Bearer ${store.get('ghToken', '')}`, Accept: opt.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opt.body ? { 'content-type': 'application/json' } : {}) }, body: opt.body ? JSON.stringify(opt.body) : undefined });
  if (res.status === 401) throw new Error('GitHub 토큰이 올바르지 않거나 만료되었습니다. 🔑 GitHub에서 다시 입력하세요.');
  if (res.status === 403 || res.status === 404) { if (opt.soft404 && res.status === 404) return null; throw new Error(`GitHub에서 거절했습니다 (HTTP ${res.status}). 저장소 이름과 토큰 권한(Contents, Actions 쓰기)을 확인하세요.`); }
  if (!res.ok) throw new Error(`GitHub 요청 실패 (HTTP ${res.status}).`);
  return opt.raw ? res.text() : res.status === 204 ? {} : res.json();
}
function askGh(then) {
  document.querySelector('dialog.key')?.remove();
  const d = document.createElement('dialog');
  d.className = 'key';
  d.innerHTML = `<form method="dialog"><h3>GitHub 연결 (서버에 올리기)</h3><p>만든 문제를 이 사이트의 저장소(<code>data</code> 브랜치)에 올려 모든 기기·방문자가 볼 수 있게 합니다. 본인 저장소 한 곳에만 쓰기 권한을 준 <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">fine-grained 토큰</a>(Contents: Read and write, Actions: Read and write)을 입력하세요. 토큰은 이 브라우저에만 저장됩니다. 공용 컴퓨터에서는 쓰지 마세요. 올린 문제는 공개됩니다.</p>
    <input id="ghr" type="text" autocomplete="off" placeholder="owner/repo" aria-label="repository"><input id="ght" type="password" autocomplete="off" placeholder="github_pat_..." aria-label="GitHub token">
    <div class="tabs"><button class="btn primary" value="save">저장</button><button class="btn" value="cancel">닫기</button><button class="mini" value="forget">토큰 삭제</button></div></form>`;
  document.body.append(d);
  d.querySelector('#ghr').value = ghRepo(); d.querySelector('#ght').value = store.get('ghToken', '');
  d.onclose = () => {
    if (d.returnValue === 'forget') store.set('ghToken', '');
    if (d.returnValue === 'save') { const r = d.querySelector('#ghr').value.trim(), t = d.querySelector('#ght').value.trim(); if (/^[\w.-]+\/[\w.-]+$/.test(r)) store.set('ghRepo', r); store.set('ghToken', t); if (t && ghRepo()) then?.(); }
    d.remove();
  };
  d.showModal();
}
const ghReady = (then) => { if (store.get('ghToken', '') && ghRepo()) return true; askGh(then); return false; };
const utf8b64 = (s) => b64(new TextEncoder().encode(s));
// 서버 용량을 아끼려고 올릴 때는 16kHz로 낮춘다. (24kHz 대비 1/3 작음)
async function lowWav(blob) {
  const f = pcmOf(await blob.arrayBuffer()), k = 16000 / SR, n = Math.floor(f.length * k), o = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / k, a = Math.floor(x), t = x - a; o[i] = f[a] * (1 - t) + (f[a + 1] ?? f[a]) * t; }
  return wavOf(o, 16000);
}
async function commitFiles(files, message, note) {
  note('서버 상태 확인 중');
  const ref = await gh(`git/ref/heads/${GH_BRANCH}`, { soft404: true });
  let baseTree = null, parent = null;
  if (ref) { parent = ref.object.sha; baseTree = (await gh(`git/commits/${parent}`)).tree.sha; }
  const idxText = ref ? await gh(`contents/custom/index.json?ref=${GH_BRANCH}`, { raw: true, soft404: true }) : null;
  let index; try { index = JSON.parse(idxText || '[]'); } catch { index = []; }
  const tree = [];
  let done = 0;
  const plan = files(index);
  for (const f of plan.entries) {
    note(`올리는 중 ${++done}/${plan.entries.length}`);
    if (f.remove) tree.push({ path: f.path, mode: '100644', type: 'blob', sha: null });
    else tree.push({ path: f.path, mode: '100644', type: 'blob', sha: (await gh('git/blobs', { method: 'POST', body: { content: f.base64, encoding: 'base64' } })).sha });
  }
  tree.push({ path: 'custom/index.json', mode: '100644', type: 'blob', sha: (await gh('git/blobs', { method: 'POST', body: { content: utf8b64(JSON.stringify(plan.index)), encoding: 'base64' } })).sha });
  note('커밋 만드는 중');
  const t = await gh('git/trees', { method: 'POST', body: { ...(baseTree ? { base_tree: baseTree } : {}), tree } });
  const c = await gh('git/commits', { method: 'POST', body: { message, tree: t.sha, parents: parent ? [parent] : [] } });
  if (ref) await gh(`git/refs/heads/${GH_BRANCH}`, { method: 'PATCH', body: { sha: c.sha } });
  else await gh('git/refs', { method: 'POST', body: { ref: `refs/heads/${GH_BRANCH}`, sha: c.sha } });
  remoteIdx = plan.index;
  let deployed = true;
  note('사이트 배포 요청 중');
  try { await gh('actions/workflows/deploy-site.yml/dispatches', { method: 'POST', body: { ref: 'main' } }); } catch { deployed = false; }
  return deployed;
}
async function publishCustom(date, note) {
  const id = date.slice(3);
  const it = await mkOp(['items'], 'readonly', (s) => mkReq(s.get(id)));
  if (!it) throw new Error('이 브라우저에 원본이 없습니다.');
  const lesson = structuredClone(it.lesson), entries = [];
  if (it.skill === 'L') {
    for (const [i, s] of lesson.sections.entries()) {
      const blob = await mkOp(['audio'], 'readonly', (a) => mkReq(a.get(`${id}:${i}`)));
      if (!blob) throw new Error(`Section ${i + 1} 음성이 없습니다.`);
      note(`음성 변환 중 ${i + 1}/${lesson.sections.length}`);
      entries.push({ path: `custom/${id}/s${i}.wav`, base64: b64(new Uint8Array(await (await lowWav(blob)).arrayBuffer())) });
      s.audio = null;
    }
  }
  entries.push({ path: `custom/${id}/lesson.json`, base64: utf8b64(JSON.stringify(lesson)) });
  const deployed = await commitFiles((index) => ({ entries, index: [metaOf(it), ...index.filter((x) => x.id !== id)] }), `custom: add ${it.skill}${lesson.part} ${id}`, note);
  await mergeCustom(false);
  return deployed;
}
async function unpublishCustom(date, note) {
  const id = date.slice(3), meta = remoteIdx.find((r) => r.id === id);
  const deployed = await commitFiles((index) => {
    const m = index.find((x) => x.id === id) || meta || {};
    return { entries: [{ path: `custom/${id}/lesson.json`, remove: true }, ...[...Array(m.n || 0)].map((_, i) => ({ path: `custom/${id}/s${i}.wav`, remove: true }))], index: index.filter((x) => x.id !== id) };
  }, `custom: remove ${id}`, note);
  await mergeCustom(false);
  return deployed;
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
  app.innerHTML = `<header><button class="btn burger" aria-label="List">☰</button><div class="t"><h1>✨ Generation</h1><div class="sub">${skill.name} · ${unit} ${s.part} · ${esc(skill.parts[s.part - 1])}</div></div><button class="btn" id="ghkey">☁ GitHub</button><button class="btn" id="key">🔑 API 키</button></header><div class="bar"></div>
  <div class="center gen"><p class="hint">${mkHelp()}<br>만든 문제는 <b>이 브라우저에만</b> 저장되고, 자료와 요청 내용은 Google(Gemini)에만 보냅니다.</p>
  <div id="drop" class="drop" tabindex="0"><b>여기에 그림·글을 끌어다 놓거나, 클릭 후 붙여넣기 (Ctrl+V)</b><span>또는 <button class="chip" id="pick">파일 선택</button></span>
    <input type="file" id="file" accept="image/*,.txt,.md,.csv" multiple hidden></div>
  ${s.images.length ? `<div class="thumbs">${s.images.map((u, i) => `<figure><img src="${u}" alt=""><figcaption>${mkRole() === 'options' && s.images.length === 2 ? `Option ${i + 1}` : mkRole() === 'scene' ? (i ? '(사용 안 함)' : '문제 그림') : `자료 ${i + 1}`}</figcaption><button class="mini" data-rm="${i}">삭제</button></figure>`).join('')}</div>` : ''}
  <textarea id="gtext" rows="5" placeholder="참고할 문제나 글을 붙여넣기 (선택)">${esc(s.text)}</textarea>
  <input id="gextra" type="text" maxlength="300" placeholder="추가 요청 (선택) 예: 병원 예약 상황으로" value="${esc(s.extra)}">
  <div class="gbar">${mkRole() === 'scene' || (mkRole() === 'options' && s.images.length) ? `<label>그림 출처 (필수) <input id="gcredit" type="text" maxlength="120" placeholder="예: Photo by Jane Doe on Unsplash / 직접 찍은 사진" value="${esc(s.credit || '')}"></label>` : ''}${mkRole() === 'scene' ? '' : `<label>자료 사용 <select id="gmode"><option value="asis" ${s.mode === 'asis' ? 'selected' : ''}>자료 그대로 문제로 만들기</option><option value="new" ${s.mode === 'new' ? 'selected' : ''}>형식만 참고해 새 문제 만들기</option></select></label>`}<label>수준 <select id="glevel">${Kit.BANDS.map((b) => `<option value="${b}" ${b === Kit.band() ? 'selected' : ''}>CELPIP ${b === '8-12' ? '8–12 (다양)' : b}${b === Kit.siteBand() ? ' (기본)' : ''}</option>`).join('')}</select></label><label>개수 <select id="gcount">${[1, 2, 3].map((n) => `<option ${n === s.count ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <button class="btn primary" id="go" ${s.busy ? 'disabled' : ''}>${s.busy ? '생성 중…' : '문제 생성'}</button>${s.skill === 'L' ? '<small>듣기는 음성 때문에 한 개에 몇 분 걸립니다. 창을 닫지 마세요.</small>' : ''}</div>
  ${s.error ? `<div class="err">${esc(s.error)}</div>` : ''}${s.log.length ? `<ul class="glog">${s.log.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  <h2 class="skillhead">내가 만든 문제 (${mine.length})</h2>
  <div class="list">${mine.map((d) => `<div class="item mine"><button class="open" data-d="${esc(d.date)}"><b>${esc(d.parts[0].title)}</b><small>${new Date(d.created).toLocaleString()} · ${d.remote ? (d.local ? '☁ 서버에 있음 · 이 브라우저에도 있음' : '☁ 서버에 있음') : '이 브라우저에만'}</small></button>${d.local && !d.remote ? `<button class="mini" data-pub="${esc(d.date)}">서버에 올리기</button>` : ''}${d.remote ? `<button class="mini" data-unpub="${esc(d.date)}">서버에서 내리기</button>` : ''}${d.local ? `<button class="mini" data-del="${esc(d.date)}">삭제</button>` : ''}</div>`).join('') || '<p class="empty">아직 없습니다.</p>'}</div>${s.pubMsg ? `<p class="hint">${esc(s.pubMsg)}</p>` : ''}</div>`;
  $('.burger').onclick = () => toggleSide(true);
  $('#key').onclick = () => askKey();
  $('#ghkey').onclick = () => askGh();
  const drop = $('#drop');
  const keep = () => { s.text = $('#gtext').value; s.extra = $('#gextra').value; s.count = +$('#gcount').value; if ($('#glevel')) Kit.setBand($('#glevel').value); if ($('#gmode')) s.mode = $('#gmode').value; if ($('#gcredit')) s.credit = $('#gcredit').value; };
  $('#glevel').onchange = keep;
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
    if (!document.getElementById('drop') || e.target.closest('input, textarea')) return;
    const files = [...(e.clipboardData?.files || [])], text = files.length ? '' : e.clipboardData?.getData('text/plain') || '';
    if (files.length || text) { e.preventDefault(); take(files, text, []); }
  };
  app.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = () => { keep(); s.images.splice(+b.dataset.rm, 1); genView(); }));
  app.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => { if (confirm('이 문제를 삭제할까요?')) { await deleteCustom(b.dataset.del); genView(); drawList(); } }));
  const pubDo = (attr, fn, ok) => app.querySelectorAll(`[${attr}]`).forEach((b) => (b.onclick = async () => {
    const date = b.getAttribute(attr);
    if (attr === 'data-unpub' && !confirm('서버에서 내릴까요? 다른 기기에서는 더 이상 보이지 않습니다.')) return;
    if (attr === 'data-pub' && !confirm('이 문제를 저장소에 올려 공개할까요?')) return;
    if (!ghReady(() => b.click())) return;
    b.disabled = true; s.error = ''; s.pubMsg = '';
    try { const deployed = await fn(date, (m) => { b.textContent = m; }); s.pubMsg = `${ok} ${deployed ? '사이트 배포가 시작되었습니다. 1~2분 뒤 반영됩니다.' : '배포 요청은 실패했으니 다음 자동 실행 때 반영됩니다.'}`; }
    catch (e) { s.error = e.message; }
    drawList(); if (location.hash.startsWith('#gen')) genView();
  }));
  pubDo('data-pub', publishCustom, '올렸습니다.'); pubDo('data-unpub', unpublishCustom, '내렸습니다.');
  app.querySelectorAll('.open').forEach((b) => (b.onclick = () => goto(`${s.skill}${s.part}/${b.dataset.d}`)));
  $('#go').onclick = async () => {
    keep();
    if (!store.get('geminiKey', '')) return askKey(() => $('#go')?.click());
    if (needImg && !s.images.length) { s.error = '이 Task는 그림이 필요합니다. 그림을 먼저 올려 주세요.'; return genView(); }
    if ((needImg || (mkRole() === 'options' && s.images.length)) && !(s.credit || '').trim()) { s.error = '그림 출처를 입력해 주세요. (예: Photo by 작가 on Unsplash, 직접 찍은 사진, AI 생성: 도구 이름)'; return genView(); }
    if (mkRole() === 'options' && s.images.length === 1) { s.error = '선택지 그림은 2장이 필요합니다. 1장을 더 올리거나 모두 지워 주세요.'; return genView(); }
    if (mkRole() === 'options' && s.images.length > 2) s.images = s.images.slice(0, 2);
    if (needImg) s.images = s.images.slice(0, 1);
    s.busy = true; s.error = ''; s.log = []; genView();
    const hasMat = s.images.length || s.text.trim(), n = needImg || (s.mode === 'asis' && hasMat) ? 1 : s.count, made = [];
    const here = { skill: s.skill, part: s.part };
    const same = () => s.skill === here.skill && s.part === here.part;
    const mat = { ...s, images: [...s.images] };  // 시작 시점의 입력을 고정(도중에 다른 Part로 옮겨도 이 Part로 생성)
    try {
      for (let i = 0; i < n; i++) {
        const tag = n > 1 ? `[${i + 1}/${n}] ` : '';
        made.push(await makeOne(here.skill, here.part, mat, (m) => { if (!same()) return; s.log = [...s.log.filter((x) => !x.startsWith('…')), `… ${tag}${m}`]; if (document.getElementById('go')) genView(); }));
        if (same()) s.log = [...s.log.filter((x) => !x.startsWith('…')), `✓ ${tag}완료`];
      }
    } catch (e) { if (same()) s.error = e.message; }
    s.busy = false;
    drawList();
    if (!same()) { if (document.getElementById('go')) genView(); }
    else if (made.length && !s.error) { s.log = []; if (location.hash.startsWith('#gen')) genView(); }
    else if (document.getElementById('go')) genView();
  };
}
