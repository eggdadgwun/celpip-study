// 매일 CELPIP Reading Part 1~4 (지문 + 문제)를 Gemini API로 생성한다.
// 같은 날짜로 다시 실행하면 이미 만든 Part는 건너뛰고 빠진 것만 채운다. 음성은 없다.
import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import '../site/words.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch {}

const env = process.env;
const KEY = env.GEMINI_API_KEY;
const API = env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com/v1beta';
const TEXT_MODELS = (env.TEXT_MODELS || 'gemini-3.5-flash-lite,gemini-3.8-flash,gemini-3.6-flash,gemini-3.1-flash-lite').split(',');
const DICT_MODELS = (env.DICT_MODELS || 'gemini-3.5-flash-lite,gemini-3.8-flash,gemini-3.6-flash,gemini-3.1-flash-lite').split(',');
const TZ = env.APP_TIMEZONE || 'America/Toronto';
import { levelFor } from './level.mjs';
import { pickSeed, seedRule, trendNote, peopleRule, TOPICS } from './seeds.mjs';
let CUR_SEED = '', CUR_LV = '';
let LEVEL = levelFor('init', env).text;
let BAND = levelFor('init', env).band;
const KEEP_LESSONS = Number(env.KEEP_LESSONS || 50);
const CF_ACCOUNT_ID = env.CF_ACCOUNT_ID;
const CF_API_TOKEN = env.CF_API_TOKEN;
const CF_API = env.CF_API_BASE || 'https://api.cloudflare.com/client/v4';
const DATA = path.join(env.DATA_DIR || path.join(ROOT, 'site', 'data'), 'reading');

export const READ_PARTS = [
  { part: 1, name: 'Reading Correspondence', minutes: 11, layout: 'correspondence',
    brief: 'An email or letter about an everyday social, community, customer or work situation in Canada. The reader then completes a short reply.' },
  { part: 2, name: 'Reading to Apply a Diagram', minutes: 9, layout: 'diagram',
    brief: 'A text diagram the reader must USE to complete an email. It may be a comparison flyer, an advertisement, a schedule, an event or attraction brochure, a how-to guide, a public notice, or a simple labeled site map. Not a picture: headings and short lines only.' },
  { part: 3, name: 'Reading for Information', minutes: 10, layout: 'information',
    brief: 'One factual, educational passage for general readers (nature, science, geography, history, biography, culture or how something works) in four paragraphs labeled A, B, C and D. Statements are matched to the paragraph that contains the idea, or E if the idea is not in the passage.' },
  { part: 4, name: 'Reading for Viewpoints', minutes: 13, layout: 'viewpoints',
    brief: 'An article that presents at least two opposing viewpoints on a public issue, with reasons. Then a reader comment with blanks.' },
];

const BLANK_RULE = `Blank design (very important, like the real CELPIP test): each marker sits INSIDE a sentence of the writer's own text, so the blank is completed by a phrase or clause that fits that sentence grammatically. The words before the marker must be a lead-in that cannot stand alone (for example "I would like to know whether", "Since the class costs", "I plan to bring"), and the words after the marker must finish the same sentence or continue it naturally (end punctuation comes after the blank). Never place a marker after a complete sentence, and never make an option a standalone answer sentence that starts with Yes or No or its own capital letter. The 4 options are parallel in grammar, start in lowercase (unless a proper noun or I), do not end with a period, and all fit the sentence grammatically; exactly one is correct according to the source, the other three are plausible but wrong (a fact from a different block, a wrong number, a wrong condition).`;
const DIAGRAM_KINDS = [
  { kind: 'comparison', hint: 'A side-by-side flyer comparing exactly 4 local businesses or services, with names, addresses or locations, prices, hours and one restriction each. Advertisement style.' },
  { kind: 'advertisement', hint: 'One main advertisement plus 3 smaller related offers. Include prices, conditions, what is included, and a fine-print note. Clearly an ad, not a news story.' },
  { kind: 'schedule', hint: 'A weekly timetable (classes, ferries, clinics or a recreation centre) with days, times, places and notes. Text only.' },
  { kind: 'brochure', hint: 'A visitor or program brochure for one attraction, event or service, split into 4 sections (for example what to see, tickets, getting there, rules) with times, prices and conditions.' },
  { kind: 'guide', hint: 'A how-to guide for a community task, split into 4 sections or steps with what is accepted or required, deadlines, fees, exceptions and a contact line.' },
  { kind: 'notice', hint: 'A public notice or poster from a library, city hall or community centre, split into 4 sections with rules, dates and a contact line.' },
  { kind: 'diagram', hint: 'A simple labeled site map or floor plan written as 4 text blocks (for example Entrance, Main Hall, Cafe, Info Desk) with hours or rules. Not an image.' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const readJson = async (p, d) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch { return d; } };
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const words = (s) => norm(s).split(' ').filter(Boolean).length;
const str = { type: 'STRING' };
const arr = (items) => ({ type: 'ARRAY', items });
const obj = (properties) => ({ type: 'OBJECT', properties, required: Object.keys(properties) });

const q4 = obj({
  question: str,
  options: arr(str),
  answerIndex: { type: 'INTEGER' },
  explanationKo: str,
  optionNotesKo: arr(str),
  evidence: str,
});

const SCHEMAS = {
  correspondence: obj({
    title: str,
    topic: { type: 'STRING', enum: TOPICS },
    paragraphs: arr(str),
    questions: arr(q4),
    reply: str,
    blanks: arr(q4),
  }),
  diagram: obj({
    title: str,
    topic: { type: 'STRING', enum: TOPICS },
    diagramTitle: str,
    diagramSubtitle: str,
    blocks: arr(obj({ title: str, badge: str, lines: arr(str), imagePrompt: str })),
    note: str,
    email: str,
    blanks: arr(q4),
    questions: arr(q4),
  }),
  information: obj({
    title: str,
    topic: { type: 'STRING', enum: TOPICS },
    paragraphs: arr(obj({ label: str, text: str })),
    statements: arr(obj({
      question: str,
      answer: { type: 'STRING', enum: ['A', 'B', 'C', 'D', 'E'] },
      explanationKo: str,
      optionNotesKo: arr(str),
      evidence: str,
    })),
  }),
  viewpoints: obj({
    title: str,
    topic: { type: 'STRING', enum: TOPICS },
    paragraphs: arr(str),
    questions: arr(q4),
    comment: str,
    blanks: arr(q4),
  }),
};

function dayKind(date) {
  let h = 0;
  for (const c of String(date || '')) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  return DIAGRAM_KINDS[h % DIAGRAM_KINDS.length];
}

function prompt(spec, recent, date) {
  const avoid = recent.join('; ') || '(none)';
  const common = `You write authentic, challenging practice for the CELPIP-General Reading test (Canadian English). Never copy official, published, or previously seen test content. ${peopleRule(`R${spec.part}`)}
Difficulty: ${LEVEL} (CLB ${BAND}: not too hard). Use natural Canadian English with some nuanced vocabulary and idioms, but mostly clear sentences and common words. Avoid rare or academic words and avoid very long, complex sentence structures.
CRITICAL QUESTION DESIGN RULES:
1. Heavy Paraphrasing: NEVER copy key content words from the passage directly into the correct option. Express the correct answer using synonyms, conceptual rephrasing, or logical inference.
2. Plausible Distractors: Do NOT write obviously absurd wrong options. At least 2 wrong options per question must reuse real words or details from the passage, but subtly distort the subject, tense, condition, cause-and-effect, or scope (too extreme, reversed, or true for a different person/time).
3. Every question has exactly 4 options and one unambiguously correct answer (answerIndex 0-3) unless stated otherwise. Options in one question must be distinct and similar in length and grammar.
topic: the closest category. title: a short English title, different from: ${avoid}.
${trendNote(`R${spec.part}`)}
${seedRule(`R${spec.part}`, CUR_SEED)}
explanationKo: 1-2 Korean sentences. Quote the key English phrase. Do not call options A/B/C/D.
optionNotesKo: one Korean sentence per option, same order as options, saying why it is right or wrong.
evidence: a short phrase copied EXACTLY from the passage (same words, same order). It must prove the answer.`;
  if (spec.layout === 'correspondence') return `${common}
Create Part 1, Reading Correspondence.
${spec.brief}
paragraphs: 4 to 6 paragraphs, together 300-420 words, the email or letter itself. Include specific names, dates, amounts, subtle tone/attitude, and an underlying request or problem.
questions: exactly 6. Each "question" is an INCOMPLETE statement the option finishes, with no question mark and no blank symbol. Example stem: "Nora is writing mainly to". At least 3 of the 6 questions must test inference, writer's tone/attitude, or implied relationship rather than simple surface facts.
reply: the other person's answer, 100-150 words, with the markers {7} {8} {9} {10} {11} each used once, written exactly like {7} with no spaces inside the braces. A marker stands where a short phrase (1-8 words) is missing. The reply must read naturally once the correct phrases are inserted.
${BLANK_RULE}
blanks: exactly 5, in order for markers 7 through 11. Each blank must require synthesizing or inferring from the original message (not simple word-matching). "question" is the reply sentence with ______ where the marker was.`;
  if (spec.layout === 'diagram') {
    const kind = dayKind(date);
    return `${common}
Create Part 2, Reading to Apply a Diagram.
Diagram type for today (${kind.kind}): ${kind.hint}
blocks: exactly 4. Each has a short title, a short eye-catching badge (1-3 words fitting the diagram type, such as "BEST VALUE", "20% OFF", "MON-FRI", "ZONE A", "$45/MO", or "IMPORTANT"), and 5 to 7 dense lines (prices, overlapping hours, conditional discounts, restrictions, exceptions, or locations). note: one important fine-print exception or condition that affects at least one question.
imagePrompt (inside every block): one English sentence describing a concrete, attractive photo that illustrates that block's business, offer, place or service (for example a cozy cafe interior or a bus at a stop). Describe only what is visible. No text, signs, logos, prices or numbers in the picture.
email: 130-190 words from one person to another, with markers {1} {2} {3} {4} {5} each once, written exactly like {1} with no spaces inside the braces. Every marker must be answerable ONLY by carefully cross-referencing the email's constraints with specific facts/conditions in the diagram. Do not repeat that fact in the email except through the marker.
${BLANK_RULE}
blanks: exactly 5, for markers 1 through 5. "question" shows the email sentence with ______.
questions: exactly 3 direct questions (with a question mark) requiring inference about the writer's purpose, tone, or a non-obvious link between the email and the diagram's restrictions/fine print.`;
  }
  if (spec.layout === 'information') return `${common}
Create Part 3, Reading for Information.
${spec.brief}
paragraphs: exactly 4, labels A, B, C, D in that order. Together 450-580 words. One continuous, information-dense factual article written in educated, clear Canadian English. Do not mention that this is a test.
statements: exactly 9. "question" is a statement, not a question. answer is the paragraph letter, or E when that idea is not stated anywhere.
Use each of A, B, C and D at least once, and use E at least twice.
Heavily paraphrase every statement using different vocabulary and sentence structure so keyword-scanning fails. For E (not given) statements, create clever traps that mention real entities or concepts from the passage but assert a comparison, cause, or detail that is never actually stated.
optionNotesKo: exactly 5 notes, in order A, B, C, D, E.
evidence: an EXACT quote from the matching paragraph. For E, use an empty string.
Do not produce answerIndex.`;
  return `${common}
Create Part 4, Reading for Viewpoints.
${spec.brief}
paragraphs: 4 to 6 paragraphs, together 480-620 words. Write in an editorial/column style with nuanced Canadian English. Name the two speakers and give each a sophisticated, well-reasoned position including subtle concessions or trade-offs. No personal attack.
questions: exactly 5 direct questions about the article testing subtle points of disagreement, underlying assumptions, tone/attitude, or how one speaker would likely respond to the other's argument.
comment: 120-170 words, a third person's nuanced comment, with markers {6} {7} {8} {9} {10} each once, written exactly like {6} with no spaces inside the braces. Each marker is a short phrase (1-10 words) requiring careful inference and paraphrasing from the article.
${BLANK_RULE}
blanks: exactly 5, for markers 6 through 10. "question" shows the comment sentence with ______.
evidence for every item must be copied from the article, not from the comment.`;
}

function checkQ(q, label) {
  if (!q?.question?.trim()) throw new Error(`${label} question`);
  if (q.options?.length !== 4 || new Set(q.options.map(norm)).size !== 4) throw new Error(`${label} options`);
  if (![0, 1, 2, 3].includes(q.answerIndex)) throw new Error(`${label} answer`);
  if (q.optionNotesKo?.length !== 4 || !q.explanationKo?.trim() || !q.evidence?.trim()) throw new Error(`${label} notes`);
}

function expectQuote(hay, q, label) {
  if (!includesQuote(hay, q.evidence)) throw new Error(`${label} evidence not in passage`);
}

export function includesQuote(hay, quote) {
  const n = norm(quote).toLowerCase();
  return !!n && norm(hay).toLowerCase().includes(n);
}

export function splitMarked(text, expected) {
  const segments = [];
  const re = /\{(\d+)\}/g;
  let last = 0, m;
  const found = [];
  while ((m = re.exec(text))) {
    if (m.index > last) segments.push({ text: text.slice(last, m.index), blank: 0 });
    segments.push({ text: '', blank: +m[1] });
    found.push(+m[1]);
    last = m.index + m[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last), blank: 0 });
  const want = expected.join(',');
  if (found.join(',') !== want) throw new Error(`markers ${found.join(',')} !== ${want}`);
  return segments;
}

function shuffle(q) {
  const items = q.options.map((o, i) => ({ o, note: q.optionNotesKo[i], ok: i === q.answerIndex }));
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return { ...q, options: items.map((x) => x.o), optionNotesKo: items.map((x) => x.note), answerIndex: items.findIndex((x) => x.ok) };
}

function item(q, n, role) {
  const base = role === 'statement' ? q : shuffle(q);
  return {
    n, role, question: base.question, options: base.options, answerIndex: base.answerIndex,
    explanationKo: base.explanationKo, optionNotesKo: base.optionNotesKo, evidence: base.evidence || '',
  };
}

export function packPart(spec, raw, date = '') {
  const topic = TOPICS.includes(raw.topic) ? raw.topic : 'Other';
  const base = { part: spec.part, name: spec.name, title: raw.title, topic, minutes: spec.minutes, layout: spec.layout };
  if (spec.layout === 'correspondence') {
    if (raw.paragraphs?.length < 4 || raw.paragraphs.length > 6) throw new Error('paragraphs');
    const hay = raw.paragraphs.join('\n');
    if (words(hay) < 220) throw new Error('too short');
    if (raw.questions?.length !== 6 || raw.blanks?.length !== 5) throw new Error('counts');
    raw.questions.forEach((q, i) => { checkQ(q, `q${i}`); expectQuote(hay, q, `q${i}`); });
    raw.blanks.forEach((q, i) => { checkQ(q, `b${i}`); expectQuote(hay, q, `b${i}`); });
    const segments = splitMarked(raw.reply, [7, 8, 9, 10, 11]);
    let n = 0;
    return { ...base, passage: { heading: 'message.', paragraphs: raw.paragraphs, segments }, items: [...raw.questions.map((q) => item(q, ++n, 'q')), ...raw.blanks.map((q) => item(q, ++n, 'blank'))] };
  }
  if (spec.layout === 'diagram') {
    if (raw.blocks?.length !== 4 || raw.blocks.some((b) => !b.title || b.lines?.length < 3)) throw new Error('blocks');
    if (raw.blanks?.length !== 5 || raw.questions?.length !== 3) throw new Error('counts');
    const blocks = raw.blocks.map((b) => ({ title: b.title, badge: String(b.badge || '').trim(), lines: b.lines, imagePrompt: String(b.imagePrompt || '').trim() }));
    const diagram = { kind: dayKind(date).kind, title: raw.diagramTitle, subtitle: raw.diagramSubtitle, blocks, note: raw.note || '' };
    const hay = [diagram.title, diagram.subtitle, diagram.note, ...diagram.blocks.flatMap((b) => [b.title, b.badge, ...b.lines]), raw.email].join('\n');
    raw.blanks.forEach((q, i) => { checkQ(q, `b${i}`); expectQuote(hay, q, `b${i}`); });
    raw.questions.forEach((q, i) => { checkQ(q, `q${i}`); expectQuote(hay, q, `q${i}`); });
    const segments = splitMarked(raw.email, [1, 2, 3, 4, 5]);
    let n = 0;
    return { ...base, passage: { diagram, segments }, items: [...raw.blanks.map((q) => item(q, ++n, 'blank')), ...raw.questions.map((q) => item(q, ++n, 'q'))] };
  }
  if (spec.layout === 'information') {
    const labels = (raw.paragraphs || []).map((p) => p.label);
    if (labels.join() !== 'A,B,C,D') throw new Error('labels');
    if (words(raw.paragraphs.map((p) => p.text).join(' ')) < 320) throw new Error('too short');
    if (raw.statements?.length !== 9) throw new Error('counts');
    const used = raw.statements.map((s) => s.answer);
    if (new Set(used.filter((a) => a !== 'E')).size < 4 || used.filter((a) => a === 'E').length < 2) throw new Error('answer spread');
    const opts = ['(A)', '(B)', '(C)', '(D)', '(E) not given'];
    const items = raw.statements.map((s, i) => {
      if (!s.question?.trim() || s.optionNotesKo?.length !== 5 || !s.explanationKo?.trim()) throw new Error(`s${i}`);
      const para = raw.paragraphs.find((p) => p.label === s.answer);
      if (s.answer === 'E') { if (s.evidence?.trim()) throw new Error(`s${i} E evidence`); }
      else if (!para || !includesQuote(para.text, s.evidence)) throw new Error(`s${i} evidence`);
      return item({ ...s, options: opts, answerIndex: 'ABCDE'.indexOf(s.answer), evidence: s.evidence || '' }, i + 1, 'statement');
    });
    return { ...base, passage: { paragraphs: raw.paragraphs, segments: [] }, items };
  }
  if (raw.paragraphs?.length < 4 || raw.paragraphs.length > 6) throw new Error('paragraphs');
  const hay = raw.paragraphs.join('\n');
  if (words(hay) < 360) throw new Error('too short');
  if (raw.questions?.length !== 5 || raw.blanks?.length !== 5) throw new Error('counts');
  raw.questions.forEach((q, i) => { checkQ(q, `q${i}`); expectQuote(hay, q, `q${i}`); });
  raw.blanks.forEach((q, i) => { checkQ(q, `b${i}`); expectQuote(hay, q, `b${i}`); });
  const segments = splitMarked(raw.comment, [6, 7, 8, 9, 10]);
  let n = 0;
  return { ...base, passage: { paragraphs: raw.paragraphs, segments }, items: [...raw.questions.map((q) => item(q, ++n, 'q')), ...raw.blanks.map((q) => item(q, ++n, 'blank'))] };
}

const down = new Set();
async function callGemini(models, body) {
  let last;
  const allDown = models.every((m) => down.has(m.trim())); // 전부 503이면 모델마다 한 번씩만 시도한다(오래 기다리지 않음)
  for (const model of models) {
    if (down.has(model.trim()) && models.some((m) => !down.has(m.trim()))) continue; // 이번 실행에서 계속 503이던 모델은 건너뛴다
    for (let i = 0; i < (allDown ? 1 : 5); i++) {
      let res;
      try {
        res = await fetch(`${API}/models/${model.trim()}:generateContent`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(240000),
        });
      } catch (e) { last = e; await sleep(5000); continue; }
      if (res.ok) return res.json();
      const text = await res.text();
      last = new Error(`${model} HTTP ${res.status}: ${text.slice(0, 300)}`);
      console.warn(last.message);
      if (res.status !== 429 && res.status < 500) break;
      if (/PerDay/i.test(text)) break;
      // 429는 한도 문제라 4번까지만, 서버 혼잡(503 등)은 기다리는 시간을 두 배씩 늘려 5번까지 시도한다.
      if (res.status === 429 && i >= 3) break;
      if (i < 4 && !allDown) await sleep(Math.min(300000, Number(env.RETRY_MS ?? 35000) * (res.status === 429 ? 1 : 2 ** i)));
    }
    if (/HTTP 5\d\d/.test(String(last?.message))) down.add(model.trim());
  }
  throw last ?? new Error('Gemini 호출 실패(원인 불명)');
}


async function generateImageCF(promptText, outPath) {
  if (!CF_ACCOUNT_ID || !CF_API_TOKEN) throw new Error('CF_ACCOUNT_ID 또는 CF_API_TOKEN이 없습니다.');
  const url = `${CF_API}/accounts/${CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${CF_API_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: `${promptText}, professional advertising photograph, bright natural lighting, clean composition, no text, no letters, no logos, no watermark`, steps: 4 }),
        signal: AbortSignal.timeout(120000),
      });
      if (!res.ok) throw new Error(`Cloudflare AI HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const base64 = (await res.json())?.result?.image;
      if (!base64) throw new Error('Cloudflare AI: empty image');
      await writeFile(outPath, Buffer.from(base64, 'base64'));
      return;
    } catch (e) {
      last = e;
      console.warn(`Cloudflare 이미지 생성 재시도 (${i + 1}/3): ${e?.message}`);
      if (i < 2) await sleep(5000);
    }
  }
  throw last ?? new Error('Gemini 호출 실패(원인 불명)');
}

// Part 2 광고·안내문의 각 칸에 어울리는 사진을 붙인다. 글자는 AI 그림이 정확히 못 쓰므로 사진에는 넣지 않고, 사실 정보는 화면의 글로 보여준다.
// 사진을 못 만들어도 문제는 그대로 쓸 수 있으니 실패해도 이어간다.
async function addDiagramImages(p, dir, errors) {
  const blocks = p.passage?.diagram?.blocks || [];
  for (const [i, b] of blocks.entries()) {
    const prompt = b.imagePrompt;
    delete b.imagePrompt;
    if (!prompt) continue;
    const name = `r2-b${i + 1}.jpg`;
    try { await generateImageCF(prompt, path.join(dir, name)); b.img = name; }
    catch (e) { errors.push(`Part ${p.part} 그림 ${i + 1}: ${e?.message}`); }
  }
}

async function writePart(spec, recent, date) {
  let last;
  for (let i = 0; i < 3; i++) {
    const res = await callGemini(TEXT_MODELS, {
      contents: [{ role: 'user', parts: [{ text: prompt(spec, recent, date) }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMAS[spec.layout] },
    });
    try {
      const text = res.candidates[0].content.parts.map((x) => x.text || '').join('');
      return packPart(spec, JSON.parse(text), date);
    } catch (e) { last = e; console.warn(`Part ${spec.part} 재시도: ${e?.message}`); }
  }
  throw last ?? new Error('Gemini 호출 실패(원인 불명)');
}

function readingTexts(p) {
  const pass = p.passage || {};
  const bits = [...(pass.paragraphs || []).map((x) => (typeof x === 'string' ? x : x.text))];
  if (pass.diagram) bits.push(pass.diagram.title, pass.diagram.subtitle, pass.diagram.note, ...pass.diagram.blocks.flatMap((b) => [b.title, b.badge, ...b.lines]));
  for (const s of pass.segments || []) if (s.text) bits.push(s.text);
  for (const q of p.items) bits.push(q.question, ...q.options);
  return bits.filter(Boolean);
}

const DICT_SCHEMA = obj({ entries: arr(obj({ word: str, meanings: arr(str) })) });

async function addGlossary(p, save) {
  p.glossary ||= {};
  const context = readingTexts(p).join('\n').slice(0, 6000);
  const keys = [...new Set(readingTexts(p).flatMap(splitWords).map(wordKey).filter((w) => /[a-z]/.test(w)))];
  for (let round = 0; round < 2; round++) {
    const missing = keys.filter((w) => !Object.hasOwn(p.glossary, w));
    if (!missing.length) break;
    for (let i = 0; i < missing.length; i += 120) {
      const batch = missing.slice(i, i + 120);
      const res = await callGemini(DICT_MODELS, {
        contents: [{ role: 'user', parts: [{ text: `You are an English-Korean dictionary for a Korean learner. For EVERY word in the list, give 1-3 short Korean meanings, with the meaning used in the context first. Return "word" exactly as listed. For names, say they are names in Korean.\n\nWords: ${JSON.stringify(batch)}\n\nContext:\n${context}` }] }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: DICT_SCHEMA },
      });
      const { entries } = JSON.parse(res.candidates[0].content.parts.map((x) => x.text || '').join(''));
      for (const e of entries) {
        const k = wordKey(e.word);
        if (batch.includes(k) && e.meanings?.length) p.glossary[k] = e.meanings.slice(0, 3);
      }
      await save();
    }
  }
}

async function main() {
  if (!KEY) { console.error('GEMINI_API_KEY 가 없습니다. .env 파일 또는 GitHub Secret에 설정하세요.'); process.exit(1); }
  const date = env.LESSON_DATE || new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
  const dir = path.join(DATA, date);
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, 'lesson.json');
  const lesson = await readJson(file, { date, parts: [] });
  const index = await readJson(path.join(DATA, 'index.json'), []);
  const recent = index.flatMap((d) => (d.parts || []).map((p) => p.title)).slice(0, 40);
  const usedSeeds = index.flatMap((d) => (d.parts || []).map((p) => p.seed)).filter(Boolean);
  const save = () => writeFile(file, JSON.stringify(lesson, null, 1));
  const errors = [];

  for (const spec of READ_PARTS) {
    if (lesson.parts.some((p) => p.part === spec.part)) continue;
    console.log(`[${date}] Reading Part ${spec.part} 작성 중...`);
    try {
      { const lv = levelFor(`${date}|R|${spec.part}`, env); LEVEL = lv.text; BAND = lv.band || '9-10'; CUR_LV = lv.label; }
      CUR_SEED = pickSeed(`R${spec.part}`, `${date}|R|${spec.part}`, [...lesson.parts.map((x) => x.seed).filter(Boolean), ...usedSeeds]);
      const p = await writePart(spec, [...recent, ...lesson.parts.map((x) => x.title)], date);
      p.seed = CUR_SEED; if (CUR_LV) p.level = CUR_LV;
      if (spec.layout === 'diagram') { console.log(`[${date}] Reading Part ${spec.part} 그림 생성 중...`); await addDiagramImages(p, dir, errors); }
      lesson.parts.push(p);
      lesson.parts.sort((a, b) => a.part - b.part);
      await save();
    } catch (e) { errors.push(`Part ${spec.part}: ${e?.message}`); }
  }
  if (!lesson.parts.length) throw new Error(errors.join('\n'));

  for (const p of lesson.parts) {
    console.log(`[${date}] Reading Part ${p.part} 단어 뜻 생성 중...`);
    try { await addGlossary(p, save); } catch (e) { errors.push(`Part ${p.part} 단어 뜻: ${e?.message}`); }
  }

  const days = (await readdir(DATA)).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().reverse();
  const next = [];
  for (const d of days) {
    const l = await readJson(path.join(DATA, d, 'lesson.json'));
    if (!l?.parts?.length) continue;
    if (next.length >= KEEP_LESSONS) { await rm(path.join(DATA, d), { recursive: true, force: true }); continue; }
    next.push({ date: d, parts: l.parts.map((p) => ({ part: p.part, title: p.title, topic: p.topic || 'Other', ...(p.seed ? { seed: p.seed } : {}) })) });
  }
  const sample = index.find((d) => d.date === 'sample');
  if (sample && !next.length) next.push(sample);
  await writeFile(path.join(DATA, 'index.json'), JSON.stringify(next, null, 1));

  console.log(`Reading 완료: ${lesson.parts.length}/4 Part`);
  if (errors.length) { console.warn('일부 실패:\n' + errors.join('\n')); if (lesson.parts.length < 4) process.exitCode = 1; }
}

const invoked = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (invoked) main().catch((e) => { console.error(e?.message ?? e); process.exit(1); });
