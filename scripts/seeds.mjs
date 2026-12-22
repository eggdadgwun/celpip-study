// 주제 다양성: 문제마다 "이번에 다룰 소재"를 코드가 미리 정해 준다(Gemini가 비슷한 주제를 반복하지 않도록).
// 최근에 쓴 소재는 건너뛰고, 같은 실행(하루) 안에서도 겹치지 않게 고른다.
// 선택한 소재는 lesson의 part.seed 로 기록되고 index.json 에도 남는다.
export const SEEDS = [
  // 집·이웃
  'a landlord raising rent and a tenant negotiating', 'a noisy neighbour and an upstairs apartment', 'moving to a new city and setting up utilities', 'a condo board deciding on a lobby renovation', 'a basement suite renovation and permits', 'a shared laundry room schedule dispute', 'buying a first used car from a private seller', 'a leaking roof and a home insurance claim', 'a roommate leaving mid-lease', 'a street party that needs a city permit',
  // 일·직장
  'a new employee’s first week orientation', 'a manager changing the team’s shift schedule', 'a co-worker asking to swap vacation days', 'a job interview for a seasonal retail position', 'a company moving to a four-day work week', 'a performance review and a request for a raise', 'training for a new inventory software system', 'a workplace safety drill', 'working from home versus returning to the office', 'a small bakery hiring its first employee', 'an office fundraiser for a local food bank', 'a delayed shipment that affects a client',
  // 건강
  'booking a family doctor appointment', 'a pharmacy explaining side effects of a prescription', 'starting a morning running routine', 'a workplace wellness challenge', 'a dentist office rescheduling a cleaning', 'a flu-shot clinic at a community centre', 'a sleep problem and advice from a friend', 'a gym membership cancellation', 'healthy school lunches', 'a mental health awareness week at a college',
  // 교육
  'choosing between two college programs', 'a parent-teacher meeting about homework load', 'a university study group before exams', 'a library offering free coding classes for seniors', 'applying for a scholarship', 'a school trip to a science museum', 'an adult learner returning to school at night', 'a language exchange club', 'a student asking a professor for an extension', 'a high school introducing a no-phone policy',
  // 여행·교통
  'a delayed flight and a rebooking counter', 'planning a road trip through the Rockies', 'a bus route being cut by the city', 'a lost suitcase at an airport', 'a hotel booking mix-up', 'a new bike-lane network downtown', 'a ferry trip to an island community', 'a train strike and commuting alternatives', 'renting a camper van for a holiday', 'a tourist asking for directions to a festival', 'a ride-share driver and a passenger talking about the city',
  // 쇼핑·서비스
  'returning a damaged online order', 'comparing two internet providers', 'a furniture store delivery problem', 'a supermarket introducing self-checkout', 'a wedding dress alteration', 'a bank explaining a new savings account', 'a phone repair shop quote', 'a restaurant that over-charged a bill', 'a farmers’ market vendor and a customer', 'a hair salon booking mistake', 'a dry cleaner who lost a jacket',
  // 지역사회
  'a neighbourhood cleanup day', 'a new playground in a park', 'a volunteer fire department open house', 'a town hall about a new recycling program', 'a seniors’ centre starting a choir', 'a youth hockey league short of coaches', 'a community centre’s swimming lesson schedule', 'a local museum asking for donations', 'a proposal to plant trees along a main street', 'a snow-removal complaint', 'a public library extending its weekend hours', 'a newcomers’ welcome event', 'a food truck festival and noise rules', 'a local radio station seeking volunteers',
  // 여가·취미·예술
  'organizing a surprise birthday party', 'a book club picking its next novel', 'an amateur photography exhibition', 'a community theatre casting call', 'a hiking club planning a trail trip', 'a cooking class for beginners', 'a board-game café opening', 'a local band booking its first gig', 'a pottery workshop', 'a fishing weekend with friends', 'a neighbourhood soccer tournament', 'a garden club swapping seeds', 'a film festival volunteer shift', 'a knitting circle’s charity project',
  // 기술·미디어
  'a smartphone app that tracks household spending', 'an online privacy scare after a data breach', 'a tutorial on video calls for grandparents', 'screen time rules for teenagers', 'a smart thermostat installation', 'a local newspaper moving online', 'a drone used for wedding photos', 'a software update that breaks a work tool', 'a community Wi-Fi project in a rural area', 'artificial intelligence tools in the classroom',
  // 환경·날씨·에너지
  'a heat wave and cooling centres', 'a plastic-bag ban in a small town', 'solar panels on a school roof', 'a rainwater collection barrel program', 'a wildfire smoke warning', 'a composting pilot in an apartment building', 'an electric-car charging station proposal', 'a wetland restoration project', 'a power outage during a winter storm', 'a river cleanup by a canoe club', 'a bird-watching count',
  // 경제·금융
  'saving for a down payment', 'a small business applying for a loan', 'budgeting for a family vacation', 'a tax-filing question at a community clinic', 'a credit card fraud alert', 'a co-op grocery store', 'a charity auction', 'rising grocery prices and a meal-planning plan',
  // 음식·문화·정착
  'a potluck for coworkers from different countries', 'a Lunar New Year celebration at a school', 'a settlement agency helping a newcomer find work', 'opening a family restaurant', 'a citizenship ceremony and preparation', 'a language class for new immigrants', 'a local food bank restocking', 'a Thanksgiving dinner and a guest with allergies', 'a cultural heritage walking tour',
  // 반려동물·가족·인간관계
  'adopting a dog from a shelter', 'a lost cat poster in the neighbourhood', 'a family discussing a grandparent moving closer', 'a babysitting arrangement', 'a friend asking for advice about a career change', 'a sibling planning a wedding speech', 'a teenager asking for a part-time job', 'a neighbour borrowing a ladder and breaking it',
  // 스포츠·안전·행정
  'a city pool reopening after repairs', 'a marathon route and road closures', 'a swimming safety course for kids', 'a bike helmet campaign', 'a parking-permit rule change near a stadium', 'a recreation centre fee increase', 'a lost-and-found office at a train station', 'a municipal request to repaint crosswalks', 'a youth summer job program', 'an animal shelter fundraising run',
];

// 문자열 해시 → 0..1 (같은 날·같은 Part는 항상 같은 순서가 되도록)
function rnd(str) { let h = 2166136261; for (const c of str) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }

// key: "날짜|분야|Part" 등. used: 최근에 쓴 소재들(최신순). 안 쓴 소재 중에서 고르고, 다 썼으면 가장 오래전에 쓴 것을 다시 쓴다.
export function pickSeed(key, used = []) {
  const last = new Map(); used.slice(0, 100).forEach((s, i) => { if (!last.has(s)) last.set(s, i); }); // used는 최신순(앞이 최근)
  const fresh = SEEDS.filter((s) => !last.has(s));
  const pool = fresh.length ? fresh : [...SEEDS].sort((a, b) => (last.get(b) ?? 0) - (last.get(a) ?? 0)).slice(0, 20);
  return pool[Math.floor(rnd(key + '|' + pool.length) * pool.length)];
}
export const seedRule = (seed) => (seed ? `Subject for this item (required): "${seed}". Build the whole scenario around this subject; do not switch to a different subject. Invent fresh characters and details.` : '');
