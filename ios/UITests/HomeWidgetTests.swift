import XCTest

/// 앱을 한 번 열었다 닫은 뒤, 홈 화면에 위젯을 직접 붙이고 눌러 본다 (v20261231-J). 노아노트는 ios/Try/serve.py 가 띄운 것을 연다.
final class HomeWidgetTests: XCTestCase {
    private let board = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    private func snap(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = name; a.lifetime = .keepAlways; add(a)
    }
    override func setUp() { continueAfterFailure = false }
    /// 못 찾았을 때 화면에 있던 이름들을 남긴다
    private func seen(_ what: String) -> String {
        snap("lost")
        let names = board.debugDescription.split(separator: "\n").compactMap { l in l.range(of: "label: ").map { String(l[$0.upperBound...].prefix(60)) } }.prefix(90)
        print("LOST \(what): " + names.joined(separator: " | ").replacingOccurrences(of: "\n", with: " ")); return what
    }
    private func button(_ ko: String, _ en: String) -> XCUIElement {
        board.descendants(matching: .any).matching(NSPredicate(format: "(label CONTAINS %@ OR label CONTAINS %@) AND elementType IN {9, 75, 48}", ko, en)).firstMatch
    }
    private func tap(_ ko: String, _ en: String, wait: TimeInterval = 15) {
        let b = button(ko, en)
        XCTAssertTrue(b.waitForExistence(timeout: wait), seen(ko))
        b.tap()
    }
    private func addWidget(_ page: Int) {
        if !button("완료", "Done").exists {
            board.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.72)).press(forDuration: 2.5)
        }
        // 아이콘을 눌렀으면 '홈 화면 편집', 빈 곳이면 '편집' 이 나온다
        for _ in 0..<4 where !button("위젯 추가", "Add Widget").exists {
            if button("편집", "Edit").waitForExistence(timeout: 8) { button("편집", "Edit").tap(); sleep(2) }
        }
        snap("edit"); tap("위젯 추가", "Add Widget"); sleep(3)
        let search = board.searchFields.firstMatch
        XCTAssertTrue(search.waitForExistence(timeout: 20), seen("고르는 화면"))
        search.tap(); sleep(1); search.typeText("NOAH"); sleep(4); snap("gallery")
        let found = { (kinds: String) in self.board.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'NOAH NOTE' AND elementType IN " + kinds)).allElementsBoundByIndex.last { $0.isHittable && $0.frame.minY > search.frame.maxY } }
        let hit = found("{9, 75}") ?? found("{1, 48}")
        XCTAssertNotNil(hit, seen("고르는 화면")); hit?.tap(); sleep(3)
        for _ in 0..<page { board.swipeLeft(); sleep(2) }
        snap("pick-\(page)")
        let adds = board.buttons.matching(NSPredicate(format: "label CONTAINS '위젯 추가' OR label CONTAINS 'Add Widget'")).allElementsBoundByIndex.filter { $0.isHittable }
        XCTAssertFalse(adds.isEmpty, seen("고르는 화면")); adds.last?.tap(); sleep(3)
    }
    func testWidgetsOnHomeScreen() {
        let app = XCUIApplication(); app.launchArguments = ["-noahHome", "http://127.0.0.1:8788/"]; app.launch()
        XCTAssertTrue(app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '부터 봐요'")).firstMatch.waitForExistence(timeout: 90), seen("앱"))
        sleep(4); snap("app")
        // 앱을 열었으면 잠금화면에 오늘 일정 카드가 떠 있어야 한다
        let lock = NSSelectorFromString("pressLockButton")
        XCUIDevice.shared.perform(lock); sleep(2); XCUIDevice.shared.perform(lock); sleep(4)
        let allow = board.buttons.matching(NSPredicate(format: "label IN {'허용', 'Allow'}")).firstMatch
        // 막 설치한 뒤 느린 시뮬레이터에서는 첫 카드가 뜨는 데 오래 걸린다. 그사이 화면이 꺼질 수 있어 다시 켠다
        let card = board.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '아침 운동'")).firstMatch
        for _ in 0..<6 where !card.exists && !allow.exists {
            if !card.waitForExistence(timeout: 15), !allow.exists { XCUIDevice.shared.perform(lock); sleep(2); XCUIDevice.shared.perform(lock); sleep(2) }
        }
        if allow.waitForExistence(timeout: 15) { sleep(2); snap("day-ask"); if allow.isHittable { allow.tap(); sleep(2) } }
        snap("day-card")
        XCTAssertTrue(card.exists, seen("일정 카드"))
        app.activate(); sleep(3)
        XCUIDevice.shared.press(.home); sleep(4)   // 앱이 깔린 쪽으로 돌아온다. 한 번 더 넘기면 앱 보관함이다
        addWidget(1); XCUIDevice.shared.press(.home); sleep(6); snap("home-wide")
        addWidget(2); XCUIDevice.shared.press(.home); sleep(6); snap("home-large")
        // 위젯에 앱이 넘긴 말이 그대로 있어야 한다
        let word = board.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '9개부터 봐요'")).firstMatch
        XCTAssertTrue(word.waitForExistence(timeout: 30), seen("위젯"))
        // 넓은 위젯에는 고정루틴부터 아침 순서로 나온다
        XCTAssertTrue(board.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS '아침 운동'")).firstMatch.exists, seen("위젯"))
        word.tap(); sleep(6); snap("tap-word")
        XCTAssertTrue(app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'adjacent'")).firstMatch.waitForExistence(timeout: 20), seen("앱"))
    }
}
