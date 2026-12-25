import ActivityKit
import SwiftUI
import WebKit

struct WebScreen: UIViewRepresentable {
    let web: WebHost
    func makeUIView(context: Context) -> WKWebView { web.view }
    func updateUIView(_ v: WKWebView, context: Context) {}
}

/// 노아노트 화면은 웹 그대로 쓰고, 웹이 못 하는 잠금화면 타이머만 여기서 맡는다 (v20261225-AG)
@MainActor
final class WebHost: NSObject, ObservableObject, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    static let home = URL(string: "https://noahnote.tjxocks777-6a1.workers.dev/")!
    let view: WKWebView
    private var wantsTimer = false, loaded = false, handing = false

    override init() {
        let c = WKWebViewConfiguration()
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        view = WKWebView(frame: .zero, configuration: c)
        super.init()
        c.userContentController.add(self, name: "noahTimer")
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
        Task { await show(d) }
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
        let content = ActivityContent(state: s, staleDate: s.staleDate)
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

    func openTimer() {
        guard loaded else { wantsTimer = true; return }
        view.evaluateJavaScript("window.NoahDiary?.open?.('./?quick=timer')")
    }

    func webView(_ v: WKWebView, didFinish n: WKNavigation!) {
        loaded = true
        handOver()
        if wantsTimer { wantsTimer = false; openTimer() }
    }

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
