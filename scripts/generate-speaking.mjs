// 매일 CELPIP Speaking Task 1~8 (문제 + 샘플 답안 + 그림)을 Gemini API + Cloudflare Workers AI로 생성한다.
// 같은 날짜로 다시 실행하면 이미 만든 Task는 건너뛰고 빠진 것만 채운다.
// 그림은 Cloudflare Workers AI(flux-1-schnell)로 생성해 JPEG로 저장한다. Task 3과 4는 같은 그림.
import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import '../site/words.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch {}

const env = process.env;
const KEY = env.GEMINI_API_KEY;
const CF_ACCOUNT_ID = env.CF_ACCOUNT_ID;
const CF_API_TOKEN = env.CF_API_TOKEN;
const API = env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com/v1beta';
const TEXT_MODELS = (env.TEXT_MODELS || 'gemini-3.5-flash-lite,gemini-3.8-flash,gemini-3.6-flash,gemini-3.1-flash-lite').split(',');
const DICT_MODELS = (env.DICT_MODELS || 'gemini-3.5-flash-lite,gemini-3.8-flash,gemini-3.6-flash,gemini-3.1-flash-lite').split(',');
const TZ = env.APP_TIMEZONE || 'America/Toronto';
import { levelFor } from './level.mjs';
import { pickSeed, seedRule, trendNote, peopleRule, TOPICS } from './seeds.mjs';
let CUR_SEED = '', CUR_LV = '';
let LEVEL = levelFor('init', env).text;
const KEEP_LESSONS = Number(env.KEEP_LESSONS || 50);
const DATA = path.join(env.DATA_DIR || path.join(ROOT, 'site', 'data'), 'speaking');

export const SPEAK_TASKS = [
  { part: 1, name: 'Giving Advice', prep: 30, speak: 90,
    brief: 'Someone the test-taker knows faces a decision or a new situation. Ask the test-taker to give them advice.' },
  { part: 2, name: 'Talking about a Personal Experience', prep: 30, speak: 60,
    brief: 'Ask the test-taker to talk about a past experience. Suggest two or three possibilities, then ask what happened and how they felt.' },
  { part: 3, name: 'Describing a Scene', prep: 30, speak: 60, scene: 'shared' },
  { part: 4, name: 'Making Predictions', prep: 30, speak: 60, scene: 'shared' },
  { part: 5, name: 'Comparing and Persuading', prep: 60, speak: 60, choose: 60,
    brief: 'The test-taker must choose between two options (for a purchase, venue, plan or service). Later a family member, friend or coworker prefers a third option, and the test-taker persuades that person that their own choice is better.' },
  { part: 6, name: 'Dealing with a Difficult Situation', prep: 60, speak: 60,
    brief: 'A dilemma involving two people. The test-taker chooses ONE of two people to talk to and explains the situation tactfully.' },
  { part: 7, name: 'Expressing Opinions', prep: 30, speak: 90,
    brief: 'A yes/no opinion question on an everyday social, school, work or community issue. Ask for the opinion with reasons and details.' },
  { part: 8, name: 'Describing an Unusual Situation', prep: 30, speak: 60, scene: 'unusual',
    brief: 'The test-taker sees one unusual object or scene and phones a specific person to describe it in detail, for a stated reason, ending with a request or question.' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const readJson = async (p, d) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch { return d; } };
const str = { type: 'STRING' };
const arr = (items) => ({ type: 'ARRAY', items });
const obj = (properties) => ({ type: 'OBJECT', properties, required: Object.keys(properties) });
const option = obj({ title: str, icon: str, photoQuery: str, imagePrompt: str, points: arr(str) });
const base = {
  title: str,
  topic: { type: 'STRING', enum: TOPICS },
  prompt: str,
  samples: obj({ weak: str, normal: str, top: str }),
  keywords: arr(obj({ phrase: str, meaningKo: str })),
  tipsKo: arr(str),
};
const task = (extra = {}) => obj({ ...base, ...extra });

function schemaOf(spec) {
  if (spec.scene === 'shared') return obj({ sceneDescription: str, imagePrompt: str, photoQuery: str, describe: task(), predict: task() });
  if (spec.scene === 'unusual') return task({ sceneDescription: str, imagePrompt: str, photoQuery: str });
  if (spec.part === 5) return task({ options: arr(option), rival: option, followUp: str });
  if (spec.part === 6) return task({ choices: arr(str) });
  return task();
}

function prompt(spec, recent) {
  const common = `You write original practice for the CELPIP-General Speaking test (Canadian English). Never copy official or published test content. ${peopleRule(`S${spec.part}`)}
Target level: ${LEVEL}.
title: a short English title, different from: ${recent.join('; ') || '(none)'}. topic: the closest category.
${trendNote(`S${spec.part}`)}
${seedRule(`S${spec.part}`, CUR_SEED)}
samples: three spoken answers to the same prompt. weak is about CELPIP level 5, with simple language and a few natural learner mistakes. normal is about level 7-8. top is about level 10-11. Each must be speakable within the time limit (about 2 words per second). Plain text, paragraphs separated by \\n.
keywords: 6-8 useful words or phrases that appear in the top sample, each with a short Korean meaning.
tipsKo: 3 short Korean tips on how to organize an answer to this prompt.`;
  const imgRules = `imagePrompt: a detailed English prompt (2-3 sentences) for an AI image generator to draw the scene in a clear, realistic everyday illustration style with natural lighting, no text, no labels, and no watermarks. Clearly describe the setting, each person's appearance/action/position, and key objects.
photoQuery: a short English search phrase (3-6 words, no names or brands) to find a matching real stock photo, e.g. "family baking cookies kitchen".
sceneDescription: an accurate English inventory of everything in the image and where it is (used to check the test-taker's answer).`;
  if (spec.scene === 'shared') return `${common}
Create one picture used for both Task 3 (Describing a Scene, 60 seconds) and Task 4 (Making Predictions, 60 seconds).
The scene is a busy everyday Canadian place with 4 to 6 people doing different things, at least two of which are clearly about to cause something to happen.
${imgRules}
describe.prompt: ask the test-taker to describe what is happening to someone who cannot see the picture.
predict.prompt: ask what will most probably happen next in this picture.
Samples for each task must match the drawing.`;
  const head = `${common}
Create Task ${spec.part}: ${spec.name}. Preparation ${spec.prep} seconds, speaking ${spec.speak} seconds.
${spec.brief}`;
  if (spec.scene === 'unusual') return `${head}
${imgRules}
The unusual object or scene must be the clear centre of the picture and easy to see, and the picture must show exactly what the samples describe. prompt: the situation, who to call, and what to ask. Do not describe the object's appearance in the prompt.`;
  if (spec.part === 5) return `${head}
prompt: the situation and the instruction to choose one of two options. options: exactly 2, each with a title, one emoji in icon, photoQuery (a 3-6 word English search phrase, no names or brands, for a REAL photo that clearly shows that option, e.g. "cozy neighborhood cafe interior"), imagePrompt (a 1-2 sentence English prompt for a realistic photo-style picture of that option, no text), and 4 short bullet points including a price or practical fact. rival: a third option in the same format (also with photoQuery and imagePrompt), preferred by the other person. followUp: 1-2 sentences saying who prefers the third option and asking the test-taker to persuade them that the chosen option is better.
Samples: assume the test-taker chose the first option.`;
  if (spec.part === 6) return `${head}
prompt: the dilemma only, without the choices. choices: exactly 2, each an instruction beginning "Talk to". Samples answer the first choice.`;
  return `${head}\nprompt: the full instruction shown to the test-taker.`;
}

// 기존 SVG 호환용 유지
export function cleanSvg(raw) {
  let s = String(raw || '').replace(/```(?:svg|xml)?/g, '').replace(/<\?xml[\s\S]*?\?>|<!--[\s\S]*?-->/g, '').trim();
  const fail = (m) => { throw new Error(`svg: ${m}`); };
  if (!s.startsWith('<svg') || !s.endsWith('</svg>')) fail('not an svg');
  if (s.length > 80000) fail('too large');
  if (/<(script|foreignObject|image|iframe|text|!DOCTYPE|!ENTITY)\b|\son\w+\s*=|(href|src)\s*=\s*["'](?!#)|url\(\s*["']?(?!#)|@import/i.test(s)) fail('forbidden content');
  if (/&(?!(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);)/i.test(s)) fail('bad entity');
  const open = s.slice(0, s.indexOf('>') + 1);
  if (!/viewBox\s*=/.test(open)) fail('no viewBox');
  if (!/xmlns\s*=/.test(open)) s = s.replace('<svg', '<svg xmlns="[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)"');
  const stack = [];
  const rest = s.replace(/<(\/?)([A-Za-z][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/g, (_, close, name, __, self) => {
    if (close) { if (stack.pop() !== name) fail(`unbalanced ${name}`); } else if (!self) stack.push(name);
    return '';
  });
  if (stack.length || rest.includes('<')) fail('malformed');
  if ((s.match(/<(rect|circle|ellipse|path|polygon|line|polyline)\b/g) || []).length < 15) fail('too simple');
  return s;
}

function common(spec, raw) {
  const fail = (m) => { throw new Error(`Task ${spec.part}: ${m}`); };
  if (!raw?.title?.trim() || !raw.prompt?.trim()) fail('title/prompt');
  if (!['weak', 'normal', 'top'].every((k) => raw.samples?.[k]?.trim())) fail('samples');
  return {
    part: spec.part, name: spec.name, title: raw.title, topic: TOPICS.includes(raw.topic) ? raw.topic : 'Other',
    prep: spec.prep, speak: spec.speak, ...(spec.choose ? { choose: spec.choose } : {}),
    prompt: raw.prompt, samples: raw.samples, keywords: (raw.keywords || []).slice(0, 10), tipsKo: (raw.tipsKo || []).slice(0, 5),
  };
}

export function packTask(spec, raw) {
  const p = common(spec, raw);
  if (spec.part === 5) {
    const ok = (o) => o?.title?.trim() && o.points?.length >= 2;
    if (raw.options?.length !== 2 || !raw.options.every(ok) || !ok(raw.rival) || !raw.followUp?.trim()) throw new Error('Task 5: options');
    return { ...p, options: raw.options, rival: raw.rival, followUp: raw.followUp };
  }
  if (spec.part === 6) {
    if (raw.choices?.length !== 2 || raw.choices.some((c) => !c?.trim())) throw new Error('Task 6: choices');
    return { ...p, choices: raw.choices };
  }
  if (spec.scene === 'unusual') {
    if (!raw.sceneDescription?.trim() || !raw.imagePrompt?.trim()) throw new Error('Task 8: sceneDescription/imagePrompt');
    return { ...p, sceneDescription: raw.sceneDescription, imagePrompt: raw.imagePrompt, photoQuery: String(raw.photoQuery || '') };
  }
  return p;
}

export function packScene(raw) {
  if (!raw?.sceneDescription?.trim() || !raw?.imagePrompt?.trim()) throw new Error('Task 3/4: sceneDescription/imagePrompt');
  return [[3, raw.describe], [4, raw.predict]].map(([n, t]) => ({
    ...common(SPEAK_TASKS[n - 1], t),
    sceneDescription: raw.sceneDescription,
    imagePrompt: raw.imagePrompt,
    photoQuery: String(raw.photoQuery || ''),
  }));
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

// 실제 사진(Pexels, 무료 라이선스)을 찾아 저장한다. 키(PEXELS_API_KEY)가 없거나 실패하면 null → 기존 AI 그림으로 대체.
export async function fetchStockPhoto(query, outPath) {
  const key = process.env.PEXELS_API_KEY;
  if (!key || !query?.trim()) return null;
  try {
    const res = await fetch(`${process.env.PEXELS_API_BASE || 'https://api.pexels.com'}/v1/search?query=${encodeURIComponent(query)}&per_page=15&orientation=landscape`, { headers: { Authorization: key }, signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`Pexels HTTP ${res.status}`);
    const list = ((await res.json()).photos || []).filter((x) => x.width >= x.height && x.src?.large);
    if (!list.length) throw new Error('no photo found');
    const ph = list.filter((x) => x.photographer && x.url)[0] && list.filter((x) => x.photographer && x.url).slice(0, 5).sort(() => Math.random() - 0.5)[0];
    if (!ph) throw new Error('no photo with photographer credit');
    const img = await fetch(ph.src.large, { signal: AbortSignal.timeout(60000) });
    if (!img.ok) throw new Error(`photo HTTP ${img.status}`);
    const buf = Buffer.from(await img.arrayBuffer());
    await writeFile(outPath, buf);
    return { buf, credit: { text: `Photo by ${ph.photographer} on Pexels`, url: ph.url, by: ph.photographer, byUrl: ph.photographer_url } };
  } catch (e) { console.warn(`Pexels 사진을 쓰지 못했습니다: ${e?.message}`); return null; }
}
// 고른 사진을 Gemini가 보고 제목(caption)과 정확한 장면 설명을 만든다. (채점 근거와 사진이 일치해야 하므로)
async function describePhoto(buf) {
  const res = await callGemini(TEXT_MODELS, {
    contents: [{ role: 'user', parts: [{ text: 'Look at this photo for a CELPIP Speaking picture task. Return caption: a short title case caption (3-7 words, like "Family Baking Cookies Together"), and sceneDescription: an accurate English inventory of everything visible and where it is (people, actions, objects, setting).' }, { inlineData: { mimeType: 'image/jpeg', data: buf.toString('base64') } }] }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: obj({ caption: str, sceneDescription: str }), temperature: 0.2 },
  });
  const r = JSON.parse(textOf(res));
  if (!r.caption?.trim() || !r.sceneDescription?.trim()) throw new Error('describePhoto: empty');
  return r;
}

async function generateImageCF(promptText, outPath) {
  if (!CF_ACCOUNT_ID || !CF_API_TOKEN) throw new Error('CF_ACCOUNT_ID 또는 CF_API_TOKEN이 없습니다.');
  const url = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${CF_API_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `${promptText}, realistic everyday illustration style, clear details, natural lighting, no text, no watermark, no labels`,
          steps: 4,
        }),
        signal: AbortSignal.timeout(120000),
      });
      if (!res.ok) throw new Error(`Cloudflare AI HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const data = await res.json();
      const base64 = data?.result?.image;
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

const textOf = (res) => res.candidates[0].content.parts.map((x) => x.text || '').join('');

async function write(spec, recent) {
  let last;
  for (let i = 0; i < 3; i++) {
    const res = await callGemini(TEXT_MODELS, {
      contents: [{ role: 'user', parts: [{ text: prompt(spec, recent) }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: schemaOf(spec) },
    });
    try {
      const raw = JSON.parse(textOf(res));
      return spec.scene === 'shared' ? packScene(raw) : [packTask(spec, raw)];
    } catch (e) { last = e; console.warn(`Task ${spec.part} 재시도: ${e?.message}`); }
  }
  throw last ?? new Error('Gemini 호출 실패(원인 불명)');
}

const DICT_SCHEMA = obj({ entries: arr(obj({ word: str, meanings: arr(str) })) });

export function taskTexts(p) {
  return [p.prompt, p.followUp, ...(p.choices || []), ...[...(p.options || []), p.rival].filter(Boolean).flatMap((o) => [o.title, ...o.points]), ...Object.values(p.samples)].filter(Boolean);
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
  const has = (n) => lesson.parts.some((p) => p.part === n);

  for (const spec of SPEAK_TASKS) {
    if (spec.part === 4) continue; // Task 3과 함께 만든다
    if (has(spec.part) && (spec.part !== 3 || has(4))) continue;
    const label = spec.part === 3 ? '3·4' : spec.part;
    console.log(`[${date}] Speaking Task ${label} 작성 중...`);
    try {
      { const lv = levelFor(`${date}|S|${spec.part}`, env); LEVEL = lv.text; CUR_LV = lv.label; }
      CUR_SEED = pickSeed(`S${spec.part}`, `${date}|S|${spec.part}`, [...lesson.parts.map((x) => x.seed).filter(Boolean), ...usedSeeds]);
      const made = await write(spec, [...recent, ...lesson.parts.map((x) => x.title)]);
      for (const m of made) { m.seed = CUR_SEED; if (CUR_LV) m.level = CUR_LV; }
      if (spec.scene === 'shared' || spec.scene === 'unusual') {
        const imgName = spec.scene === 'shared' ? 'task34.jpg' : 'task8.jpg';
        console.log(`[${date}] Speaking Task ${label} 그림 생성 중...`);
        const stock = await fetchStockPhoto(made[0].photoQuery, path.join(dir, imgName));
        let seen = null;
        if (stock) { try { seen = await describePhoto(stock.buf); } catch (e) { console.warn(`사진 설명 실패, AI 그림으로 대체: ${e?.message}`); } }
        if (!seen) await generateImageCF(made[0].imagePrompt, path.join(dir, imgName));
        for (const m of made) {
          m.image = imgName;
          if (seen) { m.sceneDescription = seen.sceneDescription; m.credit = { caption: seen.caption, ...stock.credit }; }
          else m.credit = { text: 'AI-generated image: FLUX.1 [schnell] (Black Forest Labs) via Cloudflare Workers AI' };
          delete m.imagePrompt; delete m.photoQuery;
        }
      }
      if (spec.part === 5) {
        const m = made[0];
        console.log(`[${date}] Speaking Task 5 선택지 사진 생성 중...`);
        for (const [o, nm] of [[m.options[0], 'task5-a.jpg'], [m.options[1], 'task5-b.jpg'], [m.rival, 'task5-c.jpg']]) {
          try {
            const stock = await fetchStockPhoto(o.photoQuery || o.title, path.join(dir, nm));
            if (stock) o.credit = { text: stock.credit.text, url: stock.credit.url, by: stock.credit.by, byUrl: stock.credit.byUrl };
            else if (o.imagePrompt) { await generateImageCF(o.imagePrompt, path.join(dir, nm)); o.credit = { text: 'AI-generated image: FLUX.1 [schnell] (Black Forest Labs) via Cloudflare Workers AI' }; }
            else continue;
            o.image = nm;
          } catch (e) { console.warn(`Task 5 선택지 사진 실패(아이콘 유지): ${e?.message}`); }
          delete o.photoQuery; delete o.imagePrompt;
        }
      }
      lesson.parts = [...lesson.parts.filter((p) => !made.some((m) => m.part === p.part)), ...made].sort((a, b) => a.part - b.part);
      await save();
    } catch (e) { errors.push(`Task ${label}: ${e?.message}`); }
  }
  if (!lesson.parts.length) throw new Error(errors.join('\n'));

  for (const p of lesson.parts) {
    console.log(`[${date}] Speaking Task ${p.part} 단어 뜻 생성 중...`);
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

  console.log(`Speaking 완료: ${lesson.parts.length}/8 Task`);
  if (errors.length) { console.warn('일부 실패:\n' + errors.join('\n')); if (lesson.parts.length < 8) process.exitCode = 1; }
}

const invoked = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (invoked) main().catch((e) => { console.error(e?.message ?? e); process.exit(1); });
