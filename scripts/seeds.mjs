// 주제 다양성: 문제마다 "이번에 다룰 소재"를 코드가 미리 정해 준다(Gemini가 비슷한 주제를 반복하지 않도록).
// 소재 목록과 Part별 출제 경향은 site/trends.js에 있다(브라우저의 Generation 탭과 함께 쓴다).
// 선택한 소재는 lesson의 part.seed 로 기록되고 index.json 에도 남는다.
import '../site/trends.js';

export const TOPICS = Trends.TOPICS;
export const pickSeed = Trends.pick;       // (id: 'R3' 등, key: "날짜|분야|Part", used: 최근 소재, 최신순)
export const seedRule = Trends.rule;       // (id, seed)
export const trendNote = Trends.note;      // (id)
export const peopleRule = Trends.people;   // (id)
