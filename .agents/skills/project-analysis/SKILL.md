---
name: project-analysis
description: 노아노트 구조 분석, 작업 재개 또는 버전 비교 요청에 사용한다.
---

# NOAH NOTE · project-analysis

1. git status -sb, git log -5 --oneline, index.html의 app-ver를 확인한다. 얕은 복제라면 GitHub 이력으로 보완한다.
2. 접근 가능한 최신 작업본과 파일 차이를 비교한다. 날짜만 보고 병합하지 않는다.
3. 대상 기능의 화면 이벤트에서 저장, API, KV까지 해당하는 경로만 추적한다. 관련 파일과 함수, 기존 테스트, 미반영 변경, 다음 수정 위치를 표로 제시한다.
