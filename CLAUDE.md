# NOAH NOTE

간격 반복(SRS) 복습 · 암기 · 오답노트 · 사진 스캔 학습 PWA. 사용자는 한국어로 쓴다 — 화면 문구, 주석, 커밋 메시지 모두 한국어.

## 구조
- `index.html` — 앱 전체(HTML·CSS·JS 한 파일, 9천 줄 넘음). 외부 라이브러리·빌드 단계 없음. 구역은 `/* ---------- 이름 ---------- */` 주석으로 나뉘어 있으니 `grep -n "^/\* ----------" index.html` 로 찾는다.
- `sw.js` — 서비스워커(오프라인 껍데기, 공유 받기, 푸시). `SHELL` 목록을 바꾸면 `VER` 도 올린다.
- `worker/index.js` — Cloudflare Worker 진입점. `/api/*` 를 `functions/api/*.js` 로 보낸다.
- `functions/api/` — `sync`(기기 간 동기화, KV), `scan`(AI 인식 프록시: Claude·Gemini), `group`, `push`, `push-run`, `alarm`(공부 시작 알람: 기기마다 Durable Object 하나가 정한 시각에 푸시).
- `functions/_lib/` — KV·웹푸시 공용 코드.
- `legacy-netlify/` — 쓰지 않는 옛 코드. 고치지 않는다.
- 배포: `main` 에 push 하면 Cloudflare 가 자동 배포(`CLOUDFLARE.md`). 직접 `wrangler deploy` 하지 않는다.

## 반드시 지킬 것
- **동기화·합치기 코드는 틀리면 사용자 데이터가 조용히 사라진다.** `index.html` 의 `/* ── 합치기 (순수 함수` ~ `/* ── 서버 통신 ── */` 구간과 `functions/api/sync.js` 를 건드리면 `sync-safety` 스킬을 따른다.
- 테스트: `node --test 'test/*.test.mjs'` (Node 22+, 설치 없음). `git commit` 때 훅이 자동으로 돌리고 실패하면 커밋을 막는다.
- 합치기 구간의 표시 주석을 바꾸면 `test/extract.mjs` 의 `START`/`END` 도 같이 고친다.
- 무료 한도: KV 쓰기 하루 1,000번, 요청당 CPU 10ms. 거절할 요청은 KV 를 건드리기 전에 막는다(`scan.js` 머리 주석 참고).
- API 키(`ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `SCAN_CODE`)는 Cloudflare Secret 에만 둔다. 코드·커밋에 넣지 않는다.
- 새 화면/기능 주석에는 기존처럼 버전 꼬리표를 붙인다: `(v20261215-C)` = 날짜 + 그날 순번 글자. 커밋 제목 끝에도 같은 꼬리표.

## 작업 흐름
- UI 를 바꾼 뒤에는 `npx wrangler dev`(http://localhost:8787) 를 띄우고 Playwright 로 폰 크기 화면을 확인한다.
- 화면 디자인을 다듬을 때는 Impeccable(`/impeccable`)을 쓴다. 처음 한 번 `/impeccable init` 으로 `PRODUCT.md`·`DESIGN.md` 를 만든다 (`.assetsignore` 가 허용 목록 방식이라 공개되지 않는다. `.assetsignore` 는 `.github/noahnote-release-sha256.txt` 로 바이트가 고정돼 있으니 함부로 고치지 않는다). 기존 테마(포근한 모양, 심플 모양)와 사용자 테마 설정을 깨는 제안은 사용자에게 먼저 묻는다.
- 배포 전 점검은 `release-check` 스킬.
