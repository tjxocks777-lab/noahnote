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
        let allow = board.buttons["허용"].exists ? board.buttons["허용"] : board.buttons["Allow"]
        if allow.exists { allow.tap(); sleep(2); snap("lock-allowed") }
        let pause = board.buttons["잠깐 멈춤"]
        XCTAssertTrue(pause.waitForExistence(timeout: 8), board.debugDescription)
        pause.tap()
        XCTAssertTrue(board.buttons["이어서 하기"].waitForExistence(timeout: 8))
        sleep(1); snap("lock-paused")
    }
}
