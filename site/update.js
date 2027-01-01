// 서버(사이트)에 새 문제·새 버전이 올라오면 알려 주고, 업데이트 버튼을 활성화한다.
// 열려 있는 동안 5분마다, 그리고 탭으로 돌아올 때마다 확인한다. 버튼을 눌러야만 새로고침한다(풀던 문제를 갑자기 닫지 않는다).
(() => {
  const WATCH = ['data/index.json', 'data/reading/index.json', 'data/speaking/index.json', 'data/writing/index.json', 'data/config.json', 'index.html', 'app.js', 'make.js', 'kit.js', 'trends.js', 'games.js', 'gamewords.js', 'style.css'];
  const EVERY = 5 * 60 * 1000;
  let base = null, has = false, busy = false, btn = null;
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; };

  async function sig() {
    const parts = await Promise.all(WATCH.map(async (u) => {
      try {
        const r = await fetch(`${u}?_=${Date.now()}`, { cache: 'no-store' });
        if (!r.ok) return `${u}:${r.status}`;
        const t = await r.text();            // 내용 해시: ETag가 없는 서버에서도 동작
        return `${u}:${t.length}:${hash(t)}`;
      } catch { return null; }              // 오프라인이면 건너뜀
    }));
    return parts.includes(null) ? null : parts.join('|');
  }
  const T = (ko) => globalThis.i18n?.t(ko) || ko;
  function paint() {
    if (!btn) return;
    btn.disabled = !has;
    btn.classList.toggle('on', has);
    btn.textContent = has ? `🔄 ${T('업데이트')}` : `✓ ${T('최신')}`;
    btn.title = has ? T('새 업데이트가 있습니다. 눌러서 새로고침') : T('최신 상태입니다');
  }
  function toast() {
    let t = document.querySelector('#updtoast');
    if (!t) { t = document.createElement('div'); t.id = 'updtoast'; t.setAttribute('data-notrans', ''); document.body.append(t); }
    t.innerHTML = `<span>${T('새 업데이트가 있습니다.')}</span> <button type="button">${T('업데이트')}</button> <i role="button" aria-label="close">×</i>`;
    t.querySelector('button').onclick = () => location.reload();
    t.querySelector('i').onclick = () => t.remove();
  }
  async function check(force) {
    if (busy) return has; busy = true;
    try {
      const s = await sig();
      if (s == null) return has;
      if (base == null) base = s;
      else if (s !== base && !has) { has = true; paint(); toast(); }
    } finally { busy = false; }
    return has;
  }
  globalThis.checkUpdate = check;
  function mount() {
    btn = document.createElement('button'); btn.id = 'updbtn'; btn.type = 'button'; btn.setAttribute('data-notrans', '');
    btn.onclick = () => { if (has) location.reload(); };
    document.body.append(btn); paint();
    check();
    setInterval(() => check(), EVERY);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    addEventListener('online', () => check());
    document.addEventListener('langchange', () => { paint(); if (document.querySelector('#updtoast')) toast(); });
  }
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);
})();
