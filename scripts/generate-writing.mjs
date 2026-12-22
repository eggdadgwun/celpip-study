// 매일 CELPIP Writing Task 1~2 (문제 + 샘플 답안)를 Gemini API로 생성한다.
// 같은 날짜로 다시 실행하면 이미 만든 Task는 건너뛰고 빠진 것만 채운다.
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
import { pickSeed, seedRule } from './seeds.mjs';
let CUR_SEED = '', CUR_LV = '';
let LEVEL = levelFor('init', env).text;
const KEEP_LESSONS = Number(env.KEEP_LESSONS || 50);
const DATA = path.join(env.DATA_DIR || path.join(ROOT, 'site', 'data'), 'writing');

export const WRITE_TASKS = [
  { part: 1, name: 'Writing an Email', minutes: 27,
    brief: 'The test-taker writes an email to a specific person (a neighbour, landlord, coworker, manager, friend, school or business). The situation is an everyday Canadian one that needs a clear request, explanation or complaint.' },
  { part: 2, name: 'Responding to Survey Questions', minutes: 26,
    brief: 'A building manager, school, employer, city or community group is surveying people about a decision with two reasonable options. The test-taker chooses one option and explains why in writing.' },
];

const TOPICS = ['Shopping & Services', 'Work', 'Health', 'Education', 'Home', 'Travel & Transport', 'Community', 'Leisure'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const readJson = async (p, d) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch { return d; } };
const str = { type: 'STRING' };
const arr = (items) => ({ type: 'ARRAY', items });
const obj = (properties) => ({ type: 'OBJECT', properties, required: Object.keys(properties) });
const wordsIn = (t) => (String(t).match(/\S+/g) || []).length;
const base = {
  title: str,
  topic: { type: 'STRING', enum: TOPICS },
  situation: str,
  samples: obj({ weak: str, normal: str, top: str }),
  keywords: arr(obj({ phrase: str, meaningKo: str })),
  tipsKo: arr(str),
};
const schemaOf = (spec) => obj(spec.part === 1
  ? { ...base, recipient: str, instructions: arr(str) }
  : { ...base, optionA: str, optionB: str });

function prompt(spec, recent) {
  const common = `You write original practice for the CELPIP-General Writing test (Canadian English). Never copy official or published test content. Use fictional people, businesses and places.
Target level: ${LEVEL}.
Create Writing Task ${spec.part}: ${spec.name}. ${spec.brief}
title: a short English title, different from: ${recent.join('; ') || '(none)'}. topic: the closest category.
${seedRule(CUR_SEED)}
situation: 2-4 plain sentences describing the scenario (no instructions about what to write).
samples: three answers of the same task. weak is about CELPIP level 5: 100-140 words, simple language, a few natural learner errors, weak organization. normal is about level 7-8: 150-185 words. top is about level 10-11: 170-200 words, well organized, natural and precise. Plain text, paragraphs separated by \\n.
keywords: 6-8 useful words or phrases from the top sample, each with a short Korean meaning.
tipsKo: 3 short Korean tips on how to organize an answer to this task.`;
  if (spec.part === 1) return `${common}
recipient: who the email goes to, as a short noun phrase such as "neighbour" or "landlord".
instructions: exactly 3 imperative bullets, each starting with a verb (for example "Explain why...", "Describe...", "Offer to..."), covering the points the email must include.
Samples are emails: greeting, body, closing, and a sign-off with a first name. Match the relationship (formal or informal).`;
  return `${common}
optionA and optionB: two clearly different one-sentence options, each starting with a subject (for example "The building should ...").
Samples all support Option A; the first sentence states the choice. Give at least two reasons with specific details, and briefly acknowledge the other side in the top sample.`;
}

export function packTask(spec, raw) {
  const fail = (m) => { throw new Error(`Task ${spec.part}: ${m}`); };
  if (!raw?.title?.trim() || !raw.situation?.trim()) fail('title/situation');
  const s = raw.samples || {};
  const lim = { weak: [60, 260], normal: [100, 260], top: [120, 260] };
  for (const k of Object.keys(lim)) {
    const n = wordsIn(s[k]);
    if (n < lim[k][0] || n > lim[k][1]) fail(`sample ${k} has ${n} words`);
  }
  const p = {
    part: spec.part, name: spec.name, title: raw.title, topic: TOPICS.includes(raw.topic) ? raw.topic : 'Other',
    minutes: spec.minutes, minWords: 150, maxWords: 200, situation: raw.situation,
    samples: { weak: s.weak, normal: s.normal, top: s.top },
    keywords: (raw.keywords || []).slice(0, 10), tipsKo: (raw.tipsKo || []).slice(0, 5),
  };
  if (spec.part === 1) {
    if (!raw.recipient?.trim() || raw.instructions?.length !== 3 || raw.instructions.some((x) => !x?.trim())) fail('instructions');
    return { ...p, recipient: raw.recipient.trim(), instructions: raw.instructions };
  }
  if (!raw.optionA?.trim() || !raw.optionB?.trim() || raw.optionA.trim() === raw.optionB.trim()) fail('options');
  return { ...p, options: [raw.optionA.trim(), raw.optionB.trim()] };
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

const textOf = (res) => res.candidates[0].content.parts.map((x) => x.text || '').join('');

async function write(spec, recent) {
  let last;
  for (let i = 0; i < 3; i++) {
    const res = await callGemini(TEXT_MODELS, {
      contents: [{ role: 'user', parts: [{ text: prompt(spec, recent) }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: schemaOf(spec) },
    });
    try { return packTask(spec, JSON.parse(textOf(res))); }
    catch (e) { last = e; console.warn(`Task ${spec.part} 재시도: ${e?.message}`); }
  }
  throw last ?? new Error('Gemini 호출 실패(원인 불명)');
}

const DICT_SCHEMA = obj({ entries: arr(obj({ word: str, meanings: arr(str) })) });

export function taskTexts(p) {
  return [p.situation, ...(p.instructions || []), ...(p.options || []), ...Object.values(p.samples)].filter(Boolean);
}

async function addGlossary(p, save) {
  p.glossary ||= {};
  const context = taskTexts(p).join('\n').slice(0, 6000);
  const keys = [...new Set(taskTexts(p).flatMap(splitWords).map(wordKey).filter((w) => /[a-z]/.test(w)))];
  for (let round = 0; round < 2; round++) {
    const missing = keys.filter((w) => !Object.hasOwn(p.glossary, w));
    if (!missing.length) break;
    for (let i = 0; i < missing.length; i += 150) {
      const batch = missing.slice(i, i + 150);
      const res = await callGemini(DICT_MODELS, {
        contents: [{ role: 'user', parts: [{ text: `You are an English-Korean dictionary for a Korean learner. For EVERY word in the list, give 1-3 short Korean meanings, with the meaning used in the context first. Return "word" exactly as listed. For names, say they are names in Korean.\n\nWords: ${JSON.stringify(batch)}\n\nContext:\n${context}` }] }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: DICT_SCHEMA },
      });
      for (const e of JSON.parse(textOf(res)).entries) {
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
  const recent = index.flatMap((d) => (d.parts || []).map((p) => p.title)).slice(0, 60);
  const usedSeeds = index.flatMap((d) => (d.parts || []).map((p) => p.seed)).filter(Boolean);
  const save = () => writeFile(file, JSON.stringify(lesson, null, 1));
  const errors = [];

  for (const spec of WRITE_TASKS) {
    if (lesson.parts.some((p) => p.part === spec.part)) continue;
    console.log(`[${date}] Writing Task ${spec.part} 작성 중...`);
    try {
      { const lv = levelFor(`${date}|W|${spec.part}`, env); LEVEL = lv.text; CUR_LV = lv.label; }
      CUR_SEED = pickSeed(`${date}|W|${spec.part}`, [...lesson.parts.map((x) => x.seed).filter(Boolean), ...usedSeeds]);
      const made = await write(spec, [...recent, ...lesson.parts.map((x) => x.title)]);
      made.seed = CUR_SEED; if (CUR_LV) made.level = CUR_LV;
      lesson.parts.push(made);
      lesson.parts.sort((a, b) => a.part - b.part);
      await save();
    } catch (e) { errors.push(`Task ${spec.part}: ${e?.message}`); }
  }
  if (!lesson.parts.length) throw new Error(errors.join('\n'));

  for (const p of lesson.parts) {
    console.log(`[${date}] Writing Task ${p.part} 단어 뜻 생성 중...`);
    try { await addGlossary(p, save); } catch (e) { errors.push(`Task ${p.part} 단어 뜻: ${e?.message}`); }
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

  console.log(`Writing 완료: ${lesson.parts.length}/2 Task`);
  if (errors.length) { console.warn('일부 실패:\n' + errors.join('\n')); if (lesson.parts.length < 2) process.exitCode = 1; }
}

const invoked = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (invoked) main().catch((e) => { console.error(e?.message ?? e); process.exit(1); });
