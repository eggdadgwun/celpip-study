// 전체 Level: Admin이 data 브랜치에 올린 config.json({"level":"9-10"})을 읽는다. 없으면 9-10.
// TARGET_LEVEL 환경변수가 있으면 그것이 우선한다.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BANDS = ['5-6', '7-8', '9-10', '11-12'];
export function levelBand(env = process.env) {
  try {
    const c = JSON.parse(readFileSync(path.join(env.DATA_DIR || path.join(ROOT, 'site', 'data'), 'config.json'), 'utf8'));
    if (BANDS.includes(c.level)) return c.level;
  } catch { /* 설정 없음 */ }
  return '9-10';
}
export const levelText = (env = process.env) => env.TARGET_LEVEL || `CELPIP level ${levelBand(env)}`;
