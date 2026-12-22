// 전체 Level: Admin이 data 브랜치에 올린 config.json({"level":"9-10"})을 읽는다. 없으면 9-10.
// TARGET_LEVEL 환경변수가 있으면 그것이 우선한다.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BANDS = ['5-6', '7-8', '9-10', '11-12', '8-12'];  // '8-12' = 문제마다 8~12 중에서 다양하게
export function levelBand(env = process.env) {
  try {
    const c = JSON.parse(readFileSync(path.join(env.DATA_DIR || path.join(ROOT, 'site', 'data'), 'config.json'), 'utf8'));
    if (BANDS.includes(c.level)) return c.level;
  } catch { /* 설정 없음 */ }
  return '8-12';   // 설정이 없으면 자동 생성은 8~12를 섞어서 만든다
}
export const levelText = (env = process.env) => env.TARGET_LEVEL || `CELPIP level ${levelBand(env)}`;

function rnd(str) { let h = 2166136261; for (const c of str) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
// 문제 하나의 수준. '8-12'면 key(날짜|분야|Part)로 8·9·10·11·12 중 하나를 고른다(같은 키는 항상 같은 값).
// 반환: { text: 프롬프트용 문구, band: 'CLB 숫자', label: 화면 표시용 'CELPIP 10' | '' }
export function levelFor(key, env = process.env) {
  if (env.TARGET_LEVEL) return { text: env.TARGET_LEVEL, band: '', label: '' };
  const b = levelBand(env);
  if (b === '8-12') { const n = 8 + Math.floor(rnd(`${key}|lv`) * 5); return { text: `CELPIP level ${n} (CLB ${n})`, band: String(n), label: `CELPIP ${n}` }; }
  return { text: `CELPIP level ${b}`, band: b, label: `CELPIP ${b}` };
}
