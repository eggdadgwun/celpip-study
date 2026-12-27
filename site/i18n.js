// 화면 언어: 한국어(기본) / 中文 / English / Français.
// 화면에 보이는 한국어 글(메뉴, 버튼, 해설, 단어 뜻 등)을 바꿔 보여 준다.
//  1) i18n-dict.js 의 사전에 있는 문구는 바로 바꾸고,
//  2) 사전에 없는 글(AI가 만든 해설 등)은 본인 Gemini 키로 번역해 이 브라우저에 저장해 두고 다시 쓴다.
// 영어 지문·대본·예문 같은 학습 자료는 번역하지 않는다.
(() => {
  const LANGS = { ko: '한국어', zh: '中文', en: 'English', fr: 'Français' };
  const NAMES = { zh: 'Simplified Chinese (简体中文)', en: 'English', fr: 'French (français)' };
  const IDX = { en: 0, zh: 1, fr: 2 };
  const DICT = globalThis.I18N_DICT || {};
  const HANGUL = /[가-힣]/;
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const SKIP = 'script,style,textarea,[data-notrans],.w,.sent,[contenteditable="true"]';
  let lang = store.get('lang', 'ko');
  if (!LANGS[lang]) lang = 'ko';
  let cache = store.get('i18nCache', {});           // { en: { 한국어 원문: 번역 } }
  let saveT = 0;
  const saveCache = () => { clearTimeout(saveT); saveT = setTimeout(() => { for (const l of Object.keys(cache)) { const k = Object.keys(cache[l]); if (k.length > 3000) for (const x of k.slice(0, k.length - 3000)) delete cache[l][x]; } store.set('i18nCache', cache); }, 800); };

  const numRe = /\d+(?:[.,]\d+)?/g;
  const norm = (s) => (globalThis.unicon ? unicon(s.trim().replace(/\s+/g, ' ')) : s.trim().replace(/\s+/g, ' ')); // 테마 아이콘은 기본 아이콘으로 되돌려 비교
  const IZ = (s, el) => (globalThis.iconize ? iconize(s, el) : s);
  // 숫자를 {n}으로 바꿔 사전에서 찾고, 번역문의 {n}에 원래 숫자를 되돌린다.
  function lookup(ko) {
    if (lang === 'ko') return null;
    const full = norm(ko), c = cache[lang]?.[full];
    if (c) return c;
    const nums = full.match(numRe) || [];
    const key = full.replace(numRe, '{n}'), d = DICT[key]?.[IDX[lang]];
    if (d) { let i = 0; return d.replace(/\{n\}/g, () => nums[i++] ?? ''); }
    return null;
  }

  const nodes = [];                                    // 번역한 글 노드와 속성 (원문 보관)
  const origText = new WeakMap(), lastSet = new WeakMap(), origAttr = new WeakMap();
  const pending = new Map();                           // 한국어 원문 → [적용 함수]
  let flushT = 0, busy = false, noKey = 0;

  const apply = (ko, tr, set) => set(tr);
  function textNode(n) {
    if (n.parentElement?.closest(SKIP)) return;
    if (lastSet.has(n) && lastSet.get(n) === n.data) { /* 우리가 바꾼 글 */ } else if (HANGUL.test(n.data)) { origText.set(n, n.data); nodes.push(n); } else if (!origText.has(n)) return;
    const ko = origText.get(n);
    if (ko === undefined) return;
    show(ko, (tr) => { const lead = ko.match(/^\s*/)[0], tail = ko.match(/\s*$/)[0]; const v = IZ(tr == null ? ko : lead + tr + tail, n.parentElement); if (n.data !== v) { lastSet.set(n, v); n.data = v; } });
  }
  function attrNode(el, a) {
    if (el.closest(SKIP)) return;
    const cur = el.getAttribute(a) || '';
    let o = origAttr.get(el); if (!o) origAttr.set(el, (o = {}));
    if (o[a] !== undefined && o.set?.[a] === cur) { /* 우리가 바꾼 속성 */ } else if (HANGUL.test(cur)) { o[a] = cur; nodes.push([el, a]); } else if (o[a] === undefined) return;
    show(o[a], (tr) => { const v = tr == null ? o[a] : tr; if (el.getAttribute(a) !== v) { (o.set ||= {})[a] = v; el.setAttribute(a, v); } });
  }
  function show(ko, set) {
    if (lang === 'ko') return set(null);
    const tr = lookup(ko);
    if (tr) return set(tr);
    set(null);
    const key = norm(ko);
    if (!pending.has(key)) pending.set(key, []);
    pending.get(key).push(set);
    clearTimeout(flushT); flushT = setTimeout(flush, 450);
  }
  function scan(root) {
    if (root.nodeType === 3) return textNode(root);
    if (root.nodeType !== 1 || root.closest?.(SKIP)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.currentNode; n; n = w.nextNode()) {
      if (n.nodeType === 3) textNode(n);
      else for (const a of ATTRS) if (n.hasAttribute?.(a)) attrNode(n, a);
    }
  }
  const retranslateAll = () => {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const x = nodes[i];
      if (Array.isArray(x)) { if (!x[0].isConnected) { nodes.splice(i, 1); continue; } attrNode(x[0], x[1]); } else { if (!x.isConnected) { nodes.splice(i, 1); continue; } textNode(x); }
    }
    scan(document.body); paintSwitcher();
  };

  async function flush() {
    if (busy || lang === 'ko' || !pending.size) return;
    if (!store.get('geminiKey', '')) { noKey = pending.size; paintSwitcher(); return; }
    busy = true; noKey = 0;
    const L = lang;
    try {
      while (pending.size && lang === L) {
        const batch = []; let chars = 0;
        for (const k of pending.keys()) { if (batch.length >= 30 || chars + k.length > 7000) break; batch.push(k); chars += k.length; }
        const r = await mkJson({
          contents: [{ role: 'user', parts: [{ text: `Translate the Korean text of a CELPIP English study app into ${NAMES[L]}. Items are UI labels, explanations and vocabulary notes for a learner.
Rules: keep English words, phrases, quoted English sentences and IPA exactly as they are (they are the study material). Keep emoji, numbers, symbols, line breaks and punctuation style. Keep the app terms Listening, Reading, Speaking, Writing, CELPIP, Part, Task, Summary, Template in English. Translate naturally and concisely; do not add or drop information.
Return every item once, with its id i and the translation t.
${JSON.stringify(batch.map((ko, i) => ({ i, ko })))}` }] }],
          generationConfig: { responseMimeType: 'application/json', responseSchema: { type: 'OBJECT', properties: { items: { type: 'ARRAY', items: { type: 'OBJECT', properties: { i: { type: 'INTEGER' }, t: { type: 'STRING' } }, required: ['i', 't'] } } }, required: ['items'] }, temperature: 0.1 },
        });
        const got = new Set();
        for (const it of r.items || []) { const ko = batch[it.i]; if (ko && it.t?.trim()) { (cache[L] ||= {})[ko] = it.t.trim(); got.add(ko); } }
        saveCache();
        for (const ko of batch) { const sets = pending.get(ko) || []; pending.delete(ko); if (got.has(ko) && lang === L) for (const s of sets) s(cache[L][ko]); }
      }
    } catch (e) { console.warn('번역 실패:', e.message); pending.clear(); noKey = -1; }
    busy = false; paintSwitcher();
  }

  // ---- 언어 선택 버튼
  let sw;
  function paintSwitcher() {
    if (!sw) return;
    sw.querySelector('button.cur').textContent = `🌐 ${LANGS[lang]}${pending.size || busy ? ' …' : ''}`;
    sw.querySelector('button.cur').title = noKey > 0 ? 'Gemini key needed to translate AI-written text' : noKey < 0 ? 'Translation failed, will retry on next change' : 'Language';
    sw.querySelectorAll('.lmenu button').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
  }
  function setLang(l) {
    lang = l; store.set('lang', l); document.documentElement.lang = l === 'zh' ? 'zh-CN' : l;
    pending.clear(); retranslateAll(); sw?.classList.remove('open');
    document.dispatchEvent(new CustomEvent('langchange', { detail: l }));
  }
  function mount() {
    sw = document.createElement('div'); sw.id = 'langsw'; sw.setAttribute('data-notrans', '');
    sw.innerHTML = `<button class="cur" aria-haspopup="menu"></button><div class="lmenu">${Object.entries(LANGS).map(([k, v]) => `<button data-lang="${k}">${v}</button>`).join('')}</div>`;
    sw.querySelector('.cur').onclick = (e) => { e.stopPropagation(); sw.classList.toggle('open'); };
    sw.querySelectorAll('.lmenu button').forEach((b) => (b.onclick = () => setLang(b.dataset.lang)));
    document.addEventListener('click', () => sw.classList.remove('open'));
    document.body.appendChild(sw);
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
    paintSwitcher();
  }

  let q = new Set(), qt = 0;
  const mo = new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'childList') m.addedNodes.forEach((n) => q.add(n));
      else if (m.type === 'characterData') q.add(m.target);
      else if (m.type === 'attributes') q.add(m.target);
    }
    if (lang === 'ko' || qt) return;
    qt = requestAnimationFrame(() => { qt = 0; const items = [...q]; q = new Set(); for (const n of items) { if (!n.isConnected) continue; if (n.nodeType === 1 && n.hasAttribute && ATTRS.some((a) => n.hasAttribute(a)) && !n.firstChild) { for (const a of ATTRS) if (n.hasAttribute(a)) attrNode(n, a); } else scan(n); } });
  });
  const start = () => { mount(); mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS }); if (lang !== 'ko') retranslateAll(); };
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
addEventListener('themechange', () => { try { retranslateAll(); } catch { /* 아이콘만 바뀜 */ } });
  globalThis.i18n = { get lang() { return lang; }, setLang, t: (ko) => (lang === 'ko' ? ko : lookup(ko) || ko) };
})();
