import XCTest
final class T: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari"), board = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  func snap(_ n: String) { let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = n; a.lifetime = .keepAlways; add(a) }
  func find(_ app: XCUIApplication, _ words: [String], _ t: Double = 6) -> XCUIElement? {
    let p = NSPredicate(format: "label IN %@ OR identifier IN %@", words, words), end = Date().addingTimeInterval(t)
    repeat { for q in [app.buttons, app.cells, app.staticTexts, app.otherElements] { let e = q.matching(p).firstMatch; if e.exists && e.isHittable { return e } }; usleep(300000) } while Date() < end
    return nil
  }
  func labels(_ a: XCUIApplication) -> String { // 살아 있는 요소를 하나씩 읽으면 화면이 바뀌는 사이 실패해서 한 번에 뜬 글에서 고른다
    a.debugDescription.components(separatedBy: "\n").filter { $0.contains("Button,") || $0.contains("Cell,") }.compactMap { l in l.range(of: "label: '").map { String(l[$0.upperBound...].prefix(24)) } }.joined(separator: " / ")
  }
  func add(_ url: String, _ n: String) {
    safari.launch(); sleep(3)
    XCUIDevice.shared.system.open(URL(string: url)!); sleep(12)
    for w in [["계속", "Continue"], ["나중에", "Not Now"]] { find(safari, w, 1)?.tap() }
    snap(n + "-1-page")
    // 사파리가 처음에 띄우는 안내 말풍선이 막대의 버튼을 가린다
    let tip = safari.buttons["xmark.circle.fill"]; if tip.exists { print("TIP " + labels(safari)); tip.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); sleep(2) }
    let share = ["공유", "Share", "ShareButton"]
    if let s = find(safari, share, 3) { s.tap() }
    else { var m = find(safari, ["더 보기", "More", "MoreMenuButton"], 5); if m == nil { let b = safari.buttons["더 보기"].firstMatch; if b.exists { b.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); m = b; print("COORD") } }
      if m == nil { print("NO MENU\n" + safari.debugDescription) }; if m?.isHittable == true && find(safari, share, 1) == nil { m?.tap() }; sleep(1); print("MENU " + labels(safari)); snap(n + "-2-menu"); if let s = find(safari, share, 5) { s.tap() } else { print("NO SHARE\n" + safari.debugDescription) } }
    sleep(3); print("SHEET " + labels(safari)); snap(n + "-3-share")
    let addw = ["홈 화면에 추가", "Add to Home Screen"]
    var h = find(safari, addw, 3)
    if h == nil, let more = find(safari, ["더 보기", "View More", "더보기"], 1) { more.tap(); sleep(1); h = find(safari, addw, 2) }
    for _ in 0..<4 where h == nil { safari.swipeUp(); h = find(safari, addw, 2) }
    if h == nil { print("NO ADD\n" + safari.debugDescription) }
    h?.tap(); sleep(4); snap(n + "-4-add")
    let ok = find(safari, ["추가", "Add"], 6) ?? find(board, ["추가", "Add"], 3); XCTAssertNotNil(ok, safari.debugDescription); ok?.tap(); sleep(4)
    XCUIDevice.shared.press(.home); sleep(2); snap(n + "-5-home")
  }
  func launchAll() { // 넣은 아이콘을 하나씩 모두 연다. 어느 것이 열렸는지는 서버 기록의 포트 이름으로 안다
    let icons = board.icons.matching(NSPredicate(format: "label CONTAINS 'NOAH'")); print("ICONS \(icons.count)")
    for k in 0..<icons.count {
      XCUIDevice.shared.press(.home); sleep(1); XCUIDevice.shared.press(.home); sleep(2)
      let i = icons.element(boundBy: k)
      for _ in 0..<4 where !i.isHittable { board.swipeLeft(); sleep(1) }
      print("APP-LAUNCH \(k) hittable \(i.isHittable)"); if !i.isHittable { continue }
      i.tap(); sleep(9); snap("app-\(k)")
      board.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.93)).tap(); sleep(3); snap("app-\(k)-2")
    }
  }
  func testAll() {
    continueAfterFailure = true
    let e = ProcessInfo.processInfo.environment
    for n in (e["ONLY"] ?? "both").components(separatedBy: ",") { if let u = e["URL_" + n] { add(u, n) } }
    launchAll()
  }
}
