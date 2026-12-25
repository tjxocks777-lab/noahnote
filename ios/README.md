# 노아노트 아이폰 앱 (v20261225-AG)

화면은 웹 노아노트를 그대로 열고, 웹이 못 하는 **잠금화면에 떠 있는 타이머**(라이브 액티비티)만 앱이 맡는다. 아직 앱스토어에 올리지 않은 준비 단계다.

- `Shared/StudyTimer.swift` 타이머의 상태와 '잠깐 멈춤' 버튼. 누른 시각을 적어 두었다가 웹이 깨면 그대로 옮긴다.
- `Widget/StudyTimerWidget.swift` 잠금화면과 다이내믹 아일랜드의 그림.
- `App/WebHost.swift` 웹 화면과 타이머를 잇는다. 웹 쪽은 `noah-atelier.js` 의 `phoneTimer`, `timerPresses`.
- 확인: PR 을 올리면 `.github/workflows/ios-app.yml` 이 시뮬레이터에서 빌드하고 잠금화면을 찍는다.
- 직접 열기: 맥에서 `brew install xcodegen && cd ios && xcodegen` 후 `NoahNote.xcodeproj`.

## 앱스토어에 올리기 전에 남은 일
- 애플 개발자 등록과 서명(번들 이름 `app.noahnote` 는 임시).
- **웹 푸시는 이 앱 안에서 오지 않는다.** 공부 시작 알람과 복습 알림을 앱 알림으로 옮겨야 한다.
- 앱의 저장소는 사파리나 홈 화면 앱과 따로다. 쓰던 기록은 동기화나 백업으로 옮겨야 한다.
- 웹 화면만 담은 앱은 심사에서 거절될 수 있어서, 홈 위젯 같은 앱 기능을 더하는 것이 좋다.
