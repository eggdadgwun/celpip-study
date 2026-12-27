// 영어 문장을 드래그해서 선택하면 선택한 언어로 번역을 말풍선으로 보여 줍니다.
(() => {
  const NAMES = { ko: 'Korean (한국어)', zh: 'Simplified Chinese (简体中文)', en: 'English', fr: 'French (français)' };
  const MAXC = 1500, CACHE_MAX = 300;
  let tip = null, timer = 0, curText = '', seq = 0;
  const lang = () => globalThis.i18n?.lang || 'ko';
  const cache = () => store.get('selCache', {});
  const putCache = (k, v) => { const c = cache(); c[k] = v; const ks = Object.keys(c); if (ks.length > CACHE_MAX) for (const x of ks.slice(0, ks.length - CACHE_MAX)) delete c[x]; store.set('selCache', c); };
  const hide = () => { seq++; curText = ''; if (tip) { tip.remove(); tip = null; } };
  const T = (ko) => globalThis.i18n?.t(ko) || ko;

  function place(rect) {
    if (!tip) return;
    const w = Math.min(380, innerWidth - 16);
    tip.style.width = w + 'px';
    let x = Math.max(8, Math.min(innerWidth - w - 8, rect.left + rect.width / 2 - w / 2));
    tip.style.left = x + 'px';
    const h = tip.offsetHeight;
    let y = rect.top - h - 10, below = false;
    if (y < 8) { y = rect.bottom + 10; below = true; }
    tip.style.top = y + 'px';
    tip.classList.toggle('below', below);
  }
  function show(rect, html, cls) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'seltip'; tip.setAttribute('data-notrans', ''); document.body.appendChild(tip); }
    tip.className = 'seltip ' + (cls || '');
    tip.innerHTML = html;
    place(rect);
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  async function translate(text, L) {
    const key = L + '|' + text, hit = cache()[key];
    if (hit) return hit;
    if (!store.get('geminiKey', '')) throw new Error('nokey');
    const r = await mkJson({
      contents: [{ role: 'user', parts: [{ text: `Translate this English text from a CELPIP study lesson into ${NAMES[L]}. Translate faithfully and naturally; keep names, numbers and formatting. Return only JSON {"t": translation}.\n\n${text}` }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: { type: 'OBJECT', properties: { t: { type: 'STRING' } }, required: ['t'] }, temperature: 0.2 },
    });
    const t = (r.t || '').trim();
    if (!t) throw new Error('empty');
    putCache(key, t);
    return t;
  }

  function check() {
    const sel = getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return hide();
    const text = (globalThis.unicon ? unicon(sel.toString()) : sel.toString()).replace(/\s+/g, ' ').trim();
    const an = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
    if (!an || an.closest('input,textarea,[contenteditable="true"],#langsw,.seltip,dialog')) return;
    const latin = (text.match(/[A-Za-z]/g) || []).length, hangul = (text.match(/[가-힣]/g) || []).length;
    if (text.split(' ').length < 2 || latin < 4 || hangul > latin * 0.3) return hide();
    const t = text.slice(0, MAXC), L = lang();
    if (t + L === curText) return;
    curText = t + L;
    const my = ++seq, rect = sel.getRangeAt(0).getBoundingClientRect();
    show(rect, `<span class="ld">${esc(T('번역 중…'))}</span>`, 'load');
    translate(t, L).then((tr) => {
      if (my !== seq) return;
      show(rect, `<div class="tr">${esc(tr)}</div>${t.length < text.length ? '<small>…</small>' : ''}`);
    }).catch((e) => {
      if (my !== seq) return;
      const msg = e.message === 'nokey' ? '번역하려면 🔑 API 키(Gemini)가 필요합니다.' : '번역하지 못했습니다. 다시 선택해 보세요.';
      curText = '';
      show(rect, `<span class="ld">${esc(T(msg))}</span>`, 'err');
    });
  }
  const sched = () => { clearTimeout(timer); timer = setTimeout(check, 350); };
  document.addEventListener('selectionchange', sched);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  document.addEventListener('scroll', () => { if (tip) { const sel = getSelection(); if (sel && sel.rangeCount && !sel.isCollapsed) place(sel.getRangeAt(0).getBoundingClientRect()); else hide(); } }, true);
  document.addEventListener('mousedown', (e) => { if (tip && !e.target.closest('.seltip')) { /* 새 선택이 시작되면 닫기 */ hide(); } });
})();
