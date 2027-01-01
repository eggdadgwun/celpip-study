// 출제 경향: Part(Task)마다 실제 시험에서 다루는 주제 범위와 소재 목록.
// 매일 자동 생성(scripts/seeds.mjs)과 브라우저의 Generation 탭(kit.js)이 이 파일 하나를 함께 쓴다.
// 근거(2026-12 조사): 공식 Study Pack 2026(Listening/Reading/Speaking/Writing Pro)의 Part별 설명과 예시 주제, 2026-12 응시자 후기에 나온 주제의 종류.
// 실제 문제나 연습 문제의 문장은 가져오지 않고, 소재는 모두 새로 적은 것이다. 소재를 늘리려면 아래 목록에 문구만 추가하면 된다.
globalThis.Trends = (() => {
  // 문제 분류(목록의 TOPIC 필터). 뒤의 4개는 Reading Part 3 같은 교양 지문용.
  const TOPICS = ['Shopping & Services', 'Work', 'Health', 'Education', 'Home', 'Travel & Transport', 'Community', 'Leisure', 'Nature & Science', 'History & People', 'Places & Geography', 'Technology'];

  // Part별 소재. { 묶음: [소재] } 모양이며, 최근에 안 나온 묶음부터 돌아가며 고른다.
  const SEEDS = {
    // ---------------- Listening ----------------
    L1: {
      service: ['returning a slow cooker without the receipt', 'a phone plan that charged unexpected roaming fees', 'a parcel marked as delivered that never arrived', 'a rental car that is not the size that was booked', 'a printer that will not connect after an update', 'a gym bag left on a city bus', 'a prescription that is not ready before a trip'],
      help: ['a new resident asking how to sort recycling in the building', 'a visitor looking for a building on a large campus', 'a coworker whose basement flooded overnight', 'a customer choosing paint for a damp bathroom', 'a parent registering late for a summer camp', 'a cyclist with a broken chain at a repair shop', 'a newcomer opening a library account without proof of address', 'a tenant locked out on a holiday evening'],
      planning: ['changing a catering order the day before an event', 'finding a pet sitter at short notice', 'a traveller who missed the last ferry', 'moving a piano into a third-floor apartment', 'booking a campsite for a large family in high season'],
    },
    L2: {
      friends: ['planning a surprise retirement party', 'deciding whether to join a curling league', 'catching up after a move to another province', 'splitting the cost of a cottage weekend', 'trying a new recipe that went wrong', 'choosing a gift for a friend’s new baby'],
      work: ['preparing a shared presentation for a client', 'covering a shift for a colleague', 'getting used to an open-plan office', 'organizing a team lunch with many dietary needs', 'a coworker who is thinking about going back to school'],
      family: ['helping a parent use online banking', 'deciding what to do on a long weekend', 'a teenager learning to drive in winter', 'sharing chores after a schedule change', 'sorting a grandparent’s old photographs', 'getting ready for the final game of the season'],
    },
    L3: {
      buying: ['a salesperson explaining the differences between two used cars', 'renting equipment for a child’s outdoor party', 'choosing a heat pump for an older house', 'picking hiking boots with an expert fitter', 'asking an optician about progressive lenses', 'arranging travel insurance for a parent’s visit'],
      learning: ['an experienced employee explaining a safety procedure', 'a guide describing how maple syrup is made', 'a beekeeper answering questions about starting a hive', 'a librarian explaining how to trace family history', 'a student asking an advisor about a co-op program', 'a park ranger explaining how to camp safely in bear country', 'an astronomer telling a visitor when to see the northern lights'],
      services: ['how to apply for a small business licence', 'how a community garden assigns plots', 'how blood donation appointments work', 'what to expect from a home energy assessment', 'how a museum accepts donated objects', 'becoming a volunteer firefighter'],
    },
    L4: {
      unexpected: ['a charity race that was interrupted by a flock of wild turkeys', 'a time capsule found during a school renovation', 'a message in a bottle returned to its writer decades later', 'a power failure that turned a concert into a singalong', 'a lost wedding ring found by a sewer crew', 'a small-town bakery overwhelmed by an online joke'],
      technology: ['drones delivering medicine to a remote community', 'a phone app that helps blind shoppers find products', 'sensors that warn a city about icy sidewalks', 'a robot that inspects old water pipes', 'a student invention that keeps vaccines cold', 'a 3D-printed bridge in a city park'],
      animals: ['a moose that wandered into a hospital lobby', 'a seal pup rescued from a marina', 'a beaver dam that saved a town from flooding', 'a dog that found a missing hiker', 'an owl nesting in a garden centre', 'volunteers helping salamanders cross a busy road'],
      local: ['a historic lighthouse moved away from an eroding cliff', 'a school bus route run by horses after a storm', 'a record crowd at a winter festival', 'a new ferry delayed by a design mistake', 'retired trades workers repairing bicycles for children'],
    },
    L5: {
      work: ['choosing a venue for a staff retreat', 'whether to hire a contractor or a permanent employee', 'how to spend a small training budget', 'redesigning a crowded break room', 'whether to open the shop on Sundays', 'replacing the company’s old delivery van'],
      community: ['planning a neighbourhood block party', 'where to hold a youth soccer tournament', 'what to build on an empty lot', 'how to raise money for a new rink roof', 'whether a community theatre should stage a classic or a new play', 'rules for a shared garden'],
      school: ['dividing the work in a group project', 'choosing a topic for a documentary assignment', 'planning a graduation dinner on a tight budget', 'picking a destination for a field trip', 'starting a campus second-hand store'],
    },
    L6: {
      environment: ['how coastal towns should respond to rising sea levels', 'whether old dams should be removed to help fish', 'protecting farmland or building homes', 'controlling deer in city parks', 'who should pay for wildfire prevention', 'the real cost of recycling programs'],
      technology: ['artificial intelligence in medical diagnosis', 'driverless buses in small cities', 'facial recognition in stores', 'online learning and student attention', 'the energy used by data centres', 'digital payments and people who rely on cash'],
      society: ['how to keep rural hospitals open', 'the decline of local newspapers', 'whether volunteering should be required in high school', 'tourism pressure on small communities', 'solutions to loneliness among seniors', 'a guaranteed basic income', 'how cities can deal with a housing shortage', 'the four-day work week'],
    },

    // ---------------- Reading ----------------
    R1: {
      community: ['asking an animal shelter about volunteering', 'a sports team captain writing about a coming tournament', 'a neighbour proposing a shared driveway snow plan', 'inviting a former teacher to a school reunion', 'asking a local author to speak to a book club', 'a choir looking for a new rehearsal space'],
      service: ['ordering a special cake for an anniversary', 'a complaint about a disappointing guided tour', 'a furniture repair that changed the colour of a family table', 'a hotel that lost a guest’s reservation', 'a photographer who delivered the wedding pictures late', 'asking a landscaper to change a garden plan'],
      work: ['colleagues arranging travel to a conference', 'a former employee asking for a reference letter', 'handing over a project before a long leave', 'a mentor giving news about a job opening in another city', 'thanking a team after a difficult product launch'],
      personal: ['a friend describing the first winter in Yukon', 'a cousin planning a family reunion on a farm', 'a former roommate asking to store boxes', 'news from a relative who started a small vineyard', 'advice from an aunt about buying a first home'],
    },
    R2: {
      transport: ['a ferry service to three islands', 'airport transfer options', 'a commuter rail line with weekend changes', 'car-share memberships', 'a hop-on hop-off city bus'],
      attraction: ['a science centre’s visitor information', 'a botanical garden through the seasons', 'guided kayak and whale-watching trips', 'an outdoor winter carnival', 'a historic fort with daily demonstrations', 'a film festival program', 'a national park campground'],
      programs: ['evening courses at a community college', 'swimming and fitness programs at a recreation centre', 'summer day camps for different ages', 'workshops at a public library', 'language and citizenship classes', 'a volunteer orientation week'],
      guide: ['how to sort household garbage and recycling', 'how to apply for a city parking permit', 'getting a photo identification card', 'borrowing tools from a tool library', 'how to dispose of paint, batteries and electronics', 'registering a pet with the city'],
      shopping: ['meal-kit delivery plans', 'home internet packages', 'moving companies', 'bicycle rental and repair shops', 'event halls for a family celebration', 'eyeglass stores and their warranties'],
    },
    // 공식 설명: 일반 독자를 위한 사실 위주의 교양 글. 만드는 법·작동 원리, 동물의 서식과 습성, 역사적 사건이나 명소, 인물 전기
    R3: {
      animals: ['how beavers reshape rivers and wetlands', 'the yearly journey of the monarch butterfly', 'how polar bears live on sea ice', 'the life cycle of Pacific salmon', 'how emperor penguins survive the Antarctic winter', 'the return of the sea otter and its effect on kelp forests', 'how honeybees share information in a hive', 'the narwhal and its tusk', 'the recovery of the whooping crane', 'how octopuses solve problems and hide', 'the snowshoe hare and the Canada lynx', 'how elephants communicate over long distances', 'how bats find food in the dark', 'the long migration of the Arctic tern', 'how the wood frog survives being frozen', 'the social life of wolves'],
      plants_body: ['how the sugar maple makes sap', 'carnivorous plants of Canadian bogs', 'how coral reefs form and why they bleach', 'the giant redwoods and how they reach such heights', 'how fungi connect the roots of trees', 'why leaves change colour in autumn', 'how vaccines train the immune system', 'what happens in the brain during sleep', 'how bread rises: the science of yeast', 'the history and biology of the potato'],
      earth_space: ['what causes the northern lights', 'the extreme tides of the Bay of Fundy', 'how glaciers carve valleys and lakes', 'how the Canadian Shield was formed', 'why Iceland has so many volcanoes', 'how hoodoos form in the Alberta badlands', 'the fossils of the Burgess Shale', 'how hurricanes form and weaken', 'permafrost and life in the North', 'chinook winds on the Prairies', 'the rings of Saturn', 'how the Sahara was once green', 'how tsunamis travel across oceans', 'the discovery of plate tectonics'],
      canadian_history: ['the building of the Canadian Pacific Railway', 'the Halifax Explosion of 1917', 'the Klondike Gold Rush', 'the Hudson’s Bay Company and the fur trade', 'the Norse settlement at L’Anse aux Meadows', 'how Canada chose the maple leaf flag', 'the creation of Nunavut', 'Pier 21 and immigration to Canada', 'the birth of public health care in Saskatchewan', 'the Underground Railroad and communities in Ontario', 'the voyageurs and their canoes', 'the collapse of the Atlantic cod fishery', 'Expo 67 in Montreal', 'the building of the Rideau Canal'],
      world_history: ['trade along the Silk Road', 'how the Panama Canal was built', 'the lost city of Pompeii', 'the voyage of the Polynesian navigators', 'the invention of the printing press', 'how the Inca built roads in the Andes', 'the library of Alexandria', 'the race to the South Pole', 'the Rosetta Stone and the reading of hieroglyphs', 'the Great Wall of China', 'the history of chocolate from Mesoamerica to Europe', 'how tea changed world trade', 'the eruption of Mount Tambora and the year without a summer', 'the first modern Olympic Games'],
      places: ['Haida Gwaii and its forests', 'Gros Morne National Park', 'Sable Island and its wild horses', 'the Great Lakes', 'Old Quebec and its walls', 'Churchill and its visitors in autumn', 'Lake Baikal', 'the Galápagos Islands', 'Venice and its relationship with water', 'the Mackenzie River', 'the Great Barrier Reef', 'Machu Picchu', 'the Dead Sea', 'the prairie grasslands', 'the Columbia Icefield', 'Angkor and its water system'],
      people: ['Frederick Banting and the discovery of insulin', 'Terry Fox', 'Emily Carr', 'Alexander Graham Bell in Canada', 'Marie Curie', 'Roberta Bondar', 'Norman Bethune', 'Viola Desmond', 'Sandford Fleming and standard time', 'Elijah McCoy', 'Tom Longboat', 'Ada Lovelace', 'Charles Darwin and the voyage of the Beagle', 'Elsie MacGill', 'Maria Sibylla Merian'],
      making_technology: ['how maple syrup is made', 'how ice wine is produced', 'how a lighthouse lens works', 'how paper was invented and spread', 'the Canadarm and work in space', 'how glass is made', 'how tidal power works', 'the invention of the snowmobile', 'how silk is produced', 'the history of the bicycle', 'how GPS finds a position', 'how desalination turns sea water into drinking water', 'how cheese is aged', 'the development of the pacemaker', 'how suspension bridges stay up', 'how animated films are made'],
      culture_sport: ['the birchbark canoe', 'the origins of lacrosse', 'James Naismith and the invention of basketball', 'totem poles of the Pacific Northwest', 'the Group of Seven', 'the history of ice hockey', 'Inuit stone figures called inuksuit', 'the Calgary Stampede', 'the origins of chess', 'the history of denim', 'how the Stanley Cup became a tradition', 'the Japanese art of repairing pottery with gold', 'the story of the violin'],
    },
    R4: {
      government: ['lowering the voting age to sixteen', 'free public transit', 'a tax on sugary drinks', 'charging drivers to enter downtown', 'ending the twice-yearly clock change', 'limiting short-term rentals', 'a tourist tax in a small resort town', 'speed cameras on residential streets'],
      family_education: ['giving children more unsupervised freedom', 'paying children for chores', 'banning phones in high schools', 'replacing letter grades with written feedback', 'teaching handwriting in a digital age', 'later start times for teenagers', 'competitive sports for young children', 'a gap year before university'],
      economy_work: ['a four-day work week', 'the right to disconnect after work', 'public money for a professional sports arena', 'raising the minimum wage', 'tipping or service-included prices', 'buying local when it costs more', 'a cashless economy', 'the right to repair household electronics'],
      technology_science: ['artificial intelligence in hiring', 'self-driving trucks on highways', 'public spending on space exploration', 'AI tools in university writing', 'age checks on social media', 'plant-based and lab-grown meat', 'nuclear power as a climate solution', 'doorbell cameras and privacy'],
      environment_culture: ['solar farms on productive farmland', 'keeping cats indoors to protect birds', 'zoos in the modern world', 'removing an old dam', 'free admission to museums', 'replacing lawns with wild gardens', 'preserving old buildings or building new housing', 'returning museum objects to their communities'],
    },

    // ---------------- Writing ----------------
    W1: {
      problem: ['a loyalty reward that never arrived', 'clothing that shrank after one wash', 'a sale price that was not applied to an order', 'a guided trip that did not match the brochure', 'a broken lock on a shared entrance', 'a restaurant with nothing for a guest’s diet', 'a noisy practice schedule next door', 'a cancelled class without a refund'],
      request: ['a registration deadline missed because of illness', 'a class time that no longer fits a work schedule', 'an important folder left in a hotel room', 'asking a library to open on Sundays', 'asking a manager for a quieter place to work', 'asking the city to fix lighting on a walking path', 'asking a landlord for permission to install shelves', 'asking a school to change a pick-up rule'],
      invite_inform: ['inviting a guest speaker to a workplace event', 'sending details for a promotional poster', 'donating furniture to a charity store', 'offering piano or language lessons to neighbours', 'thanking a coworker who covered a busy week', 'telling friends about a change of plan for a trip', 'recommending a former employee', 'welcoming a new neighbour and explaining building rules'],
    },
    W2: {
      workplace: ['extra vacation days or flexible hours', 'money for office art or better equipment', 'a staff training trip or online courses', 'a television or a snack bar in the waiting area', 'dental coverage or a wellness allowance', 'travelling to a conference by train or by plane', 'a team volunteer day or a team dinner', 'assigned desks or shared desks'],
      community: ['a skating rink or an ice maze for winter', 'a movie theatre or a recreation centre', 'a movie night or a sports night', 'a new library branch or a clothing store', 'a dog park or a community garden', 'a street market or a music festival', 'longer transit hours or more frequent buses', 'a public art wall or more trees'],
      building_school: ['paid indoor bicycle storage or free outdoor racks', 'a common room for games or for computers', 'a reading area on the ground floor or the top floor', 'an after-school art or technology program', 'classes in person or online', 'a school trip to a museum or a farm', 'a rooftop terrace or a guest suite', 'quiet study rooms or a larger cafeteria'],
    },

    // ---------------- Speaking ----------------
    S1: {
      decision: ['a friend offered a job in another city', 'a cousin choosing a course that will help a career', 'a coworker deciding whether to buy or rent', 'a friend thinking of adopting a large dog', 'a neighbour deciding whether to start a home business', 'a friend unsure about moving in with relatives'],
      prepare: ['a newcomer facing a first Canadian winter', 'a friend starting work as a tour guide', 'a relative preparing for an important exam', 'a student moving alone to a big city', 'a colleague giving a first public speech', 'a friend planning a first camping trip', 'a teenager getting ready for a first job interview'],
      habit: ['a parent who wants to cut a child’s screen time', 'a friend bored on a long commute', 'a coworker who sleeps badly', 'a friend who spends too much on takeout', 'a neighbour who wants to make friends after moving', 'a friend who wants to start exercising but keeps quitting'],
    },
    S2: {
      people: ['a time you helped someone', 'a close friend and how you met', 'a teacher or mentor who changed your mind', 'a time someone surprised you', 'working with a person who was very different from you', 'a reunion with someone after many years'],
      places: ['a memorable place you visited', 'your first time in a new city', 'a visit to a famous attraction', 'getting lost somewhere unfamiliar', 'a natural place that impressed you', 'an event you attended in bad weather'],
      achievements: ['spending money on something special', 'solving a problem in a creative way', 'learning a skill online', 'a goal that took a long time', 'a mistake that taught you something', 'the first time you cooked for other people', 'a competition or performance you took part in'],
    },
    S34: { // Task 3·4가 함께 쓰는 장면
      services: ['the waiting room of a busy veterinary clinic', 'a daycare during craft time', 'a hair salon on a busy morning', 'an airport baggage claim area', 'a supermarket checkout and produce section', 'a laundromat on a rainy day', 'a bicycle repair shop'],
      outdoors: ['a small wedding in a public park', 'a campsite at a lake as people set up', 'people stargazing from a rocky hill', 'a farm where children are picking pumpkins', 'a skating rink with beginners', 'a beach on a windy afternoon', 'a playground next to a duck pond', 'a ski hill near the beginners’ lift'],
      leisure: ['a dinosaur hall in a museum', 'an outdoor concert crowd', 'a movie theatre during a film', 'an amusement park near a balloon stand', 'an arcade and games centre', 'a bowling alley during a birthday party', 'an aquarium tunnel with visitors', 'a pottery studio during a class'],
      home_street: ['a family painting the outside of a house', 'a garage sale on a sunny driveway', 'a street market with food stalls', 'a moving day outside an apartment building', 'a kitchen where a large family is cooking', 'a construction site beside a cafe patio', 'a backyard barbecue as clouds gather'],
    },
    S5: {
      products: ['choosing an iron', 'choosing a notebook as a gift', 'choosing a reusable water bottle', 'choosing a fan for a hot basement', 'choosing a suitcase', 'choosing a desk lamp', 'choosing a tent', 'choosing a toy for a niece'],
      outings: ['a museum visit or a new attraction for visitors', 'a documentary for a family evening', 'a day trip for a group of friends', 'a class to take together', 'a restaurant for a parent’s birthday', 'a weekend cabin'],
      big_choices: ['buying a used car', 'renting a car for a road trip', 'food for a potluck', 'an apartment near work', 'a small business to open in a food court', 'a pet for a family with small children', 'a venue for an office party'],
    },
    S6: {
      family: ['a cousin who asks to borrow money for a trip', 'a sibling’s award ceremony on the night of a work deadline', 'relatives who want to stay for a month', 'a parent who wants to keep driving', 'two relatives who each expect you for the same holiday'],
      friends: ['an embarrassing story planned for a wedding speech', 'an injured friend who still wants to go hiking', 'a friend who wants a job they are not qualified for', 'a concert ticket promised to two friends', 'a friend whose cooking made guests feel ill', 'a friend who keeps cancelling a shared trip'],
      home_work: ['a roommate who never cleans', 'looking after a cat when a roommate has an allergy', 'a broken item that was borrowed from a coworker', 'a coworker who takes credit for shared work', 'a customer’s damaged items that cannot be replaced in time', 'two teammates who want the same week off'],
    },
    S7: {
      school: ['more time for the arts in school', 'free meals for all students', 'mandatory programming courses', 'learning a second language in high school', 'school uniforms', 'teaching money management in school', 'homework in elementary school'],
      society: ['a basic income for all adults', 'a limit on how much company leaders can earn', 'charging shoppers for bags', 'free public transit', 'required community service for young people', 'banning cars from city centres', 'paying people to move to small towns'],
      life_technology: ['parents limiting screen time', 'regular breaks from digital devices', 'paper books or phones for children', 'using artificial intelligence for everyday decisions', 'working from home', 'keeping wild animals in zoos', 'buying second-hand instead of new'],
    },
    S8: { // 평범한 장소에 있는 이상하지만 실제로 있을 법한 물건이나 장면
      food_objects: ['a restaurant dish arranged to look like an animal', 'a cake shaped exactly like a running shoe', 'a teapot in the shape of a small house with two spouts', 'a chair made from old skis', 'a lamp built out of a trumpet', 'a piano turned into a flower bed', 'a clock whose numbers are kitchen tools'],
      animals: ['a bathtub in a garden where ducks are resting', 'a goat standing on the roof of a parked van', 'a cat asleep inside a store’s fruit display', 'a row of penguin statues wearing real scarves at a bus stop', 'a fish tank built into an old television', 'a parrot sitting on a traffic light'],
      people_events: ['children wearing helmets made from kitchen pots', 'adults racing on toy horses in a field', 'musicians playing garbage cans and glasses on a sidewalk', 'a person ironing a shirt on a mountain trail', 'a couple having a formal dinner in a parking space', 'a man walking a vacuum cleaner on a leash'],
      places: ['a house with an upside-down front door', 'a country road with signs pointing in every direction', 'a tree covered in old telephones', 'a boat parked in the middle of a library', 'a bench far too tall for anyone to sit on', 'a garden shed shaped like a giant boot'],
    },
  };
  SEEDS.S3 = SEEDS.S4 = SEEDS.S34;

  // Part별 내용 지침. 프롬프트에 그대로 들어간다(영어).
  const NOTES = {
    L1: 'The two speakers usually do not know each other well. One has a concrete problem and the other helps solve it step by step; the plan changes at least once. Informal but polite.',
    L2: 'The speakers know each other. Keep it relaxed but not too personal, with one small plan, change of mind or difference of opinion.',
    L3: 'One speaker has real expertise and the other wants the information. Include concrete facts, conditions and steps, and at least one fact that corrects what the listener assumed. Do not turn it into a registration phone call unless the subject requires it.',
    L4: 'Formal, factual radio or TV news style: an event with an unexpected turn, a new technology and how it helps, an encounter with animals, or a community story. Do not default to a municipal program or renovation announcement.',
    L5: 'Each person has a clear position with facts, opinions and feelings; they sometimes disagree and at least one changes position. The title should name the subject, not start with "Debate Over".',
    L6: 'A prepared, formal talk about an issue that matters beyond one building or shop: explain the background, compare positions or solutions, and analyse consequences. Use some specialized vocabulary that can be understood from context. The title should name the subject, not start with "Debate Over".',
    R1: 'Friendly or polite correspondence between people in a community, at work, in a family or between a customer and a business. The tone and the relationship between the writers should be clear.',
    R2: 'Informative, concise and impersonal point-form text, like a real schedule, brochure, flyer or how-to guide.',
    R3: `This part is general-knowledge reading, like a magazine or encyclopedia article for the general public: an animal and its habitat, a natural process, a historical event, a famous place, a biography, an invention, or how something is made or works, in Canada or anywhere in the world. It is never about an everyday errand, a workplace, a service, a registration or a local program.
Accuracy: the subject is real, so use only real people, places and events and only well-established facts. Do not invent institutions, experts, studies, quotations or statistics. If you are not certain of an exact date or number, describe it in general terms instead. Formal, objective and educational in tone, with no opinions or advice. Explain any technical word in the sentence where it appears.
Structure: each paragraph has its own clear focus (for example overview, origin or cause, how it works or what happened, importance or present situation), so that statements can be matched to one paragraph only.`,
    R4: 'The issue is a public, conceptual one: a government decision, an approach to parenting or education, an economic choice, or the effect of a technology on society. It is not a private quarrel between neighbours or a single shop’s service problem. Mix facts and opinions in a formal, news-article style. Named speakers and local places are fictional. The title should name the issue, not start with "Debating".',
    W1: 'Everyday email. Vary the purpose: a complaint, a request, an invitation, information for someone, thanks or a recommendation. The three points should be specific and easy to develop.',
    W2: 'Two concrete, everyday options of similar value, which a writer can defend from personal experience. Keep the survey situation short and simple.',
    S1: 'The person either has to make a decision or has to prepare for something. Keep the situation short, personal and easy to understand.',
    S2: 'A broad, open question that anyone can answer from their own life. Do not require an unusual or very specific experience, and do not mention fictional businesses.',
    S3: 'A lively place with many separate small actions to describe: some people calm, some busy, something funny or about to go wrong. Keep it ordinary and realistic. The titles should name the place, without words such as "Chaotic" or "Mishaps".',
    S5: 'The options are ordinary things people really compare, with clear differences in price, size, convenience or quality. The third option has its own real advantages.',
    S6: 'A personal dilemma in which both choices have a cost and someone will be disappointed. Say clearly who the two people are and why the situation is awkward.',
    S7: 'One short question beginning with "Do you think", about a school, social or lifestyle issue that needs no special knowledge. Do not write a policy title such as "Implementing Mandatory ...".',
    S8: 'The picture shows a strange but physically possible object or scene in an ordinary place: familiar things combined, shaped or used in an unexpected way. No neon, holograms, floating or glowing objects, and no giant art installations. It should have several visible details (shape, colour, material, position, what is around it) that can be described with everyday words. The caller has a practical reason to phone.',
  };
  NOTES.S4 = NOTES.S3;

  // 문자열 해시 → 0..1 (같은 날·같은 Part는 항상 같은 순서가 되도록)
  function rnd(str) { let h = 2166136261; for (const c of str) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return ((Math.imul(h ^ (h >>> 15), 2246822519) ^ (h >>> 13)) >>> 0) / 4294967296; }
  // id: 'R3' 등. key: "날짜|분야|Part" 등. used: 최근에 쓴 소재들(최신순).
  // 최근에 안 나온 묶음을 먼저 고르고, 그 안에서 안 쓴 소재를 고른다. 다 썼으면 가장 오래전에 쓴 쪽에서 다시 쓴다.
  function pick(id, key, used = []) {
    const pool = SEEDS[id];
    if (!pool) throw new Error(`소재 목록이 없습니다: ${id}`);
    const last = new Map(); used.forEach((s, i) => { if (!last.has(s)) last.set(s, i); });
    const age = (s) => last.get(s) ?? Infinity;
    const groups = Object.entries(pool).map(([name, list]) => ({ name, list, age: Math.min(...list.map(age)) }));
    const oldest = Math.max(...groups.map((g) => g.age));
    const from = groups.filter((g) => g.age === oldest);
    const g = from[Math.floor(rnd(`${key}|${id}|group`) * from.length)];
    const fresh = g.list.filter((s) => !last.has(s));
    const list = fresh.length ? fresh : [...g.list].sort((a, b) => age(b) - age(a)).slice(0, 3);
    return list[Math.floor(rnd(`${key}|${id}|${g.name}`) * list.length)];
  }
  const rule = (id, seed) => (!seed ? '' : id === 'R3'
    ? `Subject for this passage (required): "${seed}". Write the whole passage about this real subject.`
    : `Subject for this item (required): "${seed}". Build the whole item around this subject; do not switch to a different subject. Invent fresh ${id === 'S2' ? 'wording' : 'characters and details'}.`);
  const note = (id) => (NOTES[id] ? `Content, as in the current test: ${NOTES[id]}` : '');
  // 지문이 실제 사실을 다루는 Part 3만 허구 금지, 나머지는 허구의 사람·업체를 쓴다.
  const people = (id) => (id === 'R3' ? 'The passage is about a real subject; do not invent people or places.' : 'Use fictional people, businesses and places.');
  return { TOPICS, SEEDS, pick, rule, note, people };
})();
