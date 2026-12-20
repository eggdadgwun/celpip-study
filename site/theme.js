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
  function apply(t) {
    document.documentElement.dataset.theme = t.id;
    let m = document.querySelector('meta[name=theme-color]');
    if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.append(m); }
    m.content = t.bg;
    let l = document.querySelector('link[rel=icon]');
    if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.append(l); }
    l.href = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${t.color}"/><text x="32" y="45" font-size="36" text-anchor="middle">${t.icon}</text></svg>`);
    const b = document.querySelector('#themebtn'); if (b) b.textContent = t.icon;
  }
  apply(cur());
  function mount() {
    const wrap = document.createElement('div'); wrap.id = 'themesw';
    wrap.innerHTML = `<button id="themebtn" title="Theme" aria-label="Theme">${cur().icon}</button><div class="tmenu">${THEMES.map((t) => `<button data-th="${t.id}"><i style="background:${t.color}"></i><span class="tn">${t.name}</span><span class="ti">${t.icon}</span></button>`).join('')}</div>`;
    document.body.append(wrap);
    const mark = () => wrap.querySelectorAll('[data-th]').forEach((b) => b.classList.toggle('on', b.dataset.th === cur().id));
    mark();
    wrap.querySelector('#themebtn').onclick = (e) => { e.stopPropagation(); wrap.classList.toggle('open'); };
    wrap.querySelectorAll('[data-th]').forEach((b) => (b.onclick = () => { const t = THEMES.find((x) => x.id === b.dataset.th); try { localStorage.setItem('theme', JSON.stringify(t.id)); } catch { /* 저장 실패는 무시 */ } apply(t); mark(); wrap.classList.remove('open'); }));
    document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) wrap.classList.remove('open'); });
  }
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);
})();
