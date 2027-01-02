import ActivityKit
import SwiftUI
import WebKit
import WidgetKit

struct WebScreen: UIViewRepresentable {
    let web: WebHost
    func makeUIView(context: Context) -> WKWebView { web.view }
    func updateUIView(_ v: WKWebView, context: Context) {}
}

/// 노아노트 화면은 웹 그대로 쓰고, 웹이 못 하는 잠금화면 타이머와 홈 위젯만 여기서 맡는다 (v20261231-H)
@MainActor
final class WebHost: NSObject, ObservableObject, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    static let home: URL = {
        #if DEBUG
        // 시험할 때는 맥에서 띄운 노아노트를 연다
        if let s = UserDefaults.standard.string(forKey: "noahHome"), let u = URL(string: s) { return u }
        #endif
        return URL(string: "https://noahnote.tjxocks777-6a1.workers.dev/")!
    }()
    let view: WKWebView
    private var wanted: String?, loaded = false, handing = false

    override init() {
        let c = WKWebViewConfiguration()
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        view = WKWebView(frame: .zero, configuration: c)
        super.init()
        c.userContentController.add(self, name: "noahTimer")
        c.userContentController.add(self, name: "noahToday")
        view.navigationDelegate = self
        view.uiDelegate = self
        view.scrollView.contentInsetAdjustmentBehavior = .never
        NotificationCenter.default.addObserver(forName: .timerPressed, object: nil, queue: .main) { [weak self] _ in Task { @MainActor in self?.handOver() } }
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("-demoTimer") { demo(); return }
        #endif
        view.load(URLRequest(url: Self.home))
    }

    // MARK: 웹 → 잠금화면

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard m.frameInfo.isMainFrame, m.frameInfo.securityOrigin.host == Self.home.host, let d = m.body as? [String: Any] else { return }
        if m.name == "noahToday" { keepToday(d) } else { Task { await show(d) } }
    }

    /// 홈 위젯이 읽을 7일 치를 적어 두고, 달라졌을 때만 위젯을 다시 그리게 한다
    private func keepToday(_ d: [String: Any]) {
        guard let days = d["days"], JSONSerialization.isValidJSONObject(days), let json = try? JSONSerialization.data(withJSONObject: days, options: .sortedKeys),
              (try? JSONDecoder().decode([NoahDay].self, from: json)) != nil else { return }
        if NoahDay.keep(json) { WidgetCenter.shared.reloadTimelines(ofKind: NoahDay.kind) }
        Task { await DaySchedule.refresh() }
    }

    private func show(_ d: [String: Any]) async {
        // 아직 옮기지 못한 멈춤이 있으면 웹의 상태가 옛것이다. 옮긴 뒤에 웹이 다시 알려 준다.
        if !TimerPresses.all().isEmpty { handOver(); return }
        guard let id = d["id"] as? String, let title = d["title"] as? String, let start = d["start"] as? Double, let goal = d["goal"] as? Double, goal > 0 else {
            for a in Activity<StudyTimer>.activities { await a.end(nil, dismissalPolicy: .immediate) }
            return
        }
        let s = StudyTimer.ContentState(title: String(title.prefix(80)), start: Date(timeIntervalSince1970: start / 1000), goal: goal,
                                        pausedAt: (d["pausedAt"] as? Double).map { Date(timeIntervalSince1970: $0 / 1000) }, open: d["open"] as? Bool ?? false)
        let content = ActivityContent(state: s, staleDate: s.staleDate, relevanceScore: 100)   // 일정 카드보다 앞에
        for a in Activity<StudyTimer>.activities where a.attributes.id != id { await a.end(nil, dismissalPolicy: .immediate) }
        if let a = Activity<StudyTimer>.activities.first(where: { $0.attributes.id == id && ($0.activityState == .active || $0.activityState == .stale) }) { await a.update(content) }
        else if ActivityAuthorizationInfo().areActivitiesEnabled { _ = try? Activity.request(attributes: StudyTimer(id: id), content: content) }
    }

    // MARK: 잠금화면 → 웹

    func handOver() {
        let all = TimerPresses.all()
        guard loaded, !handing, !all.isEmpty, let json = try? JSONEncoder().encode(all), let list = String(data: json, encoding: .utf8) else { return }
        handing = true
        view.evaluateJavaScript("window.NoahDiary?.timerPresses?.(\(list)) === true") { [weak self] ok, _ in
            guard let self else { return }
            self.handing = false
            if ok as? Bool == true { TimerPresses.drop(first: all.count); if !TimerPresses.all().isEmpty { self.handOver() } }
            else { DispatchQueue.main.asyncAfter(deadline: .now() + 1) { self.handOver() } }
        }
    }

    /// 잠금화면 타이머(timer), 위젯의 노아의 말(word), 위젯의 할 일(plan)을 눌러 들어왔을 때
    func open(_ url: URL) {
        guard let to = url.host, ["timer", "word", "plan"].contains(to) else { return }
        var u = URLComponents(); u.path = "./"
        u.queryItems = [.init(name: "quick", value: to)] + (URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems ?? []).filter { $0.name == "book" }
        wanted = u.string; go()
    }
    /// 웹이 기록을 다 읽기 전에는 열리지 않으므로, 준비될 때까지 잠깐씩 다시 해 본다
    private func go(_ left: Int = 40) {
        guard loaded, let to = wanted, let json = try? JSONEncoder().encode(to), let arg = String(data: json, encoding: .utf8) else { return }
        view.evaluateJavaScript("typeof dataReady!=='undefined'&&dataReady&&!!window.NoahDiary?.open&&(NoahDiary.open(\(arg)),true)") { [weak self] ok, _ in
            guard let self, self.wanted == to else { return }
            if ok as? Bool == true || left <= 0 { self.wanted = nil }
            else { DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { self.go(left - 1) } }
        }
    }

    func webView(_ v: WKWebView, didFinish n: WKNavigation!) {
        loaded = true
        handOver()
        go()
    }

    /// 오래 뒤에 두면 폰이 웹 화면만 끄기도 한다. 빈 화면으로 남지 않게 다시 연다 (v20261231-J)
    func webViewWebContentProcessDidTerminate(_ v: WKWebView) { loaded = false; handing = false; v.load(URLRequest(url: Self.home)) }

    /// 노아노트 밖의 주소와 단축어는 사파리나 그 앱에 맡긴다
    func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let u = a.request.url, a.targetFrame?.isMainFrame != false else { return .allow }
        if u.host == Self.home.host || ["about", "blob", "data"].contains(u.scheme ?? "") { return .allow }
        await UIApplication.shared.open(u)
        return .cancel
    }

    func webView(_ v: WKWebView, requestMediaCapturePermissionFor o: WKSecurityOrigin, initiatedByFrame f: WKFrameInfo, type: WKMediaCaptureType) async -> WKPermissionDecision {
        o.host == Self.home.host ? .grant : .deny
    }

    #if DEBUG
    private func demo() {
        let now = Date().timeIntervalSince1970 * 1000
        Task { await show(["id": "demo", "title": "단어 60개 외우기", "start": now - 20 * 60000, "goal": 3000.0]) }
    }
    #endif
}
