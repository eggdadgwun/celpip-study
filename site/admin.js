// Admin: 저장소에 쓰기 권한이 있는 GitHub 계정(토큰)으로 로그인하면
//  - 사이트 전체 Level(자동 생성 + 수동 생성 기본값)을 바꾸고
//  - 자동·수동으로 만들어진 Part를 지울 수 있다.
// 정적 사이트라 서버가 없으므로 "권한"은 GitHub가 판단한다. 토큰에 쓰기 권한이 없으면 화면에서 열어도 저장소는 바뀌지 않는다.
(() => {
  globalThis.SITE_CFG = {};
  globalThis.ADMIN_HIDE = new Set();
  const BANDS = ['5-6', '7-8', '9-10', '11-12', '8-12'];
  const isAdmin = () => !!store.get('admin', null) && !!store.get('ghToken', '');
  globalThis.isAdmin = isAdmin;
  fetch('data/config.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).then((c) => { if (c && BANDS.includes(c.level)) globalThis.SITE_CFG = c; }).catch(() => {});

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (msg, ms = 4000) => {
    let t = document.querySelector('#adminst');
    if (!t) { t = document.createElement('div'); t.id = 'adminst'; t.setAttribute('data-notrans', ''); document.body.append(t); }
    t.textContent = msg; t.style.display = 'block'; clearTimeout(t._t); if (ms) t._t = setTimeout(() => (t.style.display = 'none'), ms);
  };

  // ---- 서버(data 브랜치) 편집: build가 돌려주는 [{path,text}|{path,remove:true}]를 한 커밋으로 올린다
  async function adminCommit(build, message, note = () => {}) {
    note('서버 상태 확인 중');
    const ref = await gh(`git/ref/heads/${GH_BRANCH}`);
    const parent = ref.object.sha, base = (await gh(`git/commits/${parent}`)).tree.sha;
    const full = await gh(`git/trees/${base}?recursive=1`);
    const paths = full.tree.filter((t) => t.type === 'blob').map((t) => t.path);
    const read = (p) => gh(`contents/${p.split('/').map(encodeURIComponent).join('/')}?ref=${GH_BRANCH}`, { raw: true, soft404: true });
    const edits = await build({ paths, read });
    if (!edits.length) return false;
    const tree = [];
    for (const e of edits) {
      if (e.remove) tree.push({ path: e.path, mode: '100644', type: 'blob', sha: null });
      else tree.push({ path: e.path, mode: '100644', type: 'blob', sha: (await gh('git/blobs', { method: 'POST', body: { content: utf8b64(e.text), encoding: 'base64' } })).sha });
    }
    note('커밋 만드는 중');
    const t = await gh('git/trees', { method: 'POST', body: { base_tree: base, tree } });
    const c = await gh('git/commits', { method: 'POST', body: { message, tree: t.sha, parents: [parent] } });
    await gh(`git/refs/heads/${GH_BRANCH}`, { method: 'PATCH', body: { sha: c.sha } });
    note('사이트 배포 요청 중');
    try { await gh('actions/workflows/deploy-site.yml/dispatches', { method: 'POST', body: { ref: 'main' } }); } catch { /* 배포는 다음 push 때 따라온다 */ }
    return true;
  }

  async function applyLevel(level, note) {
    if (!BANDS.includes(level)) throw new Error('수준 값이 올바르지 않습니다.');
    await adminCommit(async () => [{ path: 'config.json', text: JSON.stringify({ level, updated: new Date().toISOString() }) }], `config: level ${level}`, note);
    globalThis.SITE_CFG = { level };
  }

  const DIRS = { L: '', R: 'reading/', S: 'speaking/', W: 'writing/' };
  async function deleteServerPart(skill, date, part, note) {
    const dir = DIRS[skill], idxPath = `${dir}index.json`, lessonPath = `${dir}${date}/lesson.json`, folder = `${dir}${date}/`;
    return adminCommit(async ({ paths, read }) => {
      const edits = [];
      const lessonText = await read(lessonPath);
      let lesson = null; try { lesson = JSON.parse(lessonText); } catch { /* 없으면 인덱스만 고친다 */ }
      let idx = []; try { idx = JSON.parse((await read(idxPath)) || '[]'); } catch { idx = []; }
      const rest = lesson ? (lesson.parts || []).filter((p) => p.part !== part) : [];
      if (!rest.length) {
        for (const p of paths) if (p.startsWith(folder)) edits.push({ path: p, remove: true });
      } else {
        lesson.parts = rest;
        const text = JSON.stringify(lesson);
        edits.push({ path: lessonPath, text });
        for (const p of paths) if (p.startsWith(folder) && p !== lessonPath && !text.includes(p.slice(folder.length))) edits.push({ path: p, remove: true });
      }
      const next = idx.map((d) => (d.date === date ? { ...d, parts: (d.parts || []).filter((p) => p.part !== part) } : d)).filter((d) => d.parts && d.parts.length);
      edits.push({ path: idxPath, text: JSON.stringify(next, null, 1) });
      return edits;
    }, `admin: remove ${skill}${part} ${date}`, note);
  }

  async function adminDelete(skill, date, part) {
    const label = `${skill}${part} · ${dlabel(date)}`;
    const custom = isCustom(date), id = date.slice(3), remote = custom && remoteIdx.some((r) => r.id === id);
    if (!confirm(`${label}\n\n이 문제를 지울까요? ${custom ? (remote ? '서버에서 내리고 이 브라우저의 원본도 지웁니다.' : '이 브라우저에 저장된 문제를 지웁니다.') : '서버(저장소)에서 지워지며 되돌릴 수 없습니다.'}`)) return;
    try {
      toast('지우는 중…', 0);
      if (custom) {
        if (remote) await unpublishCustom(date, (m) => toast(m, 0));
        await deleteCustom(date);
      } else {
        await deleteServerPart(skill, date, part, (m) => toast(m, 0));
        ADMIN_HIDE.add(`${skill}|${date}|${part}`);
      }
      toast(custom ? '지웠습니다.' : '지웠습니다. 사이트 배포(1~2분) 후 다른 기기에서도 사라집니다.', 6000);
      const nextItem = allOf(nav.part).at(-1);
      if (nav.date === date && nav.part === part) { if (nextItem) goto(`${nav.skill}${nav.part}/${nextItem.date}`); else drawNav(); } else drawList();
    } catch (e) { toast(`실패: ${e.message}`, 8000); }
  }
  globalThis.adminDelete = adminDelete;

  // ---- 로그인 / 패널
  function dlg(html) {
    document.querySelector('dialog.key')?.remove();
    const d = document.createElement('dialog'); d.className = 'key'; d.innerHTML = html; document.body.append(d);
    d.addEventListener('close', () => d.remove()); d.showModal(); return d;
  }
  function loginDialog() {
    const d = dlg(`<form method="dialog"><h3>🔐 Admin 로그인</h3><p>이 사이트 저장소에 <b>쓰기 권한(Contents, Actions)</b>이 있는 GitHub 토큰으로 로그인합니다. 관리자가 아닌 토큰은 거절됩니다. 토큰은 이 브라우저에만 저장됩니다.</p>
      <input id="ar" type="text" autocomplete="off" placeholder="owner/repo" aria-label="repository"><input id="at" type="password" autocomplete="off" placeholder="github_pat_..." aria-label="GitHub token">
      <p id="aerr" class="err" style="display:none"></p>
      <div class="tabs"><button class="btn primary" id="alogin" value="x">로그인</button><button class="btn" value="cancel">닫기</button></div></form>`);
    d.querySelector('#ar').value = ghRepo(); d.querySelector('#at').value = store.get('ghToken', '');
    d.querySelector('#alogin').onclick = async (e) => {
      e.preventDefault();
      const r = d.querySelector('#ar').value.trim(), t = d.querySelector('#at').value.trim(), er = d.querySelector('#aerr');
      const fail = (m) => { er.textContent = m; er.style.display = 'block'; };
      if (!/^[\w.-]+\/[\w.-]+$/.test(r) || !t) return fail('저장소(owner/repo)와 토큰을 입력하세요.');
      er.style.display = 'none'; e.target.disabled = true;
      try {
        const H = { Authorization: `Bearer ${t}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
        const res = await fetch(`https://api.github.com/repos/${r}`, { headers: H });
        if (res.status === 401) return fail('토큰이 올바르지 않거나 만료되었습니다.');
        if (!res.ok) return fail(`저장소를 확인하지 못했습니다 (HTTP ${res.status}).`);
        const j = await res.json();
        if (!(j.permissions && (j.permissions.push || j.permissions.admin))) return fail('이 토큰은 저장소에 쓰기 권한이 없어 Admin이 될 수 없습니다.');
        let login = ''; try { login = (await (await fetch('https://api.github.com/user', { headers: H })).json()).login || ''; } catch { /* 선택 */ }
        store.set('ghRepo', r); store.set('ghToken', t); store.set('admin', { login, at: Date.now() });
        d.close(); paint(); drawList?.(); toast(`Admin 로그인: ${login || r}`);
      } catch { fail('네트워크 문제로 확인하지 못했습니다.'); } finally { e.target.disabled = false; }
    };
  }
  function panelDialog() {
    const a = store.get('admin', {}), cur = (globalThis.SITE_CFG.level) || '8-12';
    const d = dlg(`<form method="dialog"><h3>🔐 Admin ${a.login ? `· ${esc(a.login)}` : ''}</h3>
      <p><b>전체 Level</b> — 자동 생성(매일)과 모든 방문자의 Generation 기본 수준이 됩니다. 이미 만들어진 문제는 바뀌지 않습니다.</p>
      <div class="tabs"><select id="alv">${BANDS.map((b) => `<option value="${b}" ${b === cur ? 'selected' : ''}>CELPIP ${b === '8-12' ? '8–12 (다양)' : b}</option>`).join('')}</select><button class="btn primary" id="aapply" value="x">적용</button></div>
      <p id="ast" class="hint"></p>
      <p><b>문제 지우기</b> — 왼쪽 문제 목록의 각 문제 오른쪽에 있는 🗑 버튼을 누르세요.</p>
      <div class="tabs"><button class="btn" id="alogout" value="x">로그아웃</button><button class="btn" value="cancel">닫기</button></div></form>`);
    d.querySelector('#aapply').onclick = async (e) => {
      e.preventDefault(); const st = d.querySelector('#ast'), b = e.target; b.disabled = true;
      try { await applyLevel(d.querySelector('#alv').value, (m) => (st.textContent = m)); st.textContent = '적용했습니다. 배포가 끝나면 모든 방문자에게 반영됩니다.'; }
      catch (er) { st.textContent = `실패: ${er.message}`; } finally { b.disabled = false; }
    };
    d.querySelector('#alogout').onclick = (e) => { e.preventDefault(); store.set('admin', null); d.close(); paint(); drawList?.(); };
  }

  function paint() {
    let b = document.querySelector('#adminbtn');
    if (!b) { b = document.createElement('button'); b.id = 'adminbtn'; b.setAttribute('data-notrans', ''); b.onclick = () => (isAdmin() ? panelDialog() : loginDialog()); document.body.append(b); }
    b.textContent = isAdmin() ? '🔐 Admin ✓' : '🔐'; b.title = isAdmin() ? 'Admin' : 'Admin login'; b.classList.toggle('on', isAdmin());
  }
  const start = () => paint();
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
})();
