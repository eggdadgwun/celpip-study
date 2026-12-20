// 테마(스킨) 선택: 기본 / 다크 / 숲 / 노을 / 바다. 선택은 이 브라우저에 저장된다.
(() => {
  const THEMES = [
    { id: 'classic', name: '기본', icon: '🎓', color: '#2563eb', bg: '#ffffff' },
    { id: 'dark', name: '다크', icon: '🌙', color: '#3b82f6', bg: '#0f1419' },
    { id: 'forest', name: '숲', icon: '🌲', color: '#2f855a', bg: '#f6faf5' },
    { id: 'sunset', name: '노을', icon: '🌅', color: '#e8590c', bg: '#fffaf5' },
    { id: 'ocean', name: '바다', icon: '🌊', color: '#0b7fab', bg: '#f3f8fc' },
  ];
  const cur = () => { let id = 'classic'; try { id = JSON.parse(localStorage.getItem('theme')) || 'classic'; } catch { /* 기본 */ } return THEMES.find((t) => t.id === id) || THEMES[0]; };

  // 테마별 아이콘 (기본 아이콘 → 테마 아이콘). 화면의 해당 이모지를 바꿔 보여 준다.
  const ICONS = {
    classic: {},
    dark: { '👂': '🎧', '📖': '💻', '✏️': '⌨️', '🎙️': '🎚️', '🏠': '🛰️', '⭐': '💎', '✨': '⚡', '📅': '🗓️', '🔑': '🗝️', '💡': '🔦', '📊': '📈', '📚': '🗄️', '🎬': '📼', '📜': '🧾', '🔊': '📡' },
    forest: { '👂': '🦉', '📖': '🍃', '✏️': '🌿', '🎙️': '🐦', '🏠': '🏡', '⭐': '🍀', '✨': '🌱', '📅': '🌾', '🔑': '🌰', '💡': '🌼', '📊': '🌳', '📚': '🍂', '🎬': '🦋', '📜': '🍁', '🔊': '🐸' },
    sunset: { '👂': '🎷', '📖': '🏞️', '✏️': '🖌️', '🎙️': '🎺', '🏠': '🌇', '⭐': '🧡', '✨': '🔥', '📅': '🌄', '🔑': '🏮', '💡': '🔆', '📊': '🔸', '📚': '🎨', '🎬': '🎞️', '📜': '🌆', '🔊': '🔔' },
    ocean: { '👂': '🐬', '📖': '🐚', '✏️': '⚓', '🎙️': '🐳', '🏠': '🏝️', '⭐': '🐠', '✨': '💠', '📅': '⛵', '🔑': '🧭', '💡': '💧', '📊': '🌊', '📚': '🦀', '🎬': '🐙', '📜': '🗺️', '🔊': '📯' },
  };
  const VS = /\uFE0F/g, bare = (e) => e.replace(VS, '');
  const REV = {}, KEYS = new Set(), DEF = {};
  for (const set of Object.values(ICONS)) for (const [k, v] of Object.entries(set)) { KEYS.add(bare(k)); DEF[bare(k)] = k; REV[bare(v)] = bare(k); }
  const ALLE = [...new Set([...KEYS, ...Object.keys(REV)])].sort((a, b) => b.length - a.length);
  const RX = new RegExp('(' + ALLE.join('|') + ')\\uFE0F?', 'g');
  const mapOf = () => { const m = {}; for (const [k, v] of Object.entries(ICONS[cur().id] || {})) m[bare(k)] = v; return m; };
  // 어느 테마의 아이콘이든 기본 아이콘으로 되돌린다 (사전·번역 키 비교용)
  globalThis.unicon = (str) => String(str).replace(RX, (m, e) => REV[e] || m);
  globalThis.iconize = (str) => { const m = mapOf(); return String(str).replace(RX, (x, e) => { const k = REV[e] || e; return m[k] ?? (k === e ? x : DEF[k]); }); };
  const SKIPI = 'script,style,textarea,[data-noicon]';
  function walkIcons(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (!root.parentElement?.closest(SKIPI) && RX.test(root.data)) { RX.lastIndex = 0; const v = iconize(root.data); if (v !== root.data) root.data = v; } RX.lastIndex = 0; return; }
    if (root.nodeType !== 1 || root.closest?.(SKIPI)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) walkIcons(n);
  }
  let iconObs = null;
  function paintIcons() {
    iconObs?.disconnect(); iconObs = null;
    dispatchEvent(new Event('themechange'));
    walkIcons(document.body);
    if (cur().id === 'classic') return;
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
    l.href = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${t.color}"/><text x="32" y="45" font-size="36" text-anchor="middle">${t.icon}</text></svg>`);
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
