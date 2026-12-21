---
name: deploy
description: 노아노트 Cloudflare Workers 배포 전 점검 및 승인된 배포 검증에 사용한다.
---

# NOAH NOTE · deploy

1. CLOUDFLARE.md, wrangler.jsonc, .assetsignore를 대조한다. 대상 커밋과 app-ver, 최신 별도 작업본의 차이를 확인한다.
2. NOAH_KV 바인딩, 예약 실행, 정적 파일 제외 목록과 필요한 비밀값의 설정 여부만 확인한다. node --test 'test/*.test.mjs'를 실행하고 로컬에서 초기 화면과 오프라인 재진입을 확인한다.
3. 배포 요청 범위와 복구할 이전 버전을 확인한다. main 자동 배포와 수동 배포를 중복 실행하지 않는다. 배포 후 실제 URL의 버전과 상태를 확인하고 실패 시 이전 버전 복구 절차를 제시한다. PR 생성과 배포 성공을 구분한다.
