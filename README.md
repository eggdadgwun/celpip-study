# CELPIP Study — Listening · Reading · Speaking · Writing

Listening Part 1~6, Speaking Task 1~8, Reading Part 1~4, Writing Task 1~2를 Gemini API로 새로 만들고, 웹에서 풉니다. 요일마다 한 분야씩 만듭니다: 월·목 Listening, 화·금 Reading, 수·토 Speaking, 일 Writing. 토론토 시간 2:43에 생성하고 6:23에 빠진 부분을 보충합니다.

## Speaking
월·수·금 토론토 시간 4:26에 Task 1~8을 1문제씩 만듭니다. 6:23 실행에서 빠진 Task를 보충합니다.

- 시작을 누르면 마이크 권한을 받은 뒤 준비 시간 → 자동 녹음 순서로 진행합니다. Task 5는 선택 60초가 먼저 있습니다.
- 녹음이 끝나면 AI가 받아쓰기, Coherence·Vocabulary·Listenability·Fulfillment 점수(1~12), 고칠 점, 교정 표시, 한 단계 높은 답안을 만듭니다.
- 분석에는 **본인 Gemini API 키**를 화면의 🔑 API 키에 입력합니다. 키는 그 브라우저에만 저장됩니다. GitHub Secret의 키는 문제 생성에만 쓰입니다.
- 녹음, 점수, 피드백은 사용하는 브라우저에만 저장됩니다(문제당 최근 20개, 전체 300개).
- Task 3·4·8의 그림은 무료 텍스트 모델이 그리는 SVG이고, Task 5는 이모지 카드입니다. 그림이 어색할 수 있습니다.
- 점수는 AI 추정치이며 공식 CELPIP 점수가 아닙니다.
- 직접 생성: `npm run generate:speaking`

## Writing
화·목·토 4:26 EST에 Task 1(이메일, 27분)과 Task 2(설문 응답, 26분)를 1문제씩 만들고, 6:23 실행에서 빠진 Task를 보충합니다.

- 150~200단어를 직접 입력합니다. 글자 수와 남은 시간이 표시되고, 첫 글자를 입력하면 타이머가 시작됩니다. 시간이 끝나도 입력은 막히지 않습니다.
- 쓰던 글은 자동으로 임시 저장됩니다.
- **Score my answer**를 누르면 AI가 Coherence·Vocabulary·Readability·Fulfillment 점수(1~12), 고칠 점, 교정 표시, 한 단계 높은 답안을 만듭니다.
- 분석에는 Speaking과 같은 **본인 Gemini API 키**(🔑 API 키)를 씁니다. 키는 그 브라우저에만 저장됩니다.
- 답안과 점수는 사용하는 브라우저에만 저장됩니다(문제당 최근 20개, 전체 300개). 점수는 AI 추정치입니다.
- Task 2의 샘플 답안은 모두 Option A를 고른 글입니다.
- 직접 생성: `npm run generate:writing`

## Reading
Reading은 Part마다 1개입니다.

- Part 1 Correspondence: 이메일과 답장 빈칸
- Part 2 Diagram: 비교표, 광고, 시간표, 안내문, 장소 도표 중 그날의 형식. 도표를 보고 이메일을 완성합니다.
- Part 3 Information: A~D 문단에서 정보가 있는 곳을 고르고, 없으면 E
- Part 4 Viewpoints: 글과 독자 댓글 빈칸

Answers Key를 누르면 맞은 것, 내 답, 나머지 선택지, 해설이 나옵니다. 지문의 단어를 누르면 한국어 뜻을 볼 수 있습니다.

## Generation 탭 (내가 직접 문제 만들기)
왼쪽 목록 위의 **✨ Generation** 탭에서 Part(Task)마다 문제를 직접 만들 수 있습니다. 주소는 `#gen/S3` 형태입니다.
- 다른 곳의 그림·문제 캡처를 **끌어다 놓기 / 붙여넣기(Ctrl+V) / 파일 선택**으로 올리고, 참고할 글은 아래 칸에 붙여넣습니다. 아무것도 없으면 AI가 알아서 만듭니다.
- Speaking Task 3·4·8은 **올린 그림 그대로** 문제가 됩니다(그림 필수). Task 5는 그림 2장을 Option 1·2로 쓸 수 있습니다. 나머지는 자료의 형식·수준을 참고해 **새로운 문제**를 만듭니다(원문 복사 금지로 지시).
- Listening은 브라우저에서 Gemini TTS로 음성까지 만들고(무료 한도 때문에 한 개에 몇 분), 화자별 시간도 계산합니다. 단어 뜻도 함께 붙습니다.
- 본인 Gemini 키로 브라우저에서 직접 호출합니다. 만든 문제와 음성은 먼저 **이 브라우저(IndexedDB)에만** 저장되며, 아래 '서버에 올리기'를 눌러야 저장소에 올라갑니다. 브라우저 데이터를 지우면 사라집니다.
- 만든 문제는 목록에서 `MY` 표시로 공개 문제 뒤에 붙고, 점수·녹음·답안도 그대로 기록됩니다. Generation 탭 아래 "내가 만든 문제"에서 삭제할 수 있습니다.
- 문제 규격은 `site/kit.js`에 있고 `scripts/generate*.mjs`와 같은 규격입니다. 한쪽을 고치면 다른 쪽도 맞춰 주세요.

### 서버에 올리기 (publish)
Generation 화면 아래 "내가 만든 문제"에서 **서버에 올리기**를 누르면 문제(Listening은 음성 포함)가 저장소의 `data` 브랜치 `custom/` 폴더에 커밋되고, 사이트가 다시 배포됩니다(1~2분). 다른 기기·방문자에게는 `GEN` 표시로 보입니다. **서버에서 내리기**로 되돌릴 수 있습니다.
- 처음에 `☁ GitHub` 버튼(또는 올리기 클릭 시 뜨는 창)에서 `owner/repo`와 토큰을 입력합니다. 토큰은 [fine-grained 토큰](https://github.com/settings/personal-access-tokens/new)으로, 이 저장소 한 곳에 **Contents: Read and write, Actions: Read and write**만 주세요. 토큰은 이 브라우저에만 저장됩니다.
- 올린 문제는 **공개**됩니다(저장소가 Public). 올릴 때 음성은 16kHz로 줄이며, Listening 한 개가 약 5~10MB 늘 수 있어 `data` 브랜치 용량에 유의하세요.
- 배포는 `deploy-site.yml`(생성 없이 배포만, `data` 브랜치 복원 포함)을 실행합니다. 매일 생성(daily.yml)이 도는 동안 올리면 `data` 브랜치를 서로 덮어쓸 수 있으니 실행이 끝난 뒤 올리세요.

## 결과 화면 Podcast
Listening·Reading 결과 화면(점수 아래)에 **🎙️ Podcast** 카드가 있습니다. "Podcast 만들기"를 누르면 두 진행자(Maya와 Ben)가 그 Part의 내용과 핵심 단어·표현 5~6개(뉘앙스, 실생활 예문, 틀리기 쉬운 점)를 자연스러운 대화로 들려줍니다. 대본은 Gemini가 쓰고, 음성은 Gemini 2인 음성(TTS)으로 만들며 모두 본인 Gemini 키를 씁니다(1~2분).
- 재생하면 지금 말하는 줄이 강조되고, 줄을 누르면 그 위치부터 재생합니다. "한국어 번역 보기"로 줄마다 번역을 볼 수 있습니다.
- 대본은 이 브라우저(localStorage), 음성은 이 브라우저(IndexedDB)에 저장됩니다. 다른 기기에서는 대본만 보이고 "음성 만들기"로 다시 만들 수 있습니다. 음성 생성이 실패해도 대본은 남습니다.
- 예전의 단어 카드형 Summary는 Podcast로 바뀌었습니다.

## Reading Part 2 그림
Part 2(Diagram)는 광고지·안내문 모양으로 보여 주고, 각 칸(4개)에 어울리는 사진을 Cloudflare FLUX(`CF_ACCOUNT_ID`, `CF_API_TOKEN`, Speaking 그림과 같은 비밀값)로 만들어 붙입니다. AI 그림은 글자를 정확히 쓰지 못해 사진에는 글자를 넣지 않고, 가격·시간 같은 사실 정보는 기존처럼 화면의 글로 보여 줍니다(단어 클릭·해설 유지). 사진 생성이 실패해도 문제는 그대로 나옵니다.

## Gemini 503(서버 혼잡) 대응
- 한 번의 호출은 모델마다 최대 5번, 대기 시간을 2배씩 늘려(35초→70→140→280초) 다시 시도합니다. 계속 503이면 그 모델은 이번 실행에서 건너뛰고 다음 모델(`gemini-3.8-flash`, 한도가 작아 예비용)로 넘어갑니다. `TEXT_MODELS`, `DICT_MODELS` 환경변수로 바꿀 수 있습니다.
- 생성 단계는 `scripts/with-retry.sh`로 감싸 실패하면 5분 쉬고 최대 3번 다시 실행합니다. 생성기는 이미 만든 Part/Task를 건너뛰므로 빠진 것만 채워집니다.

## Listening Part 5 사진
Part 5(세 사람 토론)는 세 사람이 탁자에 앉은 사진(Cloudflare FLUX)을 보여 주고, 사람마다 이름표를 붙입니다. 재생 중에는 말하는 사람의 이름표에 소리 막대가 움직입니다. 이름표 위치는 Gemini가 사진에서 얼굴 위치를 찾아 정합니다. 사진 생성에 실패하면 사진 없이 기존처럼 나옵니다. 듣기 생성 단계에도 `CF_ACCOUNT_ID`, `CF_API_TOKEN`이 필요합니다.

## 설치 (GitHub, 한 번만)
1. https://aistudio.google.com 에서 API 키를 발급합니다.
2. GitHub에 새 저장소를 만들고 이 폴더의 **모든 파일**을 `main` 브랜치에 올립니다. 숨김 폴더 `.github`도 포함해야 합니다.
   (무료 계정의 GitHub Pages는 공개(Public) 저장소에서 됩니다.)
3. Settings → Secrets and variables → Actions → New repository secret: 이름 `GEMINI_API_KEY`
4. Settings → Pages → Source: **GitHub Actions**
5. Actions 탭 → Daily CELPIP Listening → **Run workflow** (첫 생성, 몇 분 이상 걸림)
6. Settings → Pages에 표시되는 주소를 휴대폰/PC에서 즐겨찾기합니다.

API 키는 `.env`나 Secret에만 두고 코드에 적지 마세요.

## 내 컴퓨터에서 실행
Node 22 이상과 ffmpeg가 필요합니다.

    cp .env.example .env    # 키 입력
    npm run generate
    npm start               # http://localhost:8080

## 자동 생성 시간
예약 실행은 GitHub가 아니라 **cron-job.org**가 합니다. cron-job.org가 Actions를 호출하면, 워크플로가 토론토 날짜의 요일을 보고 만들 묶음을 정합니다.

| 요일 | 생성 |
|---|---|
| 월·목 | Listening |
| 화·금 | Reading |
| 수·토 | Speaking |
| 일 | Writing |

cron-job.org 설정:
- 주소: `https://api.github.com/repos/eggdadgwun/celpip-study/actions/workflows/daily.yml/dispatches`, 방식 POST
- 헤더: `Authorization: Bearer <토큰>`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2022-11-28`, `Content-Type: application/json`
- 본문: `{"ref":"main"}` (성공하면 204)
- 토큰: Fine-grained token, 이 저장소만 선택, **Actions: Read and write** 권한
- 시각: **매일** 2:43 (생성)과 6:23 (보충), cron-job.org의 시간대를 America/Toronto로 두면 서머타임이 자동으로 맞춰집니다. 일요일(Reading)도 호출해야 합니다.

수동 실행(Actions → Run workflow)에서는 `groups`로 분야(auto / listening / speaking / reading / writing / all)를 직접 고를 수 있습니다. `.github/workflows/daily.yml`에서 바꿀 수 있습니다.

## 대본 기능
- 재생 중인 화자와 단어가 표시됩니다.
- 단어를 누르면 재생이 멈추고, 발음과 한국어 뜻이 나옵니다. Play from here, Save(단어장)를 쓸 수 있습니다.
- mp3의 단어 위치는 무음 구간과 단어 길이로 **추정**하므로 몇 단어 어긋날 수 있습니다.
- 단어 발음은 브라우저(기기) 음성을 씁니다. 뜻은 매일 생성할 때 함께 저장됩니다(`DICT_MODELS`).

## Part 4~6
문장·질문 옆의 드롭다운에서 답을 고르고 Answers Key를 누릅니다. 제한 시간은 Part 4 3분, Part 5 4분, Part 6 5분입니다. 음성은 앞 화면에서 듣습니다.

## 결과 화면
Part를 끝내면 점수, Recording별 다시 듣기와 대본, 문제별 해설(선택지별 이유, 근거 부분 듣기)이 나옵니다. Retry와 Next question으로 이어서 풉니다.

## 탐색
- 왼쪽 위 메뉴에서 Listening, Reading Part 또는 Speaking·Writing Task를 고르면 그동안 쌓인 문제가 번호순으로 나옵니다. 
- Prev/Next question, 주제 필터, "안 푼 것만", 날짜별 보기를 쓸 수 있습니다.

## 화면 아이콘
코드와 번역 사전에는 이모지(🏠, ✨ 등)로 적고, 화면에서는 `site/theme.js`가 선 아이콘 글꼴(`site/icons.woff2`)로 바꿔 보여 줍니다. 아이콘은 [Lucide](https://lucide.dev)(ISC License)이며, 분야·단어장·Generation 아이콘은 테마마다 다릅니다. 아이콘을 바꾸거나 더하려면 `scripts/build-icons.py`를 고쳐 다시 실행하고 `theme.js`의 순서를 맞추세요.

## 알아둘 점
- 문제는 AI가 만든 연습용이며 공식 문제가 아닙니다. 정답이 이상하면 대본으로 확인하세요.
- Part 5는 실제 시험에서는 비디오지만 여기서는 음성입니다.
- Part 1~3의 질문 음성은 API 한도를 아끼려고 브라우저 음성을 씁니다.
- 본문 음성 생성이 실패하면(무료 한도 등) 그 부분은 브라우저 음성으로 재생됩니다.
- 모델 이름과 무료 한도는 바뀔 수 있습니다. `TEXT_MODELS`, `DICT_MODELS`, `TTS_MODELS` 환경변수로 바꿉니다. 텍스트와 단어 뜻 기본 후보는 무료로 쓸 수 있는 `gemini-3.5-flash-lite` → `gemini-3.8-flash` → `gemini-3.6-flash` → `gemini-3.1-flash-lite` 순서이며, 한 모델이 503·429로 막히면 다음 모델로 넘어갑니다(브라우저의 Generation·My Template·번역도 같은 순서). 모델마다 무료 한도가 따로라 후보가 많을수록 한도에도 여유가 생깁니다. 무료 여부는 2026-10 기준 공식 가격표를 확인한 것이니 바뀌면 환경변수로 조정하세요.
- 최근 50일치(Part마다 50개, `KEEP_LESSONS`)만 `data` 브랜치에 보관합니다. 새 문제가 생기면 가장 오래된 문제와 음성이 지워지고 번호가 다시 매겨집니다. 저장한 단어는 남습니다.
- 단어장 📖 Story: 저장한 단어를 모두 넣은 이야기를 Gemini로 만듭니다(길이·주제 선택, 단어는 형광펜 표시, 나머지는 쉬운 영어, 한국어 번역 토글, 최근 10개 저장). 읽어 주기는 Speaking과 같은 브라우저 음성(en-CA, 가능하면 Natural/Google 음성)을 문장 단위로, 문장·문단 사이에 쉼을 두고 읽으며 읽는 문장이 강조됩니다. 속도 조절, 일시정지/이어 읽기, 문장을 눌러 거기부터 읽기를 지원합니다.
- 단어장에는 동의어(2~3개)와 반의어(1~3개)도 들어가며, 각각 IPA·한글 발음·▷ 발음 버튼·뜻/뉘앙스 차이·예문(번역, ▷ 읽기)이 함께 나옵니다. 동의어·반의어가 없는 이전 형식 단어는 "다시 만들기" 버튼으로 채웁니다.
- 단어장 설명 형식: 단어마다 발음(IPA+한글), 핵심 뜻, 뉘앙스, 핵심 문법 패턴(deprive A of B 같은 짝 + 예문 2개씩, 번역·▷ 읽기), 비슷한 단어와 비교표가 들어갑니다. Save하면(키가 있을 때) 자동으로 만들고, 예전 형식 단어는 "상세 설명 없는 N개 모두 만들기"나 카드의 "새 형식으로 다시 만들기"로 바꿀 수 있습니다.
- 단어장 보기: 기본은 카드 형식입니다. 앞면에 단어만 보이고, 카드를 누르거나 Space/Enter로 뒤집으면 뜻·나온 문장·예문이 나옵니다. ←/→ 키 또는 버튼으로 이동, 🔀 섞기, 목록 보기로 전환할 수 있습니다.
- 단어장(⭐): 저장한 단어마다 품사, 뜻, 나온 문장, 유용한 예문 3개(캐나다 일상 / 직장·IT / CELPIP 말하기·쓰기)와 한국어 번역, 팁이 들어갑니다. 예문은 본인 Gemini 키로 만들며(Save 하면 자동, 예전 단어는 "예문 없는 N개 모두 만들기"), 모든 문장 옆 ▷ 버튼으로 소리 내어 읽어 줍니다. Reading 지문(문단·광고 블록)과 결과 화면 Summary의 예문에도 ▷ 버튼이 있습니다. 단어장에서 "← 돌아가기"를 누르면 보던 페이지로 돌아가고, Listening/Reading은 풀던 답과 진행 상태가 그대로 유지됩니다.
- Generation의 "자료 사용": 기본값은 "자료 그대로 문제로 만들기"(붙여 넣은 문제의 상황·선택지·표현·모범 답안을 그대로 쓰고 부족한 것만 채움, 1개 생성). "형식만 참고해 새 문제 만들기"로 바꾸면 예전처럼 비슷한 새 문제를 만듭니다.
- My Template 듣기는 Listening과 같은 Gemini 음성(TTS)을 사용해 부드럽게 읽습니다(목소리 4종 선택, 같은 내용은 다시 만들지 않고 재생, 실패하면 브라우저 음성으로 대체).
- Reading 읽어 주기: 지문 위쪽 바에서 Gemini 음성으로 지문 전체를 자연스럽게 읽어 줍니다(문단 사이 쉼). ⏮/⏭ 문단 이동, ↺10/10↻ 10초 이동, 위치 바 드래그, 일시정지/이어 읽기, 속도(0.8/1/1.15x)와 목소리 4종 선택, 읽는 문단 강조, 문단 옆 ▷로 그 문단부터 읽기를 지원합니다. 같은 지문은 한 번만 음성을 만듭니다. Exam 모드에서는 표시되지 않습니다.
- 실제 사진 + 출처 표시: Speaking Task 3·4·8의 그림은 저장소 Secret `PEXELS_API_KEY`(무료, pexels.com/api)가 있으면 Pexels의 실제 사진을 검색해 쓰고, 그림 아래에 제목과 `Source: Photo by 작가 on Pexels`(링크)를 보여 줍니다. 사진 장면 설명(채점 근거)은 Gemini가 사진을 보고 다시 만듭니다. 키가 없거나 사진을 못 찾으면 기존처럼 Cloudflare AI 그림을 씁니다. Generation 탭에는 "그림 출처(선택)" 입력칸이 있습니다.
- 출처 표시 원칙: 사진은 반드시 출처를 밝힙니다(Pexels는 작가·링크 자동 표시, Generation에서 올린 그림은 "그림 출처" 입력이 필수). AI가 만든 그림에는 만든 도구를 표시합니다: Speaking/Listening Part 5/Reading Part 2 그림은 "AI-generated image: FLUX.1 [schnell] (Black Forest Labs) via Cloudflare Workers AI", Speaking SVG 그림은 "drawn by Google Gemini". 예전에 만든 문제에도 같은 표시가 붙습니다.
- 난이도: 모든 생성 기본 수준은 CELPIP 9-10입니다(Secret/환경변수 TARGET_LEVEL로 바꿀 수 있음).
- Speaking Sample Answers의 "✨ My Template" 탭: Task별 답변 틀(Template)을 붙여 넣으면 그 형식(섹션 순서·문장 틀)대로 이 문제의 예문을 CELPIP 9-10 수준으로 만들어 줍니다(본인 Gemini 키 사용, 시간 제한에 맞는 분량, ▷ 듣기 지원). Template과 결과는 이 브라우저에만 저장됩니다.
- 점수·완료 표시·단어장은 사용하는 브라우저에만 저장됩니다.

## 언어 지원 (한국어 / 中文 / English / Français)

- 화면 오른쪽 아래 🌐 버튼으로 언어를 바꿉니다. 선택한 언어는 이 브라우저에 저장됩니다. 기본은 한국어입니다.
- `site/i18n-dict.js`(내장 사전)에 있는 문구는 키 없이 바로 번역됩니다. 숫자는 `{n}`으로 처리합니다.
- 사전에 없는 한국어 문구(AI가 쓴 해설 등)는 🔑 Gemini API 키가 있으면 자동 번역하고 이 브라우저에 캐시합니다. 키가 없으면 한국어로 남습니다.
- CELPIP 학습 자료(영어 지문·문제·단어)는 번역하지 않습니다.
- 한 문장 안에 한국어와 다른 글이 섞인 부분은 어색하게 번역될 수 있습니다.
- 새 화면 문구를 추가했다면 `i18n-dict.js`에 항목을 넣으세요.

## 선택 번역 (말풍선)

- 영어 문장(두 단어 이상)을 드래그해서 선택하면 선택에 맞는 위치에 말풍선으로 번역이 나옵니다. 번역 언어는 🌐에서 고른 언어입니다(한국어 포함).
- 🔑 Gemini API 키가 필요합니다. 한 번 번역한 문장은 이 브라우저에 저장해 두고 다시 쓰므로 요청이 늘지 않습니다.
- 선택을 해제하거나 Esc를 누르면 닫힙니다. 최대 1500자까지 번역합니다.

## Generate 수준(Level) 조절

- Generation 탭의 "수준" 선택(CELPIP 5-6 / 7-8 / 9-10(기본) / 11-12)으로 새로 만드는 문제의 난이도를 정합니다. 선택은 이 브라우저에 저장됩니다.
- Speaking의 ✨ My Template 예문도 같은 수준 설정을 따릅니다.
- 매일 자동 생성(GitHub Actions)은 기존대로 `TARGET_LEVEL` 환경변수(기본 `CELPIP level 9-10`)를 씁니다.

## Admin (전체 Level · 문제 삭제)

- 화면 오른쪽 아래 🔐 버튼 → 저장소에 **쓰기 권한이 있는 GitHub 토큰**(+`owner/repo`)으로 로그인합니다. 쓰기 권한이 없는 토큰은 거절됩니다. 별도 비밀번호 계정은 만들지 않았습니다: 서버가 없는 정적 사이트에서는 브라우저 안의 비밀번호로는 보호가 되지 않고, 실제 수정 권한은 GitHub 토큰이 결정하기 때문입니다.
- **전체 Level**: 🔐 Admin 창에서 CELPIP 5-6 / 7-8 / 9-10 / 11-12를 고르면 `data` 브랜치의 `config.json`에 저장됩니다. 매일 자동 생성(`scripts/level.mjs`)과 모든 방문자의 Generation 기본 수준이 됩니다(방문자가 직접 고른 값이 있으면 그것이 우선). `TARGET_LEVEL` 환경변수가 있으면 자동 생성은 그 값을 씁니다. 이미 만든 문제는 바뀌지 않습니다.
- **문제 삭제**: Admin으로 로그인하면 왼쪽 목록의 각 문제 옆에 🗑가 보입니다. 자동 생성 문제는 `data` 브랜치의 lesson.json·index.json에서 그 Part를 빼고, 더 이상 쓰이지 않는 음성·그림 파일도 지웁니다(Part가 모두 사라지면 그 날짜 폴더 전체). 서버에 올린 수동 생성 문제는 서버에서 내리고 이 브라우저의 원본도 지웁니다. 삭제 후 사이트 배포(1~2분)가 끝나면 다른 기기에서도 사라집니다. 되돌리려면 `data` 브랜치의 이전 커밋을 복구해야 합니다.

## 테마(스킨)

- 오른쪽 아래 아이콘 버튼(🎓/🌙/🌲/🌅/🌊)에서 **기본 · 다크 · 숲 · 노을 · 바다** 중 고릅니다. 선택은 이 브라우저에 저장되고, 탭 아이콘(favicon)과 브라우저 상단 색도 테마에 맞게 바뀝니다.
- 색은 `site/style.css` 맨 위의 CSS 변수(`:root`, `html[data-theme=...]`)로 정의되어 있습니다. 새 테마는 그 블록을 복사해 색만 바꾸고 `site/theme.js`의 THEMES 목록에 한 줄 추가하면 됩니다.

- **테마별 아이콘**: 테마를 바꾸면 화면의 주요 아이콘(Listening/Reading/Writing/Speaking, 홈, 단어장, Generation, 날짜별 보기 등)도 그 테마에 맞는 것으로 바뀝니다(예: 숲 🦉🍃🌿🐦, 바다 🐬🐚⚓🐳). 아이콘 목록은 `site/theme.js`의 `ICONS`에 있고, 기본 테마는 원래 아이콘입니다. 언어 번역과 함께 써도 문제없도록 번역 사전은 기본 아이콘으로 비교합니다.

## 출제 경향과 주제 다양성

- Part(Task)마다 실제 시험이 다루는 주제 범위가 다르므로, 소재 목록과 내용 지침을 Part별로 따로 둡니다. `site/trends.js` 한 파일을 매일 자동 생성과 Generation 탭이 함께 씁니다.
- 근거(2026-12 조사)는 공식 CELPIP Study Pack 2026의 Part별 설명·예시 주제와 2026-12 응시자 후기에 나온 주제의 종류입니다. 실제 문제의 문장은 가져오지 않습니다.
- Reading Part 3(Information)은 동물, 식물·인체, 지구·우주, 캐나다 역사, 세계 역사, 장소, 인물, 만드는 법·기술, 문화·스포츠를 번갈아 다룹니다. 실제 사실을 다루므로 허구의 인물·기관·통계를 만들지 말고 확실하지 않은 숫자는 쓰지 말라고 지시합니다. 그래도 AI가 쓴 글이라 사실이 틀릴 수 있습니다.
- 문제마다 코드가 소재를 먼저 고릅니다. 최근에 안 나온 묶음(예: 동물, 세계 역사)부터 돌아가고, 묶음 안에서는 안 쓴 소재를 먼저 씁니다. Generation 탭은 자료를 올리지 않았을 때만 소재를 고르고, 추가 요청에 주제를 적으면 그 주제를 씁니다.
- 고른 소재는 각 Part의 `seed`로 lesson.json과 index.json에 기록됩니다(앱 화면에는 보이지 않음). 소재를 늘리려면 `SEEDS`에, 내용 지침을 바꾸려면 `NOTES`에 적으세요.
- 이미 만들어진 문제는 바뀌지 않습니다. 겹친 문제는 Admin(🔐)의 🗑로 지울 수 있습니다.

## 자동 생성 Level 8~12 섞기

- 설정(`config.json`)이 없으면 매일 자동 생성은 **문제마다 CELPIP 8·9·10·11·12 중 하나**를 정해(같은 날짜·Part는 항상 같은 값) 그 수준으로 만듭니다. 각 Part에 `level`이 기록되고 문제 제목 아래 줄(예: `Part 3 · … · 2026-12-22 · CELPIP 10`)에 표시됩니다.
- Admin(🔐)의 전체 Level에서 `CELPIP 8–12 (다양)`을 고르면 같은 동작이 되고, 5-6 / 7-8 / 9-10 / 11-12를 고르면 모두 그 수준으로 고정됩니다. `TARGET_LEVEL` 환경변수가 있으면 그것이 가장 우선합니다.
- 브라우저의 Generation 기본 수준은 그대로(9-10)이며, 수준 목록에서 `8–12 (다양)`을 고르면 만들 때마다 8~12 중에서 무작위로 정합니다.
- 이미 만들어진 문제에는 level 표시가 없습니다.

## 업데이트 알림

- 페이지를 열어 둔 동안 5분마다, 그리고 다른 탭에서 돌아올 때마다 서버의 새 문제·설정·앱 코드가 올라왔는지 확인합니다(`site/update.js`).
- 새 버전이 있으면 위쪽에 "새 업데이트가 있습니다. [업데이트]" 알림이 뜨고, 오른쪽 아래의 `✓ 최신` 버튼이 `🔄 업데이트`로 활성화됩니다. 누르면 그때 새로고침합니다(풀던 문제를 갑자기 닫지 않습니다). 풀이 기록은 이 브라우저에 저장되어 있어 새로고침해도 유지됩니다.

## Speaking Task 5 선택지 실제 사진

자동 생성되는 Speaking Task 5(Comparing and Persuading)의 두 선택지와 제3의 선택지(rival)에 이모지 대신 **실제 사진**(Pexels, `PEXELS_API_KEY` 시크릿 필요)이 붙습니다. 사진은 `task5-a.jpg`, `task5-b.jpg`, `task5-c.jpg`로 저장되고, 각 사진의 출처(`Photo by … on Pexels`, 링크)는 카드 아래에 표시됩니다. 키가 없거나 사진을 못 찾으면 AI 그림(FLUX, 출처 표시)으로, 그것도 안 되면 기존 이모지로 대체됩니다. 이미 만들어진 Task 5는 이모지 그대로입니다.

## 앱으로 설치

- 첫 화면과 왼쪽 목록 아래의 **앱 설치** 버튼을 누르면 휴대폰·PC에 앱으로 설치되고, 주소창 없는 창으로 열립니다. 설치 창을 띄울 수 없는 브라우저(iPhone Safari 등)에서는 직접 설치하는 방법이 나옵니다.
- 앱 정보는 `site/manifest.webmanifest`, 아이콘은 `site/icons/`, 버튼 동작은 `site/install.js`, 오프라인 지원은 `site/sw.js`입니다.
- `sw.js`는 **항상 서버의 새 파일을 먼저** 받고, 인터넷이 안 될 때만 저장해 둔 화면과 열어 본 문제(최근 파일 300개)를 씁니다. 음성 파일은 저장하지 않으므로 서버의 음성은 오프라인에서 재생되지 않습니다.
- `site/`에 새 js 파일을 추가하면 `sw.js`의 `FILES`에도 넣으세요.
