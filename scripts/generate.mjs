// 매일 CELPIP Listening Part 1~6 (대본 + 문제 + 음성)을 Gemini API로 생성한다.
// 같은 날짜로 다시 실행하면 이미 만든 것은 건너뛰고 빠진 것만 채운다.
import { readFile, writeFile, mkdir, readdir, rm, mkdtemp, access } from 'node:fs/promises';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PARTS } from './parts.mjs';
import '../site/words.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch {}

const env = process.env;
const KEY = env.GEMINI_API_KEY;
const API = env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com/v1beta';
const TEXT_MODELS = (env.TEXT_MODELS || 'gemini-3.5-flash-lite,gemini-3.8-flash,gemini-3.6-flash,gemini-3.1-flash-lite').split(',');
const DICT_MODELS = (env.DICT_MODELS || 'gemini-3.5-flash-lite,gemini-3.8-flash,gemini-3.6-flash,gemini-3.1-flash-lite').split(',');
const TTS_MODELS = (env.TTS_MODELS || 'gemini-3.8-flash-tts,gemini-3.8-flash-lite-tts').split(',');
const TZ = env.APP_TIMEZONE || 'America/Toronto';
import { levelFor } from './level.mjs';
import { pickSeed, seedRule } from './seeds.mjs';
let CUR_SEED = '', CUR_LV = '';
let LEVEL = levelFor('init', env).text;
// 최근 50일치만 보관 (Part마다 최대 50개). 넘치면 가장 오래된 것부터 삭제
const KEEP_LESSONS = Number(env.KEEP_LESSONS || 50);
const TTS_GAP = Number(env.TTS_GAP_MS ?? 21000); // 무료 등급 분당 요청 제한 대비
const CF_ACCOUNT_ID = env.CF_ACCOUNT_ID;
const CF_API_TOKEN = env.CF_API_TOKEN;
const CF_API = env.CF_API_BASE || 'https://api.cloudflare.com/client/v4';
const DATA = env.DATA_DIR || path.join(ROOT, 'site', 'data');
const VOICES = { female: ['Kore', 'Aoede'], male: ['Puck', 'Charon'] };

if (!KEY) { console.error('GEMINI_API_KEY 가 없습니다. .env 파일 또는 GitHub Secret에 설정하세요.'); process.exit(1); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exists = (p) => access(p).then(() => true, () => false);
const readJson = async (p, d) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch { return d; } };

// 모델 목록을 순서대로 시도. 429/5xx는 대기 후 재시도, 그래도 안 되면 다음 모델.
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
      if (/PerDay/i.test(text)) break; // 일일 한도 소진
      // 429는 한도 문제라 4번까지만, 서버 혼잡(503 등)은 기다리는 시간을 두 배씩 늘려 5번까지 시도한다.
      if (res.status === 429 && i >= 3) break;
      if (i < 4 && !allDown) await sleep(Math.min(300000, Number(env.RETRY_MS ?? 35000) * (res.status === 429 ? 1 : 2 ** i)));
    }
    if (/HTTP 5\d\d/.test(String(last?.message))) down.add(model.trim());
  }
  throw last ?? new Error('Gemini 호출 실패(원인 불명)');
}

const str = { type: 'STRING' };
const arr = (items) => ({ type: 'ARRAY', items });
const obj = (properties) => ({ type: 'OBJECT', properties, required: Object.keys(properties) });
const TOPICS = ['Shopping & Services', 'Work', 'Health', 'Education', 'Home', 'Travel & Transport', 'Community', 'Leisure'];
const SCHEMA = obj({
  title: str,
  instructions: str,
  topic: { type: 'STRING', enum: TOPICS },
  speakers: arr(obj({ name: str, gender: { type: 'STRING', enum: ['male', 'female'] } })),
  sections: arr(obj({
    turns: arr(obj({ speaker: str, text: str })),
    questions: arr(obj({ question: str, options: arr(str), answerIndex: { type: 'INTEGER' }, explanationKo: str, optionNotesKo: arr(str), evidence: str })),
  })),
});

// Part 5(세 사람 토론)는 화면에 보여 줄 사진의 배경 설명(sceneEn)도 받는다.
const schemaFor = (spec) => (spec.speakers === 3
  ? { ...SCHEMA, properties: { ...SCHEMA.properties, sceneEn: str }, required: [...SCHEMA.required, 'sceneEn'] }
  : SCHEMA);

function prompt(spec, recent) {
  return `You write original practice material for the CELPIP-General Listening test (Canadian English). Never copy official or published test content.
Create Part ${spec.part}: ${spec.name}.
Scenario type: ${spec.brief}
Difficulty: ${LEVEL}. Natural spoken Canadian English.
Number of speakers: exactly ${spec.speakers}. ${spec.speakers === 2 ? 'One male and one female.' : ''}
Sections: exactly ${spec.sections.length}. Questions per section, in order: ${spec.sections.join(', ')}.
Script length: ${spec.words} words.
${spec.format ? `Question format: ${spec.format}\n` : ''}Each question has exactly 4 distinct options and one correct answer (answerIndex 0-3). Mix detail, main idea, inference and attitude questions. Each question must be answerable from its own section (or earlier).
explanationKo: a short explanation in Korean quoting the key English phrase from the script. Do not refer to options by letter or number.
optionNotesKo: exactly 4 strings in the same order as options. For each, one or two Korean sentences saying why that option is right or wrong, quoting the script where useful. Do not refer to options by letter or number.
evidence: one sentence or phrase copied EXACTLY from a single turn of the script that proves the answer.
instructions: 1-2 English sentences shown to the test-taker, in the style "You will hear a conversation between ... ". Say who the speakers are and the setting without revealing any answers.
topic: the closest category. title: a short English title. speaker values in turns must exactly match speakers[].name. Turns contain only spoken words.
${spec.speakers === 3 ? 'sceneEn: one English sentence describing the room where the three people are sitting around a table (for example "a bright office meeting room with a whiteboard" or "a community centre meeting room"), matching the discussion. No text or signs.\nSpeaker names must be short, common first names (one word each).\n' : ''}
${seedRule(CUR_SEED)}
Also make it clearly different from these recent titles: ${recent.join('; ') || '(none)'}.`;
}

function validate(p, spec) {
  const fail = (m) => { throw new Error(`Part ${spec.part} 검증 실패: ${m}`); };
  if (!p.title) fail('title');
  if (p.speakers?.length !== spec.speakers) fail('speakers');
  const names = new Set(p.speakers.map((s) => s.name));
  if (names.size !== spec.speakers) fail('duplicate speaker');
  if (p.sections?.length !== spec.sections.length) fail('sections');
  p.sections.forEach((s, i) => {
    if (!s.turns?.length || s.turns.some((t) => !names.has(t.speaker) || !t.text?.trim())) fail('turns');
    if (s.questions?.length !== spec.sections[i]) fail(`question count ${s.questions?.length}`);
    for (const q of s.questions)
      if (q.options?.length !== 4 || new Set(q.options).size !== 4 || q.optionNotesKo?.length !== 4 || ![0, 1, 2, 3].includes(q.answerIndex)) fail('options');
  });
}

// 정답 위치가 한쪽에 몰리지 않도록 섞는다.
function shuffle(q) {
  const items = q.options.map((o, i) => ({ o, note: q.optionNotesKo?.[i], ok: i === q.answerIndex }));
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return { ...q, options: items.map((x) => x.o), optionNotesKo: items.map((x) => x.note), answerIndex: items.findIndex((x) => x.ok) };
}

async function writePart(spec, recent) {
  let last;
  for (let i = 0; i < 3; i++) {
    const res = await callGemini(TEXT_MODELS, {
      contents: [{ role: 'user', parts: [{ text: prompt(spec, recent) }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: schemaFor(spec) },
    });
    try {
      const text = res.candidates[0].content.parts.map((x) => x.text || '').join('');
      const p = JSON.parse(text);
      validate(p, spec);
      if (spec.speakers === 3 && !p.sceneEn?.trim()) throw new Error('sceneEn');
      const used = { male: 0, female: 0 };
      return {
        part: spec.part, name: spec.name, title: p.title, instructions: p.instructions, topic: TOPICS.includes(p.topic) ? p.topic : 'Other',
        speakers: p.speakers.map((s) => ({ ...s, voice: VOICES[s.gender][used[s.gender]++ % 2] })),
        sections: p.sections.map((s) => ({ turns: s.turns, questions: s.questions.map(shuffle), audio: null })),
        ...(spec.speakers === 3 ? { sceneEn: p.sceneEn.trim() } : {}),
      };
    } catch (e) { last = e; console.warn(e?.message); }
  }
  throw last ?? new Error('Gemini 호출 실패(원인 불명)');
}

// TTS는 요청당 화자 2명까지라, 화자가 2명 이하인 연속 구간으로 나눈다.
export function chunkTurns(turns) {
  const chunks = [];
  let cur = [], names = new Set();
  for (const t of turns) {
    if (!names.has(t.speaker) && names.size === 2) { chunks.push(cur); cur = []; names = new Set(); }
    cur.push(t); names.add(t.speaker);
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

let lastTts = 0;
async function tts(turns, speakers) {
  const names = [...new Set(turns.map((t) => t.speaker))];
  const voice = (n) => ({ prebuiltVoiceConfig: { voiceName: speakers.find((s) => s.name === n).voice } });
  const multi = names.length === 2;
  await sleep(Math.max(0, lastTts + TTS_GAP - Date.now()));
  lastTts = Date.now();
  const res = await callGemini(TTS_MODELS, {
    contents: [{ role: 'user', parts: turns.map((t) => (multi ? { text: t.text, speech_metadata: { speaker: t.speaker } } : { text: t.text })) }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: multi
        ? { multiSpeakerVoiceConfig: { speakerVoiceConfigs: names.map((n) => ({ speaker: n, voiceConfig: voice(n) })) } }
        : { voiceConfig: voice(names[0]) },
    },
  });
  const data = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData?.data;
  if (!data) throw new Error('TTS 응답에 음성이 없습니다.');
  return Buffer.from(data, 'base64');
}

async function makeAudio(section, speakers, outFile) {
  const tmp = await mkdtemp(path.join(tmpdir(), 'celpip-'));
  try {
    const list = [];
    for (const [i, chunk] of chunkTurns(section.turns).entries()) {
      const buf = await tts(chunk, speakers);
      const isWav = buf.subarray(0, 4).toString() === 'RIFF';
      const raw = path.join(tmp, `${i}.${isWav ? 'wav' : 'pcm'}`);
      const wav = path.join(tmp, `n${i}.wav`);
      await writeFile(raw, buf);
      execFileSync('ffmpeg', ['-v', 'error', '-y', ...(isWav ? [] : ['-f', 's16le', '-ar', '24000', '-ac', '1']), '-i', raw, '-ar', '24000', '-ac', '1', wav]);
      list.push(`file '${wav}'`);
    }
    await writeFile(path.join(tmp, 'list.txt'), list.join('\n'));
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-b:a', '32k', outFile]);
  } finally { await rm(tmp, { recursive: true, force: true }); }
}

function timings(file, turns) {
  const log = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', 'silencedetect=noise=-35dB:d=0.2', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(log);
  if (!d) return null;
  const starts = [...log.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Math.max(0, +m[1]));
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
  return alignTurns(turns, d[1] * 3600 + d[2] * 60 + +d[3], ends.map((e, i) => [starts[i], e]));
}

export function partWords(p) {
  const texts = p.sections.flatMap((s) => [...s.turns.map((t) => t.text), ...s.questions.map((q) => q.question)]);
  return [...new Set(texts.flatMap(splitWords).map(wordKey).filter((w) => /[a-z]/.test(w)))];
}

const DICT_SCHEMA = obj({ entries: arr(obj({ word: str, meanings: arr(str) })) });

// 대본과 질문의 모든 단어에 한국어 뜻을 붙인다. 빠진 단어는 다시 요청한다.
async function addGlossary(p, save) {
  p.glossary ||= {};
  const context = p.sections.flatMap((s) => s.turns.map((t) => t.text)).join('\n');
  for (let round = 0; round < 2; round++) {
    const missing = partWords(p).filter((w) => !Object.hasOwn(p.glossary, w));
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
    if (!missing.length) break;
  }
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
        body: JSON.stringify({ prompt: `${promptText}, realistic professional photograph, natural lighting, no text, no letters, no logos, no watermark`, steps: 4 }),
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

// Part 5: 세 사람이 탁자에 앉은 사진을 만들고, 사진 속 얼굴 위치를 찾아 화면의 이름표 위치로 쓴다.
const PEOPLE_SCHEMA = obj({ people: arr(obj({ x: { type: 'NUMBER' }, y: { type: 'NUMBER' }, gender: { type: 'STRING', enum: ['male', 'female'] } })) });
async function addStage(p, dir, save) {
  const g = p.speakers.map((s) => (s.gender === 'male' ? 'a man' : 'a woman'));
  const name = 'part5.jpg', file = path.join(dir, name);
  await generateImageCF(`Three colleagues sitting side by side at a meeting table, facing slightly toward each other in a discussion, seated from left to right: ${g.join(', ')}, evenly spaced, all three faces clearly visible, medium shot, ${p.sceneEn}`, file);
  const data = (await readFile(file)).toString('base64');
  let people = null;
  try {
    const res = await callGemini(TEXT_MODELS, {
      contents: [{ role: 'user', parts: [{ text: 'This photo shows three people. From left to right, give each person: x = horizontal centre of the face as a fraction 0-1 of the image width, y = vertical position of the top of the head as a fraction 0-1 of the image height, and gender.' }, { inlineData: { mimeType: 'image/jpeg', data } }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: PEOPLE_SCHEMA },
    });
    const found = JSON.parse(res.candidates[0].content.parts.map((x) => x.text || '').join('')).people;
    const ok = Array.isArray(found) && found.length === 3 && found.every((f) => f.x > 0.02 && f.x < 0.98 && f.y >= 0 && f.y < 0.9);
    if (ok) people = [...found].sort((a, b) => a.x - b.x);
  } catch (e) { console.warn(`얼굴 위치 찾기 실패, 기본 위치 사용: ${e?.message}`); }
  if (!people) people = [{ x: 0.17, y: 0.2, gender: null }, { x: 0.5, y: 0.2, gender: null }, { x: 0.83, y: 0.2, gender: null }];
  // 목소리 성별이 같은 사람에게 말하는 사람을 맞춘다. 맞는 사람이 없으면 왼쪽부터 순서대로.
  const free = people.map((_, i) => i), place = new Array(3);
  p.speakers.forEach((s, i) => { const k = free.find((j) => people[j].gender === s.gender); if (k !== undefined) { place[i] = k; free.splice(free.indexOf(k), 1); } });
  p.speakers.forEach((s, i) => { if (place[i] === undefined) place[i] = free.shift(); });
  p.stage = { image: name, people: p.speakers.map((s, i) => ({ speaker: s.name, x: +people[place[i]].x.toFixed(3), y: +Math.max(0.05, people[place[i]].y - 0.02).toFixed(3) })) };
  delete p.sceneEn;
  await save();
}

async function main() {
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

  // 1) 대본과 문제
  for (const spec of PARTS) {
    if (lesson.parts.some((p) => p.part === spec.part)) continue;
    console.log(`[${date}] Part ${spec.part} 작성 중...`);
    try {
      { const lv = levelFor(`${date}|L|${spec.part}`, env); LEVEL = lv.text; CUR_LV = lv.label; }
      CUR_SEED = pickSeed(`${date}|L|${spec.part}`, [...lesson.parts.map((x) => x.seed).filter(Boolean), ...usedSeeds]);
      const p = await writePart(spec, [...recent, ...lesson.parts.map((x) => x.title)]);
      p.seed = CUR_SEED; if (CUR_LV) p.level = CUR_LV;
      lesson.parts.push(p);
      lesson.parts.sort((a, b) => a.part - b.part);
      await save();
    } catch (e) { errors.push(`Part ${spec.part} 대본: ${e?.message}`); }
  }
  if (!lesson.parts.length) throw new Error(errors.join('\n'));

  // 1-2) Part 5 사진 (실패해도 사진만 빠지고 문제는 그대로)
  for (const p of lesson.parts) {
    if (p.sceneEn === undefined) continue;
    console.log(`[${date}] Part ${p.part} 사진 생성 중...`);
    try { await addStage(p, dir, save); } catch (e) { errors.push(`Part ${p.part} 사진: ${e?.message}`); }
  }

  // 2) 음성 (실패해도 앱은 브라우저 음성으로 대체한다)
  for (const p of lesson.parts) {
    for (const [i, s] of p.sections.entries()) {
      const name = `part${p.part}-${i + 1}.mp3`;
      if (s.audio && (await exists(path.join(dir, name)))) continue;
      console.log(`[${date}] ${name} 음성 생성 중...`);
      try { await makeAudio(s, p.speakers, path.join(dir, name)); s.audio = name; delete s.times; await save(); }
      catch (e) { s.audio = null; errors.push(`${name}: ${e?.message}`); }
    }
  }
  for (const p of lesson.parts)
    for (const s of p.sections) if (s.audio && !s.times) s.times = timings(path.join(dir, s.audio), s.turns);
  await save();

  // 3) 단어 뜻 (실패해도 문제 풀이는 가능)
  for (const p of lesson.parts) {
    console.log(`[${date}] Part ${p.part} 단어 뜻 생성 중...`);
    try { await addGlossary(p, save); } catch (e) { errors.push(`Part ${p.part} 단어 뜻: ${e?.message}`); }
  }

  // 4) 목록 갱신, 한도를 넘는 오래된 날짜 삭제
  const days = (await readdir(DATA)).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().reverse();
  const next = [];
  for (const d of days) {
    const l = await readJson(path.join(DATA, d, 'lesson.json'));
    if (!l?.parts.length) continue;
    if (next.length >= KEEP_LESSONS) { await rm(path.join(DATA, d), { recursive: true, force: true }); continue; }
    next.push({ date: d, parts: l.parts.map((p) => ({ part: p.part, title: p.title, topic: p.topic || 'Other', ...(p.seed ? { seed: p.seed } : {}) })) });
  }
  const sample = index.find((d) => d.date === 'sample');
  if (sample && !next.length) next.push(sample);
  await writeFile(path.join(DATA, 'index.json'), JSON.stringify(next, null, 1));

  console.log(`완료: ${lesson.parts.length}/6 Part`);
  if (errors.length) { console.warn('일부 실패:\n' + errors.join('\n')); if (lesson.parts.length < 6) process.exitCode = 1; }
}

main().catch((e) => { console.error(e?.message ?? e); process.exit(1); });
