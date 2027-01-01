// 단어 게임(games.js)의 기본 단어. CELPIP에 자주 쓰이는 중·상급 단어를 주제별로 모았다.
// 형식: 단어 | 품사(n 명사, v 동사, a 형용사) | 한국어 뜻 | 영어 뜻 | 예문 (단어가 그대로 한 번 들어간 문장. 빈칸 문제로 쓴다)
// 뜻이 겹치는 단어를 넣으면 정답이 둘이 될 수 있으니 피한다.
globalThis.GAME_WORDS = [
{ id: 'life', name: '생활·서비스', text: `
lease | n | 임대 계약 | a contract to rent a home or building | We signed a one-year lease for the apartment.
tenant | n | 세입자 | a person who pays rent to live in a place | The new tenant moved in last weekend.
landlord | n | 집주인 | the owner of a home that is rented out | Our landlord fixed the heater the same day.
utility | n | 전기·수도 같은 공공 서비스 | a service such as electricity, water or gas | Water is the only utility included in the rent.
deposit | n | 보증금 | money paid first and returned later | You will get your deposit back when you move out.
renovate | v | 보수하다, 새로 단장하다 | to repair and improve a building | They plan to renovate the kitchen this summer.
appliance | n | 가전제품 | a machine used in the home, such as a fridge | The dishwasher is the newest appliance in our kitchen.
leak | v | 새다 | to let liquid or gas escape through a hole | The pipe under the sink started to leak again.
plumber | n | 배관공 | a person who repairs water pipes | We called a plumber because the toilet was blocked.
refund | n | 환불 | money given back for something you bought | I asked for a refund because the jacket was torn.
warranty | n | 품질 보증 | a written promise to repair or replace a product | The laptop comes with a two-year warranty.
receipt | n | 영수증 | a paper that shows what you paid | Keep your receipt in case you need to return it.
commute | v | 통근하다 | to travel regularly to and from work | Many people commute downtown by train.
detour | n | 우회로 | a longer route used to avoid a problem | We had to take a detour because the bridge was closed.
pedestrian | n | 보행자 | a person who is walking on a street | The driver stopped to let a pedestrian cross.
transit | n | 대중교통 | the public system of buses and trains | The city is spending more on public transit this year.
fare | n | 교통 요금 | the price of a trip by bus, train or taxi | The bus fare will go up by ten cents.
itinerary | n | 여행 일정표 | a detailed plan for a trip | Our itinerary includes two days in Banff.
accommodation | n | 숙박 시설 | a place to stay, such as a hotel | The price covers flights and accommodation.
reservation | n | 예약 | an arrangement to keep a table or room for you | I made a dinner reservation for six people.
postpone | v | 연기하다, 뒤로 미루다 | to move an event to a later time | We had to postpone the picnic because of the rain.
amenity | n | 편의 시설 | a useful feature, such as a pool or gym | The most popular amenity in the building is the gym.
vacancy | n | 빈방, 빈자리 | a room or job that is available | The motel had only one vacancy left.
maintenance | n | 유지 관리 | the work of keeping something in good condition | The elevator is closed for maintenance today.
donate | v | 기부하다 | to give money or goods to help others | You can donate old clothes at the community centre.
volunteer | n | 자원봉사자 | a person who works without being paid | She is a volunteer at the local food bank.
enrol | v | 등록하다 | to officially join a course or school | You must enrol in the class before Friday.
recreation | n | 여가 활동 | things people do for fun in their free time | The park offers many kinds of outdoor recreation.
prescription | n | 처방전 | a doctor's written order for medicine | You need a prescription to buy this medicine.
symptom | n | 증상 | a sign that you have an illness | A sore throat is a common symptom of a cold.
pharmacy | n | 약국 | a store that prepares and sells medicine | The pharmacy on the corner is open until midnight.
inconvenience | n | 불편 | trouble or difficulty that is annoying | We are sorry for the inconvenience caused by the delay.` },
{ id: 'work', name: '직장·업무', text: `
colleague | n | 직장 동료 | a person you work with | A colleague helped me finish the report.
supervisor | n | 상사, 관리자 | a person in charge of other workers | Please ask your supervisor before you change your shift.
deadline | n | 마감일 | the time by which work must be finished | The deadline for the project is next Monday.
applicant | n | 지원자 | a person who formally asks for a job or place | Each applicant must send a resume and a cover letter.
promotion | n | 승진 | a move to a higher position at work | She got a promotion after only one year.
overtime | n | 초과 근무 | extra hours worked after normal hours | He worked overtime to finish the order.
payroll | n | 급여 지급 명단 | the list of employees and the pay they receive | The company has fifty people on its payroll.
resign | v | 사임하다 | to officially leave your job | The manager decided to resign for health reasons.
recruit | v | 채용하다, 모집하다 | to find new people to join a company | We need to recruit three more nurses this month.
delegate | v | 일을 위임하다 | to give part of your work to another person | Good managers know how to delegate small tasks.
negotiate | v | 협상하다 | to discuss something to reach an agreement | You can negotiate your salary before you sign.
collaborate | v | 협력하다 | to work together on something | The two teams will collaborate on the new app.
implement | v | 시행하다 | to start using a plan or system | The office will implement the new schedule in May.
evaluate | v | 평가하다 | to judge how good something is | We evaluate every employee once a year.
efficient | a | 효율적인 | working well without wasting time or energy | The new system is faster and more efficient.
productive | a | 생산적인 | producing a lot of good results | I am most productive early in the morning.
competent | a | 유능한 | having the skill to do a job well | He is a competent and reliable electrician.
flexible | a | 융통성 있는, 유연한 | able to change easily | My flexible hours let me pick up my kids.
mandatory | a | 의무적인 | required by a rule or law | Safety training is mandatory for all new staff.
temporary | a | 임시의, 일시적인 | lasting for only a short time | She found a temporary job for the summer.
confidential | a | 기밀의 | meant to be kept secret | Please do not share this confidential file.
reimburse | v | 쓴 돈을 돌려주다, 변제하다 | to pay back money that someone has spent | The company will reimburse you for your travel costs.
allocate | v | 할당하다, 배정하다 | to give an amount of money or time for a purpose | We should allocate more time to testing.
agenda | n | 회의 안건 | a list of things to discuss at a meeting | The first item on the agenda is the office move.
proposal | n | 제안서 | a written plan for others to consider | The client accepted our proposal without changes.
invoice | n | 청구서 | a list of goods or services with the amount owed | Please pay the invoice within thirty days.
budget | n | 예산 | a plan for how to spend money | The trip was cancelled because of a small budget.
expertise | n | 전문 지식 | special skill or knowledge in a subject | His expertise in network security is valuable to us.
incentive | n | 장려책, 동기 부여 | something that encourages you to do something | The bonus is an incentive to stay with the company.
workload | n | 업무량 | the amount of work a person has to do | My workload doubled after two people left.
revenue | n | 수익, 매출 | the money a business receives | Online sales brought in most of our revenue.
mentor | n | 조언자, 멘토 | an experienced person who gives advice and help | My mentor taught me how to lead a meeting.` },
{ id: 'view', name: '의견·사회', text: `
advocate | v | 옹호하다, 지지하다 | to publicly support an idea | Many parents advocate smaller class sizes.
oppose | v | 반대하다 | to disagree with a plan and try to stop it | Some residents oppose the new parking lot.
claim | v | 주장하다 | to say something is true, often without proof | The makers claim that the drink improves memory.
concede | v | 마지못해 인정하다 | to admit that something is true, unwillingly | I must concede that the other side has a point.
emphasize | v | 강조하다 | to show that something is especially important | Doctors emphasize the importance of sleep.
justify | v | 정당화하다 | to give a good reason for something | It is hard to justify such a high price.
undermine | v | 약화시키다 | to slowly make something weaker | Constant criticism can undermine a child's confidence.
outweigh | v | ~보다 더 크다 | to be greater or more important than something else | The benefits clearly outweigh the risks.
drawback | n | 단점 | a negative side of something | The main drawback of living here is the noise.
consequence | n | 결과 | something that happens because of an action | Losing the contract was a consequence of the delay.
evidence | n | 증거 | facts that show something is true | There is little evidence that the plan will work.
perspective | n | 관점 | a way of thinking about something | Living abroad gave me a new perspective on family.
compromise | n | 타협 | an agreement in which each side gives up something | After a long talk, the neighbours reached a compromise.
controversy | n | 논란 | strong public disagreement | The new law caused a great deal of controversy.
consensus | n | 합의 | agreement among all the people in a group | The committee could not reach a consensus.
priority | n | 우선순위 | something that must be dealt with first | Safety should be our top priority.
bias | n | 편견 | an unfair opinion for or against someone | The reporter was accused of bias against the union.
assumption | n | 가정, 추정 | something believed to be true without proof | Your assumption that everyone owns a car is wrong.
skeptical | a | 회의적인 | having doubts that something is true | I am skeptical about the results of the survey.
reluctant | a | 꺼리는, 마지못해 하는 | not wanting to do something | He was reluctant to speak in front of the class.
reasonable | a | 합리적인 | fair and sensible | Fifteen dollars seems like a reasonable price.
feasible | a | 실현 가능한 | possible to do or carry out | Building a new school this year is not feasible.
inevitable | a | 피할 수 없는 | certain to happen | With so much traffic, some delays are inevitable.
crucial | a | 매우 중요한 | extremely important | Clean water is crucial for public health.
alternative | n | 대안 | another choice you can make | Cycling is a cheap alternative to driving.
regulation | n | 규제, 규정 | an official rule | The new regulation limits noise after ten at night.
policy | n | 정책, 방침 | an official plan of a government or company | The store changed its return policy last month.
subsidy | n | 보조금 | government money that keeps costs low | Farmers receive a subsidy from the government.
impose | v | 부과하다 | to force people to accept a rule or tax | The city may impose a tax on empty homes.
restrict | v | 제한하다 | to limit something | Some schools restrict the use of phones in class.
abolish | v | 폐지하다 | to officially end a law or system | They voted to abolish the old parking fee.
address | v | 문제를 다루다 | to deal with a problem | The mayor promised to address the housing problem.` },
{ id: 'info', name: '자연·과학·역사', text: `
species | n | 생물의 종 | a group of similar living things | This species of owl lives only in old forests.
habitat | n | 서식지 | the natural home of an animal or plant | Wetlands are an important habitat for ducks.
predator | n | 포식자 | an animal that hunts other animals | The polar bear is the top predator in the Arctic.
prey | n | 사냥감 | an animal that is hunted by another | The hawk can see its prey from high above.
migrate | v | 철 따라 이동하다 | to move to another region with the seasons | Canada geese migrate south in the fall.
hibernate | v | 겨울잠을 자다 | to sleep through the winter | Some bears hibernate for more than five months.
extinct | a | 멸종한 | no longer existing as a living kind | Dinosaurs became extinct millions of years ago.
adapt | v | 적응하다 | to change to suit a new situation | Plants in the desert adapt to dry conditions.
ecosystem | n | 생태계 | all the living things in an area and how they interact | One missing insect can affect a whole ecosystem.
conservation | n | 자연 보존 | the protection of nature | The park is known for its work in wildlife conservation.
drought | n | 가뭄 | a long time with little or no rain | The drought destroyed most of the wheat crop.
erosion | n | 침식 | the slow wearing away of land by water or wind | Trees along the river help prevent erosion.
glacier | n | 빙하 | a large mass of ice that moves slowly | The glacier has become much smaller since 1950.
altitude | n | 고도 | height above sea level | It is harder to breathe at high altitude.
climate | n | 기후 | the usual weather of a region | Vancouver has a mild and rainy climate.
atmosphere | n | 대기 | the layer of gases around a planet | Most small meteors burn up in the atmosphere.
gravity | n | 중력 | the force that pulls things toward the ground | The moon has weaker gravity than Earth.
orbit | n | 궤도 | the curved path around a planet or star | The satellite has been in orbit for ten years.
organism | n | 유기체 | any single living thing | Even the smallest organism needs energy.
nutrient | n | 영양분 | a substance that living things need to grow | Iron is an important nutrient for the body.
digest | v | 소화하다 | to break down food in the stomach | Cows can digest grass that people cannot eat.
fossil | n | 화석 | the remains of an ancient plant or animal in rock | A farmer found a fossil in the riverbank.
artifact | n | 유물 | an old object made by people in the past | The oldest artifact in the museum is a stone knife.
ancestor | n | 조상 | a family member who lived long ago | My ancestor came to Nova Scotia in 1780.
settler | n | 정착민 | a person who goes to live in a new area | Each settler received a piece of land to farm.
colony | n | 식민지 | a land controlled by another country | The island was once a French colony.
treaty | n | 조약 | a formal agreement between nations | The two nations signed a peace treaty.
territory | n | 영토 | land that belongs to a country or group | The explorers crossed into unknown territory.
heritage | n | 문화유산 | the traditions and history passed down to people | The festival celebrates the region's cultural heritage.
excavate | v | 발굴하다 | to dig in the ground to find old things | The team will excavate the old fort next spring.
abundant | a | 풍부한 | existing in large amounts | Salmon were once abundant in this river.
pollinate | v | 꽃가루를 옮기다 | to carry pollen from one flower to another | Bees pollinate many of the crops we eat.` },
{ id: 'talk', name: '감정·묘사', text: `
anxious | a | 불안한 | worried and nervous | I felt anxious before my driving test.
grateful | a | 고마워하는 | feeling thankful | We are grateful for all your help.
frustrated | a | 답답한, 좌절한 | annoyed because you cannot do what you want | She was frustrated because the website kept crashing.
overwhelmed | a | 감당하기 벅찬 | having too much to deal with | New parents often feel overwhelmed at first.
relieved | a | 안도한 | happy that something bad did not happen | I was relieved to find my passport.
embarrassed | a | 창피한 | feeling shy or ashamed in front of others | He was embarrassed when his phone rang in class.
enthusiastic | a | 열정적인 | showing a lot of interest and excitement | Our guide was enthusiastic about local history.
exhausted | a | 기진맥진한 | extremely tired | We were exhausted after the ten-hour hike.
considerate | a | 사려 깊은, 배려하는 | thinking about the feelings of others | It was considerate of you to call first.
stubborn | a | 고집 센 | refusing to change your mind | My brother is too stubborn to ask for directions.
sincere | a | 진심 어린 | honest and truly meant | Please accept my sincere apology.
generous | a | 너그러운, 후한 | willing to give more than expected | The generous donor paid for the new playground.
curious | a | 호기심 많은 | wanting to know or learn something | The curious child asked questions all day.
confident | a | 자신 있는 | sure about your own ability | Practise every day and you will feel more confident.
disappointed | a | 실망한 | sad because something was not as good as you hoped | The fans were disappointed when the game was cancelled.
nostalgic | a | 그리움에 젖은 | thinking warmly about the past | Old songs always make me nostalgic.
crowded | a | 붐비는 | full of people | The beach gets crowded on hot weekends.
spacious | a | 널찍한 | having a lot of room | The living room is bright and spacious.
cozy | a | 아늑한 | warm, small and comfortable | We had coffee in a cozy little cafe.
vibrant | a | 활기찬 | full of energy and life | Toronto has a vibrant arts scene.
scenic | a | 경치 좋은 | having beautiful views of nature | We took the scenic road along the coast.
remote | a | 외딴 | far away from towns and people | They live in a remote village in the north.
spectacular | a | 장관인 | very impressive to look at | The view from the top was spectacular.
gloomy | a | 침울한, 어둑한 | dark and sad | It was a gloomy day with low grey clouds.
chaotic | a | 혼란스러운 | completely without order | The airport was chaotic after the storm.
memorable | a | 기억에 남는 | easy to remember because it is special | Our trip to Quebec City was memorable.
apologize | v | 사과하다 | to say you are sorry | I want to apologize for being late.
persuade | v | 설득하다 | to make someone agree to do something | I tried to persuade her to join the team.
hesitate | v | 망설이다 | to pause before doing something | Please do not hesitate to contact me.
recommend | v | 추천하다 | to say something is good or suitable | I recommend the blueberry pancakes.
reassure | v | 안심시키다 | to make someone feel less worried | The nurse tried to reassure the nervous patient.
encounter | v | 우연히 마주치다 | to meet or experience something unexpectedly | Hikers sometimes encounter bears on this trail.` },
].map((d) => ({ id: d.id, name: d.name, words: d.text.trim().split('\n').map((l) => { const [w, pos, ko, en, ex] = l.split(' | '); return { w, pos, ko, en, ex }; }) }));
