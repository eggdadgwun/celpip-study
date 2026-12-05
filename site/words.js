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
