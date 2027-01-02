import XCTest

/// 잠금화면에 타이머가 뜨는지 시뮬레이터에서 찍고, 멈춤 버튼을 눌러 본다
final class LockScreenTests: XCTestCase {
    private func snap(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = name; a.lifetime = .keepAlways; add(a)
    }
    func testTimerOnLockScreen() {
        let app = XCUIApplication(); app.launchArguments = ["-demoTimer"]; app.launch()
        sleep(3)
        let lock = NSSelectorFromString("pressLockButton")
        XCUIDevice.shared.perform(lock); sleep(2)
        XCUIDevice.shared.press(.home); sleep(3)
        snap("lock-run")
        let board = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        // 처음 뜬 타이머에는 '허용할까요?'가 붙고, 답하기 전에는 배너의 버튼이 듣지 않는다. 배너보다 늦게 붙어서 기다린다.
        let allow = board.buttons.matching(NSPredicate(format: "label IN {'허용', 'Allow'}")).firstMatch
        if allow.waitForExistence(timeout: 60) { for _ in 0..<15 where !allow.isHittable { sleep(1) }; allow.tap(); sleep(2); snap("lock-allowed") }
        let pause = board.buttons["잠깐 멈춤"]
        let resume = board.buttons["이어서 하기"]
        // 막 설치한 앱은 폰이 버튼 정보를 등록한 뒤에야 버튼이 듣는다. 느린 시뮬레이터에서는 몇 분이 걸려서, 될 때까지 다시 눌러 본다.
        var taps = 0
        let limit = Date().addingTimeInterval(600)
        while !resume.exists && Date() < limit {
            // 홈 버튼이 있는 아이폰은 켜진 잠금화면에서 홈을 누르면 잠금이 풀린다. 다시 잠근 뒤에 켠다.
            if pause.waitForExistence(timeout: 60) { pause.tap(); taps += 1 }
            else { XCUIDevice.shared.perform(lock); sleep(2); XCUIDevice.shared.press(.home) }
            _ = resume.waitForExistence(timeout: 20)
        }
        print("PAUSE TAPS \(taps)")
        XCTAssertTrue(resume.exists, "누른 횟수 \(taps)\n" + board.debugDescription)
        sleep(1); snap("lock-paused")
    }
}
