// 앱 설치: 휴대폰·PC에 설치해 브라우저 창 없이 연다.
// 설치 버튼(.installbtn)은 app.js가 그리고, 여기서는 누를 때의 동작과 보이기/숨기기를 맡는다.
(() => {
  const html = document.documentElement;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let ask = null;                                      // 브라우저가 준 설치 창
  const paint = () => html.classList.toggle('installed', standalone());
  paint();
  matchMedia('(display-mode: standalone)').addEventListener?.('change', paint);
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; });
  addEventListener('appinstalled', () => { ask = null; html.classList.add('installed'); });

  // 설치 창을 띄울 수 없는 브라우저에는 직접 설치하는 방법을 알려 준다.
  function steps() {
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return ['Safari에서 이 사이트를 엽니다.', '공유 버튼을 누릅니다.', '"홈 화면에 추가"를 누릅니다.'];
    if (/Android/.test(ua)) return ['Chrome에서 이 사이트를 엽니다.', '오른쪽 위 메뉴(⋮)를 누릅니다.', '"앱 설치" 또는 "홈 화면에 추가"를 누릅니다.'];
    if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) return ['위쪽 메뉴에서 "파일"을 누릅니다.', '"Dock에 추가"를 누릅니다.'];
    return ['Chrome 또는 Edge에서 이 사이트를 엽니다.', '주소창 오른쪽의 설치 아이콘을 누릅니다.', '"설치"를 누릅니다.'];
  }
  function guide() {
    const d = document.createElement('dialog'); d.className = 'key';
    d.innerHTML = `<form method="dialog"><h3>앱 설치</h3><ol>${steps().map((s) => `<li>${s}</li>`).join('')}</ol><p>이미 설치했다면 홈 화면이나 시작 메뉴에서 CELPIP Study를 여세요.</p><div class="tabs"><button class="btn primary">닫기</button></div></form>`;
    document.body.append(d); d.onclose = () => d.remove(); d.showModal();
  }
  document.addEventListener('click', async (e) => {
    if (!e.target.closest?.('.installbtn')) return;
    if (!ask) return guide();
    const p = ask; ask = null;                         // 설치 창은 한 번만 쓸 수 있다
    await p.prompt();
  });

  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch((e) => console.warn('오프라인 지원을 켜지 못했습니다:', e.message)));
})();
