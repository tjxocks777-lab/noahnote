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
        if allow.waitForExistence(timeout: 15) { allow.tap(); sleep(2); snap("lock-allowed") }
        let pause = board.buttons["잠깐 멈춤"]
        XCTAssertTrue(pause.waitForExistence(timeout: 8), board.debugDescription)
        pause.tap()
        XCTAssertTrue(board.buttons["이어서 하기"].waitForExistence(timeout: 8))
        sleep(1); snap("lock-paused")
    }
}
