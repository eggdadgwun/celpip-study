# CELPIP Study — Listening · Reading · Speaking · Writing

Listening Part 1~6, Speaking Task 1~8, Reading Part 1~4, Writing Task 1~2를 Gemini API로 새로 만들고, 웹에서 풉니다. 월·수·금에는 Listening과 Speaking, 화·목·토에는 Reading과 Writing을 만들고 일요일은 쉽니다. 토론토 시간 4:26에 생성하고 6:23에 빠진 부분을 보충합니다.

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
- 본인 Gemini 키로 브라우저에서 직접 호출합니다. 만든 문제와 음성은 **이 브라우저(IndexedDB)에만** 저장되며 저장소에는 올라가지 않습니다. 브라우저 데이터를 지우면 사라집니다.
- 만든 문제는 목록에서 `MY` 표시로 공개 문제 뒤에 붙고, 점수·녹음·답안도 그대로 기록됩니다. Generation 탭 아래 "내가 만든 문제"에서 삭제할 수 있습니다.
- 문제 규격은 `site/kit.js`에 있고 `scripts/generate*.mjs`와 같은 규격입니다. 한쪽을 고치면 다른 쪽도 맞춰 주세요.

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
| 월·수·금 | Listening, Speaking |
| 화·목·토 | Reading, Writing |
| 일 | 쉼 |

cron-job.org 설정:
- 주소: `https://api.github.com/repos/eggdadgwun/celpip-study/actions/workflows/daily.yml/dispatches`, 방식 POST
- 헤더: `Authorization: Bearer <토큰>`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2022-11-28`, `Content-Type: application/json`
- 본문: `{"ref":"main"}` (성공하면 204)
- 토큰: Fine-grained token, 이 저장소만 선택, **Actions: Read and write** 권한
- 시각: 월~토 4:26 (생성)과 6:23 (보충), cron-job.org의 시간대를 America/Toronto로 두면 서머타임이 자동으로 맞춰집니다. 일요일은 호출하지 않아도 워크플로가 쉽니다.

수동 실행(Actions → Run workflow)에서는 `groups`로 묶음을 직접 고를 수 있고, 코드를 push하면 오늘 요일에 맞는 묶음이 실행됩니다. `.github/workflows/daily.yml`에서 바꿀 수 있습니다.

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

## 알아둘 점
- 문제는 AI가 만든 연습용이며 공식 문제가 아닙니다. 정답이 이상하면 대본으로 확인하세요.
- Part 5는 실제 시험에서는 비디오지만 여기서는 음성입니다.
- Part 1~3의 질문 음성은 API 한도를 아끼려고 브라우저 음성을 씁니다.
- 본문 음성 생성이 실패하면(무료 한도 등) 그 부분은 브라우저 음성으로 재생됩니다.
- 모델 이름과 무료 한도는 바뀔 수 있습니다. `TEXT_MODELS`, `DICT_MODELS`, `TTS_MODELS` 환경변수로 바꿉니다. 텍스트와 단어 뜻 기본 모델은 `gemini-3.5-flash-lite` 하나이고, 503·429가 나오면 같은 모델로 최대 4번 시도합니다.
- 최근 50일치(Part마다 50개, `KEEP_LESSONS`)만 `data` 브랜치에 보관합니다. 새 문제가 생기면 가장 오래된 문제와 음성이 지워지고 번호가 다시 매겨집니다. 저장한 단어는 남습니다.
- 점수·완료 표시·단어장은 사용하는 브라우저에만 저장됩니다.
