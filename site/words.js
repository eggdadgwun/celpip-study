// 생성 스크립트의 glossary 키와 화면의 단어 키가 같아야 한다.
globalThis.wordKey = (w) => w.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^a-z0-9$]+|[^a-z0-9%]+$/g, '');
globalThis.splitWords = (t) => t.trim().split(/\s+/);
// 단어 길이와 문장부호로 읽는 시간의 비중을 추정한다.
globalThis.wordWeight = (w) => w.length + 2 + (/[.?!]["')]*$/.test(w) ? 6 : /[,;:]$/.test(w) ? 3 : 0);
globalThis.turnWeight = (t) => splitWords(t.text).reduce((n, w) => n + wordWeight(w), 6);
// 음성에서 찾은 무음 구간을 이용해 화자별 [시작, 끝] 시간을 맞춘다. silences = [[start, end], ...]
globalThis.alignTurns = (turns, duration, silences = []) => {
  const weights = turns.map(turnWeight);
  const times = [];
  const lead = silences.find((s) => s[0] < 0.1);
  let start = lead ? lead[1] : 0, from = 0;
  for (let k = 0; k < turns.length; k++) {
    if (k === turns.length - 1) { times.push([start, duration]); break; }
    const rest = weights.slice(k).reduce((a, b) => a + b, 0);
    const len = ((duration - start) * weights[k]) / rest;
    const expected = start + len;
    const window = Math.max(1.5, Math.min(4, len * 0.5));
    let best = -1, score = -Infinity;
    for (let i = from; i < silences.length; i++) {
      const [a, b] = silences[i], off = Math.abs((a + b) / 2 - expected);
      if (a <= start + 0.2 || b >= duration - 0.1 || off > window) continue;
      const v = (b - a) * 3 - off;
      if (v > score) { score = v; best = i; }
    }
    const [end, next] = best < 0 ? [expected, expected] : silences[best];
    if (best >= 0) from = best + 1;
    times.push([start, end].map((x) => Math.round(x * 100) / 100));
    start = next;
  }
  return times;
};

// 소리가 작은 구간(무음)과 마지막으로 소리가 난 시각을 찾는다. f = Float32Array(mono)
globalThis.findSilences = (f, sr, db = -35, min = 0.15) => {
  const hop = Math.max(1, Math.round(sr * 0.01)), th = 10 ** (db / 20), sil = [];
  let from = null, lastSound = 0;
  for (let i = 0; i + hop <= f.length; i += hop) {
    let s = 0;
    for (let j = i; j < i + hop; j++) s += f[j] * f[j];
    const quiet = Math.sqrt(s / hop) < th, at = i / sr;
    if (quiet && from === null) from = at;
    if (!quiet) { lastSound = at + 0.01; if (from !== null) { if (at - from >= min) sil.push([Math.round(from * 100) / 100, Math.round(at * 100) / 100]); from = null; } }
  }
  return { sil, lastSound };
};
// 구간 [s, e] 안에서 단어별 시작 시간을 구한다. silences = 무음 [[시작, 끝], ...], paraEnds = 문단 마지막 단어의 번호.
// 문장부호와 무음을 앞에서부터 하나씩 맞추면 한 번의 실수가 뒤로 밀리므로, 가능한 짝을 모두 비교해 전체가 가장 자연스러운 것을 고른다.
globalThis.alignWords = (words, s, e, silences = [], paraEnds = new Set()) => {
  const n = words.length;
  const lead = silences.find((x) => x[0] <= s + 0.05 && x[1] < e); if (lead) s = Math.max(s, lead[1]);
  const sil = silences.filter(([a, b]) => a > s + 0.05 && b < e - 0.05), sums = (xs) => xs.reduce((r, x) => (r.push(r[r.length - 1] + x), r), [0]);
  // 쉼을 뺀 '소리 나는 시간'은 글자 수에 거의 비례한다.
  const cum = sums(words.map((w) => w.replace(/[^\p{L}\p{N}]/gu, '').length + 2 + 4 * (w.match(/\d/g) || []).length));
  const quiet = sums(sil.map(([a, b]) => b - a));
  const rate = cum[n] / Math.max(0.1, e - s - quiet[sil.length]);
  // 쉼이 올 만한 자리: 문단 끝 3, 문장 끝 2, 쉼표 1
  const kind = (i) => (paraEnds.has(i) ? 3 : /[.?!]["')”’]*$/.test(words[i]) ? 2 : /[,;:—]["')”’]*$/.test(words[i]) ? 1 : 0);
  const pts = []; for (let i = 0; i < n - 1; i++) if (kind(i)) pts.push(i);
  const P = pts.length, Q = sil.length;
  const skipped = sums(pts.map((i) => [0, 0.3, 3, 6][kind(i)]));                       // 쉼 없이 지나간 문장부호의 벌점
  const unused = sums(sil.map(([a, b]) => 4 * Math.max(0, b - a - 0.1)));              // 문장부호가 없는 곳의 긴 쉼의 벌점
  const said = (p) => (p < 0 ? 0 : p >= P ? cum[n] : cum[pts[p] + 1]);
  const heard = (q) => (q < 0 ? 0 : q >= Q ? e - s - quiet[Q] : sil[q][0] - s - quiet[q]);
  const fit = (p, q) => {
    const len = sil[q][1] - sil[q][0], k = kind(pts[p]);
    return k === 3 ? 4 * Math.max(0, 0.7 - len) : k === 2 ? 4 * Math.max(0, 0.35 - len) : 2 * Math.max(0, len - 0.5);
  };
  // best[p][q]: p번째 문장부호를 q번째 무음에 맞췄을 때의 가장 낮은 벌점. (-1, -1)은 시작, (P, Q)는 끝.
  const best = {}, prev = {}; best[-1] = { [-1]: 0 };
  const visit = (p, q) => {
    let low = Infinity, from = null;
    for (let i = p - 1; i >= -1 && i >= p - 14; i--) for (let j = q - 1; j >= -1 && j >= q - 20; j--) {
      const c = best[i]?.[j]; if (c === undefined) continue;
      const want = (said(p) - said(i)) / rate, got = heard(q) - heard(j);
      const v = c + (got - want) ** 2 / (0.1 * (want + 0.3)) + skipped[p] - skipped[i + 1] + unused[q] - unused[j + 1];
      if (v < low) { low = v; from = [i, j]; }
    }
    if (from) { (best[p] ||= {})[q] = low + (p < P ? fit(p, q) : 0); (prev[p] ||= {})[q] = from; }
  };
  for (let p = 0; p < P; p++) for (let q = 0; q < Q; q++) visit(p, q);
  visit(P, Q);
  const cuts = []; for (let k = prev[P]?.[Q]; k && k[0] >= 0; k = prev[k[0]][k[1]]) cuts.unshift(k);
  const starts = new Array(n); let c = 0, t0 = s, q0 = 0;
  // 맞춘 쉼과 쉼 사이는 글자 수대로 나누고, 그 안에 남은 쉼은 건너뛴다.
  const fill = (a, b, t1, q1) => {
    const inner = sil.slice(q0, q1), total = t1 - t0 - inner.reduce((x, [u, v]) => x + v - u, 0), W = cum[b + 1] - cum[a] || 1;
    for (let i = a; i <= b; i++) { let t = t0 + (total * (cum[i] - cum[a])) / W; if (i > a) for (const [u, v] of inner) if (u <= t) t += v - u; starts[i] = t; }
  };
  for (const [p, q] of cuts) { fill(c, pts[p], sil[q][0], q); c = pts[p] + 1; t0 = sil[q][1]; q0 = q + 1; }
  if (c < n) fill(c, n - 1, e, Q);
  return starts;
};
