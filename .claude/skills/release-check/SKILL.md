---
name: release-check
description: NOAH NOTE 변경을 main 에 올려 배포하기 전에 쓰는 점검표. "배포", "올려줘", "릴리스", "main 에 머지" 같은 요청이나 PR 을 마무리할 때 쓴다.
---

# 배포 전 점검 (main push = Cloudflare 자동 배포)

1. **테스트**: `node --test 'test/*.test.mjs'` 전부 통과.
2. **버전 꼬리표**: 새로 넣거나 바꾼 구역 주석과 커밋 제목에 `(vYYYYMMDD-X)` 를 붙였는지. 같은 날 이미 쓴 글자 다음 글자를 쓴다(`git log --oneline | head` 로 확인).
3. **서비스워커**: `sw.js` 의 `SHELL` 에 파일을 더하거나 뺐으면 `VER` 를 올린다. 앱 화면(`/`, `/index.html`)은 Worker 가 no-store 를 붙이므로 그것만 바꿨다면 `VER` 는 그대로 둬도 된다.
4. **공개되면 안 되는 파일**: 새 파일·폴더가 생겼으면 `.assetsignore` 에 넣어야 하는지 본다(서버 코드, 문서, `.claude` 등은 앱 화면으로 내보내지 않는다).
5. **비밀값**: diff 에 키·토큰·`SCAN_CODE` 값이 없는지 `git diff --cached | grep -iE "sk-ant|AIza|secret|token"` 로 확인.
6. **KV 무료 한도**: 새 서버 코드가 요청마다 KV 에 쓰지 않는지, 거절 경로가 KV 보다 먼저 있는지.
7. **화면 확인**: UI 를 바꿨으면 `npx wrangler dev` 후 Playwright 로 390×844(폰) 화면에서 바뀐 곳을 열어 본다. 다크/테마 바꾸기도 한 번.
8. **오프라인**: 서비스워커 관련 변경이면 오프라인으로 새로고침해도 앱이 열리는지.

통과하지 못한 항목은 사용자에게 그대로 알리고, 배포 여부는 사용자가 정한다.
