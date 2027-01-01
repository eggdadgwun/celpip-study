// 테마(스킨) 선택: 기본 / 다크 / 숲 / 노을 / 바다. 선택은 이 브라우저에 저장된다.
(() => {
  // icon은 글꼴 icons.woff2의 글자, path는 탭 아이콘(favicon)용 같은 그림이다.
  const THEMES = [
    { id: 'classic', name: '기본', icon: '\uE160', color: '#2447f5', bg: '#f3f3f1', path: 'M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0zM22 10v6M6 12.5V16a6 3 0 0 0 12 0v-3.5' },
    { id: 'dark', name: '다크', icon: '\uE161', color: '#8ea6ff', bg: '#0d0e11', path: 'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401' },
    { id: 'forest', name: '숲', icon: '\uE162', color: '#1c6b49', bg: '#f0f2ec', path: 'm17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7zM12 22v-3' },
    { id: 'sunset', name: '노을', icon: '\uE163', color: '#d64a12', bg: '#f6f1ec', path: 'M12 9V3M15 6l-3 3-3-3M16 17a4 4 0 0 0-8 0M19.07 9.93l-1.41 1.41M2 17h2M20 17h2M22 21H2M4.93 9.93l1.41 1.41' },
    { id: 'ocean', name: '바다', icon: '\uE164', color: '#0a6a8c', bg: '#edf2f4', path: 'M2 5q2.5 2 5 0t5 0 5 0 5 0M2 12q2.5 2 5 0t5 0 5 0 5 0M2 19q2.5 2 5 0t5 0 5 0 5 0' },
  ];
  const cur = () => { let id = 'classic'; try { id = JSON.parse(localStorage.getItem('theme')) || 'classic'; } catch { /* 기본 */ } return THEMES.find((t) => t.id === id) || THEMES[0]; };

  // 코드에는 이모지·기호로 적고, 화면에서는 선 아이콘 글꼴(icons.woff2, Lucide)의 글자로 바꿔 보여 준다.
  // 순서는 scripts/build-icons.py와 같아야 한다.
  const THEMED = ['👂', '📖', '✏️', '🎙️', '⭐', '✨'];   // 테마마다 다른 그림
  const FIXED = ['🏠', '📅', '🔑', '💡', '📊', '📚', '🎬', '📜', '🔊', '🔀', '🗑', '🃏', '👁', '📌', '🔐', '🌐', '🔄'];
  const MARKS = ['❚❚', '▷|', '☰', '☁', '↻', '↺', '←', '→', '↗', '✓', '✕', '▴', '▾', '⌄', '▶', '▷', '⏸', '■', '⏮', '⏭', '☑', '★', '☆', '☻'];   // 글에도 나올 수 있어 버튼·제목 안에서만 바꾼다
  const bare = (e) => e.replace(/\uFE0F/g, ''), chr = (n) => String.fromCharCode(n);
  const REV = {}, GLYPH = {};                          // 아이콘 글자 → 이모지, 이모지 → 테마 순서대로의 아이콘 글자
  THEMED.forEach((k, i) => { GLYPH[bare(k)] = THEMES.map((_, t) => chr(0xE000 + i * 5 + t)); });
  FIXED.forEach((k, i) => { GLYPH[bare(k)] = THEMES.map(() => chr(0xE100 + i)); });
  MARKS.forEach((k, i) => { GLYPH[bare(k)] = THEMES.map(() => chr(0xE120 + i)); });
  for (const k of [...THEMED, ...FIXED, ...MARKS]) for (const g of GLYPH[bare(k)]) REV[g] = k;
  const rx = (keys) => new RegExp('(' + keys.map((k) => bare(k).replace(/[|]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|') + '|[\\uE000-\\uE15F])\\uFE0F?', 'g');
  const RX_ANY = rx([...THEMED, ...FIXED]), RX_UI = rx([...THEMED, ...FIXED, ...MARKS]);
  const UI = 'button,summary,h1,h2,h3,h4,.ico,.ck,.mark,.face,.adel,.def a';
  // 아이콘 글자를 원래 이모지로 되돌린다 (사전·번역 키 비교, 화면 글을 읽어 저장할 때)
  globalThis.unicon = (str) => String(str).replace(/[\uE000-\uE15F]/g, (g) => REV[g] || g);
  // el: 글이 들어 있는 요소. 학습 자료 안이면 그대로 둔다.
  globalThis.iconize = (str, el) => {
    if (el?.closest(SKIPI)) return String(str);
    const t = THEMES.indexOf(cur());
    return String(str).replace(el?.closest(UI) ? RX_UI : RX_ANY, (m, e) => GLYPH[bare(REV[e] || e)]?.[t] || m);
  };
  const SKIPI = 'script,style,textarea,[data-noicon],.w,.sent,.emo,.prompt,.doc,.mail,.flyer .biz p,blockquote';
  function walkIcons(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (root.parentElement) { const v = iconize(root.data, root.parentElement); if (v !== root.data) root.data = v; } return; }
    if (root.nodeType !== 1 || root.closest('script,style,textarea,[data-noicon]')) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) walkIcons(n);
  }
  let iconObs = null;
  function paintIcons() {
    iconObs?.disconnect(); iconObs = null;
    dispatchEvent(new Event('themechange'));
    walkIcons(document.body);
    iconObs = new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') walkIcons(m.target); else m.addedNodes.forEach((n) => walkIcons(n)); } });
    iconObs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  function apply(t) {
    document.documentElement.dataset.theme = t.id;
    let m = document.querySelector('meta[name=theme-color]');
    if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.append(m); }
    m.content = t.bg;
    let l = document.querySelector('link[rel=icon]');
    if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.append(l); }
    l.href = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${t.color}"/><path transform="translate(12.8 12.8) scale(1.6)" d="${t.path}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
    const b = document.querySelector('#themebtn'); if (b) b.textContent = t.icon;
    if (document.body) paintIcons();
  }
  apply(cur());
  function mount() {
    const wrap = document.createElement('div'); wrap.id = 'themesw'; wrap.setAttribute('data-noicon', '');
    wrap.innerHTML = `<button id="themebtn" title="Theme" aria-label="Theme">${cur().icon}</button><div class="tmenu">${THEMES.map((t) => `<button data-th="${t.id}"><i style="background:${t.color}"></i><span class="tn">${t.name}</span><span class="ti">${t.icon}</span></button>`).join('')}</div>`;
    document.body.append(wrap);
    const mark = () => wrap.querySelectorAll('[data-th]').forEach((b) => b.classList.toggle('on', b.dataset.th === cur().id));
    mark();
    wrap.querySelector('#themebtn').onclick = (e) => { e.stopPropagation(); wrap.classList.toggle('open'); };
    wrap.querySelectorAll('[data-th]').forEach((b) => (b.onclick = () => { const t = THEMES.find((x) => x.id === b.dataset.th); try { localStorage.setItem('theme', JSON.stringify(t.id)); } catch { /* 저장 실패는 무시 */ } apply(t); mark(); wrap.classList.remove('open'); }));
    document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) wrap.classList.remove('open'); });
  }
  if (document.body) mount(); else addEventListener('DOMContentLoaded', () => { mount(); paintIcons(); });
})();
