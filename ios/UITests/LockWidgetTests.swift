import XCTest

/// 잠금화면을 길게 눌러 위젯을 직접 붙여 본다 (v20261231-K). 앞의 HomeWidgetTests 가 앱에 남긴 일정을 읽는다.
final class LockWidgetTests: XCTestCase {
    private let board = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    private let poster = XCUIApplication(bundleIdentifier: "com.apple.PosterBoard")
    override func setUp() { continueAfterFailure = false }
    private func snap(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = name; a.lifetime = .keepAlways; add(a)
        for (who, app) in [("board", board), ("poster", poster)] where app.state != .notRunning {
            let names = app.debugDescription.split(separator: "\n").filter { $0.contains("label: ") || $0.contains("identifier: ") }.map { $0.trimmingCharacters(in: .whitespaces).prefix(130) }.prefix(70)
            print("LOST \(name) \(who): " + names.joined(separator: " | "))
        }
    }
    private func find(_ words: [String]) -> XCUIElement? {
        for app in [poster, board] where app.state != .notRunning {
            for w in words {
                let hits = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@ OR identifier CONTAINS[c] %@", w, w))
                if let e = hits.allElementsBoundByIndex.last(where: { $0.exists && $0.isHittable }) { return e }
            }
        }
        return nil
    }
    @discardableResult private func tap(_ words: String..., step: String) -> Bool {
        for _ in 0..<4 { if let e = find(words) { e.tap(); sleep(3); snap(step); return true }; sleep(2) }
        // 꾸미기 화면의 칸은 누를 수 없다고 나오지만, 그 자리를 누르면 듣는다
        for w in words {
            let e = poster.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@ OR identifier CONTAINS %@", w, w)).firstMatch
            if e.exists, e.frame.width > 1 { let c = e.frame; poster.coordinate(withNormalizedOffset: .zero).withOffset(.init(dx: c.midX, dy: c.midY)).tap(); sleep(3); snap(step); return true }
        }
        print("LOST \(step): 못 찾음 \(words)"); snap(step + "-none"); return false
    }
    func testWidgetOnLockScreen() {
        let lock = NSSelectorFromString("pressLockButton")
        XCUIDevice.shared.press(.home); sleep(1)
        XCUIDevice.shared.perform(lock); sleep(2); XCUIDevice.shared.perform(lock); sleep(2)
        // 작은 아이폰은 첫 길게 누르기를 놓칠 때가 있어, 카드에 닿지 않는 자리를 다시 누른다
        for y in [0.45, 0.4, 0.35] {
            board.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: y)).press(forDuration: 2.5); sleep(3); snap("lw-1-hold")
            if find(["사용자화", "Customize"]) != nil { break }
        }
        XCTAssertTrue(tap("사용자화", "Customize", step: "lw-2-customize"))
        XCTAssertTrue(tap("grouped-widgets-reticle-view", step: "lw-4-gallery"))
        for _ in 0..<5 where find(["NOAH NOTE"]) == nil { (poster.state != .notRunning ? poster : board).swipeUp(); sleep(1) }
        XCTAssertTrue(tap("NOAH NOTE", step: "lw-5-app"))
        XCTAssertTrue(tap("알바", "저녁", "오답 다시 보기", "단어장", "노아의 오늘", step: "lw-6-added"))
        _ = tap("닫기", "Close", step: "lw-7-close")
        // 고르는 창을 끌어내려야 위의 '완료' 가 눌린다
        poster.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.46)).press(forDuration: 0.1, thenDragTo: poster.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.99))); sleep(3)
        _ = tap("editing-done", step: "lw-8-done")
        if let e = find(["배경화면 쌍으로 설정", "쌍으로 설정", "Set as Wallpaper Pair"]) { e.tap(); sleep(4) }
        snap("lw-9-set")
        XCUIDevice.shared.press(.home); sleep(2); XCUIDevice.shared.perform(lock); sleep(2); XCUIDevice.shared.perform(lock); sleep(4); snap("lock-widget")
    }
}
