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
// 한 화자 구간 [s, e] 안에서 단어별 시작 시간을 구한다. 문장부호 위치에서 실제 쉼(무음)을 찾아 맞춘다.
globalThis.alignWords = (words, s, e, silences = []) => {
  const n = words.length, w = words.map(wordWeight), starts = new Array(n);
  const strength = (x) => (/[.?!]["')]*$/.test(x) ? 2 : /[,;:]$/.test(x) ? 1 : 0);
  const extra = (i) => (strength(words[i]) === 2 ? 6 : strength(words[i]) === 1 ? 3 : 0);
  const sum = (a, b) => { let t = 0; for (let i = a; i <= b; i++) t += w[i]; return t; };
  const fill = (a, b, t0, t1) => {
    const ws = w.slice(a, b + 1), tot = ws.reduce((x, y) => x + y, 0) || 1;
    let acc = 0;
    for (let i = a; i <= b; i++) { starts[i] = t0 + ((t1 - t0) * acc) / tot; acc += w[i]; }
  };
  let c = 0, t0 = s;
  for (const [a, b] of silences) {
    if (c >= n - 1) break;
    if (a < t0 + 0.05 || b > e - 0.05) continue;
    const W = sum(c, n - 1) || 1;
    let best = -1, cost = Infinity;
    for (let i = c; i < n - 1; i++) {
      const st = strength(words[i]);
      if (!st) continue;
      const exp = t0 + ((e - t0) * (sum(c, i) - extra(i))) / W;
      const v = Math.abs(exp - a) + (st === 1 ? 0.4 : 0);
      if (v < cost) { cost = v; best = i; }
    }
    if (best < 0 || cost > 1.5) continue;
    // 쉼 앞 단어는 [t0, a]에, 쉼이 끝나면 다음 단어가 시작한다.
    const keep = w[best]; w[best] -= extra(best);
    fill(c, best, t0, a);
    w[best] = keep;
    c = best + 1; t0 = b;
  }
  if (c < n) fill(c, n - 1, t0, e);
  return starts;
};
