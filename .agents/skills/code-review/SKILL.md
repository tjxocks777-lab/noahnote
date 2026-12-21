---
name: code-review
description: 노아노트 PR, 동기화 회귀 및 학습 데이터 보존 검토에 사용한다.
---

# NOAH NOTE · code-review

1. 검토할 기준 커밋과 변경 범위를 명시하고 새 파일도 확인한다. test/README.md를 읽는다.
2. 동기화 변경은 syncMergeAll의 기준본과 양쪽 수정, 삭제 전파, 첨부 보존을 추적한다. functions/api/sync.js에서 expect 불일치 시 409와 재시도 처리를 대조한다.
3. node --test 'test/*.test.mjs'를 실행한다. 발견 사항마다 심각도, 파일과 행, 재현 단계, 영향과 필요한 테스트를 기록한다. 이상이 없어도 검증 공백을 알린다.
